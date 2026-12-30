'use strict';
// Wersja 1.1: arsenal, wybuchy, sklep z bronia, napady, strefy bandy, interesy, smiglowce, czolg i kody.

// ---------- bron ----------
const GUN = hex(0x2a2c2f), WOOD = hex(0x8a5a30), OLIVE = hex(0x59643a), STEEL = hex(0x8b9298);
const BRON = [ // m: pudelka modelu [x, y, z, szer, wys, dl, kolor], z rosnie w strone lufy
  { n: 'Pięści', d: 16, cd: .42, r: 2, i: '<path d="M16 6h12c5 0 7 3 7 7s-3 7-8 7H16c-3 0-4-3-4-7s1-7 4-7zM18 6v8M23 6v8M28 6v8"/>' },
  { n: 'Kij', d: 46, cd: .55, r: 2.6, cost: 40, m: [[0, 0, .1, .05, .05, .3, GUN], [0, 0, .55, .09, .09, .65, WOOD]], i: '<path d="M6 20l5-2L40 7c3-1 2-5-1-4L10 15z"/>' },
  { n: 'Pistolet', gun: 1, d: 34, cd: .28, r: 48, mag: 24, cost: 150, ac: 40, car: 1, m: [[0, .03, .1, .05, .08, .28, GUN], [0, -.06, 0, .05, .16, .08, GUN]], i: '<path d="M10 6h27v5H21l-3 9h-7l2-9h-3z"/>' },
  { n: 'Automat', gun: 1, d: 19, cd: .085, r: 42, mag: 60, cost: 900, ac: 90, car: 1, sp: .05, v: .7, m: [[0, .04, .12, .06, .11, .42, GUN], [0, -.12, .12, .05, .26, .07, GUN], [0, .03, .4, .03, .03, .16, STEEL]], i: '<path d="M8 5h26v3h6v3h-6l-1 2H24v8h-5v-8h-4l-2 6H8l2-8H8z"/>' },
  { n: 'Strzelba', gun: 1, long: 1, d: 88, cd: .82, r: 22, mag: 12, cost: 1200, ac: 80, cone: .2, m: [[0, 0, -.12, .06, .13, .34, WOOD], [0, .03, .38, .05, .06, .76, GUN], [0, -.02, .42, .07, .06, .26, WOOD]], i: '<path d="M3 9l11-3h30v4H26v3H15l-9 6H3z"/>' },
  { n: 'Karabin', gun: 1, long: 1, d: 31, cd: .115, r: 80, mag: 60, cost: 3000, ac: 160, sp: .02, v: .85, m: [[0, 0, -.16, .06, .12, .3, GUN], [0, .02, .2, .07, .12, .42, OLIVE], [0, .04, .62, .035, .04, .46, GUN], [0, -.13, .22, .05, .24, .09, GUN]], i: '<path d="M3 8h9l2-2h17v2h13v3H31v2h-5l1 7h-5l-2-7h-4l-2 5h-4l1-6H8l-3 5H3z"/>' },
  { n: 'Snajperka', gun: 1, long: 1, scope: 1, d: 190, cd: 1.25, r: 190, mag: 10, cost: 4500, ac: 200, m: [[0, -.01, -.16, .06, .13, .34, WOOD], [0, .03, .5, .04, .05, 1, GUN], [0, .11, .14, .06, .06, .3, GUN]], i: '<path d="M2 10h10l2-2h7V4h9v4h16v3H22v2h-7l-9 5H2zM17 6h3"/>' },
  { n: 'Granaty', thr: 'gran', cd: .9, mag: 5, cost: 400, ac: 400, m: [[0, 0, .06, .12, .15, .12, OLIVE], [0, .1, .06, .05, .06, .05, STEEL]], i: '<path d="M18 9c-5 2-6 12 5 12s10-10 5-12zM20 9V5h6v4M26 6l5 3"/>' },
  { n: 'Mołotow', thr: 'mol', cd: .9, mag: 5, cost: 250, ac: 250, m: [[0, 0, .06, .1, .2, .1, hex(0x3f7a4a)], [0, .15, .06, .04, .12, .04, hex(0xe8e0c8)]], i: '<path d="M20 11V6h6v5c4 2 4 10 0 10h-6c-4 0-4-8 0-10zM23 5c0-3 4-2 3-5"/>' },
  { n: 'Rakietnica', gun: 1, long: 1, thr: 'rak', cd: 1.5, mag: 3, cost: 9000, ac: 900, m: [[0, .1, .1, .14, .14, 1.2, OLIVE], [0, .1, .78, .2, .2, .18, GUN], [0, -.06, .12, .05, .18, .08, GUN]], i: '<path d="M3 8h30l3-3v13l-3-3H3zM14 15v6h4v-6M38 8l7 3.500-7 3.500"/>' },
];
G.inv = { 0: 1 }; G.armor = 0; G.biz = {}; G.turf = new Set(); G.scope = false;
const armed = () => !!BRON[G.weapon].gun, ammoOf = w => G.inv[w] || 0;
/** Daje bron (albo tylko amunicje, gdy juz ja mamy). */
function give(w, n = BRON[w].mag || 1, take) { const had = w in G.inv; if (BRON[w].mag) G.inv[w] = Math.min(999, ammoOf(w) + n); else G.inv[w] = 1; if (take || !had && !G.scope) G.weapon = w; UI.gain(had && BRON[w].mag ? `+${n} ${w > 6 ? 'szt.' : 'naboi'}` : BRON[w].n); UI.mode(); }
function setWeapon(w) { if (!(w in G.inv)) return; G.weapon = w; G.scope = false; pl.cd = Math.max(pl.cd, .2); SND.click(); UI.mode(); }
function cycle() { const k = Object.keys(G.inv).map(Number).filter(w => !BRON[w].mag || ammoOf(w) > 0).sort((a, b) => a - b); setWeapon(k[(k.indexOf(G.weapon) + 1) % k.length]); }

