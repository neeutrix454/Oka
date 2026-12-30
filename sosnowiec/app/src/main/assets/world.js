'use strict';
// Miasto: siatka 8 x 8 kwartalow (1 jednostka = 1 metr, x = wschod, z = poludnie), Przemsza na zachodzie.
// Uklad jest umowny, ale dzielnice i miejsca sa sosnowieckie.

const PITCH = 84, NB = 8, CITY = PITCH * NB, ROAD = 7, WALK = 11;
const PLAN = [
  'KOBPHOBB',
  'KKPOOBGB',
  'OKKCKBBS',
  'TDKKPBOB',
  'KRKEKXBB',
  'WPZKFKBO',
  'WWPKLUMO',
  'KKOPOOMB',
];
const BRIDGES = [3, 6]; // ulice, ktore przechodza przez rzeke
const LIMIT = { x0: -168, x1: CITY + 26, z0: -26, z1: CITY + 26 };

const cellAt = (x, z) => [Math.floor(x / PITCH), Math.floor(z / PITCH)];
const typeAt = (i, j) => (PLAN[j] && PLAN[j][i]) || '';
function find(t) { for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) if (PLAN[j][i] === t) return { i, j, x: i * PITCH + PITCH / 2, z: j * PITCH + PITCH / 2 }; }
const PLACE = {
  dworzec: find('D'), patelnia: find('T'), modrzejowska: find('R'), zamek: find('Z'), egzotarium: find('E'), warsztat: find('U'), lakiernia: find('L'),
  galeria: find('G'), kopalnia: find('M'), stadion: find('S'), kosciol: find('C'), gorka: find('H'), szpital: find('F'), komisariat: find('X'),
};

function district(x, z) {
  if (x < -75) return 'Mysłowice';
  if (x < -11) return 'Nad Przemszą';
  const [i, j] = cellAt(clamp(x, 0, CITY - 1), clamp(z, 0, CITY - 1)), t = typeAt(i, j);
  if (t === 'T') return 'Patelnia'; if (t === 'D') return 'Dworzec Główny'; if (t === 'R') return 'Modrzejowska'; if (t === 'W') return 'Stawiki'; if (t === 'H') return 'Górka Środulska';
  if (t === 'Z') return 'Zamek Sielecki'; if (t === 'E') return 'Egzotarium'; if (t === 'M') return 'Teren kopalni';
  if (j < 3) return i < 3 ? 'Pogoń' : i < 5 ? 'Środula' : 'Zagórze';
  if (j < 5) return i < 5 ? 'Śródmieście' : 'Zagórze';
  if (i < 2) return j < 7 ? 'Stawiki' : 'Modrzejów'; if (i < 5) return j < 7 ? 'Sielec' : 'Niwka'; return 'Klimontów';
}

// ---------- wysokosc terenu ----------
const HILL = PLACE.gorka, hillH = (x, z) => {
  const dx = (x - HILL.x) / 31, dz = (z - HILL.z) / 31, e = Math.max(Math.abs(dx), Math.abs(dz)); if (e >= 1) return 0;
  const s = (1 - dx * dx) * (1 - dz * dz); return 12.5 * s * s * (3 - 2 * s) * .9;
};
const PONDS = []; for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) if (PLAN[j][i] === 'W') PONDS.push({ x: i * PITCH + 42, z: j * PITCH + 42, rx: 27, rz: 25 });
const inPond = (x, z) => PONDS.some(p => ((x - p.x) / p.rx) ** 2 + ((z - p.z) / p.rz) ** 2 < 1);
const onBridge = z => BRIDGES.some(k => Math.abs(z - k * PITCH) < 9.2);
const inRiver = (x, z) => x > -74 && x < -26 && !onBridge(z);
const roadDist = v => Math.abs(mod(v + PITCH / 2, PITCH) - PITCH / 2);
function isRoad(x, z) {
  if (x >= -7 && x <= CITY + 7 && z >= -7 && z <= CITY + 7) return roadDist(x) < ROAD || roadDist(z) < ROAD;
  return x < 0 && (BRIDGES.some(k => Math.abs(z - k * PITCH) < ROAD) || Math.abs(x + 118) < ROAD && z > 252 && z < 504);
}
function groundY(x, z) {
  if (x < -11) {
    if (x > -80 && x < -20 && !onBridge(z)) { const d = Math.min(x + 80, -20 - x); return -clamp(d * .55, 0, 4.2); }
    return isRoad(x, z) || onBridge(z) ? .02 : .1;
  }
  if (isRoad(x, z)) return .02;
  if (Math.abs(x - HILL.x) < 31 && Math.abs(z - HILL.z) < 31) return .12 + hillH(x, z);
  for (const p of PONDS) { const e = ((x - p.x) / p.rx) ** 2 + ((z - p.z) / p.rz) ** 2; if (e < 1) return .1 - Math.min(1.25, (1 - e) * 3); }
  return .12;
}

// ---------- kolizje: prostopadlosciany w siatce ----------
const SOL = { cell: 14, map: new Map(), all: [] };
function solid(x, z, w, d, h, y = 0) {
  const s = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: y + h, y }; SOL.all.push(s);
  for (let i = Math.floor(s.x0 / SOL.cell); i <= Math.floor(s.x1 / SOL.cell); i++) for (let j = Math.floor(s.z0 / SOL.cell); j <= Math.floor(s.z1 / SOL.cell); j++) {
    const k = i * 1000 + j; let a = SOL.map.get(k); if (!a) SOL.map.set(k, a = []); a.push(s);
  }
  return s;
}
/** Wypycha kolo z przeszkod. Zwraca normalna ostatniego zderzenia albo null. */
function pushOut(o, r, y) {
  let hit = null; const c = SOL.cell;
  for (let i = Math.floor((o.x - r) / c); i <= Math.floor((o.x + r) / c); i++) for (let j = Math.floor((o.z - r) / c); j <= Math.floor((o.z + r) / c); j++) {
    const a = SOL.map.get(i * 1000 + j); if (!a) continue;
    for (const s of a) {
      if (y > s.h - .15 || y + 1.5 < s.y) continue;
      const px = clamp(o.x, s.x0, s.x1), pz = clamp(o.z, s.z0, s.z1), dx = o.x - px, dz = o.z - pz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-6) { const d = Math.sqrt(d2); hit = { nx: dx / d, nz: dz / d }; o.x = px + hit.nx * r; o.z = pz + hit.nz * r; }
      else { // srodek wewnatrz: najkrotsza droga na zewnatrz
        const e = [o.x - s.x0, s.x1 - o.x, o.z - s.z0, s.z1 - o.z], m = Math.min(...e), q = e.indexOf(m);
        if (q === 0) { o.x = s.x0 - r; hit = { nx: -1, nz: 0 }; } else if (q === 1) { o.x = s.x1 + r; hit = { nx: 1, nz: 0 }; } else if (q === 2) { o.z = s.z0 - r; hit = { nx: 0, nz: -1 }; } else { o.z = s.z1 + r; hit = { nx: 0, nz: 1 }; }
      }
    }
  }
  return hit;
}
/** Jak daleko widac od a w strone d (dla kamery i strzalow). */
function rayWorld(x, y, z, dx, dy, dz, max) {
  const st = .6; for (let t = st; t < max; t += st) {
    const px = x + dx * t, py = y + dy * t, pz = z + dz * t; if (py < groundY(px, pz) + .15) return t - st;
    const a = SOL.map.get(Math.floor(px / SOL.cell) * 1000 + Math.floor(pz / SOL.cell)); if (a) for (const s of a) if (px > s.x0 - .15 && px < s.x1 + .15 && pz > s.z0 - .15 && pz < s.z1 + .15 && py < s.h && py > s.y) return t - st;
  }
  return max;
}

