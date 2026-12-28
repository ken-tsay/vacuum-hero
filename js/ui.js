// Menus, keyboard and the main loop.
(() => {
  const $ = id => document.getElementById(id), S = JSON.parse(STORE.vhSave || '{}');
  const pickd = { hero: S.hero in HEROES ? S.hero : 'jett', vac: S.vac in VACS ? S.vac : 'v12', room: S.room in ROOMS && !ROOMS[S.room].mission ? S.room : 'living', diff: S.diff in DIFFS ? S.diff : 'normal' }, best = S.best || {}, won = Math.min(MISSIONS.length, S.won || 0), mstars = S.mstars || {};
  let mode = S.mode === 'mission' ? 'mission' : 'map', wins = won, mission = Math.min(wins, MISSIONS.length - 1); // wins: how many missions are finished, in order
  const robots = () => Math.min(wins, BOTS.length), place = () => mode === 'mission' ? 'missions' : 'room';
  const save = () => STORE.vhSave = JSON.stringify({ ...pickd, best, mode, won: wins, mstars });
  const totalStars = () => Object.values(best).reduce((a, b) => a + b, 0), locked = id => (ROOMS[id].needStars || 0) > totalStars();
  if (locked(pickd.room)) pickd.room = 'living';
  let screen = 'title', T = 0;

  function show(name) {
    if (name === 'place') name = place();
    screen = name; document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === name)); document.body.classList.toggle('playing', name === 'play');
    if (['title', 'mode', 'hero', 'vac', 'room', 'missions', 'tunes'].includes(name)) { Game.stop(); Sound.pause(false); if (Sound.state !== 'none') Sound.music('menu'); }
    if (name === 'room') house(); if (name === 'missions') trail(); document.querySelectorAll('.place').forEach(b => b.textContent = mode === 'mission' ? 'All missions' : 'Pick another room'); if (name === 'title') logoReset();
    const f = document.querySelector(`#${name} [aria-pressed=true]`) || document.querySelector(`#${name} .big`); if (name === 'end' || name === 'scene') { document.activeElement.blur(); setTimeout(() => screen === name && f.focus(), 1300); } // so mashing Space does not skip the results
    else if (f) f.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur();
  }
  document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Sound.init(); if (screen !== 'play' && screen !== 'pause' && screen !== 'end' && screen !== 'scene' && !Sound.playing) Sound.music('menu'); setTimeout(() => Sound.fx('click'), 20); if (b.dataset.go) show(b.dataset.go); });
  function choose(box, key, val) { pickd[key] = val; box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === val)); save(); }
  function option(box, id, label) { const b = document.createElement('button'); b.dataset.id = id; b.setAttribute('aria-pressed', false); if (label) b.textContent = label; box.append(b); return b; }

  // music tunes (Settings)
  const TUNE_NAMES = { bounce: 'A. Bouncy square', box: 'B. Music box', marimba: 'C. Marimba', space: 'D. Space drift' };
  function markTune() { $('tuneList').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tune === Sound.tune)); }
  for (const id in TUNE_NAMES) { const b = document.createElement('button'); b.dataset.tune = id; b.textContent = TUNE_NAMES[id]; b.onclick = () => { Sound.setTune(id); markTune(); }; $('tuneList').append(b); }
  markTune();

  // heroes
  const heroCv = {}, info = () => { const h = HEROES[pickd.hero]; $('heroName').textContent = h.name; $('heroPerk').textContent = h.perk; };
  for (const id in HEROES) { const b = option($('heroes'), id), cv = document.createElement('canvas'); cv.width = cv.height = 300; b.append(cv, Object.assign(document.createElement('span'), { textContent: HEROES[id].name })); heroCv[id] = cv.getContext('2d'); b.onclick = () => { choose($('heroes'), 'hero', id); info(); }; b.ondblclick = () => show('vac'); }
  choose($('heroes'), 'hero', pickd.hero); info();
  function drawHeroes() { for (const id in heroCv) { const c = heroCv[id], on = id === pickd.hero; c.clearRect(0, 0, 300, 300); Art.el(c, 150, 254, on ? 108 : 86, on ? 30 : 22, on ? '#ffc928' : '#fff3c9', 5); c.save(); c.translate(150, 252 - (on ? Math.abs(Math.sin(T * 5)) * 12 : 0)); c.scale(2.1, 2.1); Art.hero(c, id, { a: 1.2, t: T + id.length, move: on }); c.restore(); } }

  // vacuums
  for (const id in VACS) { const v = VACS[id], b = option($('vacs'), id), cv = document.createElement('canvas'); cv.width = 300; cv.height = 435; b.style.setProperty('--c', v.color); b.style.setProperty('--tint', { v16: '#ffd0c4', v12: '#ddd0ff', v8: '#c6effb' }[id]);
    const c = cv.getContext('2d'); c.translate(150, 98); c.scale(1.12, 1.12); Art.bigVac(c, id); const bar = (n, k) => `<span class="meter">${n}<i>${[1, 2, 3, 4, 5].map(i => `<u class="${i <= k ? 'f' : ''}"></u>`).join('')}</i></span>`;
    b.append(cv); b.insertAdjacentHTML('beforeend', `<b>${v.name}</b>${bar('Power', v.power)}${bar('Battery life', { v16: 1, v12: 3, v8: 5 }[id])}<p>${v.blurb}</p>`); b.onclick = () => choose($('vacs'), 'vac', id); b.ondblclick = () => show('place'); }
  choose($('vacs'), 'vac', pickd.vac);

  // the house
  let built = false;
  function house() {
    const box = $('house');
    if (!built) { built = true; for (const id in ROOMS) { if (ROOMS[id].mission) continue; const b = option(box, id), cv = document.createElement('canvas'); cv.width = id === 'basement' ? 900 : 560; cv.height = id === 'moon' ? 560 : 280; Art.thumb(cv, ROOMS[id]); b.append(cv, document.createElement('span')); b.onclick = () => { if (locked(id)) { Sound.fx('low'); return; } choose(box, 'room', id); }; b.ondblclick = () => { if (!locked(id)) play(); }; }
      box.insertAdjacentHTML('beforeend', '<div class="goal">Win up to three stars in each room<ul><li>Clean up every mess</li><li>Finish with a quarter of the time left</li><li>Make the floor 50% shiny</li></ul></div>'); }
    for (const b of box.querySelectorAll('button')) { const id = b.dataset.id, n = best[id] || 0, lock = locked(id); b.setAttribute('aria-disabled', lock); b.lastChild.innerHTML = lock ? `Locked: ${totalStars()} of ${ROOMS[id].needStars} stars` : `${ROOMS[id].name}<em aria-label="${n} stars"><b>${'★'.repeat(n)}</b>${'★'.repeat(3 - n)}</em>`; }
    choose(box, 'room', pickd.room);
  }
  for (const id in DIFFS) option($('diffs'), id, DIFFS[id].name).onclick = () => choose($('diffs'), 'diff', id); choose($('diffs'), 'diff', pickd.diff);

  // Map mode or Mission mode
  for (const [id, name, text] of [['map', 'Map mode', 'Pick any room in the house and set how hard it is.'], ['mission', 'Mission mode', 'Finish three missions in a row and win robot helpers.']]) {
    const b = document.createElement('button'), cv = document.createElement('canvas'), c = cv.getContext('2d'); b.dataset.mode = id; cv.width = 720; cv.height = 460;
    const tile = (r, x, y, w, h) => { const q = document.createElement('canvas'); q.width = w; q.height = h; Art.thumb(q, ROOMS[r]); c.save(); c.beginPath(); c.roundRect(x, y, w, h, 14); c.clip(); c.drawImage(q, x, y); c.restore(); Art.rr(c, x, y, w, h, 14, null, 6); };
    if (id === 'map') { c.fillStyle = '#59b7e8'; c.fillRect(0, 0, 720, 460); Art.poly(c, [[40, 150], [360, 14], [680, 150]], '#ff5a3c', 7); Art.rr(c, 76, 138, 568, 340, 0, '#fff3c9', 7); tile('dad', 98, 160, 254, 134); tile('play', 368, 160, 254, 134); tile('living', 98, 308, 254, 134); tile('kitchen', 368, 308, 254, 134); Art.star(c, 360, 92, 36, '#ffc928', 5); }
    else { c.fillStyle = '#6b3fe0'; c.fillRect(0, 0, 720, 460); c.setLineDash([22, 18]); Art.line(c, [[130, 330], [360, 210], [590, 110]], '#ffd23f', 12); c.setLineDash([]); [['dad', 24, 250], ['park', 254, 130], ['ship', 484, 30]].forEach(([r, x, y], i) => { tile(r, x, y, 212, 156); Art.el(c, x + 16, y + 12, 30, 30, '#ffc928', 5); c.fillStyle = INK; c.font = `36px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, x + 16, y + 14); }); [[0, 420, 410], [1, 580, 360]].forEach(([k, x, y]) => { c.save(); c.translate(x, y); c.scale(2, 2); Art.bot(c, k, { a: 1.3, t: .4, happy: k }); c.restore(); }); }
    b.append(cv); b.insertAdjacentHTML('beforeend', `<b>${name}</b><p>${text}</p>`); b.className = id === mode ? 'big' : ''; b.onclick = () => { mode = id; mission = Math.min(wins, MISSIONS.length - 1); $('modes').querySelectorAll('button').forEach(q => q.className = q === b ? 'big' : ''); save(); show('hero'); }; $('modes').append(b);
  }

  // the three missions
  const open = i => i <= wins;
  function trail() {
    const box = $('trail');
    if (!box.children.length) MISSIONS.forEach((m, i) => { const b = option(box, String(i)), cv = document.createElement('canvas'), pr = document.createElement('canvas'); cv.width = 640; cv.height = 400; Art.thumb(cv, ROOMS[m.room]); pr.width = 150; pr.height = 130; const c = pr.getContext('2d'); c.translate(75, 94); c.scale(1.6, 1.6); if (BOTS[i]) Art.bot(c, i, { a: 1.3, t: .4, happy: 1 }); else { Art.poly(c, [[-14, 16], [14, 16], [8, 4], [-8, 4]], '#8a5429'); for (const s of [-1, 1]) Art.el(c, s * 23, -22, 9, 11, null, 5); Art.poly(c, [[-23, -40], [23, -40], [17, -10], [5, 5], [-5, 5], [-17, -10]], '#ffc928'); Art.star(c, 0, -23, 11, '#fff', 2.2); }
      b.append(cv); b.insertAdjacentHTML('beforeend', `<i class="num">${i + 1}</i><b>${m.name}</b><em></em><span class="prize"></span>`); b.lastChild.append(pr, document.createElement('u')); b.onclick = () => { if (!open(i)) { Sound.fx('low'); return; } mission = i; mark(); }; b.ondblclick = () => { if (open(i)) play(); }; });
    [...box.children].forEach((b, i) => { const m = MISSIONS[i], n = mstars[i] || 0; b.setAttribute('aria-disabled', !open(i)); b.querySelector('em').innerHTML = `${m.level}<span aria-label="${n} stars"><b>${'★'.repeat(n)}</b>${'★'.repeat(3 - n)}</span>`; b.querySelector('u').textContent = !open(i) ? `Finish mission ${i} first` : i < wins ? (BOTS[i] ? `${BOTS[i].name} is on your team!` : 'All missions done!') : BOTS[i] ? 'Win a robot vacuum' : 'Win the hero trophy'; }); mark();
  }
  function mark() { [...$('trail').children].forEach((b, i) => b.setAttribute('aria-pressed', i === mission)); const n = robots(); $('missionInfo').textContent = `Clean every mess, be quick, and shine ${MISSIONS[mission].shine}% of the floor for three stars. ` + (n ? `${BOTS.slice(0, n).map(b => b.name).join(' and ')} will help you.` : 'No robots yet.'); }
  $('missionBtn').onclick = () => play();

  // the short films after a mission
  let films = [], after = null; const stage = $('stage'), sc = stage.getContext('2d');
  function roll(list, done) { films = list; after = done; nextFilm(); }
  function nextFilm() { const f = films.shift(); if (!f) { const d = after; after = null; if (d) d(); return; } Scenes.start({ ...f, hero: pickd.hero }); $('sceneText').textContent = f.kind === 'mission' ? `Mission ${f.n + 1} complete!` : `You won a robot vacuum called ${BOTS[f.n].name}. It cleans the dirty floor for you.`; show('scene'); }
  let clicked = 0; $('sceneBtn').onclick = () => { const now = performance.now(); if (now - clicked < 500) return; clicked = now; nextFilm(); };

  // playing
  const cv = $('game'), ctx = cv.getContext('2d');
  function play() { Sound.init(); Sound.pause(false); clearKeys(); show('play'); fit(); const m = MISSIONS[mission]; Game.start(mode === 'mission' ? { ...pickd, room: m.room, diff: m.diff, mission: m, robots: robots() } : pickd); }
  function pause(v) { if (v && screen === 'play' && Game.G && !Game.G.told) { clearKeys(); Sound.pause(true); show('pause'); } else if (!v && screen === 'pause') { clearKeys(); Sound.pause(false); show('play'); } }
  $('startBtn').onclick = play; $('restart').onclick = play; $('again').onclick = () => { if (last && last.next) mission++; play(); }; $('resume').onclick = () => pause(false); $('pauseBtn').onclick = () => pause(true);
  const label = () => { $('musicBtn').textContent = `Music ${Sound.musicOn ? 'on' : 'off'}`; $('sfxBtn').textContent = `Sounds ${Sound.sfxOn ? 'on' : 'off'}`; }; label();
  $('musicBtn').onclick = e => { Sound.toggleMusic(); label(); e.currentTarget.blur(); }; $('sfxBtn').onclick = e => { Sound.toggleSfx(); label(); e.currentTarget.blur(); };
  let last = null;
  Game.onEnd = r => {
    last = r;
    if (!r.mission) { const newMoon = locked('moon'); if (r.stars > (best[r.room] || 0)) best[r.room] = r.stars; save();
      return results(r, r.win ? 'Room rescued!' : r.why === 'time' ? 'The guests are here!' : 'Time for a rest!', newMoon && !locked('moon') ? 'You unlocked the Moon base! Find it above the house.' : `${ROOMS[r.room].name} has never looked so good.`, 'Play again'); }
    const i = MISSIONS.indexOf(r.mission), m = r.mission, first = r.win && i === wins; if (r.stars > (mstars[i] || 0)) mstars[i] = r.stars; if (first) wins++; r.next = r.win && i + 1 < MISSIONS.length; save();
    const done = () => results(r, r.win ? `Mission ${i + 1} complete!` : r.why === 'time' ? m.late : 'Time for a rest!', m.won, r.next ? 'Next mission' : r.win ? 'Play again' : 'Try again');
    if (!r.win) return done(); Sound.music('menu'); roll([{ kind: 'mission', n: i, bots: r.robots }, ...(first && BOTS[i] ? [{ kind: 'robot', n: i, bots: r.robots }] : [])], done);
  };
  function results(r, title, won, again) {
    $('endTitle').textContent = title; $('again').textContent = again;
    $('endText').textContent = r.win ? won : r.why === 'time' ? `${r.left ? r.left + (r.left === 1 ? ' mess was' : ' messes were') + ' still' : 'The Dust Bunny King was still'} there. Clean messes close together to go faster.` : 'You ran out of hearts. Jump on toys and pets before they reach you.';
    $('stars').innerHTML = [['Clean room', r.win], ['Super fast', r.win && r.quick], ['Shiny floor', r.win && r.shiny]].map(([n, g], i) => `<div class="${g ? 'got' : ''}" style="animation-delay:${.25 + i * .35}s">${n}</div>`).join('');
    [r.win, r.win && r.quick, r.win && r.shiny].forEach((g, i) => g && setTimeout(() => Sound.fx('star', i), 350 + i * 350));
    $('stats').innerHTML = [['Score', r.score], ['Messes cleaned', r.cleaned], r.robots ? ['Robot scrubbing', r.botShine + '%'] : ['Best streak', r.best], ['Stomps', r.stomps], ['Floor shine', r.shine + '%']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); show('end'); if (r.win) setTimeout(() => screen === 'end' && Sound.music('menu'), 1700);
  }

  // keyboard
  const K = {}, clearKeys = () => { for (const k in K) K[k] = false; mouse = false; letGo(); }; let mouse = false; const fingers = new Map(), thumb = { x: 0, y: 0, vac: false };
  const MOVE = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' }, VAC = ['KeyF', 'KeyJ', 'KeyX', 'ShiftLeft', 'ShiftRight'];
  addEventListener('keydown', e => {
    if (e.code in MOVE) setTouch(false);
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (screen === 'play') { if (e.code === 'Escape' || e.code === 'KeyP') { pause(true); return; } if (e.code in MOVE || e.code === 'Space' || VAC.includes(e.code)) e.preventDefault(); if (e.code === 'Space' && !e.repeat) Game.input.jump = true; K[e.code] = true; return; }
    if ((screen === 'end' || screen === 'scene') && document.activeElement === document.body) { e.preventDefault(); return; }
    if (screen === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) { pause(false); return; }
    if (e.code === 'Escape') { const b = document.querySelector(`#${screen} nav [data-go]`); if (b) b.click(); return; }
    if (e.code in MOVE) { // arrows walk between buttons, whichever is nearest that way
      const bs = [...document.querySelectorAll(`#${screen} button`)].filter(b => b.offsetParent), cur = document.activeElement.getBoundingClientRect(), d = MOVE[e.code], cx = cur.x + cur.width / 2, cy = cur.y + cur.height / 2; let bb = null, bd = 1e9;
      for (const b of bs) { if (b === document.activeElement) continue; const r = b.getBoundingClientRect(), dx = r.x + r.width / 2 - cx, dy = r.y + r.height / 2 - cy, f = { l: -dx, r: dx, u: -dy, d: dy }[d], s = Math.abs(d === 'l' || d === 'r' ? dy : dx); if (f < 8) continue; const q = f + s * 2.2; if (q < bd) { bd = q; bb = b; } }
      if (bb) { bb.focus(); if (bb.dataset.id && bb.getAttribute('aria-disabled') !== 'true') bb.click(); } e.preventDefault(); }
    if (e.code === 'Enter' && document.activeElement.dataset && document.activeElement.dataset.id && !e.repeat) { e.preventDefault(); const n = { hero: () => show('vac'), vac: () => show('place'), missions: () => { if (document.activeElement.getAttribute('aria-disabled') !== 'true') play(); }, room: () => { if (!locked(pickd.room)) play(); } }[screen]; Sound.init(); Sound.fx('click'); if (n) n(); }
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
    else if (screen === 'scene') { const q = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (stage.width !== Math.round(w * q) || stage.height !== Math.round(h * q)) { stage.width = Math.round(w * q); stage.height = Math.round(h * q); } sc.setTransform(q, 0, 0, q, 0, 0); Scenes.draw(sc, w, h, dt); }
    else if (screen === 'end' && last) { const c = $('endHero').getContext('2d'); c.clearRect(0, 0, 360, 280); c.save(); c.translate(140, 226 - (last.win ? Math.abs(Math.sin(T * 6)) * 20 : 0)); c.scale(1.85, 1.85); Art.hero(c, pickd.hero, { a: .3, t: T, vac: pickd.vac, dizzy: !last.win, air: last.win }); c.restore(); }
    requestAnimationFrame(frame);
  }
  setTouch(matchMedia('(pointer: coarse)').matches); fit(); show('title'); requestAnimationFrame(frame);
})();