const _h = new Float32Array(16), _h2 = new Float32Array(16);
function drawGun(B, w, aim, swing) {
  const W = BRON[w]; if (!W.m) return; if (swing > 0) M4.trs(-.3, 1.35 - swing * .25, .5, swing * .9 - .4, -1.3 + swing * 1.7, 0, 1, 1, 1, _h); else if (aim) M4.trs(-.3, 1.44, .6, 0, 0, 0, 1, 1, 1, _h); else if (W.long) M4.trs(-.2, 1.08, .24, .75, .35, 0, 1, 1, 1, _h); else M4.trs(-.31, .84, .04, 0, w === 1 ? -.5 : 1.1, 0, 1, 1, 1, _h);
  M4.mul(B, _h, _h2); for (const q of W.m) { M4.trs(q[0], q[1], q[2], 0, 0, 0, q[3], q[4], q[5], _c); E3.put(MESH.box, M4.mul(_h2, _c, _m), q[6][0], q[6][1], q[6][2]); }
}

// ---------- celowanie i strzal ----------
function findTarget(W) {
  const P = pl.car || pl, [cx, cz] = fwd(cam.yaw), R = W.r || 60; let best = null, bs = 1e9;
  const test = (o, bias) => { const dx = o.x - P.x, dz = o.z - P.z, D = hyp(dx, dz); if (D > R || D < .5) return; const an = Math.acos(clamp((dx * cx + dz * cz) / D, -1, 1)); if (an > .42) return; const s = an * 38 + D * .45 + bias; if (s < bs && !blocked({ x: P.x, y: P.y, z: P.z }, o)) { bs = s; best = o; } };
  for (const p of peds) if (!p.dead) test(p, p.kind === 'cyw' ? 16 : 0); for (const c of cars) if (c !== pl.car && !c.wreck && (c.cop || c.rival || c.drv === 'ai')) test(c, c.cop || c.rival ? 7 : 18); if (G.chop && !G.chop.dead) test(G.chop, 4); return best;
}
const midY = o => o === G.chop ? o.y : o.s ? o.y + o.s.H * .55 : o.y + 1.15;
function hitOne(o, dmg, x, z) {
  if (o === G.chop) { o.hp -= dmg; sparks(o.x, o.y, o.z, 5); return; } if (o.s) { o.byPl = true; damage(o, dmg * .75); sparks(o.x, o.y + .8, o.z, 5); if (o.ai) o.ai.scare = 6; return; }
  o.hp -= dmg; o.calm = false; for (let i = 0; i < 3; i++) puff(o.x, o.y + 1.2, o.z, { v: 1.5, vy: 1, l: .35, s: .09, gr: 9, c: [.55, .08, .08] }); if (o.hp <= 0) killPed(o, x * 4, z * 4, true); else if (o.kind === 'cyw') { o.flee = 8; o.fx = pl.x; o.fz = pl.z; }
}
function muzzle(x, y, z, d) { puff(x + d[0] * .9, y, z + d[1] * .9, { l: .07, s: .32, c: [1, .85, .4], g: 1, v: .1, vy: 0 }); }
function tracer(a, b, n = 9) { const D = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = Math.min(n, Math.ceil(D / 4)); for (let i = 1; i < k; i++) { const t = i / k; puff(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), { l: .08, s: .05, c: [1, .9, .6], g: 1, v: 0, vy: 0 }); } }
function empty() { SND.click(); pl.cd = .4; UI.msg('Pusto. Dokup w sklepie MILITARIA', 1.6); G.scope = false; }
function useWeapon() {
  if (pl.cd > 0) return; const W = BRON[G.weapon], c = pl.car;
  if (c && c.type === 'czolg') { pl.cd = 1.3; const t = findTarget({ r: 95 }), T = c.tur ?? c.a, lock = t && Math.abs(angDiff(T, Math.atan2(t.x - c.x, t.z - c.z))) < .3, a = lock ? Math.atan2(t.x - c.x, t.z - c.z) : T, [x, z] = fwd(a), D = lock ? Math.max(6, dist(t, c)) : 70; throwShot('rak', c.x + x * 4.6, c.y + 2, c.z + z * 4.6, x * 62, ((lock ? midY(t) : c.y + 1.2) - c.y - 2) / D * 62, z * 62, true); SND.boom(.7); G.shake = .35; crime(.15); scare(c.x, c.z, 40); return; }
  if (c && c.s.fly) { if (!c.air) return; pl.cd = .09; pl.armed = G.t; SND.shot(.7); const t = findTarget({ r: 110 }), [x, z] = fwd(t ? Math.atan2(t.x - c.x, t.z - c.z) : c.a), D = t ? dist(t, c) : 60, y = t ? midY(t) : c.y - 14; muzzle(c.x + x * 2.4, c.y + .5, c.z + z * 2.4, [x, z]); tracer([c.x + x * 3, c.y + .5, c.z + z * 3], [c.x + x * D, y, c.z + z * D]); if (t) hitOne(t, 26, x, z); crime(.06); scare(c.x + x * D, c.z + z * D, 20); return; }
  if (c && !W.car) { const k = [3, 2].find(w => ammoOf(w) > 0); if (!k) { pl.cd = .5; UI.msg('Z auta strzelasz pistoletem albo automatem', 1.6); return; } setWeapon(k); return; }
  if (!W.gun && !W.thr) return melee(W); if (ammoOf(G.weapon) <= 0) return empty(); G.inv[G.weapon]--; pl.cd = W.cd; pl.armed = G.t; pl.aim = G.t + .7;
  const P = c || pl, y = P.y + 1.45, o = findTarget(W); let a = o ? Math.atan2(o.x - P.x, o.z - P.z) : cam.yaw; if (!c) pl.a = a;
  if (W.thr) {
    const [x, z] = fwd(a); if (W.thr === 'rak') { const D = o ? dist(o, P) : 60, vy = o ? (midY(o) - y) / D * 52 : -Math.sin(cam.pitch - .16) * 40; throwShot('rak', P.x + x, y + .1, P.z + z, x * 52, vy, z * 52, true); SND.burst(1200, .5, .5, .5, 'lowpass', 200); G.shake = .2; }
    else { const D = o ? clamp(dist(o, P), 4, 34) : clamp(17 - (cam.pitch - .2) * 22, 6, 32), T = clamp(D / 17, .45, 1.6); throwShot(W.thr, P.x + x * .6, y + .3, P.z + z * .6, x * D / T, 9.5 * T, z * D / T, true); pl.punch = .3; SND.burst(700, 1, .1, .2); } crime(.1); if (!ammoOf(G.weapon)) UI.mode(); return;
  }
  SND.shot(W.cone ? 1.3 : W.v || 1); if (W.cone) SND.burst(500, .5, .3, .5); G.shake = Math.max(G.shake, W.cone || W.scope ? .16 : .05); scare(P.x, P.z, W.scope ? 45 : 30); crime(W.sp ? .03 : .1);
  if (G.scope) { // przez lunete liczy sie tylko srodek celownika
    const cp = Math.cos(cam.pitch), dx = Math.sin(cam.yaw) * cp, dy = -Math.sin(cam.pitch), dz = Math.cos(cam.yaw) * cp, E = cam.eye, lim = rayWorld(E[0], E[1], E[2], dx, dy, dz, W.r); let b = null, m = lim; const t = (q, r, h) => { const f = (q.x - E[0]) * dx + (h - E[1]) * dy + (q.z - E[2]) * dz; if (f < 1 || f > m) return; if (hyp(q.x - E[0] - dx * f, q.z - E[2] - dz * f) < r && Math.abs(h - E[1] - dy * f) < r * 2 + .35) { m = f; b = q; } };
    for (const p of peds) if (!p.dead) t(p, .42, p.y + 1); for (const q of cars) if (!q.wreck) t(q, q.s.W * .75, q.y + q.s.H * .5); if (G.chop && !G.chop.dead) t(G.chop, 2.4, G.chop.y); cam.pitch -= .012; if (b) hitOne(b, W.d, dx, dz); sparks(E[0] + dx * m, E[1] + dy * m, E[2] + dz * m, 4); return;
  }
  const [x, z] = fwd(a); muzzle(P.x, y, P.z, [x, z]);
  if (W.cone) { const T = o ? Math.atan2(o.x - P.x, o.z - P.z) : a; for (const q of [...peds, ...cars, ...(G.chop && !G.chop.dead ? [G.chop] : [])]) { if (q.dead || q === c || q.wreck || q.park && !q.drv && q !== o) continue; const D = dist(q, P); if (D > W.r || D < .1 || Math.abs(angDiff(T, Math.atan2(q.x - P.x, q.z - P.z))) > W.cone + .5 / D || blocked(P, q)) continue; const [u, v] = [(q.x - P.x) / D, (q.z - P.z) / D]; hitOne(q, W.d * clamp(1.25 - D / W.r, .2, 1), u * 2, v * 2); } for (let k = 0; k < 6; k++) { const [u, v] = fwd(T + rnd(-W.cone, W.cone)), L = rnd(8, W.r); tracer([P.x + u, y, P.z + v], [P.x + u * L, y + rnd(-1, 1), P.z + v * L], 4); } return; }
  const D = o ? dist(o, P) : Math.min(W.r, rayWorld(P.x, y, P.z, x, 0, z, W.r)), miss = W.sp && Math.random() < D * W.sp * .16; tracer([P.x + x, y, P.z + z], [P.x + x * D + (miss ? rnd(-1, 1) : 0), o ? midY(o) : y, P.z + z * D + (miss ? rnd(-1, 1) : 0)]); if (o && !miss) hitOne(o, W.d, x, z); else if (!o) sparks(P.x + x * D, y, P.z + z * D, 2);
}
function melee(W) {
  if (pl.car) return; pl.cd = W.cd; pl.punch = .38; let b = null, m = W.r; for (const p of peds) { if (p.dead || Math.abs(p.y - pl.y) > 1.5) continue; const D = dist(p, pl), an = Math.abs(angDiff(pl.a, Math.atan2(p.x - pl.x, p.z - pl.z))); if (D < m && (an < 1.2 || D < .9)) { m = D; b = p; } }
  if (b) { pl.a = Math.atan2(b.x - pl.x, b.z - pl.z); SND.punch(); if (G.weapon) SND.burst(1400, 2, .08, .4, 'bandpass'); const [x, z] = fwd(pl.a); b.x += x * .5; b.z += z * .5; if (b.kind === 'cyw') crime(.3); else if (b.kind === 'cop') crime(.6); hitOne(b, W.d, x, z); return; }
  if (G.weapon) { const [x, z] = fwd(pl.a); for (const c of cars) if (hyp(c.x - pl.x - x * 1.6, c.z - pl.z - z * 1.6) < c.s.L * .55) { c.byPl = true; damage(c, 14); sparks(pl.x + x * 1.4, pl.y + 1, pl.z + z * 1.4, 5); SND.crash(7); if (c.ai) { c.ai.scare = 5; crime(.2); } return; } } SND.burst(900, 1, .07, .12);
}

