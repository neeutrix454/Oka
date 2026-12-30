'use strict';
// Misje jako generatory: kazdy "yield" to jedna klatka czekania, a wyrzucony tekst to powod porazki.

const P = PLACE, sp3 = (p, dx, dz) => ({ x: p.x + dx, z: p.z + dz });
function* wait(s) { const t = G.t + s; while (G.t < t) yield; }
function* talk(...lines) { for (const [who, txt] of lines) { UI.dialog(who, txt); IN.next = false; const t = G.t + 2.2 + txt.length * .055; while (G.t < t && !IN.next) yield; } UI.dialog(null); }
function aim(o, txt) { G.target = o; rtP = null; if (txt !== undefined) UI.goal(txt); }
function alive(c) { if (c && (c.wreck || c.burn)) throw 'Auto poszło na złom'; }
/** Dojedz albo dojdz do punktu. o.car: konkretne auto, o.any: dowolne auto, o.slow: trzeba sie zatrzymac. */
function* go(p, txt, o = {}) {
  const r = o.r || 4.5; for (; ;) {
    if (o.car) alive(o.car); if (o.car && pl.car !== o.car) aim({ car: o.car }, 'Wróć do auta'); else { if (G.target !== p) aim(p, txt); p.r = r; if (hyp(pl.x - p.x, pl.z - p.z) < r + .8 && (!o.any || pl.car) && (!o.slow || pl.sp < 3) && (!o.foot || !pl.car)) break; }
    if (o.until && o.until()) break; yield;
  } SND.coin(); aim(null, '');
}
function* getIn(c, txt) { aim({ car: c }, txt); while (pl.car !== c) { alive(c); yield; } aim(null, ''); }
function* lose() { UI.goal('Zgub policję albo przemaluj auto'); while (G.stars) yield; UI.goal(''); }
function missionCar(t, p, a, o) { for (const c of [...cars]) if (c !== pl.car && hyp(c.x - p.x, c.z - p.z) < 6) dropCar(c); const c = addCar(t, p.x, p.z, a, { miss: true, keep: true, ...o }); (G.spawned = G.spawned || []).push(c); return c; }
function thug(x, z, o) { const p = addPed(x, z, 'zbir', { miss: true, calm: true, ...o }); (G.spawned = G.spawned || []).push(p); return p; }

