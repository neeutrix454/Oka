'use strict';
// Ekran: HUD, dotyk, klawiatura, pad, pauza i start gry.
const OPT = { snd: 1, sh: 1, cam: 1 };
const UI = {
  mT: 0, gT: 0, sT: 0, pT: 0, last: '',
  msg(t, s = 2) { $('msg').textContent = t; $('msg').style.opacity = 1; this.mT = s; }, tip(t) { this.msg(t, 5); }, gain(t) { $('gain').textContent = t; $('gain').style.opacity = 1; this.gT = 1.8; },
  say(t) { $('say').textContent = t; this.sT = 3.2; }, goal(t) { if ($('goal').textContent !== t) $('goal').textContent = t; },
  big(t, s, c) { const b = $('big'); b.querySelector('h2').textContent = t; b.querySelector('h2').style.color = c; b.querySelector('p').textContent = s; b.style.opacity = 1; }, hideBig() { $('big').style.opacity = 0; },
  dialog(w, t) { $('dlg').hidden = !w; if (w) { $('dlg').querySelector('b').textContent = w; $('dlg').querySelector('p').textContent = t; } },
  boss(n, c) { this.bc = n ? c : null; $('boss').hidden = !n; if (n) $('boss').querySelector('span').textContent = n; },
  stars() { $('stars').innerHTML = '<b>' + '★'.repeat(G.stars) + '</b>' + (G.stars ? '★'.repeat(5 - G.stars) : ''); }, flash(v) { $('red').style.opacity = v; this.fl = v; },
  vehicle(n) { this.where(this.last, n); }, where(d, v) { const p = $('place'); p.textContent = d; const s = document.createElement('small'); s.textContent = v || ''; p.append(s); p.style.opacity = 1; this.pT = 3.2; },
  mode() {
    const c = !!pl.car; for (const e of document.querySelectorAll('.car')) e.hidden = !c; for (const e of document.querySelectorAll('.foot')) e.hidden = c; const W = BRON[G.weapon], T = c && (pl.car.type === 'czolg' || pl.car.s.fly); document.querySelector('.shoot').hidden = !c || !(T || ammoOf(2) || ammoOf(3)); for (const k of ['hand', 'horn']) document.querySelector(`[data-k=${k}]`).hidden = !c || pl.car.s.fly; $('scp').hidden = c || !W.scope; $('lens').hidden = !G.scope; if (!W.scope || c) G.scope = false;
    $('fi').innerHTML = W.gun || W.thr ? '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>' : '<path d="M7 11V7.5a1.6 1.6 0 0 1 3.2 0V6.6a1.6 1.6 0 0 1 3.2 0v.9a1.6 1.6 0 0 1 3.2 0V13c0 4-2 6-5 6s-5.600-1.600-6.600-4.600c-.6-2 .9-3.400 2-3.400h4.600"/>'; $('wi').innerHTML = W.i; this.arm(false);
  },
  arm(on) {
    const A = $('arm'); if (on === undefined) on = A.hidden; A.hidden = !on; G.slow = on; if (!on) return; A.textContent = ''; BRON.forEach((W, w) => { const have = w in G.inv, t = document.createElement('button'); t.className = 'wt' + (w === G.weapon ? ' on' : '') + (have ? '' : ' no'); t.innerHTML = `<svg viewBox="0 0 48 24">${W.i}</svg><span>${W.n}</span>${W.mag && have ? `<b>${ammoOf(w)}</b>` : ''}`; t.addEventListener('pointerdown', e => { e.stopPropagation(); if (have) setWeapon(w); else UI.msg('Tej broni jeszcze nie masz', 1.4); }); A.append(t); });
  },
  shop() {
    G.paused = true; $('shop').hidden = false; for (const k of ['gas', 'brk', 'hand', 'fire', 'horn', 'jx', 'jy']) IN[k] = 0; const L = $('sl'), y = L.scrollTop; L.textContent = ''; $('sm').textContent = G.money.toLocaleString('pl') + ' zł';
    const card = (n, sub, icon, btns) => { const d = document.createElement('div'); d.className = 'wc'; d.innerHTML = `<p><span>${n}</span>${icon ? `<svg viewBox="0 0 48 24">${icon}</svg>` : ''}</p><p><small>${sub}</small></p>`; for (const [t, c, f, go] of btns) { const b = document.createElement('button'); b.textContent = `${t} · ${c.toLocaleString('pl')} zł`; b.className = (go ? 'go ' : '') + (G.money < c ? 'poor' : ''); b.onclick = () => { if (G.money < c) { SND.click(); b.textContent = `Brakuje ${(c - G.money).toLocaleString('pl')} zł`; return; } G.money -= c; f(); SND.coin(); save(); this.shop(); }; d.append(b); } L.append(d); };
    BRON.forEach((W, w) => { if (!w) return; const have = w in G.inv; card(W.n, have ? (W.mag ? `Masz ${ammoOf(w)} ${W.thr ? 'szt.' : 'naboi'}` : 'Już Twój') : W.mag ? `W zestawie ${W.mag} ${W.thr ? 'szt.' : 'naboi'}` : 'Klasyka osiedla', W.i, !have ? [['Kup', W.cost, () => give(w, W.mag, true), true]] : W.mag ? [[`+${W.mag} ${W.thr ? 'szt.' : 'naboi'}`, W.ac, () => give(w, W.mag)]] : []); });
    card('Kamizelka', `Pancerz ${Math.round(G.armor)}%`, '', G.armor < 100 ? [['Załóż', 250, () => { G.armor = 100; }, true]] : []); L.scrollTop = y;
  },
  aimAt() { // celownik na ekranie
    const W = BRON[G.weapon], c = pl.car, x = $('xh'), on = G.mode === 'play' && !G.scope && (c ? c.type === 'czolg' || c.s.fly || G.t - (pl.armed || -9) < 3 : W.gun || W.thr); x.toggleAttribute('hidden', !on); if (!on) return; if (this.n % 3 === 0) this.tg = findTarget(c && c.s.fly ? { r: 110 } : c && c.type === 'czolg' ? { r: 95 } : W); const t = this.tg, p = t && !t.dead ? E3.project(t.x, midY(t), t.z) : null; x.setAttribute('class', p ? 'hot' : ''); const [a, b] = p || [innerWidth / 2, innerHeight * .44]; x.style.transform = `translate(${a}px,${b}px)`;
  },
  tick(dt) {
    if (G.mode === 'title') return; const fade = (k, id) => { if (this[k] > 0 && (this[k] -= dt) <= 0) $(id).style.opacity = 0; }; fade('mT', 'msg'); fade('gT', 'gain'); fade('pT', 'place'); if (this.fl > 0) { this.fl = Math.max(0, this.fl - dt * .9); $('red').style.opacity = Math.max(this.fl, pl.hp < 25 ? .35 : 0); }
    this.n = (this.n | 0) + 1; this.aimAt(); if (this.n % 2) minimap(); if (this.sT > 0) { this.sT -= dt; const p = E3.project(pl.x, pl.y + (pl.car ? 2.6 : 2.3), pl.z); $('say').hidden = this.sT <= 0 || !p; if (p) { $('say').style.left = p[0] + 'px'; $('say').style.top = p[1] + 'px'; } }
    if (this.n % 6) return; const d = district(pl.x, pl.z); if (d !== this.last) { this.last = d; this.where(d); } const set = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
    set('money', G.money.toLocaleString('pl') + ' zł'); const h = Math.floor(G.clock), m = Math.floor(G.clock % 1 * 60); set('clock', `${h}:${String(m).padStart(2, '0')}`); set('ammo', BRON[G.weapon].mag ? `${BRON[G.weapon].n} ${ammoOf(G.weapon)}` : ''); $('hp').firstChild.style.width = pl.hp + '%'; $('arb').hidden = G.armor < 1; $('arb').firstChild.style.width = G.armor + '%'; $('hp').firstChild.style.background = pl.hp < 30 ? '#d8262c' : '#5bd08a'; $('stars').className = G.stars && !G.near ? 'hide' : '';
    $('timer').hidden = G.timer == null; if (G.timer != null) set('timer', `${Math.floor(G.timer / 60)}:${String(Math.floor(G.timer % 60)).padStart(2, '0')}`); if (this.bc) $('boss').querySelector('i').style.width = clamp(this.bc.hp / this.bc.s.hp, 0, 1) * 100 + '%'; const a = G.act; $('act').hidden = !a; if (a) set('act', a.t); $('carb').style.opacity = pl.car || nearestCar() ? 1 : .4;
  },
};

