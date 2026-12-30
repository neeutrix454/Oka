'use strict';
// Rozgrywka: gracz, auta, ruch uliczny, piesi, policja, kamera, minimapa. Misje sa w missions.js.

const $ = id => document.getElementById(id);
const fwd = a => [Math.sin(a), Math.cos(a)], rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const dist = (a, b) => hyp(a.x - b.x, a.z - b.z);

const G = { mode: 'title', paused: false, t: 0, clock: 9.2, money: 40, heat: 0, stars: 0, hidden: 0, done: 0, tapes: new Set(), weapon: 0, shake: 0, fps: 60, stats: { auta: 0, km: 0 } };
const IN = { jx: 0, jy: 0, gas: 0, brk: 0, hand: 0, fire: 0, horn: 0, once: {} };
const cam = { yaw: Math.PI, pitch: .22, eye: [0, 5, 0], at: [0, 0, 0], man: 0, d: 5, fov: 1.05 };
const pl = { x: PLACE.dworzec.x - 14, y: .1, z: PLACE.dworzec.z + 1, a: Math.PI, vy: 0, hp: 100, car: null, ph: 0, sp: 0, air: false, cd: 0, punch: 0, look: { sh: [.75, .16, .16], pa: [.18, .22, .33], sk: [.86, .67, .53], ha: [.24, .16, .1] } };

// ---------- modele ----------
const MESH = {}, GL = hex(0x26323a), CH = hex(0x2a2c2f), W1 = [1, 1, 1];
const CAR = {
  maluch: { L: 3.1, W: 1.42, H: 1.34, hb: .82, cab: [-1.35, .72, -1.0, .28], max: 25, acc: 7.5, m: .6, hp: 119, n: 'Maluszek', wr: .27 },
  polon: { L: 4.3, W: 1.7, H: 1.42, hb: .84, cab: [-1.75, .95, -1.15, .3], max: 31, acc: 8.5, m: 1, hp: 170, n: 'Polon', wr: .31 },
  kanciak: { L: 4.2, W: 1.64, H: 1.42, hb: .88, cab: [-1.3, .85, -1.0, .42], max: 29, acc: 7.8, m: 1, hp: 162, n: 'Kanciak', wr: .31 },
  bawar: { L: 4.6, W: 1.82, H: 1.34, hb: .82, cab: [-1.6, .85, -1.0, .1], max: 43, acc: 13, m: 1.15, hp: 204, n: 'Bawar', wr: .34 },
  van: { L: 5.3, W: 1.95, H: 2.35, hb: 1.15, cab: [-2.55, 2.1, -2.5, 1.35], max: 27, acc: 7, m: 1.7, hp: 255, n: 'Dostawczak', wr: .35 },
  taxi: { L: 4.3, W: 1.7, H: 1.42, hb: .84, cab: [-1.75, .95, -1.15, .3], max: 33, acc: 9, m: 1, hp: 178, n: 'Taksówka', wr: .31 },
  policja: { L: 4.6, W: 1.8, H: 1.46, hb: .9, cab: [-1.95, .9, -1.65, .2], max: 38, acc: 11.5, m: 1.2, hp: 238, n: 'Radiowóz', wr: .33 },
  moto: { L: 2.2, W: .74, H: 1.2, hb: .92, cab: [0, 0, 0, 0], max: 46, acc: 15, m: .35, hp: 120, n: 'Motor', wr: .34 },
  heli: { L: 7, W: 2, H: 2.6, hb: 1.2, cab: [0, 0, 0, 0], max: 36, acc: 0, m: 2.5, hp: 420, n: 'Śmigłowiec', wr: .3, fly: true },
  czolg: { L: 6.6, W: 3.3, H: 2.4, hb: 1.3, cab: [0, 0, 0, 0], max: 14, acc: 6.5, m: 14, hp: 4200, n: 'Czołg', wr: .4 },
  bus: { L: 11, W: 2.5, H: 3, hb: 1.15, cab: [-5.4, 5.35, -5.4, 5.2], max: 21, acc: 4.6, m: 4, hp: 544, n: 'Autobus', wr: .48 },
};
const LAKIERY = [0xb3262c, 0xe8e4da, 0x24507a, 0x2f6b4a, 0xd9a02b, 0x33373c, 0x8fa3ad, 0x7a4a2c, 0xc9c2a4, 0x5b7fa6, 0x6f7a3a].map(hex);

function carMesh(k) {
  const c = CAR[k], b = new Builder(), h = c.L / 2, w = c.W, P = W1, LA = MAT.LAKIER, y0 = .27, [a0, a1, t0, t1] = c.cab, wh = hex(0xf4f1e4), red = hex(0x9e1d1d), bus = k === 'bus' || k === 'van';
  b.wedge(0, y0, y0 + .2, -h + .04, h - .04, w * .94, -h, h, w, CH, 0); b.wedge(0, y0 + .2, c.hb, -h, h, w, -h + .06, h - (bus ? .04 : .16), w * .95, P, LA);
  b.quad([-w * .46, y0, -h + .04], [w * .46, y0, -h + .04], [w * .46, y0, h - .04], [-w * .46, y0, h - .04], CH);
  b.wedge(0, c.hb - .01, c.H - .07, a0, a1, w * .92, t0, t1, w * (bus ? .9 : .76), GL, MAT.SZKLO); b.wedge(0, c.H - .08, c.H, t0 - .05, t1 + .06, w * (bus ? .92 : .79), t0 + .06, t1 - .05, w * (bus ? .88 : .7), P, LA);
  if (!bus) for (const s of [-1, 1]) { const m = (a0 + a1) / 2 - .1; b.quad([s * w * .465, c.hb, m - s * .05], [s * w * .465, c.hb, m + s * .05 * -1], [s * w * .39, c.H - .06, m - s * .05 * -1 * -1], [s * w * .39, c.H - .06, m - s * .05], P, LA); }
  if (k === 'van') { b.box(0, c.hb, -1.0, w * .955, c.H - c.hb, 3.1, P, LA); }
  if (k === 'bus') { b.box(0, c.hb, 0, w * .955, .5, 10.8, wh); b.box(0, c.H - .7, 0, w * .955, .66, 10.8, wh); for (let i = -4; i <= 4; i++) b.box(0, c.hb, i * 1.2, w * .96, 1.6, .12, wh); putSign(b, sign('35 ZAGÓRZE', '#14160f', '#ffb52e'), 0, c.H - .62, 5.46, 2.1, .5, 's'); }
  const ly = c.hb - .3, lx = w * .34; for (const s of [-1, 1]) {
    if (k === 'polon' || k === 'taxi' || k === 'bawar') { b.box(s * (lx + .1), ly, h - .02, .22, .17, .08, wh, MAT.LAMPA); b.box(s * (lx - .15), ly, h - .02, .22, .17, .08, wh, MAT.LAMPA); } else b.box(s * lx, ly, h - .02, .34, .2, .08, wh, MAT.LAMPA);
    b.box(s * lx, ly + .02, -h + .02, .36, .18, .06, red); b.box(s * (w / 2 + .06), c.hb + .02, a1 - .25, .14, .12, .18, P, LA);
  }
  b.box(0, ly - .02, h - .03, w * .36, .2, .06, CH); if (k === 'bawar') { for (const s of [-1, 1]) b.box(s * .13, ly - .04, h, .2, .24, .06, hex(0xb9bec4)); b.box(0, c.hb + .02, -h + .12, w * .8, .07, .24, P, LA); }
  for (const s of [-1, 1]) b.box(0, y0 + .07, s * (h + .01), w * .96, .15, .12, k === 'maluch' || k === 'kanciak' ? hex(0xb9bec4) : CH); b.box(0, y0 + .24, h + .06, .5, .11, .03, wh); b.box(0, y0 + .24, -h - .06, .5, .11, .03, wh);
  if (k === 'taxi') { b.box(0, c.H, -.4, .7, .2, .24, hex(0xffd23c), MAT.LAMPA); for (const s of [-1, 1]) b.box(s * w * .478, c.hb - .3, -.2, .03, .12, 2.4, hex(0x1a1a1a)); }
  if (k === 'policja') { const bl = hex(0x1b46b4); for (const s of [-1, 1]) { b.box(s * w * .486, c.hb - .34, 0, .04, .2, c.L * .92, bl); putSign(b, sign('POLICJA', '#1b46b4', '#fff'), s * (w * .486 + .035), c.hb - .33, -.1, 1.5, .19, s > 0 ? 'e' : 'w'); } b.box(0, c.H, -.6, 1.15, .08, .28, CH); }
  return b;
}
function buildModels() {
  const cube = (y, m) => { const b = new Builder(); b.box(0, y, 0, 1, 1, 1, W1, m, W1, m, true); return b; };
  MESH.box = E3.mesh(cube(-.5, MAT.LAKIER), 2200); MESH.hang = E3.mesh(cube(-1, MAT.LAKIER), 900); MESH.glow = E3.mesh(cube(-.5, MAT.SWIECI), 700);
  let b = new Builder(); b.cyl(0, -.5, 0, .42, .5, .3, 8, W1, MAT.LAKIER); b.cyl(0, -.2, 0, .5, .5, .4, 8, W1, MAT.LAKIER); b.cyl(0, .2, 0, .5, .36, .3, 8, W1, MAT.LAKIER); MESH.head = E3.mesh(b, 150);
  b = new Builder(); const n = 12; for (let i = 0; i < n; i++) { // kolo lezace wzdluz osi x
    const a = i / n * TAU, c = (i + 1) / n * TAU, p = (t, r, x) => [x, Math.cos(t) * r, Math.sin(t) * r], K = hex(0x1c1d1f), F = hex(0xa8adb2); b.quad(p(a, 1, -.5), p(c, 1, -.5), p(c, 1, .5), p(a, 1, .5), K);
    for (const s of [-.5, .5]) { const f = s > 0; b.quad(...(f ? [p(a, 1, s), p(c, 1, s), p(c, .62, s), p(a, .62, s)] : [p(c, 1, s), p(a, 1, s), p(a, .62, s), p(c, .62, s)]), K); b.tri(...(f ? [p(a, .62, s), p(c, .62, s), [s * .8, 0, 0]] : [p(c, .62, s), p(a, .62, s), [s * .8, 0, 0]]), i % 3 ? F : CH); }
  } MESH.wheel = E3.mesh(b, 320);
  for (const k in CAR) if (!'moto heli czolg'.includes(k)) MESH[k] = E3.mesh(carMesh(k), 48); extraModels();
  b = new Builder(); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, c = (i + 1) / 28 * TAU, p = (t, y) => [Math.sin(t), y, Math.cos(t)]; b.quad(p(a, 0), p(c, 0), p(c, 1), p(a, 1), W1, MAT.SWIECI); b.quad(p(c, 0), p(a, 0), p(a, 1), p(c, 1), W1, MAT.SWIECI); } MESH.ring = E3.mesh(b, 24); MESH.ring.noShadow = true;
  b = new Builder(); b.cyl(0, 1.2, 0, 0, .7, .01, 4, W1, MAT.SWIECI); b.cyl(0, 0, 0, .01, .7, 1.2, 4, W1, MAT.SWIECI); MESH.arrow = E3.mesh(b, 12); MESH.arrow.noShadow = true;
  // tramwaj
  b = new Builder(); const R = hex(0xc4242b), Y = hex(0xf0e3b8); b.wedge(0, .35, 1.45, -6.6, 6.6, 2.3, -6.7, 6.7, 2.4, R, 0); b.wedge(0, 1.45, 2.75, -6.7, 6.7, 2.4, -6.3, 6.3, 2.25, GL, MAT.SZKLO); b.wedge(0, 2.75, 3.15, -6.4, 6.4, 2.35, -6.0, 6.0, 1.9, Y, 0);
  for (let i = -5; i <= 5; i++) b.box(0, 1.45, i * 1.2, 2.42, 1.32, .14, Y); b.box(0, .15, -4, 1.9, .4, 2.4, CH); b.box(0, .15, 4, 1.9, .4, 2.4, CH); b.box(0, 3.15, 0, .1, 1.3, 1.6, CH); b.box(0, 4.4, 0, 1.6, .06, .2, CH); for (const s of [-1, 1]) { b.box(s * .8, .8, 6.68, .3, .24, .06, W1, MAT.LAMPA); b.box(s * .8, .8, -6.68, .3, .2, .06, hex(0x9e1d1d)); } putSign(b, sign('21 MILOWICE', '#14160f', '#ffb52e'), 0, 2.4, 6.62, 1.5, .34, 's'); MESH.tram = E3.mesh(b, 6);
}