// ---------- pociski i ogien ----------
const SHOTS = [], FIRES = [];
function throwShot(k, x, y, z, vx, vy, vz, mine) { SHOTS.push({ k, x, y, z, vx, vy, vz, t: 0, mine }); }
function blast(x, y, z, R, dmg, mine) {
  SND.boom(clamp(1.2 - hyp(x - pl.x, z - pl.z) / 100, .05, 1)); G.shake = Math.max(G.shake, clamp(1.2 - hyp(x - pl.x, z - pl.z) / 38, 0, 1)); for (let i = 0; i < 26; i++) puff(x + rnd(-1, 1), y + rnd(0, 1.2), z + rnd(-1, 1), { v: 7, vy: rnd(2, 9), l: rnd(.4, 1.3), s: rnd(.4, 1.2), c: i % 3 ? [1, .55, .15] : [.16, .15, .15], g: i % 3 ? 1 : 0, k: .8 });
  for (const c of cars) { const d = Math.max(0, dist(c, { x, z }) - c.s.W * .6); if (d < R && Math.abs(c.y - y) < R) { c.byPl = mine; damage(c, dmg * (1 - d / R * .7)); const D = hyp(c.x - x, c.z - z) || 1, k = 9 * (1 - d / R) / Math.max(1, c.s.m); c.vx += (c.x - x) / D * k; c.vz += (c.z - z) / D * k; c.vy = Math.max(c.vy, k * .7); if (c.ai) c.ai.knock = 2; } }
  for (const p of peds) if (!p.dead && hyp(p.x - x, p.z - z) < R * .85 && Math.abs(p.y - y) < R) killPed(p, (p.x - x) * 2.4, (p.z - z) * 2.4, mine); const D = hyp(pl.x - x, pl.z - z, pl.y - y); if (D < R) { if (pl.car) damage(pl.car, dmg * .5 * (1 - D / R)); else { hurt(95 * (1 - D / R), 'wybuch'); pl.vy = 5; } }
  if (G.chop && !G.chop.dead && hyp(G.chop.x - x, G.chop.y - y, G.chop.z - z) < R + 2) G.chop.hp -= dmg; scare(x, z, 45); if (mine) crime(.35);
}
function stepShots(dt) {
  for (let i = SHOTS.length - 1; i >= 0; i--) {
    const s = SHOTS[i]; s.t += dt; const v = hyp(s.vx, s.vy, s.vz), D = v * dt; let boom = false; if (s.k !== 'rak') s.vy -= 19 * dt; else if (Math.random() < .9) puff(s.x, s.y, s.z, { l: .5, s: .22, c: [.75, .75, .75], v: .3, vy: .2, k: 2 }); if (s.k === 'mol') puff(s.x, s.y, s.z, { l: .25, s: .16, c: [1, .6, .2], g: 1, v: .2, vy: .5 });
    if (v > .1 && rayWorld(s.x, s.y, s.z, s.vx / v, s.vy / v, s.vz / v, D + .7) < D) { if (s.k === 'gran') { if (s.y < floorY(s.x, s.z, s.y + .4) + .5 || s.vy < -3 && Math.abs(s.vy) > hyp(s.vx, s.vz)) { s.vy = Math.abs(s.vy) * .32; s.vx *= .55; s.vz *= .55; } else { s.vx *= -.35; s.vz *= -.35; } } else boom = true; }
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const g = floorY(s.x, s.z, s.y + .6) + .1; if (s.y < g) { s.y = g; if (s.k !== 'gran') boom = true; else { s.vy = Math.abs(s.vy) * .3; s.vx *= .6; s.vz *= .6; } }
    if (s.k !== 'gran' && s.t > .05) { for (const c of cars) if (!(s.mine && c === pl.car) && Math.abs(c.y + c.s.H / 2 - s.y) < c.s.H && dist(c, s) < c.s.W * .5 + .9) boom = true; for (const p of peds) if (!p.dead && dist(p, s) < .9 && Math.abs(p.y + 1 - s.y) < 1.3) boom = true; if (G.chop && !G.chop.dead && hyp(G.chop.x - s.x, G.chop.y - s.y, G.chop.z - s.z) < 3) boom = true; }
    if (s.k === 'gran' && s.t > 1.9 || s.t > 5) boom = true; if (!boom) continue; SHOTS.splice(i, 1); if (s.k === 'mol') { FIRES.push({ x: s.x, y: s.y, z: s.z, t: 0, mine: s.mine }); SND.burst(3000, .6, .3, .4, 'highpass'); SND.burst(500, .5, .8, .5); scare(s.x, s.z, 28); } else blast(s.x, s.y, s.z, s.k === 'rak' ? 7.5 : 7, s.k === 'rak' ? 330 : 240, s.mine);
  }
  for (let i = FIRES.length - 1; i >= 0; i--) { const f = FIRES[i]; f.t += dt; if (f.t > 7) { FIRES.splice(i, 1); continue; } const R = 3.4; for (let k = 0; k < 2; k++) puff(f.x + rnd(-R, R) * .7, f.y + .1, f.z + rnd(-R, R) * .7, { l: .55, s: .55, c: [1, rnd(.35, .7), .12], g: 1, vy: 3, k: -.7, v: .4 }); for (const p of peds) if (!p.dead && dist(p, f) < R) { p.hp -= 60 * dt; p.calm = false; if (p.hp <= 0) killPed(p, 0, 0, f.mine); } for (const c of cars) if (dist(c, f) < R + .6) { c.byPl = f.mine; damage(c, 70 * dt); } if (!pl.car && dist(pl, f) < R && pl.y < f.y + 2) hurt(18 * dt, 'ogień'); }
}
function drawShots() { for (const s of SHOTS) { const a = Math.atan2(s.vx, s.vz); if (s.k === 'rak') { E3.put(MESH.box, M4.trs(s.x, s.y, s.z, a, 0, 0, .16, .16, .8, _m), .35, .4, .25); const [x, z] = fwd(a); E3.put(MESH.glow, M4.trs(s.x - x * .5, s.y, s.z - z * .5, a, 0, 0, .26, .26, .4, _m), 1, .7, .2, .9); } else E3.put(MESH.box, M4.trs(s.x, s.y, s.z, s.t * 9, s.t * 12, 0, .16, .2, .16, _m), ...(s.k === 'mol' ? [.25, .5, .3] : [.35, .4, .22])); } }

