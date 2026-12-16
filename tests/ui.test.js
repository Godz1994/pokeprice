// Test dell'interfaccia (v24). Serve la cartella in locale, simula TCGdex e le immagini, prova 390px, 1440px
// e 390px con "riduci movimento". Uso: node tests/ui.test.js [--shots]  (screenshot in tests/out/, ignorata da git)
// Richiede Playwright (già installato nell'ambiente cloud). NON usa dati veri: TCGdex e immagini sono finti.
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', 'app');
const OUT = path.join(__dirname, 'out');
const SHOTS = process.argv.includes('--shots');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };

/* ---------- dati finti TCGdex ---------- */
const SETS = [
  { id: 'old77', name: 'Set Vecchio', serie: 'base', official: 77, total: 77 }, // v30: due set con lo stesso totale (TCGdex li dà dal più vecchio)
  { id: 'swsh7', name: 'Evolving Skies', serie: 'swsh', official: 203, total: 237 },
  { id: 'sv08', name: 'Surging Sparks', serie: 'sv', official: 191, total: 252 },
  { id: 'swsh8', name: 'Fusion Strike', serie: 'swsh', official: 264, total: 284 },
  { id: '30th', name: '30th Celebration', serie: 'me', official: 160, total: 160 },
  { id: 'new77', name: 'Set Nuovo', serie: 'sv', official: 77, total: 77 },
  { id: 'tgset', name: 'TG Set', serie: 'sv', official: 30, total: 30 }, // v32: carta con sigla TG
];
const NAMES = { 'swsh7-218': 'Rayquaza VMAX', 'sv08-238': 'Pikachu ex', 'swsh8-271': 'Gengar VMAX', '30th-157': 'Mewtwo ex', 'sv08-025': 'Pikachu', 'swsh7-001': 'Pinsir', 'tgset-TG12': 'Carta TG' };
const PRICE = { 'swsh7-218': 400, 'sv08-238': 250, 'swsh8-271': 180, '30th-157': 60, 'sv08-025': 0.4, 'swsh7-001': 0.1 };
const setOf = (id) => SETS.find((s) => id.startsWith(s.id + '-'));
const brief = (id) => { const s = setOf(id); const lid = id.slice(s.id.length + 1); return { id, localId: lid, name: NAMES[id] || `Carta ${lid}`, image: `https://assets.tcgdex.net/en/${s.serie}/${s.id}/${lid}` }; };
function card(id) {
  const s = setOf(id); if (!s) return null;
  const p = PRICE[id] ?? 1.5;
  return { ...brief(id), rarity: 'Rare', set: { id: s.id, name: s.name, cardCount: { official: s.official, total: s.total } },
    variants: { normal: true, reverse: true, holo: false },
    pricing: { cardmarket: { updated: '2026-12-03T00:00:00.000Z', unit: 'EUR', avg: p, low: p * 0.8, trend: p, avg1: p, avg7: p * 0.95, avg30: p * 0.9, 'avg-holo': p * 1.5, 'trend-holo': p * 1.5, 'low-holo': p * 1.2 },
      tcgplayer: { updated: '2026-12-03', unit: 'USD', normal: { marketPrice: p * 1.1 } } } };
}
// v39: carte giapponesi finte (i nomi e gli elenchi mancanti vengono dai dati veri di ja-data.js)
const JA = { SV2a: { name: 'ポケモンカード151', official: 165, total: 210, cards: [['001', 'フシギダネ', 1], ['025', 'ピカチュウ', 25], ['173', 'ピカチュウ', 25]] }, XY2: { name: 'ワイルドブレイズ', official: 80, total: 80, cards: [] }, ADV2: { name: '砂漠のきせき', official: 53, total: 53, cards: [] },
  SV6a: { name: 'ナイトワンダラー', official: 64, total: 94, cards: [['020', 'ヨノワール', 477]] }, SV7a: { name: '楽園ドラゴーナ', official: 64, total: 94, cards: [['020', 'ラティオス', 381]] } };
const jaBrief = (sid, c) => ({ id: sid + '-' + c[0], localId: c[0], name: c[1], image: 'https://assets.tcgdex.net/ja/SV/' + sid + '/' + c[0] });
function apiJa(u, p) {
  const head = (k) => ({ id: k, name: JA[k].name, cardCount: { official: JA[k].official, total: JA[k].total } }), all = Object.keys(JA).flatMap((k) => JA[k].cards.map((c) => [k, c]));
  if (p === '/sets') return Object.keys(JA).map(head);
  let m;
  if ((m = p.match(/^\/sets\/([^/]+)$/))) return JA[m[1]] ? { ...head(m[1]), cards: JA[m[1]].cards.map((c) => jaBrief(m[1], c)) } : null;
  if ((m = p.match(/^\/cards\/([^/]+)$/))) { const x = all.find(([k, c]) => k + '-' + c[0] === m[1]); return x ? { ...jaBrief(...x), rarity: 'Common', dexId: [x[1][2]], set: head(x[0]), variants: { normal: true }, pricing: { cardmarket: { updated: '2026-12-03T00:00:00.000Z', unit: 'EUR', trend: 12, avg: 12, avg1: 12, avg7: 12, avg30: 12, low: 9 } } } : null; }
  if (p === '/cards') { const n = u.searchParams.get('name'), d = (u.searchParams.get('dexId') || '').replace('eq:', ''); return all.filter(([, c]) => (n ? c[1].includes(n) : String(c[2]) === d)).map((x) => jaBrief(...x)); }
  return null;
}
function api(url) {
  const u = new URL(url), p = u.pathname.replace(/^\/v2\/(en|it)/, '');
  if (/^\/v2\/ja\//.test(u.pathname)) return apiJa(u, u.pathname.slice(6));
  if (p === '/sets') return SETS.map((s) => ({ id: s.id, name: s.name, logo: `https://assets.tcgdex.net/en/${s.serie}/${s.id}/logo`, cardCount: { official: s.official, total: s.total } }));
  let m;
  if ((m = p.match(/^\/sets\/([^/]+)$/))) {
    const s = SETS.find((x) => x.id === decodeURIComponent(m[1])); if (!s) return null;
    const ids = Object.keys(NAMES).filter((id) => id.startsWith(s.id + '-'));
    for (let i = 2; i <= 12; i++) ids.push(`${s.id}-${String(i).padStart(3, '0')}`);
    return { id: s.id, name: s.name, serie: { id: s.serie }, cardCount: { official: s.official, total: s.total }, cards: [...new Set(ids)].map(brief) };
  }
  if ((m = p.match(/^\/cards\/([^/]+)$/))) return card(decodeURIComponent(m[1]));
  if (p === '/cards') { const q = (u.searchParams.get('name') || '').toLowerCase(); return Object.keys(NAMES).filter((id) => NAMES[id].toLowerCase().includes(q)).map(brief); }
  return null;
}

/* ---------- server statico ---------- */
function serve() {
  return new Promise((ok) => {
    const srv = http.createServer((req, res) => {
      let f = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (f.endsWith('/')) f += 'index.html';
      const fp = path.join(ROOT, path.normalize(f));
      if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(fp)] || 'application/octet-stream' }); fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => ok(srv));
  });
}

