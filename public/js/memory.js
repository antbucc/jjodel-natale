"use strict";
// Mini-gioco 2, "Sintassi gemelle": un memory in cui ogni coppia è lo stesso elemento di modello
// in due notazioni, il diagramma e il testo.
(function(){
  const T = {
    it: {
      moves: "Mosse", pairs: "Coppie", time: "Tempo",
      intro: "Ogni elemento del modello ha due facce: il diagramma e il testo. Scopri due carte alla volta e abbina le notazioni dello stesso elemento. Meno mosse e meno tempo valgono più punti.",
      title: "Tutte le coppie trovate", detail: "{m} mosse in {s} secondi.",
      card: "Carta coperta", found: "Coppia trovata"
    },
    en: {
      moves: "Moves", pairs: "Pairs", time: "Time",
      intro: "Every model element has two faces: the diagram and the text. Turn two cards at a time and match the two notations of the same element. Fewer moves and less time score more.",
      title: "All pairs found", detail: "{m} moves in {s} seconds.",
      card: "Face-down card", found: "Pair found"
    }
  };
  const V = {
    it: { Gift:"Regalo", Child:"Bambino", Reindeer:"Renna", Category:"Categoria", weight:"peso", recipient:"destinatario", Flying:"InVolo", Parked:"Ferma", Loading:"InCarico", inv:"soloBuoni" },
    en: { Gift:"Gift", Child:"Child", Reindeer:"Reindeer", Category:"Category", weight:"weight", recipient:"recipient", Flying:"Flying", Parked:"Parked", Loading:"Loading", inv:"onlyNice" }
  };
  const t = (k, p) => App.tr(T, k, p);
  const box = (head, body, cls) => '<span class="d-box"><b' + (cls ? ' class="' + cls + '"' : '') + '>' + head + '</b>' + (body || '<i></i>') + '</span>';
  const st = n => '<span class="d-st">' + n + '</span>';
  // otto elementi: per ciascuno il testo e il diagramma
  const items = v => [
    { text: "class " + v.Reindeer + " { }", dia: box(v.Reindeer) },
    { text: "enum " + v.Category + " { … }", dia: box("<small>«enumeration»</small>" + v.Category) },
    { text: v.Gift + "." + v.weight + " : Int", dia: box(v.Gift, '<i class="hl">' + v.weight + " : Int</i>") },
    { text: v.Gift + "." + v.recipient + " -> " + v.Child, dia: box(v.Gift) + '<span class="d-ar">→</span>' + box(v.Child) },
    { text: "r1 : " + v.Gift, dia: box("r1 : " + v.Gift, null, "u") },
    { text: "state " + v.Loading, dia: st(v.Loading) },
    { text: v.Parked + " -> " + v.Flying, dia: st(v.Parked) + '<span class="d-ar">→</span>' + st(v.Flying) },
    { text: "inv " + v.inv, dia: '<span class="d-note">inv ' + v.inv + '</span>' }
  ];

  function start(root, ctx){
    const list = items(V[App.lang]);
    const cards = shuffle(list.flatMap((it, i) => [{ pair: i, kind: "txt", html: "<code>" + esc(it.text) + "</code>" }, { pair: i, kind: "dia", html: '<span class="d">' + it.dia + '</span>' }]));
    let open = [], moves = 0, found = 0, t0 = 0, clock = 0, lock = 0;

    root.innerHTML = '<div class="col"><p class="lede">' + t("intro") + '</p><div class="mem" id="mGrid">'
      + cards.map((c, i) => '<button type="button" class="' + c.kind + '" data-i="' + i + '" aria-label="' + t("card") + '">' + c.html + '</button>').join("") + '</div></div>';
    const btns = Array.from(root.querySelectorAll("#mGrid button"));
    const secs = () => t0 ? Math.round((Date.now() - t0) / 1000) : 0;
    function hud(){
      ctx.hud('<span>' + t("moves") + ' <b>' + moves + '</b></span><span>' + t("pairs") + ' <b>' + found + '/' + list.length + '</b></span><span>' + t("time") + ' <b>' + secs() + ' s</b></span>');
    }
    function flip(i){
      const b = btns[i];
      if (lock || b.classList.contains("up")) return;
      if (!t0) { t0 = Date.now(); clock = setInterval(hud, 1000); }
      b.classList.add("up"); b.removeAttribute("aria-label"); open.push(i); Sound.flip();
      if (open.length < 2) return;
      moves++;
      const [a, c] = open; open = [];
      if (cards[a].pair === cards[c].pair) {
        found++; Sound.good();
        for (const k of [a, c]) { btns[k].classList.add("done"); btns[k].disabled = true; }
        if (found === list.length) {
          clearInterval(clock); const s = secs();
          const score = Math.max(100, 1500 - 45 * (moves - list.length) - 3 * s);
          lock = setTimeout(() => ctx.done(score, t("title"), t("detail", { m: moves, s })), 700);
        }
      } else {
        lock = setTimeout(() => {
          for (const k of [a, c]) { btns[k].classList.remove("up"); btns[k].setAttribute("aria-label", t("card")); }
          lock = 0;
        }, 950);
      }
      hud();
    }
    btns.forEach((b, i) => b.onclick = () => flip(i));
    hud();
    return function stop(){ clearInterval(clock); clearTimeout(lock); };
  }

  App.register("memory", {
    name: { it: "Sintassi gemelle", en: "Twin syntaxes" },
    tag: { it: "Modelli come testo", en: "Models as text" },
    blurb: { it: "Un memory di sedici carte: abbina ogni diagramma al testo che descrive lo stesso elemento.",
             en: "A sixteen-card memory game: match each diagram with the text that describes the same element." },
    start
  });
})();