// ---------- podloga z dachami ----------
function floorY(x, z, y) { let g = groundY(x, z); const a = SOL.map.get(Math.floor(x / SOL.cell) * 1000 + Math.floor(z / SOL.cell)); if (a) for (const s of a) if (s.h > g && s.h <= y + .4 && x > s.x0 - .25 && x < s.x1 + .25 && z > s.z0 - .25 && z < s.z1 + .25 && (s.x1 - s.x0) * (s.z1 - s.z0) > 3) g = s.h; return g; }

// ---------- smiglowiec ----------
function physHeli(c, dt) {
  const on = c.drv && !c.wreck && !c.burn; c.rot = clamp((c.rot || 0) + (on ? dt * .8 : -dt * .5), 0, 1); c.spin = (c.spin || 0) + c.rot * dt * 26; const [sx, sz] = fwd(c.a), fl = floorY(c.x, c.z, c.y), air = c.y > fl + .15, lift = on && c.rot > .75; c.air = air;
  if (lift) { c.vy = lerp(c.vy, ((c.thr || 0) - (c.brk || 0)) * 10.5, 1 - Math.exp(-2.6 * dt)); if (air || c.thr) { const f = (c.jy || 0) * 36; c.a -= (c.st || 0) * 1.7 * dt; const k = 1 - Math.exp(-1.25 * dt); c.vx = lerp(c.vx, sx * f, k); c.vz = lerp(c.vz, sz * f, k); } } else if (air) c.vy -= 13 * dt;
  c.x += c.vx * dt; c.z += c.vz * dt; c.y = Math.min(105, c.y + c.vy * dt); c.sp = c.vx * sx + c.vz * sz; const q = pushOut(c, 2.1, c.y + .25); if (q) { const v = -(c.vx * q.nx + c.vz * q.nz); if (v > 0) { c.vx += q.nx * v * 1.4; c.vz += q.nz * v * 1.4; if (v > 4) hitCar(c, v * 1.3, c.x - q.nx * 2, c.z - q.nz * 2); } }
  const g = floorY(c.x, c.z, c.y + .3); if (c.y <= g) { if (c.vy < -7) hitCar(c, -c.vy * 1.7, c.x, c.z); c.y = g; c.vy = Math.max(0, c.vy); const k = Math.exp(-5 * dt); c.vx *= k; c.vz *= k; if (g < -1.1 && !c.burn) damage(c, 9999); }
  c.pi = lerp(c.pi, air ? clamp(c.sp * .011, -.3, .38) : 0, 1 - Math.exp(-4 * dt)); c.ro = lerp(c.ro, air ? (c.st || 0) * .22 : 0, 1 - Math.exp(-4 * dt)); c.x = clamp(c.x, LIMIT.x0, LIMIT.x1); c.z = clamp(c.z, LIMIT.z0, LIMIT.z1);
}
function drawRotor(B, spin) { for (const k of [0, 1]) { M4.trs(0, 2.86, .5, spin + k * Math.PI / 2, 0, 0, .28, .05, 9, _c); E3.put(MESH.box, M4.mul(B, _c, _m), .12, .12, .13); } M4.trs(.24, 1.95, -5.1, 0, spin * 1.6, 0, .05, 1.7, .16, _c); E3.put(MESH.box, M4.mul(B, _c, _m), .12, .12, .13); }

