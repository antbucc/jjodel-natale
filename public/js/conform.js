"use strict";
// Mini-gioco 1, "Conforme a Natale": ogni regalo è un oggetto del modello e va giudicato
// rispetto al metamodello, che cambia a ogni livello (tipi, poi enumerazione e vincolo, poi riferimento).
(function(){
  const T = {
    it: {
      mm: "Metamodello", ver: "Officina v",
      level: "Livello", gift: "Regalo", score: "Punti", lives: "Fiocchi", streak: "Serie",
      no: "← Non conforme", noSub: "rimanda agli elfi", yes: "Conforme →", yesSub: "carica sulla slitta",
      introTitle: "Valida i regali prima che la slitta parta",
      intro: "Leggi il metamodello a lato. Se l'oggetto è conforme caricalo sulla slitta, altrimenti rimandalo agli elfi. Hai tre fiocchi: ogni errore o tempo scaduto ne scioglie uno.",
      keys: "Tastiera: <kbd>←</kbd> non conforme, <kbd>→</kbd> conforme, <kbd>Invio</kbd> continua.",
      start: "Inizia",
      ask: "Questo oggetto è conforme al metamodello?",
      okValid: "<strong>Giusto.</strong> Conforme: è sulla slitta.", okInvalid: "<strong>Giusto.</strong> ",
      koValid: "<strong>Sbagliato.</strong> Era conforme al metamodello: poteva partire.", koInvalid: "<strong>Sbagliato.</strong> ",
      koTime: "<strong>Tempo scaduto.</strong> ", wasValid: "Era conforme.", next: "Continua",
      whyType: "<b>{a}</b> deve essere {T}, qui è {F}.",
      whyMissing: "Manca l'attributo obbligatorio <b>{a}</b>.",
      whyExtra: "L'attributo <b>{a}</b> non esiste nel metamodello.",
      whyCls: "La classe <b>{a}</b> non esiste nel metamodello.",
      whyEnum: "<b>{a}</b> non è un letterale di {T}.",
      whyRange: "Viola il vincolo <b>{c}</b>: {a} deve stare tra 1 e 20.",
      whyNoRef: "Manca <b>{a}</b>: la molteplicità è [1].",
      whyRefType: "<b>{a}</b> deve puntare a un oggetto {T}, non {F}.",
      whyNaughty: "Viola il vincolo <b>{c}</b>: il destinatario ha {a} = false.",
      betweenTitle: "Il metamodello è cambiato",
      between1: "Gli elfi hanno aggiunto l'enumerazione <b>Categoria</b> e un vincolo sul peso: la slitta regge da 1 a 20 kg per pacco. Le modifiche valgono subito, anche per i regali già in coda.",
      between2: "Ora ogni regalo ha un <b>destinatario</b>: esattamente un Bambino, e deve essere stato buono. Controlla anche l'oggetto collegato.",
      go: "Avanti al livello {n}",
      winTitle: "La slitta è partita", loseTitle: "I fiocchi si sono sciolti",
      detail: "Risposte giuste: {r} su {n}. {k}.",
      ranks: ["Elfo apprendista", "Elfo modellatore", "Metamodellista della slitta", "Custode della conformità"]
    },
    en: {
      mm: "Metamodel", ver: "Workshop v",
      level: "Level", gift: "Gift", score: "Score", lives: "Snowflakes", streak: "Streak",
      no: "← Does not conform", noSub: "back to the elves", yes: "Conforms →", yesSub: "load on the sleigh",
      introTitle: "Validate the gifts before the sleigh leaves",
      intro: "Read the metamodel on the side. If the object conforms, load it on the sleigh. Otherwise send it back to the elves. You have three snowflakes: each mistake or timeout melts one.",
      keys: "Keyboard: <kbd>←</kbd> does not conform, <kbd>→</kbd> conforms, <kbd>Enter</kbd> continue.",
      start: "Start",
      ask: "Does this object conform to the metamodel?",
      okValid: "<strong>Right.</strong> It conforms and is on the sleigh.", okInvalid: "<strong>Right.</strong> ",
      koValid: "<strong>Wrong.</strong> It conformed to the metamodel and could have left.", koInvalid: "<strong>Wrong.</strong> ",
      koTime: "<strong>Time is up.</strong> ", wasValid: "It conformed.", next: "Continue",
      whyType: "<b>{a}</b> must be {T}, here it is {F}.",
      whyMissing: "The required attribute <b>{a}</b> is missing.",
      whyExtra: "The attribute <b>{a}</b> is not in the metamodel.",
      whyCls: "The class <b>{a}</b> is not in the metamodel.",
      whyEnum: "<b>{a}</b> is not a literal of {T}.",
      whyRange: "It breaks the invariant <b>{c}</b>: {a} must be between 1 and 20.",
      whyNoRef: "<b>{a}</b> is missing: its multiplicity is [1].",
      whyRefType: "<b>{a}</b> must point to a {T} object, not a {F}.",
      whyNaughty: "It breaks the invariant <b>{c}</b>: the recipient has {a} = false.",
      betweenTitle: "The metamodel has changed",
      between1: "The elves added the <b>Category</b> enumeration and an invariant on weight: the sleigh takes 1 to 20 kg per parcel. Changes apply at once, also to the gifts already queued.",
      between2: "Every gift now has a <b>recipient</b>: exactly one Child, who must have been nice. Check the linked object too.",
      go: "On to level {n}",
      winTitle: "The sleigh has left", loseTitle: "The snowflakes have melted",
      detail: "Right answers: {r} of {n}. {k}.",
      ranks: ["Apprentice elf", "Modelling elf", "Sleigh metamodeller", "Keeper of conformance"]
    }
  };
  const V = {
    it: { Gift:"Regalo", Child:"Bambino", Reindeer:"Renna", Coal:"Carbone", Category:"Categoria",
          name:"nome", weight:"peso", fragile:"fragile", category:"categoria", recipient:"destinatario", nice:"buono", color:"colore",
          lits:["GIOCATTOLO","LIBRO","DOLCE"], badlit:"CARBONE", heavy:["pesante","tanto","un po'"], maybe:"forse", red:"rosso",
          inv1:"pesoOk", inv2:"soloBuoni",
          gifts:["Trenino","Orsetto","Puzzle","Slittino","Atlante","Panettone","Torrone","Robot","Aquilone","Fiabe","Trottola","Scacchi"],
          deer:["Cometa","Fulmine","Saltarello"] },
    en: { Gift:"Gift", Child:"Child", Reindeer:"Reindeer", Coal:"Coal", Category:"Category",
          name:"name", weight:"weight", fragile:"fragile", category:"category", recipient:"recipient", nice:"nice", color:"color",
          lits:["TOY","BOOK","SWEET"], badlit:"COAL", heavy:["heavy","a lot","a bit"], maybe:"maybe", red:"red",
          inv1:"weightOk", inv2:"onlyNice",
          gifts:["Toy train","Teddy bear","Puzzle","Sled","Atlas","Fruitcake","Nougat","Robot","Kite","Fairy tales","Spinning top","Chess set"],
          deer:["Comet","Blitzen","Dancer"] }
  };
  const CAT = [0,0,0,0,1,2,2,0,0,1,0,0];
  const KIDS = ["Ada","Alan","Grace","Edsger","Barbara","Linus","Margaret","Dennis","Radia"];
  const POOLS = [["tInt","tBool","tStr","missing","extra","cls"], ["enum","low","high"], ["noRef","refType","naughty"]];
  const PER_LEVEL = 8, SECONDS = [14,14,16];
  const q = s => '"' + s + '"';
  const t = (k, p) => App.tr(T, k, p);

  const MUT = {
    tInt(o,v){ o.slots[1].v = q(pick(v.heavy)); o.bad="s1"; o.why=t("whyType",{a:v.weight,T:"Int",F:"String"}); },
    tBool(o,v){ o.slots[2].v = q(v.maybe); o.bad="s2"; o.why=t("whyType",{a:v.fragile,T:"Boolean",F:"String"}); },
    tStr(o,v){ o.slots[0].v = String(10+rnd(90)); o.bad="s0"; o.why=t("whyType",{a:v.name,T:"String",F:"Int"}); },
    missing(o){ const i=rnd(o.slots.length), k=o.slots[i].k; o.slots.splice(i,1); o.bad="box"; o.why=t("whyMissing",{a:k}); },
    extra(o,v){ o.slots.push({k:v.color,v:q(v.red)}); o.bad="s"+(o.slots.length-1); o.why=t("whyExtra",{a:v.color}); },
    cls(o,v){ o.cls=v.Coal; o.bad="hdr"; o.why=t("whyCls",{a:v.Coal}); },
    enum(o,v){ o.slots[3].v=v.badlit; o.bad="s3"; o.why=t("whyEnum",{a:v.badlit,T:v.Category}); },
    low(o,v){ o.slots[1].v=pick(["0","-2"]); o.bad="s1"; o.why=t("whyRange",{c:v.inv1,a:v.weight}); },
    high(o,v){ o.slots[1].v=String(21+rnd(18)); o.bad="s1"; o.why=t("whyRange",{c:v.inv1,a:v.weight}); },
    noRef(o,v){ o.child=null; o.noRef=true; o.bad="ref"; o.why=t("whyNoRef",{a:v.recipient}); },
    refType(o,v){ o.child={id:"rn"+(1+rnd(8)),cls:v.Reindeer,slots:[{k:v.name,v:q(pick(v.deer))}]}; o.bad="chdr"; o.why=t("whyRefType",{a:v.recipient,T:v.Child,F:v.Reindeer}); },
    naughty(o,v){ o.child.slots[1].v="false"; o.bad="c1"; o.why=t("whyNaughty",{c:v.inv2,a:v.nice}); }
  };

  function start(root, ctx){
    const v = V[App.lang];
    let S = { level:0, idx:0, score:0, lives:3, streak:0, right:0, seen:0 };
    let queue = [], cur = null, phase = "intro", remain = 0, lastT = 0, seq = 0, autoNext = 0, raf = 0, alive = true;

    root.innerHTML = '<div class="grid"><aside class="mm" id="cMM"></aside><div class="stage">'
      + '<div class="stage" id="cIntro"><h2 class="big">' + t("introTitle") + '</h2><p class="lede">' + t("intro") + '</p>'
      + '<button class="cta" id="cStart" type="button">' + t("start") + '</button><p class="meta">' + t("keys") + '</p></div>'
      + '<div class="stage" id="cPlay" hidden><div class="timer" id="cTimer"><i id="cBar"></i></div>'
      + '<div class="belt"><div class="gift" id="cGift"></div></div><div class="say" id="cSay" role="status"></div>'
      + '<div class="judge"><button class="no" id="cNo" type="button">' + t("no") + '<small>' + t("noSub") + '</small></button>'
      + '<button class="yes" id="cYes" type="button">' + t("yes") + '<small>' + t("yesSub") + '</small></button></div></div>'
      + '<div class="stage" id="cBetween" hidden></div></div></div>';
    const show = id => { for (const x of ["cIntro","cPlay","cBetween"]) $(x).hidden = x !== id; };

    function make(level, mut){
      const gi = rnd(v.gifts.length);
      const w = level===0 ? 1+rnd(30) : (rnd(4)===0 ? 20 : 1+rnd(20));
      const o = { id:"r"+(++seq), cls:v.Gift, valid:!mut, bad:null, why:"", child:null, noRef:false,
        slots:[ {k:v.name,v:q(v.gifts[gi])}, {k:v.weight,v:String(w)}, {k:v.fragile,v:rnd(2)?"true":"false"} ] };
      if (level>=1) o.slots.push({k:v.category,v:v.lits[CAT[gi]]});
      if (level>=2) o.child = { id:"b"+(1+rnd(9)), cls:v.Child, slots:[{k:v.name,v:q(pick(KIDS))},{k:v.nice,v:"true"}] };
      if (mut) MUT[mut](o,v);
      return o;
    }
    function buildQueue(level){
      const muts = level===0 ? shuffle(POOLS[0].slice()).slice(0,4) : POOLS[level].concat(pick(POOLS.slice(0,level).flat()));
      return shuffle(muts.concat([null,null,null,null])).map(m => make(level,m));
    }
    function objHTML(o, main, reveal){
      const b = reveal ? cur.bad : null, pre = main ? "s" : "c";
      const hdBad = (main && b==="hdr") || (!main && b==="chdr");
      return '<div class="obj '+(main?"main":"small")+(main && b==="box"?" badbox":"")+'">'
        + '<div class="hd'+(hdBad?" bad":"")+'"><span>'+o.id+" : "+o.cls+'</span></div><ul>'
        + o.slots.map((s,i)=>'<li'+(b===pre+i?' class="bad"':'')+'>'+s.k+" = "+esc(s.v)+'</li>').join("") + '</ul></div>';
    }
    function drawGift(reveal){
      let h = objHTML(cur,true,reveal);
      if (cur.child) h += '<div class="link">'+v.recipient+' ▾</div>' + objHTML(cur.child,false,reveal);
      else if (cur.noRef) h += '<div class="link none">'+v.recipient+' = ∅</div>';
      $("cGift").innerHTML = h;
    }
    function drawMM(level, markNew){
      const n = l => markNew && level===l ? " isnew" : "";
      let h = '<h2><span>'+t("mm")+'</span><em>'+t("ver")+(level+1)+'</em></h2>';
      h += '<div class="cls"><div class="hd">'+v.Gift+'</div><ul>'
         + '<li>'+v.name+' : <u>String</u></li><li>'+v.weight+' : <u>Int</u></li><li>'+v.fragile+' : <u>Boolean</u></li>'
         + (level>=1 ? '<li class="'+n(1).trim()+'">'+v.category+' : <u>'+v.Category+'</u></li>' : '') + '</ul></div>';
      if (level>=2) h += '<div class="assoc"><b>'+v.recipient+'</b> [1] ▾</div>'
         + '<div class="cls'+n(2)+'"><div class="hd">'+v.Child+'</div><ul><li>'+v.name+' : <u>String</u></li><li>'+v.nice+' : <u>Boolean</u></li></ul></div>';
      if (level>=1) h += '<div class="cls'+n(1)+'"><div class="hd"><small>«enumeration»</small>'+v.Category+'</div><ul>'+v.lits.map(l=>'<li>'+l+'</li>').join("")+'</ul></div>'
         + '<div class="note'+n(1)+'"><small>inv '+v.inv1+'</small>self.'+v.weight+' &gt; 0 and self.'+v.weight+' &lt;= 20</div>';
      if (level>=2) h += '<div class="note'+n(2)+'"><small>inv '+v.inv2+'</small>self.'+v.recipient+'.'+v.nice+' = true</div>';
      $("cMM").innerHTML = h;
    }
    function hud(){
      const flakes = "❄".repeat(S.lives) + "<i>" + "❄".repeat(3-S.lives) + "</i>";
      ctx.hud('<span>'+t("level")+' <b>'+(S.level+1)+'/3</b></span>'
        + '<span>'+t("gift")+' <b>'+Math.min(S.idx+1,PER_LEVEL)+'/'+PER_LEVEL+'</b></span>'
        + '<span>'+t("score")+' <b>'+S.score+'</b></span>'
        + '<span class="streak">'+t("streak")+' <b>×'+S.streak+'</b></span>'
        + '<span class="lives">'+t("lives")+' <b>'+flakes+'</b></span>');
    }
    const say = (cls, html) => { const s = $("cSay"); s.className = "say " + cls; s.innerHTML = html; };

    function nextGift(){
      clearTimeout(autoNext);
      if (S.idx >= PER_LEVEL) return S.level >= 2 ? end(true) : between();
      cur = queue[S.idx]; phase = "judge";
      remain = SECONDS[S.level]*1000; lastT = performance.now();
      const g = $("cGift"); g.className = "gift"; void g.offsetWidth; g.className = "gift in"; drawGift(false);
      say("", '<p>'+t("ask")+'</p>');
      $("cNo").disabled = $("cYes").disabled = false; hud();
    }
    function answer(saysValid, timeout){
      if (phase !== "judge") return;
      phase = "feedback"; S.seen++;
      $("cNo").disabled = $("cYes").disabled = true;
      if (!timeout && saysValid === cur.valid) {
        S.streak++; S.right++;
        const frac = Math.max(0,remain)/(SECONDS[S.level]*1000);
        S.score += Math.round((40 + 20*frac) * (1 + Math.min(S.streak-1,5)*0.1));
        Sound.good();
        if (!cur.valid) drawGift(true);
        $("cGift").classList.add(cur.valid ? "right" : "left");
        say("ok", '<p>'+(cur.valid ? t("okValid") : t("okInvalid")+cur.why)+'</p>');
        S.idx++; hud();
        autoNext = setTimeout(nextGift, cur.valid ? 750 : 1600);
      } else {
        S.streak = 0; S.lives--; Sound.bad(); drawGift(true);
        const msg = timeout ? t("koTime")+(cur.valid ? t("wasValid") : cur.why) : cur.valid ? t("koValid") : t("koInvalid")+cur.why;
        say("ko", '<p>'+msg+'</p><button class="ghost" id="cNext" type="button">'+t("next")+'</button>');
        $("cNext").onclick = proceed; $("cNext").focus();
        S.idx++; hud();
      }
    }
    function proceed(){ if (phase !== "feedback") return; if (S.lives <= 0) return end(false); nextGift(); }
    function between(){
      phase = "between"; S.level++; S.idx = 0; queue = buildQueue(S.level); drawMM(S.level,true);
      $("cBetween").innerHTML = '<p class="meta">'+t("level")+' '+(S.level+1)+'/3</p><h2 class="big">'+t("betweenTitle")+'</h2>'
        + '<p class="lede">'+t("between"+S.level)+'</p><button class="cta" id="cGo" type="button">'+t("go",{n:S.level+1})+'</button>';
      $("cGo").onclick = () => { show("cPlay"); nextGift(); };
      show("cBetween"); hud(); $("cGo").focus();
    }
    function end(win){
      phase = "end";
      const rank = T[App.lang].ranks[S.score>=1250 ? 3 : S.score>=850 ? 2 : S.score>=380 ? 1 : 0];
      ctx.done(S.score, t(win ? "winTitle" : "loseTitle"), t("detail", { r:S.right, n:S.seen, k:rank }));
    }
    function tick(now){
      if (!alive) return;
      if (phase === "judge") {
        remain -= now - lastT;
        const f = Math.max(0, remain/(SECONDS[S.level]*1000));
        $("cBar").style.transform = "scaleX("+f+")";
        $("cTimer").classList.toggle("low", f < .3);
        if (remain <= 0) answer(false,true);
      }
      lastT = now; raf = requestAnimationFrame(tick);
    }
    function onKey(e){
      if (e.repeat) return;
      if (phase === "judge") {
        if (e.key==="ArrowLeft"||e.key==="a") { e.preventDefault(); answer(false); }
        else if (e.key==="ArrowRight"||e.key==="d") { e.preventDefault(); answer(true); }
      } else if (phase === "feedback" && (e.key==="Enter"||e.key===" ") && $("cNext")) { e.preventDefault(); proceed(); }
    }
    const onVis = () => { lastT = performance.now(); };

    $("cNo").onclick = () => answer(false);
    $("cYes").onclick = () => answer(true);
    $("cStart").onclick = () => { queue = buildQueue(0); show("cPlay"); nextGift(); };
    addEventListener("keydown", onKey); document.addEventListener("visibilitychange", onVis);
    drawMM(0,false); hud(); raf = requestAnimationFrame(tick);

    return function stop(){
      alive = false; cancelAnimationFrame(raf); clearTimeout(autoNext);
      removeEventListener("keydown", onKey); document.removeEventListener("visibilitychange", onVis);
    };
  }

  App.register("conform", {
    name: { it: "Conforme a Natale", en: "Conforms to Christmas" },
    tag: { it: "Validazione", en: "Validation" },
    blurb: { it: "Ogni regalo è un oggetto: decidi a tempo se è conforme al metamodello, che cambia a ogni livello.",
             en: "Every gift is an object: decide against the clock whether it conforms to a metamodel that changes at each level." },
    start
  });
})();
