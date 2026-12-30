// Sprawdza czytanie stron na malych wzorach zbudowanych tak jak prawdziwe strony wynikow.
// Uruchom: node tests/extract.test.js (wymaga playwright i Chrome)
const { chromium } = require(process.env.PW || 'playwright');
const fs = require('fs'), path = require('path'), assert = require('assert');
const script = fs.readFileSync(path.join(__dirname, '../app/src/main/assets/extract.js'), 'utf8');

const olxCard = (id, title, price, extra = '', state = 'Używane') => `<div data-cy="l-card" id="${id}"><a href="/d/oferta/x-CID99-ID${id}.html?search_reason=search%7Corganic"><img src="https://ireland.apollo.olxcdn.com/${id}.jpg"></a>
 <div><a href="/d/oferta/x-CID99-ID${id}.html"><h4>${title}</h4></a><p data-testid="ad-price">${price}</p></div>
 <div><span>${state}</span></div>${extra}<p data-testid="location-date">Poznań, Jeżyce - 12 grudnia 2026</p></div>`;
const olx = `<body>${olxCard('1dHF7j', 'ThinkPad T470 200 zł taniej', '1 399 zł<span> do negocjacji</span>', '<button>1 465,34 zł z Pakietem Ochronnym</button>')}
 ${olxCard('1free', 'Klawiatura T23', 'Za darmo')}${olxCard('1cent', 'Kamera E130', '1,99 zł', '', 'Uszkodzone')}${olxCard('1sold', 'Zakończone', '10 zł')}
 <script>window.__PRERENDERED_STATE__ = ${JSON.stringify(JSON.stringify({ listing: { listing: { ads: [
   { url: 'https://www.olx.pl/d/oferta/x-CID99-ID1sold.html', isActive: false, price: {} }] } } }))};</script></body>`;

const vCard = (id, label, brand, stan, p, t, extra = '') => `<div class="grid"><div data-testid="product-item-id-${id}"><div><img alt="${label}" src="https://images1.vinted.net/${id}.webp">
 <a href="/items/${id}-abc?referrer=catalog" title="${label}"></a><button>6</button></div>${extra}<div><p>${brand}</p><p>${stan}</p></div><div><p data-testid="product-item-id-${id}--price-text">${p}</p><button><span>${t}</span> zawiera opłatę</button></div></div></div>`;
const vinted = `<body><h1>500+ wyników</h1>${vCard(11138554186, 'Laptop Lenovo t480, 14 cali, marka: Lenovo, model: ThinkPad T480, stan: Bardzo dobry, 494.99 zł, 522.64 zł', 'Lenovo ThinkPad T480', 'Bardzo dobry', '494,99 zł', '522,64 zł')}
 ${vCard(22, 'Stacja, marka: Lenovo, stan: Dobry, 1234.50 zł, 1300.00 zł', 'Lenovo', 'Dobry', '1 234,50 zł', '1 300,00 zł')}
 <div class="grid"><div><div><img src="https://images1.vinted.net/44.webp"><a href="/items/44-x"><span>,,Lenovo T-440, brand: Lenovo, model: ThinkPad T480, condition: Very good, 240.09 zł, 254.99 zł</span></a></div>
  <div><p>Lenovo</p></div><div><p>240,09 PLN</p><button>254,99 PLN incl.</button></div></div></div>
 ${vCard(33, 'Mysz, marka: Lenovo, stan: Dobry, 5.00 zł, 8.15 zł', 'Lenovo', 'Dobry', '5,00 zł', '8,15 zł', '<p>Sprzedane</p>')}</body>`;

const aCard = (slug, title, kind, label, price, old = '', host = '') => `<article class="mlc-itembox__container"><a class="mlc-card mlc-itembox" href="${host}/oferta/${slug}">
 <div class="mlc-itembox__image"><img src="https://a.allegroimg.com/s180/${slug}"></div><h3 class="mlc-itembox__title">${title}</h3>${old}
 <span class="mlc-itembox__offer-type mlc-itembox__offer-type--${kind}">${label}</span><div class="mlc-itembox__price">${price}</div>
 <ul><li>STAN: NOWY</li></ul><div class="mlc-itembox__location">Kraków</div></a></article>`;
const ap = (z, g) => `<span class="ml-offer-price"><span class="ml-offer-price__dollars">${z}</span>${g ? `<span class="ml-offer-price__cents">,${g}</span>` : ''} <span>zł</span></span>`;
const ale = `<body>${aCard('rtx-3070', 'RTX 3070', 'buy_now', 'Kup teraz', ap('1 200'), '<div>-20% <s>1 500,00 zł</s></div>')}
 ${aCard('mysz', 'Mysz 5 zł', 'buy_now', 'Kup teraz', ap('49', '90'))}${aCard('lic', 'RX 6600', 'bidding', 'Licytacja', ap('1'))}
 ${aCard('ogl', 'Opony', 'classified', 'Ogłoszenie', ap('100'))}${aCard('obce', 'Z Allegro', 'buy_now', 'Kup teraz', ap('7'), '', 'https://allegro.pl')}
 <script type="application/ld+json">{"@type":"ItemList","itemListElement":[{"item":{"url":"https://allegrolokalnie.pl/oferta/rtx-3070","itemCondition":"https://schema.org/UsedCondition"}}]}</script></body>`;