/** Policyjny smiglowiec pojawia sie od czterech gwiazdek. */
let chopT = 0;
function stepChop(dt) {
  let h = G.chop; if (h && h.dead) { h.vy -= 12 * dt; h.y += h.vy * dt; h.x += h.vx * dt; h.z += h.vz * dt; h.a += 5 * dt; puff(h.x, h.y, h.z, { l: 1.2, s: .7, c: [.15, .15, .15], k: 2 }); if (h.y < floorY(h.x, h.z, h.y + 1) + .5) { blast(h.x, h.y, h.z, 9, 300, true); G.chop = null; chopT = 45; } return; }
  if (!h) { chopT -= dt; if (G.stars < 4 || chopT > 0 || G.mode !== 'play') return; const a = rnd(0, TAU); G.chop = { x: pl.x + Math.sin(a) * 150, z: pl.z + Math.cos(a) * 150, y: 55, a: 0, hp: 300, vx: 0, vz: 0, vy: 0, sp: 0, cd: 3, spin: 0 }; UI.msg('Śmigłowiec w powietrzu!', 2.2); return; }
  const go = G.stars < 4, o = G.t * .32, tx = go ? h.x + 80 : pl.x + Math.sin(o) * 21, tz = go ? h.z : pl.z + Math.cos(o) * 21, ty = go ? 90 : Math.max(26, floorY(h.x, h.z, 60) + 12, pl.y + (pl.y > 14 ? 4 : 18)), D = hyp(tx - h.x, tz - h.z) || 1, v = Math.min(34, D * .9), k = 1 - Math.exp(-1.6 * dt); h.vx = lerp(h.vx, (tx - h.x) / D * v, k); h.vz = lerp(h.vz, (tz - h.z) / D * v, k); h.x += h.vx * dt; h.z += h.vz * dt; h.y = lerp(h.y, ty, 1 - Math.exp(-.9 * dt)); h.a += angDiff(h.a, Math.atan2(pl.x - h.x, pl.z - h.z)) * k; h.spin += dt * 26; h.sp = hyp(h.vx, h.vz);
  if (go && dist(h, pl) > 170) { G.chop = null; chopT = 10; return; } if (h.hp <= 0) { h.dead = true; h.vy = 1; h.byPl = true; SND.boom(.8); crime(.8); G.money += 300; UI.gain('+300 zł'); return; }
  h.cd -= dt; if (!go && h.cd < 0 && dist(h, pl) < 55 && !blocked({ x: h.x, y: h.y - 1.4, z: h.z }, { x: pl.x, y: pl.y, z: pl.z })) { h.n = (h.n || 0) + 1; h.cd = h.n % 7 ? .13 : 2.4; const [x, z] = fwd(h.a); SND.shot(.5); tracer([h.x + x * 2, h.y, h.z + z * 2], [pl.x + rnd(-1, 1), pl.y + .5, pl.z + rnd(-1, 1)], 8); if (Math.random() < (pl.sp > 5 ? .22 : .42)) { if (pl.car) damage(pl.car, 7); else hurt(5, 'strzał'); } }
}
function drawChop() { const h = G.chop; if (!h) return; const B = M4.trs(h.x, h.y - 1.4, h.z, h.a, clamp(h.sp * .008, 0, .25), 0, 1, 1, 1, _b); E3.put(MESH.heli, B, .12, .2, .42); drawRotor(B, h.spin); const p = Math.floor(G.t * 6) % 2; M4.trs(0, .1, 1, 0, 0, 0, .5, .2, .3, _c); E3.put(MESH.glow, M4.mul(B, _c, _m), p ? .2 : 1, p ? .4 : .2, p ? 1 : .2, 1.4); if (!h.dead && G.stars > 3 && E3.env.night > .3) { const y = floorY(pl.x, pl.z, pl.y + .5); E3.put(MESH.ring, M4.trs(pl.x, y + .03, pl.z, 0, 0, 0, 4.5, .05, 4.5, _m), .9, .95, 1, .8); } }

