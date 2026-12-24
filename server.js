'use strict';
// Backend di "Natale con Jjodel": serve le pagine, registra i giocatori (solo il soprannome)
// e tiene la classifica dei mini-giochi.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { connect } = require('./db');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const TOP = 20;
// Punteggio massimo accettato per ogni mini-gioco: oltre questo valore non si arriva giocando.
const GAMES = { conform: 2200, memory: 1500, states: 1600 };
const TYPES = { '.html':'text/html; charset=utf-8', '.png':'image/png', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.ico':'image/x-icon', '.svg':'image/svg+xml' };
const ID = /^[A-Za-z0-9-]{8,64}$/;
const NAME = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,19}$/u;
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'self'";

let query;   // impostata all'avvio da connect()

class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; }
}
const bad = (cond, status, code) => { if (cond) throw new HttpError(status, code); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

function json(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
}

function readJson(req, limit) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => {
      data += c;
      if (data.length > limit) { reject(new HttpError(413, 'too_large')); req.destroy(); }
    });
    req.on('end', () => {
      try { const v = JSON.parse(data); if (!v || typeof v !== 'object') throw 0; resolve(v); }
      catch (e) { reject(new HttpError(400, 'bad_request')); }
    });
    req.on('error', reject);
  });
}

const hits = new Map();      // limite semplice: 60 scritture al minuto per indirizzo
function limited(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const now = Date.now(), h = (hits.get(ip) || []).filter(t => now - t < 60000);
  h.push(now); hits.set(ip, h);
  if (hits.size > 10000) hits.clear();
  return h.length > 60;
}

async function newPlayer(body) {
  const name = String(body.name || '').trim().replace(/\s+/g, ' ');
  bad(!NAME.test(name), 400, 'bad_name');
  const id = crypto.randomUUID(), token = crypto.randomBytes(24).toString('hex');
  try {
    await query('INSERT INTO players (id, name, token_hash) VALUES ($1, $2, $3)', [id, name, sha(token)]);
  } catch (e) {
    bad(/unique|duplicate/i.test(e.message), 409, 'name_taken');
    throw e;
  }
  return { id, token, name };
}

// Totale, posizione e record personali di un giocatore.
async function standing(id) {
  const bests = {};
  const r = await query('SELECT game, best FROM scores WHERE player_id = $1', [id]);
  let total = 0;
  for (const row of r.rows) { bests[row.game] = row.best; total += row.best; }
  if (!r.rows.length) return { total: 0, rank: null, bests };
  const k = await query(
    `SELECT COUNT(*)::int AS ahead FROM (SELECT SUM(best) AS s FROM scores GROUP BY player_id) t WHERE t.s > $1`, [total]);
  return { total, rank: k.rows[0].ahead + 1, bests };
}

async function postScore(body) {
  const id = String(body.id || ''), token = String(body.token || ''), game = String(body.game || '');
  const score = body.score;
  bad(!ID.test(id) || !token, 400, 'bad_request');
  bad(!Object.prototype.hasOwnProperty.call(GAMES, game), 400, 'bad_game');
  bad(!Number.isInteger(score) || score < 0 || score > GAMES[game], 400, 'bad_score');
  const p = await query('SELECT token_hash FROM players WHERE id = $1', [id]);
  bad(!p.rows.length, 404, 'unknown_player');
  const a = Buffer.from(p.rows[0].token_hash), b = Buffer.from(sha(token));
  bad(a.length !== b.length || !crypto.timingSafeEqual(a, b), 403, 'bad_token');
  const before = await query('SELECT best FROM scores WHERE player_id = $1 AND game = $2', [id, game]);
  const record = !before.rows.length || score > before.rows[0].best;
  await query(
    `INSERT INTO scores (player_id, game, best) VALUES ($1, $2, $3)
     ON CONFLICT (player_id, game) DO UPDATE SET
       plays = scores.plays + 1,
       updated = CASE WHEN EXCLUDED.best > scores.best THEN now() ELSE scores.updated END,
       best = GREATEST(scores.best, EXCLUDED.best)`, [id, game, score]);
  return Object.assign({ record }, await standing(id));
}

async function leaderboard(url) {
  const game = url.searchParams.get('game') || 'all', id = url.searchParams.get('id') || '';
  bad(game !== 'all' && !Object.prototype.hasOwnProperty.call(GAMES, game), 400, 'bad_game');
  const r = game === 'all'
    ? await query(
        `SELECT p.id, p.name, SUM(s.best)::int AS score FROM scores s JOIN players p ON p.id = s.player_id
         GROUP BY p.id, p.name ORDER BY score DESC, MAX(s.updated) ASC LIMIT ${TOP}`)
    : await query(
        `SELECT p.id, p.name, s.best AS score FROM scores s JOIN players p ON p.id = s.player_id
         WHERE s.game = $1 ORDER BY s.best DESC, s.updated ASC LIMIT ${TOP}`, [game]);
  const out = { top: r.rows.map(x => ({ name: x.name, score: x.score, me: x.id === id })) };
  if (ID.test(id)) out.me = await standing(id);
  return out;
}

function serveFile(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch (e) { res.writeHead(400); return res.end(); }
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Non trovato'); }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': CSP });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}

async function api(req, res, url) {
  const route = req.method + ' ' + url.pathname;
  if (route === 'GET /api/health') return json(res, 200, { ok: true });
  if (route === 'GET /api/leaderboard') return json(res, 200, await leaderboard(url));
  if (req.method === 'POST') {
    bad(limited(req), 429, 'slow_down');
    const body = await readJson(req, 2000);
    if (route === 'POST /api/players') return json(res, 201, await newPlayer(body));
    if (route === 'POST /api/scores') return json(res, 200, await postScore(body));
  }
  throw new HttpError(404, 'not_found');
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    api(req, res, url).catch(e => {
      if (!(e instanceof HttpError)) console.error(e);
      json(res, e.status || 500, { error: e instanceof HttpError ? e.message : 'server_error' });
    });
  } else if (req.method === 'GET' || req.method === 'HEAD') {
    serveFile(req, res, url.pathname);
  } else { res.writeHead(405); res.end(); }
});

async function main() {
  query = await connect();
  server.listen(PORT, () => console.log('Natale con Jjodel in ascolto sulla porta ' + PORT));
}
main().catch(e => { console.error(e.message); process.exit(1); });