// ---------- napisy ----------
const SIGN = { w: 1024, h: 2048, rows: 32, list: {}, n: 0 };
function makeSigns() {
  const c = document.createElement('canvas'); c.width = SIGN.w; c.height = SIGN.h; const g = c.getContext('2d'); SIGN.canvas = c; SIGN.g = g; g.textAlign = 'center'; g.textBaseline = 'middle';
}
/** Rysuje tabliczke w atlasie i zwraca jej wspolrzedne. */
function sign(text, bg = '#fff', fg = '#111', font = '800', wide = false) {
  const key = text + bg + fg + wide; if (SIGN.list[key]) return SIGN.list[key];
  const g = SIGN.g, rh = SIGN.h / SIGN.rows; let w = SIGN.w / 2; if (wide && SIGN.n % 2) SIGN.n++;
  const k = SIGN.n; SIGN.n += wide ? 2 : 1; if (wide) w = SIGN.w; const x = (k % 2) * SIGN.w / 2, y = (k >> 1) * rh;
  g.fillStyle = bg; g.fillRect(x, y, w, rh); g.fillStyle = fg; let s = 50; do { g.font = `${font} ${s}px "Roboto Condensed","Arial Narrow",Arial,sans-serif`; s -= 2; } while (g.measureText(text).width > w - 28 && s > 12);
  g.fillText(text, x + w / 2, y + rh / 2 + 3);
  return SIGN.list[key] = { u0: (x + 2) / SIGN.w, v0: (y + 2) / SIGN.h, u1: (x + w - 2) / SIGN.w, v1: (y + rh - 2) / SIGN.h };
}
/** Tablica na scianie; dir: strona, w ktora patrzy ('s','n','e','w'). */
function putSign(b, s, x, y, z, w, h, dir) {
  const a = w / 2, u = [s.u0, s.v1, s.u1, s.v1, s.u1, s.v0, s.u0, s.v0], W = [1, 1, 1];
  if (dir === 's') b.quad([x - a, y, z], [x + a, y, z], [x + a, y + h, z], [x - a, y + h, z], W, MAT.NAPIS, u);
  if (dir === 'n') b.quad([x + a, y, z], [x - a, y, z], [x - a, y + h, z], [x + a, y + h, z], W, MAT.NAPIS, u);
  if (dir === 'e') b.quad([x, y, z + a], [x, y, z - a], [x, y + h, z - a], [x, y + h, z + a], W, MAT.NAPIS, u);
  if (dir === 'w') b.quad([x, y, z - a], [x, y, z + a], [x, y + h, z + a], [x, y + h, z - a], W, MAT.NAPIS, u);
}

// ---------- klocki miasta ----------
const COL = {
  asfalt: hex(0x4a4c50), chodnik: hex(0xa9a59c), kostka: hex(0xb8a797), trawa: hex(0x6f8a45), trawa2: hex(0x7d934c), beton: hex(0x9a9a96), ciemny: hex(0x33363a), papa: hex(0x55524f),
  dachowka: hex(0x8e3b2c), dach2: hex(0x5a4a45), pien: hex(0x5a4330), piach: hex(0xd6c08c), woda: hex(0x2f5a63), stal: hex(0x7a8288), biel: hex(0xf0ede4), rdza: hex(0x8a4b32), czerwony: hex(0xc8302c), zolty: hex(0xf2b53a),
};
const BLOKI = [0xe9dcc3, 0xd9e3e0, 0xefd9b0, 0xe6cfc4, 0xd5ddc4, 0xdfe0e4, 0xf0e4c8].map(hex), PASKI = [0xe08a3c, 0x4f97a3, 0xc9543f, 0x7aa35a, 0xd9b04a, 0x6c7fb3].map(hex);
const KAM = [0xb98d63, 0xa8543c, 0xd4b98a, 0xc7a27a, 0x9c7a66, 0xd8cbb0, 0xb7a58f, 0x8f4a38].map(hex);
const LISCIE = [0x5d7f38, 0x6f8f3e, 0x4c7034, 0x86983f].map(hex);
const KIOSKI = [], PARKING = [], KASETY = [], LAMPS = [];

function tree(b, x, z, r, s = 1) {
  const y = groundY(x, z), c = LISCIE[Math.floor(r() * 4)], h = (2.2 + r() * 1.2) * s;
  b.cyl(x, y, z, .2 * s, .14 * s, h, 5, COL.pien);
  const n = 7, R = (1.7 + r() * .7) * s; b.cyl(x, y + h * .8, z, R * .55, R, R * .7, n, c, 0, false); b.cyl(x, y + h * .8 + R * .7, z, R, R * .72, R * .7, n, c, 0, false); b.cyl(x, y + h * .8 + R * 1.4, z, R * .72, .02, R * .7, n, c, 0, false);
  b.disc(x, y + h * .8, z, .01, .01, 3, c); solid(x, z, .5, .5, 3);
}
function pine(b, x, z, r) { const y = groundY(x, z), c = hex(0x3f5f3a), s = .8 + r() * .5; b.cyl(x, y, z, .2, .15, 1.2, 5, COL.pien); for (let i = 0; i < 3; i++) b.cyl(x, y + 1 + i * 1.5 * s, z, (1.9 - i * .5) * s, .05, 2.3 * s, 7, c, 0, false); solid(x, z, .5, .5, 3); }
function bench(b, x, z, along = 'x') { const w = along === 'x' ? 1.8 : .5, d = along === 'x' ? .5 : 1.8; b.box(x, .55, z, w, .08, d, COL.rdza); b.box(x, .12, z, w * .8, .43, d * .6, COL.ciemny); }

/** Blok z wielkiej plyty; wymiary sa wielokrotnoscia 3 m, zeby okna trafialy w siatke. */
function blok(b, x, z, w, d, fl, r, tag) {
  const c = BLOKI[Math.floor(r() * BLOKI.length)], p = PASKI[Math.floor(r() * PASKI.length)], h = fl * 3 + .6, y = .12, lx = w >= d;
  b.box(x, y, z, w, h, d, c, MAT.BLOK, COL.papa); b.box(x, y + h, z, w + .3, .5, d + .3, COL.beton, 0, COL.papa);
  const L = lx ? w : d; for (let k = -L / 2 + 7.5; k < L / 2 - 3; k += 15) {
    const ex = lx ? x + k : x, ez = lx ? z : z + k; b.box(ex, y, ez, lx ? 2.7 : d === L ? w + .36 : 2.7, h + 1.6, lx ? d + .36 : 2.7, p);
    b.box(ex, y + h + .5, ez, lx ? 3.6 : 5, 2, lx ? 5 : 3.6, COL.beton, 0, COL.papa);
    if (lx) { b.box(ex, y + 2.5, z + d / 2 + 1, 3.4, .25, 2.2, COL.beton); b.box(ex, y, z + d / 2 + .25, 1.8, 2.3, .2, COL.ciemny); } else { b.box(x + w / 2 + 1, y + 2.5, ez, 2.2, .25, 3.4, COL.beton); b.box(x + w / 2 + .25, y, ez, .2, 2.3, 1.8, COL.ciemny); }
  }
  // szczyt w kolorowy pas
  if (lx) { b.box(x - w / 2 - .02, y, z, .3, h, 3, p); b.box(x + w / 2 + .02, y, z, .3, h, 3, p); } else { b.box(x, y, z - d / 2 - .02, 3, h, .3, p); b.box(x, y, z + d / 2 + .02, 3, h, .3, p); }
  if (tag) { if (lx) putSign(b, sign(tag, '#f5f1e6', '#1c3f8f'), x - w / 2 + 3, y + h - 3.4, z + d / 2 + .06, 5, 1.2, 's'); else putSign(b, sign(tag, '#f5f1e6', '#1c3f8f'), x + w / 2 + .06, y + h - 3.4, z, 5, 1.2, 'e'); }
  solid(x, z, w, d, h + 1);
}
function kamienica(b, x, z, w, d, fl, r, along) {
  const c = KAM[Math.floor(r() * KAM.length)], h = fl * 3 + .3; b.box(x, .12, z, w, h, d, c, MAT.KAMIENICA, COL.papa);
  b.box(x, .12 + h, z, w + .5, .45, d + .5, c.map(v => v * 1.12)); if (r() < .75) b.gable(x, h + .55, z, w, d, 3 + r() * 1.4, r() < .6 ? COL.dachowka : COL.dach2, along, c, .15); else b.box(x - w / 4, h + .55, z, 1, 1.6, 1, COL.dachowka);
  b.box(x + (r() - .5) * w * .5, h + 1.2, z + (r() - .5) * d * .3, .9, 3, .9, COL.dachowka); solid(x, z, w, d, h + 3);
}
/** Kwartal kamienic dookola podworka. */
function kwartal(b, X, Z, r, gapN) {
  const D = 12, run = (n, fn) => { let k = 0; while (k < n) { let w = 12 + 3 * Math.floor(r() * 3); if (n - k - w < 12) w = n - k; fn(k, w); k += w; } };
  run(60, (k, w) => { if (k >= 21 && k < 36 && gapN) return; kamienica(b, X + 12 + k + w / 2, Z + 18, w, D, 3 + Math.floor(r() * 3), r, 'x'); });
  run(60, (k, w) => kamienica(b, X + 12 + k + w / 2, Z + 66, w, D, 3 + Math.floor(r() * 3), r, 'x'));
  run(36, (k, w) => kamienica(b, X + 18, Z + 24 + k + w / 2, D, w, 3 + Math.floor(r() * 2), r, 'z'));
  if (gapN) run(36, (k, w) => kamienica(b, X + 66, Z + 24 + k + w / 2, D, w, 3 + Math.floor(r() * 2), r, 'z'));
  else kamienica(b, X + 66, Z + 30, D, 12, 4, r, 'z');
}
function kiosk(b, x, z, dir, txt = 'ZAPIEKANKI', kind, wall = COL.zolty, roof = COL.czerwony, sg = '#c8302c') {
  b.box(x, .12, z, 4.2, 2.7, 2.6, wall); b.box(x, 2.82, z, 5, .25, 3.6, roof); const s = dir === 's' ? 1 : -1;
  b.box(x, 1.25, z + s * 1.32, 3.2, 1.1, .06, hex(0x2b3238), MAT.SZKLO); b.box(x, 1.12, z + s * 1.55, 3.4, .1, .5, COL.biel); putSign(b, sign(txt, sg, '#fff4d8'), x, 3.1, z + s * 1.75, 4.6, .8, dir); putSign(b, sign(txt, sg, '#fff4d8'), x, 3.1, z + s * 1.73, 4.6, .8, dir === 's' ? 'n' : 's');
  solid(x, z, 4.2, 2.6, 3); KIOSKI.push({ x, z: z + s * 2.6, kind });
}
function ground(b, X, Z, col, m) { b.flat(X + ROAD, Z + ROAD, X + PITCH - ROAD, Z + PITCH - ROAD, .12, COL.chodnik, MAT.KOSTKA); if (col) b.flat(X + WALK, Z + WALK, X + PITCH - WALK, Z + PITCH - WALK, .13, col, m); }

