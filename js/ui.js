// Menus, keyboard and the main loop.
(() => {
  const $ = id => document.getElementById(id), S = JSON.parse(STORE.vhSave || '{}');
  const pickd = { hero: S.hero in HEROES ? S.hero : 'jett', vac: S.vac in VACS ? S.vac : 'v12', room: S.room in ROOMS ? S.room : 'living', diff: S.diff in DIFFS ? S.diff : 'normal' }, best = S.best || {};
  const save = () => STORE.vhSave = JSON.stringify({ ...pickd, best });
  const totalStars = () => Object.values(best).reduce((a, b) => a + b, 0), locked = id => (ROOMS[id].needStars || 0) > totalStars();
  if (locked(pickd.room)) pickd.room = 'living';
  let screen = 'title', T = 0;

  function show(name) {
    screen = name; document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === name)); document.body.classList.toggle('playing', name === 'play');
    if (['title', 'hero', 'vac', 'room'].includes(name)) { Game.stop(); Sound.pause(false); if (Sound.state !== 'none') Sound.music('menu'); }
    if (name === 'room') house(); if (name === 'title') logoReset();
    const f = document.querySelector(`#${name} [aria-pressed=true]`) || document.querySelector(`#${name} .big`); if (name === 'end') { document.activeElement.blur(); setTimeout(() => screen === 'end' && f.focus(), 1300); } // so mashing Space does not skip the results
    else if (f) f.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur();
  }
  document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Sound.init(); if (screen !== 'play' && screen !== 'pause' && screen !== 'end' && !Sound.playing) Sound.music('menu'); setTimeout(() => Sound.fx('click'), 20); if (b.dataset.go) show(b.dataset.go); });
  function choose(box, key, val) { pickd[key] = val; box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === val)); save(); }
  function option(box, id, label) { const b = document.createElement('button'); b.dataset.id = id; b.setAttribute('aria-pressed', false); if (label) b.textContent = label; box.append(b); return b; }

  // heroes
  const heroCv = {}, info = () => { const h = HEROES[pickd.hero]; $('heroName').textContent = h.name; $('heroPerk').textContent = h.perk; };
  for (const id in HEROES) { const b = option($('heroes'), id), cv = document.createElement('canvas'); cv.width = cv.height = 300; b.append(cv, Object.assign(document.createElement('span'), { textContent: HEROES[id].name })); heroCv[id] = cv.getContext('2d'); b.onclick = () => { choose($('heroes'), 'hero', id); info(); }; b.ondblclick = () => show('vac'); }
  choose($('heroes'), 'hero', pickd.hero); info();
  function drawHeroes() { for (const id in heroCv) { const c = heroCv[id], on = id === pickd.hero; c.clearRect(0, 0, 300, 300); Art.el(c, 150, 254, on ? 108 : 86, on ? 30 : 22, on ? '#ffc928' : '#fff3c9', 5); c.save(); c.translate(150, 252 - (on ? Math.abs(Math.sin(T * 5)) * 12 : 0)); c.scale(2.1, 2.1); Art.hero(c, id, { a: 1.2, t: T + id.length, move: on }); c.restore(); } }

  // vacuums
  for (const id in VACS) { const v = VACS[id], b = option($('vacs'), id), cv = document.createElement('canvas'); cv.width = 300; cv.height = 435; b.style.setProperty('--c', v.color); b.style.setProperty('--tint', { v16: '#ffd0c4', v12: '#ddd0ff', v8: '#c6effb' }[id]);
    const c = cv.getContext('2d'); c.translate(150, 98); c.scale(1.12, 1.12); Art.bigVac(c, id); const bar = (n, k) => `<span class="meter">${n}<i>${[1, 2, 3, 4, 5].map(i => `<u class="${i <= k ? 'f' : ''}"></u>`).join('')}</i></span>`;
    b.append(cv); b.insertAdjacentHTML('beforeend', `<b>${v.name}</b>${bar('Power', v.power)}${bar('Battery life', { v16: 1, v12: 3, v8: 5 }[id])}<p>${v.blurb}</p>`); b.onclick = () => choose($('vacs'), 'vac', id); b.ondblclick = () => show('room'); }
  choose($('vacs'), 'vac', pickd.vac);

  // the house
  let built = false;
  function house() {
    const box = $('house');
    if (!built) { built = true; for (const id in ROOMS) { const b = option(box, id), cv = document.createElement('canvas'); cv.width = id === 'basement' ? 900 : 560; cv.height = id === 'moon' ? 560 : 280; Art.thumb(cv, ROOMS[id]); b.append(cv, document.createElement('span')); b.onclick = () => { if (locked(id)) { Sound.fx('low'); return; } choose(box, 'room', id); }; b.ondblclick = () => { if (!locked(id)) play(); }; }
      box.insertAdjacentHTML('beforeend', '<div class="goal">Win up to three stars in each room<ul><li>Clean up every mess</li><li>Finish with a quarter of the time left</li><li>Make the floor 50% shiny</li></ul></div>'); }
    for (const b of box.querySelectorAll('button')) { const id = b.dataset.id, n = best[id] || 0, lock = locked(id); b.setAttribute('aria-disabled', lock); b.lastChild.innerHTML = lock ? `Locked: ${totalStars()} of ${ROOMS[id].needStars} stars` : `${ROOMS[id].name}<em aria-label="${n} stars"><b>${'★'.repeat(n)}</b>${'★'.repeat(3 - n)}</em>`; }
    choose(box, 'room', pickd.room);
  }
  for (const id in DIFFS) option($('diffs'), id, DIFFS[id].name).onclick = () => choose($('diffs'), 'diff', id); choose($('diffs'), 'diff', pickd.diff);

  // playing
  const cv = $('game'), ctx = cv.getContext('2d');
  function play() { Sound.init(); Sound.pause(false); clearKeys(); show('play'); fit(); Game.start(pickd); }
  function pause(v) { if (v && screen === 'play' && Game.G && !Game.G.told) { clearKeys(); Sound.pause(true); show('pause'); } else if (!v && screen === 'pause') { clearKeys(); Sound.pause(false); show('play'); } }
  $('startBtn').onclick = play; $('restart').onclick = play; $('again').onclick = play; $('resume').onclick = () => pause(false); $('pauseBtn').onclick = () => pause(true);
  const label = () => { $('musicBtn').textContent = `Music ${Sound.musicOn ? 'on' : 'off'}`; $('sfxBtn').textContent = `Sounds ${Sound.sfxOn ? 'on' : 'off'}`; }; label();
  $('musicBtn').onclick = e => { Sound.toggleMusic(); label(); e.currentTarget.blur(); }; $('sfxBtn').onclick = e => { Sound.toggleSfx(); label(); e.currentTarget.blur(); };
  let last = null;
  Game.onEnd = r => {
    last = r; const newMoon = locked('moon'); if (r.stars > (best[r.room] || 0)) best[r.room] = r.stars; save();
    $('endTitle').textContent = r.win ? 'Room rescued!' : r.why === 'time' ? 'The guests are here!' : 'Time for a rest!';
    $('endText').textContent = r.win ? (newMoon && !locked('moon') ? 'You unlocked the Moon base! Find it above the house.' : `${ROOMS[r.room].name} has never looked so good.`) : r.why === 'time' ? `${r.left ? r.left + (r.left === 1 ? ' mess was' : ' messes were') + ' still' : 'The Dust Bunny King was still'} there. Clean messes close together to go faster.` : 'You ran out of hearts. Jump on toys and pets before they reach you.';
    $('stars').innerHTML = [['Clean room', r.win], ['Super fast', r.win && r.quick], ['Shiny floor', r.win && r.shiny]].map(([n, g], i) => `<div class="${g ? 'got' : ''}" style="animation-delay:${.25 + i * .35}s">${n}</div>`).join('');
    [r.win, r.win && r.quick, r.win && r.shiny].forEach((g, i) => g && setTimeout(() => Sound.fx('star', i), 350 + i * 350));
    $('stats').innerHTML = [['Score', r.score], ['Messes cleaned', r.cleaned], ['Best streak', r.best], ['Stomps', r.stomps], ['Floor shine', r.shine + '%']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); show('end'); if (r.win) setTimeout(() => screen === 'end' && Sound.music('menu'), 1700);
  };

  // keyboard
  const K = {}, clearKeys = () => { for (const k in K) K[k] = false; mouse = false; letGo(); }; let mouse = false; const fingers = new Map(), thumb = { x: 0, y: 0, vac: false };
  const MOVE = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' }, VAC = ['KeyF', 'KeyJ', 'KeyX', 'ShiftLeft', 'ShiftRight'];
  addEventListener('keydown', e => {
    if (e.code in MOVE) setTouch(false);
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (screen === 'play') { if (e.code === 'Escape' || e.code === 'KeyP') { pause(true); return; } if (e.code in MOVE || e.code === 'Space' || VAC.includes(e.code)) e.preventDefault(); if (e.code === 'Space' && !e.repeat) Game.input.jump = true; K[e.code] = true; return; }
    if (screen === 'end' && document.activeElement === document.body) { e.preventDefault(); return; }
    if (screen === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) { pause(false); return; }
    if (e.code === 'Escape') { const b = document.querySelector(`#${screen} nav [data-go]`); if (b) b.click(); return; }
    if (e.code in MOVE) { // arrows walk between buttons, whichever is nearest that way
      const bs = [...document.querySelectorAll(`#${screen} button`)].filter(b => b.offsetParent), cur = document.activeElement.getBoundingClientRect(), d = MOVE[e.code], cx = cur.x + cur.width / 2, cy = cur.y + cur.height / 2; let bb = null, bd = 1e9;
      for (const b of bs) { if (b === document.activeElement) continue; const r = b.getBoundingClientRect(), dx = r.x + r.width / 2 - cx, dy = r.y + r.height / 2 - cy, f = { l: -dx, r: dx, u: -dy, d: dy }[d], s = Math.abs(d === 'l' || d === 'r' ? dy : dx); if (f < 8) continue; const q = f + s * 2.2; if (q < bd) { bd = q; bb = b; } }
      if (bb) { bb.focus(); if (bb.dataset.id && !(bb.parentNode.id === 'house' && locked(bb.dataset.id))) bb.click(); } e.preventDefault(); }
    if (e.code === 'Enter' && document.activeElement.dataset && document.activeElement.dataset.id && !e.repeat) { e.preventDefault(); const n = { hero: () => show('vac'), vac: () => show('room'), room: () => { if (!locked(pickd.room)) play(); } }[screen]; Sound.init(); Sound.fx('click'); if (n) n(); }
  });
  addEventListener('keyup', e => { K[e.code] = false; }); addEventListener('blur', () => { clearKeys(); pause(true); }); document.addEventListener('visibilitychange', () => document.hidden && pause(true));
  cv.addEventListener('pointerdown', e => { mouse = e.pointerType === 'mouse'; }); addEventListener('pointerup', () => { mouse = false; }); addEventListener('resize', () => { clearKeys(); fit(); logoReset(); });
  function readKeys() { const d = k => Object.keys(MOVE).some(c => MOVE[c] === k && K[c]); Game.input.x = (d('r') ? 1 : 0) - (d('l') ? 1 : 0); Game.input.y = (d('d') ? 1 : 0) - (d('u') ? 1 : 0); Game.input.vac = mouse || thumb.vac || VAC.some(k => K[k]); if (thumb.x || thumb.y) { Game.input.x = thumb.x; Game.input.y = thumb.y; } }

  // touch: the stick appears wherever the left thumb lands. A finger can slide between the two buttons.
  const stick = $('stick'), knob = stick.firstChild, tVac = $('tVac'), tJump = $('tJump'), R = 50;
  function setTouch(v) { if (v === Game.view.touch) return; Game.view.touch = v; document.body.classList.toggle('touch', v); if (!v) letGo(); fit(); }
  function fit() { const s = getComputedStyle($('safe')), n = k => parseFloat(s[k]) || 0; Game.resize(cv, { l: n('paddingLeft'), r: n('paddingRight'), t: n('paddingTop'), b: n('paddingBottom') }); }
  function letGo() { fingers.clear(); thumb.x = thumb.y = 0; thumb.vac = false; stick.className = ''; tVac.className = tJump.className = 'tb'; stick.style.cssText = knob.style.cssText = ''; }
  const near = (el, e, m) => { const r = el.getBoundingClientRect(); return Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) < r.width / 2 + m; };
  function buttons(f, e) {
    const jump = near(tJump, e, 12) && !near(tVac, e, 0); if (jump && !f.jump) Game.input.jump = true; f.jump = jump; if (near(tVac, e, 26) && !jump) f.vac = true; // sliding up to Jump keeps the vacuum running
    const all = [...fingers.values()]; thumb.vac = all.some(q => q.vac); tVac.classList.toggle('on', thumb.vac); tJump.classList.toggle('on', all.some(q => q.jump));
  }
  function walk(f, e) {
    let dx = e.clientX - f.x, dy = e.clientY - f.y, d = Math.hypot(dx, dy); if (d > R) { f.x += dx * (1 - R / d); f.y += dy * (1 - R / d); dx *= R / d; dy *= R / d; d = R; } // the stick follows a thumb that drifts
    const m = Math.min(1, Math.max(0, (d - 7) / 20)); thumb.x = d ? dx / d * m : 0; thumb.y = d ? dy / d * m : 0;
    stick.className = 'on'; stick.style.cssText = `left:${f.x - 62}px;top:${f.y - 62}px;bottom:auto`; knob.style.transform = `translate(${dx}px,${dy}px)`;
  }
  const pad = $('touch');
  pad.addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); const f = { x: e.clientX, y: e.clientY }; fingers.set(e.pointerId, f); if (near(tVac, e, 26) || near(tJump, e, 12)) buttons(f, e); else if (e.clientX < innerWidth * .6 && ![...fingers.values()].some(q => q.walk)) { f.walk = true; walk(f, e); } });
  pad.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; if (f.walk) walk(f, e); else buttons(f, e); });
  const lift = e => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.walk) { thumb.x = thumb.y = 0; stick.className = ''; stick.style.cssText = knob.style.cssText = ''; } else { f.vac = f.jump = false; const all = [...fingers.values()]; thumb.vac = all.some(q => q.vac); tVac.classList.toggle('on', thumb.vac); tJump.classList.toggle('on', all.some(q => q.jump)); } };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault()); // no zooming or magnifier mid-game
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouch(true); }, true);

  // title: the logo starts filthy, and you can vacuum it clean with the mouse
  const lg = $('logo'), lc = lg.getContext('2d'); let dirt, clean, lm = null, lv = { x: 0, y: 0, a: 0 }, k = 1;
  function logoReset() {
    k = Math.min(2, devicePixelRatio || 1); const w = innerWidth, h = innerHeight; lg.width = w * k; lg.height = h * k; const mk = () => { const c = document.createElement('canvas'); c.width = lg.width; c.height = lg.height; return c; };
    clean = mk(); const c = clean.getContext('2d'); c.scale(k, k); for (let y = 0, j = 0; y < h; y += 90, j++) for (let x = 0, i = 0; x < w; x += 90, i++) { c.fillStyle = (i + j) % 2 ? '#2fd07b' : '#25c26e'; c.fillRect(x, y, 90, 90); }
    const s = Math.min(w / 6.2, h / 3.5); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    [['VACUUM', h * .24, s * .98], ['HERO', h * .24 + s * .98, s * 1.22]].forEach(([word, y, z], q) => { c.font = `${z}px ${FONT}`; const ws = [...word].map(l => c.measureText(l).width * 1.05), tot = ws.reduce((a, b) => a + b); let x = w / 2 - tot / 2; [...word].forEach((l, i) => { c.save(); c.translate(x + ws[i] / 2, y + Math.sin(i * 1.9 + q) * z * .05); c.rotate(Math.sin(i * 2.3 + q) * .07); c.strokeStyle = INK; c.lineWidth = z * .22; c.strokeText(l, 0, z * .06); c.strokeText(l, 0, 0); c.fillStyle = q ? '#ffc928' : '#ffffff'; c.fillText(l, 0, 0); c.restore(); x += ws[i]; }); });
    dirt = mk(); const d = dirt.getContext('2d'); d.scale(k, k); d.fillStyle = 'rgba(122,98,74,.8)'; d.fillRect(0, 0, w, h); const R = Art.rng(5); for (let i = 0; i < 260; i++) { d.fillStyle = `rgba(${70 + R() * 50},${52 + R() * 40},${36 + R() * 30},.3)`; d.beginPath(); d.ellipse(R() * w, R() * h, 20 + R() * 80, 14 + R() * 50, R() * 3, 0, TAU); d.fill(); }
    for (let i = 0; i < 34; i++) Art.mess(d, { type: Object.keys(MESS)[i % 14], x: R() * w, y: R() * h, lvl: 1, s: 1.2, rot: R() * 2 - 1 }, 0); lv.t0 = T;
  }
  addEventListener('pointermove', e => { lm = { x: e.clientX, y: e.clientY, t: T }; });
  function drawLogo(dt) {
    const w = innerWidth, h = innerHeight; let g = lm; if (!lm || T - lm.t > 2.5) { const q = (T - (lv.t0 || 0)) * .42, r = Math.floor(q), u = q - r; g = { x: w * (.08 + .84 * (r % 2 ? 1 - u : u)), y: h * (.14 + .13 * (r % 5)) + Math.sin(u * 9) * 26 }; }
    const dx = g.x - lv.x, dy = g.y - lv.y, d = Math.hypot(dx, dy), n = Math.max(1, d / 14 | 0); if (d > 2) { let q = ((Math.atan2(dy, dx) - lv.a + Math.PI * 3) % TAU) - Math.PI; lv.a += q * Math.min(1, dt * 9); } const f = Math.min(1, dt * 9), c = dirt.getContext('2d'); c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i <= n; i++) { const x = lv.x + dx * f * i / n, y = lv.y + dy * f * i / n, R = 82, gr = c.createRadialGradient(x, y, 34, x, y, R); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - R, y - R, R * 2, R * 2); } c.globalCompositeOperation = 'source-over'; lv.x += dx * f; lv.y += dy * f;
    lc.setTransform(1, 0, 0, 1, 0, 0); lc.drawImage(clean, 0, 0); lc.drawImage(dirt, 0, 0); lc.setTransform(k, 0, 0, k, 0, 0); lc.save(); lc.scale(1, 1); lc.translate(lv.x - Math.cos(lv.a) * 110, lv.y - Math.sin(lv.a) * 88); lc.scale(1.9, 1.9); Art.hero(lc, pickd.hero, { a: lv.a, t: T, move: d > 6, vac: pickd.vac, on: true }); lc.restore();
  }

  let prev = performance.now(), acc = 0;
  function frame(now) {
    const dt = Math.min(.1, (now - prev) / 1000); prev = now; T += dt;
    if (screen === 'play') { acc += dt; readKeys(); while (acc >= 1 / 60) { Game.update(1 / 60); acc -= 1 / 60; } Game.render(ctx); }
    else if (screen === 'title') drawLogo(dt); else if (screen === 'hero') drawHeroes();
    else if (screen === 'end' && last) { const c = $('endHero').getContext('2d'); c.clearRect(0, 0, 360, 280); c.save(); c.translate(140, 226 - (last.win ? Math.abs(Math.sin(T * 6)) * 20 : 0)); c.scale(1.85, 1.85); Art.hero(c, pickd.hero, { a: .3, t: T, vac: pickd.vac, dizzy: !last.win, air: last.win }); c.restore(); }
    requestAnimationFrame(frame);
  }
  setTouch(matchMedia('(pointer: coarse)').matches); fit(); show('title'); requestAnimationFrame(frame);
})();