// ---------- rzeczy do podniesienia ----------
const ZNAJDZKI = []; const SAFE = { x: 2 * PITCH + 9.5, z: 3 * PITCH + 58 };
function initSpots() {
  const P = PLACE, a = (w, p, x, z) => ZNAJDZKI.push({ w, x: p.x + x, z: p.z + z }); a(1, P.dworzec, -14, 8); a(2, P.dworzec, -4, 10); a('k', P.dworzec, 14, 10); a(3, P.patelnia, 12, -24); a(4, P.kopalnia, 14, 12); a(5, P.gorka, 8, 2); a(6, { x: -118, z: 440 }, 0, 0); a(7, P.zamek, 0, 2); a(8, P.stadion, 0, 28); a(9, P.kosciol, 2, -24); a('k', P.szpital, -27, 6); a(3, P.komisariat, 27, 4); a(4, P.egzotarium, -28, 20); a(5, P.galeria, 30, 22); a(7, P.warsztat, 0, 10); a(2, P.modrzejowska, 6, 3); a('k', P.kopalnia, -20, 8); a(8, P.lakiernia, 22, 2);
}
const BIZ = [
  { id: 'buda', n: 'Buda z zapiekankami', c: 800, r: 45, x: () => [PLACE.patelnia.x - 15, PLACE.patelnia.z + 33.5] }, { id: 'myjnia', n: 'Myjnia przy lakierni', c: 2000, r: 110, x: () => [PLACE.lakiernia.x + 22, PLACE.lakiernia.z + 9] }, { id: 'wyciag', n: 'Wyciąg na Górce', c: 4500, r: 240, x: () => [PLACE.gorka.x + 14, PLACE.gorka.z + 31] },
  { id: 'targ', n: 'Bazar na Modrzejowskiej', c: 7000, r: 380, x: () => [PLACE.modrzejowska.x - 31, PLACE.modrzejowska.z] }, { id: 'galeria', n: 'Galeria Zagłębie', c: 20000, r: 1100, x: () => [PLACE.galeria.x, PLACE.galeria.z + 5] },
].map(b => ({ ...b, till: 0, p: b.x() })).map(b => ({ ...b, x: b.p[0], z: b.p[1] }));
const GANGS = [{ n: 'Stawiki', x: 84, z: 512, k: 6, w: [2, 2, 3], pay: 600 }, { n: 'Kopalnia', x: PLACE.kopalnia.x + 14, z: PLACE.kopalnia.z + 2, k: 7, w: [2, 3, 4], pay: 900 }, { n: 'Górka', x: PLACE.gorka.x - 6, z: PLACE.gorka.z + 26, k: 6, w: [2, 4, 3], pay: 800 }, { n: 'Egzotarium', x: PLACE.egzotarium.x - 2, z: PLACE.egzotarium.z + 28, k: 6, w: [3, 3, 2], pay: 800 }, { n: 'Mysłowice', x: -118, z: 400, k: 9, w: [5, 4, 3], pay: 1600 }];
let gang = null;
function stepGangs() {
  if (gang) {
    gang.p = gang.p.filter(p => !p.dead && peds.includes(p)); const g = gang.g; if (gang.p.length && hyp(g.x - pl.x, g.z - pl.z) < 150 && !(G.mission && !G.mission.side)) { G.marks = gang.p; UI.goal(gang.p.some(p => !p.calm) ? `Strefa bandy: zostało ${gang.p.length}` : 'Strefa bandy: przepędź ich za nagrodę'); return; }
    if (!gang.p.length && G.mode === 'play') { G.turf.add(g.n); G.money += g.pay; UI.gain(`+${g.pay} zł`); UI.msg(`${g.n}: teren odbity (${G.turf.size}/${GANGS.length})`, 4); SND.win(); if (G.turf.size === GANGS.length) { give(9, 6); UI.msg('Całe Zagłębie wolne od bandy! Rakietnica w prezencie.', 6); } save(); } else for (const p of gang.p) { const i = peds.indexOf(p); if (i >= 0) peds.splice(i, 1); } gang = null; if (!G.mission) { G.marks = null; UI.goal(''); } return;
  }
  if (G.mission) return; for (const g of GANGS) if (!G.turf.has(g.n) && hyp(g.x - pl.x, g.z - pl.z) < 62) { gang = { g, p: [] }; for (let i = 0; i < g.k; i++) { let q; for (let t = 0; t < 12; t++) { q = { x: g.x + rnd(-13, 13), z: g.z + rnd(-13, 13) }; pushOut(q, .5, .2); if (!inPond(q.x, q.z)) break; } gang.p.push(addPed(q.x, q.z, 'zbir', { miss: true, calm: true, w: g.w[i % g.w.length] })); } return; }
}
function spots(dt) {
  const foot = !pl.car && pl.y < groundY(pl.x, pl.z) + 2; for (const z of ZNAJDZKI) { if (z.gone > G.t || Math.abs(z.x - pl.x) > 1.7 || Math.abs(z.z - pl.z) > 1.7 || !foot) continue; z.gone = G.t + 150; SND.tape(); if (z.w === 'k') { G.armor = 100; UI.gain('Kamizelka'); } else { give(z.w, Math.ceil((BRON[z.w].mag || 1) * .7)); UI.msg(BRON[z.w].n, 1.6); } }
  for (const b of BIZ) if (G.biz[b.id]) b.till = Math.min(b.r * 12, b.till + b.r * dt / 60); if (!foot || G.act) return;
  for (const b of BIZ) if (hyp(b.x - pl.x, b.z - pl.z) < 2.6) { if (!G.biz[b.id]) G.act = { t: `Kup: ${b.n} · ${b.c.toLocaleString('pl')} zł`, f() { if (G.money < b.c) return UI.msg(`Brakuje ${(b.c - G.money).toLocaleString('pl')} zł. Zarabia ${b.r} zł na godzinę.`, 3); G.money -= b.c; G.biz[b.id] = 1; SND.win(); UI.msg(`${b.n} jest Twoja. Wpadaj po utarg.`, 4); save(); } }; else if (b.till >= 1) G.act = { t: `Odbierz utarg · ${Math.floor(b.till)} zł`, f() { const n = Math.floor(b.till); b.till = 0; G.money += n; UI.gain(`+${n} zł`); SND.coin(); save(); } }; return; }
  if (hyp(SAFE.x - pl.x, SAFE.z - pl.z) < 2.4) G.act = { t: 'Prześpij się i zapisz', f() { if (G.stars) return UI.msg('Najpierw zgub policję', 1.8); if (G.mission) return UI.msg('Najpierw dokończ robotę', 1.8); G.clock = mod(G.clock + 7, 24); pl.hp = 100; for (const b of BIZ) if (G.biz[b.id]) b.till = Math.min(b.r * 12, b.till + b.r * 7); UI.big('Wyspany', 'Gra zapisana', '#fff'); G.bigT = G.t + 2; save(); } };
}
/** Co mozna zrobic przy okienku: zjesc, zrobic zakupy, przebrac sie albo zrobic napad. */
function kioskAct(k) {
  if (k.kind === 'bron') return { t: 'Sklep z bronią', f: () => UI.shop() };
  if (k.kind === 'ciuchy') return { t: 'Nowe ciuchy · 80 zł', f() { if (G.money < 80) return UI.msg('Za mało kasy', 1.5); G.money -= 80; pl.look.sh = pick(UBRANIA); pl.look.pa = pick(UBRANIA).map(v => v * .6); pl.look.cap = Math.random() < .5 ? pick(UBRANIA) : null; if (G.stars === 1) clearStars(); SND.coin(); UI.msg('Prosto z bazaru, metka gratis', 2); save(); } };
  if (armed()) return { t: 'Napad!', f() { if (k.rob > G.t) return UI.msg('Kasa jeszcze pusta', 1.6); k.rob = G.t + 240; const n = Math.round(rnd(90, 320)); G.money += n; UI.gain(`+${n} zł`); SND.coin(); UI.say(pick(['Bierz pan, tylko nie sos czosnkowy!', 'W kasie same drobne, przysięgam!', 'A paragon to pan chce?'])); setStars(Math.max(2, G.stars)); scare(k.x, k.z, 25); } };
  return { t: 'Zjedz · 15 zł', f() { if (G.money < 15) return UI.msg('Za mało kasy', 1.5); if (pl.hp >= 100) return UI.msg('Najedzony jesteś', 1.5); G.money -= 15; pl.hp = 100; SND.coin(); UI.gain('Zdrowie 100%'); } };
}
function drawSpots() {
  const near = o => Math.abs(o.x - pl.x) < 90 && Math.abs(o.z - pl.z) < 90, ring = (x, z, c, r = 1.3) => { const y = groundY(x, z) + .03; E3.put(MESH.ring, M4.trs(x, y, z, 0, 0, 0, r, .3, r, _m), ...c, .5); };
  for (const z of ZNAJDZKI) { if (z.gone > G.t || !near(z)) continue; const y = groundY(z.x, z.z), t = G.t * 1.8; ring(z.x, z.z, [.3, .85, 1], .9); const B = M4.trs(z.x, y + .95 + Math.sin(t) * .1, z.z, t, .2, 0, 1.7, 1.7, 1.7, _h2); if (z.w === 'k') { M4.trs(0, 0, 0, 0, 0, 0, .5, .55, .26, _c); E3.put(MESH.box, M4.mul(B, _c, _m), .16, .3, .5); } else for (const q of BRON[z.w].m) { M4.trs(q[0], q[1], q[2] - .2, 0, 0, 0, q[3], q[4], q[5], _c); E3.put(MESH.box, M4.mul(B, _c, _m), q[6][0] * 1.5, q[6][1] * 1.5, q[6][2] * 1.5); } }
  if (G.mission && !G.mission.side) return; for (const b of BIZ) if (near(b)) ring(b.x, b.z, G.biz[b.id] ? [.3, .9, .45] : [.9, .9, .9]); if (near(SAFE)) ring(SAFE.x, SAFE.z, [.75, .5, 1]);
}