// ---------- dotyk ----------
let stickId = null, sx = 0, sy = 0, lookId = null, lx = 0, ly = 0;
function touch() {
  const S = $('stick'), Z = $('stickz'), L = $('lookz'), R = 52;
  Z.addEventListener('pointerdown', e => { if (stickId !== null) return; stickId = e.pointerId; Z.setPointerCapture(e.pointerId); sx = e.clientX; sy = e.clientY; S.hidden = false; S.style.left = sx + 'px'; S.style.top = sy + 'px'; S.firstElementChild.style.transform = ''; });
  Z.addEventListener('pointermove', e => { if (e.pointerId !== stickId) return; let dx = e.clientX - sx, dy = e.clientY - sy; const l = hyp(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } IN.jx = dx / R; IN.jy = -dy / R; S.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; });
  const up = e => { if (e.pointerId !== stickId) return; stickId = null; IN.jx = IN.jy = 0; S.hidden = true; }; Z.addEventListener('pointerup', up); Z.addEventListener('pointercancel', up);
  L.addEventListener('pointerdown', e => { if (lookId !== null) return; lookId = e.pointerId; L.setPointerCapture(e.pointerId); lx = e.clientX; ly = e.clientY; });
  L.addEventListener('pointermove', e => { if (e.pointerId !== lookId) return; turn((e.clientX - lx) * .0062, (e.clientY - ly) * .0045); lx = e.clientX; ly = e.clientY; }); const lu = e => { if (e.pointerId === lookId) lookId = null; }; L.addEventListener('pointerup', lu); L.addEventListener('pointercancel', lu);
  for (const b of document.querySelectorAll('.b')) {
    const k = b.dataset.k, o = b.dataset.o; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); b.classList.add('on'); if (k) IN[k] = 1; if (o) press(o); if (k === 'fire') { lookId = null; } }); if (k === 'fire') { let px, py; b.addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; }); b.addEventListener('pointermove', e => { if (px === undefined || !b.classList.contains('on')) return; turn((e.clientX - px) * .005, (e.clientY - py) * .004); px = e.clientX; py = e.clientY; }); }
    const u = () => { b.classList.remove('on'); if (k) IN[k] = 0; }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('lostpointercapture', u);
  }
  $('act').addEventListener('pointerdown', e => { e.stopPropagation(); press('act'); }); $('dlg').addEventListener('pointerdown', () => IN.next = true); $('mapbox').addEventListener('pointerdown', e => { e.stopPropagation(); pause(true); });
}
function turn(dx, dy) { const k = OPT.cam * (G.scope ? .22 : 1); cam.yaw -= dx * k; cam.pitch += dy * k; cam.man = 1.6; }
function press(o) { if (o === 'radio') { SND.station = (SND.station + 1) % 4; UI.msg(SND.stations[SND.station], 1.8); return; } if (o === 'arm') { UI.arm(); return; } IN.once[o] = 1; if (o === 'jump' || o === 'act') IN.next = true; }