// ---------- rysowanie postaci ----------
const _b = new Float32Array(16), _c = new Float32Array(16), _m = new Float32Array(16);
function part(mesh, B, x, y, z, rx, sx, sy, sz, c, rz = 0) { M4.trs(x, y, z, 0, rx, rz, sx, sy, sz, _c); E3.put(mesh, M4.mul(B, _c, _m), c[0], c[1], c[2]); }
function drawPed(p, o) {
  const L = p.look, B = _b, w = Math.min(1, (p.sp || 0) / 2.2), s = Math.sin(p.ph) * (.25 + .5 * w) * w, H = MESH.hang, X = MESH.box, sit = o && o.sit; const big = L.big || 1;
  if (o && o.mat) B.set(o.mat); else if (p.dead) M4.trs(p.x, p.y + .16, p.z, p.a, -Math.PI / 2 * Math.min(1, (p.lie || 0) * 4), 0, big, big, big, B); else M4.trs(p.x, p.y + Math.abs(Math.cos(p.ph)) * .05 * w, p.z, p.a, p.air ? .1 : w * .06, 0, big, big, big, B);
  part(H, B, -.12, .86, 0, sit ? -1.05 : p.air ? -.6 : s, .19, .86, .22, L.pa); part(H, B, .12, .86, 0, sit ? -1.05 : p.air ? .4 : -s, .19, .86, .22, L.pa); part(X, B, 0, 1.13, 0, 0, .46, .62, .27, L.sh); if (L.skirt) part(X, B, 0, .74, 0, 0, .5, .36, .36, L.pa);
  const wq = o && o.w || 0, WP = BRON[wq], aim = o && o.aim, pu = o && o.punch > 0 ? -1.5 * Math.sin(Math.min(1, o.punch * 5) * Math.PI) : 0; part(H, B, .3, 1.4, 0, sit ? -1.15 : aim && WP.long ? -1.35 : L.phone ? -2.1 : s * .9, .13, .58, .15, L.sh); part(H, B, -.3, 1.4, 0, sit ? -1.15 : aim ? -1.5 : pu || (WP.long ? -.5 : -s * .9), .13, .58, .15, L.sh);
  part(MESH.head, B, 0, 1.6, .01, 0, .27, .3, .28, L.sk); part(X, B, 0, 1.73, -.03, 0, .29, .12, .3, L.ha); if (L.long) part(X, B, 0, 1.58, -.13, 0, .28, .34, .08, L.ha); if (L.cap) { part(X, B, 0, 1.76, .02, 0, .3, .1, .32, L.cap); part(X, B, 0, 1.73, .2, 0, .24, .03, .16, L.cap); }
  if (L.vest) part(X, B, 0, 1.16, 0, 0, .49, .3, .3, L.vest); if (wq && !p.dead) drawGun(B, wq, aim, wq === 1 && o.punch > 0 ? Math.sin(Math.min(1, o.punch * 3) * Math.PI) : 0); if (L.bag) part(X, B, .4, .78, 0, 0, .1, .3, .26, L.bag);
}
const SKORA = [[.9, .72, .58], [.84, .64, .5], [.93, .77, .64], [.72, .52, .4]], WLOSY = [[.22, .15, .1], [.42, .28, .16], [.75, .62, .4], [.55, .54, .53], [.12, .1, .1], [.5, .2, .12]];
const UBRANIA = [0x3d6b8f, 0xb24a3a, 0x5f7f52, 0xd9b45a, 0x6e5a86, 0xe6e1d6, 0x2f3b4d, 0x9a6b4a, 0xc7798c, 0x4a4f55].map(hex);
function randomLook() { const l = { sh: pick(UBRANIA), pa: pick(UBRANIA).map(v => v * .6), sk: pick(SKORA), ha: pick(WLOSY) }; if (Math.random() < .5) l.long = 1; if (Math.random() < .22) l.skirt = 1; if (Math.random() < .15) l.cap = pick(UBRANIA); if (Math.random() < .3) l.bag = pick(UBRANIA); if (Math.random() < .12) l.phone = 1; l.big = rnd(.93, 1.06); return l; }
const COPL = { sh: hex(0x1d2c4a), pa: hex(0x18233c), sk: [.88, .7, .56], ha: [.2, .15, .1], cap: hex(0x1a2744), vest: hex(0xd7e34a) }, ATL = { sh: hex(0x1b1d20), pa: hex(0x1b1d20), sk: [.2, .2, .22], ha: [.1, .1, .1], cap: hex(0x141517), vest: hex(0x33383d), big: 1.05 }, ZBIR = { sh: hex(0x2a2a2e), pa: hex(0x3a3f4a), sk: [.86, .66, .52], ha: [.1, .08, .08], cap: hex(0x7a1f24), big: 1.08 };

// ---------- czastki ----------
const FX = [];
function puff(x, y, z, o = {}) { if (FX.length > 260) FX.shift(); FX.push({ x, y, z, vx: rnd(-1, 1) * (o.v || 1), vy: o.vy ?? rnd(.8, 2), vz: rnd(-1, 1) * (o.v || 1), t: 0, l: o.l || .8, s: o.s || .3, gr: o.gr || 0, c: o.c || [.5, .5, .5], g: o.g || 0, k: o.k ?? 1.4 }); }
function sparks(x, y, z, n = 6) { for (let i = 0; i < n; i++) puff(x, y, z, { v: 4, vy: rnd(1, 5), l: .4, s: .07, gr: 12, c: [1, .75, .3], g: 1, k: -.8 }); }
function stepFx(dt) {
  for (let i = FX.length - 1; i >= 0; i--) { const p = FX[i]; p.t += dt; if (p.t > p.l) { FX.splice(i, 1); continue; } p.vy -= p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.gr && p.y < .1) { p.y = .1; p.vy *= -.3; p.vx *= .6; p.vz *= .6; } }
}