function block(b, i, j, t, r) {
  const X = i * PITCH, Z = j * PITCH, cx = X + 42, cz = Z + 42, G = COL.trawa;
  if (t === 'B') {
    ground(b, X, Z, G, MAT.TRAWA); const v = Math.floor(r() * 3), nr = 1 + Math.floor(r() * 80), ul = ['Kisielewskiego', 'Zagórska', 'Gwiezdna', 'Braci Mieroszewskich', 'Kosynierów'][Math.floor(r() * 5)];
    if (v === 0) { blok(b, cx, Z + 19.5, 60, 12, 10, r, ul + ' ' + nr); blok(b, cx, Z + 64.5, 45, 12, 4, r); }
    else if (v === 1) { blok(b, X + 19.5, cz, 12, 60, 11, r, ul + ' ' + nr); blok(b, X + 63, cz + 3, 12, 45, 5, r); }
    else { blok(b, X + 22.5, Z + 22.5, 18, 18, 15, r, ul + ' ' + nr); blok(b, X + 61.5, Z + 61.5, 18, 18, 15, r); blok(b, X + 58.5, Z + 21, 24, 12, 5, r); }
    const px = v === 1 ? X + 41 : cx, pz = v === 2 ? Z + 42 : v === 0 ? Z + 42 : cz; b.flat(px - 13, pz - 6, px + 13, pz + 6, .15, COL.asfalt, MAT.ASFALT); for (let k = 0; k < 4; k++) PARKING.push({ x: px - 9 + k * 6, z: pz, a: r() < .5 ? 0 : Math.PI });
    for (let k = 0; k < 7; k++) { const x = X + 14 + r() * 56, z = Z + (v === 1 ? 14 + r() * 56 : 30 + r() * 5 + (r() < .5 ? 18 : 0)); if (!SOL.all.some(s => x > s.x0 - 3 && x < s.x1 + 3 && z > s.z0 - 3 && z < s.z1 + 3) && Math.abs(x - px) + Math.abs(z - pz) > 16) tree(b, x, z, r); }
    b.box(px + 17, .12, pz, .12, 2, 4, COL.stal); // trzepak
  } else if (t === 'K') { ground(b, X, Z, COL.asfalt, MAT.ASFALT); kwartal(b, X, Z, r, r() < .5); tree(b, cx - 5, cz + 4, r); tree(b, cx - 8, cz - 7, r, .8); PARKING.push({ x: cx + 5, z: cz, a: 0 }, { x: cx + 9, z: cz + 1, a: Math.PI }); }
  else if (t === 'O') {
    ground(b, X, Z, COL.trawa2, MAT.TRAWA);
    for (const [dx, dz] of [[26, 26], [58, 26], [26, 58], [58, 58]]) {
      const c = KAM[Math.floor(r() * KAM.length)].map(v => v * .5 + .5), x = X + dx, z = Z + dz, al = r() < .5 ? 'x' : 'z'; b.box(x, .12, z, 12, 6.3, 9, c, MAT.KAMIENICA); b.gable(x, 6.4, z, 12, 9, 4, r() < .6 ? COL.dachowka : COL.dach2, al, c, .7); b.box(x + 3, 8, z + 1, .8, 3, .8, COL.rdza); solid(x, z, 12, 9, 10);
      b.box(x + (dx < 42 ? -9 : 9), .12, z, 5, 2.8, 6, COL.beton, 0, COL.papa); solid(x + (dx < 42 ? -9 : 9), z, 5, 6, 3); tree(b, x + (dx < 42 ? 10 : -10), z + 5, r, .8);
    }
    for (const s of [0, 1]) { b.box(cx, .12, Z + (s ? 71 : 13), 58, 1.1, .12, COL.biel.map(v => v * .8)); solid(cx, Z + (s ? 71 : 13), 58, .2, 1.2); }
  } else if (t === 'P') {
    ground(b, X, Z, G, MAT.TRAWA); b.flat(X + 11, cz - 2, X + 73, cz + 2, .16, COL.piach, MAT.KOSTKA); b.flat(cx - 2, Z + 11, cx + 2, Z + 73, .165, COL.piach, MAT.KOSTKA); b.disc(cx, .17, cz, 8, 8, 20, COL.kostka, MAT.KOSTKA);
    b.cyl(cx, .17, cz, 3.4, 3.4, .5, 16, COL.beton); b.disc(cx, .7, cz, 3, 3, 16, COL.woda, MAT.WODA); b.cyl(cx, .5, cz, .5, .3, 1.8, 8, COL.beton); solid(cx, cz, 5.6, 5.6, 1);
    for (let k = 0; k < 22; k++) { const x = X + 14 + r() * 56, z = Z + 14 + r() * 56; if (Math.abs(x - cx) > 5 && Math.abs(z - cz) > 5 && hyp(x - cx, z - cz) > 11) (r() < .8 ? tree : pine)(b, x, z, r, 1.1); }
    for (const s of [-1, 1]) { bench(b, cx + s * 9.5, cz - 3); bench(b, cx - 3, cz + s * 9.5, 'z'); } kiosk(b, cx + 14, Z + 13.6, 'n');
  } else if (t === 'T') { // Patelnia: plac przed dworcem
    ground(b, X, Z, COL.kostka, MAT.KOSTKA); b.disc(cx, .16, cz, 24, 24, 32, COL.beton, MAT.KOSTKA); b.disc(cx, .18, cz, 14, 14, 28, COL.kostka.map(v => v * .8), MAT.KOSTKA);
    b.cyl(cx, .18, cz, 6, 6, .5, 20, COL.beton); b.disc(cx, .72, cz, 5.4, 5.4, 20, COL.woda, MAT.WODA); solid(cx, cz, 10, 10, .9); for (let k = 0; k < 3; k++) b.cyl(cx + Math.sin(k * 2.1) * 2.5, .6, cz + Math.cos(k * 2.1) * 2.5, .5, .2, 1.4 + k * .7, 7, COL.stal);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + .4; tree(b, cx + Math.sin(a) * 26, cz + Math.cos(a) * 26, r); if (k % 2) bench(b, cx + Math.sin(a) * 18, cz + Math.cos(a) * 18); }
    kiosk(b, X + 20, Z + 66, 'n'); kiosk(b, X + 34, Z + 66, 'n', 'KEBAB'); b.box(X + 14, .12, cz, .3, 6, .3, COL.stal); putSign(b, sign('PATELNIA', '#1c3f8f', '#fff'), X + 14, 5, cz, 7, 1.3, 'w'); putSign(b, sign('PATELNIA', '#1c3f8f', '#fff'), X + 14.02, 5, cz, 7, 1.3, 'e');
    b.box(X + 66, .12, Z + 20, 12, 4.2, 9, COL.beton, MAT.KAMIENICA, COL.papa); solid(X + 66, Z + 20, 12, 9, 4.5); putSign(b, sign('PRZEJŚCIE PODZIEMNE', '#1c3f8f', '#fff'), X + 66, 3.3, Z + 24.6, 9, 1, 's');
  } else if (t === 'D') {
    ground(b, X, Z, COL.kostka, MAT.KOSTKA); const w = hex(0xeee4cd), z = Z + 25.5; // dworzec frontem na poludnie
    b.box(cx, .12, z, 54, 7, 12, w, MAT.KAMIENICA, COL.papa); b.box(cx, .12, z, 18, 10.5, 15, w, MAT.KAMIENICA, COL.papa); b.box(cx, 10.6, z, 19, .7, 16, w.map(v => v * .9)); b.gable(cx, 11.3, z, 18, 15, 3, COL.dach2, 'z', w, .5);
    for (const s of [-1, 1]) { b.box(cx + s * 24, 7.1, z, 6.6, .6, 13, w.map(v => v * .9)); } for (let k = -2; k <= 2; k++) b.cyl(cx + k * 3.6, .12, z + 9.6, .55, .45, 7.4, 8, COL.biel); b.box(cx, 7.5, z + 8.9, 18, .9, 3, w); b.box(cx, .12, z + 9.4, 20, .3, 5, COL.beton);
    putSign(b, sign('SOSNOWIEC GŁÓWNY', '#1c3f8f', '#ffffff', '900', true), cx, 7.62, z + 10.45, 15, .75, 's'); b.cyl(cx, 9, z + 7.4, 1.1, 1.1, 1.3, 16, COL.biel, MAT.LAMPA); solid(cx, z, 54, 12, 8); solid(cx, z, 18, 15, 13); for (let k = -2; k <= 2; k++) solid(cx + k * 3.6, z + 9.6, 1, 1, 7);
    b.box(cx, .12, Z + 15.2, 58, .75, 4.5, COL.beton, 0, COL.beton); // peron i sklad przy krawedzi
    b.box(cx, 4, Z + 15.2, 40, .25, 4, COL.stal); for (let k = -3; k <= 3; k++) b.box(cx + k * 6, .8, Z + 15.2, .25, 3.3, .25, COL.stal);
    for (let k = 0; k < 5; k++) PARKING.push({ x: X + 18 + k * 11.5, z: Z + 58, a: k % 2 ? 0 : Math.PI }); b.flat(X + 12, Z + 52, X + 72, Z + 64, .15, COL.asfalt, MAT.ASFALT); tree(b, X + 16, Z + 45, r); tree(b, X + 68, Z + 45, r); kiosk(b, X + 60, Z + 69.5, 's', 'OBWARZANKI');
  } else if (t === 'R') { // Modrzejowska: deptak miedzy kamienicami
    ground(b, X, Z, COL.kostka, MAT.KOSTKA); let k = 0; const N = ['LODY', 'KSIĘGARNIA', 'PIEKARNIA', 'ZEGARMISTRZ', 'OBUWIE', 'APTEKA', 'BAR MLECZNY', 'LOMBARD']; let q = 0;
    while (k < 60) { const w = 60 - k < 24 ? 60 - k : 12 + 3 * Math.floor(r() * 2); for (const s of [0, 1]) { const z = Z + (s ? 61.5 : 22.5); kamienica(b, X + 12 + k + w / 2, z, w, 18, 3 + Math.floor(r() * 3), r, 'x'); const c = ['#7d2030', '#1f5a4a', '#23436e', '#8a5a1c'][q % 4]; putSign(b, sign(N[q++ % 8], c, '#fff'), X + 12 + k + w / 2, 2.55, z + (s ? -9.08 : 9.08), 6, .75, s ? 'n' : 's'); } k += w; }
    for (let n = 0; n < 5; n++) { tree(b, X + 18 + n * 12, cz + (n % 2 ? 2.6 : -2.6), r, .7); if (n < 4) bench(b, X + 24 + n * 12, cz); }
  } else if (t === 'W') {
    ground(b, X, Z, COL.piach, MAT.TRAWA); const p = PONDS.find(p => p.x === cx && p.z === cz); b.disc(cx, .15, cz, p.rx * 1.0, p.rz * 1.0, 36, COL.woda, MAT.WODA);
    for (let k = 0; k < 10; k++) { const a = r() * TAU; tree(b, cx + Math.sin(a) * 31, cz + Math.cos(a) * 30, r); } b.box(cx + 20, .05, cz, 14, .25, 2.4, COL.rdza); putSign(b, sign('STAWIKI – KĄPIELISKO', '#1d6f7a', '#fff'), cx, 2.2, Z + 12, 8, 1.1, 'n'); b.box(cx, .12, Z + 12.2, .25, 3.2, .25, COL.pien); if (j === 5) kiosk(b, X + 64, Z + 14, 'n', 'LODY I GOFRY');
  } else if (t === 'H') {
    b.flat(X + ROAD, Z + ROAD, X + PITCH - ROAD, Z + PITCH - ROAD, .1, COL.chodnik, MAT.KOSTKA); const n = 20, s = 62 / n, y = (x, z) => .12 + hillH(x, z);
    for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) { const x0 = X + 11 + a * s, z0 = Z + 11 + c * s, x1 = x0 + s, z1 = z0 + s, lane = Math.abs(x0 + s / 2 - cx) < 9 && z0 > cz; b.quad([x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0], [x0, y(x0, z0), z0], lane ? hex(0xdfe7ea) : G, MAT.TRAWA); }
    for (let k = 0; k < 5; k++) { const z = Z + 69 - k * 8, yy = y(cx + 13, z); b.box(cx + 13, yy, z, .35, 5, .35, COL.stal); b.box(cx + 13, yy + 4.8, z, 2.4, .2, .3, COL.stal); }
    putSign(b, sign('GÓRKA ŚRODULSKA', '#0f4d6e', '#fff'), cx - 13, 2.4, Z + 72, 9, 1.2, 's'); b.box(cx - 13, .12, Z + 71.8, .3, 3.4, .3, COL.pien); b.box(cx + 21, .12, Z + 67, 9, 3.4, 6, COL.rdza, 0, COL.dachowka); solid(cx + 21, Z + 67, 9, 6, 3.6);
    for (let k = 0; k < 14; k++) { const x = X + 13 + r() * 58, z = Z + 13 + r() * 58; if (Math.abs(x - cx) > 15 || z < cz - 10) pine(b, x, z, r); }
  } else if (t === 'S') {
    ground(b, X, Z, COL.beton, MAT.KOSTKA); b.flat(cx - 17, cz - 26, cx + 17, cz + 26, .16, hex(0x5f9440), MAT.TRAWA); const L = COL.biel;
    for (const s of [-1, 1]) { b.box(cx + s * 15, .16, cz, .15, .03, 48, L); b.box(cx, .16, cz + s * 24, 30, .03, .15, L); b.box(cx - 2.6, .16, cz + s * 24, .12, 1.8, .12, L); b.box(cx + 2.6, .16, cz + s * 24, .12, 1.8, .12, L); b.box(cx, 1.9, cz + s * 24, 5.3, .12, .12, L); }
    b.box(cx, .16, cz, 30, .03, .15, L); const red = [hex(0xb7282e), hex(0xeeeeee), hex(0x2a7a4b)];
    for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) b.box(cx + s * (20.5 + k * 1.5), .12, cz, 1.5, .7 + k * .75, 50, red[k % 3], 0, red[k % 3]); solid(cx + s * 24.2, cz, 9, 50, 5); b.box(cx + s * 26, 7.6, cz, 8, .3, 50, COL.stal); for (let k = -2; k <= 2; k++) b.box(cx + s * 29.4, .12, cz + k * 12, .4, 7.6, .4, COL.stal); }
    for (const s of [-1, 1]) for (const q of [-1, 1]) { b.box(cx + s * 18.6, .12, cz + q * 30, .5, 17, .5, COL.stal); b.box(cx + s * 18.6, 16, cz + q * 29.9, 4, 2, .5, [1, 1, .92], MAT.LAMPA); solid(cx + s * 18.6, cz + q * 30, .8, .8, 17); }
    putSign(b, sign('STADION LUDOWY', '#b7282e', '#fff', '900', true), cx - 31, 5, cz, 22, 1.8, 'w'); b.box(cx - 30.7, .12, cz, .3, 7, 24, COL.beton);
  } else if (t === 'C') {
    ground(b, X, Z, G, MAT.TRAWA); const c = hex(0xa65a40), z = cz; b.box(cx + 4, .12, z, 36, 13, 15, c, 0); b.gable(cx + 4, 13.1, z, 36, 15, 8, COL.dach2, 'x', c, .4); b.cyl(cx + 22, .12, z, 7.4, 7.4, 12, 8, c); b.cyl(cx + 22, 12.1, z, 7.8, .1, 7, 8, COL.dach2);
    for (const s of [-1, 1]) { b.box(cx - 15, .12, z + s * 6, 7, 24, 7, c); b.cyl(cx - 15, 24.1, z + s * 6, 5, .1, 13, 4, hex(0x3f6b5e)); b.box(cx - 18.55, 17, z + s * 6, .2, 4, 2, COL.ciemny, MAT.SZKLO); solid(cx - 15, z + s * 6, 7, 7, 30); for (let k = 0; k < 5; k++) b.box(cx - 8 + k * 6.4, 4, z + s * 7.55, 1.8, 6, .2, hex(0x3a5876), MAT.SZKLO); }
    b.box(cx - 18.55, .12, z, .2, 5, 3.4, COL.pien); solid(cx + 4, z, 36, 15, 18); solid(cx + 22, z, 13, 13, 12); b.flat(X + 11, z - 4, cx - 19, z + 4, .16, COL.kostka, MAT.KOSTKA); for (let k = 0; k < 10; k++) tree(b, X + 14 + k * 6, Z + (k % 2 ? 15 : 69), r);
  } else if (t === 'Z') {
    ground(b, X, Z, G, MAT.TRAWA); const c = hex(0xe8cf92), k = (x, z, w, d, al) => { b.box(x, .12, z, w, 9.3, d, c, MAT.KAMIENICA); b.gable(x, 9.4, z, w, d, 4.5, COL.dachowka, al, c, .6); solid(x, z, w, d, 12); };
    k(cx, Z + 25.5, 42, 9, 'x'); k(X + 25.5, cz + 3, 9, 27, 'z'); k(X + 58.5, cz + 3, 9, 27, 'z'); for (const s of [-1, 1]) { b.cyl(cx + s * 21, .12, Z + 25.5, 4.6, 4.6, 12.5, 12, c); b.cyl(cx + s * 21, 12.6, Z + 25.5, 5.2, .1, 6, 12, COL.dachowka); solid(cx + s * 21, Z + 25.5, 8, 8, 14); }
    b.flat(cx - 12, Z + 30, cx + 12, Z + 73, .16, COL.kostka, MAT.KOSTKA); putSign(b, sign('ZAMEK SIELECKI', '#5b2a1c', '#f7e6bf'), cx, 1.2, Z + 71.4, 8, 1.1, 's'); b.box(cx, .12, Z + 71.2, .25, 1.6, .25, COL.pien); for (let q = 0; q < 8; q++) tree(b, X + (q % 2 ? 14.5 : 70), Z + 17 + q * 7, r, 1.1);
  } else if (t === 'E') {
    ground(b, X, Z, G, MAT.TRAWA); const g = hex(0x7fb0a6), gl = (x, z, w, d, h, al) => { b.box(x, .12, z, w, 1, d, COL.beton); b.box(x, 1.12, z, w - .4, h, d - .4, g, MAT.SZKLO); b.gable(x, 1.1 + h, z, w, d, h * .55, g, al, g, .2); solid(x, z, w, d, h * 1.5); for (let k = -w / 2 + 3; k < w / 2; k += 3) for (const s of [-1, 1]) b.box(x + k, 1.1, z + s * (d / 2 - .15), .18, h, .18, COL.biel); };
    gl(cx, cz - 6, 45, 18, 8, 'x'); gl(cx - 12, cz + 13, 18, 15, 5, 'z'); b.box(cx + 10, .12, cz + 9, 12, 5, 9, COL.biel, MAT.KAMIENICA, COL.papa); solid(cx + 10, cz + 9, 12, 9, 5); putSign(b, sign('EGZOTARIUM', '#1f6b3a', '#fff3c4'), cx + 10, 4.2, cz + 13.6, 9, 1.2, 's');
    for (let k = 0; k < 6; k++) { const x = X + 16 + k * 10.4, z = Z + 68; b.cyl(x, .12, z, .25, .16, 5, 6, COL.pien); for (let q = 0; q < 6; q++) { const a = q / 6 * TAU; b.tri([x, 5.2, z], [x + Math.sin(a) * 2.6, 4.3, z + Math.cos(a) * 2.6], [x + Math.sin(a + .5) * 1.4, 5.3, z + Math.cos(a + .5) * 1.4], LISCIE[1]); b.tri([x + Math.sin(a + .5) * 1.4, 5.3, z + Math.cos(a + .5) * 1.4], [x + Math.sin(a) * 2.6, 4.3, z + Math.cos(a) * 2.6], [x, 5.2, z], LISCIE[2]); } solid(x, z, .5, .5, 4); }
  } else if (t === 'M') {
    ground(b, X, Z, hex(0x6b665f), MAT.TRAWA); const brick = hex(0x9a4a36);
    if (j === 6) { // wieza szybowa
      const S = hex(0x9b3b2e), beam = (x0, y0, z0, x1, y1, z1, w = .5) => { b.quad([x0 - w, y0, z0], [x0 + w, y0, z0], [x1 + w, y1, z1], [x1 - w, y1, z1], S); b.quad([x0 + w, y0, z0 - w], [x0 - w, y0, z0 - w], [x1 - w, y1, z1 - w], [x1 + w, y1, z1 - w], S); b.quad([x0 + w, y0, z0], [x0 + w, y0, z0 - w], [x1 + w, y1, z1 - w], [x1 + w, y1, z1], S); b.quad([x0 - w, y0, z0 - w], [x0 - w, y0, z0], [x1 - w, y1, z1], [x1 - w, y1, z1 - w], S); };
      for (const s of [-1, 1]) { beam(cx + s * 4, .1, cz - 4, cx + s * 2.5, 34, cz - 1); beam(cx + s * 4, .1, cz + 4, cx + s * 2.5, 34, cz + 1.5); beam(cx + s * 6, .1, cz + 24, cx + s * 2.5, 33, cz + 1.8, .7); solid(cx + s * 4, cz - 4, 1.2, 1.2, 30); solid(cx + s * 4, cz + 4, 1.2, 1.2, 30); solid(cx + s * 6, cz + 24, 1.6, 1.6, 8); }
      for (let k = 1; k < 7; k++) b.box(cx, k * 4.8, cz, 7.6 - k * .4, .35, 7.4 - k * .75, S); b.box(cx, 34, cz + .5, 8, .5, 6, COL.stal);
      for (const s of [-1, 1]) { const x = cx + s * 1.8, y = 37.3, z = cz + .6, R = 3; for (let q = 0; q < 20; q++) { const a = q / 20 * TAU, c = (q + 1) / 20 * TAU, p = (t, R, dx) => [x + dx, y + Math.cos(t) * R, z + Math.sin(t) * R]; for (const [dx, f] of [[.2, 1], [-.2, 0]]) { const u = [p(a, R, dx), p(c, R, dx), p(c, R * .82, dx), p(a, R * .82, dx)]; b.quad(...(f ? u : u.reverse()), COL.ciemny); } b.quad(p(a, R, -.2), p(c, R, -.2), p(c, R, .2), p(a, R, .2), COL.ciemny); if (q % 4 === 0) { b.tri(p(a, R * .85, .1), p(a + .12, 0, .1), p(a + .1, R * .85, .1), COL.stal); b.tri(p(a, R * .85, -.1), p(a + .1, R * .85, -.1), p(a + .12, 0, -.1), COL.stal); } } }
      b.box(X + 24, .12, Z + 24, 21, 9, 15, brick, MAT.KAMIENICA, COL.papa); solid(X + 24, Z + 24, 21, 15, 9.5); b.cyl(X + 68, .12, Z + 18, 1.8, 1.1, 26, 10, brick); b.cyl(X + 68, 22, Z + 18, 1.36, 1.3, 2, 10, COL.biel); solid(X + 68, Z + 18, 3, 3, 26); putSign(b, sign('KWK SOSNOWIEC', '#1a1a1a', '#f2b53a', '900', true), X + 24, 7, Z + 31.6, 16, 1.4, 's');
      b.box(X + 22, .12, Z + 60, 15, 6, 12, COL.stal, 0, COL.rdza); solid(X + 22, Z + 60, 15, 12, 6);
    } else { b.cyl(cx + 6, .12, cz - 4, 22, 4, 15, 14, hex(0x4a4643), MAT.TRAWA); solid(cx + 6, cz - 4, 32, 32, 10); b.box(X + 22, .12, Z + 66, 18, 5, 9, brick, MAT.KAMIENICA, COL.papa); solid(X + 22, Z + 66, 18, 9, 5); }
    for (let k = 0; k < 6; k++) { const x = X + 52 + (k % 3) * 6.6, z = Z + 66 + (k > 2 ? -3.4 : 0); b.box(x, .12, z, 6, 2.6, 2.5, PASKI[k]); solid(x, z, 6, 2.5, 2.7); }
  } else if (t === 'G') {
    ground(b, X, Z, COL.asfalt, MAT.ASFALT); b.box(cx, .12, Z + 25.5, 57, 11, 27, hex(0xd8d4cc), 0, COL.papa); b.box(cx, .2, Z + 39.2, 39, 6, .6, hex(0x41606c), MAT.SZKLO); b.box(cx, 6.3, Z + 40, 42, .8, 3, COL.czerwony); solid(cx, Z + 25.5, 57, 27.6, 11.5); putSign(b, sign('GALERIA ZAGŁĘBIE', '#c8302c', '#ffffff', '900', true), cx, 8, Z + 39.1, 30, 2.6, 's');
    for (let k = 0; k < 8; k++) { b.box(X + 17 + k * 7, .13, Z + 60, .12, .03, 10, COL.biel); if (k < 7) PARKING.push({ x: X + 20.5 + k * 7, z: Z + 60, a: r() < .5 ? 0 : Math.PI }); }
  } else if (t === 'U' || t === 'L' || t === 'F' || t === 'X') {
    ground(b, X, Z, t === 'F' ? G : COL.asfalt, t === 'F' ? MAT.TRAWA : MAT.ASFALT);
    if (t === 'U') { const c = hex(0xc9c2ae); b.box(cx - 6, .12, Z + 22.5, 36, 6, 15, c, 0, COL.rdza); solid(cx - 6, Z + 22.5, 36, 15, 6); for (let k = 0; k < 3; k++) { b.box(cx - 17 + k * 11, .12, Z + 30.1, 7, 4, .2, [.2, .35, .5]); } putSign(b, sign('AUTO-NAPRAWA „U ZDZICHA”', '#f2b53a', '#1a1a1a', '900', true), cx - 6, 4.5, Z + 30.2, 24, 1.3, 's'); for (let k = 0; k < 5; k++) b.cyl(X + 66, .12 + k * .35, Z + 20 + (k % 2) * .1, .6, .6, .33, 10, COL.ciemny); kwartalMur(b, X, Z); blok(b, cx, Z + 66, 48, 9, 4, r); PARKING.push({ x: cx + 22, z: Z + 36, a: .4 }); }
    if (t === 'L') { b.box(cx, .12, Z + 21, 24, 5.4, 15, COL.biel, 0, COL.papa); solid(cx, Z + 21, 24, 15, 6); b.box(cx, .12, Z + 28.6, 8, 4.2, .2, hex(0x202428)); putSign(b, sign('LAKIERNIA', '#1d7f86', '#fff', '900', true), cx, 4.4, Z + 28.7, 14, .9, 's'); PASKI.forEach((p, k) => b.box(cx - 11 + k * 1.1 + (k > 2 ? 15 : 0), .12, Z + 28.6, 1, 4.2, .15, p)); b.disc(cx, .16, Z + 38, 6, 6, 20, COL.zolty, MAT.KOSTKA); b.disc(cx, .17, Z + 38, 5.2, 5.2, 20, COL.asfalt, MAT.ASFALT); blok(b, cx, Z + 65, 60, 12, 5, r); }
    if (t === 'F') { const c = hex(0xf0eee8); b.box(cx, .12, Z + 25.5, 48, 15, 15, c, MAT.BLOK, COL.papa); b.box(cx, .12, Z + 40.5, 15, 9, 15, c, MAT.BLOK, COL.papa); solid(cx, Z + 25.5, 48, 15, 16); solid(cx, Z + 40.5, 15, 15, 9); b.box(cx, 10, Z + 48.2, 1, 3.4, .3, hex(0x2f9e5b), MAT.SWIECI); b.box(cx, 11.2, Z + 48.2, 3.4, 1, .3, hex(0x2f9e5b), MAT.SWIECI); putSign(b, sign('SZPITAL MIEJSKI', '#2f9e5b', '#fff'), cx, 7.4, Z + 48.1, 11, 1.3, 's'); b.flat(cx - 5, Z + 48, cx + 5, Z + 73, .16, COL.asfalt, MAT.ASFALT); for (let k = 0; k < 8; k++) tree(b, X + 14 + (k % 4) * 6 + (k > 3 ? 37 : 0), Z + 58 + (k % 2) * 8, r); }
    if (t === 'X') { b.box(cx, .12, Z + 25.5, 39, 12, 15, hex(0xc4ccd4), MAT.BLOK, COL.papa); b.box(cx, 3.2, Z + 33.4, 20, 1.6, .5, hex(0x1b3f94)); putSign(b, sign('POLICJA', '#1b3f94', '#fff', '900', true), cx, 3.3, Z + 33.7, 12, 1.4, 's'); solid(cx, Z + 25.5, 39, 15, 12); for (let k = 0; k < 4; k++) PARKING.push({ x: X + 22 + k * 11, z: Z + 48, a: Math.PI, t: 'policja' }); blok(b, cx, Z + 66, 45, 9, 4, r); }
  }
}
function kwartalMur(b, X, Z) { for (const s of [0, 1]) { b.box(X + (s ? 72 : 12), .12, Z + 30, .3, 2.2, 30, COL.beton); solid(X + (s ? 72 : 12), Z + 30, .4, 30, 2.4); } }

