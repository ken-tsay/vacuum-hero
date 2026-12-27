// A robot player for tuning the difficulty. Paste into the browser console on the title screen, then:
//   await Playtest.run({ room: 'living', vac: 'v12', diff: 'normal', hero: 'jett', skill: 0.6 }, 5)
// skill 1 is a very good player, 0.4 is somebody still learning.
window.Playtest = (() => {
  const C = 40, I = Game.input;
  function path(G, goal) { // walk distance search from the player to the first cell that satisfies goal
    const { w, h, g } = G.grid, s = (G.p.y / C | 0) * w + (G.p.x / C | 0), from = new Int32Array(w * h).fill(-2), q = [s]; from[s] = -1;
    for (let k = 0; k < q.length; k++) { const n = q[k], x = n % w, y = n / w | 0, hit = goal(x * C + 20, y * C + 20); if (hit) { const cells = []; let m = n; while (from[m] !== -1) { cells.unshift(m); m = from[m]; } return { hit, cells: cells.map(m => [m % w * C + 20, (m / w | 0) * C + 20]) }; }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = x + a, j = y + b, m = j * w + i; if (i >= 0 && j >= 0 && i < w && j < h && from[m] === -2 && (g[m] || k === 0)) { from[m] = n; q.push(m); } } }
    return null;
  }
  const toward = (dx, dy) => { I.x = Math.abs(dx) > 9 ? Math.sign(dx) : 0; I.y = Math.abs(dy) > 9 ? Math.sign(dy) : 0; };
  function think(b, G) {
    const p = G.p; b.t -= 1 / 60; if (b.t > 0) return; b.t = .12; I.vac = false;
    if (b.lost > 0) { b.lost -= .12; I.vac = Math.random() < .3; return; }
    if (Math.random() < (1 - b.skill) * .07) { b.lost = .7; toward(Math.random() * 60 - 30, Math.random() * 60 - 30); return; }
    const threat = G.foes.filter(e => e.pop <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < 135).sort((a, c) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y))[0];
    if (p.z > 0 && threat) { toward(threat.x - p.x, threat.y - p.y); return; }
    if (threat && p.inv <= 0 && Math.random() < b.skill * .7) { I.jump = true; toward(threat.x - p.x, threat.y - p.y); return; }
    if (G.battery < 10) b.charge = true; if (G.battery > 95) b.charge = false;
    let r; const D = G.R.dock, B = G.boss;
    if (b.charge) { r = path(G, (x, y) => Math.hypot(x - D[0], y - D[1]) < 45); if (r && !r.cells.length) { I.x = I.y = 0; return; } }
    else { const T = B ? [B] : G.mess; const near = T.map(m => [m, Math.hypot(m.x - p.x, m.y - p.y)]).sort((a, c) => a[1] - c[1])[0]; if (!near) { I.x = I.y = 0; return; }
      const [m, d] = near; if (d < G.V.range * .85) { I.vac = true; const q = Math.abs(((Math.atan2(m.y - p.y, m.x - p.x) - p.a + Math.PI * 3) % TAU) - Math.PI); if (q > .45 || d > 110) { toward(m.x - p.x, m.y - p.y); if (!I.x && !I.y) I.x = 1; } else I.x = I.y = 0; if (B && d < 120 && Math.random() < b.skill * .25) I.jump = true; b.same = b.m === m ? (b.same || 0) + 1 : 0; b.m = m; if (b.same < 60) return; }
      r = path(G, (x, y) => T.some(m => Math.hypot(m.x - x, m.y - y) < 75)); }
    if (!r) { I.x = Math.random() < .5 ? 1 : -1; I.y = Math.random() < .5 ? 1 : -1; return; }
    const c = r.cells[Math.min(1, r.cells.length - 1)]; if (c) toward(c[0] - p.x, c[1] - p.y);
  }
  function play(o, stopAt = 1e9) { let res = null; Game.onEnd = r => { res = r; }; const G = Game.start(o), b = { t: 0, skill: o.skill || .7, lost: 0 }; let n = 0; G.bossAt = 0; while (!res && n++ < 60 * 600) { if (G.state === 'play') think(b, G); if (G.boss && !G.bossAt) { G.bossAt = G.t; } Game.update(1 / 60); if (G.t > stopAt) return G; } I.x = I.y = 0; I.vac = false; return { ...res, secs: Math.round(G.t), bossSecs: G.bossAt ? Math.round(G.t - G.bossAt) : null }; }
  async function run(o, n = 5) { const a = []; for (let i = 0; i < n; i++) { a.push(play(o)); await new Promise(r => setTimeout(r)); } const avg = k => Math.round(a.reduce((s, r) => s + (r[k] || 0), 0) / n * 10) / 10; return { ...o, win: a.filter(r => r.win).length + '/' + n, stars: avg('stars'), timeLeft: avg('time'), missed: avg('left'), hits: avg('hits'), stomps: avg('stomps'), shine: avg('shine'), docks: avg('docks'), boss: avg('bossSecs'), by: a.reduce((s, r) => { for (const k in r.by) s[k] = (s[k] || 0) + r.by[k] / n; return s; }, {}), why: a.filter(r => !r.win).map(r => r.why).join() }; }
  // Plays the real game on screen by pressing real keys. Start a room first.
  function live(skill = .9) { const b = { t: 0, skill, lost: 0 }, down = {}, key = (c, on) => { if (!!down[c] !== on) { down[c] = on; dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c })); } };
    const id = setInterval(() => { const G = Game.G; if (!G) { clearInterval(id); return; } if (G.state !== 'play') { ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyF'].forEach(c => key(c, false)); if (G.told) clearInterval(id); return; } b.t = 0; I.jump = false; think(b, G); const j = I.jump; I.jump = false; key('ArrowLeft', I.x < 0); key('ArrowRight', I.x > 0); key('ArrowUp', I.y < 0); key('ArrowDown', I.y > 0); key('KeyF', I.vac); if (j) { key('Space', true); key('Space', false); } }, 110); return id; }
  return { play, run, live };
})();