// ---------- auta ----------
const cars = [], peds = [];
function addCar(type, x, z, a, o = {}) {
  const c = { type, s: CAR[type], x, z, y: groundY(x, z), a, vx: 0, vz: 0, vy: 0, st: 0, pi: 0, ro: 0, hp: CAR[type].hp, col: o.col || (type === 'taxi' ? hex(0xf0c22e) : type === 'policja' ? hex(0xc9ced4) : type === 'bus' ? hex(0xc4242b) : pick(LAKIERY)), drv: o.drv || null, sp: 0, wh: 0, burn: 0, thr: 0, brk: 0, hand: 0, age: 0, ...o };
  cars.push(c); return c;
}
function dropCar(c) { const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); if (c.park) c.park.car = null; }
function physCar(c, dt) {
  const s = c.s, dead = c.wreck, thr = dead ? 0 : c.thr, brk = c.brk, hurt = c.hp < s.hp * .3 ? .7 : 1; let [sx, sz] = fwd(c.a), f = c.vx * sx + c.vz * sz;
  const pond = c.y < -.35 && !inRiver(c.x, c.z), air = c.y > groundY(c.x, c.z) + .25;
  if (!air) {
    const w = clamp(Math.abs(f) / 7, 0, 1) * (2.35 - 1.35 * Math.min(1, Math.abs(f) / 34)) * (c.hand ? 1.35 : 1) * (c.type === 'bus' ? .62 : 1) * Math.sign(f || 1); c.a -= c.st * w * dt; [sx, sz] = fwd(c.a);
    f = c.vx * sx + c.vz * sz; let l = c.vx * -sz + c.vz * sx; const mx = s.max * hurt;
    if (thr > 0) f += s.acc * thr * Math.max(0, 1 - f / mx) * dt * (f < 0 ? 2 : 1); if (brk > 0) f = f > .5 ? Math.max(0, f - 21 * brk * dt) : Math.max(-9, f - s.acc * .7 * brk * dt); if (!thr && !brk) f -= f * .45 * dt + Math.sign(f) * Math.min(Math.abs(f), .9 * dt); if (c.hand) f -= Math.sign(f) * Math.min(Math.abs(f), 7 * dt); if (!isRoad(c.x, c.z)) f -= f * .22 * dt; if (pond) f -= f * 2.6 * dt; if (dead) f -= f * 1.5 * dt;
    c.slip = Math.abs(l); l *= Math.exp(-(c.hand ? 1.3 : 6.5) * dt); c.vx = sx * f - sz * l; c.vz = sz * f + sx * l; c.sp = f;
  }
  const g0 = groundY(c.x, c.z); c.x += c.vx * dt; c.z += c.vz * dt;
  // zderzenia z budynkami: trzy kola wzdluz auta
  const r = s.W / 2 + .05, k = s.L / 2 - r; for (const o of [k, 0, -k]) {
    const q = { x: c.x + sx * o, z: c.z + sz * o }, ox = q.x, oz = q.z, h = pushOut(q, r, c.y); if (!h) continue; c.x += q.x - ox; c.z += q.z - oz; const vn = c.vx * h.nx + c.vz * h.nz;
    if (vn < 0) { c.vx -= h.nx * vn * 1.25; c.vz -= h.nz * vn * 1.25; const cr = sx * h.nz - sz * h.nx; c.a += clamp(cr * Math.sign(o || 1) * -vn * .012, -.09, .09) * -1; if (vn < -3) hitCar(c, -vn, q.x - h.nx * r, q.z - h.nz * r); }
  }
  const g = groundY(c.x, c.z); c.vy -= 22 * dt; c.y += c.vy * dt; if (c.y <= g) { if (c.vy < -9) { hitCar(c, -c.vy * .8, c.x, c.z); if (c === pl.car) G.shake = .4; } c.y = g; c.vy = clamp((g - g0) / dt, -3, 11); if (g <= g0) c.vy = Math.min(c.vy, 0); }
  let tr2 = 0; const gf = groundY(c.x + sx * 1.6, c.z + sz * 1.6), gb = groundY(c.x - sx * 1.6, c.z - sz * 1.6), gr = groundY(c.x - sz, c.z + sx), gl = groundY(c.x + sz, c.z - sx); const tp = air ? clamp(-c.vy * .03, -.3, .3) : -Math.atan2(gf - gb, 3.2) - clamp(thr * .03 - brk * .04, -.04, .03) * (Math.abs(f) > 1 ? 1 : 0), tr = air ? 0 : Math.atan2(gl - gr, 2) * -1 + clamp(c.st * f * .0022, -.07, .07);
  if (c.type === 'moto' && !air) tr2 = clamp(-c.st * f * .035, -.62, .62);
  c.pi = lerp(c.pi, tp, 1 - Math.exp(-9 * dt)); c.ro = lerp(c.ro, c.type === 'moto' ? tr2 : tr, 1 - Math.exp(-8 * dt)); c.wh += c.sp * dt / s.wr;
  c.x = clamp(c.x, LIMIT.x0, LIMIT.x1); c.z = clamp(c.z, LIMIT.z0, LIMIT.z1);
}
function hitCar(c, v, x, z) {
  const near = dist(c, pl); if (near < 60) { SND.crash(v * (1 - near / 70)); sparks(x, c.y + .5, z, Math.min(9, v | 0)); } if (c === pl.car) { G.shake = Math.max(G.shake, Math.min(.7, v * .022)); if (navigator.vibrate) try { navigator.vibrate(Math.min(90, v * 4)); } catch (e) { } if (v > 13 && c.type !== 'czolg') hurt(v * .45, 'wypadek'); if (c.type === 'moto' && v > 11) { const [x, z] = fwd(c.a); leaveCar(true); pl.vy = 6; pl.air = true; UI.say('Kask by się przydał...'); } }
  damage(c, v * v * .055 + v * .5);
}
function damage(c, d) { if (c.wreck) return; c.hp -= d; if (c.hp <= 0 && !c.burn) { c.burn = .01; if (c === pl.car) UI.msg('Auto płonie! Wysiadaj!', 3); } }
function explode(c) {
  c.wreck = true; c.burn = 0; c.vy = 7; c.vx *= .3; c.vz *= .3; c.hp = 0; c.drv = c === pl.car ? c.drv : null; SND.boom(clamp(1.2 - dist(c, pl) / 90, .05, 1)); G.shake = Math.max(G.shake, clamp(1.3 - dist(c, pl) / 40, 0, 1));
  for (let i = 0; i < 34; i++) puff(c.x + rnd(-1, 1), c.y + rnd(.3, 1.6), c.z + rnd(-1, 1), { v: 6, vy: rnd(2, 9), l: rnd(.5, 1.5), s: rnd(.5, 1.3), c: i % 3 ? [1, .55, .15] : [.15, .14, .14], g: i % 3 ? 1 : 0, k: .8 });
  for (const o of cars) if (o !== c && dist(o, c) < 7) damage(o, 90 * (1 - dist(o, c) / 9)); for (const p of peds) if (!p.dead && dist(p, c) < 6.5) killPed(p, (p.x - c.x) * 2, (p.z - c.z) * 2, c.byPl); if (pl.car === c) { hurt(200, 'wybuch'); } else if (dist(pl, c) < 7) hurt(75 * (1 - dist(pl, c) / 9), 'wybuch'); if (c.byPl) crime(.8);
}
function carsCollide() {
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j], R = (a.s.L + b.s.L) / 2; if (Math.abs(a.x - b.x) > R || Math.abs(a.z - b.z) > R || Math.abs(a.y - b.y) > (a.s.fly || b.s.fly ? 2.4 : 1.6)) continue;
    const [ax, az] = fwd(a.a), [bx, bz] = fwd(b.a), ra = a.s.W / 2, rb = b.s.W / 2, na = a.type === 'bus' ? 5 : 3, nb = b.type === 'bus' ? 5 : 3; let best = 0, nx, nz, px, pz;
    for (let p = 0; p < na; p++) for (let q = 0; q < nb; q++) { const oa = lerp(ra - a.s.L / 2, a.s.L / 2 - ra, p / (na - 1)), ob = lerp(rb - b.s.L / 2, b.s.L / 2 - rb, q / (nb - 1)), dx = b.x + bx * ob - a.x - ax * oa, dz = b.z + bz * ob - a.z - az * oa, d = hyp(dx, dz), o = ra + rb - d; if (o > best) { best = o; nx = dx / (d || 1); nz = dz / (d || 1); px = a.x + ax * oa + nx * ra; pz = a.z + az * oa + nz * ra; } }
    if (!best) continue; const ma = a.s.m, mb = b.s.m, t = ma + mb; a.x -= nx * best * mb / t; a.z -= nz * best * mb / t; b.x += nx * best * ma / t; b.z += nz * best * ma / t;
    if (a.ai) aiVel(a); if (b.ai) aiVel(b); const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v <= 0) continue; const J = 1.35 * v / (1 / ma + 1 / mb); a.vx -= nx * J / ma; a.vz -= nz * J / ma; b.vx += nx * J / mb; b.vz += nz * J / mb;
    for (const [c, s, X, Z] of [[a, -1, ax, az], [b, 1, bx, bz]]) { const cr = (px - c.x) * nz - (pz - c.z) * nx; c.a -= clamp(cr * s * J / c.s.m * .02, -.12, .12); if (c.ai && v > 1.5) c.ai.knock = 1.6; const T = c === a ? b : a; if (T.type === 'czolg' && Math.abs(T.sp) > 1) { c.byPl = T === pl.car; damage(c, 95); } if (v > 3) damage(c, v * v * .03 / c.s.m + v * .3); if (c.park) c.park.moved = true; }
    if (v > 2.5) { const n = Math.min(dist(a, pl), dist(b, pl)); if (n < 60) { SND.crash(v * (1 - n / 70)); sparks(px, a.y + .55, pz, Math.min(8, v | 0)); } const me = a === pl.car ? b : b === pl.car ? a : null; if (me) { G.shake = Math.max(G.shake, Math.min(.6, v * .02)); me.byPl = true; if (me.type === 'policja' && me.cop) crime(v > 9 ? .3 : .06); else if (me.drv === 'ai' && v > 8) crime(.18); if (v > 15 && pl.car && pl.car.type !== 'czolg') hurt(v * .3, 'wypadek'); } }
  }
}
function aiVel(c) { if (c.ai.knock > 0) return; const [x, z] = fwd(c.a); c.vx = x * c.ai.v; c.vz = z * c.ai.v; }

// ---------- ruch uliczny ----------
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const green = (i, j, dx) => { const t = mod(G.t + i * 3 + j * 5, 15); return dx ? t > 7.5 && t < 13.5 : t < 6; }, inGrid = (i, j) => i >= 0 && j >= 0 && i <= NB && j <= NB;
function aiPlan(q) {
  const n = [q.i + q.d[0], q.j + q.d[1]], P = 3.3, r = [-q.d[1], q.d[0]]; q.n = n; q.A = [n[0] * PITCH - q.d[0] * 13.5 + r[0] * P, n[1] * PITCH - q.d[1] * 13.5 + r[1] * P];
  let o = DIR.filter(d => !(d[0] === -q.d[0] && d[1] === -q.d[1]) && inGrid(n[0] + d[0], n[1] + d[1])); if (o.includes(q.d) && Math.random() < .5) o = [q.d]; const d = pick(o), r2 = [-d[1], d[0]]; q.nd = d; q.B = [n[0] * PITCH + d[0] * 9 + r2[0] * P, n[1] * PITCH + d[1] * 9 + r2[1] * P];
  const left = d[0] * r[0] + d[1] * r[1] < 0; q.M = d === q.d ? null : left ? [n[0] * PITCH + r[0] * 2 - q.d[0] * -1.5, n[1] * PITCH + r[1] * 2 - q.d[1] * -1.5] : null; q.ph = 0;
}
function spawnTraffic() {
  const i = clamp(Math.round(pl.x / PITCH) + Math.floor(rnd(-2, 3)), 0, NB), j = clamp(Math.round(pl.z / PITCH) + Math.floor(rnd(-2, 3)), 0, NB), o = DIR.filter(d => inGrid(i + d[0], j + d[1])), d = pick(o), t = rnd(14, 66), x = i * PITCH + d[0] * t - d[1] * 3.3, z = j * PITCH + d[1] * t + d[0] * 3.3, D = hyp(x - pl.x, z - pl.z); if (D < 55 || D > 175) return;
  const [cx, cz] = fwd(cam.yaw); if (D < 110 && ((x - pl.x) * cx + (z - pl.z) * cz) / D > .5) return; for (const c of cars) if (hyp(c.x - x, c.z - z) < 13) return;
  const c = addCar(pick(['maluch', 'polon', 'polon', 'kanciak', 'kanciak', 'van', 'taxi', 'bawar', 'bus', 'maluch', 'polon', 'kanciak', 'moto', 'moto']), x, z, Math.atan2(d[0], d[1]), { drv: 'ai', look: randomLook() }); c.ai = { i, j, d, v: 8, want: c.type === 'bus' ? 8 : rnd(9, 13), knock: 0, stuck: 0 }; aiPlan(c.ai);
}
function aiCar(c, dt) {
  const q = c.ai; c.thr = c.brk = 0; if (q.knock > 0) { q.knock -= dt; c.hand = 0; c.st = 0; physCar(c, dt); q.v = Math.max(0, c.sp); return; }
  const tgt = q.ph === 0 ? q.A : q.ph === 1 && q.M ? q.M : q.B, dx = tgt[0] - c.x, dz = tgt[1] - c.z, D = hyp(dx, dz), da = angDiff(c.a, Math.atan2(dx, dz)); let want = q.want * (q.ph && q.nd !== q.d ? .55 : 1);
  if (q.scare > 0) { q.scare -= dt; want = q.want * 1.9; } else if (q.ph === 0 && !green(q.n[0], q.n[1], q.d[0]) && D < 20) want = Math.min(want, Math.max(0, (D - 1.6) * .8));
  const [sx, sz] = fwd(c.a), look = 5 + c.s.L / 2 + q.v * .75; let blk = null;
  const see = (o, r) => { const ex = o.x - c.x, ez = o.z - c.z, f = ex * sx + ez * sz; if (f < 0 || f > look + r) return; const l = Math.abs(-ex * sz + ez * sx); if (l < c.s.W / 2 + Math.min(r, 1.1)) { const w = Math.max(0, (f - c.s.L / 2 - r - 1.6) * .9); if (w < want) { want = w; blk = o; } } };
  for (const o of cars) if (o !== c && Math.abs(o.x - c.x) < 26 && Math.abs(o.z - c.z) < 26) see(o, o.s.L / 2); if (!pl.car) see(pl, .5); if (!(q.scare > 0)) for (const p of peds) if (!p.dead && Math.abs(p.x - c.x) < 14 && Math.abs(p.z - c.z) < 14 && isRoad(p.x, p.z)) see(p, .5); for (const t of trams) see(t, 7);
  c.brk = q.v > want + .6 ? 1 : 0; q.v += clamp(want - q.v, -14 * dt, 5 * dt); c.a += clamp(da, -1, 1) * Math.min(1, q.v / 3) * 3.4 * dt; c.st = clamp(-da * 1.4, -1, 1); if (blk && (blk === pl || blk === pl.car) && q.v < .4) { q.wait = (q.wait || 0) + dt; if (q.wait > 2.2) { q.wait = 0; SND.beep(rnd(300, 420), .35, clamp(.2 - dist(c, pl) / 300, 0, .16), 'sawtooth'); } }
  q.stuck = q.v < .3 ? q.stuck + dt : 0; const X = fwd(c.a); c.x += X[0] * q.v * dt; c.z += X[1] * q.v * dt; c.y = lerp(c.y, groundY(c.x, c.z), .3); c.vx = X[0] * q.v; c.vz = X[1] * q.v; c.sp = q.v; c.wh += q.v * dt / c.s.wr; c.pi = lerp(c.pi, 0, .1); c.ro = lerp(c.ro, 0, .1); const h = pushOut(c, c.s.W / 2, c.y); if (h) q.stuck += dt * 2;
  if (D < (q.ph === 0 ? 2.2 : 2.6) || q.ph === 0 && dx * q.d[0] + dz * q.d[1] < 0) { q.ph++; if (q.ph === 1 && !q.M) q.ph = 2; if (q.ph > 2) { [q.i, q.j] = q.n; q.d = q.nd; aiPlan(q); } }
}
/** Jazda do punktu z prawdziwa fizyka: policja i uciekinierzy. */
function driveTo(c, x, z, dt, max = 99) {
  const D = hyp(x - c.x, z - c.z), da = angDiff(c.a, Math.atan2(x - c.x, z - c.z)), A = Math.abs(da), v = c.sp; c.hand = 0;
  if (c.rev > 0) { c.rev -= dt; c.thr = 0; c.brk = 1; c.st = clamp(da * 2, -1, 1); } else {
    c.st = clamp(-da * 2.4, -1, 1); const lim = Math.min(max, A > .7 ? 8 : A > .3 ? 15 : 60, D < 26 ? 10 + D * .6 : 99); c.thr = v < lim ? 1 : 0; c.brk = v > lim + 4 ? .8 : 0; if (A > 1.9 && v < 6 && D < 14) { c.rev = .8; }
    c.stk = Math.abs(v) < 1.2 && c.thr ? (c.stk || 0) + dt : 0; if (c.stk > .9) { c.rev = 1.1; c.stk = 0; }
  } physCar(c, dt);
}
function follow(c, t, dt, max) { // objazd ulicami, a z bliska na wprost
  c.rt = (c.rt || 0) - dt; if (c.rt <= 0) { c.rt = 1.3; c.path = route(c.x, c.z, t.x, t.z); } if (dist(c, t) < 38 && !blocked(c, { x: t.x, y: c.y, z: t.z })) return driveTo(c, t.x, t.z, dt, max); const p = c.path; while (p.length > 1 && hyp(p[0][0] - c.x, p[0][1] - c.z) < 13) p.shift();
  if (p.length > 1) { const u = p[0], w = p[1], ex = w[0] - u[0], ez = w[1] - u[1], L = ex * ex + ez * ez; if (L > 1 && ((c.x - u[0]) * ex + (c.z - u[1]) * ez) / L > .06 && Math.abs((c.x - u[0]) * ez - (c.z - u[1]) * ex) / Math.sqrt(L) < 14) p.shift(); } driveTo(c, p[0][0], p[0][1], dt, max);
}

