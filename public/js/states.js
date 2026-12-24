"use strict";
// Mini-gioco 3, "Slitta a stati": la slitta è una macchina a stati. Data una sequenza di eventi,
// chi gioca esegue il modello a mente e indica lo stato finale.
(function(){
  const T = {
    it: {
      round: "Turno", score: "Punti", right: "Giuste",
      intro: "La slitta parte sempre da <b>{s}</b>. Segui gli eventi sul diagramma e scegli lo stato finale. Un evento senza transizione dallo stato corrente viene ignorato.",
      keys: "Tastiera: <kbd>1</kbd>–<kbd>4</kbd> per scegliere, <kbd>Invio</kbd> per continuare.",
      events: "Eventi", ask: "In che stato è la slitta alla fine?",
      ok: "<strong>Giusto.</strong>", ko: "<strong>Sbagliato.</strong> Lo stato finale è <b>{s}</b>.", time: "<strong>Tempo scaduto.</strong> Lo stato finale è <b>{s}</b>.",
      trace: "Esecuzione", ignored: "ignorato", next: "Continua",
      title: "Simulazione terminata", detail: "Stati finali giusti: {r} su {n}."
    },
    en: {
      round: "Round", score: "Score", right: "Right",
      intro: "The sleigh always starts in <b>{s}</b>. Follow the events on the diagram and pick the final state. An event with no transition from the current state is ignored.",
      keys: "Keyboard: <kbd>1</kbd>–<kbd>4</kbd> to choose, <kbd>Enter</kbd> to continue.",
      events: "Events", ask: "Which state is the sleigh in at the end?",
      ok: "<strong>Right.</strong>", ko: "<strong>Wrong.</strong> The final state is <b>{s}</b>.", time: "<strong>Time is up.</strong> The final state is <b>{s}</b>.",
      trace: "Run", ignored: "ignored", next: "Continue",
      title: "Simulation finished", detail: "Right final states: {r} of {n}."
    }
  };
  const V = {
    it: { states: ["Ferma", "InCarico", "InVolo", "InConsegna"], ev: { load: "carica", takeoff: "decolla", land: "atterra", home: "rientra" } },
    en: { states: ["Parked", "Loading", "Flying", "Delivering"], ev: { load: "load", takeoff: "takeoff", land: "land", home: "home" } }
  };
  // stato -> evento -> stato (0 Ferma, 1 InCarico, 2 InVolo, 3 InConsegna)
  const TR = [ { load: 1 }, { takeoff: 2, home: 0 }, { land: 3, home: 0 }, { takeoff: 2, home: 0 } ];
  const EVENTS = ["load", "takeoff", "land", "home"];
  const LENGTHS = [3, 3, 4, 4, 5, 5, 6, 7], SECONDS = 20;
  const t = (k, p) => App.tr(T, k, p);

  function diagram(v){
    const S = [[20, 30], [290, 30], [290, 220], [20, 220]];   // angolo in alto a sinistra di ogni stato, 110 x 44
    const e = v.ev;
    return '<svg viewBox="0 0 420 294" role="img" aria-label="' + v.states.join(", ") + '">'
      + '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#9fb0c7"/></marker></defs>'
      + '<circle cx="8" cy="12" r="5" fill="#9fb0c7"/><path class="ed" d="M11 15L24 30" marker-end="url(#ah)"/>'
      + '<path class="ed" d="M130 42H290" marker-end="url(#ah)"/><text class="el" x="210" y="36" text-anchor="middle">' + e.load + '</text>'
      + '<path class="ed" d="M290 62H130" marker-end="url(#ah)"/><text class="el" x="210" y="78" text-anchor="middle">' + e.home + '</text>'
      + '<path class="ed" d="M355 74V220" marker-end="url(#ah)"/><text class="el" x="349" y="152" text-anchor="end">' + e.takeoff + '</text>'
      + '<path class="ed" d="M130 232H290" marker-end="url(#ah)"/><text class="el" x="210" y="226" text-anchor="middle">' + e.takeoff + '</text>'
      + '<path class="ed" d="M290 252H130" marker-end="url(#ah)"/><text class="el" x="210" y="268" text-anchor="middle">' + e.land + '</text>'
      + '<path class="ed" d="M65 220V74" marker-end="url(#ah)"/><text class="el" x="72" y="152">' + e.home + '</text>'
      + '<path class="ed" d="M292 222L128 72" marker-end="url(#ah)"/><text class="el" x="222" y="140">' + e.home + '</text>'
      + S.map((p, i) => '<g class="st" data-s="' + i + '"><rect x="' + p[0] + '" y="' + p[1] + '" width="110" height="44" rx="14"/><text x="' + (p[0] + 55) + '" y="' + (p[1] + 27) + '">' + v.states[i] + '</text></g>').join("")
      + '</svg>';
  }

  function start(root, ctx){
    const v = V[App.lang];
    let round = 0, score = 0, right = 0, phase = "ask", seq = [], goal = 0, remain = 0, lastT = 0, raf = 0, alive = true;

    root.innerHTML = '<div class="grid"><div class="col"><div class="fsm" id="sDia">' + diagram(v) + '</div>'
      + '<p class="meta">' + t("keys") + '</p></div>'
      + '<div class="stage"><p class="lede">' + t("intro", { s: v.states[0] }) + '</p>'
      + '<div class="timer" id="sTimer"><i id="sBar"></i></div>'
      + '<div><p class="meta">' + t("events") + '</p><div class="evs" id="sEvs"></div></div>'
      + '<div class="say" id="sSay" role="status"></div>'
      + '<div class="opts" id="sOpts">' + v.states.map((s, i) => '<button type="button" data-s="' + i + '">' + (i + 1) + ' · ' + s + '</button>').join("") + '</div>'
      + '<p class="trace" id="sTrace"></p></div></div>';
    const opts = Array.from(root.querySelectorAll("#sOpts button"));
    const nodes = Array.from(root.querySelectorAll("#sDia .st"));
    const say = (cls, html) => { const s = $("sSay"); s.className = "say " + cls; s.innerHTML = html; };
    function hud(){
      ctx.hud('<span>' + t("round") + ' <b>' + Math.min(round + 1, LENGTHS.length) + '/' + LENGTHS.length + '</b></span><span>' + t("score") + ' <b>' + score + '</b></span><span>' + t("right") + ' <b>' + right + '</b></span>');
    }
    function newRound(){
      if (round >= LENGTHS.length) return ctx.done(score, t("title"), t("detail", { r: right, n: LENGTHS.length }));
      // tre eventi su quattro sono validi dallo stato corrente, gli altri sono trabocchetti da ignorare
      let s = 0; seq = [];
      for (let i = 0; i < LENGTHS[round]; i++) {
        const ok = Object.keys(TR[s]), ev = rnd(4) ? pick(ok) : pick(EVENTS);
        seq.push(ev); if (TR[s][ev] !== undefined) s = TR[s][ev];
      }
      goal = s; phase = "ask"; remain = SECONDS * 1000; lastT = performance.now();
      $("sEvs").innerHTML = seq.map(e => '<span>' + v.ev[e] + '</span>').join('<i>→</i>');
      $("sTrace").textContent = "";
      nodes.forEach(n => n.setAttribute("class", "st"));
      opts.forEach(b => { b.disabled = false; b.className = ""; });
      say("", '<p>' + t("ask") + '</p>'); hud();
    }
    function answer(choice){
      if (phase !== "ask") return;
      phase = "feedback"; const ok = choice === goal;
      opts.forEach(b => { b.disabled = true; });
      opts[goal].className = "right"; nodes[goal].setAttribute("class", "st on");
      if (ok) {
        right++; score += Math.round(150 + 50 * Math.max(0, remain) / (SECONDS * 1000)); Sound.good();
      } else {
        Sound.bad();
        if (choice >= 0) { opts[choice].className = "wrong"; nodes[choice].setAttribute("class", "st ko"); }
      }
      let s = 0; const parts = [v.states[0]];
      for (const e of seq) {
        if (TR[s][e] !== undefined) { s = TR[s][e]; parts.push("—" + v.ev[e] + "→ " + v.states[s]); }
        else parts.push("—" + v.ev[e] + " (" + t("ignored") + ")");
      }
      $("sTrace").textContent = t("trace") + ": " + parts.join(" ");
      say(ok ? "ok" : "ko", '<p>' + (ok ? t("ok") : t(choice < 0 ? "time" : "ko", { s: v.states[goal] })) + '</p><button class="ghost" id="sNext" type="button">' + t("next") + '</button>');
      $("sNext").onclick = proceed; $("sNext").focus();
      round++; hud();
    }
    function proceed(){ if (phase === "feedback") newRound(); }
    function tick(now){
      if (!alive) return;
      if (phase === "ask") {
        remain -= now - lastT;
        const f = Math.max(0, remain / (SECONDS * 1000));
        $("sBar").style.transform = "scaleX(" + f + ")";
        $("sTimer").classList.toggle("low", f < .3);
        if (remain <= 0) answer(-1);
      }
      lastT = now; raf = requestAnimationFrame(tick);
    }
    function onKey(e){
      if (e.repeat) return;
      if (phase === "ask" && e.key >= "1" && e.key <= "4") { e.preventDefault(); answer(+e.key - 1); }
      else if (phase === "feedback" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); proceed(); }
    }
    const onVis = () => { lastT = performance.now(); };
    opts.forEach((b, i) => b.onclick = () => answer(i));
    addEventListener("keydown", onKey); document.addEventListener("visibilitychange", onVis);
    newRound(); raf = requestAnimationFrame(tick);
    return function stop(){
      alive = false; cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey); document.removeEventListener("visibilitychange", onVis);
    };
  }

  App.register("states", {
    name: { it: "Slitta a stati", en: "Stateful sleigh" },
    tag: { it: "Simulazione", en: "Simulation" },
    blurb: { it: "La slitta è una macchina a stati: esegui a mente gli eventi e indica lo stato finale in otto turni.",
             en: "The sleigh is a state machine: run the events in your head and name the final state over eight rounds." },
    start
  });
})();