// ---------- nowe modele ----------
function extraModels() {
  const P = W1, LA = MAT.LAKIER; let b = new Builder(); // motor
  b.box(0, .5, .12, .3, .34, .62, hex(0x3a3d42)); b.box(0, .78, .22, .34, .22, .56, P, LA); b.box(0, .78, -.42, .3, .12, .68, hex(0x1b1c1e)); b.box(0, .7, -.86, .24, .14, .3, P, LA); for (const s of [-1, 1]) { b.box(s * .1, .34, .72, .05, .72, .06, STEEL); b.box(s * .24, 1.05, .56, .26, .05, .05, hex(0x1b1c1e)); b.box(s * .19, .34, -.45, .08, .09, .85, STEEL); } b.box(0, .86, .74, .26, .24, .14, P, LA); b.box(0, .9, .82, .18, .16, .05, hex(0xf4f1e4), MAT.LAMPA); b.box(0, .74, -1.02, .16, .08, .04, hex(0x9e1d1d)); MESH.moto = E3.mesh(b, 40);
  b = new Builder(); // smiglowiec: plozy, kabina, belka ogonowa
  for (const s of [-1, 1]) { b.box(s * 1, 0, .2, .12, .1, 3.8, STEEL); for (const z of [-.7, 1.1]) b.box(s * .9, .08, z, .08, .6, .08, STEEL); } b.wedge(0, .55, 1.2, -1.5, 2.2, 1.7, -1.7, 2.7, 1.9, P, LA); b.wedge(0, 1.2, 2.3, -.2, 2.7, 1.88, 0, 1.7, 1.5, GL, MAT.SZKLO); b.wedge(0, 1.2, 2.35, -1.7, -.15, 1.9, -1.4, .05, 1.6, P, LA); b.wedge(0, 2.3, 2.6, -1.2, 1.2, 1.2, -.9, .9, .8, P, LA); b.box(0, 2.6, .5, .16, .26, .16, STEEL); b.wedge(0, 1.55, 2.05, -5.4, -1.4, .3, -5.4, -1.4, .55, P, LA); b.box(0, 1.6, -5.2, .12, 1.3, .7, P, LA); b.box(0, 1.85, -4.6, 1.7, .08, .5, P, LA); MESH.heli = E3.mesh(b, 8);
  b = new Builder(); // czolg
  const O = hex(0x5b653c), D = hex(0x23251f); for (const s of [-1, 1]) { b.wedge(s * 1.32, .05, .85, -2.7, 2.6, .62, -3.2, 3.2, .62, D, 0); b.box(s * 1.32, .85, 0, .72, .14, 6.3, O); for (let k = -3; k <= 3; k++) b.box(s * 1.66, .22, k * .82, .06, .5, .5, STEEL.map(v => v * .5)); } b.wedge(0, .45, 1.35, -2.9, 2.5, 2.1, -3, 3.1, 2.1, O, 0); b.wedge(0, 1.35, 1.5, -3, 3.1, 2.1, -2.7, 2.2, 2, O, 0); MESH.czolg = E3.mesh(b, 6);
  b = new Builder(); b.cyl(0, 1.5, 0, 1.15, .85, .75, 10, O); b.cyl(0, 2.25, -.2, .4, .4, .16, 8, D); b.box(0, 1.8, 2.6, .2, .2, 3.6, O); b.box(0, 1.76, 4.4, .3, .28, .4, D); MESH.wieza = E3.mesh(b, 6);
}
function drawRider(c, B) { const L = c === pl.car ? pl.look : c.look; if (!L) return; const R = M4.trs(0, -.06, -.34, 0, .16, 0, 1, 1, 1, _h); drawPed({ look: { ...L, cap: L.cap || hex(0xe8e4da) }, ph: 0, sp: 0 }, { mat: M4.mul(B, R, _h2), sit: 1 }); }