// ---------- tramwaje ----------
const trams = [{ s: 0, x: 0, z: 0, a: 0 }, { s: 670, x: 0, z: 0, a: 0 }];
function stepTrams(dt) {
  for (const t of trams) {
    const L = TRAM.b - TRAM.a, q = mod(t.s, L), stop = mod(t.s, L / 2); let v = q < 9 || q > L - 9 ? 4 : 10; if (stop > L / 4 && stop < L / 4 + 1.2) v = .35; t.v = lerp(t.v || 0, v, dt * 1.2); t.s += t.v * dt; const f = tramAt(t.s + 5), b = tramAt(t.s - 5); t.x = (f[0] + b[0]) / 2; t.z = (f[1] + b[1]) / 2; t.a = Math.atan2(f[0] - b[0], f[1] - b[1]); const [sx, sz] = fwd(t.a);
    const bump = (o, r) => { for (let k = -5; k <= 5; k += 2.5) { const dx = o.x - t.x - sx * k, dz = o.z - t.z - sz * k, d = hyp(dx, dz), R = 1.3 + r; if (d < R && d > .01) { o.x += dx / d * (R - d); o.z += dz / d * (R - d); return true; } } };
    for (const c of cars) if (Math.abs(c.x - t.x) < 11 && Math.abs(c.z - t.z) < 11 && bump(c, c.s.W / 2 + .1)) { if (c.ai) c.ai.knock = .8; const rel = Math.abs((c.vx - sx * t.v) * sx + (c.vz - sz * t.v) * sz); if (rel > 5 && !(c.tc > G.t)) { c.tc = G.t + .6; hitCar(c, rel, c.x, c.z); c.vx *= .4; c.vz *= .4; } }
    if (!pl.car && Math.abs(pl.x - t.x) < 9 && Math.abs(pl.z - t.z) < 9 && bump(pl, .35) && t.v > 3 && !(pl.tc > G.t)) { pl.tc = G.t + 1; hurt(28, 'tramwaj'); UI.msg('Uważaj na „21”, nie zatrzyma się!', 2.5); }
  }
}

// ---------- piesi ----------
const corner = (i, j, k) => [i * PITCH + (k === 1 || k === 2 ? 75 : 9), j * PITCH + (k > 1 ? 75 : 9)];
function addPed(x, z, kind = 'cyw', o = {}) { const p = { x, z, y: groundY(x, z), a: rnd(0, TAU), kind, hp: kind === 'cyw' ? 35 : 70, look: kind === 'cop' ? COPL : kind === 'zbir' ? ZBIR : randomLook(), ph: rnd(0, 6), sp: 0, vx: 0, vz: 0, vy: 0, cd: rnd(0, 1), ...o }; peds.push(p); return p; }
function spawnPed() {
  const i = clamp(Math.floor(pl.x / PITCH + rnd(-1.6, 1.6)), 0, NB - 1), j = clamp(Math.floor(pl.z / PITCH + rnd(-1.6, 1.6)), 0, NB - 1), k = Math.floor(rnd(0, 4)), a = corner(i, j, k), b = corner(i, j, (k + 1) % 4), t = Math.random(), x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), D = hyp(x - pl.x, z - pl.z); if (D < 30 || D > 105) return;
  const [cx, cz] = fwd(cam.yaw); if (D < 70 && ((x - pl.x) * cx + (z - pl.z) * cz) / D > .55) return; const p = addPed(x, z); Object.assign(p, { i, j, k: (k + 1) % 4, dir: 1, v: rnd(1.1, 1.8), o: rnd(-1.2, 1.2) }); if (Math.random() < .5) { p.k = k; p.dir = 3; }
}
function killPed(p, vx, vz, mine) { if (p.dead) return; p.dead = true; p.lie = 0; p.hp = 0; p.vx = clamp(vx, -14, 14); p.vz = clamp(vz, -14, 14); p.vy = Math.min(6, 2 + hyp(vx, vz) * .25); p.t = 0; if (p.kind === 'cyw') { p.cash = Math.floor(rnd(5, 45)); if (mine) crime(p.scared ? .7 : .9); } else { p.cash = Math.floor(rnd(30, 90)); p.drop = true; p.cash += p.kind === 'zbir' ? 25 : 0; if (mine && p.kind === 'cop') crime(1.3); } scare(p.x, p.z, 26); }
function scare(x, z, r) { for (const p of peds) if (p.kind === 'cyw' && !p.dead && hyp(p.x - x, p.z - z) < r) { p.flee = rnd(4, 8); p.fx = x; p.fz = z; p.scared = 1; } for (const c of cars) if (c.ai && hyp(c.x - x, c.z - z) < r) c.ai.scare = 4; }
function walkTo(p, x, z, v, dt) { const dx = x - p.x, dz = z - p.z, D = hyp(dx, dz); if (D > .05) { p.a += clamp(angDiff(p.a, Math.atan2(dx, dz)), -7 * dt, 7 * dt); const m = Math.min(v, D / dt); p.x += dx / D * m * dt; p.z += dz / D * m * dt; } p.sp = v; return D; }
function stepPed(p, dt) {
  if (p.dead) { p.lie += dt; p.t += dt; p.vy -= 20 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.z += p.vz * dt; const g = groundY(p.x, p.z); if (p.y < g) { p.y = g; p.vy *= -.25; p.vx *= .7; p.vz *= .7; } pushOut(p, .3, p.y); if (p.cash && dist(p, pl) < 1.6 && !pl.car && p.t > .5) { G.money += p.cash; UI.gain('+' + p.cash + ' zł'); SND.coin(); p.cash = 0; if (p.drop) { const w = p.w || 2; give(w, Math.ceil(BRON[w].mag * .4)); } } return; }
  p.sp = 0; p.cd -= dt; const D = dist(p, pl), tx = pl.car || pl;
  if (p.kind === 'cyw') {
    if (p.flee > 0) { p.flee -= dt; const dx = p.x - p.fx, dz = p.z - p.fz, L = hyp(dx, dz) || 1; walkTo(p, p.x + dx / L * 5, p.z + dz / L * 5, 4.6, dt); }
    else if (p.i !== undefined) { const c = corner(p.i, p.j, p.k); if (walkTo(p, c[0] + p.o * (p.k === 1 || p.k === 2 ? 1 : -1) * .6, c[1] + p.o * (p.k > 1 ? 1 : -1) * .6, p.v, dt) < .5) { const u = Math.random(), ho = p.k === 0 || p.k === 3 ? -1 : 1, vo = p.k > 1 ? 1 : -1; if (u < .25 && typeAt(p.i + ho, p.j)) { p.i += ho; p.k = [1, 0, 3, 2][p.k]; } else if (u < .5 && typeAt(p.i, p.j + vo)) { p.j += vo; p.k = [3, 2, 1, 0][p.k]; } else p.k = (p.k + p.dir) % 4; } }
  } else if (p.kind === 'cop') {
    if (!G.stars) { p.idle = (p.idle || 0) + dt; p.sp = 0; return; } p.idle = 0; const at = G.stars >= 4, up = Math.abs(pl.y - p.y) > 3; if (at && p.w !== 5) { p.w = 5; p.look = ATL; p.hp = 130; } p.w = p.w || 2; const shoot = G.stars >= 3 || pl.armed > G.t - 6; p.aim = false;
    if (shoot && D < 26 && D > 5 && !blocked(p, tx)) { p.aim = true; p.a = Math.atan2(pl.x - p.x, pl.z - p.z); fireAt(p, at ? 7 : 6, at ? .42 : .9); } else if (D > 1.1) walkTo(p, pl.x, pl.z, D < 40 ? 5.6 : 6.4, dt);
    if ((!shoot || D < 5) && !up) { if (D < (pl.car ? 3 : 1.5) && Math.abs(pl.car ? pl.car.sp : 0) < 2.2) { G.bust = (G.bust || 0) + dt * 2; if (G.bust > 1.5) busted(); } }
  } else { p.aim = false; if (p.calm && D > 22) return; p.calm = false; if (D < 24 && D > 7 && !blocked(p, tx)) { p.aim = true; p.a = Math.atan2(pl.x - p.x, pl.z - p.z); p.w = p.w || 2; fireAt(p, p.w === 4 ? 13 : 5, p.w === 4 ? 1.7 : p.w === 2 ? 1.2 : .5); } else if (D > 1.4) walkTo(p, pl.x, pl.z, 4.4, dt); else if (p.cd <= 0) { p.cd = 1; hurt(9, 'bójka'); SND.punch(); } }
  if (p.sp) p.ph += p.sp * dt * 2.6; pushOut(p, .32, p.y); p.y = lerp(p.y, groundY(p.x, p.z), .4); if (inRiver(p.x, p.z)) killPed(p, 0, 0, false);
}
const blocked = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, D = hyp(dx, dz); return rayWorld(a.x, a.y + 1.4, a.z, dx / D, (b.y - a.y) / D, dz / D, D) < D - .8; };
function fireAt(p, dmg, cd) { if (p.cd > 0) return; p.cd = cd * rnd(.8, 1.4); SND.shot(clamp(1 - dist(p, pl) / 60, .1, .7)); const [x, z] = fwd(p.a); puff(p.x + x * .8, p.y + 1.45, p.z + z * .8, { l: .08, s: .28, c: [1, .85, .4], g: 1, v: .1, vy: 0 }); const D = dist(p, pl); if (Math.random() < clamp(.75 - D / 45, .15, .7) * (pl.sp > 5 ? .6 : 1)) { if (pl.car) { damage(pl.car, dmg * 1.6); sparks(pl.x, pl.y + 1, pl.z, 3); if (Math.random() < .35) hurt(dmg * .5, 'strzał'); } else hurt(dmg, 'strzał'); } else { const [u, v] = fwd(p.a); tracer([p.x + u, p.y + 1.45, p.z + v], [pl.x + rnd(-1, 1), pl.y + 1.3, pl.z + rnd(-1, 1)], 5); } }