const MISSIONS = [{
  n: 'Z pociągu na głęboką wodę', at: sp3(P.dworzec, -4, 4), pay: 100, * run() {
    yield* talk(['Pani Krysia', 'Kuba? Wysiadłeś w Sosnowcu z własnej woli? Szacunek.'], ['Pani Krysia', 'Wujek Zdzicho ma warsztat w Klimontowie. Szuka kogoś, kto umie jeździć i nie zadaje pytań.'], ['Kuba', 'A paszport będzie potrzebny?'], ['Pani Krysia', 'Bardzo śmieszne. Bierz Maluszka spod dworca, to jego.']);
    const c = missionCar('maluch', sp3(P.dworzec, 6, 16), -Math.PI / 2, { col: hex(0xd9a02b) }); yield* getIn(c, 'Wsiądź do żółtego Maluszka'); UI.tip('Gałka skręca, przyciski po prawej to gaz i hamulec'); yield* go(sp3(P.warsztat, 14, 6), 'Jedź do warsztatu Zdzicha', { car: c, slow: true });
    yield* talk(['Zdzicho', 'Dojechał! I drzwi jeszcze ma! Przyjęty jesteś.'], ['Zdzicho', 'Przyjdź po robotę, jak odsapniesz. Żółty znacznik na mapie, nie zgubisz się.']);
  },
}, {
  n: 'Zapiekanka ekspres', at: sp3(P.patelnia, -15, 18), pay: 180, * run() {
    yield* talk(['Pani Krysia', 'Trzy zamówienia i zero kierowców. Zapiekanka stygnie w dziewięćdziesiąt sekund, potem to już tylko deska.'], ['Kuba', 'To ja może wezmę auto z ulicy.'], ['Pani Krysia', 'Tego nie słyszałam.']);
    UI.goal('Znajdź jakieś auto'); while (!pl.car) yield; const T = [[P.modrzejowska, -20, 0, 'Modrzejowska: podwójny ser'], [P.kosciol, -34, 0, 'Plebania: bez mięsa, bo piątek'], [P.egzotarium, 10, 31, 'Egzotarium: jedna dla kapibary']]; G.timer = 95;
    for (const [p, x, z, t] of T) { yield* go(sp3(p, x, z), t, { slow: true, r: 5.5 }); UI.msg('Smacznego!', 1.5); G.timer += 22; } G.timer = null; yield* talk(['Pani Krysia', 'Wszyscy żyją i chwalą. Masz premię, tylko nie wydaj na głupoty.']);
  },
}, {
  n: 'Bawar ze Środuli', at: sp3(P.warsztat, 14, 6), pay: 450, * run() {
    yield* talk(['Zdzicho', 'Pod Górką Środulską stoi Bawar. Właściciel wisi mi za rozrząd od marca.'], ['Zdzicho', 'Pożycz go na wieczne nieoddanie. Tylko bez rys, bo to będzie teraz moje.']);
    const c = missionCar('bawar', sp3(P.gorka, 12, 37.5), Math.PI / 2, { col: hex(0x26282c) }); yield* getIn(c, 'Ukradnij czarnego Bawara'); setStars(2); yield* talk(['Zdzicho (telefon)', 'Zapomniałem dodać: właściciel jest komendantem. Zgub ich, zanim przyjedziesz!']); yield* lose(); yield* go(sp3(P.warsztat, 14, 6), 'Odstaw Bawara do Zdzicha', { car: c, slow: true });
    if (c.hp < c.s.hp * .45) { yield* talk(['Zdzicho', 'Matko jedyna, coś ty mu zrobił? Połowa stawki!']); G.half = true; } else yield* talk(['Zdzicho', 'Igła! Masz, trzymaj to żelastwo ze schowka. Mnie i tak ręce się trzęsą.']); give(2, 40, true); UI.tip('Broń wybierasz małym przyciskiem nad skokiem');
  },
}, {
  n: 'Rajd o puchar osiedla', at: sp3(P.galeria, 0, 27), pay: 500, * run() {
    yield* talk(['Młody', 'Dziesięć punktów po Zagórzu. Mój brat zrobił w minutę pięćdziesiąt, i to z teściową na tylnym.'], ['Kuba', 'Przebiję. Bez teściowej.']); UI.goal('Wsiądź do szybkiego auta'); if (!pl.car) { const c = missionCar('bawar', sp3(P.galeria, 0, 37.4), -Math.PI / 2, { col: hex(0x24507a) }); aim({ car: c }, 'Wsiądź do Bawara albo znajdź coś szybszego'); while (!pl.car) yield; }
    const N = [[7, 2], [7, 4], [6, 4], [6, 5], [7, 5], [7, 3], [5, 3], [5, 1], [6, 1], [6, 2]]; yield* go({ x: 6 * PITCH, z: 2 * PITCH }, 'Podjedź na start', { any: true, r: 8 }); for (const n of ['3', '2', '1']) { UI.big(n, '', '#ffc61a'); SND.beep(520, .15, .25); if (pl.car) { pl.car.vx = pl.car.vz = 0; } yield* wait(.8); } UI.big('JAZDA!', '', '#ffc61a'); SND.beep(1040, .4, .25); G.timer = 105; let k = 0;
    for (const [i, j] of N) { const t = G.t; yield* go({ x: i * PITCH, z: j * PITCH }, `Punkt ${++k} z ${N.length}`, { any: true, r: 9, until: () => (G.t > t + .8 && UI.hideBig(), false) }); } const left = Math.round(G.timer); G.timer = null; yield* talk(['Młody', `Zostało ci ${left} sekund. Brat się nie dowie. Brat się nie może dowiedzieć.`]);
  },
}, {
  n: 'Dwa koła, jedno życie', at: sp3(P.galeria, 14, 27), pay: 900, * run() {
    yield* talk(['Młody', 'Mam motor i sześć paczek. Brakuje mi tylko kogoś, komu nie szkoda kolan.'], ['Kuba', 'A co jest w paczkach?'], ['Młody', 'Karpie. Żywe. Dlatego się śpieszymy.']); const c = missionCar('moto', sp3(P.galeria, 10, 37.4), -Math.PI / 2, { col: hex(0x2f6b4a) }); yield* getIn(c, 'Wsiądź na zielony motor'); G.timer = 80; let k = 0;
    for (const [i, j, x, z] of [[6, 2, 30, 9], [5, 2, 9, 30], [5, 4, 30, 9], [4, 4, 9, 40], [3, 5, 40, 9], [3, 3, 9, 30]]) { yield* go({ x: i * PITCH + x, z: j * PITCH + z }, `Paczka ${++k} z 6`, { any: true, r: 6 }); G.timer += 14; UI.msg(pick(['Plusk! Dostarczone.', 'Karp macha ogonem na do widzenia.', 'Podpis? Wanna wystarczy.']), 1.6); if (k === 3) { UI.msg('Konkurencja siedzi Ci na ogonie!', 2.5); for (const s of [1, -1]) { const e = missionCar('polon', { x: 5 * PITCH + 4 * s, z: 4 * PITCH - 62 - s * 8 }, 0, { col: hex(0x7a1f24), rival: true, drv: 'rival' }); e.brain = (q, dt) => follow(q, pl.car || pl, dt, 25); } } }
    G.timer = null; yield* talk(['Młody', 'Wszystkie żyją? Karpie, znaczy się. No i ty.']);
  },
}, {
  n: 'Szychta po godzinach', at: sp3(P.kosciol, -34, 0), pay: 700, * run() {
    yield* talk(['Zdzicho', 'Banda Prezesa trzyma na kopalni trzy skrzynie moich części. Mówią, że to złom. To jest dziedzictwo!'], ['Zdzicho', 'Weź żelastwo i przywieź mi to z powrotem.']); give(2, 40, true); give(7, 4); yield* go(sp3(P.kopalnia, 10, 38), 'Jedź na teren kopalni', { r: 7 });
    const K = P.kopalnia, z = [[-4, 12], [12, -14], [22, 6], [-14, 2], [8, 20]].map(([x, y]) => thug(K.x + x, K.z + y)); G.marks = z; UI.goal('Pogoń bandę Prezesa'); while (z.some(p => !p.dead)) { G.marks = z.filter(p => !p.dead); UI.goal(`Pogoń bandę Prezesa: ${G.marks.length}`); yield; } G.marks = null;
    let n = 0; for (const [x, y] of [[22, 2], [-12, -4], [4, -14]]) yield* go(sp3(K, x, y), `Zabierz skrzynię ${++n} z 3`, { foot: true, r: 2 }); setStars(1); yield* go(sp3(P.warsztat, 14, 6), 'Zawieź części do Zdzicha', { r: 5 }); yield* talk(['Zdzicho', 'Gaźniki z osiemdziesiątego czwartego! Popłaczę się.'], ['Zdzicho', 'Prezes się wścieknie. I bardzo dobrze.']);
  },
}, {
  n: 'Wojna o Stawiki', at: sp3(P.zamek, 0, 27), pay: 1800, * run() {
    yield* talk(['Pani Krysia', 'Ludzie Prezesa zajęli Stawiki. Leżaki po trzydzieści złotych, własne kanapki zabronione!'], ['Kuba', 'Własne kanapki? No to przegięli.'], ['Pani Krysia', 'Masz automat i granaty. Nie pytaj, skąd emerytka takie rzeczy ma.']); give(3, 120, true); give(7, 5); G.armor = 100; yield* go({ x: 84, z: 494 }, 'Jedź na Stawiki', { r: 9 });
    for (let w = 1; w <= 3; w++) { UI.big(`Fala ${w}`, '', '#ffc61a'); G.bigT = G.t + 1.6; const z = []; for (let i = 0; i < 3 + w; i++) { let q; for (let t = 0; t < 20; t++) { const a = rnd(0, TAU), D = rnd(24, 34); q = { x: 84 + Math.sin(a) * D, z: 504 + Math.cos(a) * D }; pushOut(q, .5, .2); if (!inPond(q.x, q.z)) break; } z.push(thug(q.x, q.z, { calm: false, w: [2, 3, 4, 5][Math.min(3, Math.floor(rnd(0, 1.4 + w * .9)))] })); } while (z.some(p => !p.dead)) { G.marks = z.filter(p => !p.dead); UI.goal(`Odbij Stawiki, fala ${w} z 3: ${G.marks.length}`); yield; } G.marks = null; }
    UI.goal(''); yield* talk(['Pani Krysia', 'Leżaki znowu za darmo! Kładź się, opalaj, tylko najpierw odłóż ten granat.']);
  },
}, {
  n: 'Skok na bank', at: sp3(P.warsztat, 14, 6), pay: 4000, * run() {
    yield* talk(['Zdzicho', 'Bank na Patelni trzyma pieniądze Prezesa. A Prezes trzyma pół miasta.'], ['Kuba', 'Czyli zabieramy pół miasta Prezesowi?'], ['Zdzicho', 'Zabieramy worek. Ja sprzątam ślady, ty robisz hałas. Weź strzelbę.']); give(4, 24, true); G.armor = 100; const c = missionCar('bawar', sp3(P.warsztat, 20, 12), Math.PI / 2, { col: hex(0x33373c) }); yield* go({ x: BANK_AT.x, z: BANK_AT.z }, 'Jedź pod bank na Patelni', { foot: true, r: 2.6 });
    const s = { hp: 0, s: { hp: 26 } }; UI.boss('Sejf otwarty w', s); UI.say('To jest napad! Kapcie zostają na nogach!'); scare(BANK_AT.x, BANK_AT.z, 40); let w = 0; while (s.hp < 26) { const D = hyp(pl.x - BANK_AT.x, pl.z - BANK_AT.z); if (D < 12) s.hp += G.sdt; else if (D > 45) throw 'Zostawiłeś sejf'; UI.goal(D < 12 ? 'Pilnuj wejścia, aż puści sejf' : 'Wróć pod bank'); if (s.hp > 5 && w < 1) { w = 1; setStars(2); } if (s.hp > 17 && w < 2) { w = 2; setStars(3); } yield; }
    UI.boss(null); SND.tape(); UI.msg('Worek jest Twój. W nogi!', 2.5); setStars(3); yield* lose(); yield* go(sp3(P.warsztat, 14, 6), 'Zawieź worek do Zdzicha', { r: 5 }); yield* talk(['Zdzicho', 'Dwadzieścia, czterdzieści... i bon na zapiekankę. Dzielimy po równo, bon jest mój.']);
  },
}, {
  n: 'Granica na Przemszy', at: sp3(P.modrzejowska, 0, 0), pay: 900, * run() {
    yield* talk(['Zdzicho', 'Klient z Mysłowic czeka na dostawę. Trzeba przekroczyć granicę.'], ['Kuba', 'Zdzichu, tam nie ma granicy. Tam jest most.'], ['Zdzicho', 'Dla jednych most, dla drugich Śląsk. Jedź, zanim Prezes się dowie.']); const c = missionCar('van', { x: 2 * PITCH + 5.9, z: 4 * PITCH + 30 }, Math.PI, { col: hex(0xe8e4da) }); yield* getIn(c, 'Wsiądź do dostawczaka'); const e = [thug(-20, 256, { calm: true }), thug(-20, 248, { calm: true })];
    yield* go({ x: -30, z: 252 }, 'Jedź na most graniczny', { car: c, r: 12 }); UI.msg('Prezes podkablował! Gaz do dechy!', 3); setStars(3); for (const p of e) p.calm = false; G.timer = 80; yield* go({ x: -118, z: 480 }, 'Dowieź towar na osiedle w Mysłowicach', { car: c, slow: true, r: 6 }); G.timer = null; clearStars();
    yield* talk(['Klient', 'Z Sosnowca i na czas? Trzeba to gdzieś zapisać.'], ['Kuba', 'Co było w skrzyniach?'], ['Klient', 'Kluski śląskie. Zagłębiowskie wydanie. Nikomu ani słowa.']);
  },
}, {
  n: 'Na dwa etaty', at: sp3(P.patelnia, 0, 24), pay: 600, * run() {
    yield* talk(['Pani Krysia', 'Prezes wykupił wszystkich taksówkarzy. Babcie stoją pod przychodnią, dramat!'], ['Pani Krysia', 'Weź taksówkę i rozwieź trzy osoby. Taryfa nocna, nawet w dzień.']); const c = missionCar('taxi', sp3(P.patelnia, 10, 37), -Math.PI / 2); yield* getIn(c, 'Wsiądź do taksówki');
    for (const [p, a, q, b, t, w] of [[P.szpital, [9, 37.5], P.zamek, [0, 37.5], 'Zamek Sielecki', 'Tylko nie po torach, bo mam biodro.'], [P.zamek, [-20, 37.5], P.gorka, [0, 37.5], 'Górka Środulska', 'Na narty! Że nie ma śniegu? Igelit jest!'], [P.gorka, [-22, 37.5], P.stadion, [-37.5, 0], 'Stadion', 'Zdążę na drugą połowę? Pierwszą wolałem przegapić.']]) { yield* fare(c, sp3(p, ...a), sp3(q, ...b), t, w, 62); }
    yield* talk(['Pani Krysia', 'Babcie zachwycone. Jedna pyta, czy masz żonę.']);
  },
}, {
  n: 'Kurier z nieba', at: sp3(P.kopalnia, 10, 38), pay: 2500, * run() {
    yield* talk(['Młody', 'Na kopalni stoi śmigłowiec. Szpital czeka na przesyłkę, a drogą nie zdążysz.'], ['Kuba', 'Ja umiem prowadzić Maluszka.'], ['Młody', 'Śmigłowiec jest prostszy. Nie ma ssania.']); for (const q of PARKING) if (q.t === 'heli' && q.car && !q.pd && q.car !== pl.car) dropCar(q.car); const c = missionCar('heli', sp3(P.kopalnia, 20, -6), 0, { col: hex(0xd9a02b) }); yield* getIn(c, 'Wsiądź do śmigłowca'); UI.tip('Gaz unosi, hamulec opuszcza, gałka leci i skręca');
    const N = [[546, 470, 42], [504, 336, 46], [420, 190, 52], [252, 126, 44], [130, 250, 40], [42, 400, 44], [210, 520, 46]]; let k = 0; for (const [x, z, y] of N) { const t = { x, z, y, r: 8 }; aim(t, `Przeleć przez pierścień ${++k} z ${N.length}`); while (hyp(c.x - x, c.y - y, c.z - z) > 11) { if (c.wreck || c.burn) throw 'Śmigłowiec rozbity'; if (pl.car !== c) throw 'Zostawiłeś śmigłowiec'; yield; } SND.coin(); }
    const L = { x: P.szpital.x, z: P.szpital.z - 16.5, y: 17, r: 5 }; aim(L, 'Wyląduj na dachu szpitala'); while (!(hyp(c.x - L.x, c.z - L.z) < 9 && !c.air && c.y > 12)) { if (c.wreck || c.burn) throw 'Śmigłowiec rozbity'; if (pl.car !== c) throw 'Zostawiłeś śmigłowiec'; yield; } aim(null, '');
    yield* talk(['Lekarz', 'Pan jest z powietrznego ratownictwa?'], ['Kuba', 'Z Sosnowca.'], ['Lekarz', 'To jeszcze szybciej. Dziękujemy, śmigłowiec może pan zatrzymać.']);
  },
}, {
  n: 'Król Zagłębia', at: sp3(P.warsztat, 14, 6), pay: 5000, * run() {
    yield* talk(['Zdzicho', 'Prezes pakuje walizki. Ma całą kasę z miasta w bagażniku.'], ['Zdzicho', 'Zatrzymaj go, zanim zwieje na eskę. Taranuj, strzelaj, wszystko jedno, byle stanął.']); let me = pl.car; if (!me) me = missionCar('bawar', sp3(P.warsztat, 20, 6), Math.PI, { col: hex(0xb3262c) }); give(5, 120, true); give(3, 90); G.armor = 100; if (!pl.car) yield* getIn(me, 'Wsiądź do auta');
    const c = missionCar('bawar', { x: 4 * PITCH, z: 4 * PITCH + 30 }, 0, { col: hex(0xf2f2f2), rival: true, drv: 'rival' }); c.hp = 380; c.s = { ...CAR.bawar, hp: 380, max: 34 }; const N = [[4, 5], [6, 5], [6, 7], [3, 7], [3, 5], [1, 5], [1, 2], [4, 2], [4, 0], [7, 0], [7, 3], [5, 3], [5, 6], [2, 6], [2, 3], [4, 3]]; let k = 0;
    c.brain = (c, dt) => { const n = N[k % N.length], t = { x: n[0] * PITCH, z: n[1] * PITCH }; if (hyp(c.x - t.x, c.z - t.z) < 14) k++; const D = dist(c, pl); driveTo(c, t.x, t.z, dt, D > 120 ? 14 : D > 60 ? 24 : 31); }; aim({ car: c, col: [1, .25, .2] }, 'Zatrzymaj białego Bawara Prezesa'); UI.boss('Bawar Prezesa', c); let far = 0;
    while (!c.wreck && !c.burn) { far = dist(c, pl) > 300 ? far + .016 : 0; if (far > 14) throw 'Prezes uciekł na S86'; yield; } UI.boss(null); c.brain = null; c.drv = null; if (!c.wreck) { c.burn = 0; c.hp = 25; } const b = thug(c.x + 3, c.z + 3, { calm: false, hp: 140, look: { sh: hex(0xf0f0f0), pa: hex(0xf0f0f0), sk: [.9, .6, .5], ha: [.7, .6, .3], big: 1.15 } }); aim({ ped: b, col: [1, .25, .2] }, 'Dopadnij Prezesa'); while (!b.dead) yield; aim(null, ''); setStars(3); yield* lose();
    yield* go(sp3(P.stadion, 0, 0), 'Jedź na stadion po należny aplauz', { r: 7 }); for (let i = 0; i < 90; i++) puff(P.stadion.x + rnd(-14, 14), 6 + rnd(0, 8), P.stadion.z + rnd(-20, 20), { v: 4, vy: rnd(1, 6), gr: 4, l: 3.5, s: .3, c: pick(LAKIERY), g: 1, k: 0 }); SND.win(); yield* talk(['Zdzicho', 'Kuba! Całe miasto odetchnęło. No, prawie, bo jednak smog.'], ['Pani Krysia', 'Zapiekanki do końca życia gratis!'], ['Kuba', 'A mówili: po co ty tam jedziesz. No właśnie po to.']); UI.big('KRÓL ZAGŁĘBIA', 'Miasto jest Twoje. Zostały jeszcze kasety i kursy taksówką.', '#ffc61a'); yield* wait(5); UI.hideBig();
  },
}];

