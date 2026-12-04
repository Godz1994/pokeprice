// Test dell'interfaccia (v24). Serve la cartella in locale, simula TCGdex e le immagini, prova 390px, 1440px
// e 390px con "riduci movimento". Uso: node tests/ui.test.js [--shots]  (screenshot in tests/out/, ignorata da git)
// Richiede Playwright (già installato nell'ambiente cloud). NON usa dati veri: TCGdex e immagini sono finti.
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'out');
const SHOTS = process.argv.includes('--shots');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };

/* ---------- dati finti TCGdex ---------- */
const SETS = [
  { id: 'swsh7', name: 'Evolving Skies', serie: 'swsh', official: 203, total: 237 },
  { id: 'sv08', name: 'Surging Sparks', serie: 'sv', official: 191, total: 252 },
  { id: 'swsh8', name: 'Fusion Strike', serie: 'swsh', official: 264, total: 284 },
  { id: '30th', name: '30th Celebration', serie: 'me', official: 160, total: 160 },
];
const NAMES = { 'swsh7-218': 'Rayquaza VMAX', 'sv08-238': 'Pikachu ex', 'swsh8-271': 'Gengar VMAX', '30th-157': 'Mewtwo ex', 'sv08-025': 'Pikachu', 'swsh7-001': 'Pinsir' };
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
function api(url) {
  const u = new URL(url), p = u.pathname.replace(/^\/v2\/(en|it)/, '');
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
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await ctx.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith(base)) return route.continue();
    if (u.startsWith('https://api.tcgdex.net/')) { const j = api(u); return j ? route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(j) }) : route.fulfill({ status: 404, body: '' }); }
    if (u.startsWith('https://assets.tcgdex.net/')) return route.fulfill({ status: 200, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: png });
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
  const tab = async (t) => { await page.click(`nav [data-tab="${t}"]`); await page.waitForTimeout(250); };

  await page.goto(base + '/index.html'); await page.waitForSelector('#view *'); await page.waitForTimeout(600); await shot('home'); await noHScroll('home');

  await tab('search'); await page.fill('#q', 'pikachu'); await page.press('#q', 'Enter');
  await page.waitForSelector('#res .card'); assert.strictEqual(await page.locator('#res .card').count(), 2, 'ricerca pikachu'); await noHScroll('cerca');

  await tab('sets'); await page.waitForTimeout(400); await noHScroll('set');

  await tab('coll'); await page.waitForSelector('#crows .row'); await page.waitForTimeout(500);
  assert.strictEqual(await page.locator('#crows .row').count(), 3, 'righe collezione');
  const sum = await page.textContent('#csum');
  assert(/Speso/.test(sum) && /1 carta su 3/.test(sum), 'riepilogo guadagno: ' + sum);
  assert(/\+100,00/.test(sum.replace(/\s/g, '')), 'guadagno Rayquaza 400-300: ' + sum);
  assert(/Dal /.test(sum), 'storico valore con 2+ giorni');
  assert.strictEqual(await page.$eval('#crows .row', (r) => r.dataset.id), 'swsh7-218', 'ordine per valore');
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

  await tab('scan'); await page.waitForTimeout(300); await noHScroll('scanner'); await shot('scan');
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
    await run(browser, base, png, '390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await run(browser, base, png, '1440', { viewport: { width: 1440, height: 900 } });
    await run(browser, base, png, '390-riduci', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    console.log('OK tutti i test di interfaccia');
  } catch (e) { console.error('FALLITO:', e.message); process.exitCode = 1; }
  finally { await browser.close(); srv.close(); }
})();