// ---------- gracz ----------
function hurt(d, why) { if (G.mode !== 'play') return; if (G.armor > 0 && why !== 'upadek' && why !== 'rzeka') { const k = Math.min(G.armor, d * .75); G.armor -= k; d -= k; } pl.hp -= d; pl.hurtT = G.t; UI.flash(Math.min(.6, d / 40)); if (pl.hp <= 0) { pl.hp = 0; die(why); } }
function crime(h) { G.heat = Math.min(5.4, Math.max(G.heat, G.heat < 1 ? .6 : 0) + h); G.hidden = 0; const s = Math.min(5, Math.floor(G.heat)); if (s > G.stars) { G.stars = s; UI.stars(); if (s === 1) UI.msg('Policja ma Cię na oku', 2.5); } }
function setStars(n) { G.heat = n + .2; G.stars = n; G.hidden = 0; UI.stars(); }
function clearStars() { G.heat = 0; G.stars = 0; UI.stars(); }
function nearestCar(r = 4.8) { let b = null, m = r; for (const c of cars) { if (c.wreck || c.burn) continue; const [x, z] = fwd(c.a), t = clamp((pl.x - c.x) * x + (pl.z - c.z) * z, -c.s.L / 2, c.s.L / 2), d = hyp(pl.x - c.x - x * t, pl.z - c.z - z * t) - c.s.W / 2 - (G.target && G.target.car === c ? 2.5 : 0); if (d < m - 1.2) { m = d + 1.2; b = c; } } return b; }
function enterCar(c) {
  if (c.drv === 'ai' || c.cop) { const [x, z] = fwd(c.a), p = addPed(c.x + z * (c.s.W / 2 + .7), c.z - x * (c.s.W / 2 + .7), c.cop ? 'cop' : 'cyw', c.look && !c.cop ? { look: c.look } : {}); if (!c.cop) { p.flee = 8; p.fx = c.x; p.fz = c.z; p.i = clamp(Math.floor(p.x / PITCH), 0, NB - 1); p.j = clamp(Math.floor(p.z / PITCH), 0, NB - 1); p.k = 0; p.dir = 1; p.v = 1.4; p.o = 0; UI.say(pick(['Ej! Dopiero co rata spłacona!', 'Złodziej! Dzwonię na policję!', 'Oddawaj, tam mam zakupy!', 'Panie, to nie moje, to szwagra!'])); if (Math.random() < .55 || peds.some(q => q.kind === 'cop' && dist(q, pl) < 40)) crime(.45); } else crime(1); } else if (c.type === 'policja' || c.pd) { crime(c.pd ? 2 : 1); c.pd = false; }
  c.ai = null; c.cop = false; c.drv = 'pl'; c.keep = true; if (c.park) { c.park.car = null; c.park.gone = G.t; c.park = null; } pl.car = c; c.thr = c.brk = 0; SND.door(); UI.vehicle(c.s.n); G.stats.auta++; cam.man = 0; UI.mode();
}
function leaveCar(force) {
  const c = pl.car; if (c && c.s.fly && c.air && !force) return UI.msg('Najpierw wyląduj', 1.4); if (!c || !force && Math.abs(c.sp) > 9) { if (c) UI.msg('Najpierw zwolnij', 1.2); return; } const [x, z] = fwd(c.a), w = c.s.W / 2 + .55; pl.car = null; c.drv = null; c.thr = c.brk = c.st = 0; c.left = G.t;
  for (const s of [1, -1]) { const q = { x: c.x + z * w * s, z: c.z - x * w * s }; const o = { ...q }; pushOut(q, .35, c.y); pl.x = q.x; pl.z = q.z; if (hyp(q.x - o.x, q.z - o.z) < .2) break; } pl.y = floorY(pl.x, pl.z, c.y + .6); pl.a = c.a; pl.vy = 0; c.jy = 0; SND.door(); UI.mode();
}
function stepPlayer(dt) {
  pl.cd -= dt; pl.punch -= dt; if (IN.fire) useWeapon(); if (IN.once.weapon) cycle(); if (IN.once.scope && BRON[G.weapon].scope) { G.scope = !G.scope && !pl.car; UI.mode(); } if (G.t - (pl.hurtT || -9) > 9 && pl.hp < 50) pl.hp = Math.min(50, pl.hp + 2.5 * dt);
  if (IN.once.car) { if (pl.car) leaveCar(); else { const c = nearestCar(); if (c) { if (Math.abs(c.sp) > 7) UI.msg('Jedzie za szybko', 1); else enterCar(c); } } }
  const c = pl.car; if (c) {
    const j = Math.abs(IN.jx) > .08 ? IN.jx : 0, w = Math.sign(j) * Math.abs(j) ** 1.35; c.st = lerp(c.st, clamp(w, -1, 1), 1 - Math.exp(-11 * dt)); c.thr = IN.gas; c.brk = IN.brk; c.hand = IN.hand; c.jy = IN.jy; if (c.type === 'czolg') c.tur = (c.tur ?? c.a) + clamp(angDiff(c.tur ?? c.a, cam.yaw), -1.6 * dt, 1.6 * dt); pl.x = c.x; pl.y = c.y; pl.z = c.z; pl.sp = Math.abs(c.sp); G.stats.km += pl.sp * dt / 1000;
    if (c.slip > 5 && Math.random() < .6) { const [x, z] = fwd(c.a); puff(c.x - x * c.s.L * .35, c.y + .1, c.z - z * c.s.L * .35, { l: .6, s: .35, c: [.75, .75, .75], vy: .5, k: 2.2 }); } if (c.wreck) { pl.car = null; UI.mode(); } if (inRiver(c.x, c.z) && c.y < -2.7 && !c.s.fly) { leaveCar(true); c.wreck = true; swim(); } return;
  }
  const L = hyp(IN.jx, IN.jy), m = Math.min(1, L), wet = pl.y < -.25; let v = 0; if (m > .12) { const [fx, fz] = fwd(cam.yaw), dx = fx * IN.jy - fz * IN.jx, dz = fz * IN.jy + fx * IN.jx, a = Math.atan2(dx, dz); v = (m > .82 ? 6.4 : 1.2 + m * 2.8) * (wet ? .45 : 1) * (G.scope ? .3 : 1); pl.a += angDiff(pl.a, a) * (1 - Math.exp(-12 * dt)); const D = hyp(dx, dz); pl.x += dx / D * v * dt; pl.z += dz / D * v * dt; }
  pl.sp = v; pl.ph += v * dt * 2.25; pushOut(pl, .34, pl.y); for (const o of cars) { const [x, z] = fwd(o.a), t = clamp((pl.x - o.x) * x + (pl.z - o.z) * z, -o.s.L / 2 + .3, o.s.L / 2 - .3), dx = pl.x - o.x - x * t, dz = pl.z - o.z - z * t, d = hyp(dx, dz), R = o.s.W / 2 + .34; if (d < R && pl.y < o.y + 1.1) { const vv = hyp(o.vx, o.vz); pl.x += dx / (d || 1) * (R - d); pl.z += dz / (d || 1) * (R - d); if (vv > 5 && (o.vx * dx + o.vz * dz) > 0 && !(pl.tc > G.t)) { pl.tc = G.t + .8; hurt(vv * 2.1, 'potrącenie'); pl.vy = 4; } } }
  if (G.scope || pl.aim > G.t && BRON[G.weapon].gun && m < .13) pl.a += angDiff(pl.a, cam.yaw) * (1 - Math.exp(-9 * dt));
  const g = floorY(pl.x, pl.z, pl.y); if (IN.once.jump && !pl.air) { pl.vy = 7.4; pl.air = true; } pl.vy -= 21 * dt; pl.y += pl.vy * dt; if (pl.y <= g) { if (pl.vy < -15) hurt(-pl.vy * 1.6, 'upadek'); pl.y = g; pl.vy = 0; pl.air = false; } else if (pl.y > g + .3) pl.air = true; else if (pl.vy <= 0) { pl.y = g; pl.vy = 0; pl.air = false; }
  pl.x = clamp(pl.x, LIMIT.x0, LIMIT.x1); pl.z = clamp(pl.z, LIMIT.z0, LIMIT.z1); if (inRiver(pl.x, pl.z) && pl.y < -2.4) swim();
}
function swim() { UI.msg('Kąpiel w Przemszy. Woda dziś wyjątkowo świeża.', 3.5); for (let i = 0; i < 16; i++) puff(pl.x, -2, pl.z, { v: 3, vy: rnd(3, 7), gr: 12, s: .3, c: [.4, .6, .66] }); pl.x = pl.x < -50 ? -86 : -14; pl.y = .1; pl.vy = 0; hurt(12, 'rzeka'); }
function die(why) { G.mode = 'dead'; G.dt = 0; G.deadBy = 'die'; pl.dead = true; pl.lie = 0; if (pl.car) leaveCar(true); SND.lose(); UI.big('PADŁEŚ', why === 'tramwaj' ? 'Tramwaj miał pierwszeństwo' : 'Szpital Miejski już grzeje łóżko', '#d8262c'); }
function busted() { if (G.mode !== 'play') return; G.mode = 'dead'; G.dt = 0; G.deadBy = 'bust'; G.bust = 0; if (pl.car) { pl.car.vx = pl.car.vz = 0; leaveCar(true); } SND.lose(); UI.big('ZGARNIĘTY', 'Mandat i pogadanka na komisariacie', '#2a5fd0'); }
function respawn() {
  const h = G.deadBy === 'die' ? PLACE.szpital : PLACE.komisariat, fee = Math.min(G.money, G.deadBy === 'die' ? 60 : 90 + G.stars * 40); if (typeof failMission === 'function') failMission(G.deadBy === 'die' ? 'Trafiłeś do szpitala' : 'Zgarnęła Cię policja'); G.money -= fee; clearStars(); G.chop = null; G.scope = false; for (const c of [...cars]) if (c.cop) dropCar(c); for (let i = peds.length - 1; i >= 0; i--) if (peds[i].kind === 'cop') peds.splice(i, 1);
  Object.assign(pl, { x: h.x + 9, z: h.z + 33, y: .12, a: 0, hp: 100, dead: false, vy: 0, air: false, car: null }); cam.yaw = 0; G.mode = 'play'; G.clock = mod(G.clock + 1.5, 24); G.shield = G.t + 3; UI.hideBig(); UI.mode(); if (fee) UI.gain('−' + fee + ' zł'); save();
}

