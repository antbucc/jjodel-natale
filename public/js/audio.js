"use strict";
// Suoni del gioco e musica di sottofondo, generati con Web Audio: nessun file audio.
// La musica è un carillon a basso volume che alterna due canti tradizionali di pubblico dominio.
const Sound = (function(){
  let ac = null, musicGain = null, timer = 0, nextAt = 0, tune = 0, pos = 0;
  const prefs = { music: true, sfx: true };
  try {
    if (localStorage.getItem("jjxmas.music") === "0") prefs.music = false;
    if (localStorage.getItem("jjxmas.sfx") === "0") prefs.sfx = false;
  } catch (e) {}

  const SEMI = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
  const freq = n => 440 * Math.pow(2, (SEMI[n[0]] + (+n[1] - 4) * 12 - 9) / 12);
  // "nota/durata in battiti"; "-" è una pausa
  const parse = s => s.trim().split(/\s+/).map(x => { const [n, d] = x.split("/"); return [n === "-" ? 0 : freq(n), +d]; });
  const A = "E5/1 E5/1 E5/2 E5/1 E5/1 E5/2 E5/1 G5/1 C5/1.5 D5/.5 E5/4 ";
  const TUNES = [
    { bpm: 104, notes: parse(A + "F5/1 F5/1 F5/1.5 F5/.5 F5/1 E5/1 E5/1 E5/.5 E5/.5 E5/1 D5/1 D5/1 E5/1 D5/2 G5/2 "
                           + A + "F5/1 F5/1 F5/1.5 F5/.5 F5/1 E5/1 E5/1 E5/.5 E5/.5 G5/1 G5/1 F5/1 D5/1 C5/4 -/4") },
    { bpm: 76, notes: parse("G4/1.5 A4/.5 G4/1 E4/3 G4/1.5 A4/.5 G4/1 E4/3 D5/2 D5/1 B4/3 C5/2 C5/1 G4/3 "
                          + "A4/2 A4/1 C5/1.5 B4/.5 A4/1 G4/1.5 A4/.5 G4/1 E4/3 A4/2 A4/1 C5/1.5 B4/.5 A4/1 G4/1.5 A4/.5 G4/1 E4/3 "
                          + "D5/2 D5/1 F5/1.5 D5/.5 B4/1 C5/3 E5/3 C5/1 G4/1 E4/1 G4/1.5 F4/.5 D4/1 C4/3 -/6") }
  ];

  function ensure(){
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        musicGain = ac.createGain(); musicGain.gain.value = 0.045; musicGain.connect(ac.destination);
      } catch (e) { return; }
    }
    if (ac.state === "suspended") ac.resume().catch(() => {});
    if (prefs.music) startMusic();
  }
  function chime(f, at, len){
    // due sinusoidi che si spengono piano: il timbro di un carillon
    for (const [mult, vol] of [[1, 1], [2, 0.28]]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = f * mult;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(vol, at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.9, len * 1.6));
      o.connect(g).connect(musicGain); o.start(at); o.stop(at + Math.max(0.9, len * 1.6) + 0.05);
    }
  }
  function pump(){
    if (!ac || !prefs.music) return;
    while (nextAt < ac.currentTime + 0.5) {
      const t = TUNES[tune], [f, beats] = t.notes[pos], len = beats * 60 / t.bpm;
      if (f) chime(f, nextAt, len);
      nextAt += len;
      if (++pos >= t.notes.length) { pos = 0; tune = (tune + 1) % TUNES.length; }
    }
  }
  function startMusic(){
    if (timer || !ac) return;
    nextAt = ac.currentTime + 0.3;
    timer = setInterval(pump, 150); pump();
  }
  function stopMusic(){ clearInterval(timer); timer = 0; }

  function beep(f, d, type, at){
    if (!prefs.sfx || !ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + (at || 0);
    o.type = type || "triangle"; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.1, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + d + 0.02);
  }
  const save = (k, v) => { try { localStorage.setItem("jjxmas." + k, v ? "1" : "0"); } catch (e) {} };

  return {
    prefs, ensure, beep,
    good(){ beep(660, 0.09); beep(880, 0.12, "triangle", 0.09); },
    bad(){ beep(180, 0.25, "sawtooth"); },
    flip(){ beep(520, 0.05, "sine"); },
    fanfare(){ [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => beep(f, 0.22, "triangle", i * 0.13)); },
    toggleMusic(){ prefs.music = !prefs.music; save("music", prefs.music); if (prefs.music) ensure(); else stopMusic(); },
    toggleSfx(){ prefs.sfx = !prefs.sfx; save("sfx", prefs.sfx); if (prefs.sfx) ensure(); }
  };
})();
