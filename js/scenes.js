// The short films: one for finishing each mission, and one for winning each robot.
// Everything is worked out from the time t in seconds, so a scene can be drawn at any moment.
const Scenes = (() => {
  const { el, rr, line, inkLine, poly, star, heart, bolt } = Art, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), span = (t, a, b) => clamp((t - a) / (b - a)), out = u => 1 - (1 - u) ** 3, back = u => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2, mix = (a, b, u) => a + (b - a) * u;
  const hop = (t, a, b, h) => { const u = span(t, a, b); return Math.sin(u * Math.PI) * h; };
  const JOY = ['#ff3c4f', '#ffc928', '#25c26e', '#2b8cff', '#ff7eb6', '#ffffff'];
  let S = null;

  function word(c, s, x, y, size, col, max) { c.font = `${size}px ${FONT}`; const k = Math.min(1, max / (c.measureText(s).width + size * .3)); size *= k; c.font = `${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * .28; c.strokeStyle = INK; c.strokeText(s, x, y + size * .05); c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
  function drop(c, s, y, size, col, t, at, max = 590) { // letters fall in one after another
    c.font = `${size}px ${FONT}`; const k = Math.min(1, max / (c.measureText(s).width * 1.04)); size *= k; c.font = `${size}px ${FONT}`; const ws = [...s].map(l => c.measureText(l).width * 1.04), tot = ws.reduce((a, b) => a + b, 0); let x = -tot / 2;
    [...s].forEach((l, i) => { const u = span(t, at + i * .035, at + i * .035 + .38); if (u > 0 && l !== ' ') word(c, l, x + ws[i] / 2, y - (1 - back(u)) * 170 + Math.sin(t * 3 + i * .7) * 2.5, size, col, 999); x += ws[i]; });
  }
  function rays(c, t, a, b, R) { c.fillStyle = a; c.fillRect(-R, -R, R * 2, R * 2); c.fillStyle = b; for (let i = 0; i < 12; i++) { const q = i * TAU / 12 + t * .12; c.beginPath(); c.moveTo(0, 40); c.lineTo(Math.cos(q) * R * 1.5, 40 + Math.sin(q) * R * 1.5); c.lineTo(Math.cos(q + TAU / 24) * R * 1.5, 40 + Math.sin(q + TAU / 24) * R * 1.5); c.fill(); } }
  function confetti(c, t, at, X, Y) { if (t < at) return; const R = Art.rng(11); for (let i = 0; i < 90; i++) { const x = (R() * 2 - 1) * X, v = 130 + R() * 170, p = R(), s = 7 + R() * 7, y = -Y - 30 + (t - at) * v - p * 380, w = R() * 6; if (y > Y + 20) { const z = ((y + Y) % (Y * 2 + 60)) - Y - 30; bit(x, z); } else bit(x, y); function bit(x, y) { c.save(); c.translate(x + Math.sin(t * 2 + w) * 22, y); c.rotate(t * 4 + w); c.scale(1, Math.cos(t * 6 + w)); c.fillStyle = JOY[i % 6]; c.fillRect(-s / 2, -s / 2, s, s * .7); c.restore(); } } }
  function burst(c, x, y, u, n = 16, r = 230) { if (u <= 0 || u >= 1) return; for (let i = 0; i < n; i++) { const a = i / n * TAU, d = out(u) * r * (i % 2 ? 1 : .68); c.globalAlpha = 1 - u; star(c, x + Math.cos(a) * d, y + Math.sin(a) * d, 13, JOY[i % 5], 2.5, u * 6 + i); } c.globalAlpha = 1; }
  function puffs(c, x, y, u, r = 70) { if (u <= 0 || u >= 1) return; c.globalAlpha = 1 - u; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; el(c, x + Math.cos(a) * r * out(u), y + Math.sin(a) * r * .4 * out(u), 20 * (1 - u * .4), 15 * (1 - u * .4), '#fff', 0); } c.globalAlpha = 1; }
  const at = (c, x, y, k, f) => { c.save(); c.translate(x, y); c.scale(k, k); f(); c.restore(); };
  const hero = (c, x, y, k, o) => at(c, x, y, k, () => Art.hero(c, S.hero, o)), robot = (c, i, x, y, k, o) => at(c, x, y, k, () => Art.bot(c, i, o));
  const shade = (c, x, y, w) => el(c, x, y, w, w * .27, '#2a1a4a33', 0);
  function medal(c, n, t, land, x, y) { const u = span(t, land - .3, land); if (u <= 0) return; const k = mix(3.4, 1, u * u) * (1 + hop(t, land, land + .25, .12)); c.save(); c.globalAlpha = clamp(u * 2); c.translate(x, y); c.rotate(-.14 + (1 - u) * 1.2); c.scale(k, k); for (const s of [-1, 1]) poly(c, [[s * 8, 34], [s * 44, 30], [s * 52, 104], [s * 30, 88], [s * 14, 106]], s < 0 ? '#ff5a3c' : '#e23c2a'); c.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, r = i % 2 ? 58 : 66; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); Art.ink(c, '#ffc928', 4); el(c, 0, 0, 47, 47, '#fff3c9', 3); star(c, 0, -2, 38, '#ff5a3c', 3.5); word(c, String(n + 1), 0, 1, 34, '#fff', 99); c.restore(); }

  // ---- one film for each mission ----
  const FILMS = [
    (c, t, X, Y) => { // bouncing on the freshly made bed
      rays(c, t, '#ffc928', '#ffd862', Math.max(X, Y) * 1.5); shade(c, -20, 262, 270); const b = Math.abs(Math.sin(Math.max(0, t - .5) * 3.6)), low = t > .5 ? 1 - b : 0;
      at(c, -185, 0, 1, () => { c.save(); c.translate(0, 256); c.scale(1, 1 - low * .05); c.translate(0, -256); Art.furniture(c, ['bed', 0, 10, 330, 246]); c.restore(); });
      for (let i = 0; i < 7; i++) { const u = ((t - .6) * .5 + i / 7) % 1; if (t > .9) at(c, -20 + Math.sin(i * 2.4 + t) * 190, 90 - u * 190, 1, () => { c.globalAlpha = 1 - u; c.rotate(Math.sin(t * 2 + i)); el(c, 0, 0, 15, 5, '#fff', 2); c.globalAlpha = 1; }); }
      hero(c, -20, mix(-330, 118, out(span(t, 0, .5))) - (t > .5 ? b * 105 : 0), 1.75, { a: 1.2, t, air: b > .25 }); for (let i = 0; i < 5; i++) { const q = Math.sin(t * 5 + i * 1.7); if (q > 0 && t > 1) star(c, [-230, 190, -160, 130, 240][i], [90, 150, 220, 60, 236][i], 17 * q, '#fff', 2.5, t); }
    },
    (c, t, X, Y) => { // down the slide, again and again
      const R = Math.max(X, Y) * 1.5; rays(c, t, '#6fd0f7', '#8bdcfa', R); el(c, 0, 196 + R * .5, R * 1.3, R * .5, '#6cc653', 4); el(c, 0, 236 + R * .5, R * 1.3, R * .5, '#84d665', 0);
      for (const [x, y] of [[-250, -40], [90, -90]]) for (const [a, b, r] of [[-30, 6, 22], [0, -4, 32], [32, 6, 24]]) el(c, x + a + Math.sin(t * .5) * 14, y + b, r, r * .7, '#fff', 0);
      at(c, -250, 224, 1.05, () => Art.furniture(c, ['oak', -75, -110, 150, 110])); shade(c, 0, 236, 210);
      for (const x of [-150, -106]) inkLine(c, [[x, 236], [x, -34]], '#2b8cff', 9); for (let y = 206; y > -10; y -= 38) inkLine(c, [[-150, y], [-106, y]], '#ffc928', 6); inkLine(c, [[-60, 4], [-60, 236]], '#2b8cff', 9);
      const q = [[-156, 4], [-60, 4], [70, 190], [150, 206], [150, 226], [56, 220], [-76, 26], [-156, 26]]; poly(c, q, '#ff5a3c', 4); inkLine(c, [[-52, -8], [74, 172], [148, 188]], '#ff8a6b', 6);
      const u = t % 3.1; let x, y, a = 0, air = false, move = false; if (u < .9) { x = -128; y = mix(236, 0, u / .9); a = -1.57; move = true; } else if (u < 1.15) { x = mix(-128, -66, (u - .9) / .25); y = 0; move = true; } else if (u < 1.8) { const v = ((u - 1.15) / .65) ** 1.6; x = mix(-66, 150, v); y = v < .66 ? mix(0, 184, v / .66) : mix(184, 200, (v - .66) / .34); air = true; } else { const v = span(u, 1.8, 2.25); x = mix(150, 212, v); y = mix(200, 238, v) - Math.sin(v * Math.PI) * 70; a = 1.2; air = v < 1; if (v >= 1) y -= Math.abs(Math.sin((u - 2.25) * 11)) * 26; }
      hero(c, x, y, 1.45, { a, t, air, move }); puffs(c, 212, 238, span(u, 2.24, 2.7)); if (S.bots > 0) robot(c, 0, -20 + Math.sin(t * 1.2) * 60, 262, 1.25, { a: Math.cos(t * 1.2) > 0 ? .3 : 2.8, t, move: 1, happy: 1 });
    },
    (c, t, X, Y) => { // three, two, one, blast-off!
      const R = Math.max(X, Y) * 1.5, go = 2.1, up = Math.max(0, t - go), fly = out(span(t, go, go + 1.6)); c.fillStyle = '#17123f'; c.fillRect(-R, -R, R * 2, R * 2); const N = Art.rng(4); for (let i = 0; i < 120; i++) { const x = (N() * 2 - 1) * X * 1.1, k = N(), L = Y * 2 + 80, y = ((N() * L + up * (90 + k * 260)) % L) - Y - 40, s = 1 + k * 2.4; c.fillStyle = '#fff'; c.fillRect(x, y, s, s + fly * k * 16); }
      const py = ((up * 46) % (Y * 2 + 300)) - Y - 120; if (t > go) { el(c, X * .62, py, 58, 58, '#ff9a5c', 4); el(c, X * .62, py, 92, 17, null, 7, -.3); el(c, -X * .66, py * .7 + 150, 40, 40, '#3f8cff', 4); el(c, -X * .66 - 8, py * .7 + 140, 16, 9, '#4ed07a', 0); }
      const gy = 214 + up * up * 260; if (gy < Y + 260) { el(c, 0, gy + R * .4, R * 1.2, R * .4, '#8883ad', 4); for (const [x, r] of [[-210, 32], [190, 42], [60, 24]]) el(c, x, gy + 66, r, r * .4, '#6f6a94', 0); }
      const jig = t > 1 ? Math.sin(t * 70) * (t < go ? 2.6 : 1.2) : 0, y = 214 - hop(t, go, go + 1, 60) - fly * 34 + Math.sin(up * 2) * 9 * fly;
      if (t > 1.5) { const f = (t > go ? 1.25 : span(t, 1.5, go) * .55) * (1 + Math.sin(t * 50) * .14); for (const [w, h, k] of [[33, 124, '#ff5a3c'], [23, 88, '#ffc928'], [12, 50, '#fff']]) { c.beginPath(); c.moveTo(-w, y - 12); c.quadraticCurveTo(-w * .8, y + h * f * .6, 0, y + h * f); c.quadraticCurveTo(w * .8, y + h * f * .6, w, y - 12); c.closePath(); c.fillStyle = k; c.fill(); } if (t < go + 1.2) for (let i = 0; i < 9; i++) { const u = (t * 1.6 + i / 9) % 1; c.globalAlpha = (1 - u) * (1 - span(t, go + .4, go + 1.2)); el(c, (i % 2 ? 1 : -1) * (30 + u * 190), gy + 6 - u * 26, 20 + u * 34, 16 + u * 24, '#fff', 0); } c.globalAlpha = 1; }
      at(c, jig, y, .95, () => { Art.furniture(c, ['rocket', -100, -150, 200, 150]); c.save(); c.beginPath(); c.arc(0, -264, 24, 0, TAU); c.clip(); c.translate(0, -230); Art.hero(c, S.hero, { a: 1.3, t }); c.restore(); el(c, 0, -264, 26, 26, null, 4); });
      if (t < go) { const n = 3 - Math.floor(t / .7), u = (t % .7) / .7; c.globalAlpha = 1 - u * u; word(c, String(n), -190, 40, 130 + u * 50, '#ffd23f', 300); c.globalAlpha = 1; }
      for (let i = 0; i < S.bots; i++) { const s = i ? 1 : -1, v = back(span(t, go + .7 + i * .25, go + 1.5 + i * .25)); if (v) at(c, s * 175, mix(Y + 90, 70 + Math.sin(t * 2.4 + i * 2) * 22, v), 1.4, () => { c.fillStyle = Math.sin(t * 40) > 0 ? '#ffc928' : '#ff5a3c'; c.beginPath(); c.moveTo(-13, 2); c.lineTo(0, 40); c.lineTo(13, 2); c.fill(); c.rotate(Math.sin(t * 2 + i) * .15); Art.bot(c, i, { a: 1.4, t, happy: 1 }); }); }
      if (t > go + 1.4) for (let i = 0; i < 5; i++) burst(c, [-.55, .5, -.2, .7, .1][i] * X, [-.35, -.5, -.62, .1, -.3][i] * Y, ((t * .7 + i * .37) % 1.5), 12, 120);
    },
  ];
  // ---- a present falls from the sky, and a robot is inside ----
  function gift(c, t, X, Y) {
    const k = S.n, B = BOTS[k], open = 2.5; rays(c, t, '#6b3fe0', '#7c52ee', Math.max(X, Y) * 1.5); el(c, 0, 236, X * 1.4, 92, '#ffe9b0', 4);
    const grime = span(t, 5, 7.2); for (let i = 0; i < 26; i++) { const x = -190 + i * 15; if ((x + 190) / 380 > grime) { el(c, x, 262 + Math.sin(i * 5) * 13, 17, 9, '#8a6f5288', 0); Art.dot(c, x + 4, 258 + Math.cos(i * 3) * 14, 2.6, '#5b4632'); } else if (Math.sin(t * 6 + i * 2) > .8) star(c, x, 262 + Math.sin(i * 5) * 13, 9, '#fff', 0, t); }
    const fall = out(span(t, 0, 1.15)), gy = mix(-Y - 160, 226, fall), wig = t > 1.3 && t < open ? Math.sin(t * 34) * .07 * span(t, 1.3, open) * 2 : 0, gone = span(t, open + 1.4, open + 1.9), x0 = 0;
    hero(c, -205, 226 - (t > open ? Math.abs(Math.sin(t * 7)) * 34 : 0), 1.6, { a: t < 1.15 ? .2 : .5, t, air: t > open && Math.abs(Math.sin(t * 7)) > .3 });
    if (k > 0) robot(c, 0, 205, 236 - (t > open ? Math.abs(Math.sin(t * 7 + 1)) * 30 : 0), 1.35, { a: 2.4, t, happy: t > open });
    if (gone < 1) at(c, x0, gy, 1 - gone, () => {
      if (t < 1.35) { c.globalAlpha = 1 - span(t, 1.1, 1.35); for (const x of [-92, -30, 30, 92]) line(c, [[x, -238], [x * .3, -108]], INK, 3); c.beginPath(); c.moveTo(-104, -230); c.bezierCurveTo(-104, -350, 104, -350, 104, -230); c.quadraticCurveTo(70, -258, 36, -232); c.quadraticCurveTo(0, -258, -36, -232); c.quadraticCurveTo(-70, -258, -104, -230); Art.ink(c, '#ff5a3c', 4); c.beginPath(); c.moveTo(-36, -232); c.quadraticCurveTo(-34, -310, 0, -319); c.quadraticCurveTo(34, -310, 36, -232); c.quadraticCurveTo(0, -258, -36, -232); Art.ink(c, '#fff', 3); c.globalAlpha = 1; }
      c.rotate(wig); const q = hop(t, 1.12, 1.35, .16); c.scale(1 + q, 1 - q);
      if (t > open) { const g = c.createRadialGradient(0, -90, 8, 0, -90, 190); g.addColorStop(0, '#fff6b8'); g.addColorStop(1, '#fff6b800'); c.fillStyle = g; c.fillRect(-190, -280, 380, 380); }
      rr(c, -68, -100, 136, 100, 9, B.color, 4); rr(c, -14, -100, 28, 100, 0, '#fff', 3); const f = span(t, open, open + .8); c.save(); c.translate(f * 190, -100 - Math.sin(f * Math.PI) * 170 + f * 60); c.rotate(f * 4); c.globalAlpha = 1 - span(f, .7, 1); rr(c, -76, -28, 152, 32, 8, B.dark, 4); rr(c, -14, -28, 28, 32, 0, '#fff', 3); for (const s of [-1, 1]) el(c, s * 23, -42, 23, 14, '#fff', 3.5, s * -.4); el(c, 0, -36, 9, 9, '#fff', 3); c.restore(); });
    puffs(c, 0, 232, span(t, 1.12, 1.6), 120); burst(c, 0, 110, span(t, open, open + 1), 20, 290);
    if (t > open) { const u = span(t, open, open + 1), v = span(t, open + 1, open + 1.45); let x = 0, y = u < 1 ? mix(150, -10, out(u)) : mix(-10, 214, v * v), a = Math.PI / 2 + (u < 1 ? u * TAU * 2 : 0), move = 0;
      if (t > 4.2) { const w = t - 4.2; if (w < .8) { x = mix(0, -200, w / .8); y = mix(214, 262, w / .8); a = 2.8; } else if (w < 3) { x = mix(-200, 200, (w - .8) / 2.2); y = 262; a = .25; } else if (w < 3.8) { x = mix(200, 0, w - 3 > .8 ? 1 : (w - 3) / .8); y = mix(262, 240, (w - 3) / .8); a = 2.7; } else { y = 240 - Math.abs(Math.sin(w * 7)) * 30; a = 1.57; } move = w < 3.8 ? 1 : 0; }
      shade(c, x, Math.max(y, 214) + 8, 56); robot(c, k, x, y, 1.75 + hop(t, open, open + 1, .7), { a, t, move, happy: t < 4.2 || t > 8 }); puffs(c, 0, 220, span(t, open + 1.45, open + 1.9), 90); }
  }

  const FILM = {
    mission(c, t, X, Y) { const n = S.n, h = n === 2 ? 2.7 : .55; FILMS[n](c, t, X, Y); confetti(c, t, h + .7, X, Y); drop(c, `Mission ${n + 1}`, -262, 62, '#fff', t, h); drop(c, 'complete!', -190, 80, n === 0 ? '#7dffb2' : '#ffd23f', t, h + .3); medal(c, n, t, h + 1.5, 222, -78); },
    robot(c, t, X, Y) { gift(c, t, X, Y); if (t < 2.5) drop(c, 'A present for you!', -240, 58, '#fff', t, .2); else { drop(c, S.n ? 'Another robot!' : 'You won a robot!', -258, 64, '#ffd23f', t, 2.6); drop(c, `Meet ${BOTS[S.n].name}`, -186, 54, '#fff', t, 3); } if (t > 4) { c.globalAlpha = span(t, 4, 4.4); word(c, S.n ? 'Now two robots scrub the floor' : 'It scrubs the dirty floor for you', 0, -128, 27, '#fff', 590); c.globalAlpha = 1; } confetti(c, t, 2.7, X, Y); },
  };
  const CUES = {
    mission: n => { const h = n === 2 ? 2.7 : .55; return [...(n === 2 ? [[0, 'tick'], [.7, 'tick'], [1.4, 'tick'], [1.6, 'launch']] : n === 1 ? [[1.15, 'whee'], [4.25, 'whee']] : [[.5, 'boing', 0], [1.37, 'boing', 1], [2.24, 'boing', 2], [3.11, 'boing', 3]]), [h, 'win'], [h + 1.5, 'thud'], [h + 1.55, 'star', 2]]; },
    robot: n => [[.1, 'whee'], [1.12, 'thud'], [1.6, 'low'], [2.5, 'tada'], [3.95, 'thud'], [4.1, 'beep', n], [5, 'turbo'], [7.3, 'full'], [8.1, 'beep', n]],
  };
  function start(o) { S = { ...o, t: 0, i: 0, cues: CUES[o.kind](o.n) }; }
  function draw(c, W, H, dt) {
    if (!S) return; S.t += dt; while (S.i < S.cues.length && S.cues[S.i][0] <= S.t) { const q = S.cues[S.i++]; Sound.fx(q[1], q[2]); }
    const t = calm ? 9 : S.t, s = Math.min(W / 620, H / 660), hit = S.kind === 'mission' ? (S.n === 2 ? 4.2 : 2.05) : 1.12, j = calm ? 0 : Math.max(0, 1 - Math.abs(t - hit - .15) * 6) * 9;
    c.save(); c.translate(W / 2 + Math.sin(t * 90) * j, H / 2 + (H > W ? -H * .04 : 0) + Math.cos(t * 80) * j); c.scale(s, s); FILM[S.kind](c, t, W / 2 / s + 12, H / 2 / s + 40); c.restore();
  }
  return { start, draw, get now() { return S; } };
})();
