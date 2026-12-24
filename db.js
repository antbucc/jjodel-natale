'use strict';
// Accesso al database. In produzione (Railway) è Postgres, indicato da DATABASE_URL.
// In locale, senza DATABASE_URL, si usa PGlite: un Postgres che gira dentro Node e
// salva i dati nella cartella data/pg, così non serve installare nulla.
const fs = require('fs');
const path = require('path');

const SCHEMA = [
  // Di un giocatore si salva solo il soprannome. Il token resta nel suo browser
  // e qui se ne tiene l'impronta, per accettare i punteggi solo da lui.
  `CREATE TABLE IF NOT EXISTS players (
     id text PRIMARY KEY,
     name text NOT NULL,
     token_hash text NOT NULL,
     created timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS players_name_key ON players (lower(name))`,
  // Una riga per giocatore e mini-gioco: il punteggio migliore e quante partite ha finito.
  `CREATE TABLE IF NOT EXISTS scores (
     player_id text NOT NULL REFERENCES players(id) ON DELETE CASCADE,
     game text NOT NULL,
     best integer NOT NULL,
     plays integer NOT NULL DEFAULT 1,
     updated timestamptz NOT NULL DEFAULT now(),
     PRIMARY KEY (player_id, game))`
];

// Restituisce una funzione query(sql, params) -> { rows }.
async function connect() {
  let query;
  if (process.env.DATABASE_URL) {
    const { Pool } = require('pg');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    pool.on('error', e => console.error('Errore del database:', e.message));
    query = (sql, params) => pool.query(sql, params);
  } else {
    let PGlite;
    try { ({ PGlite } = await import('@electric-sql/pglite')); }
    catch (e) { throw new Error('Manca la variabile DATABASE_URL. In locale esegui "npm install" per usare il database di sviluppo.'); }
    const dir = path.join(__dirname, 'data', 'pg');
    fs.mkdirSync(dir, { recursive: true });
    const db = new PGlite(dir);
    query = (sql, params) => db.query(sql, params);
    console.log('Database di sviluppo locale in ' + dir);
  }
  for (const sql of SCHEMA) await query(sql);
  return query;
}

module.exports = { connect };