function buildWorld() {
  makeSigns(); const r = rng(41200); // kod pocztowy centrum: 41-200
  for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) { const b = new Builder(); block(b, i, j, PLAN[j][i], r); E3.chunk(b); }
  // ulice
  for (let j = 0; j <= NB; j++) for (let i = 0; i <= NB; i++) {
    const b = new Builder(), x = i * PITCH, z = j * PITCH, A = COL.asfalt, W = COL.biel.map(v => v * .92); b.flat(x - 7, z - 7, x + 7, z + 7, .02, A, MAT.ASFALT);
    if (i < NB) {
      b.flat(x + 7, z - 7, x + PITCH - 7, z + 7, .02, A, MAT.ASFALT); for (let k = 13; k < 70; k += 6) b.flat(x + k, z - .09, x + k + 3, z + .09, .035, W);
      for (const s of [0, 1]) { for (let k = -5; k < 6; k += 2) b.flat(x + (s ? PITCH - 11 : 8), z + k, x + (s ? PITCH - 8 : 11), z + k + 1, .035, W); b.flat(x + (s ? PITCH - 12.4 : 11.9), z + (s ? .2 : -6.6), x + (s ? PITCH - 11.9 : 12.4), z + (s ? 6.6 : -.2), .035, W); }
      for (let m = 0; m < 3; m++) lamp(b, x + 14 + m * 28, z + (m % 2 ? 7.6 : -7.6), m % 2 ? 0 : Math.PI);
    }
    if (j < NB) {
      b.flat(x - 7, z + 7, x + 7, z + PITCH - 7, .02, A, MAT.ASFALT); for (let k = 13; k < 70; k += 6) b.flat(x - .09, z + k, x + .09, z + k + 3, .035, W);
      for (const s of [0, 1]) { for (let k = -5; k < 6; k += 2) b.flat(x + k, z + (s ? PITCH - 11 : 8), x + k + 1, z + (s ? PITCH - 8 : 11), .035, W); b.flat(x + (s ? -6.6 : .2), z + (s ? PITCH - 12.4 : 11.9), x + (s ? -.2 : 6.6), z + (s ? PITCH - 11.9 : 12.4), .035, W); }
      for (let m = 0; m < 3; m++) lamp(b, x + (m % 2 ? 7.6 : -7.6), z + 14 + m * 28, m % 2 ? Math.PI / 2 : -Math.PI / 2);
    }
    E3.chunk(b);
  }
  tramTrack(); outskirts(r); bridges(r);
  // auta zaparkowane przy kraweznikach
  for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) for (let k = 0; k < 2; k++) if (r() < .62) {
    const s = 20 + Math.floor(r() * 7) * 6.5; if (r() < .5) PARKING.push({ x: i * PITCH + s, z: j * PITCH + 5.9, a: -Math.PI / 2 }); else PARKING.push({ x: i * PITCH + 5.9, z: j * PITCH + s, a: Math.PI });
  }
  extras(r); hideTapes(); E3.atlas(SIGN.canvas);
}
function lamp(b, x, z, a) { const s = Math.sin(a), c = Math.cos(a), dx = -s, dz = -c; b.cyl(x, .1, z, .11, .07, 6.4, 5, COL.stal, 0, false); b.box(x + dx * .9, 6.4, z + dz * .9, Math.abs(dx) * 1.9 + .12, .1, Math.abs(dz) * 1.9 + .12, COL.stal); b.box(x + dx * 1.8, 6.24, z + dz * 1.8, .35 + Math.abs(dx) * .5, .16, .35 + Math.abs(dz) * .5, [1, .86, .6], MAT.LAMPA, COL.stal, 0, true); LAMPS.push({ x, z }); }