function* fare(c, a, b, name, line, time) {
  yield* go(a, 'Odbierz pasażera', { car: c, slow: true, r: 5 }); UI.say(line); const m = 20 + Math.round(hyp(a.x - b.x, a.z - b.z) * .22); G.timer = time; const hp = c.hp; yield* go(b, 'Zawieź: ' + name, { car: c, slow: true, r: 6 }); const tip = c.hp > hp - 12 ? Math.round(G.timer) : 0; G.timer = null; G.money += m + tip; UI.gain(`+${m + tip} zł`); UI.msg(tip ? 'Napiwek za gładką jazdę' : 'Bez napiwku, bo trzęsło', 2);
}
const KURSY = [['dworzec', 0, 37.5, 'Dworzec Główny'], ['modrzejowska', 0, -37.5, 'Modrzejowska'], ['egzotarium', 0, 37.5, 'Egzotarium'], ['stadion', -37.5, 0, 'Stadion'], ['galeria', 0, 37.5, 'Galeria'], ['zamek', 0, 37.5, 'Zamek Sielecki'], ['kopalnia', 0, 37.5, 'Kopalnia'], ['kosciol', -37.5, 0, 'Kościół'], ['gorka', 0, 37.5, 'Górka Środulska'], ['szpital', 0, 37.5, 'Szpital']];
const GADKI = ['Szybciej, ale bezpiecznie. Albo tylko szybciej.', 'Pan to stąd? Bo jedzie pan jak z Katowic.', 'Kiedyś to były tramwaje, a nie to co teraz.', 'Proszę omijać dziury. Czyli proszę nie jechać.', 'Ja tylko do bankomatu, tylko że w innej dzielnicy.', 'Niech pan włączy Radio Zagłębie, bo zasnę.'];
function taxiJob() { startMission({ n: 'Kurs taksówką', side: true, pay: 0, * run() { const c = pl.car; for (let i = 0; ; i++) { const [a, b] = [...KURSY].sort(() => Math.random() - .5); yield* fare(c, sp3(P[a[0]], a[1], a[2]), sp3(P[b[0]], b[1], b[2]), b[3], pick(GADKI), 48 + hyp(P[a[0]].x - P[b[0]].x, P[a[0]].z - P[b[0]].z) * .11); save(); } } }); UI.tip('Kursy trwają, dopóki nie wysiądziesz z taksówki'); }