// ---------- policja ----------
let copT = 0;
function stepPolice(dt) {
  const s = G.stars; let near = false; for (const c of cars) if (c.cop && !c.wreck && dist(c, pl) < 62 && Math.abs(c.y - pl.y) < 22) near = true; for (const p of peds) if (p.kind === 'cop' && !p.dead && dist(p, pl) < 45 && Math.abs(p.y - pl.y) < 22) near = true; if (G.chop && !G.chop.dead && dist(G.chop, pl) < 90) near = true;
  if (!s) { if (G.heat > 0 && G.heat < 1) G.heat = Math.max(0, G.heat - dt * .05); } else { if (near) G.hidden = Math.max(0, G.hidden - dt * 2); else G.hidden += dt; const need = 9 + s * 4; if (G.hidden > need) { clearStars(); UI.msg('Zgubiłeś ich', 2.5); SND.coin(); } }
  G.near = near; G.bust = Math.max(0, (G.bust || 0) - dt); const cop = cars.filter(c => c.cop); copT -= dt; if (s && copT <= 0 && cop.filter(c => !c.wreck).length < [0, 1, 2, 3, 4, 5][s]) {
    copT = 2.2; for (let k = 0; k < 14; k++) { const i = clamp(Math.round(pl.x / PITCH + rnd(-2, 2)), 0, NB), j = clamp(Math.round(pl.z / PITCH + rnd(-2, 2)), 0, NB), x = i * PITCH, z = j * PITCH, D = hyp(x - pl.x, z - pl.z), [cx, cz] = fwd(cam.yaw); if (D < 60 || D > 190 || D < 120 && ((x - pl.x) * cx + (z - pl.z) * cz) / D > .4) continue; if (cars.some(c => hyp(c.x - x, c.z - z) < 8)) continue; addCar('policja', x, z, Math.atan2(pl.x - x, pl.z - z), { cop: true, drv: 'cop' }); break; }
  }
  for (const c of cop) {
    if (c.wreck) continue; if (!s) { c.cop = false; c.drv = 'ai'; const i = clamp(Math.round(c.x / PITCH), 0, NB), j = clamp(Math.round(c.z / PITCH), 0, NB); c.ai = { i, j, d: DIR.find(d => inGrid(i + d[0], j + d[1])), v: Math.max(0, c.sp), want: 10, knock: 0, stuck: 0 }; aiPlan(c.ai); continue; }
    const D = dist(c, pl), slow = pl.car ? Math.abs(pl.car.sp) < 3 : true; if (D < 17 && slow && !c.out) { c.thr = 0; c.brk = Math.abs(c.sp) > .6 ? 1 : 0; c.st = 0; physCar(c, dt); if (Math.abs(c.sp) < 1.2) { c.out = true; const [x, z] = fwd(c.a); for (const k of s > 1 ? [1, -1] : [1]) { const p = addPed(c.x + z * 1.6 * k, c.z - x * 1.6 * k, 'cop'); p.home = c; } } }
    else if (c.out) { c.thr = 0; c.brk = Math.abs(c.sp) > .4 ? 1 : 0; physCar(c, dt); if (D > 34) { c.out = false; for (let i = peds.length - 1; i >= 0; i--) if (peds[i].home === c && !peds[i].dead) peds.splice(i, 1); } } else { const t = pl.car || pl; follow(c, { x: t.x + (t.vx || 0) * .35, z: t.z + (t.vz || 0) * .35 }, dt, 24 + s * 4); }
  }
}

// ---------- swiat na biezaco ----------
let thinT = 0;
function populate(dt) {
  thinT -= dt; if (thinT > 0) return; thinT = .25; const far = 205;
  for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i], D = dist(c, pl); if (c === pl.car || c.miss) continue; if (D > (c.park ? 150 : c.keep ? 330 : far) || c.ai && (c.ai.stuck > 14 && D > 45) || c.wreck && D > 90) dropCar(c); }
  for (let i = peds.length - 1; i >= 0; i--) { const p = peds[i], D = dist(p, pl); if (p.miss) continue; if (D > 125 || p.dead && (p.t > 25 || D > 80) || p.kind === 'cop' && p.idle > 3 && D > 18) peds.splice(i, 1); }
  let t = 0; for (const c of cars) if (c.ai) t++; const n = G.clock > 23 || G.clock < 5 ? .5 : 1; for (let k = 0; k < 4 && t < 15 * n; k++, t++) spawnTraffic(); let q = 0; for (const p of peds) if (p.kind === 'cyw' && !p.dead) q++; for (let k = 0; k < 4 && q < 24 * n; k++, q++) spawnPed();
  for (const p of PARKING) if (!p.car && !(p.gone > G.t - 90) && Math.abs(p.x - pl.x) < 125 && Math.abs(p.z - pl.z) < 125 && !cars.some(c => hyp(c.x - p.x, c.z - p.z) < 5)) { const D = hyp(p.x - pl.x, p.z - pl.z); if (p.seen && D < 60) continue; p.type = p.t || p.type || pick(['moto', 'maluch', 'maluch', 'polon', 'polon', 'kanciak', 'kanciak', 'van', 'bawar', 'taxi']); p.col = p.t ? undefined : p.col || pick(LAKIERY); p.car = addCar(p.type, p.x, p.z, p.a, { park: p, ...(p.pd ? { pd: true, col: hex(0x1f3568) } : {}), ...(p.type === 'taxi' || p.t ? {} : { col: p.col }) }); p.seen = true; }
}
function stepCars(dt) {
  for (const c of cars) {
    if (c.s.fly) physHeli(c, dt); else if (c.ai) aiCar(c, dt); else if (c === pl.car) physCar(c, dt); else if (c.cop) { /* rusza nim stepPolice */ } else if (c.brain) c.brain(c, dt); else if (hyp(c.vx, c.vz) > .05 || c.y > groundY(c.x, c.z) + .05) { c.thr = 0; c.brk = 0; c.hand = 1; physCar(c, dt); }
    if (c.hp < c.s.hp * .35 && !c.wreck && Math.random() < .25) { const [x, z] = fwd(c.a); puff(c.x + x * c.s.L * .36, c.y + c.s.hb, c.z + z * c.s.L * .36, { l: 1.1, s: .3, c: c.hp < c.s.hp * .15 ? [.15, .15, .15] : [.6, .6, .6], vy: 2, k: 2 }); }
    if (c.burn) { c.burn += dt; const [x, z] = fwd(c.a); if (Math.random() < .7) puff(c.x + x * c.s.L * .36 + rnd(-.3, .3), c.y + c.s.hb, c.z + z * c.s.L * .36, { l: .5, s: .45, c: [1, .55, .15], g: 1, vy: 3, k: -.7 }); if (c.burn > 4.5) explode(c); }
    // potracenia
    const v = hyp(c.vx, c.vz); if (v > 4 && !c.air && dist(c, pl) < 90) { const [x, z] = fwd(c.a); for (const p of peds) { if (p.dead || Math.abs(p.x - c.x) > 6 || Math.abs(p.z - c.z) > 6) continue; const f = (p.x - c.x) * x + (p.z - c.z) * z, l = Math.abs(-(p.x - c.x) * z + (p.z - c.z) * x); if (Math.abs(f) < c.s.L / 2 + .3 && l < c.s.W / 2 + .3 && Math.abs(p.y - c.y) < 1.5) { const me = c === pl.car; SND.burst(200, 1, .14, me ? .6 : .2); if (v > 8.5 || p.hp < v * 4) killPed(p, c.vx * .7, c.vz * .7, me); else { p.hp -= v * 4; p.flee = 6; p.fx = c.x; p.fz = c.z; p.x += (p.x - c.x) * .3; p.z += (p.z - c.z) * .3; if (me) crime(.25); } } } }
  }
}
function pickups() {
  for (let i = 0; i < KASETY.length; i++) { const k = KASETY[i]; if (G.tapes.has(i)) continue; if (Math.abs(k.x - pl.x) < 2.6 && Math.abs(k.z - pl.z) < 2.6) { G.tapes.add(i); G.money += 100; SND.tape(); UI.gain('+100 zł'); UI.msg(`Kaseta z przebojami ${G.tapes.size}/${KASETY.length}`, 3.5); if (G.tapes.size === KASETY.length) { G.money += 5000; UI.msg('Komplet kaset! Kolekcjoner z Niwki płaci 5000 zł.', 6); } save(); } }
  G.act = null; if (pl.car && !pl.car.s.fly) { const L = PLACE.lakiernia; if (hyp(L.x - pl.x, L.z - 4 - pl.z) < 6.5 && Math.abs(pl.car.sp) < 4) G.act = { t: 'Przemaluj · 120 zł', f() { if (G.money < 120) return UI.msg('Za mało kasy', 1.5); const c = pl.car; G.money -= 120; c.hp = c.s.hp; c.burn = 0; if (c.type !== 'policja' && c.type !== 'taxi') c.col = pick(LAKIERY); clearStars(); SND.burst(5000, .5, .8, .3, 'highpass'); UI.msg('Jak nowy. Nikt Cię nie pozna.', 2.5); for (let i = 0; i < 20; i++) puff(c.x, c.y + 1, c.z, { v: 3, l: .9, s: .5, c: c.col }); } }; else if (pl.car.type === 'taxi' && !G.mission && typeof taxiJob === 'function') G.act = { t: 'Zacznij kurs', f: taxiJob }; }
  else if (!pl.car) for (const k of KIOSKI) if (hyp(k.x - pl.x, k.z - pl.z) < 2.6) G.act = kioskAct(k);
  spots(G.sdt || .016); if (IN.once.act && G.act) G.act.f();
}

// ---------- pora dnia ----------
const KEY = [ // godzina, slonce, niebo, ziemia, mgla, zenit, horyzont, noc
  [0, [.32, .38, .56], [.31, .35, .52], [.14, .14, .19], [.06, .08, .15], [.015, .025, .08], [.09, .12, .22], 1], [4.8, [.32, .38, .56], [.31, .35, .52], [.14, .14, .19], [.06, .08, .15], [.015, .025, .08], [.09, .12, .22], 1],
  [6.4, [1, .6, .36], [.46, .45, .58], [.26, .22, .2], [.82, .62, .52], [.3, .4, .66], [.98, .72, .54], .3], [8.4, [1, .92, .78], [.6, .7, .85], [.36, .34, .3], [.75, .82, .88], [.2, .45, .82], [.75, .84, .92], 0],
  [16.2, [1, .92, .76], [.6, .7, .85], [.36, .34, .3], [.77, .81, .85], [.2, .43, .8], [.8, .84, .88], 0], [18.6, [1, .5, .26], [.45, .38, .5], [.27, .2, .2], [.86, .52, .4], [.2, .22, .5], [1, .58, .36], .4], [20.2, [.32, .38, .56], [.31, .35, .52], [.14, .14, .19], [.06, .08, .15], [.015, .025, .08], [.09, .12, .22], 1], [24, [.32, .38, .56], [.31, .35, .52], [.14, .14, .19], [.06, .08, .15], [.015, .025, .08], [.09, .12, .22], 1]];
function daylight() {
  const h = G.clock, e = E3.env; let i = 0; while (KEY[i + 1][0] < h) i++; const a = KEY[i], b = KEY[i + 1], t = (h - a[0]) / (b[0] - a[0]), m = k => a[k].map((v, n) => lerp(v, b[k][n], t)); e.sunC = m(1); e.skyC = m(2); e.gndC = m(3); e.fogC = m(4); e.top = m(5); e.hor = m(6); e.night = lerp(a[7], b[7], t);
  const d = (h - 5.6) / 14; let v = d > 0 && d < 1 ? [Math.cos(d * Math.PI) * .85, Math.sin(d * Math.PI) + .16, .5] : [-.35, .8, -.45]; const l = hyp(...v); e.sunD = v.map(x => x / l); e.fogK = 7e-6 + e.night * 6e-6;
  const c = pl.car; if (c && e.night > .15 && !c.wreck) { const [x, z] = fwd(c.a); e.hl = [c.x + x * c.s.L * .4, c.y + .75, c.z + z * c.s.L * .4, e.night * 1.1]; const q = [x, -.1, z], n = hyp(...q); e.hd = [q[0] / n, q[1] / n, q[2] / n, 0]; } else e.hl = [0, 0, 0, 0];
}