// Petla tramwajowa po ulicach 1 i 5
const TRAM = { a: PITCH, b: PITCH * 5, len: 0 };
function tramTrack() {
  const b = new Builder(), S = COL.stal.map(v => v * 1.15), { a, b: e } = TRAM; TRAM.len = (e - a) * 4;
  for (const o of [-.75, .75]) for (const k of [a, e]) { b.flat(a, k + o - .06, e, k + o + .06, .045, S); b.flat(k + o - .06, a, k + o + .06, e, .045, S); } E3.chunk(b);
}
function tramAt(s) {
  const L = TRAM.b - TRAM.a, q = mod(s, TRAM.len), k = Math.floor(q / L), t = q - k * L, { a, b } = TRAM;
  return [[a + t, a, Math.PI / 2], [b, a + t, 0], [b - t, b, -Math.PI / 2], [a, b - t, Math.PI]][k];
}

function outskirts(r) {
  const b = new Builder(), g = COL.trawa, Y = .06; b.flat(CITY + 7, -200, CITY + 220, CITY + 200, Y, g, MAT.TRAWA); b.flat(-11, -200, CITY + 7, -7, Y, g, MAT.TRAWA); b.flat(-11, CITY + 7, CITY + 7, CITY + 200, Y, g, MAT.TRAWA); b.flat(-20, -200, -7, CITY + 200, Y - .01, g, MAT.TRAWA); b.flat(-420, -200, -80, CITY + 200, Y, g, MAT.TRAWA); E3.chunk(b);
  for (let k = 0; k < 11; k++) { // sciana lasu dookola
    const c = new Builder(), d = new Builder(), e = new Builder();
    for (let n = 0; n < 11; n++) { const p = -30 + k * 68 + n * 6.4; (r() < .5 ? tree : pine)(c, CITY + 27 + r() * 16, p, r, 1.5); (r() < .5 ? tree : pine)(d, p, -28 - r() * 16, r, 1.5); (r() < .5 ? tree : pine)(e, p, CITY + 27 + r() * 16, r, 1.5); } E3.chunk(c); E3.chunk(d); E3.chunk(e);
  }
  // nasyp S86 z ekranami na wschodzie i haldy na horyzoncie
  const h = new Builder(); for (let k = 0; k < 9; k++) { const x = CITY + 120 + r() * 80, z = k * 95 - 60; h.cyl(x, 0, z, 60 + r() * 40, 8, 22 + r() * 26, 12, hex(0x6d7d55), MAT.TRAWA); h.cyl(k * 90, 0, -170, 70, 10, 16 + r() * 22, 12, hex(0x6d7d55), MAT.TRAWA); h.cyl(k * 90, 0, CITY + 175, 70, 10, 16 + r() * 22, 12, hex(0x667654), MAT.TRAWA); } for (let k = 0; k < 7; k++) h.cyl(-330, 0, k * 130 - 40, 80, 12, 24 + r() * 26, 12, hex(0x667654), MAT.TRAWA);
  h.cyl(-300, 0, 120, 7, 4, 90, 12, COL.biel); h.cyl(-300, 66, 120, 5.1, 4.9, 6, 12, COL.czerwony); h.cyl(-300, 82, 120, 4.4, 4.2, 5, 12, COL.czerwony); E3.chunk(h);
}
function bridges(r) {
  const b = new Builder(), w = COL.woda, G = COL.trawa2; b.flat(-73, -200, -27, CITY + 200, -2.6, w, MAT.WODA);
  for (const [a, c] of [[-200, BRIDGES[0] * PITCH - 9.2], [BRIDGES[0] * PITCH + 9.2, BRIDGES[1] * PITCH - 9.2], [BRIDGES[1] * PITCH + 9.2, CITY + 200]]) { b.quad([-28, -4.2, c], [-20, .05, c], [-20, .05, a], [-28, -4.2, a], G, MAT.TRAWA); b.quad([-80, .05, c], [-72, -4.2, c], [-72, -4.2, a], [-80, .05, a], G, MAT.TRAWA); }
  for (const k of BRIDGES) {
    const z = k * PITCH; b.flat(-170, z - 7, -7, z + 7, .025, COL.asfalt, MAT.ASFALT); for (let x = -165; x < -12; x += 6) b.flat(x, z - .09, x + 3, z + .09, .04, COL.biel);
    for (const s of [-1, 1]) { b.box(-50, -1.2, z + s * 8.1, 62, 1.35, 2.4, COL.beton); b.box(-50, .12, z + s * 9.2, 62, 1.1, .15, hex(0x2f6fb0)); solid(-50, z + s * 9.25, 62, .4, 1.3); for (const x of [-62, -38]) b.box(x, -4.2, z + s * 5, 2, 4, 3, COL.beton); b.flat(-170, z + s * 9 - 2, -81, z + s * 9 + 2, .09, COL.chodnik, MAT.KOSTKA); b.flat(-19, z + s * 9 - 2, -7, z + s * 9 + 2, .09, COL.chodnik, MAT.KOSTKA); }
    for (const [x, t, d] of [[-84, 'MYSŁOWICE', 'e'], [-15, 'SOSNOWIEC', 'w']]) { b.box(x, .1, z + 9.6, .15, 3.6, .15, COL.stal); putSign(b, sign(t, '#1f7a3f', '#fff'), x + (d === 'e' ? .1 : -.1), 2.5, z + 9.6, 4.4, 1.1, d); putSign(b, sign(t === 'MYSŁOWICE' ? 'SOSNOWIEC' : 'MYSŁOWICE', '#1f7a3f', '#fff'), x + (d === 'e' ? -.1 : .1), 2.5, z + 9.6, 4.4, 1.1, d === 'e' ? 'w' : 'e'); }
  }
  b.flat(-125, 259, -111, 497, .025, COL.asfalt, MAT.ASFALT); E3.chunk(b); const m = new Builder(); [[-145, 300, 12, 45, 8], [-94, 330, 12, 45, 5], [-145, 380, 12, 48, 11], [-94, 420, 12, 36, 5], [-145, 455, 12, 39, 5]].forEach(q => blok(m, q[0] - .5, q[1], q[2], q[3], q[4], r)); E3.chunk(m);
  const n = new Builder(); for (let k = 0; k < 60; k++) { const x = -86 - r() * 78, z = -24 + r() * 720; if (!onBridge(z - 8) && !onBridge(z + 8) && !onBridge(z) && (z < 235 || z > 515)) tree(n, x, z, r, 1.3); } E3.chunk(n);
  for (let k = 0; k < 11; k++) solid(-170, k * 70, 2, 70, 4);
}
/** Wersja 1.1: sklepy z bronia, bank, ciuchy i ladowiska. */
function extras(r) {
  const P = PLACE, b = new Builder(), shop = (x, z) => kiosk(b, x, z, 's', 'MILITARIA', 'bron', hex(0x3c4632), hex(0x23281e), '#2f3a22'); shop(P.dworzec.x - 18, P.dworzec.z + 27.5); shop(P.galeria.x + 24, P.galeria.z + 30); shop(P.stadion.x - 10, P.stadion.z + 30.5); kiosk(b, P.modrzejowska.x + 30, P.modrzejowska.z + 1, 's', 'CIUCHY Z BAZARU', 'ciuchy', hex(0x7fa6b8), hex(0x2b4a66), '#5b2a6b');
  const x = P.patelnia.x - 22, z = P.patelnia.z - 18, c = hex(0xd9cfb8); b.box(x, .12, z, 15, 7.5, 9, c, MAT.KAMIENICA, COL.papa); b.box(x, 6.6, z + 5.2, 16, 1.2, 2.4, c.map(v => v * .9)); for (let k = -2; k <= 2; k++) b.cyl(x + k * 3.4, .12, z + 5.7, .4, .34, 6.5, 8, COL.biel); b.box(x, .12, z + 4.6, 2.6, 3.4, .2, hex(0x2b3238), MAT.SZKLO); putSign(b, sign('BANK ZAGŁĘBIOWSKI', '#0f3d2e', '#f5e3a1', '900', true), x, 7.2, z + 6.45, 13, 1, 's'); solid(x, z, 15, 9, 8); BANK_AT.x = x; BANK_AT.z = z + 8.5;
  for (const [px, pz, a] of [[P.kopalnia.x + 20, P.kopalnia.z - 6, 0], [P.komisariat.x - 27, P.komisariat.z + 1, 0]]) { b.disc(px, .16, pz, 5.6, 5.6, 24, COL.zolty, MAT.KOSTKA); b.disc(px, .18, pz, 5, 5, 24, COL.asfalt, MAT.ASFALT); for (const s of [-1, 1]) b.box(px + s * 1.3, .185, pz, .5, .02, 4, COL.biel); b.box(px, .185, pz, 2.6, .02, .5, COL.biel); PARKING.push({ x: px, z: pz, a, t: 'heli', pd: px < P.kopalnia.x }); }
  PARKING.push({ x: P.dworzec.x - 24, z: P.dworzec.z + 8, a: .6, t: 'moto' }, { x: P.galeria.x - 27, z: P.galeria.z + 26, a: 1.57, t: 'moto' }, { x: P.gorka.x + 26, z: P.gorka.z + 34, a: 1.57, t: 'moto' }); E3.chunk(b);
}
const BANK_AT = { x: 0, z: 0 };
/** 20 kaset z disco polo poukrywanych po miescie. */
function hideTapes() {
  const P = PLACE, c = (p, dx, dz, up = 0) => ({ x: p.x + dx, z: p.z + dz, up });
  KASETY.push(c(P.gorka, 0, 0), c(P.dworzec, 25, 0), c(P.patelnia, 0, 22), c(P.modrzejowska, 0, 2), c(P.zamek, 0, 8), c(P.egzotarium, 25, 25), c(P.warsztat, 24, -26), c(P.lakiernia, -24, -20), c(P.galeria, -28, 26), c(P.kopalnia, 0, 12), c(P.stadion, 0, 0), c(P.kosciol, 28, 24), c(P.szpital, -27, 22), c(P.komisariat, 24, -26), c(PONDS[0], 0, 0), { x: -50, z: 252, up: 0 }, { x: -160, z: 504, up: 0 }, { x: -118, z: 380, up: 0 }, { x: CITY - 2, z: CITY - 2, up: 0 }, { x: 3 * PITCH + 42, z: 7 * PITCH + 60, up: 0 });
}

