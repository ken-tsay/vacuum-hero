// The rules of the game. update(dt) moves everything, render(ctx) draws it.
const Game = (() => {
  const { el, rr, star, heart, bolt, line, WALL, HT } = Art;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CELL = 40, GR = 0.5;
  const input = { x: 0, y: 0, vac: false, jump: false };
  let G = null, onEnd = () => {}, nextId = 1;
  const seen = JSON.parse(STORE.vhTips || '{}');

  // ---- set up a room ----
  function start(o) {
    const room = ROOMS[o.room], hero = HEROES[o.hero], vac = VACS[o.vac], diff = { ...DIFFS[o.diff], ...(o.mission && o.mission.tweak) };
    const hearts = diff.hearts + (hero.hearts || 0);
    G = { ...o, R: room, hero, V: vac, D: diff, t: 0, time: room.time * diff.time, total: room.time * diff.time, state: 'ready', ready: 2.4, mess: [], foes: [], picks: [], parts: [], texts: [], back: [], waves: [],
      cam: { x: 0, y: 0 }, shake: 0, flash: 0, combo: 0, comboT: 0, best: 0, score: 0, cleaned: 0, hits: 0, stomps: 0, extra: 0, battery: 100, turbo: 0, boss: null, bossDone: false, tip: null, pickT: 14, stats: { drained: 0, docks: 0 },
      p: { x: room.dock[0], y: room.dock[1], z: 0, vx: 0, vy: 0, vz: 0, a: Math.PI / 2, move: 0, inv: 0, dizzy: 0, stuck: 0, hearts, max: hearts, air: 0, on: false, load: 0, buf: 0 } };
    G.solid = room.f.map(f => ({ x: f[1], y: f[2], w: f[3], h: f[4], H: HT[f[0]], f, a: 1 }));
    buildGrid(); buildLayers(); placeMess();
    G.bots = BOTS.slice(0, o.robots || 0).map((_, k) => ({ k, x: G.p.x + (k ? 60 : -60), y: G.p.y + 20, a: Math.PI / 2, path: [], wait: 1 + k * .7, t: 6 + k * 5, say: null, did: 0 }));
    for (const k in room.foes) { const n = Math.max(k === 'mom' || k === 'dog' ? 1 : 0, Math.round(room.foes[k] * diff.foes)); for (let i = 0; i < n; i++) addFoe(k); }
    G.startCount = G.mess.length; camera(1); Sound.music(room.song); Sound.fx('go');
    return G;
  }
  function blocked(x, y, r) { const R = G.R; if (x < 30 + r || x > R.W - 30 - r || y < WALL + r * .6 || y > R.H - 24 - r) return true; for (const s of G.solid) { const dx = x - clamp(x, s.x, s.x + s.w), dy = y - clamp(y, s.y, s.y + s.h); if (dx * dx + dy * dy < r * r) return true; } return false; }
  function buildGrid() {
    const w = Math.ceil(G.R.W / CELL), h = Math.ceil(G.R.H / CELL), g = new Uint8Array(w * h), q = [[G.p.x / CELL | 0, G.p.y / CELL | 0]];
    const ok = (i, j) => i >= 0 && j >= 0 && i < w && j < h && !g[j * w + i] && !blocked(i * CELL + 20, j * CELL + 20, 24);
    g[q[0][1] * w + q[0][0]] = 1;
    for (let k = 0; k < q.length; k++) { const [i, j] = q[k]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ok(i + a, j + b)) { g[(j + b) * w + i + a] = 1; q.push([i + a, j + b]); } }
    G.grid = { w, h, g, cells: q };
  }
  const hidden = (x, y) => G.solid.some(s => x > s.x - 14 && x < s.x + s.w + 14 && y > s.y - s.H - 10 && y < s.y + 4);
  function freeSpot(minFrom, minGap, list) {
    for (let k = 0; k < 400; k++) { const c = pick(G.grid.cells), x = c[0] * CELL + rand(6, 34), y = c[1] * CELL + rand(6, 34), gap = minGap * (1 - k / 500);
      if (Math.hypot(x - G.p.x, y - G.p.y) < minFrom || hidden(x, y)) continue; if (list && list.some(m => Math.hypot(m.x - x, m.y - y) < gap)) continue; return { x, y }; }
    const c = pick(G.grid.cells); return { x: c[0] * CELL + 20, y: c[1] * CELL + 20 };
  }
  function addMess(type, x, y) { const m = MESS[type]; G.mess.push({ type, x, y, lvl: m.lvl, hp: m.hp, max: m.hp, r: m.r, s: 1.28, rot: rand(-.3, .3), tug: 0, bar: 0 }); }
  function placeMess() { for (const k of Object.keys(G.R.mess).sort((a, b) => MESS[b].lvl - MESS[a].lvl)) for (let i = 0; i < G.R.mess[k]; i++) { const s = freeSpot(150, 175, G.mess); addMess(k, s.x, s.y); } }
  function addFoe(type, late) { const d = FOES[type], s = freeSpot(late ? 420 : 340, 160, G.foes); G.foes.push({ id: nextId++, type, x: s.x, y: s.y, z: 0, vz: 0, r: d.r, h: d.h, a: rand(0, TAU), hp: d.hp || 1, t: rand(0, 2), wind: 0, leap: 0, mad: 0, cool: 1, drop: rand(8, 16), pop: late ? 1 : 0, say: null }); }

  function buildLayers() {
    const { W, H } = G.R, bg = document.createElement('canvas'); bg.width = W; bg.height = H; Art.background(bg.getContext('2d'), G.R); G.bg = bg;
    const gr = document.createElement('canvas'); gr.width = W * GR; gr.height = H * GR; const c = gr.getContext('2d'); c.scale(GR, GR);
    G.shine = { w: Math.ceil(W / 50), h: Math.ceil(H / 50), left: new Set(), n: 0 };
    for (let i = 0; i < W * H / 52000; i++) { const s = pick(G.grid.cells), x = s[0] * CELL + 20, y = s[1] * CELL + 20, R = rand(70, 140);
      for (let k = 0; k < 16; k++) { const a = rand(0, TAU), d = Math.random() * R, q = rand(18, 48); c.fillStyle = `rgba(84,66,48,${rand(.1, .2)})`; c.beginPath(); c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * .75, q, q * .75, 0, 0, TAU); c.fill(); }
      for (let k = 0; k < 14; k++) { const a = rand(0, TAU), d = Math.random() * R; c.fillStyle = 'rgba(60,44,30,.5)'; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * .75, rand(1.5, 4.5), 0, TAU); c.fill(); }
      for (let gx = -2; gx <= 2; gx++) for (let gy = -1; gy <= 1; gy++) { const px = x + gx * 50, py = y + gy * 50; if (Math.hypot(gx * 50, gy * 60) < R * .9 && !blocked(px, py, 10)) G.shine.left.add((py / 50 | 0) * G.shine.w + (px / 50 | 0)); } }
    G.shine.n = G.shine.left.size; G.grime = gr; G.gc = c;
  }
  function wipe(x, y, r) {
    const c = G.gc, g = c.createRadialGradient(x, y, r * .35, x, y, r); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over';
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const px = (x / 50 | 0) + i, py = (y / 50 | 0) + j; if (Math.hypot(px * 50 + 25 - x, py * 50 + 25 - y) < r * .75 && G.shine.left.delete(py * G.shine.w + px) && Math.random() < .5) part(px * 50 + rand(0, 50), py * 50 + rand(0, 50), 'spark'); }
  }

  // ---- little effects ----
  function part(x, y, kind, o = {}) { if (G.parts.length > 260) return; G.parts.push({ x, y, kind, z: 0, vx: 0, vy: 0, vz: 0, life: .5, t: 0, s: 1, ...o }); }
  function burst(x, y, z, cols, n = 14, v = 260) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), q = rand(.3, 1) * v; part(x, y, 'bit', { z, vx: Math.cos(a) * q, vy: Math.sin(a) * q * .6, vz: rand(100, 380), life: rand(.5, .9), col: pick(cols), s: rand(5, 11), rot: rand(0, 6) }); } }
  function puff(x, y, z = 20, n = 9) { for (let i = 0; i < n; i++) { const a = i / n * TAU; part(x, y, 'puff', { z, vx: Math.cos(a) * rand(60, 150), vy: Math.sin(a) * 70, vz: rand(0, 60), life: rand(.35, .6), s: rand(12, 22) }); } }
  function text(x, y, s, col = '#fff', big = 1) { G.texts.push({ x, y, s, col, big, t: 0 }); }
  function shake(n) { if (!calm) G.shake = Math.max(G.shake, n); }
  function tip(id, s, force) { if (seen[id] && !force) return; if (G.tip) return; seen[id] = 1; STORE.vhTips = JSON.stringify(seen); G.tip = { s, t: 0 }; }

  // ---- one moment of the game ----
  function update(dt) {
    if (!G) return; G.t += dt; effects(dt);
    if (G.state === 'ready') { G.ready -= dt; if (G.ready <= 0) { G.state = 'play'; tip('move', view.touch ? 'Slide your thumb on the left side to walk' : 'Walk with the arrow keys or W A S D'); } camera(dt); return; }
    if (G.state === 'win' || G.state === 'lose') { G.endT -= dt; Sound.vacuum(false); camera(dt); if (G.endT <= 0 && !G.told) { G.told = true; onEnd(result()); } return; }
    const was = Math.ceil(G.time); G.time -= dt; const now = Math.ceil(G.time);
    if (now !== was) { if (now === 30) { Sound.speed(1.18); text(G.p.x, G.p.y - 120, '30 seconds left!', '#ffd23f', 1.5); } if (now <= 10 && now > 0) Sound.fx('tick'); }
    if (G.time <= 0) return finish('lose', 'time');
    player(dt); vacuum(dt); G.foes.forEach(e => foe(e, dt)); if (G.boss) boss(G.boss, dt); G.foes = G.foes.filter(e => !e.gone); G.bots.forEach(b => bot(b, dt)); pickups(dt);
    for (const b of G.back) b.t -= dt; for (const b of G.back.filter(b => b.t <= 0)) addFoe(b.type, true); G.back = G.back.filter(b => b.t > 0);
    if (G.comboT > 0 && (G.comboT -= dt) <= 0) G.combo = 0;
    for (const s of G.solid) { const near = [G.p, ...G.foes].some(q => q.x > s.x - 16 && q.x < s.x + s.w + 16 && q.y < s.y + 2 && q.y > s.y - s.H - 12) && (s.y > 230); s.a += ((near ? .42 : 1) - s.a) * Math.min(1, dt * 9); }
    if (!G.mess.length && G.state === 'play') { if (!G.boss && !G.bossDone) bossIn(); else if (G.bossDone) finish('win'); }
    camera(dt);
  }
  function camera(dt) { // pad is how far past each wall we may look, so walls never hide behind the score or the touch buttons
    const { w, h, pad: q } = view, p = G.p, tx = clamp(p.x + p.vx * .25 - w / 2, -q.x, Math.max(-q.x, G.R.W - w + q.x)), ty = clamp(p.y - 40 + p.vy * .2 - (h + q.mid) / 2, -q.t, Math.max(-q.t, G.R.H - h + q.b)), k = dt >= 1 ? 1 : 1 - Math.exp(-dt * 5); G.cam.x += (tx - G.cam.x) * k; G.cam.y += (ty - G.cam.y) * k; if (G.R.W < w) G.cam.x = (G.R.W - w) / 2; }
  function slide(o, nx, ny, r) { let hit = false; if (!blocked(nx, o.y, r)) o.x = nx; else hit = true; if (!blocked(o.x, ny, r)) o.y = ny; else hit = true; return hit; }

  function player(dt) {
    const p = G.p, grav = 1500 * (G.R.gravity || 1); p.inv -= dt; p.dizzy -= dt; p.stuck -= dt; p.buf -= dt;
    let ix = input.x, iy = input.y; const n = Math.hypot(ix, iy); if (n > 1) { ix /= n; iy /= n; } if (p.dizzy > 0 || p.stuck > 0) ix = iy = 0;
    const sp = 285 * (G.hero.speed || 1) * (p.on ? .86 : 1) * (G.turbo > 0 ? 1.15 : 1), k = 1 - Math.exp(-dt * (p.dizzy > 0 ? 4 : 14));
    p.vx += (ix * sp - p.vx) * k; p.vy += (iy * sp - p.vy) * k; p.move = Math.hypot(ix, iy) > .1 ? 1 : 0;
    if (p.move) { const t = Math.atan2(iy, ix); let d = ((t - p.a + Math.PI * 3) % TAU) - Math.PI; p.a += d * Math.min(1, dt * 16); }
    if (input.jump) { p.buf = .13; input.jump = false; }
    if (p.buf > 0 && p.z <= 0 && p.dizzy <= 0 && p.stuck <= 0) { p.buf = 0; p.vz = 560 * (G.hero.jump || 1) * Math.sqrt(G.R.gravity ? .72 : 1); p.z = .1; p.air = 0; Sound.fx('jump'); puff(p.x, p.y, 0, 5); }
    let ax = 0, ay = 0;
    if (p.z > 0) { p.vz -= grav * dt * (p.vz < 0 && G.hero.float ? G.hero.float : 1);
      // a gentle nudge toward the nearest thing to stomp makes jumping feel fair
      let best = null, bd = 125; for (const e of G.foes) { const d = dist(e, p); if (d < bd && e.pop <= 0) { bd = d; best = e; } } if (best && p.vz < 160) { const d = Math.max(1, bd), v = Math.min(210, d * 7); ax = (best.x - p.x) / d * v; ay = (best.y - p.y) / d * v; }
      p.z += p.vz * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; p.air = 0; puff(p.x, p.y, 0, 4); } }
    slide(p, p.x + (p.vx + ax) * dt, p.y + (p.vy + ay) * dt, 20);
    const foes = G.boss ? [...G.foes, G.boss] : G.foes;
    for (const e of foes) { if (e.gone || e.pop > 0) continue; const d = Math.hypot(e.x - p.x, (e.y - p.y) * 1.15), top = (e.z || 0) + e.h;
      if (p.z > 6 && p.vz < 0 && p.z < top + 16 && d < e.r + 32) { stomp(e); break; }
      if (p.vz <= 0 && p.z < top * .5 && d < e.r + (e.type === 'boss' ? 12 : 15) && p.inv <= 0 && !(e.stun > 0) && e.cool <= 0) { touch(e); break; }
      if (e.type !== 'brick' && e.type !== 'boss' && p.z < 5 && d < 190 && p.inv <= 0) tip('jump', (view.touch ? 'Tap Jump!' : 'Press Space to jump.') + ' Land on top of toys, pets and Mom!'); }
    const D = G.R.dock, on = Math.hypot(p.x - D[0], (p.y - D[1]) * 1.5) < 82; G.onDock = on && p.z <= 0;
    if (G.onDock && G.battery < 100) { if (!G.charging) { G.charging = true; G.from = G.battery; G.stats.docks++; } G.battery = Math.min(100, G.battery + 36 * (G.hero.charge || 1) * dt); if (Math.random() < dt * 14) part(p.x + rand(-50, 50), p.y + rand(-25, 25), 'zap', { vz: 120, life: .5 }); if (G.battery >= 100) { G.charging = false; G.dead = false; if (G.from < 90) { Sound.fx('full'); text(p.x, p.y - 100, 'Fully charged!', '#7dffb2'); } } } else G.charging = false;
  }
  function stomp(e) {
    const p = G.p; p.vz = 470 * Math.sqrt(G.R.gravity ? .72 : 1); p.air++; p.inv = Math.max(p.inv, .35); shake(7); Sound.fx('boing', p.air); G.waves.push({ x: e.x, y: e.y, t: 0 });
    if (e.type === 'boss') { e.stun = 3; e.z = 0; e.vz = 0; Sound.fx('thud'); text(e.x, e.y - 150, 'Dizzy! Vacuum it now!', '#ffd23f', 1.4); burst(e.x, e.y, 80, ['#a99ca6', '#bfb3bc', '#7f737d'], 12); return; }
    bonk(e); if (G.hero.shock) for (const o of G.foes) if (o !== e && !o.gone && dist(o, e) < 170) bonk(o);
    if (p.air > 1) text(p.x, p.y - 140, `${p.air} stomps in a row!`, '#ffd23f', 1.3);
  }
  function bonk(e) {
    const d = FOES[e.type]; e.hp--; const pts = d.pts * Math.max(1, G.p.air); G.score += pts;
    if (e.hp > 0) { e.stun = 1.6; e.say = { s: 'Excuse me?!', t: 1.4 }; Sound.fx('mom'); text(e.x, e.y - 110, 'One more!', '#ffd23f'); return; }
    e.gone = true; G.stomps++; text(e.x, e.y - e.h - 20, `+${pts}`, '#ffd23f');
    if (d.toy) { Sound.fx('smash'); burst(e.x, e.y, 20, ['#ff3c4f', '#2b8cff', '#ffc928', '#25c26e', '#c9d1e6'], 18); } else { puff(e.x, e.y, 30, 12); for (let i = 0; i < 6; i++) part(e.x, e.y, 'star', { z: 40, vx: rand(-200, 200), vy: rand(-80, 80), vz: rand(150, 350), life: .8 }); Sound.fx(e.type === 'dog' ? 'bark' : e.type === 'cat' ? 'meow' : 'mom'); text(e.x, e.y - e.h - 52, pick(d.bye), '#fff', 1.1); }
    if (d.back) G.back.push({ type: e.type, t: d.back * (G.hero.scare || 1) / G.D.speed });
    if (Math.random() < .3 * (G.hero.luck || 1) || e.type === 'mom') drop(e.x, e.y, G.p.hearts < G.p.max && Math.random() < .4 ? 'heart' : e.type === 'mom' || Math.random() < .18 ? 'turbo' : 'battery');
  }
  function touch(e) {
    const p = G.p; if (G.hero.dodge && Math.random() < G.hero.dodge) { p.inv = 1.1; text(p.x, p.y - 110, 'Dodged!', '#9ff'); puff(p.x, p.y); Sound.fx('jump'); return; }
    const a = Math.atan2(p.y - e.y, p.x - e.x); G.hits++; G.by = G.by || {}; G.by[e.type] = (G.by[e.type] || 0) + 1; G.combo = 0;
    if (e.type === 'mom') { p.stuck = 1.3; p.inv = 3.4; e.cool = 3; e.mad = 0; e.rest = 2.6; e.say = { s: pick(MOM_LINES), t: 2.2 }; const lost = Math.min(8, Math.max(0, G.time - 1)); G.time -= lost; Sound.fx('mom'); text(p.x, p.y - 110, `-${Math.round(lost)} seconds`, '#ff8a9a', 1.3); tip('mom', 'Mom costs you time. Stomp her twice and she lets you carry on.'); return; }
    p.vx = Math.cos(a) * 560; p.vy = Math.sin(a) * 560; p.dizzy = .75; p.inv = 2.8; p.hearts--; shake(12); G.flash = .3; Sound.fx('ouch'); text(p.x, p.y - 105, e.type === 'brick' ? 'Ouch! My foot!' : 'Ouch!', '#ff8a9a', 1.3); burst(p.x, p.y, 40, ['#ff3c5f', '#ff8a9a'], 8, 180); e.cool = 3.2;
    if (e.type === 'dog' && G.extra < 8) { for (const s of [-1, 1]) if (!blocked(e.x + s * 34, e.y + 18, 20)) { addMess('mud', e.x + s * 34, e.y + 18); G.extra++; } }
    if (p.hearts <= 0) finish('lose', 'hearts');
  }

  function vacuum(dt) {
    const p = G.p, V = G.V, was = p.on; if (G.turbo > 0) G.turbo -= dt;
    p.on = input.vac && p.dizzy <= 0 && p.stuck <= 0 && (G.battery > 0 && !G.dead || G.turbo > 0); if (input.vac && G.dead && G.t - (G.deadT || 0) > 1.2) { G.deadT = G.t; Sound.fx('low'); text(p.x, p.y - 100, 'Battery empty!', '#ff8a9a'); }
    const nx = p.x + Math.cos(p.a) * 58, ny = p.y + Math.sin(p.a) * 46, range = V.range * (G.hero.range || 1) * (G.turbo > 0 ? 1.3 : 1); let load = 0;
    for (const m of G.mess) m.tug = Math.max(0, m.tug - dt * 6);
    if (!G.p.on && G.t > 5 && G.mess.some(m => dist(m, p) < 130)) tip('vac', (view.touch ? 'Hold the Vacuum button.' : 'Hold F (or J) to vacuum.') + ' Point at the mess!');
    if (p.on) {
      if (G.turbo <= 0) { const d = V.drain * (G.hero.drain || 1) * dt; G.battery -= d; G.stats.drained += d; if (G.battery < 25 && !G.lowSaid) { G.lowSaid = true; Sound.fx('low'); tip('dock', 'Battery is low. Stand on the blue charging pad to fill it up.'); } if (G.battery <= 0) { G.battery = 0; G.dead = true; Sound.fx('dead'); text(p.x, p.y - 100, 'Out of power! Find the charging pad', '#ff8a9a', 1.2); } }
      if (p.z < 30) wipe(nx, ny, 80 * (G.hero.range || 1) * (G.turbo > 0 ? 1.4 : 1));
      const reach = m => { const d = Math.hypot(m.x - p.x, (m.y - p.y)); if (d < 62 + m.r) return true; let q = Math.abs(((Math.atan2(m.y - p.y, m.x - p.x) - p.a + Math.PI * 3) % TAU) - Math.PI); return d < range + m.r * .5 && q < .62; };
      const suck = V.suck * (G.turbo > 0 ? 2 : 1);
      for (const m of G.mess) if (reach(m)) { const tough = G.turbo <= 0 && m.lvl > V.power, rate = suck * (tough ? .6 : 1); m.hp -= rate * dt; m.tug = Math.min(1, m.tug + dt * 10); m.bar = 1.5; load = Math.max(load, m.lvl / 5);
        const d = Math.hypot(nx - m.x, ny - m.y), pull = (6 - m.lvl) * 16; if (d > 14) slide(m, m.x + (nx - m.x) / d * pull * dt, m.y + (ny - m.y) / d * pull * dt, 8);
        if (tough) { m.tough = 1; tip('tough', 'Green stink means extra dirty. A stronger vacuum cleans it faster!'); }
        if (m.hp <= 0) got(m, nx, ny); }
      G.mess = G.mess.filter(m => m.hp > 0);
      const b = G.boss; if (b && Math.hypot(b.x - p.x, b.y - p.y) < range + b.r + 20 && (reach(b) || Math.hypot(b.x - p.x, b.y - p.y) < 130)) { b.hp -= suck * (V.power < 3 ? .65 : 1) * (b.stun > 0 ? 2 : 1) * dt; b.tug = 1; load = 1; if (Math.random() < dt * 30) part(b.x + rand(-50, 50) * b.s, b.y, 'suck', { z: rand(10, 80), tx: nx, ty: ny, life: .35, s: rand(4, 9), col: '#a99ca6' }); if (b.hp <= 0) bossOut(b); }
      for (const e of G.foes) if (dist(e, p) < 120 && !e.say && Math.random() < dt * .8 && !FOES[e.type].toy) e.say = { s: { dog: 'Grrr!', cat: 'Hiss!', mom: 'You can\'t vacuum me!' }[e.type], t: 1.3 };
      if (Math.random() < dt * 40) { const a = p.a + rand(-.55, .55), d = rand(.5, 1) * range; part(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 'suck', { tx: nx, ty: ny, life: .28, s: rand(2, 4.5), col: G.turbo > 0 ? '#ffe27a' : '#ffffff' }); }
    }
    if (G.battery > 30) G.lowSaid = false; if (G.battery > 0 && G.dead && !G.onDock && G.battery > 12) G.dead = false; p.load = load; Sound.vacuum(p.on, G.vac, load);
  }
  function got(m, nx, ny) {
    G.combo++; G.comboT = 2.6; G.best = Math.max(G.best, G.combo); G.cleaned++; const mult = 1 + Math.min(4, Math.floor(G.combo / 4)), pts = Math.round(m.max * 2) * mult; G.score += pts;
    part(m.x, m.y, 'fly', { m: { ...m, fly: 1 }, tx: nx, ty: ny, life: .16 }); Sound.fx(m.lvl >= 4 ? 'gulp' : 'pop', G.combo); if (m.lvl >= 4) { shake(4); burst(nx, ny, 10, ['#68e03a', '#b8ff9a', '#fff'], 10, 180); } for (let i = 0; i < 3; i++) part(m.x + rand(-26, 26), m.y + rand(-20, 20), 'spark');
    text(m.x, m.y - 34, `+${pts}`, mult > 1 ? '#ffd23f' : '#fff', mult > 2 ? 1.2 : .9); if (G.combo % 5 === 0) text(G.p.x, G.p.y - 125, pick(['Super clean!', 'Whoosh!', 'So tidy!', 'Vacuum hero!', 'Spotless!']) + ` ${G.combo} in a row`, '#7dffb2', 1.35);
    const left = G.mess.filter(q => q.hp > 0).length; if (left === 5) text(G.p.x, G.p.y - 160, 'Only 5 left!', '#fff', 1.4);
  }

  // ---- toys, pets and Mom ----
  function foe(e, dt) {
    const p = G.p, d = dist(e, p), sp = FOES[e.type].speed * G.D.speed; e.pop -= dt; e.cool -= dt; e.t -= dt; if (e.say && (e.say.t -= dt) <= 0) e.say = null;
    if (e.stun > 0) { e.stun -= dt; return; } if (e.pop > 0 || e.type === 'brick') return;
    const go = (v, a = e.a) => { e.a = a; return slide(e, e.x + Math.cos(a) * v * dt, e.y + Math.sin(a) * v * dt, 20); }, to = Math.atan2(p.y - e.y, p.x - e.x), safe = p.inv > .4;
    if (e.type === 'robot') { if (go(sp) || e.t <= 0) { e.a = rand(0, TAU); e.t = rand(1.5, 4); } }
    else if (e.type === 'car') { if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) e.leap = .75; } else if (e.leap > 0) { e.leap -= dt; if (Math.random() < dt * 30) part(e.x, e.y, 'puff', { life: .3, s: 8 }); if (go(sp)) { e.leap = 0; puff(e.x, e.y, 10, 4); } if (e.leap <= 0) e.t = rand(1.4, 3); } else if (e.t <= 0) { e.wind = .8; e.a = d < 480 && Math.random() < .7 ? to : rand(0, TAU); if (d < 600) Sound.fx('rev'); } }
    else if (e.type === 'dog') { const see = d < 360 && !safe && e.cool <= 0; if (see && !e.mad) { e.say = { s: 'Woof!', t: 1 }; Sound.fx('bark'); } e.mad = see; if (see) { if (go(sp, to) && e.t <= 0) { e.side = rand(-1.6, 1.6); e.t = .7; } if (e.t > 0 && e.side) go(sp * .8, to + e.side); } else if (go(sp * .45) || e.t <= 0) { e.a = rand(0, TAU); e.t = rand(1, 3.4); } messy(e, dt, 'mud', d); }
    else if (e.type === 'cat') { if (e.wind > 0) { e.wind -= dt; e.a = to; if (e.wind <= 0) { e.leap = .5; e.vz = 380; e.la = to; Sound.fx('meow'); } } else if (e.leap > 0) { e.leap -= dt; go(470 * G.D.speed, e.la); e.vz -= 1500 * dt; e.z = Math.max(0, e.z + e.vz * dt); if (e.leap <= 0) { e.z = 0; e.cool = Math.max(e.cool, 0); e.t = 2.6; e.nap = 2; } } else { e.nap = (e.nap || 0) - dt; if (d < 270 && !safe && e.nap <= 0 && e.cool <= 0) e.wind = .75; else if (e.nap <= 0 && (go(sp) || e.t <= 0)) { e.a = rand(0, TAU); e.t = rand(1, 3); } messy(e, dt, 'hairball', d); } }
    else { e.rest = (e.rest || 0) - dt; const see = d < 340 && !safe && e.cool <= 0 && e.rest <= 0; if (see && !e.mad) { e.say = { s: 'There you are!', t: 1.3 }; Sound.fx('mom'); } e.mad = see; if (see) { if (go(sp, to) && e.t <= 0) { e.side = rand(-1.6, 1.6); e.t = .8; } if (e.t > 0 && e.side) go(sp * .8, to + e.side); } else if (e.rest <= 0 && (go(sp * .5) || e.t <= 0)) { e.a = rand(0, TAU); e.t = rand(2, 4.5); } }
  }
  function messy(e, dt, type, d) { if ((e.drop -= dt) > 0 || G.boss || G.bossDone) return; e.drop = rand(14, 24); if (G.extra >= 8 || G.mess.length < 6 || d > 900 || hidden(e.x, e.y)) return; G.extra++; addMess(type, e.x, e.y + 6); puff(e.x, e.y, 5, 5); text(e.x, e.y - 60, 'Oops!', '#fff'); }

  // ---- robot helpers: they scrub the dirty floor and leave the messes to the player ----
  function route(b) { // shortest way to the nearest dirty patch the other robot is not already heading for
    const { w, h, g } = G.grid, S = G.shine, s = (b.y / CELL | 0) * w + (b.x / CELL | 0), from = new Int32Array(w * h).fill(-2), q = [s], other = G.bots.find(o => o !== b && o.goal); from[s] = -1;
    const dirty = (x, y) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const px = (x / 50 | 0) + i, py = (y / 50 | 0) + j; if (px >= 0 && px < S.w && Math.hypot(px * 50 + 25 - x, py * 50 + 25 - y) < 34 && S.left.has(py * S.w + px)) return !(other && Math.hypot(other.goal[0] - x, other.goal[1] - y) < 260 && S.left.size > 60); } return false; };
    for (let k = 0; k < q.length; k++) { const n = q[k], x = n % w, y = n / w | 0; if (dirty(x * CELL + 20, y * CELL + 20)) { const out = []; for (let m = n; m !== -1; m = from[m]) out.unshift([m % w * CELL + 20, (m / w | 0) * CELL + 20]); return out; }
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + i, z = y + j, m = z * w + a; if (a >= 0 && z >= 0 && a < w && z < h && from[m] === -2 && g[m]) { from[m] = n; q.push(m); } } }
    return null;
  }
  function bot(b, dt) {
    if (b.say && (b.say.t -= dt) <= 0) b.say = null; b.t -= dt; b.move = 0;
    if (b.t <= 0) { b.t = rand(14, 24); b.say = { s: b.done ? 'All shiny!' : pick(['Beep boop!', 'Scrub scrub!', 'Dirt detected!', 'I love floors!']), t: 1.5 }; if (dist(b, G.p) < 500) Sound.fx('beep', b.k); }
    if (!b.path.length) { if ((b.wait -= dt) > 0) return; const r = route(b); b.done = !r; if (!r) { b.wait = 1.5; b.goal = null; return; } b.path = r; b.goal = r[r.length - 1]; }
    const [x, y] = b.path[0], dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy), v = 105 * dt; b.move = 1;
    if (d <= v) { b.x = x; b.y = y; b.path.shift(); } else { b.x += dx / d * v; b.y += dy / d * v; let q = ((Math.atan2(dy, dx) - b.a + Math.PI * 3) % TAU) - Math.PI; b.a += q * Math.min(1, dt * 9); }
    if ((b.rub = (b.rub || 0) + v) > 9 || !b.path.length) { b.rub = 0; const n = G.shine.left.size; wipe(b.x, b.y, 50); b.did += n - G.shine.left.size; }
    if (G.t > 7 && dist(b, G.p) < 420) tip('bot', `${BOTS[b.k].name} scrubs the dirty floor. The messes are your job!`);
  }

  // ---- the Dust Bunny King turns up when everything else is clean ----
  function bossIn() {
    const s = freeSpot(330, 0), hp = 230 * ({ easy: .75, normal: 1, wild: 1.35 }[G.diff]); G.boss = { type: 'boss', x: s.x, y: s.y, z: 520, vz: 0, hp, max: hp, a: 1.5, t: 1.2, s: 1.2, r: 60, h: 105, cool: 0, stun: 0, pop: 0, drops: 0 };
    G.time += 35; G.banner = { s: 'The Dust Bunny King!', sub: 'Vacuum him up. Stomp on him to make him dizzy.  +35 seconds', t: 3.4 }; Sound.music('boss'); Sound.fx('boss'); shake(14);
  }
  function boss(b, dt) {
    const p = G.p, k = b.hp / b.max; b.s = .62 + .6 * k; b.r = 46 * b.s; b.h = 92 * b.s; b.cool -= dt; b.tug = Math.max(0, (b.tug || 0) - dt * 4);
    if (b.stun > 0) { b.stun -= dt; return; } const g = 1500 * (G.R.gravity || 1);
    if (b.z > 0 || b.vz > 0) { b.vz -= g * dt; b.z += b.vz * dt; if (b.hx) slide(b, b.x + b.hx * dt, b.y + b.hy * dt, 34); if (b.z <= 0) { b.z = 0; b.vz = 0; b.t = rand(.5, .95) / G.D.speed; shake(8); Sound.fx('thud'); puff(b.x, b.y, 0, 10); if (b.drops < 5 && Math.random() < .4) { const a = rand(0, TAU), x = b.x + Math.cos(a) * 80, y = b.y + Math.sin(a) * 60; if (!blocked(x, y, 20) && !hidden(x, y)) { b.drops++; addMess('dust', x, y); } } } return; }
    b.a = Math.atan2(p.y - b.y, p.x - b.x); if ((b.t -= dt) <= 0) { const d = dist(b, p), v = Math.min(270, d * 1.1) * G.D.speed, a = b.a + rand(-.35, .35); b.vz = 560 * Math.sqrt(G.R.gravity || 1); b.z = .1; b.hx = Math.cos(a) * v; b.hy = Math.sin(a) * v; }
  }
  function bossOut(b) { G.boss = null; G.bossDone = true; G.score += 1000; G.combo++; shake(16); Sound.fx('gulp'); burst(b.x, b.y, 50, ['#a99ca6', '#ffc928', '#fff', '#bfb3bc'], 40, 420); puff(b.x, b.y, 40, 16); text(b.x, b.y - 120, '+1000', '#ffd23f', 1.8); }

  function drop(x, y, type) { G.picks.push({ type, x, y, life: 14 }); }
  function pickups(dt) {
    if ((G.pickT -= dt) <= 0) { G.pickT = rand(17, 24) / (G.hero.luck || 1); const s = freeSpot(220, 0), q = Math.random(); if (G.picks.length < 3) drop(s.x, s.y, G.p.hearts < G.p.max && q < .3 ? 'heart' : q > .8 ? 'turbo' : 'battery'); }
    for (const k of G.picks) { k.life -= dt; if (dist(k, G.p) < 48 && G.p.z < 60) { k.life = 0; if (k.type === 'battery') { G.battery = Math.min(100, G.battery + 40); G.dead = false; Sound.fx('zap'); text(k.x, k.y - 60, '+40 battery', '#7dffb2', 1.1); } else if (k.type === 'heart') { G.p.hearts = Math.min(G.p.max, G.p.hearts + 1); Sound.fx('heart'); text(k.x, k.y - 60, '+1 heart', '#ff9ab0', 1.1); } else { G.turbo = 7; Sound.fx('turbo'); text(k.x, k.y - 60, 'Turbo! Free power!', '#ffd23f', 1.5); shake(5); } } }
    G.picks = G.picks.filter(k => k.life > 0);
  }
  function effects(dt) {
    for (const q of G.parts) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.kind === 'bit' || q.kind === 'star') { q.vz -= 900 * dt; q.z = Math.max(0, q.z + q.vz * dt); } else q.z += q.vz * dt; } G.parts = G.parts.filter(q => q.t < q.life);
    for (const q of G.texts) q.t += dt; G.texts = G.texts.filter(q => q.t < 1.3); for (const w of G.waves) w.t += dt; G.waves = G.waves.filter(w => w.t < .4);
    G.shake = Math.max(0, G.shake - dt * 30); G.flash = Math.max(0, G.flash - dt); if (G.banner && (G.banner.t -= dt) <= 0) G.banner = null; if (G.tip && (G.tip.t += dt) > 4.5) G.tip = null;
    if (G.state === 'win' && Math.random() < dt * 40) part(G.cam.x + rand(0, view.w), G.cam.y + rand(100, view.h), 'bit', { z: 400, vx: rand(-50, 50), vz: 0, life: 1.6, col: pick(['#ff3c4f', '#ffc928', '#25c26e', '#2b8cff', '#ff7eb6']), s: 10, rot: rand(0, 6) });
  }
  const shinePct = () => Math.round(100 * (1 - G.shine.left.size / Math.max(1, G.shine.n)));
  function finish(state, why) { G.state = state; G.why = why; G.p.on = false; G.endT = state === 'win' ? 2.4 : 1.5; Sound.music(null); Sound.vacuum(false); Sound.fx(state); }
  function result() {
    const win = G.state === 'win', quick = G.time >= G.total * .25, shine = shinePct() >= (G.mission ? G.mission.shine : 50);
    return { win, why: G.why, room: G.room, diff: G.diff, time: G.time, left: G.mess.length, shine: shinePct(), cleaned: G.cleaned, stomps: G.stomps, best: G.best, hits: G.hits, score: G.score + (win ? Math.round(G.time) * 10 + shinePct() * 5 : 0), quick, shiny: shine, stars: win ? 1 + (quick ? 1 : 0) + (shine ? 1 : 0) : 0, drained: G.stats.drained, docks: G.stats.docks, by: G.by || {}, mission: G.mission, robots: G.bots.length, botShine: Math.round(100 * G.bots.reduce((n, b) => n + b.did, 0) / Math.max(1, G.shine.n)) };
  }

  // ---- drawing ----
  // hud is the drawing space for the score, clock and map. On a touch screen it has its own scale so the words stay readable.
  const view = { w: 1280, h: 720, k: 1, touch: false, pad: { x: 70, t: 104, b: 70, mid: 0 }, hud: { x: 0, y: 0, w: 1280, h: 720, k: 1, tall: false } };
  function resize(cv, inset = { l: 0, r: 0, t: 0, b: 0 }) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || innerWidth, H = cv.clientHeight || innerHeight; cv.width = W * dpr; cv.height = H * dpr;
    let k = Math.max(H / 720, W / 1500); if (W / H < 1.2) k = Math.min(k, W / 860); if (view.touch) k = Math.max(k, .64);
    view.k = k * dpr; view.w = W / k; view.h = H / k; view.pad = { x: 70, t: 104, b: 70, mid: 0 };
    if (view.touch) {
      const w = W - inset.l - inset.r, tall = w < H, u = Math.min(1.1, tall ? w / 520 : Math.max(.72, H / 500));
      view.hud = { x: inset.l * dpr, y: inset.t * dpr, w: w / u, h: (H - inset.t - inset.b) / u, k: u * dpr, tall };
      const top = (inset.t + (tall ? 176 : 100) * u) / k, low = (inset.b + (tall ? 200 : 50)) / k; view.pad = { x: tall ? 70 : 150, t: top, b: low, mid: tall ? top - low : 0 };
    } else view.hud = { x: 0, y: 0, w: view.w, h: view.h, k: view.k, tall: false };
    if (G) camera(1);
  }
  function say(c, x, y, s) { c.font = `19px ${FONT}`; const w = c.measureText(s).width + 26; x = clamp(x, G.cam.x + w / 2 + 8, G.cam.x + view.w - w / 2 - 8); c.beginPath(); c.roundRect(x - w / 2, y - 38, w, 34, 14); Art.ink(c, '#fff'); Art.poly(c, [[x - 7, y - 6], [x + 7, y - 6], [x, y + 6]], '#fff', 0); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y - 20); }
  function wrap(c, s, max) { const out = ['']; for (const w of s.split(/\s+/)) { const l = out[out.length - 1], n = l ? l + ' ' + w : w; if (l && c.measureText(n).width > max) out.push(w); else out[out.length - 1] = n; } return out; }
  function lines(c, s, x, y, size, col, max) { c.font = `${size}px ${FONT}`; wrap(c, s, max).forEach((l, i) => outlined(c, l, x, y + i * size * 1.35, size, col)); }
  function big(c, s, x, y, size, col, max) { c.font = `${size}px ${FONT}`; outlined(c, s, x, y, size * Math.min(1, max / (c.measureText(s).width + size * .3)), col); }
  function outlined(c, s, x, y, size, col, al = 'center') { c.font = `${size}px ${FONT}`; c.textAlign = al; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * .3; c.strokeStyle = INK; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
  function drawPart(c, q) {
    const u = q.t / q.life, y = q.y - q.z; c.globalAlpha = 1;
    if (q.kind === 'bit') { c.save(); c.translate(q.x, y); c.rotate(q.rot + q.t * 8); c.globalAlpha = Math.min(1, (1 - u) * 3); c.fillStyle = q.col; c.fillRect(-q.s / 2, -q.s / 2, q.s, q.s * .7); c.restore(); }
    else if (q.kind === 'puff') { c.globalAlpha = 1 - u; el(c, q.x, y, q.s * (.6 + u), q.s * (.5 + u * .8), '#ffffff', 0); }
    else if (q.kind === 'spark') { const s = Math.sin(u * Math.PI) * 13; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? s * .28 : s; c.lineTo(q.x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fillStyle = '#ffffff'; c.fill(); }
    else if (q.kind === 'star') { c.globalAlpha = 1 - u; star(c, q.x, y, 11, '#ffd23f', 2.5, q.t * 6); }
    else if (q.kind === 'zap') { c.globalAlpha = 1 - u; bolt(c, q.x, y, 11, '#25c26e', 2); }
    else if (q.kind === 'suck') { const e = u * u, x = q.x + (q.tx - q.x) * e, z = y + (q.ty - y) * e; c.globalAlpha = .3 + u * .6; line(c, [[x, z], [x + (q.tx - q.x) * .12, z + (q.ty - y) * .12]], q.col, q.s); }
    else if (q.kind === 'fly') { const m = q.m; Art.mess(c, { ...m, x: q.x + (q.tx - q.x) * u, y: q.y + (q.ty - q.y) * u, s: m.s * (1 - u * .85), rot: m.rot + u * 5, tug: 0 }, G.t); }
    c.globalAlpha = 1;
  }
  function render(c) {
    if (!G) return; const { w, h, k } = view, p = G.p, t = G.t, R = G.R; let cx = G.cam.x, cy = G.cam.y; if (G.shake) { cx += rand(-1, 1) * G.shake; cy += rand(-1, 1) * G.shake; }
    c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = R.floor === 'moon' ? '#0b0824' : INK; c.fillRect(0, 0, w, h); c.save(); c.translate(-cx, -cy);
    const sx = Math.max(0, cx), sy = Math.max(0, cy), sw = Math.min(R.W - sx, w + 20), sh = Math.min(R.H - sy, h + 20);
    c.drawImage(G.bg, sx, sy, sw, sh, sx, sy, sw, sh); c.save(); c.beginPath(); c.rect(18, WALL, R.W - 36, R.H - WALL - 18); c.clip(); c.drawImage(G.grime, sx * GR, sy * GR, sw * GR, sh * GR, sx, sy, sw, sh); c.restore();
    Art.dock(c, R.dock[0], R.dock[1], t, G.onDock && G.battery < 100);
    for (const s of G.solid) { c.fillStyle = '#2a1a4a2e'; c.beginPath(); c.roundRect(s.x - 6, s.y + 8, s.w + 18, s.h + 6, 14); c.fill(); }
    if (p.on) { const range = G.V.range * (G.hero.range || 1) * (G.turbo > 0 ? 1.3 : 1); c.save(); c.translate(p.x, p.y); const g = c.createRadialGradient(0, 0, 30, 0, 0, range + 20); const q = G.turbo > 0 ? '255,226,90' : '255,255,255'; g.addColorStop(0, `rgba(${q},.6)`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, range + 20, p.a - .58, p.a + .58); c.fill(); c.restore(); }
    for (const v of G.waves) { c.globalAlpha = 1 - v.t / .4; c.beginPath(); c.ellipse(v.x, v.y, 40 + v.t * 330, 24 + v.t * 200, 0, 0, TAU); c.lineWidth = 9; c.strokeStyle = '#fff'; c.stroke(); c.globalAlpha = 1; }
    const inView = (x, y, m = 160) => x > cx - m && x < cx + w + m && y > cy - m && y < cy + h + m;
    const L = []; for (const m of G.mess) if (inView(m.x, m.y)) L.push([m.y - 10, () => Art.mess(c, m, t)]); for (const s of G.solid) if (s.x < cx + w + 40 && s.x + s.w > cx - 40 && s.y - s.H - 100 < cy + h && s.y + s.h > cy - 20) L.push([s.y + s.h, () => Art.furniture(c, s.f, s.a)]);
    for (const e of G.foes) if (inView(e.x, e.y)) L.push([e.y, () => Art.foe(c, e, t, R.floor === 'moon')]); if (G.boss) L.push([G.boss.y, () => Art.foe(c, G.boss, t)]); for (const q of G.picks) L.push([q.y, () => Art.pickup(c, q, t)]);
    for (const b of G.bots) if (inView(b.x, b.y)) L.push([b.y, () => { c.save(); c.translate(b.x, b.y); c.fillStyle = '#2a1a4a40'; c.beginPath(); c.ellipse(0, 2, 35, 20, 0, 0, TAU); c.fill(); if (G.state === 'win' && !calm) c.translate(0, -Math.abs(Math.sin(t * 8 + b.k)) * 26); Art.bot(c, b.k, { a: b.a, t, move: b.move, happy: b.done || G.state === 'win' }); c.restore(); }]);
    L.push([p.y, () => { c.save(); c.translate(p.x, p.y); c.fillStyle = '#2a1a4a40'; const q = 1 - Math.min(.5, p.z / 260); c.beginPath(); c.ellipse(0, 0, 25 * q, 10 * q, 0, 0, TAU); c.fill(); c.translate(0, -p.z); if (p.inv > 0 && p.dizzy <= 0 && p.stuck <= 0 && Math.sin(t * 34) > .2) c.globalAlpha = .45; c.scale(1.12, 1.12); Art.hero(c, G.heroId, { a: p.a, t, move: p.move && p.z <= 0, vac: G.vac, on: p.on, turbo: G.turbo > 0, dizzy: p.dizzy > 0, air: p.z > 0 }); if (R.floor === 'moon') { el(c, 0, -58, 37, 38, '#bfe9ff33', 2.5); } c.restore(); }]);
    L.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
    for (const m of G.mess) if (m.tug > 0 && m.hp < m.max) { const u = 1 - m.hp / m.max; rr(c, m.x - 24, m.y - 48, 48, 11, 5, '#fff', 2.5); rr(c, m.x - 22, m.y - 46, 44 * u, 7, 3, m.lvl > G.V.power && G.turbo <= 0 ? '#ff7a3c' : '#25c26e', 0); }
    if (G.boss) { const b = G.boss, bw = 130; rr(c, b.x - bw / 2, b.y - b.z - 160 * b.s, bw, 16, 8, '#fff'); rr(c, b.x - bw / 2 + 3, b.y - b.z - 160 * b.s + 3, Math.max(4, (bw - 6) * b.hp / b.max), 10, 5, '#ff3c5f', 0); }
    G.parts.forEach(q => drawPart(c, q)); for (const e of G.foes) if (e.say) say(c, e.x, e.y - e.h - 18, e.say.s); for (const b of G.bots) if (b.say && inView(b.x, b.y, 0)) say(c, b.x, b.y - 62, b.say.s);
    for (const q of G.texts) { const u = q.t / 1.3; c.globalAlpha = Math.min(1, (1 - u) * 3); const s = (q.t < .12 ? .6 + q.t * 4 : 1) * 24 * q.big; c.font = `${s}px ${FONT}`; const hw = c.measureText(q.s).width / 2 + 10; outlined(c, q.s, clamp(q.x, cx + hw, cx + w - hw), Math.max(cy + view.pad.t - 8, q.y) - u * 46, s, q.col); c.globalAlpha = 1; }
    c.restore(); edges(c, w, h); const u = view.hud; c.setTransform(u.k, 0, 0, u.k, u.x, u.y); hud(c, u.w, u.h);
  }
  function edges(c, w, h) {
    const t = G.t;
    if (G.flash > 0) { c.fillStyle = `rgba(255,60,95,${G.flash})`; c.fillRect(0, 0, w, h); }
    // arrows to the last few messes
    if (G.state === 'play' && G.mess.length <= 6) for (const m of G.boss ? [G.boss] : G.mess) { const x = m.x - G.cam.x, y = m.y - G.cam.y; if (x > 20 && x < w - 20 && y > 20 && y < h - 20) continue; const a = Math.atan2(y - h / 2, x - w / 2), q = Math.min((w / 2 - 60) / Math.abs(Math.cos(a) || .001), (h / 2 - 100) / Math.abs(Math.sin(a) || .001)); c.save(); c.translate(w / 2 + Math.cos(a) * q, h / 2 + Math.sin(a) * q); c.rotate(a); const s = 1 + Math.sin(t * 6) * .12; c.scale(s, s); Art.poly(c, [[-14, -18], [20, 0], [-14, 18], [-6, 0]], '#ffd23f', 4); c.restore(); }
  }
  function hud(c, w, h) {
    const p = G.p, t = G.t, left = G.mess.length, touch = view.touch, tall = view.hud.tall;
    // hearts and battery
    rr(c, 16, 14, Math.max(262, 30 + p.max * 34), 92, 18, '#ffffff', 4); for (let i = 0; i < p.max; i++) heart(c, 42 + i * 34, 38, 12 * (p.hearts === 1 && i === 0 ? 1 + Math.sin(t * 9) * .15 : 1), i < p.hearts ? '#ff3c5f' : '#ded8ea', 3);
    const B = G.battery, low = B < 25 && G.turbo <= 0, bc = G.turbo > 0 ? '#ffc928' : B > 50 ? '#25c26e' : B > 25 ? '#ffb42e' : '#ff3c5f'; rr(c, 28, 62, 222, 32, 9, low && Math.sin(t * 12) > 0 ? '#ffd3da' : '#eeeaf6'); rr(c, 251, 71, 9, 14, 3, INK, 0); const bw = (G.turbo > 0 ? G.turbo / 7 : B / 100) * 214; if (bw > 3) rr(c, 32, 66, bw, 24, 6, bc, 0); bolt(c, 46, 78, 10, '#fff', 2.2); c.font = `17px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(G.turbo > 0 ? 'Turbo!' : `${Math.ceil(B)}%  ${G.V.name}`, 66, 79);
    // clock and progress
    const s = Math.max(0, Math.ceil(G.time)), hot = s <= 30, q = hot ? 1 + Math.max(0, Math.sin(t * 7)) * .05 : 1; c.save(); c.translate(tall ? w - 128 : w / 2, 14); c.scale(q, q); rr(c, -112, 0, 224, 84, 18, hot ? '#ff5a3c' : '#ffc928', 4); c.fillStyle = hot ? '#fff' : INK; c.font = `38px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`, 0, 28); const done = G.cleaned / Math.max(1, G.cleaned + left); rr(c, -96, 53, 192, 20, 10, '#fff'); if (done > .02) rr(c, -93, 56, 186 * done, 14, 7, '#25c26e', 0); c.fillStyle = INK; c.font = `${touch ? 16 : 13}px ${FONT}`; c.fillText(G.boss ? 'Dust Bunny King!' : `${left} ${left === 1 ? 'mess' : 'messes'} left`, 0, 64); c.restore();
    // map
    const mw = touch ? 132 : 172, mk = mw / G.R.W, mh = G.R.H * mk, mx = !touch ? w - mw - 18 : tall ? 21 : w - mw - 134, my = !touch ? h - mh - 18 : tall ? 121 : 19; rr(c, mx - 5, my - 5, mw + 10, mh + 10, 12, '#fffffff0', 4); c.fillStyle = '#cfc6e0'; for (const f of G.solid) c.fillRect(mx + f.x * mk, my + f.y * mk, f.w * mk, f.h * mk); el(c, mx + G.R.dock[0] * mk, my + G.R.dock[1] * mk, 6, 6, '#22b8e6', 1.5); for (const m of G.mess) Art.dot(c, mx + m.x * mk, my + m.y * mk, m.lvl >= 4 ? 4 : 2.8, m.lvl >= 4 ? '#3fa31c' : '#a4693b'); for (const e of G.foes) if (e.type !== 'brick') Art.dot(c, mx + e.x * mk, my + e.y * mk, 3.2, '#ff3c5f'); if (G.boss) Art.dot(c, mx + G.boss.x * mk, my + G.boss.y * mk, 7, '#ff3c5f'); for (const b of G.bots) el(c, mx + b.x * mk, my + b.y * mk, 4.5, 4.5, BOTS[b.k].color, 1.8); star(c, mx + p.x * mk, my + p.y * mk, 8, '#ffd23f', 2);
    // score and floor shine
    c.save(); if (touch) c.translate(tall ? 154 : 0, 176 - h);
    const sw = tall ? 204 : 236; rr(c, 16, h - 60, sw, 44, 14, '#ffffff', 4); c.fillStyle = INK; c.font = `18px ${FONT}`; c.textAlign = 'left'; c.fillText(`${G.score}`, 58, h - 37); star(c, 38, h - 38, 12, '#ffc928', 2.5); c.fillStyle = INK; c.textAlign = 'right'; c.fillText(`Shine ${shinePct()}%`, sw + 4, h - 37);
    c.restore(); c.save(); if (touch) c.translate(tall ? 154 : 0, 276 - h);
    if (G.combo >= 2) { const u = clamp(G.comboT / 2.6, 0, 1); outlined(c, `${G.combo} in a row`, 134, h - 92, 24 + Math.min(8, G.combo * .6), G.combo >= 8 ? '#ff8a3c' : '#ffd23f'); rr(c, 74, h - 74, 120, 7, 3, '#2a1a4a88', 0); rr(c, 74, h - 74, 120 * u, 7, 3, '#ffd23f', 0); }
    c.restore();
    if (G.tip && G.state === 'play' && !(touch && G.banner)) { c.font = `21px ${FONT}`; const L = wrap(c, G.tip.s, w - 90), tw = Math.max(...L.map(l => c.measureText(l).width)) + 48, k = Math.min(1, G.tip.t * 6, (4.5 - G.tip.t) * 6), ty = (tall ? 262 : 116) - (1 - k) * 20; c.globalAlpha = clamp(k, 0, 1); rr(c, w / 2 - tw / 2, ty, tw, 18 + L.length * 28, 16, INK, 0); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; L.forEach((l, i) => c.fillText(l, w / 2, ty + 24 + i * 28)); c.globalAlpha = 1; }
    if (G.state === 'ready') { const n = G.ready > 1.6 ? 'Ready' : G.ready > .8 ? 'Set' : 'Clean!', u = (G.ready % .8) / .8; outlined(c, n, w / 2, h * (tall ? .37 : touch ? .4 : .27), 78 + u * 34, n === 'Clean!' ? '#7dffb2' : '#ffd23f'); lines(c, R_goal(), w / 2, h * (tall ? .64 : touch ? .68 : .74), 24, '#fff', touch ? Math.min(w - 40, 520) : w); }
    if (G.banner) { const y = h * (touch ? .37 : .28), m = touch && !tall ? w - 460 : w - 40; big(c, G.banner.s, w / 2, y, 58, '#ffd23f', m); lines(c, G.banner.sub, w / 2, y + 54, 21, '#fff', m); }
    if (G.state === 'win') big(c, G.mission ? `Mission ${MISSIONS.indexOf(G.mission) + 1} complete!` : 'All clean!', w / 2, h * (touch ? .42 : .34), 88, '#7dffb2', w - 40); if (G.state === 'lose') big(c, G.why === 'time' ? (G.mission ? 'Time is up!' : 'Ding dong!') : 'All worn out!', w / 2, h * (touch ? .42 : .34), 78, '#ff9ab0', w - 40);
  }
  const R_goal = () => G.mission ? `Mission ${MISSIONS.indexOf(G.mission) + 1}: clean up ${G.startCount} messes ${G.mission.goal}!` : `Guests are coming! Clean up ${G.startCount} messes before the doorbell rings.`;
  return { input, start: o => start({ ...o, heroId: o.hero }), update, render, resize, view, result, blocked, finish, get G() { return G; }, stop() { G = null; Sound.vacuum(false); }, set onEnd(f) { onEnd = f; }, shinePct };
})();