// ---------- kamera ----------
function stepCam(dt) {
  if (G.mode === 'title') { const t = G.t * .045 + 2.3, R = 118; cam.eye = [PLACE.patelnia.x + 70 + Math.sin(t) * R, 34 + Math.sin(t * .7) * 8, PLACE.patelnia.z + Math.cos(t) * R]; cam.at = [PLACE.patelnia.x + 60, 7, PLACE.patelnia.z - 8]; cam.fov = .95; return; }
  const c = pl.car; cam.man -= dt; if (G.scope && !c) { const cp = Math.cos(cam.pitch), [x, z] = fwd(cam.yaw), sw = Math.sin(G.t * 1.3) * .0016; cam.eye = [pl.x + x * .3, pl.y + 1.68, pl.z + z * .3]; cam.at = [cam.eye[0] + (x + z * sw) * cp * 9, cam.eye[1] - Math.sin(cam.pitch) * 9, cam.eye[2] + (z - x * sw) * cp * 9]; cam.fov = .2; cam.pitch = clamp(cam.pitch, -.9, .9); return; } let ty = pl.y + 1.62, D = 4.9, sideOff = .5; if (c) { D = 4.6 + c.s.L * .62 + pl.sp * .05; ty = c.y + c.s.H + .35; sideOff = 0; if (c.s.fly) { D += 4; ty += .8; } if (c.type === 'czolg') { D += 2; ty += .8; } else if (cam.man < 0) { const back = c.sp < -2, want = back ? c.a : Math.atan2(c.vx * .35 + fwd(c.a)[0] * (4 + Math.abs(c.sp) * .7), c.vz * .35 + fwd(c.a)[1] * (4 + Math.abs(c.sp) * .7)); cam.yaw += angDiff(cam.yaw, want) * (1 - Math.exp(-3.4 * dt)); cam.pitch = lerp(cam.pitch, .19, 1 - Math.exp(-2 * dt)); } } else if (cam.man < -1.2 && pl.sp > 3 && Math.abs(IN.jx) > .25) cam.yaw -= IN.jx * .9 * dt;
  cam.pitch = clamp(cam.pitch, -.35, 1.15); const [fx, fz] = fwd(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), dx = -fx * cp, dy = sp, dz = -fz * cp, px = pl.x - fz * sideOff, pz = pl.z + fx * sideOff; let d = Math.min(D, Math.max(.9, rayWorld(px, ty, pz, dx, dy, dz, D + .3) - .25)); cam.d = d < cam.d ? d : lerp(cam.d, d, 1 - Math.exp(-4 * dt)); d = cam.d;
  G.shake = Math.max(0, G.shake - dt * 1.4); const k = G.shake * .35, E = [px + dx * d + rnd(-k, k), Math.max(ty + dy * d + rnd(-k, k), groundY(px + dx * d, pz + dz * d) + .3), pz + dz * d + rnd(-k, k)]; cam.eye = E; cam.at = [px + fx * 3, ty - sp * 3 + (c ? .1 : 0), pz + fz * 3]; cam.fov = lerp(cam.fov, c ? 1.05 + Math.min(.32, pl.sp * .008) : 1.08, 1 - Math.exp(-3 * dt));
}

// ---------- rysowanie ruchomych rzeczy ----------
function drawCar(c) {
  const s = c.s, k = c.wreck ? .12 : 1, B = M4.trs(c.x, c.y, c.z, c.a, c.pi, c.ro, 1, 1, 1, _b); E3.put(MESH[c.type], B, c.col[0] * k, c.col[1] * k, c.col[2] * k); if (c.s.fly) return drawRotor(B, c.spin || 0); if (c.type === 'czolg') { M4.trs(c.x, c.y, c.z, c.tur ?? c.a, c.pi * .5, 0, 1, 1, 1, _c); E3.put(MESH.wieza, _c, k, k, k); return; } if (c.type === 'moto') { for (const z of [.76, -.74]) { M4.trs(0, s.wr, z, z > 0 ? -c.st * .35 : 0, c.wh, 0, .15, s.wr, s.wr, _c); E3.put(MESH.wheel, M4.mul(B, _c, _m)); } if (c.drv && !c.wreck) drawRider(c, B); return; } const wx = s.W / 2 - .1, wz = s.L * (c.type === 'bus' ? .3 : .31), far = dist(c, pl) > 95; if (!far) for (const sz of [1, -1]) for (const sx of [1, -1]) { const st = sz > 0 ? -c.st * .5 : 0; M4.trs(sx * wx, s.wr, sz * wz, st + (sx < 0 ? 0 : 0), c.wh, 0, .2, s.wr, s.wr, _c); E3.put(MESH.wheel, M4.mul(B, _c, _m)); }
  const n = E3.env.night, on = c.drv && !c.wreck; if (on && (c.brk || n > .3)) for (const q of [-1, 1]) { M4.trs(q * s.W * .34, s.hb - .19, -s.L / 2 - .02, 0, 0, 0, .34, .16, .05, _c); E3.put(MESH.glow, M4.mul(B, _c, _m), c.brk ? 1 : .55, .05, .04, c.brk ? .9 : .1); }
  if (c.type === 'policja' && !c.wreck) { const f = c.cop || c === pl.car && IN.horn, p = Math.floor(G.t * 7) % 2; for (const q of [-1, 1]) { const l = f && (q > 0) === !!p; M4.trs(q * .36, s.H + .12, -.6, 0, 0, 0, .4, .13, .24, _c); E3.put(MESH.glow, M4.mul(B, _c, _m), l ? .25 : .05, l ? .45 : .1, l ? 1 : .35, l ? 1.6 : 0); } }
}
function markers() {
  const ring = (x, z, r, c, h = 1.1) => { const y = groundY(x, z) + .02, p = 1 + Math.sin(G.t * 4) * .05; E3.put(MESH.ring, M4.trs(x, y, z, 0, 0, 0, r * p, h * .35, r * p, _m), ...c, .5); E3.put(MESH.ring, M4.trs(x, y + .25 + Math.sin(G.t * 2) * .15, z, 0, 0, 0, r * .8, .07, r * .8, _m), ...c, .9); }, arrow = (x, y, z, c, s = 1) => E3.put(MESH.arrow, M4.trs(x, y + Math.sin(G.t * 3.5) * .18, z, G.t * 2, 0, 0, s, s, s, _m), ...c, .5);
  const M = G.target; if (M) { const c = M.col || [1, .78, .12]; if (M.car) arrow(M.car.x, M.car.y + M.car.s.H + 1, M.car.z, c); else if (M.ped) arrow(M.ped.x, M.ped.y + 2.3, M.ped.z, c, .7); else if (M.y) { const w = M.r * .9; for (let k = 0; k < 14; k++) { const t = k / 14 * TAU + G.t; E3.put(MESH.glow, M4.trs(M.x + Math.sin(t) * w, M.y + Math.cos(G.t * 2 + k) * .4, M.z + Math.cos(t) * w, t, 0, 0, 1.6, .7, .7, _m), ...c, .8); } arrow(M.x, M.y + 2, M.z, c, 1.6); } else { ring(M.x, M.z, M.r || 4, c); arrow(M.x, groundY(M.x, M.z) + 3, M.z, c, 1.2); } } if (G.marks) for (const m of G.marks) arrow(m.x, (m.y ?? groundY(m.x, m.z)) + (m.kind ? 2.3 : 1.6), m.z, [1, .25, .2], .6);
  if (!G.mission && G.mode === 'play') { const s = typeof nextStart === 'function' && nextStart(); if (s) { ring(s.x, s.z, 2, [1, .78, .12]); arrow(s.x, groundY(s.x, s.z) + 2.8, s.z, [1, .78, .12]); } const L = PLACE.lakiernia; if (pl.car) ring(L.x, L.z - 4, 4, [.2, .8, .85], .8); }
  KASETY.forEach((k, i) => { if (G.tapes.has(i) || Math.abs(k.x - pl.x) > 120 || Math.abs(k.z - pl.z) > 120) return; const y = groundY(k.x, k.z) + 1 + Math.sin(G.t * 2 + i) * .12, B = M4.trs(k.x, y, k.z, G.t * 1.6, 0, 0, 1, 1, 1, _b); part(MESH.box, B, 0, 0, 0, 0, .72, .46, .1, [.12, .12, .14]); part(MESH.box, B, 0, .06, 0, 0, .6, .22, .12, [1, .8, .2]); for (const s of [-.15, .15]) part(MESH.box, B, s, .04, 0, 0, .12, .12, .14, [.95, .95, .95]); });
}
function lights() {
  const i0 = Math.round(pl.x / PITCH), j0 = Math.round(pl.z / PITCH); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { if (!inGrid(i, j)) continue; const x = i * PITCH, z = j * PITCH, t = mod(G.t + i * 3 + j * 5, 15); for (const d of DIR) { const r = [-d[1], d[0]], px = x - d[0] * 8.6 + r[0] * 7.7, pz = z - d[1] * 8.6 + r[1] * 7.7, a = Math.atan2(-d[0], -d[1]); E3.put(MESH.box, M4.trs(px, 1.7, pz, 0, 0, 0, .12, 3.4, .12, _m), .3, .32, .34); const B = M4.trs(px, 3.3, pz, a, 0, 0, 1, 1, 1, _b); part(MESH.box, B, 0, 0, 0, 0, .3, .95, .24, [.1, .1, .11]); const g = green(i, j, d[0]), y = !g && (d[0] ? t >= 13.5 && t < 14.6 : t >= 6 && t < 7.1), c = g ? [.15, 1, .45] : y ? [1, .7, .1] : [1, .15, .1]; M4.trs(0, g ? -.29 : y ? 0 : .29, .13, 0, 0, 0, .19, .19, .05, _c); E3.put(MESH.glow, M4.mul(B, _c, _m), ...c, .8); } }
}
function drawAll() {
  for (const c of cars) drawCar(c); for (const p of peds) if (dist(p, pl) < 110) drawPed(p, p); if (!pl.car && G.mode !== 'title' && !G.scope) { pl.lie = (pl.lie || 0) + .016; if (!pl.dead) pl.lie = 0; drawPed(pl, { aim: armed() && (pl.aim > G.t || IN.fire), punch: pl.punch, w: G.weapon }); }
  for (const t of trams) E3.put(MESH.tram, M4.trs(t.x, .05, t.z, t.a, 0, 0, 1, 1, 1, _m)); for (const p of FX) { const k = p.t / p.l, s = p.s * (1 + p.k * k) * (1 - k * k); E3.put(p.g ? MESH.glow : MESH.box, M4.trs(p.x, p.y, p.z, p.t * 3, p.t * 2, 0, s, s, s, _m), p.c[0], p.c[1], p.c[2], .3); } drawShots(); drawChop(); if (G.mode !== 'title') drawSpots(); lights(); markers();
}