// ---------- mapa ----------
const MAP = { s: 1.4, ox: 178, oz: 30 };
function drawMap() {
  const c = document.createElement('canvas'), s = MAP.s; c.width = (CITY + 178 + 36) * s; c.height = (CITY + 62) * s; const g = c.getContext('2d'), X = x => (x + MAP.ox) * s, Z = z => (z + MAP.oz) * s, R = (x, z, w, h, f) => { g.fillStyle = f; g.fillRect(X(x), Z(z), w * s, h * s); };
  R(-178, -30, 2000, 2000, '#3c4a36'); R(-74, -30, 48, 900, '#2f6473'); const T = { P: '#55713f', W: '#c9b684', H: '#64803f', O: '#5d6b48', B: '#56624a', S: '#77736b', M: '#4b4742', G: '#6a6660', C: '#55713f', Z: '#55713f', E: '#55713f', F: '#55713f' };
  for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) R(i * PITCH + 7, j * PITCH + 7, 70, 70, T[PLAN[j][i]] || '#69645b');
  for (const p of PONDS) { g.fillStyle = '#2f6473'; g.beginPath(); g.ellipse(X(p.x), Z(p.z), p.rx * s, p.rz * s, 0, 0, TAU); g.fill(); }
  for (const o of SOL.all) if (o.h > 2.6 && o.x1 - o.x0 > 4) R(o.x0, o.z0, o.x1 - o.x0, o.z1 - o.z0, '#8d877a');
  for (let k = 0; k <= NB; k++) { R(k * PITCH - 7, -7, 14, CITY + 14, '#c9c6bd'); R(-7, k * PITCH - 7, CITY + 14, 14, '#c9c6bd'); } for (const k of BRIDGES) R(-170, k * PITCH - 7, 165, 14, '#c9c6bd'); R(-125, 252, 14, 252, '#c9c6bd');
  g.strokeStyle = '#a3493b'; g.lineWidth = 1.5; g.strokeRect(X(TRAM.a), Z(TRAM.a), (TRAM.b - TRAM.a) * s, (TRAM.b - TRAM.a) * s);
  return c;
}