// ---------- klawiatura i pad ----------
const KEYS = {}; function keys() {
  const once = { KeyE: 'car', KeyF: 'car', Space: 'jump', KeyR: 'radio', KeyQ: 'weapon', KeyC: 'scope', Tab: 'arm', Enter: 'act' };
  addEventListener('keydown', e => { if (e.repeat || e.target.tagName === 'INPUT') return; if (e.code === 'Tab') e.preventDefault(); KEYS[e.code] = 1; if (e.code === 'Escape' || e.code === 'KeyM') pause(!G.paused); if (once[e.code] && !(pl.car && e.code === 'Space')) press(once[e.code]); axis(); }); addEventListener('keyup', e => { KEYS[e.code] = 0; axis(); });
  const c = $('gl'); addEventListener('mousedown', e => { if (e.button === 2) { IN.fire = 1; } }); addEventListener('mouseup', e => { if (e.button === 2) IN.fire = 0; }); addEventListener('contextmenu', e => e.preventDefault());
}
function axis() { const k = KEYS, h = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), v = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); IN.jx = h; IN.jy = v; IN.gas = v > 0 ? 1 : 0; IN.brk = v < 0 ? 1 : 0; if (pl.car && pl.car.s.fly) { IN.gas = k.Space ? 1 : 0; IN.brk = k.ShiftLeft ? 1 : 0; } IN.hand = k.Space ? 1 : 0; IN.horn = k.KeyH ? 1 : 0; IN.fire = k.ControlLeft || k.KeyJ ? 1 : 0; }
const PAD = {
  was: [], used: false, poll() {
    const g = navigator.getGamepads ? [...navigator.getGamepads()].find(p => p && p.connected && p.mapping === 'standard') : null; if (!g) return; const b = i => g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .3), dz = v => Math.abs(v) < .18 ? 0 : v, any = g.buttons.some(q => q.pressed) || g.axes.some(a => Math.abs(a) > .3); if (any) this.used = true; if (!this.used) return;
    if (stickId === null) { IN.jx = dz(g.axes[0]); IN.jy = -dz(g.axes[1]); } const rx = dz(g.axes[2]), ry = dz(g.axes[3]); if (rx || ry) turn(rx * .045, ry * .03); const c = !!pl.car; IN.gas = g.buttons[7] ? g.buttons[7].value : 0; IN.brk = g.buttons[6] ? g.buttons[6].value : 0; IN.hand = c && b(0) ? 1 : 0; IN.fire = b(5) || !c && b(7) ? 1 : 0; IN.horn = c && b(10) ? 1 : 0;
    const map = { 3: 'car', 0: 'jump', 2: 'act', 15: 'radio', 4: 'weapon', 11: 'scope' }; for (const i in map) if (b(i) && !this.was[i] && !(c && i === '0')) press(map[i]); if (b(9) && !this.was[9]) pause(true); for (let i = 0; i < 16; i++) this.was[i] = b(i);
  },
};