// ---------- minimapa ----------
let mapImg, rtT = 0, rtP = null;
const goal = () => { const m = G.target; if (m) return m.car || m.ped || m; if (G.mission) return null; return typeof nextStart === 'function' ? nextStart() : null; };
function blips(g, P, s, big) {
  const dot = (x, z, c, r, t) => { const [a, b] = P(x, z); g.fillStyle = '#101214'; g.beginPath(); g.arc(a, b, r + 1.5, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); if (t) { g.save(); g.translate(a, b); if (!big) g.rotate(-P.rot); g.fillStyle = '#14161a'; g.font = `800 ${r * 1.5}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, .5); g.restore(); } };
  for (const k of KIOSKI) k.kind === 'bron' ? dot(k.x, k.z, '#e8483c', big ? 8 : 6, 'M') : dot(k.x, k.z, k.kind ? '#b98cf0' : '#f2b53a', big ? 5 : 3.5, big && !k.kind ? 'Z' : ''); for (const b of BIZ) dot(b.x, b.z, G.biz[b.id] ? '#5bd08a' : '#d8d4c8', big ? 7 : 4.5, big ? 'I' : ''); for (const q of GANGS) if (!G.turf.has(q.n)) dot(q.x, q.z, '#8f1d1d', big ? 8 : 5, '×'); dot(SAFE.x, SAFE.z, '#c79bff', big ? 7 : 5, 'D'); if (G.chop) dot(G.chop.x, G.chop.z, '#2a6cff', 6, '+'); const L = PLACE.lakiernia; dot(L.x, L.z - 4, '#35c4cf', big ? 7 : 5, 'L'); for (const c of cars) if (c.cop && !c.wreck) dot(c.x, c.z, Math.floor(G.t * 5) % 2 ? '#2a6cff' : '#ff3b3b', 4); if (G.marks) for (const m of G.marks) dot(m.x, m.z, '#ff4a3a', 4.5); const o = goal(); if (o) dot(o.x, o.z, '#ffc61a', big ? 9 : 7, G.target ? '' : '!');
}
function drawRoute(g, P, w) { const o = goal(); if (!o) return; rtT -= 1; if (rtT <= 0 || !rtP) { rtT = 20; rtP = dist(pl, o) < 50 ? [[o.x, o.z]] : route(pl.x, pl.z, o.x, o.z); } g.strokeStyle = '#ffc61a'; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); let [a, b] = P(pl.x, pl.z); g.moveTo(a, b); for (const p of rtP) { [a, b] = P(p[0], p[1]); g.lineTo(a, b); } g.stroke(); }
function minimap() {
  const c = $('mini'), g = c.getContext('2d'), S = c.width, z = pl.car ? 1.05 : 1.5, k = MAP.s, th = -Math.PI / 2 - Math.atan2(Math.cos(cam.yaw), Math.sin(cam.yaw)); g.save(); g.clearRect(0, 0, S, S); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 3, 0, TAU); g.clip(); g.fillStyle = '#3c4a36'; g.fillRect(0, 0, S, S); g.translate(S / 2, S * .58); g.rotate(th); g.save(); g.scale(z / k * 1.0, z / k * 1.0); g.drawImage(mapImg, -(pl.x + MAP.ox) * k, -(pl.z + MAP.oz) * k); g.restore();
  const P = (x, y) => [(x - pl.x) * z, (y - pl.z) * z]; P.rot = th; drawRoute(g, P, 5); const R = S / 2 - 12, C = Math.cos(th), N = Math.sin(th), Q = (x, y) => { let [a, b] = P(x, y); const ex = a * C - b * N, ey = a * N + b * C + S * .08, l = hyp(ex, ey); if (l > R) { const u = ex / l * R, v = ey / l * R - S * .08; a = u * C + v * N; b = -u * N + v * C; } return [a, b]; }; Q.rot = th; const o = goal(); blips(g, P, z); if (o) { const [a, b] = Q(o.x, o.z); g.fillStyle = '#101214'; g.beginPath(); g.arc(a, b, 8.5, 0, TAU); g.fill(); g.fillStyle = '#ffc61a'; g.beginPath(); g.arc(a, b, 6.5, 0, TAU); g.fill(); }
  g.restore(); g.save(); g.translate(S / 2, S * .58); g.rotate(-angDiff(cam.yaw, pl.car ? pl.car.a : pl.a)); g.fillStyle = '#fff'; g.strokeStyle = '#101214'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath(); g.stroke(); g.fill(); g.restore();
}
function bigMap() {
  const c = $('bigmap'), g = c.getContext('2d'), d = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth * d, H = c.clientHeight * d; c.width = W; c.height = H; const s = Math.min(W / mapImg.width, H / mapImg.height), ox = (W - mapImg.width * s) / 2, oz = (H - mapImg.height * s) / 2; g.fillStyle = '#26302a'; g.fillRect(0, 0, W, H); g.drawImage(mapImg, ox, oz, mapImg.width * s, mapImg.height * s); const P = (x, z) => [ox + (x + MAP.ox) * MAP.s * s, oz + (z + MAP.oz) * MAP.s * s]; drawRoute(g, P, 3 * d); blips(g, P, 1, true);
  g.font = `700 ${11 * d}px sans-serif`; g.textAlign = 'center'; g.lineWidth = 3 * d; g.strokeStyle = 'rgba(16,18,20,.85)'; g.fillStyle = '#fff'; const T = { dworzec: 'Dworzec', patelnia: 'Patelnia', modrzejowska: 'Modrzejowska', zamek: 'Zamek Sielecki', egzotarium: 'Egzotarium', warsztat: 'Zdzicho', galeria: 'Galeria', kopalnia: 'Kopalnia', stadion: 'Stadion', gorka: 'Górka Środulska', szpital: 'Szpital', komisariat: 'Policja', lakiernia: 'Lakiernia' }; for (const k in T) { const [a, b] = P(PLACE[k].x, PLACE[k].z + 26); g.strokeText(T[k], a, b); g.fillText(T[k], a, b); } const [mx, mz] = P(-122, 180); g.strokeText('Mysłowice', mx, mz); g.fillText('Mysłowice', mx, mz);
  const [a, b] = P(pl.x, pl.z); g.save(); g.translate(a, b); g.rotate(Math.PI - (pl.car ? pl.car.a : pl.a)); g.scale(d, d); g.fillStyle = '#fff'; g.strokeStyle = '#101214'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.stroke(); g.fill(); g.restore();
}

// ---------- zapis ----------
const SAVE = 'zaglebie-story-1';
function save() { try { localStorage.setItem(SAVE, JSON.stringify({ v: 2, done: G.done, money: G.money, tapes: [...G.tapes], inv: G.inv, weapon: G.weapon, armor: G.armor, biz: G.biz, turf: [...G.turf], look: pl.look, clock: G.clock, stats: G.stats, opt: G.opt })); } catch (e) { } }
function load() { try { const s = JSON.parse(localStorage.getItem(SAVE)); if (!s) return false; G.done = s.done | 0; G.money = s.money | 0; G.tapes = new Set(s.tapes || []); if (s.v === 2) { G.inv = s.inv || { 0: 1 }; G.weapon = s.weapon | 0; G.armor = s.armor || 0; G.biz = s.biz || {}; G.turf = new Set(s.turf || []); if (s.look) pl.look = s.look; } else { G.done = [0, 1, 2, 3, 5, 6, 9, 10, 12][G.done] ?? 12; if (s.gun) { G.inv[2] = Math.max(24, s.ammo | 0); G.weapon = 2; } } G.clock = s.clock || 9; G.stats = s.stats || G.stats; return true; } catch (e) { return false; } }

// ---------- petla ----------
let last = 0, slow = 0, fastT = 0;
function step(dt) {
  G.t += dt; G.sdt = dt; if (G.mode === 'title') { populateTitle(dt); return; } G.clock = mod(G.clock + dt / 60, 24);
  if (G.mode === 'play') { stepPlayer(dt); pickups(); } else { G.dt += dt; if (G.dt > 4) respawn(); }
  for (let k = 0; k < 2; k++) stepCars(dt / 2); carsCollide(); stepShots(dt); stepChop(dt); stepGangs(); stepTrams(dt); if (pl.car) { pl.x = pl.car.x; pl.y = pl.car.y; pl.z = pl.car.z; } for (const p of [...peds]) stepPed(p, dt); stepPolice(dt); populate(dt); if (G.mode === 'play' && typeof stepMission === 'function') stepMission(dt); if (G.shield > G.t) pl.hp = 100;
}
function populateTitle(dt) { const s = { x: pl.x, z: pl.z }; pl.x = PLACE.patelnia.x + 60; pl.z = PLACE.patelnia.z; populate(dt); for (const c of cars) if (c.ai) aiCar(c, dt); stepTrams(dt); for (const p of [...peds]) stepPed(p, dt); pl.x = s.x; pl.z = s.z; }
function frame(now) {
  requestAnimationFrame(frame); const real = Math.min(.5, (now - last) / 1000 || .016); last = now; if (G.paused) return; G.fps = lerp(G.fps, 1 / Math.max(real, .001), Math.min(.5, real * 3));
  // gdy telefon nie nadaza, zmniejszamy rozdzielczosc, a gdy ma zapas, wracamy
  if (G.auto !== false && G.t > 1) { if (G.fps < 40) { slow += real; if (slow > .9) { E3.scale = Math.max(.55, E3.scale * (G.fps < 24 ? .72 : .86)); slow = 0; if (E3.scale < .7 && G.fps < 27) E3.shadows = false; } } else slow = 0; if (G.fps > 56) { fastT += real; if (fastT > 6 && E3.scale < G.maxScale) { E3.scale = Math.min(G.maxScale, E3.scale * 1.1); fastT = 0; } } else fastT = 0; }
  // przy malej liczbie klatek liczymy kilka krokow, zeby gra nie zwalniala
  const T = Math.min(.17, real) * (G.slow ? .15 : 1), n = Math.ceil(T / .034), dt = T / n;
  PAD.poll(); for (let k = 1; k < n; k++) { step(dt); stepFx(dt); IN.once = {}; stepCam(dt); }
  step(dt); stepFx(dt); IN.once = {}; daylight(); stepCam(dt); drawAll(); E3.render(cam.eye, cam.at, cam.fov, G.t); sounds(); UI.tick(T);
}
function sounds() {
  const c = pl.car; let on = c && !c.wreck && G.mode === 'play'; const fly = on && c.s.fly; if (G.t > (G.rt || 0)) { let v = fly ? .5 * (c.rot || 0) : 0; if (G.chop && !G.chop.dead) v = Math.max(v, .42 * clamp(1.1 - dist(G.chop, pl) / 130, 0, 1)); G.rt = G.t + .085; if (v > .02 && G.mode === 'play') SND.burst(150, .9, .075, v, 'lowpass', 60); } if (fly) on = false; SND.engine(!!on, on ? clamp(Math.abs(c.sp) % 12 / 12 * .5 + Math.abs(c.sp) / c.s.max * .55 + c.thr * .12, 0, 1.2) : 0, on ? clamp((c.slip - 3.5) / 8, 0, 1) : 0); let s = 0; for (const o of cars) if (o.cop && !o.wreck) s = Math.max(s, 1 - dist(o, pl) / 110); SND.siren(G.mode === 'play' ? Math.max(0, s) : 0); SND.horn(on && IN.horn && c.type !== 'policja'); if (on && IN.horn && c.type === 'policja') SND.siren(1); SND.music(on || G.mode === 'title'); if (on && IN.horn) scareHorn();
}
let hornT = 0; function scareHorn() { if (G.t < hornT) return; hornT = G.t + .8; for (const p of peds) if (p.kind === 'cyw' && !p.dead && dist(p, pl) < 11) { p.flee = 1.6; p.fx = pl.x; p.fz = pl.z; } }