// Ta sama strona bez klas: czytanie po samym tekscie.
const plain = `<body><article><a href="/oferta/kurtka"><h3>Kurtka</h3></a><p>-12% 40,00 zł</p><p>do negocjacji</p><p>Kup teraz</p><p>35 zł</p></article>
 <article><a href="/oferta/lic2"><h3>Buty</h3></a><p>Licytacja</p><p>29 ,99 zł</p></article></body>`;

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, channel: process.env.CHROME ? undefined : 'chrome' });
  const read = async (url, html) => {
    const p = await b.newPage();
    await p.route('**/*', r => r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><meta charset="utf-8">' + html }) : r.abort());
    await p.goto(url);
    let out = JSON.parse(await p.evaluate(script));
    for (let i = 0; i < 4 && out.state === 'wait'; i++) out = JSON.parse(await p.evaluate(script));
    await p.evaluate('window.__okazjeStara = true');
    assert.equal(JSON.parse(await p.evaluate(script)).state, 'wait');
    await p.close();
    return out;
  };
  let r = await read('https://www.olx.pl/oferty/q-x/', olx);
  assert.deepEqual(r.offers.map(o => [o.id, o.price, o.total, o.cond, o.place]), [['1dHF7j', 1399, 1465.34, 'Używane', 'Poznań, Jeżyce'], ['1cent', 1.99, null, 'Uszkodzone', 'Poznań, Jeżyce']]);
  assert.equal(r.offers[0].url, 'https://www.olx.pl/d/oferta/x-CID99-ID1dHF7j.html');
  r = await read('https://m.olx.pl/oferty/q-x/', `<body><div data-cy="l-card"><a href="/d/oferta/lenovo-thinkpad-t480-i5-CID99-ID1a.html?x=1"><style>.css-1{padding:0;}</style><div><img alt="" src="https://ireland.apollo.olxcdn.com/1a.jpg">Dostawa gratis</div></a>
   <div><a href="/d/oferta/lenovo-thinkpad-t480-i5-CID99-ID1a.html"><span>Lenovo ThinkPad T480 i5</span></a><p>620 zł</p><p data-nx-name="P5">Łódź, Górna</p><p>Używane</p><button>650,49 zł z Pakietem Ochronnym</button></div></div>
   <div data-cy="l-card"><a href="/d/oferta/laptop-t480s-CID99-ID1b.html"><style>.css-2{margin:0;}</style></a><p data-testid="ad-price">585 zł</p></div></body>`);
  assert.deepEqual(r.offers.map(o => [o.title, o.price, o.total, o.url]), [['Lenovo ThinkPad T480 i5', 620, 650.49, 'https://www.olx.pl/d/oferta/lenovo-thinkpad-t480-i5-CID99-ID1a.html'],
    ['laptop t480s', 585, null, 'https://www.olx.pl/d/oferta/laptop-t480s-CID99-ID1b.html']]);
  assert.equal(r.offers[0].place, 'Łódź, Górna');
  r = await read('https://www.vinted.pl/catalog?search_text=x', vinted);
  assert.deepEqual(r.offers.map(o => [o.id, o.title, o.price, o.total, o.cond]), [['11138554186', 'Laptop Lenovo t480, 14 cali', 494.99, 522.64, 'Bardzo dobry'], ['22', 'Stacja', 1234.5, 1300, 'Dobry'], ['44', 'Lenovo T-440', 240.09, 254.99, 'Bardzo dobry']]);
  assert.deepEqual(r.offers.map(o => o.img), [11138554186, 22, 44].map(n => `https://images1.vinted.net/${n}.webp`));
  assert.equal(r.offers[2].match, 'Lenovo T-440, brand: Lenovo, model: ThinkPad T480, condition: Very good');
  r = await read('https://allegrolokalnie.pl/oferty/q/x', ale);
  assert.deepEqual(r.offers.map(o => [o.id, o.price, o.cond, o.place]), [['rtx-3070', 1200, 'Używane', 'Kraków'], ['mysz', 49.9, 'Nowe', 'Kraków']]);
  r = await read('https://allegrolokalnie.pl/oferty/q/x', plain);
  assert.deepEqual(r.offers.map(o => [o.id, o.price]), [['kurtka', 35]]);
  const alg = (href, title, price, state, extra = '') => `<li><article><div><a href="${href}"><img src="https://a.allegroimg.com/s180/${title.length}"></a><div><h2><a href="${href}">${title}</a></h2>
   <span role="group">4,94 (2585)</span><div>${extra}<p><span>${price}<span>,90</span> <span>zł</span></span></p><p>90,39 zł z dostawą</p></div><p>Firma</p><div><span>277,80 zł x 5</span></div>${state ? `<dl><dt>Stan:</dt><dd>${state}</dd></dl>` : ''}<button>dodaj do koszyka</button></div></div></article></li>`;
  r = await read('https://allegro.pl/kategoria/x-1?string=x', `<body><main><h1>slim</h1><span>(13 ofert)</span><ul>
   ${alg('https://allegro.pl/events/clicks?a=1&redirect=https%3A%2F%2Fallegro.pl%2Foferta%2F13533001688%3Fbi_s%3Dads', 'Reklama', '1 389', 'Powystawowy', '<p>Sponsorowane</p>')}
   ${alg('https://allegro.pl/produkt/konsola-821caf11-43c4?offerId=18109097255', 'Konsola PlayStation 2 Slim', '79', 'Uszkodzony', '<s>120,00 zł</s>')}
   ${alg('/oferta/etui-slim-18109097256', 'Etui', '9', '')}${alg('https://allegrolokalnie.pl/oferta/ps2-mnv?rep=1', 'Z Lokalnie', '149', 'Używany')}</ul></main></body>`);
  assert.deepEqual(r.offers.map(o => [o.id, o.title, o.price, o.cond, o.place]), [['13533001688', 'Reklama', 1389.9, 'Powystawowy', '90,39 zł z dostawą'],
    ['18109097255', 'Konsola PlayStation 2 Slim', 79.9, 'Uszkodzony', '90,39 zł z dostawą'], ['18109097256', 'Etui', 9.9, 'Nowe', '90,39 zł z dostawą']]);
  assert.equal(r.offers[1].url, 'https://allegro.pl/oferta/18109097255');
  assert.deepEqual([r.state, r.inne.length], ['ok', 1]);
  // Bez "article" i naglowkow, tak jak moze wygladac wersja na telefon.
  r = await read('https://allegro.pl/listing?string=x', `<body><main><h1>x</h1><div>${[['18109097255', 'Konsola PS2 Slim', '79,90', 'Uszkodzony'], ['18494588087', 'Konsola PS2 z padem', '1 099,00', 'Używany']].map(([id, t, c, s]) => `<div><a href="/produkt/k-${id}a?offerId=${id}"><img alt="" src="https://a.allegroimg.com/s180/${id}"></a><div><a href="/produkt/k-${id}a?offerId=${id}">${t}</a>
   <span>${c} zł</span><span>${c.replace('0', '1')} zł z dostawą</span><p>Stan: ${s}</p></div></div>`).join('')}</div></main></body>`);
  assert.deepEqual(r.offers.map(o => [o.id, o.title, o.price, o.cond]), [['18109097255', 'Konsola PS2 Slim', 79.9, 'Uszkodzony'], ['18494588087', 'Konsola PS2 z padem', 1099, 'Używany']]);
  assert.equal((await read('https://allegro.pl/listing?string=x', `<body><main><h1>x</h1><span>(0 ofert)</span>${alg('/oferta/a-18109097256', 'Podpowiedź', '9', '')}</main></body>`)).state, 'empty');
  assert.equal((await read('https://allegro.pl/listing?string=x', '<title>allegro.pl</title><body><iframe style="height:400px" src="https://geo.captcha-delivery.com/captcha/?x=1"></iframe>')).state, 'check');
  assert.equal((await read('https://allegro.pl/listing?string=x', '<title>allegro.pl</title><body><iframe style="height:400px" src="https://geo.captcha-delivery.com/captcha/?x=1&t=bv&s=2"></iframe>')).state, 'blocked');
  r = await read('https://m.olx.pl/elektronika/komputery/laptopy/', `<body><p>Nie znaleźliśmy żadnych wyników, ale poniżej znajdziesz ogłoszenia powiązane</p>${olxCard('1x', 'Sukienka', '65 zł')}</body>`);
  assert.deepEqual([r.state, r.offers.length], ['empty', 0]);
  assert.equal((await read('https://www.olx.pl/x', '<body><p>Nie znaleźliśmy żadnych wyników</p>')).state, 'empty');
  assert.equal((await read('https://www.vinted.pl/x', '<title>Just a moment...</title><body>')).state, 'check');
  assert.equal((await read('https://allegrolokalnie.pl/x', '<body>Potwierdź, że jesteś człowiekiem')).state, 'check');
  assert.equal((await read('https://www.vinted.pl/x', '<body>Ładowanie')).state, 'wait');
  console.log('OK');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
