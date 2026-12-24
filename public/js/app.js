"use strict";
// Guscio dell'applicazione: pagina iniziale, soprannome, classifica, avvio e fine dei mini-giochi.
// Ogni mini-gioco si registra con App.register(id, def) e riceve un contesto { hud, done }.
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k){ try { return localStorage.getItem("jjxmas." + k); } catch (e) { return null; } },
  set(k, v){ try { localStorage.setItem("jjxmas." + k, v); } catch (e) {} }
};

const App = (function(){
  const T = {
    it: {
      edition: "Natale 2026", lang: "English",
      musicOn: "Musica: sì", musicOff: "Musica: no", sfxOn: "Suoni: sì", sfxOff: "Suoni: no",
      title: "Natale con <span>Jjodel</span>",
      lede: "L'officina di Babbo Natale è modellata in Jjodel. Tre mini-giochi su metamodelli, sintassi e simulazione: i tuoi punteggi migliori si sommano in classifica.",
      nickLabel: "Scegli un soprannome per la classifica",
      nickHint: "Da 2 a 20 caratteri. Salviamo solo il soprannome e i punteggi.",
      enter: "Entra", hello: "Ciao {n}.", total: "Totale <b>{t}</b> punti", rank: "posizione <b>{r}</b>", noScore: "Gioca una partita per entrare in classifica.",
      play: "Gioca", best: "Record", board: "Classifica", all: "Totale",
      empty: "Ancora nessun punteggio. Apri tu la classifica.", offline: "Classifica non raggiungibile in questo momento.",
      back: "← Tutti i giochi", again: "Gioca ancora", home: "Tutti i giochi", copy: "Copia il risultato", copied: "Copiato",
      points: "punti", saving: "Salvataggio del punteggio…", saved: "Punteggio salvato.", record: "Nuovo record personale.",
      notRecord: "Il tuo record resta {b}.", standing: "Totale {t} punti, posizione {r}.",
      saveFail: "Punteggio non salvato: classifica non raggiungibile.", retry: "Riprova",
      needNick: "Scegli un soprannome per salvare questo punteggio.",
      share: "Ho fatto {s} punti a «{g}» nel Natale con Jjodel. https://jjodel.io/",
      err_bad_name: "Usa da 2 a 20 lettere, cifre o spazi.", err_name_taken: "Questo soprannome è già usato: scegline un altro.",
      err_slow_down: "Troppe richieste: aspetta un minuto.", err_other: "Qualcosa non ha funzionato. Riprova.",
      err_unknown_player: "Il tuo profilo non esiste più: scegli di nuovo un soprannome.",
      foot: "Un gioco di auguri per la comunità Jjodel, la piattaforma open source di metamodellazione. <a href=\"https://jjodel.io/\">jjodel.io</a>"
    },
    en: {
      edition: "Christmas 2026", lang: "Italiano",
      musicOn: "Music: on", musicOff: "Music: off", sfxOn: "Sounds: on", sfxOff: "Sounds: off",
      title: "Christmas with <span>Jjodel</span>",
      lede: "Santa's workshop is modelled in Jjodel. Three mini-games on metamodels, syntax and simulation: your best scores add up on the leaderboard.",
      nickLabel: "Choose a nickname for the leaderboard",
      nickHint: "2 to 20 characters. We store only the nickname and the scores.",
      enter: "Enter", hello: "Hi {n}.", total: "Total <b>{t}</b> points", rank: "rank <b>{r}</b>", noScore: "Finish a game to join the leaderboard.",
      play: "Play", best: "Best", board: "Leaderboard", all: "Total",
      empty: "No scores yet. Be the first on the board.", offline: "The leaderboard cannot be reached right now.",
      back: "← All games", again: "Play again", home: "All games", copy: "Copy result", copied: "Copied",
      points: "points", saving: "Saving your score…", saved: "Score saved.", record: "New personal best.",
      notRecord: "Your best is still {b}.", standing: "Total {t} points, rank {r}.",
      saveFail: "Score not saved: the leaderboard cannot be reached.", retry: "Try again",
      needNick: "Choose a nickname to save this score.",
      share: "I scored {s} in “{g}”, Christmas with Jjodel. https://jjodel.io/",
      err_bad_name: "Use 2 to 20 letters, digits or spaces.", err_name_taken: "That nickname is taken: choose another one.",
      err_slow_down: "Too many requests: wait a minute.", err_other: "Something went wrong. Try again.",
      err_unknown_player: "Your profile no longer exists: choose a nickname again.",
      foot: "A season's greetings game for the Jjodel community, the open-source metamodeling platform. <a href=\"https://jjodel.io/\">jjodel.io</a>"
    }
  };

  const app = {
    lang: store.get("lang") || ((navigator.language || "it").toLowerCase().startsWith("it") ? "it" : "en"),
    games: {}, order: [], player: null, me: null,
    register(id, def){ app.games[id] = def; app.order.push(id); },
    // traduzione da un dizionario {it:{}, en:{}} con segnaposto {x}
    tr(dict, k, p){ let s = dict[app.lang][k]; if (p) for (const x in p) s = s.split("{" + x + "}").join(p[x]); return s; }
  };
  const t = (k, p) => app.tr(T, k, p);
  let view = "hub", tab = "all", stop = null, current = null, last = null;

  try { const p = JSON.parse(store.get("player")); if (p && p.id && p.token && p.name) app.player = p; } catch (e) {}

  async function api(path, body){
    const r = await fetch(path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || "other"); e.code = j.error || "other"; throw e; }
    return j;
  }
  const errText = e => T[app.lang]["err_" + e.code] || t("err_other");

  function show(id){ view = id; for (const v of ["vHub", "vGame", "vEnd"]) $(v).hidden = v !== id; }
  function chrome(){
    document.documentElement.lang = app.lang;
    document.title = app.lang === "it" ? "Natale con Jjodel" : "Christmas with Jjodel";
    $("edition").textContent = t("edition");
    $("langBtn").textContent = t("lang");
    $("langBtn").hidden = view === "vGame";
    $("musicBtn").textContent = t(Sound.prefs.music ? "musicOn" : "musicOff");
    $("sfxBtn").textContent = t(Sound.prefs.sfx ? "sfxOn" : "sfxOff");
    $("backBtn").textContent = t("back");
    $("foot").innerHTML = t("foot");
  }
  function stopGame(){ if (stop) { try { stop(); } catch (e) {} stop = null; } }

  /* ---------- soprannome ---------- */
  function nickForm(el, onDone){
    el.innerHTML = '<form class="col" style="gap:8px"><label for="nick">' + t("nickLabel") + '</label>'
      + '<div class="row"><input id="nick" name="nick" maxlength="20" autocomplete="nickname" required>'
      + '<button class="cta sm" type="submit">' + t("enter") + '</button></div>'
      + '<p class="meta">' + t("nickHint") + '</p><p class="err" hidden></p></form>';
    const input = el.querySelector("input"), err = el.querySelector(".err");
    el.querySelector("form").addEventListener("submit", async ev => {
      ev.preventDefault(); Sound.ensure();
      const btn = ev.target.querySelector("button"); btn.disabled = true;
      try {
        app.player = await api("/api/players", { name: input.value });
        store.set("player", JSON.stringify(app.player)); app.me = null;
        onDone();
      } catch (e) {
        btn.disabled = false; err.hidden = false; err.textContent = errText(e);
      }
    });
  }
  function playerBox(){
    const el = $("playerBox"); if (!el) return;
    if (!app.player) return nickForm(el, () => { playerBox(); board(); });
    const me = app.me;
    el.innerHTML = '<p style="margin:0"><strong>' + t("hello", { n: esc(app.player.name) }) + '</strong> '
      + (me && me.rank ? t("total", { t: me.total }) + ", " + t("rank", { r: me.rank }) + "." : t("noScore")) + '</p>';
  }

  /* ---------- pagina iniziale e classifica ---------- */
  function hub(){
    stopGame(); current = null; show("vHub");
    const cards = app.order.map(id => {
      const g = app.games[id];
      return '<article class="card"><p class="meta">' + g.tag[app.lang] + '</p><h3>' + g.name[app.lang] + '</h3><p>' + g.blurb[app.lang] + '</p>'
        + '<div class="row"><button class="cta sm" type="button" data-play="' + id + '">' + t("play") + '</button>'
        + '<span class="meta">' + t("best") + ' <b data-best="' + id + '">–</b></span></div></article>';
    }).join("");
    $("vHub").innerHTML = '<div class="hubgrid"><div class="col">'
      + '<h1>' + t("title") + '</h1><p class="lede">' + t("lede") + '</p>'
      + '<div class="player" id="playerBox"></div><div class="cards">' + cards + '</div></div>'
      + '<aside class="board" id="board"></aside></div>';
    $("vHub").querySelectorAll("[data-play]").forEach(b => b.onclick = () => play(b.dataset.play));
    chrome(); playerBox(); board();
  }
  async function board(){
    const el = $("board"); if (!el) return;
    const tabs = ["all"].concat(app.order).map(id =>
      '<button type="button" data-tab="' + id + '" aria-pressed="' + (tab === id) + '">' + (id === "all" ? t("all") : app.games[id].name[app.lang]) + '</button>').join("");
    el.innerHTML = '<h2>' + t("board") + '</h2><div class="tabs">' + tabs + '</div><div id="lbBody"><p class="meta">…</p></div>';
    el.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; board(); });
    let data;
    try { data = await api("/api/leaderboard?game=" + tab + "&id=" + (app.player ? encodeURIComponent(app.player.id) : "")); }
    catch (e) { if ($("lbBody")) $("lbBody").innerHTML = '<p class="meta">' + t("offline") + '</p>'; return; }
    if (!$("lbBody")) return;
    $("lbBody").innerHTML = data.top.length
      ? '<ol class="lb">' + data.top.map((r, i) => '<li' + (r.me ? ' class="me"' : '') + '><span class="n">' + (i + 1) + '</span><span class="nm">' + esc(r.name) + '</span><span class="sc">' + r.score + '</span></li>').join("") + '</ol>'
      : '<p class="meta">' + t("empty") + '</p>';
    if (data.me) {
      app.me = data.me; playerBox();
      document.querySelectorAll("[data-best]").forEach(b => { const v = data.me.bests[b.dataset.best]; b.textContent = v == null ? "–" : v; });
    }
  }

  /* ---------- partita ---------- */
  function play(id){
    Sound.ensure(); stopGame(); current = id; show("vGame");
    $("vHub").innerHTML = "";   // una sola copia del modulo del soprannome nella pagina
    $("gameTitle").textContent = app.games[id].name[app.lang];
    $("hud").innerHTML = ""; $("gameRoot").innerHTML = "";
    chrome();
    stop = app.games[id].start($("gameRoot"), { hud: html => { $("hud").innerHTML = html; }, done: finish });
    scrollTo(0, 0);
  }
  // Chiamata dal mini-gioco a fine partita: titolo e riga di dettaglio sono suoi, il resto è comune.
  function finish(score, title, detail){
    stopGame(); last = { game: current, score, title, detail }; show("vEnd");
    Sound.fanfare();
    const g = app.games[current];
    $("vEnd").innerHTML = '<p class="meta">' + g.name[app.lang] + '</p><h2 class="big">' + title + '</h2>'
      + '<div class="score">' + score + '</div><p class="lede">' + detail + '</p>'
      + '<div class="player" id="saveBox"></div>'
      + '<div class="row"><button class="cta" id="againBtn" type="button">' + t("again") + '</button>'
      + '<button class="ghost" id="homeBtn" type="button">' + t("home") + '</button>'
      + '<button class="ghost" id="copyBtn" type="button">' + t("copy") + '</button></div>';
    $("againBtn").onclick = () => play(last.game);
    $("homeBtn").onclick = hub;
    $("copyBtn").onclick = async () => {
      try { await navigator.clipboard.writeText(t("share", { s: score, g: g.name[app.lang] })); $("copyBtn").textContent = t("copied"); } catch (e) {}
    };
    chrome(); submit(); scrollTo(0, 0);
  }
  async function submit(){
    const el = $("saveBox"); if (!el || !last) return;
    if (!app.player) { el.innerHTML = '<p style="margin:0">' + t("needNick") + '</p><div id="saveNick"></div>'; return nickForm($("saveNick"), submit); }
    el.innerHTML = '<p class="meta">' + t("saving") + '</p>';
    try {
      const r = await api("/api/scores", { id: app.player.id, token: app.player.token, game: last.game, score: last.score });
      app.me = r;
      el.innerHTML = '<p style="margin:0">' + t("saved") + ' ' + (r.record ? '<b>' + t("record") + '</b>' : t("notRecord", { b: r.bests[last.game] }))
        + ' ' + t("standing", { t: r.total, r: r.rank }) + '</p>';
    } catch (e) {
      if (e.code === "unknown_player" || e.code === "bad_token") {
        app.player = null; store.set("player", "");
        el.innerHTML = '<p class="err">' + t("err_unknown_player") + '</p><div id="saveNick"></div>';
        return nickForm($("saveNick"), submit);
      }
      el.innerHTML = '<p class="err">' + t("saveFail") + '</p><button class="ghost" id="retryBtn" type="button">' + t("retry") + '</button>';
      $("retryBtn").onclick = submit;
    }
  }

  /* ---------- neve ---------- */
  function snow(){
    const c = $("snow"), x = c.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W, H; const fl = [];
    const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; };
    size(); addEventListener("resize", () => { size(); if (still) draw(0); });
    for (let i = 0; i < 70; i++) fl.push({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.8, s: .0003 + Math.random() * .0007, p: Math.random() * 6.28 });
    function draw(ts){
      x.clearRect(0, 0, W, H); x.fillStyle = "rgba(243,246,250,.55)";
      for (const f of fl) {
        if (!still) { f.y += f.s; if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); } }
        x.beginPath(); x.arc((f.x + Math.sin(ts / 2600 + f.p) * .008) * W, f.y * H, f.r, 0, 6.28); x.fill();
      }
      if (!still) requestAnimationFrame(draw);
    }
    draw(0);
  }

  app.boot = function(){
    $("langBtn").onclick = () => {
      app.lang = app.lang === "it" ? "en" : "it"; store.set("lang", app.lang);
      hub();
    };
    $("musicBtn").onclick = () => { Sound.toggleMusic(); chrome(); };
    $("sfxBtn").onclick = () => { Sound.toggleSfx(); chrome(); };
    $("backBtn").onclick = hub;
    $("homeLink").onclick = e => { e.preventDefault(); hub(); };
    // la musica può partire solo dopo un gesto di chi gioca
    addEventListener("pointerdown", () => Sound.ensure(), { once: true });
    addEventListener("keydown", () => Sound.ensure(), { once: true });
    snow(); hub();
  };
  return app;
})();