const TODAY = new Date();
const day = (n) => { const d = new Date(TODAY); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
const SEED = {
  pp_lang: 'en',
  pp_coll: { // uno con prezzo di acquisto, uno con varianti, uno senza nulla
    'swsh7-218': { qty: 1, name: 'Rayquaza VMAX', setName: 'Evolving Skies', buy: 300 },
    'sv08-025': { qty: 3, name: 'Pikachu', setName: 'Surging Sparks', v: { normal: 2, reverse: 1, holo: 0 } },
    'swsh8-271': { qty: 1, name: 'Gengar VMAX', setName: 'Fusion Strike', cond: 'LP' },
  },
  pp_wish: { '30th-157': { name: 'Mewtwo ex', setName: '30th Celebration', target: 70 } },
  pp_hist: { [day(3)]: 500, [day(1)]: 520 }, // 2+ giorni di storico: copre il bug v23 (assegnazione a costante)
};

async function run(browser, base, png, label, opt) {
  const ctx = await browser.newContext({ ...opt, serviceWorkers: 'block' });
  const ios = /iPhone/.test(opt.userAgent || ''), mobile = !!opt.hasTouch;
  let offline = false; // v25: simula TCGdex irraggiungibile
  const insecure = base.replace('127.0.0.1', 'pp.invalid'); // v31: come un indirizzo http di rete (contesto non sicuro)
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await ctx.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith(base)) return route.continue();
    if (u.startsWith(insecure)) return route.continue({ url: base + u.slice(insecure.length) }); // v31: stesso sito da un indirizzo http non sicuro
    if (offline && u.startsWith('https://api.tcgdex.net/')) return route.abort('internetdisconnected');
    if (u.startsWith('https://api.tcgdex.net/')) { const j = api(u); return j ? route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(j) }) : route.fulfill({ status: 404, body: '' }); }
    if (u.startsWith('https://assets.tcgdex.net/')) return route.fulfill({ status: 200, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: png });
    if (/tesseract/.test(u)) return route.fulfill({ status: 200, contentType: 'text/javascript', body: 'window.Tesseract = { createWorker: async () => ({ setParameters: async () => {}, terminate: async () => {}, recognize: async () => { await new Promise((r) => setTimeout(r, 40)); return { data: { text: window.__ocr || "" } }; } }) };' }); // v36: lettore finto, legge window.__ocr
    return route.fulfill({ status: 404, body: '' }); // pokemontcg.io, Scrydex, Limitless, CDN: non raggiungibili
  });
  await page.addInitScript((seed) => {
    if (!sessionStorage.getItem('seeded')) { for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v)); sessionStorage.setItem('seeded', '1'); }
    window.__shared = null; // menu Condividi finto: registra il file
    navigator.canShare = (d) => !!(d && d.files && d.files.length);
    navigator.share = async (d) => { const f = d.files[0]; const url = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); }); window.__shared = { name: f.name, type: f.type, size: f.size, url }; };
  }, SEED);
  const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(OUT, `${label}-${n}.png`) }); };
  const noHScroll = async (where) => { const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); assert(w[0] <= w[1] + 1, `${label} ${where}: scroll orizzontale ${w}`); };
  const tab = async (t) => { if (await page.isVisible('#home')) { await page.click('#home'); await page.waitForTimeout(120); } if (t !== 'home') await page.click('.p-' + t); await page.waitForTimeout(250); }; // v38: si passa sempre dall'isola

  await page.goto(base + '/index.html'); await page.waitForSelector('#view *'); await page.waitForTimeout(600); await shot('home'); await noHScroll('home');
  // v37: Home fissa con l'isola a cubetti: niente carosello, disegno presente e fermo, cartelli dentro lo schermo e non sovrapposti
  assert.strictEqual(await page.locator('.dots,.bgs,[aria-roledescription="carosello"]').count(), 0, 'nessun carosello');
  const isle = await page.evaluate(async () => { const c = document.querySelector('#town canvas'), d = () => c.toDataURL().length, a = d(); await new Promise((r) => setTimeout(r, 500));
    const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < x.length; i += 404) s.add(x[i] + ',' + x[i + 1] + ',' + x[i + 2]);
    const R = [...document.querySelectorAll('.place')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
    return { still: a === d() && document.querySelector('#hx').getAnimations({ subtree: true }).length === 0, colors: s.size, n: R.length, out: R.some((r) => r[0] < 0 || r[2] > innerWidth), over: R.some((p, i) => R.some((q, j) => j > i && p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3])) }; });
  assert(isle.still && isle.colors > 100 && isle.n === 5 && !isle.out && !isle.over, 'isola in Home ' + JSON.stringify(isle));
  for (const [go, want] of [['search', 'search'], ['sets', 'sets'], ['scan', 'scan'], ['coll', 'coll'], ['spese', 'coll']]) { // ogni cartello porta al suo posto
    await page.click('.p-' + go); await page.waitForTimeout(120); assert.strictEqual(({ Cerca: 'search', Set: 'sets', Scanner: 'scan', Collezione: 'coll' })[await page.textContent('#title')], want, 'cartello ' + go);
    if (want === 'coll') assert.strictEqual(await page.getAttribute('#cseg button.on', 'data-c'), go === 'spese' ? 'spese' : 'own', 'voce giusta per ' + go);
    if (go === 'spese') await page.click('#cseg [data-c="own"]'); await tab('home'); }
  // v39: in Home nessun importo e nessun promemoria, solo il diorama alto quanto lo schermo; si tocca anche l'oggetto sopra il cartello
  assert(!/€/.test(await page.evaluate(() => document.body.innerText)) && await page.locator('.nudge, .num, .top3').count() === 0, 'Home senza importi');
  const fill = await page.evaluate(() => { const r = document.querySelector('#town').getBoundingClientRect(); return innerHeight - r.bottom; }); assert(Math.abs(fill) < 3, 'diorama a tutto schermo ' + fill);
  { const r = await page.locator('.p-sets').boundingBox(); await page.mouse.click(r.x + r.width / 2, r.y - 40); await page.waitForTimeout(150); assert.strictEqual(await page.textContent('#title'), 'Set', 'tocco sull’oggetto'); }
  // v40: tre strati (isola, luce, movimento); il cartello col fuoco illumina il suo oggetto; fuori dall'isola il tocco non porta da nessuna parte
  await tab('home'); { const lay = await page.evaluate(() => [...document.querySelectorAll('#town canvas')].map((c) => c.className).join()); assert.strictEqual(lay, 'base,hl,fx', 'strati ' + lay);
    await page.focus('.p-coll'); assert(await page.evaluate(() => document.querySelector('.p-coll').classList.contains('on') && document.querySelector('#town .hl').getContext('2d').getImageData(0, 0, 4000, 4000).data.some((v, i) => i % 4 === 3 && v > 0)), 'luce sull’album');
    await page.mouse.click(3, 80); await page.waitForTimeout(150); assert(await page.isVisible('#town'), 'il cielo non è un bottone'); }
  await tab('coll');
  // v25: promemoria backup in Collezione (3 carte, mai fatto un backup); "Più tardi" lo zittisce per 7 giorni
  assert(/Non hai ancora un backup/.test(await page.textContent('.safe')), 'promemoria backup in Collezione');
  await page.click('.safe [data-nb="later"]'); assert.strictEqual(await page.locator('.safe .nudge').count(), 0, 'più tardi');
  assert(await page.evaluate(() => JSON.parse(localStorage.getItem('pp_bsnooze')) > Date.now() + 6 * 864e5), 'rinvio 7 giorni');
  await page.evaluate(() => localStorage.removeItem('pp_bsnooze'));

  await tab('search'); await page.fill('#q', 'pikachu'); await page.press('#q', 'Enter');
  await page.waitForSelector('#res .card'); assert.strictEqual(await page.locator('#res .card').count(), 2, 'ricerca pikachu'); await noHScroll('cerca');
  // v40: lente nel campo; scheda in sezioni; la carta a tutto schermo (clic o pressione lunga), Esc chiude solo lei
  assert(await page.isVisible('#sf .sic svg'), 'lente nella ricerca');
  await page.click('#res .card'); await page.waitForSelector('#cimg'); assert(await page.locator('#pane section.cs h3').count() >= 3, 'scheda in sezioni');
  { const r = await page.locator('#cimg').boundingBox(); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); await page.waitForTimeout(600); assert(await page.isVisible('#zoom .zcard'), 'pressione lunga: carta da vicino'); await page.mouse.up(); await page.waitForTimeout(100); assert(await page.isVisible('#zoom'), 'resta aperta dopo il rilascio');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300); assert(!(await page.isVisible('#zoom')) && await page.isVisible('#cimg'), 'Esc chiude la carta e lascia la scheda'); await page.click('#cx'); await page.waitForTimeout(200); }
  // v26 (L4): ordine per prezzo (scarica i prezzi), filtro per set, ricerca con numero/totale e promo
  await page.selectOption('#rsort', 'price-desc'); await page.waitForFunction(() => document.querySelectorAll('#res .card .sp').length === 2);
  assert.deepStrictEqual(await page.$$eval('#res .card', (r) => r.map((x) => x.dataset.id)), ['sv08-238', 'sv08-025'], 'ordine per prezzo');
  await page.selectOption('#rsort', 'price-asc'); await page.waitForTimeout(100);
  assert.deepStrictEqual(await page.$$eval('#res .card', (r) => r.map((x) => x.dataset.id)), ['sv08-025', 'sv08-238'], 'prezzo crescente');
  assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pp_ssort'))), 'price-asc', 'ordine ricordato');
  await page.selectOption('#rsort', 'new');
  await page.fill('#q', 'a'); await page.press('#q', 'Enter'); await page.waitForSelector('#rset');
  const nAll = await page.locator('#res .card').count();
  await page.selectOption('#rset', 'swsh7'); await page.waitForTimeout(100);
  const ids7 = await page.$$eval('#res .card', (r) => r.map((x) => x.dataset.id));
  assert(ids7.length > 0 && ids7.length < nAll && ids7.every((id) => id.startsWith('swsh7-')), 'filtro set nei risultati');
  assert(/in Evolving Skies/.test(await page.textContent('#res')), 'titolo con il set');
  await page.fill('#q', '025/191'); await page.press('#q', 'Enter'); await page.waitForSelector('#res .card');
  assert.deepStrictEqual(await page.$$eval('#res .card', (r) => r.map((x) => x.dataset.id)), ['sv08-025'], 'ricerca 025/191');
  await page.fill('#q', '025/999'); await page.press('#q', 'Enter'); await page.waitForSelector('#res .empty');
  assert(/Nessuna carta numero 025 in un set da 999/.test(await page.textContent('#res')), 'totale sbagliato');
  // v30: più set con lo stesso totale -> prima il più recente
  await page.fill('#q', '005/77'); await page.press('#q', 'Enter'); await page.waitForFunction(() => document.querySelectorAll('#res .card').length === 2);
  assert.deepStrictEqual(await page.$$eval('#res .card', (r) => r.map((x) => x.dataset.id)), ['new77-005', 'old77-005'], 'stesso totale: prima il set più recente');
  // v32: sigla TG/GG risolta dal totale anche senza nome, e con nome
  await page.fill('#q', 'TG12/TG30'); await page.press('#q', 'Enter'); await page.waitForSelector('#res .card');
  assert.deepStrictEqual(await page.$$eval('#res .card', (r) => r.map((x) => x.dataset.id)), ['tgset-TG12'], 'TG12/TG30 senza nome');
  await page.fill('#q', 'Carta TG TG12/TG30'); await page.press('#q', 'Enter'); await page.waitForSelector('#res .card');
  assert.deepStrictEqual(await page.$$eval('#res .card', (r) => r.map((x) => x.dataset.id)), ['tgset-TG12'], 'TG12/TG30 con nome');
  await page.fill('#q', '025'); await page.press('#q', 'Enter'); await page.waitForSelector('#res .empty');
  assert(/Scrivi anche il totale/.test(await page.textContent('#res')), 'solo numero');
  await page.fill('#q', 'pikachu'); await page.press('#q', 'Enter'); await page.waitForSelector('#res .card');
  await shot('cerca');

  // v35 (F): Possedute / Mancanti nei risultati, combinati con set e ordine, e ritorno a Tutte
  assert.strictEqual(await page.locator('#sfown button').count(), 3, 'tre pulsanti filtro');
  await page.click('#sfown button[data-o="owned"]'); await page.waitForTimeout(100);
  assert.deepStrictEqual(await page.$$eval('#res .card', (r) => r.map((x) => x.dataset.id)), ['sv08-025'], 'solo possedute');
  assert.strictEqual(await page.locator('#sfown button[data-o="owned"]').getAttribute('aria-pressed'), 'true', 'aria-pressed');
  await page.click('#sfown button[data-o="missing"]'); await page.waitForTimeout(100);
  assert.deepStrictEqual(await page.$$eval('#res .card', (r) => r.map((x) => x.dataset.id)), ['sv08-238'], 'solo mancanti');
  // prezzi scaricati dopo il cambio filtro con ordine per prezzo
  await page.selectOption('#rsort', 'price-asc'); await page.click('#sfown button[data-o="missing"]');
  await page.waitForFunction(() => document.querySelectorAll('#res .card .sp').length === 1);
  await page.selectOption('#rsort', 'new');
  // nessun risultato col filtro: messaggio chiaro e pulsanti ancora visibili
  await page.fill('#q', 'Rayquaza'); await page.press('#q', 'Enter'); await page.waitForSelector('#res .card');
  await page.click('#sfown button[data-o="missing"]'); await page.waitForSelector('#res .empty');
  assert(/Le hai già tutte/.test(await page.textContent('#res')), 'messaggio nessun mancante');
  assert.strictEqual(await page.locator('#sfown button').count(), 3, 'pulsanti ancora visibili');
  // nuova ricerca: torna a Tutte e il filtro non è salvato
  await page.fill('#q', 'pikachu'); await page.press('#q', 'Enter'); await page.waitForSelector('#sfown button[data-o="all"].on');
  assert.strictEqual(await page.locator('#res .card').count(), 2, 'nuova ricerca: Tutte');
  assert.strictEqual(await page.evaluate(() => localStorage.getItem('pp_sfown')), null, 'filtro non salvato');
  // combinazione con il filtro set (serve una ricerca con più set)
  await page.fill('#q', 'a'); await page.press('#q', 'Enter'); await page.waitForSelector('#rset');
  await page.selectOption('#rset', 'swsh7'); await page.waitForTimeout(100);
  await page.click('#sfown button[data-o="owned"]'); await page.waitForTimeout(100);
  assert.deepStrictEqual(await page.$$eval('#res .card', (r) => r.map((x) => x.dataset.id)), ['swsh7-218'], 'possedute + set');
  await page.click('#sfown button[data-o="missing"]'); await page.waitForSelector('#res .empty');
  assert(/Le hai già tutte/.test(await page.textContent('#res')), 'mancanti + set: nessun risultato');
  await page.fill('#q', 'pikachu'); await page.press('#q', 'Enter'); await page.waitForSelector('#sfown button[data-o="all"].on');
  await noHScroll('cerca filtri');

  await tab('sets'); await page.waitForTimeout(400); await noHScroll('set');

  await tab('coll'); await page.waitForSelector('#crows .row'); await page.waitForTimeout(500);
  assert.strictEqual(await page.locator('#crows .row').count(), 3, 'righe collezione');
  const sum = await page.textContent('#csum');
  assert(/Speso/.test(sum) && /1 carta su 3/.test(sum), 'riepilogo guadagno: ' + sum);
  assert(/\+100,00/.test(sum.replace(/\s/g, '')), 'guadagno Rayquaza 400-300: ' + sum);
  assert(/Dal /.test(sum), 'storico valore con 2+ giorni');
  assert.strictEqual(await page.$eval('#crows .row', (r) => r.dataset.id), 'swsh7-218', 'ordine per valore');
  // v27 (P5): statistiche
  await page.click('#cstat summary'); await page.waitForSelector('#cstat .srow');
  assert.deepStrictEqual(await page.$$eval('#cstat .srow', (r) => r.map((x) => x.dataset.id)), ['swsh7-218', 'swsh8-271', 'sv08-025'], 'carte più care');
  const stx = await page.textContent('#cstat');
  assert(/Valore per set/.test(stx) && /Evolving Skies/.test(stx) && /Rare/.test(stx) && /3 carte/.test(stx), 'statistiche per set e rarità');
  await noHScroll('statistiche'); await shot('statistiche');
  await page.click('#cstat summary');
  // v27 (L5): tastiera e ruoli
  const rr = await page.$eval('#crows .row', (r) => [r.getAttribute('role'), r.getAttribute('tabindex'), r.getAttribute('aria-label')]);
  assert.deepStrictEqual(rr, ['button', '0', 'Rayquaza VMAX'], 'riga accessibile');
  await page.focus('#crows .row[data-id="swsh7-218"]'); await page.keyboard.press('Enter'); await page.waitForSelector('#cx');
  assert.strictEqual(await page.$eval('#cx', (b) => b.getAttribute('aria-label')), 'Chiudi', 'chiudi con etichetta');
  const small = await page.$$eval('#pane button, header button', (bs) => bs.filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(), a = getComputedStyle(b, '::after'); const h = Math.max(r.height, parseFloat(a.height) || 0), w = Math.max(r.width, parseFloat(a.width) || 0); return h < 43.5 || (w < 43.5 && !b.closest('.conds')) ? (b.id || b.className || b.textContent.trim().slice(0, 20)) + ' ' + Math.round(w) + 'x' + Math.round(h) : null; }).filter(Boolean));
  assert.deepStrictEqual(small, [], 'tocchi sotto 44px nella scheda');
  // v30 (L5): la scheda è un dialogo, prende il fuoco e si chiude con Esc
  assert.deepStrictEqual(await page.$eval('#pane', (p) => [p.getAttribute('role'), p.getAttribute('aria-modal'), document.activeElement === p || p.contains(document.activeElement)]), ['dialog', 'true', true], 'scheda come dialogo con il fuoco');
  await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('#sheet').classList.contains('open'));
  await page.waitForTimeout(300);
  // v30: Esc mentre la scheda carica i prezzi -> resta chiusa quando i dati arrivano (prima si riapriva da sola)
  await page.evaluate(() => { document.querySelector('#crows .row[data-id="swsh8-271"]').click(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  await page.waitForTimeout(400);
  assert.strictEqual(await page.$eval('#sheet', (s) => s.classList.contains('open')), false, 'scheda chiusa durante il caricamento resta chiusa');
  assert.strictEqual(await page.textContent('#title'), 'Collezione', 'titolo della sezione');
  await shot('coll');
  await page.fill('#cq', 'gengar'); await page.waitForTimeout(100);
  assert.deepStrictEqual(await page.$$eval('#crows .row', (r) => r.map((x) => x.dataset.id)), ['swsh8-271'], 'ricerca nella collezione');
  await page.fill('#cq', 'zzz'); assert(/Nessuna carta trovata/.test(await page.textContent('#crows')), 'nessun risultato');
  await page.fill('#cq', ''); await page.selectOption('#cset', 'Surging Sparks');
  assert.deepStrictEqual(await page.$$eval('#crows .row', (r) => r.map((x) => x.dataset.id)), ['sv08-025'], 'filtro set');
  await page.selectOption('#cset', ''); await page.selectOption('#csort', 'name');
  assert.deepStrictEqual(await page.$$eval('#crows .row', (r) => r.map((x) => x.dataset.id)), ['swsh8-271', 'sv08-025', 'swsh7-218'], 'ordine per nome');
  assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pp_csort'))), 'name', 'ordine ricordato');
  await page.selectOption('#csort', 'value'); await noHScroll('collezione');

  // scheda carta: prezzo di acquisto
  await page.click('#crows .row[data-id="swsh8-271"]'); await page.waitForSelector('#bui');
  assert(/Facoltativo/.test(await page.textContent('#bumsg')), 'messaggio iniziale acquisto');
  await page.fill('#bui', 'abc'); await page.click('#bus'); assert(/non valido/.test(await page.textContent('#bumsg')), 'importo non valido');
  await page.fill('#bui', '200'); await page.click('#bus');
  const bm = (await page.textContent('#bumsg')).replace(/\s/g, '');
  assert(/Speso200,00/.test(bm) && /−20,00/.test(bm), 'perdita Gengar 180-200: ' + bm);
  assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pp_coll'))['swsh8-271'].buy), 200, 'buy salvato');
  assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pp_coll'))['swsh8-271'].cond), 'LP', 'condizione conservata');
  await page.evaluate(() => { const p = document.querySelector('#pane'); p.scrollTop = p.scrollHeight; }); await page.waitForTimeout(200);
  await shot('scheda');
  // condividi
  await page.click('#shr'); await page.waitForFunction(() => window.__shared, null, { timeout: 8000 });
  const sh = await page.evaluate(() => window.__shared);
  assert(sh.type === 'image/png' && sh.size > 20000 && sh.name === 'pokeprice-swsh8-271.png', 'immagine condivisa ' + JSON.stringify({ ...sh, url: undefined }));
  if (SHOTS) fs.writeFileSync(path.join(OUT, `${label}-condividi.png`), Buffer.from(sh.url.split(',')[1], 'base64'));
  await page.click('#cx'); await page.waitForSelector('#crows .row');
  await page.waitForTimeout(300);
  assert(/2 carte su 3/.test(await page.textContent('#csum')), 'riepilogo aggiornato dopo acquisto');

  // v25: salvataggio che fallisce -> barra rossa con "Salva un backup ora"; quando torna a funzionare sparisce
  assert(await page.isHidden('#savebar'), 'barra nascosta');
  await page.evaluate(() => { window.__realSet = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'pp_coll') throw new DOMException('pieno', 'QuotaExceededError'); return window.__realSet.call(this, k, v); }; });
  await page.click('#crows .row[data-id="sv08-025"]'); await page.waitForSelector('#bui'); await page.fill('#bui', '1'); await page.click('#bus');
  await page.waitForSelector('#savebar:not([hidden])'); assert(/Non riesco a salvare/.test(await page.textContent('#savebar')), 'barra errore salvataggio');
  assert(await page.evaluate(() => window.__pp.saveBroken), 'stato errore');
  await shot('salvataggio-fallito');
  await page.evaluate(() => { Storage.prototype.setItem = window.__realSet; });
  await page.fill('#bui', '2'); await page.click('#bus'); await page.waitForSelector('#savebar', { state: 'hidden' });
  assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pp_coll'))['sv08-025'].buy), 2, 'salvato dopo il ripristino');
  await page.click('#cx'); await page.waitForSelector('#crows .row');

  // v37: in Home il valore e le tre carte più preziose (Rayquaza 400 € per prima); toccandola si apre la scheda
  await tab('home'); assert(!/€/.test(await page.evaluate(() => document.querySelector('#view').innerText)), 'Home senza importi anche con i prezzi caricati'); await shot('home-prezzi'); await noHScroll('home');
  // v37: Spese. Prezzo pagato dalla lista, vendita di una copia, modifica, annullamento
  const ls = (k) => page.evaluate((x) => JSON.parse(localStorage.getItem(x)), k);
  await page.click('.p-spese'); await page.waitForSelector('#spsum .ledger'); await noHScroll('spese');
  assert.strictEqual(await page.locator('#pfl .prow').count(), 3, 'tre carte da compilare');
  const pin = page.locator('#pfl .prow[data-id="swsh8-271"] input');
  await pin.fill('boh'); await pin.blur(); assert.strictEqual((await ls('pp_coll'))['swsh8-271'].buy, 200, 'importo non valido non salva');
  await pin.fill('150,50'); await pin.blur(); assert.strictEqual((await ls('pp_coll'))['swsh8-271'].buy, 150.5, 'prezzo pagato dalla lista');
  assert(/456,50/.test(await page.textContent('#spsum')), 'speso 300 + 150,50 + 3x2: ' + await page.textContent('#spsum'));
  await page.click('#spadd'); await page.fill('#sq', 'pika'); await page.click('#sl .row[data-id="sv08-025"]'); await page.waitForSelector('#sv');
  assert.strictEqual(await page.inputValue('#sc'), '2,00', 'prezzo pagato già scritto');
  await page.click('#ss'); assert.strictEqual(await ls('pp_sales'), null, 'senza prezzo di vendita non salva');
  await page.click('#sp'); await page.click('#sp'); await page.click('#sp', { force: true }); assert.strictEqual(await page.textContent('#sn'), '3', 'non più delle copie che hai'); await page.click('#sm');
  await page.fill('#sv', '5'); assert(/Guadagno \+6,00/.test((await page.textContent('#sres')).replace(/\s/g, ' ')), 'anteprima guadagno: ' + await page.textContent('#sres'));
  await page.waitForTimeout(300); await shot('vendita'); await page.evaluate(() => { const b = document.querySelector('#ss'); b.click(); b.click(); }); await page.waitForSelector('.srw');
  let cs = await ls('pp_coll'), sl = await ls('pp_sales');
  assert(sl.length === 1 && sl[0].qty === 2 && sl[0].cost === 2 && sl[0].price === 5 && sl[0].id === 'sv08-025', 'vendita salvata ' + JSON.stringify(sl));
  assert(cs['sv08-025'].qty === 1 && cs['sv08-025'].v.reverse === 1 && cs['sv08-025'].buy === 2, 'tolte le due Normali ' + JSON.stringify(cs['sv08-025']));
  await page.waitForTimeout(300); const led = (await page.textContent('#spsum')).replace(/\s/g, ' '); assert(/\+6,00/.test(led) && /10,00/.test(led) && /456,50/.test(led), 'conti dopo la vendita: ' + led);
  await shot('spese'); await noHScroll('spese vendute');
  await page.click('.srw'); await page.waitForSelector('#su'); await page.fill('#sv', '1'); assert(/Perdita −2,00/.test((await page.textContent('#sres')).replace(/\s/g, ' ')), 'perdita'); await page.click('#ss'); await page.waitForSelector('.srw .down');
  await page.click('.srw'); await page.waitForSelector('#su'); await page.click('#su'); await page.waitForFunction(() => !document.querySelector('.srw'));
  cs = await ls('pp_coll'); assert(cs['sv08-025'].qty === 3 && cs['sv08-025'].v.normal === 2 && cs['sv08-025'].v.reverse === 1 && (await ls('pp_sales')).length === 0, 'copie rimesse ' + JSON.stringify(cs['sv08-025']));
  // carta venduta tempo fa, mai stata in collezione, senza sapere quanto era costata; il nome non deve diventare HTML
  await page.click('#spadd'); await page.fill('#sq', 'Vecchia <b>x</b>'); await page.click('#sman'); await page.fill('#sv', '12,50'); await page.click('#ss'); await page.waitForSelector('.srw');
  assert(/Vecchia <b>x<\/b>/.test(await page.textContent('.srw')) && /senza prezzo pagato/.test(await page.textContent('#spsum')), 'vendita a mano');
  // dalla scheda della carta, vendendo l'ultima copia; poi la vendita eliminata non tocca la collezione
  await page.click('#pfl .prow[data-id="swsh8-271"] .t'); await page.waitForSelector('#sellb'); await page.click('#sellb'); await page.fill('#sv', '160,5'); await page.click('#ss'); await page.waitForFunction(() => document.querySelectorAll('.srw').length === 2);
  assert(!(await ls('pp_coll'))['swsh8-271'], 'ultima copia tolta');
  assert((await page.evaluate(() => window.__pp.backupText())).includes('160.5'), 'vendite nel backup');
  await page.click('.srw >> nth=0'); await page.waitForSelector('#su'); await page.click('#su'); await page.waitForFunction(() => document.querySelectorAll('.srw').length === 1);
  const back = (await ls('pp_coll'))['swsh8-271']; assert(back.cond === 'LP' && back.buy === 150.5 && back.name === 'Gengar VMAX', 'carta rimessa com’era ' + JSON.stringify(back));
  page.once('dialog', (d) => d.accept()); await page.click('.srw'); await page.waitForSelector('#sx'); await page.click('#sx'); await page.waitForFunction(() => !document.querySelector('.srw'));
  await page.click('#cseg [data-c="own"]'); await page.waitForSelector('#crows .row');

  // v38: si torna all'isola anche col gesto "indietro"; con una scheda aperta "indietro" chiude prima quella
  assert.strictEqual(await page.locator('nav').count(), 0, 'niente barra in basso');
  const goBack = async () => { await page.evaluate(() => history.back()); await page.waitForTimeout(300); };
  await page.click('#crows .crow[data-id="swsh7-218"] .t'); await page.waitForSelector('#bui'); await goBack();
  assert(!(await page.$eval('#sheet', (x) => x.classList.contains('open'))) && await page.textContent('#title') === 'Collezione', 'indietro chiude la scheda');
  await goBack(); assert(await page.isVisible('.p-coll') && await page.isHidden('#home'), 'indietro torna all’isola');
  await page.click('.p-sets'); await page.waitForSelector('#sl .set'); await page.click('#sl .set[data-id="sv08"]'); await page.waitForSelector('#sg .card'); await goBack(); await page.waitForSelector('#sl .set');
  await page.click('#sl .set[data-id="sv08"]'); await page.waitForSelector('#sg .card'); await page.click('#home'); await page.waitForTimeout(300); assert(await page.isVisible('.p-coll'), 'da un set alla Home');
  // dalla Home "indietro" chiude la scheda senza uscire dall'app; chiudendola con ✕ la cronologia torna pari
  const sheetOpen = () => page.$eval('#sheet', (x) => x.classList.contains('open'));
  for (const how of ['indietro', '✕']) {
    await page.evaluate(() => window.__pp.openCard('swsh7-218')); await page.waitForSelector('#cx');
    if (how === '✕') await page.click('#cx'); else await goBack();
    await page.waitForTimeout(300); assert(!(await sheetOpen()) && await page.isVisible('.p-coll') && await page.evaluate(() => !(history.state && history.state.pp)), 'scheda dalla Home chiusa con ' + how);
  }
  // salti rapidi: set -> Home -> Collezione senza pause, poi indietro
  await page.click('.p-sets'); await page.waitForSelector('#sl .set'); await page.click('#sl .set[data-id="sv08"]'); await page.waitForSelector('#sg .card');
  await page.evaluate(() => { document.querySelector('#home').click(); document.querySelector('.p-coll').click(); }); await page.waitForTimeout(400);
  assert.deepStrictEqual([await page.textContent('#title'), await page.evaluate(() => history.state.pp)], ['Collezione', 'coll'], 'salti rapidi');
  await goBack(); assert(await page.isVisible('.p-coll') && await page.isHidden('#home'), 'dopo i salti rapidi indietro torna all’isola');
  await page.click('.p-coll'); await page.waitForSelector('#crows .crow');
  await page.reload(); await page.waitForSelector('#crows .crow'); assert.strictEqual(await page.textContent('#title'), 'Collezione', 'ricaricando si resta nella sezione');
  // v38: modifica nella riga
  const R = (id) => '#crows .crow[data-id="' + id + '"]', C = async (id) => (await ls('pp_coll'))[id];
  await page.click(R('sv08-025') + ' [data-a="inc"]'); assert((await C('sv08-025')).qty === 4 && (await C('sv08-025')).v.normal === 3, 'più una copia nella riga');
  await page.click(R('sv08-025') + ' [data-a="dec"]'); assert((await C('sv08-025')).qty === 3, 'meno una copia');
  await page.click(R('sv08-025') + ' [data-a="edit"]'); await page.waitForSelector('.redit'); await page.waitForTimeout(150); await shot('modifica'); await noHScroll('modifica');
  await page.click('.redit [data-a="var"][data-v="reverse"][data-d="1"]'); assert((await C('sv08-025')).v.reverse === 2 && (await C('sv08-025')).qty === 4, 'variante nella riga');
  await page.click('.redit [data-a="cond"][data-c="EX"]'); assert((await C('sv08-025')).cond === 'EX', 'condizione nella riga');
  await page.fill('.redit input', '3,25'); await page.press('.redit input', 'Enter'); await page.waitForTimeout(100); assert((await C('sv08-025')).buy === 3.25, 'prezzo pagato nella riga');
  await page.waitForTimeout(350); await page.fill('.redit input', '3,50'); await page.click(R('sv08-025') + ' [data-a="inc"]'); await page.waitForTimeout(350);
  assert((await C('sv08-025')).buy === 3.5 && (await C('sv08-025')).qty === 5, 'prezzo e tocco subito dopo: valgono tutti e due');
  const before38 = await C('sv08-025');
  await page.click('.redit [data-a="del"]'); await page.waitForTimeout(150); assert(!(await C('sv08-025')) && await page.locator(R('sv08-025')).count() === 0, 'tolta');
  await page.click('#toast button'); await page.waitForSelector(R('sv08-025')); assert.deepStrictEqual(await C('sv08-025'), before38, 'Annulla rimette tutto');
  // v38: aggiungi carte per nome e da un set, senza uscire dalla Collezione
  await page.click('#cadd'); await page.waitForSelector('.asets button'); await page.waitForTimeout(300); await shot('aggiungi'); await page.fill('#aq', 'pikachu'); await page.waitForSelector('.acard');
  assert.deepStrictEqual(await page.$$eval('.acard', (r) => r.map((x) => x.dataset.id)), ['sv08-238'], 'solo quelle che non ho');
  await page.click('.acard[data-id="sv08-238"]'); await page.click('.acard[data-id="sv08-238"] [data-d="1"]'); assert(/2 carte aggiunte/.test(await page.textContent('#an')), 'conteggio'); 
  assert((await C('sv08-238')).qty === 2 && (await C('sv08-238')).setName === 'Surging Sparks' && (await C('sv08-238')).name === 'Pikachu ex', 'aggiunta con nome e set ' + JSON.stringify(await C('sv08-238')));
  await page.click('.acard[data-id="sv08-238"] [data-d="-1"]'); await page.click('.acard[data-id="sv08-238"] [data-d="-1"]'); assert(!(await C('sv08-238')), 'tolta dal pannello');
  await page.fill('#aq', ''); await page.selectOption('#aset', 'swsh7'); await page.waitForFunction(() => document.querySelectorAll('.acard').length > 5); assert(await page.locator('.acard[data-id="swsh7-218"]').count() === 0, 'nel set solo le mancanti');
  await page.click('.acard[data-id="swsh7-001"]'); await page.waitForTimeout(200); await shot('aggiungi-set'); await noHScroll('aggiungi');
  await page.uncheck('#am'); await page.waitForSelector('.acard[data-id="swsh7-218"] .stp'); await page.check('#am');
  await page.click('#ad'); await page.waitForSelector(R('swsh7-001'));
  await page.click(R('swsh7-001') + ' [data-a="dec"]'); await page.waitForTimeout(150); assert(!(await C('swsh7-001')), 'l’ultima copia tolta dalla riga');
  await page.evaluate((e) => { const c = window.__pp.coll; c['sv08-025'] = e; localStorage.setItem('pp_coll', JSON.stringify(c)); }, cs['sv08-025']); // com'era, per le prove che seguono

  // v25: Backup -> Salva backup: menu Condividi su telefono, file scaricato su computer; poi "Ultimo backup oggi"
  await page.click('#cseg [data-c="backup"]'); await page.waitForSelector('#bstat');
  assert(/mai/.test(await page.textContent('#bstat')), 'mai fatto backup');
  assert.strictEqual(await page.locator('#ihome').count(), ios ? 1 : 0, 'istruzioni iPhone solo su iPhone');
  await page.evaluate(() => { window.__shared = null; });
  if (mobile) {
    await page.click('#bx'); await page.waitForFunction(() => window.__shared);
    const f = await page.evaluate(() => window.__shared);
    assert(f.type === 'application/json' && /^pokeprice-backup-\d{4}-\d\d-\d\d\.json$/.test(f.name), 'backup condiviso ' + f.name);
    const txt = Buffer.from(f.url.split(',')[1], 'base64').toString('utf8'); assert.strictEqual(Object.keys(JSON.parse(txt).coll).length, 3, 'contenuto backup');
  } else {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bx')]);
    assert(/^pokeprice-backup-.*\.json$/.test(dl.suggestedFilename()), 'backup scaricato');
  }
  await page.waitForFunction(() => /oggi/.test(document.querySelector('#bstat').textContent));
  await noHScroll('backup'); await shot('backup');
  await page.click('#cseg [data-c="own"]'); await page.waitForSelector('#crows .row');
  if (ios) assert(/Aggiungi PokéPrice alla schermata Home/.test(await page.textContent('.safe')), 'invito Home su iPhone');
  else assert.strictEqual(await page.locator('.safe .nudge').count(), 0, 'nessun promemoria dopo il backup');

  // v25 (P2): senza rete la Collezione usa gli ultimi prezzi salvati, con la data
  await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('pp_cards')); for (const k in c) c[k].t -= 2 * 864e5; localStorage.setItem('pp_cards', JSON.stringify(c)); const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k !== 'pp_cards') set.call(this, k, v); }; }); // all'uscita l'app non deve riscrivere la cache con le date vere
  offline = true; await page.reload(); await page.waitForSelector('#view *');
  await tab('coll'); await page.click('#cseg [data-c="own"]'); await page.waitForSelector('.offl', { timeout: 8000 });
  const offTxt = await page.textContent('#csum');
  assert(/Non riesco a scaricare i prezzi/.test(offTxt) && /prezzi del \d+ \w+/.test(offTxt), 'avviso senza rete: ' + offTxt);
  assert(/\d/.test(await page.textContent('#csum .big')) && !/0,00/.test(await page.textContent('#csum .big')), 'valore con prezzi salvati');
  await shot('senza-rete'); offline = false;

  await tab('scan'); await page.waitForTimeout(300); await noHScroll('scanner'); await shot('scan');
  // v33: ricerca manuale: il nome scritto dall'utente prevale su numero/totale sbagliati (es. "cerco Darkrai e mi dà Lunatone")
  await page.fill('#sn', '218'); await page.fill('#stt', '203'); await page.fill('#snm', 'Pikachu'); await page.click('#sgo');
  await page.waitForSelector('#scanRes .summary b');
  const bestManual = (await page.textContent('#scanRes .summary b')).trim();
  assert(/Pikachu/.test(bestManual) && !/Rayquaza/.test(bestManual), 'nome scritto prevale sul numero di un’altra carta: ' + bestManual);
  await page.fill('#sn', ''); await page.fill('#stt', ''); await page.fill('#snm', 'Rayquaza'); await page.click('#sgo');
  await page.waitForFunction(() => { const b = document.querySelector('#scanRes .summary b'); return b && /Rayquaza/.test(b.textContent); });
  await noHScroll('scanner ricerca');
  // v31: con https/localhost c'è "Inquadra dal vivo"; da un indirizzo http non sicuro lo scanner spiega perché manca
  assert(await page.locator('#live').count() === 1 && await page.locator('.nolive').count() === 0, 'fotocamera dal vivo in contesto sicuro');
  // v34: il tocco su "Scatta foto" / "Scegli immagine" cade direttamente sul campo foto (con il campo nascosto Opera su iPhone non apriva nulla)
  const hit = await page.$$eval('label:has(#shot), label:has(#pick)', (ls) => ls.map((l) => { const r = l.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && e.type === 'file' ? e.id : (e ? e.tagName : null); }));
  assert.deepStrictEqual(hit, ['shot', 'pick'], 'tocco sul campo foto');
  const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 4000 }), page.click('label:has(#shot)')]);
  assert(fc && !fc.isMultiple(), 'Scatta foto apre la scelta della foto');
  // v36: scanner continuo con fotocamera finta (un canvas) e lettore finto (window.__ocr)
  await page.evaluate(() => {
    window.__ocr = ''; window.__cam = 'ok'; window.__streams = [];
    const make = () => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d'); let n = 0; const t = setInterval(() => { x.fillStyle = '#345'; x.fillRect(0, 0, 1080, 1920); x.fillStyle = '#eee'; x.fillRect(140, 300, 800, 1120 + (n++ % 2)); }, 50); const s = c.captureStream(20); s.__t = t; window.__streams.push(s); return s; };
    navigator.mediaDevices.getUserMedia = () => new Promise((ok, no) => { if (window.__cam === 'ok') ok(make()); else if (window.__cam === 'attesa') window.__allow = () => ok(make()); else no(Object.assign(new Error('x'), { name: window.__cam })); });
    window.__vivi = () => window.__streams.filter((s) => s.getTracks().some((t) => t.readyState === 'live')).length;
  });
  const hintIs = (re) => page.waitForFunction((r) => new RegExp(r).test((document.querySelector('.lhint') || {}).textContent || ''), re, { timeout: 8000 });
  const qty = (id) => page.evaluate((i) => (window.__pp.coll[i] || { qty: 0 }).qty, id);
  const before = await qty('sv08-025');
  // permesso negato: la spiegazione resta sullo schermo con le alternative, niente avviso che sparisce
  await page.evaluate(() => { window.__cam = 'NotAllowedError'; }); await page.click('#live'); await page.waitForSelector('.lhelp:not([hidden])');
  assert(/bloccata/.test(await page.textContent('.lhelp')) && await page.locator('.lhelp .lretry, .lhelp input[type=file]').count() === 3, 'aiuto permesso negato');
  await page.waitForTimeout(300); await shot('live-bloccata');
  // "Riprova" dopo aver dato il permesso: parte senza riaprire lo scanner
  await page.evaluate(() => { window.__cam = 'ok'; }); await page.click('.lretry'); await page.waitForSelector('.lshot:not([disabled])'); await hintIs('cornice');
  assert.strictEqual(await page.locator('.lhelp:not([hidden])').count(), 0, 'aiuto chiuso');
  await shot('live-vuoto');
  // lettura automatica: nessuno scatto, la carta compare sopra l'inquadratura e la fotocamera resta aperta
  await page.evaluate(() => { window.__ocr = 'Pikachu HP 60\n025/191'; }); await page.waitForSelector('.lres:not([hidden])', { timeout: 8000 });
  assert(/Pikachu/.test(await page.textContent('.lres')) && /Surging Sparks/.test(await page.textContent('.lres')), 'carta letta da sola');
  assert.strictEqual(await qty('sv08-025'), before, 'senza modalità rapida non si aggiunge da solo'); await shot('live-carta');
  const inView = await page.$$eval('.ladd, .lx, .lshot, .lquick', (b) => b.every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.height >= 44 && r.width >= 44; }));
  assert(inView, 'pulsanti dello scanner dentro lo schermo e >= 44px');
  await page.click('.ladd'); await hintIs('aggiunta'); assert.strictEqual(await qty('sv08-025'), before + 1, 'aggiunta con un tocco');
  assert(/Fine · 1/.test(await page.textContent('.lx')) && await page.locator('.live').count() === 1, 'conto della sessione, scanner ancora aperto');
  // modalità rapida: la stessa carta ferma non si ripete, una nuova si aggiunge da sola, il tocco ne conta un'altra copia
  await page.click('.lquick'); await page.waitForTimeout(700); assert.strictEqual(await qty('sv08-025'), before + 1, 'carta ferma: nessuna copia doppia');
  const bP = await qty('swsh7-001'); await page.evaluate(() => { window.__ocr = 'Pinsir\n001/203'; });
  await page.waitForFunction((n) => (window.__pp.coll['swsh7-001'] || { qty: 0 }).qty === n, bP + 1, { timeout: 8000 });
  await page.waitForTimeout(700); assert.strictEqual(await qty('swsh7-001'), bP + 1, 'rapida: una sola copia');
  await page.click('.lframe'); await page.waitForFunction((n) => window.__pp.coll['swsh7-001'].qty === n, bP + 2, { timeout: 8000 });
  // rapida, nome che non corrisponde: chiede conferma
  await page.evaluate(() => { window.__ocr = '??\n218/203'; }); await page.waitForFunction(() => /Rayquaza/.test(document.querySelector('.lres').textContent)); await hintIs('Non sono sicuro');
  await page.click('.lquick'); await page.click('.lx'); await page.waitForSelector('.live', { state: 'detached' });
  assert.strictEqual(await page.evaluate(() => window.__vivi()), 0, 'fotocamera spenta alla chiusura');
  assert(/Aggiunte in questa sessione: 3/.test(await page.textContent('#scanLog')), 'elenco della sessione'); await noHScroll('dopo scanner');
  // permesso dato in ritardo: lo scanner aspetta (prima si chiudeva da solo dopo 12 s)
  await page.evaluate(() => { window.__ocr = ''; window.__cam = 'attesa'; }); await page.click('#live'); await page.waitForSelector('.lhelp:not([hidden])', { timeout: 9000 });
  assert(/Aspetto il permesso/.test(await page.textContent('.lhelp')), 'aiuto mentre aspetta'); await page.waitForTimeout(6000);
  assert.strictEqual(await page.locator('.live').count(), 1, 'lo scanner non si chiude mentre si decide');
  await page.evaluate(() => window.__allow()); await page.waitForSelector('.lshot:not([disabled])'); assert.strictEqual(await page.locator('.lhelp:not([hidden])').count(), 0, 'parte appena arriva il permesso');
  await page.keyboard.press('Escape'); await page.waitForSelector('.live', { state: 'detached' }); assert.strictEqual(await page.evaluate(() => window.__vivi()), 0, 'fotocamera spenta con Esc');
  await page.click('#camHelp summary'); assert(await page.isVisible('#camDiag'), 'diagnosi disponibile'); await noHScroll('aiuto fotocamera'); await shot('scan-aiuto');
  const p2 = await ctx.newPage(); await p2.goto(insecure + '/index.html'); await p2.waitForSelector('#view *');
  await p2.click('.p-scan'); await p2.waitForSelector('.nolive');
  assert(/indirizzo https/.test(await p2.textContent('.nolive')) && await p2.locator('#live').count() === 0 && await p2.locator('#shot').count() === 1, 'spiegazione senza https');
  await p2.close();
  // v39: carte giapponesi. I dati si caricano solo scegliendo la lingua; set, ricerca in italiano, numero, scheda e raccolta
  assert.strictEqual(await page.evaluate(() => typeof window.PPJA), 'undefined', 'dati giapponesi non caricati prima');
  await page.selectOption('#lang', 'ja'); await page.waitForFunction(() => window.PPJA); await tab('sets'); await page.waitForFunction(() => /Pokémon Card 151 · JP/.test(document.querySelector('#view').textContent));
  await shot('ja-set'); await noHScroll('set giapponesi'); const jv = await page.textContent('#view'); assert(/Wild Blaze · JP/.test(jv) && /elenco non disponibile/.test(jv) && !/ja:/.test(jv), 'elenco dei set giapponesi');
  const find = async (q) => { await tab('search'); await page.fill('#q', q); await page.keyboard.press('Enter'); };
  await find('pikachu'); await page.waitForSelector('[data-id="ja:SV2a-025"]'); const jq = await page.$$eval('#view [data-id]', (e) => e.map((x) => x.dataset.id)); assert(jq.includes('ja:SV2a-173') && jq.every((x) => x.startsWith('ja:')), 'ricerca giapponese ' + jq.slice(0, 5)); await shot('ja-cerca'); await noHScroll('ricerca giapponese');
  await find('ピカチュウ'); await page.waitForSelector('[data-id="ja:SV2a-025"]');
  await find('25/165'); await page.waitForFunction(() => document.querySelectorAll('#res .card').length === 1); await page.click('#res [data-id="ja:SV2a-025"]'); await page.waitForFunction(() => /ピカチュウ/.test(document.body.textContent) && /12,00/.test(document.body.textContent)); await shot('ja-carta');
  assert(/Pikachu/.test(await page.evaluate(() => document.body.innerText)) && !/ja:SV2a/.test(await page.evaluate(() => document.body.innerText)), 'scheda giapponese');
  const cmj = await page.$eval('a[href*="cardmarket"]', (a) => decodeURIComponent(a.href)); assert(/Pikachu.*SV2a.*025/.test(cmj), 'link Cardmarket ' + cmj); await page.click('#cx'); await page.waitForTimeout(500);
  // scanner giapponese: due set con lo stesso totale e figure che non aiutano (camera finta) → sceglie chi ha la carta, mai da solo
  await tab('scan'); await page.evaluate(() => { window.__ocr = '020/064'; window.__cam = 'ok'; }); await page.click('#live'); await page.waitForSelector('.lalts:not([hidden])', { timeout: 15000 });
  const al = await page.textContent('.lalts'); assert(/Night Wanderer/.test(al) && /Paradise Dragona/.test(al) && /Nessuna di queste/.test(al), 'scelta tra set giapponesi ' + al); await shot('ja-scelta');
  assert.strictEqual(await page.evaluate(() => Object.keys(window.__pp.coll).filter((k) => k.startsWith('ja:')).length), 0, 'niente aggiunto da solo');
  await page.click('.lalts .lc:has-text("Night Wanderer")'); await page.waitForFunction(() => /Dusknoir/.test((document.querySelector('.lres') || {}).textContent || '')); await page.click('.ladd');
  await page.waitForFunction(() => window.__pp.coll['ja:SV6a-020']); await page.evaluate(() => { window.__ocr = ''; }); await page.click('.lx'); await page.waitForSelector('.live', { state: 'detached' });

  await tab('home'); await page.waitForTimeout(300);

  assert.deepStrictEqual(errors, [], `${label}: errori in console`);
  await ctx.close();
  console.log('OK interfaccia', label);
}

(async () => {
  if (SHOTS) fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  try {
    const p0 = await browser.newPage(); // immagine carta finta (PNG) generata dal browser
    const png = Buffer.from((await p0.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 838; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 600, 838); g.addColorStop(0, '#f6d365'); g.addColorStop(1, '#fda085'); x.fillStyle = g; x.fillRect(0, 0, 600, 838); for (let i = 0; i < 400; i++) { x.fillStyle = `hsl(${i * 37 % 360} 70% 50% / .5)`; x.fillRect((i * 97) % 600, (i * 53) % 838, 18, 18); } return c.toDataURL('image/png').split(',')[1]; })), 'base64');
    await p0.close();
    const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
    await run(browser, base, png, '390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: IPHONE });
    await run(browser, base, png, '1440', { viewport: { width: 1440, height: 900 } });
    await run(browser, base, png, '390-riduci', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    console.log('OK tutti i test di interfaccia');
  } catch (e) { console.error('FALLITO:', e.message, (e.stack || '').split('\n').find((l) => l.includes('ui.test.js'))); process.exitCode = 1; }
  finally { await browser.close(); srv.close(); }
})();