// ---------- obsluga ----------
const nextStart = () => G.done < MISSIONS.length ? MISSIONS[G.done].at : null;
function startMission(m) { G.mission = m; G.gen = m.run(); G.half = false; G.timer = null; if (!m.side) { UI.big(m.n, `Misja ${G.done + 1} z ${MISSIONS.length}`, '#fff'); G.bigT = G.t + 2.6; } else UI.msg(m.n, 2); }
function cleanup() { for (const o of G.spawned || []) { o.miss = false; o.brain = null; if (o.kind && !o.dead) { const i = peds.indexOf(o); if (i >= 0) peds.splice(i, 1); } } G.spawned = []; G.mission = null; G.gen = null; G.timer = null; G.marks = null; aim(null, ''); UI.dialog(null); UI.boss(null); G.cool = G.t + 2.5; }
function failMission(why) { if (!G.mission) return; const m = G.mission; cleanup(); if (m.side) UI.msg('Koniec kursów. ' + why, 3); else if (G.mode === 'play') { UI.big('Misja nieudana', why, '#d8262c'); G.bigT = G.t + 3; SND.lose(); } }
function stepMission(dt) {
  if (G.bigT && G.t > G.bigT) { G.bigT = 0; UI.hideBig(); }
  if (!G.mission) { const s = nextStart(); if (s && !(G.cool > G.t) && !G.stars && hyp(s.x - pl.x, s.z - pl.z) < (pl.car ? 4 : 2.4) && pl.sp < 7) startMission(MISSIONS[G.done]); return; }
  if (G.mission.side && (!pl.car || pl.car.type !== 'taxi')) return failMission('Wysiadłeś z taksówki.');
  if (G.timer != null) { G.timer -= dt; if (G.timer <= 0) return failMission('Czas minął'); }
  try { if (G.gen.next().done) { const m = G.mission, pay = m.pay * (G.half ? .5 : 1); cleanup(); if (!m.side) { G.done++; G.money += pay; UI.big('Misja zaliczona', `+${pay} zł`, '#5bd08a'); G.bigT = G.t + 3.2; SND.win(); } save(); } } catch (e) { if (typeof e === 'string') failMission(e); else { console.error(e); failMission('Coś poszło nie tak'); } }
}