/** Trasa po skrzyzowaniach: lista punktow od a do b. */
function route(ax, az, bx, bz) {
  const n = v => clamp(Math.round(v / PITCH), 0, NB), out = []; let i = n(ax), j = n(az), ti = n(bx), tj = n(bz);
  const west = (x, z) => x < -15 ? BRIDGES.reduce((p, k) => Math.abs(k * PITCH - z) < Math.abs(p * PITCH - z) ? k : p) : -1, wa = west(ax, az), wb = west(bx, bz);
  if (wa >= 0 && wb >= 0) return ax > -108 && Math.abs(az - bz) > 12 ? [[-118, wa * PITCH], [-118, bz], [bx, bz]] : [[bx, bz]]; if (wa >= 0) { out.push([-118, wa * PITCH], [0, wa * PITCH]); i = 0; j = wa; } if (wb >= 0) { ti = 0; tj = wb; }
  // na dzialki wjezdza sie z boku, a na stadion od poludnia
  const inside = wb < 0 && roadDist(bx) > 14 && roadDist(bz) > 14, T = inside && typeAt(Math.floor(bx / PITCH), Math.floor(bz / PITCH)), gate = T === 'S' ? 'z' : 'x', gz = Math.floor(bz / PITCH) * PITCH + (T === 'U' || T === 'L' ? 51 : bz % PITCH);
  if (inside && gate === 'z') tj = Math.floor(bz / PITCH) + 1; if (inside && gate === 'x') tj = Math.round(gz / PITCH);
  // zaczynamy od osi, na ktorej juz stoimy
  const alongX = roadDist(az) < roadDist(ax); out.push([i * PITCH, j * PITCH]);
  if (alongX) { out.push([ti * PITCH, j * PITCH]); out.push([ti * PITCH, tj * PITCH]); } else { out.push([i * PITCH, tj * PITCH]); out.push([ti * PITCH, tj * PITCH]); }
  if (wb >= 0) out.push([bx, wb * PITCH]); if (inside) out.push(gate === 'z' ? [bx, tj * PITCH] : [ti * PITCH, gz]); out.push([bx, bz]);
  for (let k = out.length - 1; k > 0; k--) if (hyp(out[k][0] - out[k - 1][0], out[k][1] - out[k - 1][1]) < 1) out.splice(k, 1);
  while (out.length > 2) { // pomijamy skrzyzowanie, ktore mamy juz za plecami
    const [u, w] = out, ex = w[0] - u[0], ez = w[1] - u[1], L = hyp(ex, ez), f = ((ax - u[0]) * ex + (az - u[1]) * ez) / L, side = Math.abs((ax - u[0]) * ez - (az - u[1]) * ex) / L; if (f > 1 && side < 14) out.shift(); else break;
  } return out;
}
