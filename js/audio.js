// Every sound in the game is made here with maths. There are no sound files.
const Sound = (() => {
  let ac, master, musicBus, sfxBus, noiseBuf, motor;
  let musicOn = STORE.vhMusic !== '0', sfxOn = STORE.vhSfx !== '0';
  const SCALES = { major: [0,2,4,5,7,9,11], minor: [0,2,3,5,7,8,10], dorian: [0,2,3,5,7,9,10], harm: [0,2,3,5,7,8,11], lydian: [0,2,4,6,7,9,11] };
  // Melodies are eight bars of eight notes. Numbers are steps of the scale, a dot is a rest.
  const SONGS = {
    menu:     { root: 60, scale: 'major',  bpm: 118, lead: 'square',   ch: [0,5,3,4,0,5,3,0], m: '4 . 4 5 4 2 0 . 5 . 5 6 7 5 2 . 3 . 5 7 5 3 5 . 4 . 6 8 6 4 . . 4 . 4 5 4 2 0 . 5 . 7 9 7 5 4 . 3 5 7 . 6 . 4 . 7 . 4 . 7 . . .' },
    living:   { root: 55, scale: 'major',  bpm: 126, lead: 'square',   ch: [0,0,3,3,4,3,0,4], m: '7 . 9 . 11 . 9 11 . 12 11 . 9 . 7 . 10 . 12 . 14 . 12 14 . 15 14 . 12 . 10 . 11 . 13 . 15 . 13 15 14 . 12 . 10 . 12 . 11 . 9 . 7 . 9 . 11 11 . 11 13 . 15 .' },
    kitchen:  { root: 53, scale: 'major',  bpm: 140, lead: 'triangle', ch: [0,4,4,0,0,3,4,0], m: '7 9 11 9 7 9 11 . 13 11 8 11 13 . 11 . 15 13 11 13 15 . 13 . 14 . 11 . 9 . 7 . 7 9 11 9 14 . 11 . 12 10 12 14 16 . 14 . 15 13 11 13 11 8 11 . 14 . 14 . 14 . . .' },
    play:     { root: 62, scale: 'major',  bpm: 144, lead: 'square',   ch: [0,5,3,4,0,5,1,4], m: '7 . 9 7 4 . 7 . 5 . 7 5 2 . 5 . 3 5 7 9 10 . 9 . 8 . 6 . 4 . . . 7 7 9 . 11 . 9 . 12 . 9 . 7 . 5 . 8 . 5 8 10 . 8 . 11 . 8 . 6 . 4 .' },
    dad:      { root: 60, scale: 'dorian', bpm: 112, lead: 'triangle', ch: [0,0,3,3,0,5,4,0], m: '7 . . 9 11 . 10 9 7 . 6 . 7 . . . 10 . . 12 14 . 13 12 10 . 9 . 10 . . . 14 . . 13 11 . 9 . 12 . 14 . 16 . 14 . 15 . 13 . 11 . 10 . 7 . 9 . 7 . . .' },
    basement: { root: 57, scale: 'harm',   bpm: 116, lead: 'square',   ch: [0,0,5,4,0,3,4,0], m: '7 . 11 . 10 . 9 . 7 . 8 . 9 . . . 5 . 7 . 5 . 4 5 4 . 6 . 8 . . . 7 9 11 14 . 11 9 . 10 12 14 17 . 14 12 . 11 . 13 . 15 . 13 . 14 . 11 . 7 . . .' },
    moon:     { root: 64, scale: 'lydian', bpm: 122, lead: 'triangle', ch: [0,1,0,1,5,4,1,0], m: '7 . . 8 9 . 11 . 10 . 8 . 5 . . . 9 . . 8 7 . 4 . 5 . 8 . 10 . . . 12 . 9 . 7 . 5 . 11 . 8 . 6 . 4 . 5 . 8 . 10 . 8 . 7 . . . 7 . . .' },
    park:     { root: 57, scale: 'major',  bpm: 134, lead: 'triangle', ch: [0,3,4,0,5,3,4,0], m: '7 9 . 11 . 9 7 . 10 . 12 10 . 8 10 . 11 13 . 11 8 . 11 . 9 . 7 . 4 . . . 9 . 9 11 12 . 9 . 10 12 . 14 . 12 10 . 11 . 13 . 15 13 11 . 14 . 11 9 7 . . .' },
    ship:     { root: 50, scale: 'dorian', bpm: 132, lead: 'square',   ch: [0,0,3,3,5,4,0,4], m: '14 . 11 . 9 11 . 7 14 . 16 . 14 . 11 . 17 . 14 . 12 14 . 10 17 . 15 . 14 . 12 . 16 . 14 12 . 9 12 . 15 . 13 11 . 8 11 . 14 . 11 9 7 . 9 11 13 . 11 . 15 . . .' },
    boss:     { root: 52, scale: 'minor',  bpm: 158, lead: 'sawtooth', ch: [0,0,5,6,0,0,3,4], m: '7 7 . 7 9 . 10 . 11 . 10 9 7 . . . 12 12 . 12 14 . 16 . 15 . 13 . 15 . . . 14 14 . 14 13 . 11 . 9 . 10 11 9 . 7 . 10 . 12 . 14 . 12 . 11 . 13 . 15 . . .' },
  };
  for (const k in SONGS) SONGS[k].m = SONGS[k].m.split(' ').map(x => x === '.' ? null : +x);

  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const deg = (s, d) => { const sc = SCALES[s.scale]; return s.root + 12 * Math.floor(d / 7) + sc[((d % 7) + 7) % 7]; };

  function graph(ctx) {
    ac = ctx;
    master = ac.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 6;
    const out = ac.createGain(); out.gain.value = 1.0; master.connect(out); out.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = musicOn ? 0.62 : 0; musicBus.connect(master);
    sfxBus = ac.createGain(); sfxBus.gain.value = sfxOn ? 1.4 : 0; sfxBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function init() {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; graph(new C()); setInterval(tick, 40); }
    if (ac.state !== 'running') ac.resume(); // iPhones also use 'interrupted', after a call or switching apps
  }
  function tone(bus, type, f0, f1, t, dur, vol, atk = 0.005) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(bus, t, dur, vol, type, f0, f1 = f0, q = 1) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }

  // ---- music ----
  let song = null, step = 0, nextT = 0, speed = 1, paused = false;
  function playStep(s, i, t, len) {
    const pass = Math.floor(i / 128) % 2, st = i % 128, e = st >> 1, bar = e >> 3, off = st & 1, ch = s.ch[bar], b = e & 7;
    if (!off) {
      const n = s.m[e];
      if (n !== null) {
        let hold = 1; while (hold < 3 && e + hold < 64 && s.m[e + hold] === null) hold++;
        const v = s.lead === 'triangle' ? 0.26 : 0.1;
        tone(musicBus, s.lead, hz(deg(s, n)), hz(deg(s, n)), t, len * 2 * hold * 0.9, v);
        if (pass) tone(musicBus, 'triangle', hz(deg(s, n + 2)), hz(deg(s, n + 2)), t, len * 2 * hold * 0.8, 0.09);
      }
      const bassN = [0, null, 0, 4, null, 0, 4, 0][b];
      if (bassN !== null) { const f = hz(deg(s, ch + bassN) - (s.root > 58 ? 24 : 12)); tone(musicBus, 'triangle', f, f, t, len * 1.8, 0.34); }
      if (b % 2) for (const k of [0, 2, 4]) { const f = hz(deg(s, ch + k)); tone(musicBus, 'square', f, f, t, len * 0.9, 0.022); }
      if (b === 0 || b === 4 || (b === 3 && bar % 2)) tone(musicBus, 'sine', 150, 42, t, 0.16, 0.6);
      if (b === 2 || b === 6) { noise(musicBus, t, 0.13, 0.2, 'highpass', 1500); tone(musicBus, 'triangle', 220, 140, t, 0.08, 0.16); }
    }
    noise(musicBus, t, off ? 0.03 : 0.05, off ? 0.03 : 0.06, 'highpass', 7500);
    if (pass) { const f = hz(deg(s, ch + [0, 2, 4, 7][st % 4]) + 12); tone(musicBus, 'square', f, f, t, len * 0.7, 0.018); }
  }

  // ---- tunes the kids can pick in Settings (bounce = the game's own songs) ----
  // Notes are MIDI numbers (60 is middle C). "60 2" means note 60 for two beats, "r 1" is a rest.
  const TUNES = {
    box: { bpm: 96, voices: [
      { wave: 'bell', vol: .16, env: [.003, 1.2], notes: '76 1 79 1 81 1 79 1 76 1 74 1 72 2 74 1 76 1 79 1 76 1 74 1 72 1 69 2 72 1 74 1 76 1 74 1 72 2 r 2' },
      { wave: 'sine', vol: .18, env: [.01, 1.6], notes: '60 2 55 2 57 2 52 2 53 2 48 2 55 2 50 2' } ] },
    marimba: { bpm: 120, voices: [
      { wave: 'pluck', vol: .2, env: [.002, .35], notes: '67 .5 72 .5 76 .5 72 .5 74 .5 77 .5 81 .5 77 .5 79 1 76 1 74 1 72 1 74 .5 77 .5 79 .5 81 .5 84 .5 81 .5 79 1 r 1' },
      { wave: 'pluck', vol: .16, env: [.002, .6], notes: '36 1 43 1 41 1 43 1 36 1 43 1 45 1 41 1' } ] },
    space: { bpm: 84, voices: [
      { wave: 'pad', vol: .06, env: [.6, .4], notes: '60 4 57 4 53 4 55 4', chord: true },
      { wave: 'triangle', vol: .17, env: [.01, .5], notes: '79 1 76 1 81 1 79 1 72 1 76 1 77 1 79 1 74 1 79 1 81 1 83 1 67 1 71 1 74 1 76 1' } ] },
  };
  for (const k in TUNES) for (const v of TUNES[k].voices) v.parsed = parseNotes(v.notes);
  function parseNotes(str) {
    const t = str.trim().split(/\s+/), out = [];
    for (let i = 0; i < t.length; i += 2) out.push({ n: t[i] === 'r' ? null : +t[i], b: +t[i + 1] });
    return out;
  }
  let tune = ['box', 'marimba', 'space'].includes(STORE.vhTune) ? STORE.vhTune : 'bounce';
  let track = null, trackT = 0, lastName = 'menu';
  const mtof = m => 440 * 2 ** ((m - 69) / 12);
  function tuneTone(wave, f, t, dur, vol, env) {
    if (wave === 'pad') {
      for (const d of [-7, 0, 7]) {
        const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d;
        lp.type = 'lowpass'; lp.frequency.value = 900;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol / 3, t + env[0]);
        g.gain.setValueAtTime(vol / 3, t + dur - env[1]); g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(lp); lp.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + .05);
      }
      return;
    }
    const end = t + Math.max(env[1], dur), o = ac.createOscillator(), g = ac.createGain();
    if (wave === 'bell') { // a sine with a quieter, higher partial that dies quickly
      const p = ac.createOscillator(), pg = ac.createGain();
      p.type = 'sine'; p.frequency.value = f * 3.01;
      pg.gain.setValueAtTime(vol * .35, t); pg.gain.exponentialRampToValueAtTime(0.0001, t + .5);
      p.connect(pg); pg.connect(musicBus); p.start(t); p.stop(t + .6);
    }
    o.type = wave === 'bell' || wave === 'pluck' ? 'sine' : wave;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + env[0]);
    g.gain.exponentialRampToValueAtTime(0.0008, end);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(end + .05);
  }
  // Plays one loop of a tune from time t0 and returns its length in seconds.
  function playTune(tr, t0) {
    const beat = 60 / tr.bpm;
    let len = 0;
    for (const v of tr.voices) {
      let t = t0;
      for (const { n, b } of v.parsed) {
        if (n !== null) {
          const dur = b * beat * .92;
          if (v.chord) for (const m of [n, n + 4, n + 7]) tuneTone('pad', mtof(m), t, dur, v.vol, v.env);
          else tuneTone(v.wave, mtof(n), t, dur, v.vol, v.env);
        }
        t += b * beat;
      }
      len = Math.max(len, t - t0);
    }
    return len;
  }
  function tick() {
    if (track && !paused && ac.state === 'running') {
      if (trackT < ac.currentTime - 0.3) trackT = ac.currentTime + 0.05;
      while (trackT < ac.currentTime + 0.16) trackT += playTune(track, trackT);
      return;
    }
    if (!song || paused || ac.state !== 'running') return;
    if (nextT < ac.currentTime - 0.3) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.16) { const len = 15 / (song.bpm * speed); playStep(song, step++, nextT, len); nextT += len; }
  }
  function music(name) {
    init(); if (!ac) return; speed = 1; paused = false; lastName = name;
    if (tune !== 'bounce' && name !== 'boss') { // the boss fight keeps its own song
      if (track === TUNES[tune]) return;
      song = null; track = TUNES[tune]; trackT = ac.currentTime + 0.08; return;
    }
    track = null;
    if (song === (SONGS[name] || null)) return;
    song = SONGS[name] || null; step = 0; nextT = ac.currentTime + 0.08;
  }
  // Changing tune cuts off everything the old tune has already scheduled (a whole loop is queued
  // ahead) by swapping in a new music bus. Tapping the same tune again restarts it.
  function setTune(id) {
    tune = id; STORE.vhTune = id; track = null; song = null;
    if (!ac) return;
    musicBus.disconnect(); musicBus = ac.createGain(); musicBus.gain.value = musicOn ? 0.62 : 0; musicBus.connect(master);
    trackT = 0; music(lastName);
  }

  // ---- vacuum motor ----
  function vacuum(on, id, load = 0) {
    if (!ac) return;
    if (!motor) {
      const n = ac.createBufferSource(), f = ac.createBiquadFilter(), o = ac.createOscillator(), o2 = ac.createOscillator(), og = ac.createGain(), g = ac.createGain();
      n.buffer = noiseBuf; n.loop = true; f.type = 'bandpass'; f.Q.value = 0.8; o.type = 'sawtooth'; o2.type = 'triangle'; og.gain.value = 0.09; g.gain.value = 0;
      n.connect(f); f.connect(g); o.connect(og); o2.connect(og); og.connect(g); g.connect(sfxBus); n.start(); o.start(); o2.start();
      motor = { f, o, o2, g };
    }
    const t = ac.currentTime, base = { v16: 230, v12: 175, v8: 130 }[id] || 170;
    motor.g.gain.setTargetAtTime(on ? 0.1 : 0, t, on ? 0.04 : 0.09);
    motor.o.frequency.setTargetAtTime(on ? base * (1 - load * 0.18) : 50, t, 0.09);
    motor.o2.frequency.setTargetAtTime(on ? base * 3.02 * (1 - load * 0.18) : 90, t, 0.09);
    motor.f.frequency.setTargetAtTime(on ? base * 7 - load * 500 : 300, t, 0.08);
  }

  // ---- effects ----
  const PENTA = [0, 2, 4, 7, 9];
  const FX = {
    pop(t, combo = 0) { const c = Math.min(combo, 14), n = 67 + 12 * Math.floor(c / 5) + PENTA[c % 5]; noise(sfxBus, t, 0.09, 0.3, 'bandpass', 500, 3200, 2); tone(sfxBus, 'sine', 240, 900, t, 0.08, 0.35); tone(sfxBus, 'triangle', hz(n), hz(n), t + 0.05, 0.2, 0.3); },
    gulp(t) { tone(sfxBus, 'sine', 420, 90, t, 0.16, 0.5); tone(sfxBus, 'sine', 160, 700, t + 0.14, 0.13, 0.5); noise(sfxBus, t, 0.25, 0.3, 'bandpass', 300, 2500, 2); },
    jump(t) { tone(sfxBus, 'square', 220, 620, t, 0.16, 0.24); },
    boing(t, n = 0) { const k = 1 + Math.min(n, 6) * 0.13; tone(sfxBus, 'sine', 190 * k, 760 * k, t, 0.22, 0.5); tone(sfxBus, 'triangle', 760 * k, 300 * k, t + 0.1, 0.18, 0.22); },
    smash(t) { for (let i = 0; i < 6; i++) tone(sfxBus, 'square', 500 + Math.random() * 1300, 200, t + i * 0.028, 0.06, 0.1); noise(sfxBus, t, 0.2, 0.4, 'highpass', 1200); },
    bark(t) { for (const d of [0, 0.17]) { tone(sfxBus, 'sawtooth', 480, 190, t + d, 0.11, 0.26); noise(sfxBus, t + d, 0.09, 0.25, 'bandpass', 900, 500, 2); } },
    meow(t) { tone(sfxBus, 'sawtooth', 520, 900, t, 0.16, 0.1, 0.05); tone(sfxBus, 'triangle', 900, 430, t + 0.15, 0.34, 0.3, 0.02); },
    mom(t) { for (const [d, a, b] of [[0, 330, 440], [0.17, 440, 300]]) { tone(sfxBus, 'sawtooth', a, b, t + d, 0.16, 0.13, 0.02); tone(sfxBus, 'sine', a * 2, b * 2, t + d, 0.16, 0.2, 0.02); } },
    ouch(t) { tone(sfxBus, 'sawtooth', 420, 90, t, 0.3, 0.25); noise(sfxBus, t, 0.12, 0.4, 'lowpass', 900); },
    rev(t) { tone(sfxBus, 'sawtooth', 90, 330, t, 0.5, 0.2); },
    zap(t) { [0, 4, 7, 12].forEach((n, i) => tone(sfxBus, 'square', hz(72 + n), hz(72 + n), t + i * 0.05, 0.1, 0.12)); },
    heart(t) { [0, 7].forEach((n, i) => tone(sfxBus, 'triangle', hz(76 + n), hz(76 + n), t + i * 0.09, 0.2, 0.35)); },
    turbo(t) { tone(sfxBus, 'sawtooth', 110, 1200, t, 0.5, 0.16); [0, 4, 7, 11, 12].forEach((n, i) => tone(sfxBus, 'square', hz(67 + n), hz(67 + n), t + 0.1 + i * 0.05, 0.12, 0.1)); },
    low(t) { tone(sfxBus, 'square', 880, 880, t, 0.07, 0.12); tone(sfxBus, 'square', 660, 660, t + 0.1, 0.09, 0.12); },
    dead(t) { tone(sfxBus, 'sawtooth', 200, 35, t, 0.6, 0.22); },
    full(t) { [0, 5, 9, 12].forEach((n, i) => tone(sfxBus, 'triangle', hz(70 + n), hz(70 + n), t + i * 0.06, 0.18, 0.3)); },
    click(t) { tone(sfxBus, 'square', 620, 900, t, 0.06, 0.2); },
    tick(t) { tone(sfxBus, 'square', 1100, 1100, t, 0.05, 0.25); },
    go(t) { [0, 0, 0, 12].forEach((n, i) => tone(sfxBus, 'square', hz(67 + n), hz(67 + n), t + i * 0.13, i === 3 ? 0.35 : 0.1, 0.13)); },
    boss(t) { for (let i = 0; i < 3; i++) tone(sfxBus, 'sawtooth', 130, 62, t + i * 0.24, 0.24, 0.3); noise(sfxBus, t, 0.8, 0.35, 'lowpass', 300); },
    thud(t) { tone(sfxBus, 'sine', 130, 36, t, 0.25, 0.7); noise(sfxBus, t, 0.14, 0.3, 'lowpass', 500); },
    win(t) { [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => { const d = [0, .12, .24, .36, .54, .66, .8][i]; tone(sfxBus, 'square', hz(67 + n), hz(67 + n), t + d, i === 6 ? 0.8 : 0.16, 0.14); tone(sfxBus, 'triangle', hz(55 + n), hz(55 + n), t + d, i === 6 ? 0.8 : 0.16, 0.25); }); noise(sfxBus, t + 0.8, 0.7, 0.15, 'highpass', 5000); },
    lose(t) { [7, 6, 5, 4].forEach((n, i) => tone(sfxBus, 'triangle', hz(60 + n), hz(60 + n - (i === 3 ? 5 : 0)), t + i * 0.22, i === 3 ? 0.8 : 0.2, 0.35)); },
    beep(t, k = 0) { [0, 7, 4, 12].forEach((n, i) => tone(sfxBus, 'square', hz(79 - k * 5 + n), hz(79 - k * 5 + n + (i % 2 ? 2 : 0)), t + i * 0.09, 0.08, 0.11)); },
    launch(t) { noise(sfxBus, t, 2.2, 0.5, 'lowpass', 200, 1600); tone(sfxBus, 'sawtooth', 50, 240, t, 2, 0.16, 0.2); },
    whee(t) { tone(sfxBus, 'sine', 1100, 320, t, 0.7, 0.3, 0.03); },
    tada(t) { [[0, 0.12], [0.16, 0.9]].forEach(([d, l]) => [0, 4, 7, 12].forEach(n => { tone(sfxBus, 'square', hz(67 + n), hz(67 + n), t + d, l, 0.07); tone(sfxBus, 'triangle', hz(55 + n), hz(55 + n), t + d, l, 0.16); })); noise(sfxBus, t + 0.16, 0.8, 0.16, 'highpass', 5000); },
    star(t, i = 0) { [0, 7, 12].forEach((n, k) => tone(sfxBus, 'triangle', hz(72 + i * 4 + n), hz(72 + i * 4 + n), t + k * 0.05, 0.3, 0.3)); },
  };
  return {
    init, music, setTune, vacuum, SONGS, FX,
    get tune() { return tune; },
    fx(name, arg) { if (ac && ac.state === 'running' && sfxOn) FX[name](ac.currentTime + 0.001, arg); },
    speed(v) { speed = v; }, pause(v) { paused = v; if (v && motor) motor.g.gain.setTargetAtTime(0, ac.currentTime, 0.03); },
    toggleMusic() { musicOn = !musicOn; STORE.vhMusic = musicOn ? '1' : '0'; if (ac) musicBus.gain.value = musicOn ? 0.62 : 0; return musicOn; },
    toggleSfx() { sfxOn = !sfxOn; STORE.vhSfx = sfxOn ? '1' : '0'; if (ac) sfxBus.gain.value = sfxOn ? 1.4 : 0; return sfxOn; },
    get musicOn() { return musicOn; }, get sfxOn() { return sfxOn; }, get state() { return ac ? ac.state : 'none'; }, get playing() { return song && Object.keys(SONGS).find(k => SONGS[k] === song); },
    // Used by the playtest to measure loudness without speakers.
    async render(name, secs = 8, fxName) {
      const keep = [ac, master, musicBus, sfxBus, noiseBuf]; const o = new OfflineAudioContext(1, 44100 * secs, 44100);
      try { graph(o); if (fxName) FX[fxName](0.01, 0); else { const s = SONGS[name], len = 15 / s.bpm; for (let i = 0, t = 0.02; t < secs; i++, t += len) playStep(s, i, t, len); } }
      finally { [ac, master, musicBus, sfxBus, noiseBuf] = keep; }
      const d = (await o.startRendering()).getChannelData(0); let pk = 0, sq = 0; for (const v of d) { pk = Math.max(pk, Math.abs(v)); sq += v * v; } return { peak: +pk.toFixed(3), rms: +Math.sqrt(sq / d.length).toFixed(4) };
    },
  };
})();
