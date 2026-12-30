/* Czyta oferty z otwartej strony wynikow. Zwraca JSON:
   {state: ok | empty | check | changed | wait, offers: [...]}.
   Niczego nie klika i niczego nie wysyla. */
(function () {
  'use strict';
  if (window.__okazjeStara) return JSON.stringify({ state: 'wait', offers: [] });

  var host = location.hostname, offers = [], skipped = [], seen = {}, cards = 0, typed = 0, early = false;

  function raw(el) {
    if (!el) return '';
    var t = el.getClientRects().length ? el.innerText || '' : '';
    if (t.trim()) return t;
    // Element jeszcze niewyswietlony: tekst bez stylow i skryptow.
    var c = el.cloneNode(true);
    c.querySelectorAll('style, script, noscript').forEach(function (x) { x.remove(); });
    return c.textContent || '';
  }
  function text(el) { return raw(el).replace(/\s+/g, ' ').trim(); }

  // "1 234,56 zl", "29 ,99 zl", "1,234.56 PLN" -> liczba
  function number(s) {
    s = s.replace(/[^\d.,]/g, '').replace(/[.,]+$/, '');
    var i = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
    if (i >= 0 && s.length - i - 1 <= 2) s = s.slice(0, i).replace(/[.,]/g, '') + '.' + s.slice(i + 1);
    else s = s.replace(/[.,]/g, '');
    var n = parseFloat(s);
    return isFinite(n) ? n : null;
  }
  function amounts(s) {
    return ((s || '').match(/\d[\d \u00a0\u202f.,]*(?:zł|PLN)/gi) || []).map(number)
      .filter(function (n) { return n !== null; });
  }
  function image(el) {
    var imgs = el ? el.querySelectorAll('img') : [];
    for (var i = 0; i < imgs.length; i++) {
      var s = imgs[i].getAttribute('src') || '';
      if (!/^(https?:)?\/\//.test(s)) s = imgs[i].getAttribute('data-src') || '';
      if (/^(https?:)?\/\//.test(s) && !/\.svg|no_thumbnail/.test(s)) return new URL(s, location.href).href;
    }
    return '';
  }
  function add(o) {
    if (!o.id || seen[o.id]) return;
    seen[o.id] = true;
    offers.push(o);
  }

  function olx() {
    // Gdy nic nie pasuje, OLX pokazuje pod tym zdaniem przypadkowe ogloszenia z calego serwisu.
    if (/nie znaleźliśmy żadnych wyników/i.test(raw(document.body))) return;
    var state = {};
    try {
      var s = window.__PRERENDERED_STATE__;
      if (typeof s === 'string') s = JSON.parse(s);
      s.listing.listing.ads.forEach(function (ad) {
        var m = /-ID(\w+)\.html/.exec(ad.url || '');
        if (m) state[m[1]] = ad;
      });
    } catch (e) { /* strona bez tych danych: wystarcza karty */ }

    // Nazwa z adresu oferty: "lenovo-thinkpad-t480-CID99-ID1abc.html" -> "lenovo thinkpad t480"
    function slug(url) { return ((/\/oferta\/(.+?)-CID\d+/.exec(url) || [])[1] || '').replace(/-/g, ' '); }

    // Wersja mobilna i komputerowa maja tytul w innych miejscach, wiec probujemy po kolei.
    function title(card, id, url) {
      var all = [], heart = card.querySelector('[aria-label^="Obserwuj:"], [title^="Obserwuj:"]');
      card.querySelectorAll('[data-testid="card-title-link"], h4, h6, h3')
        .forEach(function (h) { all.push(text(h)); });
      if (heart) all.push((heart.getAttribute('aria-label') || heart.getAttribute('title')).slice(9));
      card.querySelectorAll('button').forEach(function (b) { if (/^Obserwuj:/.test(text(b))) all.push(text(b).slice(9)); });
      all.push((state[id] || {}).title || '');
      card.querySelectorAll('img[alt]').forEach(function (x) { all.push(x.alt); });
      card.querySelectorAll('a[href*="/oferta/"]').forEach(function (x) { all.push(text(x)); });
      all.push(slug(url));
      return all.map(function (t) { return t.replace(/\s*(Dostawa gratis|Wyróżnione)\s*/gi, ' ').trim(); })
        .filter(function (t) { return t.length > 2 && !/^[\d\s.,]+zł/.test(t); })[0] || '';
    }

    function push(id, url, name, price, total, place, cond, img) {
      var ad = state[id] || {}, reg = (ad.price || {}).regularPrice || {};
      if (ad.isActive === false) { skipped.push(id); return; }
      if (price == null && reg.value > 0 && (reg.currencyCode || 'PLN') === 'PLN') price = reg.value;
      if (price == null || !name) { skipped.push(id); return; } // "Za darmo", "Zamienie"
      if (total) fees++;
      add({ id: id, url: url, title: name, match: name + ' ' + slug(url), price: price, total: total,
        place: place || (ad.location || {}).cityName || '', cond: cond,
        img: img || (ad.photos || [])[0] || '' });
    }

    var fees = 0;
    document.querySelectorAll('[data-cy="l-card"]').forEach(function (card) {
      var a = card.querySelector('a[href*="/oferta/"]');
      var m = a && /-ID(\w+)\.html/.exec(a.href);
      if (!m || !/(^|\.)olx\.pl$/.test(new URL(a.href).hostname)) return;
      cards++;
      var url = 'https://www.olx.pl' + new URL(a.href).pathname;
      var body = raw(card), name = title(card, m[1], url);
      var p = card.querySelector('[data-testid="ad-price"]');
      var fee = /([\d \u00a0\u202f.,]+zł)\s*z\s+Pakietem/i.exec(body);
      var where = card.querySelector('[data-testid="location-date"], p[data-nx-name="P5"]');
      var c = /(?:^|\n)\s*(Nowe|Używane|Uszkodzone|Odnowione[^\n]*|Powystawowe[^\n]*)\s*(?:\n|$)/i.exec(body);
      // Bez elementu ceny: pierwsza kwota pod tytulem.
      var after = body.indexOf(name) >= 0 ? body.slice(body.lastIndexOf(name) + name.length) : body;
      var price = p ? amounts(raw(p))[0] : amounts(after)[0];
      push(m[1], url, name, price == null ? null : price, fee ? number(fee[1]) : null,
        where ? text(where).split(' - ')[0] : '', c ? c[1].trim() : '', image(card));
    });
    if (!cards) Object.keys(state).forEach(function (id) {
      cards++;
      push(id, state[id].url, state[id].title, null, null, '', '', '');
    });
    // Ceny z oplata ochronna dochodza chwile po ofertach.
    window.__okazjeOdczyty = (window.__okazjeOdczyty || 0) + 1;
    early = cards > 0 && !fees && window.__okazjeOdczyty < 4;
    typed = cards;
  }

  function vinted() {
    document.querySelectorAll('a[href*="/items/"]').forEach(function (a) {
      var m = /\/items\/(\d+)/.exec(a.getAttribute('href') || '');
      if (!m || seen[m[1]]) return;
      // Karta = najmniejszy element ze zdjeciem i cena poza samym linkiem, ktory opisuje tylko te jedna rzecz.
      var card = a, own = raw(a);
      for (var el = a.parentElement; el && el !== document.body; el = el.parentElement) {
        var foreign = [].some.call(el.querySelectorAll('a[href*="/items/"]'), function (x) {
          return x.getAttribute('href').indexOf('/items/' + m[1]) < 0;
        });
        if (foreign) break;
        card = el;
        if (el.querySelector('img') && amounts(raw(el).replace(own, '')).length) break;
      }
      if (!amounts(raw(card)).length) return;
      cards++;
      var img = card.querySelector('img');
      var label = a.getAttribute('title') || a.getAttribute('aria-label') || (img && img.alt) || text(a);
      label = label.replace(/^[\s,]+/, '').replace(/(,\s*[\d\s.,]+(?:zł|PLN))+[^,]*$/i, '');
      var body = raw(card), all = amounts(body);
      if (/^\s*(sprzedan[eya]|sold|zarezerwowan[eya]|reserved)\s*$/im.test(body)) { skipped.push(m[1]); return; }
      var p = card.querySelector('[data-testid$="--price-text"]');
      var price = p && amounts(raw(p)).length ? amounts(raw(p))[0] : all[Math.max(0, all.length - 2)];
      var total = all[all.length - 1];
      var c = /(?:condition|stan)\s*:\s*([^,]+)/i.exec(label);
      var cond = c ? c[1].trim() : '';
      cond = { 'new with tags': 'Nowy z metką', 'new without tags': 'Nowy bez metki', 'very good': 'Bardzo dobry',
        'good': 'Dobry', 'satisfactory': 'Zadowalający' }[cond.toLowerCase()] || cond;
      var title = label.split(/,\s*(?:brand|marka|model|condition|stan|size|rozmiar)\s*:/i)[0].trim();
      add({ id: m[1], url: 'https://www.vinted.pl/items/' + m[1], title: title || label, match: label,
        price: price, total: total > price ? total : null, place: '', cond: cond, img: image(card) });
    });
    typed = cards;
  }

  function lokalnie() {
    var conds = {};
    document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) {
      try {
        (JSON.parse(s.textContent).itemListElement || []).forEach(function (e) {
          var it = e.item || {}, c = String(it.itemCondition || '').split('/').pop();
          if (it.url) conds[new URL(it.url).pathname] = { NewCondition: 'Nowe', UsedCondition: 'Używane',
            DamagedCondition: 'Uszkodzone', RefurbishedCondition: 'Odnowione' }[c] || '';
        });
      } catch (e) { /* inny blok danych */ }
    });
    document.querySelectorAll('a[href*="/oferta/"]').forEach(function (a) {
      var u = new URL(a.href), id = u.pathname.split('/oferta/')[1];
      if (!/(^|\.)allegrolokalnie\.pl$/.test(u.hostname) || !id || seen[id]) return;
      var card = a.closest('article, .mlc-itembox') || a;
      var h = card.querySelector('.mlc-itembox__title, h3, h2');
      if (!h) return;
      cards++;
      var t = card.querySelector('.mlc-itembox__offer-type'), body = raw(card);
      var kind = t ? t.className + ' ' + text(t) : (/^\s*(Kup teraz|Licytacja|Ogłoszenie)\s*$/im.exec(body) || [''])[0];
      if (kind.trim()) typed++;
      if (!/buy_now|kup teraz/i.test(kind)) { skipped.push(id); return; } // licytacje i zwykle ogloszenia odpadaja
      var box = card.querySelectorAll('.ml-offer-price'), price = null;
      if (box.length) {
        var last = box[box.length - 1];
        var zl = last.querySelector('.ml-offer-price__dollars'), gr = last.querySelector('.ml-offer-price__cents');
        price = zl ? number(zl.textContent.replace(/\D/g, '') + '.' + ((gr ? gr.textContent : '').replace(/\D/g, '') || '0'))
          : amounts(last.textContent.replace(/\s+/g, ' ')).pop();
      }
      if (price == null) price = amounts(card.textContent.replace(/\s+/g, ' ').split(/Kup teraz/i).pop())[0];
      if (price == null) return;
      add({ id: id, url: u.origin + u.pathname, title: text(h), match: text(h), price: price, total: null,
        place: text(card.querySelector('.mlc-itembox__location')), img: image(card),
        cond: conds[u.pathname] || (/STAN:\s*NOWY/i.test(body) ? 'Nowe' : '') });
    });
  }

  function allegro() {
    // Numer oferty z adresu; reklamy maja go w przekierowaniu.
    function offer(a) {
      var u;
      try {
        u = new URL(a.href);
        if (u.pathname === '/events/clicks' && u.searchParams.get('redirect')) u = new URL(u.searchParams.get('redirect'), location.href);
      } catch (e) { return ''; }
      if (/(^|\.)allegrolokalnie\.pl$/.test(u.hostname)) return /\/oferta\//.test(u.pathname) ? 'lokalnie' + u.pathname : '';
      if (!/(^|\.)allegro\.pl$/.test(u.hostname)) return '';
      return u.searchParams.get('offerId') || (/\/oferta\/(?:.*-)?(\d{6,})$/.exec(u.pathname) || [])[1] || '';
    }
    // Cena to pierwszy element z sama kwota: "1399,49 zl z dostawa" i "277,80 zl x 5" to juz cos innego.
    function cost(card) {
      var price = null;
      [].some.call(card.querySelectorAll('p, span, div, b, strong'), function (e) {
        if (e.closest('s, del, h2, h3, button')) return false;
        var t = (e.textContent || '').replace(/\s+/g, ' ').trim();
        if (!/^(?:cena:?\s*)?\d[\d \u00a0\u202f.,]*zł$/i.test(t)) return false;
        price = amounts(t)[0];
        return true;
      });
      return price;
    }
    var root = document.querySelector('main') || document.body;
    if (/\(\s*0 ofert\s*\)/.test(raw(root).slice(0, 3000))) return; // nizej sa juz tylko podpowiedzi
    root.querySelectorAll('a[href]').forEach(function (a) {
      var id = offer(a);
      if (!id || seen[id]) return;
      // Karta: "article", a gdy go nie ma, najwiekszy element, ktory opisuje tylko te oferte.
      var card = a.closest('article');
      if (!card) {
        card = a;
        for (var el = a.parentElement; el && el !== root; el = el.parentElement) {
          var other = [].some.call(el.querySelectorAll('a[href]'), function (x) { var o = offer(x); return o && o !== id; });
          if (other) break;
          card = el;
        }
      }
      if (id.indexOf('lokalnie') === 0) { seen[id] = true; cards++; typed++; skipped.push(id); return; } // te czyta osobny serwis
      var h = card.querySelector('h2, h3'), name = h ? text(h) : '';
      if (!name) card.querySelectorAll('a[href]').forEach(function (x) { var t = text(x); if (offer(x) === id && t.length > name.length && !/zł/.test(t)) name = t; });
      if (!name) { var pic = card.querySelector('img[alt]'); name = pic ? pic.alt.trim() : ''; }
      var price = cost(card);
      if (!name) return; // link do tej samej oferty poza jej karta
      cards++; typed++;
      if (price == null) { seen[id] = true; skipped.push(id); return; }
      var body = raw(card), full = /(\d[\d \u00a0\u202f.,]*zł)\s*z\s+dostawą/i.exec(body), cond = '';
      [].forEach.call(card.querySelectorAll('dt'), function (d) {
        if (/^\s*stan:?\s*$/i.test(d.textContent) && d.nextElementSibling) cond = text(d.nextElementSibling);
      });
      if (!cond) cond = (/(?:^|\n)\s*Stan:?\s*([^\n]+)/i.exec(body) || [])[1] || 'Nowe'; // przy nowych Allegro nie pisze stanu
      add({ id: id, url: 'https://allegro.pl/oferta/' + id, title: name, match: name, price: price, total: null,
        place: full ? full[1].replace(/\s+/g, ' ').trim() + ' z dostawą' : '', cond: cond.trim(), img: image(card) });
    });
  }

  if (/olx\.pl$/.test(host)) olx();
  else if (/vinted\.pl$/.test(host)) vinted();
  else if (/allegrolokalnie\.pl$/.test(host)) lokalnie();
  else if (/(^|\.)allegro\.pl$/.test(host)) allegro();

  // Strona ochrony Allegro: albo zadanie do zrobienia, albo (t=bv) odmowa, przy ktorej nie ma czego potwierdzac.
  var guard = document.querySelector('iframe[src*="captcha-delivery.com"]'), refused = guard && /[?&]t=bv(&|$)/.test(guard.src);

  var state = 'wait', body = raw(document.body);
  if (cards) state = early ? 'wait' : typed ? 'ok' : 'changed';
  else if (refused || /zostałeś zablokowany/i.test(body.slice(0, 2000))) state = 'blocked';
  else if (document.readyState === 'complete') {
    // Tylko widoczne okno weryfikacji; ukryta ramka na zwyklej stronie nic nie znaczy.
    var frame = [].some.call(document.querySelectorAll('iframe[src*="captcha"], iframe[src*="challenge"], #challenge-form, #cf-challenge-running'),
      function (x) { return x.getBoundingClientRect().height > 40; });
    if (frame || /just a moment|captcha|access denied|attention required/i.test(document.title) ||
        (body.length < 3000 && /człowiekiem|captcha|nie jesteś robotem|verify you are human|access denied/i.test(body))) state = 'check';
    else if (/nie znaleźliśmy|nie znaleziono|brak wyników|znaleźliśmy 0 |(^|\D)0 (wyników|ogłoszeń|ofert|results)|no items found|brak ofert/i.test(body)) state = 'empty';
    else if (/(^|\n)\s*(filtr|filter|sortuj)/i.test(body)) {
      // Strona wynikow jest gotowa, ale przez dluzszy czas nie ma na niej zadnej oferty.
      window.__okazjePuste = (window.__okazjePuste || 0) + 1;
      if (window.__okazjePuste > 12) state = 'empty';
    }
  }
  // Nazwa otwartego dzialu, tylko do dziennika: czy adres kategorii prowadzi tam, gdzie powinien.
  var h1 = document.querySelector('h1'), box = document.querySelector('input[name="search_text"], input[type="search"], input[id*="search"]');
  var dzial = [h1 ? text(h1) : '', box ? box.placeholder : '', document.title].join(' / ').slice(0, 160);
  return JSON.stringify({ state: state, offers: offers, inne: skipped, dzial: dzial, tekst: cards ? '' : guard ? 'ochrona ' + (/[?&]t=(\w+)/.exec(guard.src) || [])[1] : body.replace(/\s+/g, ' ').slice(0, 400) });
})();