// ---------- pauza i start ----------
function pause(on) {
  if (G.mode === 'title' || !$('shop').hidden) { $('shop').hidden = true; if (G.mode !== 'title') G.paused = false; return; } UI.arm(false); G.paused = on; $('pause').hidden = !on; for (const k of ['gas', 'brk', 'hand', 'fire', 'horn', 'jx', 'jy']) IN[k] = 0; if (SND.ctx) on ? SND.ctx.suspend() : SND.ctx.resume(); if (!on) return;
  const pct = Math.round((G.done / MISSIONS.length * .55 + G.tapes.size / KASETY.length * .15 + G.turf.size / GANGS.length * .15 + Object.keys(G.biz).length / BIZ.length * .15) * 100), S = [['Ukończono', pct + '%'], ['Misje', `${G.done}/${MISSIONS.length}`], ['Tereny bandy', `${G.turf.size}/${GANGS.length}`], ['Interesy', `${Object.keys(G.biz).length}/${BIZ.length}`], ['Kasety', `${G.tapes.size}/${KASETY.length}`], ['Pożyczone auta', G.stats.auta], ['Przejechane', G.stats.km.toFixed(1).replace('.', ',') + ' km']]; $('stat').innerHTML = S.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); $('oMis').hidden = !G.mission; opts(); bigMap(); save();
}
function opts() { $('oSnd').lastElementChild.textContent = ['wył.', 'normalnie', 'cicho'][OPT.snd]; $('oGfx').lastElementChild.textContent = OPT.sh ? 'wł.' : 'wył.'; $('oCam').lastElementChild.textContent = { .7: 'mała', 1: 'średnia', 1.5: 'duża' }[OPT.cam]; SND.setVol([0, 1, .4][OPT.snd]); E3.shadows = !!OPT.sh; try { localStorage.setItem(SAVE + '-opt', JSON.stringify(OPT)); } catch (e) { } }
function begin(fresh) {
  if (fresh) { try { localStorage.removeItem(SAVE); } catch (e) { } Object.assign(G, { done: 0, money: 40, inv: { 0: 1 }, armor: 0, biz: {}, turf: new Set(), weapon: 0, clock: 9.2, stats: { auta: 0, km: 0 } }); G.tapes.clear(); }
  SND.start(); SND.station = 1; G.mode = 'play'; cars.length = 0; for (const p of PARKING) { p.car = null; p.seen = false; } peds.length = 0; $('title').hidden = true; $('hud').hidden = $('ctl').hidden = false; cam.yaw = 0; cam.pitch = .2; pl.a = 0; UI.stars(); UI.mode(); G.cool = G.t + 1; console.log('GRA start'); setTimeout(() => console.log(`GRA klatki ${G.fps.toFixed(0)}/s, skala ${E3.scale.toFixed(2)}, cienie ${E3.shadows}`), 9000); if (!G.done) UI.tip('Lewy kciuk: chodzenie. Prawy: kamera. Kij i pistolet leżą tuż przed dworcem.');
}
window.goBack = () => { if (G.mode === 'title') return false; pause(!G.paused); return true; }; window.goSleep = () => { if (G.mode !== 'title' && !G.paused) pause(true); else if (SND.ctx) SND.ctx.suspend(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) window.goSleep(); });
function boot() {
  try { if (!E3.init($('gl'))) throw new Error('brak WebGL 2'); } catch (e) { $('load').querySelector('span').textContent = 'Ten telefon nie uruchomi grafiki 3D (' + e.message + ')'; return; }
  try { Object.assign(OPT, JSON.parse(localStorage.getItem(SAVE + '-opt')) || {}); } catch (e) { } buildModels0(); G.maxScale = Math.min(devicePixelRatio || 1, 1.75); E3.scale = Math.min(G.maxScale, 1.4); const has = load(); $('play').textContent = has && (G.done || G.tapes.size || G.money !== 40) ? 'Graj dalej' : 'Graj'; $('fresh').hidden = !has; touch(); keys(); opts();
  $('play').onclick = () => begin(false); let sure = 0; $('fresh').onclick = () => { if (sure++) begin(true); else $('fresh').textContent = 'Na pewno? Skasuje postęp'; }; $('sx').onclick = () => { $('shop').hidden = true; G.paused = false; }; $('code').onsubmit = e => { e.preventDefault(); const m = cheat($('ci').value); if (m) { $('ci').value = ''; $('ci').blur(); pause(false); UI.msg(m, 2.5); } else { $('ci').value = ''; $('ci').placeholder = 'Nie ma takiego kodu'; SND.click(); } }; $('resume').onclick = () => pause(false); $('oMis').onclick = () => { pause(false); failMission('Zrezygnowałeś'); }; $('oSnd').onclick = () => { OPT.snd = (OPT.snd + 1) % 3; opts(); }; $('oGfx').onclick = () => { OPT.sh = OPT.sh ? 0 : 1; opts(); }; $('oCam').onclick = () => { OPT.cam = { .7: 1, 1: 1.5, 1.5: .7 }[OPT.cam]; opts(); };
  addEventListener('resize', () => { if (G.paused) bigMap(); }); $('load').hidden = true; $('title').hidden = false; requestAnimationFrame(frame); console.log('GRA gotowa, elementy miasta: ' + E3.chunks.length);
}
/** Napisy na autach trafiaja do tego samego atlasu, wiec modele powstaja razem z miastem. */
function buildModels0() { const a = E3.atlas; let c; E3.atlas = x => { c = x; }; buildWorld(); initSpots(); buildModels(); E3.atlas = a; E3.atlas(c); mapImg = drawMap(); }
setTimeout(boot, 60);