// ---------- kody ----------
const KODY = {
  HAJS() { G.money += 10000; return 'Dziesięć tysięcy. Nie pytaj skąd.'; }, MILITARIA() { for (let w = 1; w < BRON.length; w++) G.inv[w] = Math.max(ammoOf(w), (BRON[w].mag || 1) * 5); G.weapon = 5; UI.mode(); return 'Pełny arsenał'; }, PANCERZ() { G.armor = 100; pl.hp = 100; return 'Zdrowie i kamizelka na maksa'; }, SPOKOJ() { clearStars(); return 'Policja o Tobie zapomniała'; }, ZADYMA() { setStars(5); return 'Sam tego chciałeś'; },
  CZOLG: () => summon('czolg'), SMIGLO: () => summon('heli'), MOTOR: () => summon('moto'), BAWAR: () => summon('bawar'), NOC() { G.clock = 22; return 'Ciemno wszędzie'; }, DZIEN() { G.clock = 11; return 'Jasna sprawa'; },
};
function summon(t) { const s = CAR[t], [x, z] = fwd(cam.yaw); for (let d = 7; d < 30; d += 3) for (const k of [0, 6, -6]) { const q = { x: pl.x + x * d - z * k, z: pl.z + z * d + x * k }, o = { ...q }; pushOut(q, s.L / 2 + .3, .2); if (hyp(q.x - o.x, q.z - o.z) > .1 || inPond(q.x, q.z) || q.x < -10 || cars.some(c => dist(c, q) < s.L / 2 + 3)) continue; addCar(t, q.x, q.z, cam.yaw + Math.PI / 2, { keep: true, col: t === 'czolg' ? [1, 1, 1] : undefined }); return `${s.n} czeka obok`; } return 'Za ciasno, spróbuj na otwartym terenie'; }
function cheat(t) { const k = t.trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Ł/g, 'L').replace(/\s/g, ''); if (!KODY[k]) return false; const m = KODY[k](); SND.tape(); return m; }
