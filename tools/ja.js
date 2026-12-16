// v39: genera app/ja-data.js per le carte giapponesi. Rilanciabile: usa una cache su disco fuori dal progetto.
// Una richiesta alla volta, almeno 350 ms tra richieste. Fonti: TCGdex, PokeAPI, Limitless.
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const BP = require('./ja-bulba.js');
const ROOT = path.resolve(__dirname, '..');
const CACHE = path.join(os.tmpdir(), 'pokeprice-ja-cache');
const PAUSE = 500;
fs.mkdirSync(CACHE, { recursive: true });
let last = 0;
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function get(url, kind) {
  const key = crypto.createHash('sha1').update(url).digest('hex') + '.' + kind;
  const file = path.join(CACHE, key);
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  let text = null;
  for (let attempt = 0; attempt < 6 && text === null; attempt++) {
    const wait = Math.max(PAUSE, attempt ? 2000 * attempt : 0) - (Date.now() - last); if (wait > 0) await sleep(wait);
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'card-list-generator/1.0' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      text = await r.text();
    } catch (e) { if (attempt === 5) { console.log('SALTATO (rete):', url.slice(0, 110)); return null; } }
  }
  last = Date.now(); fs.writeFileSync(file, text);
  console.log('scaricato', kind, url.slice(0, 90));
  return text;
}
const json = async (u) => { const s = await get(u, 'json'); return s ? JSON.parse(s) : null; };
const dec = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
const isoDate = (s) => { const d = new Date(dec(s)); return isNaN(d) ? '' : d.toISOString().slice(0, 10); };

// TCGdex BW1b = White (Limitless BW1w), BW1a = Black (BW1b), ecc. I nomi Limitless decidono.
const ALIAS = {
  BW1a: 'BW1b', BW1b: 'BW1w', BW3a: 'BW3p', BW3b: 'BW3h', BW5a: 'BW5z', BW5b: 'BW5n',
  BW6a: 'BW6f', BW6b: 'BW6c', BW8b: 'BW8n', XY5a: 'XY5g', XY5b: 'XY5t',
  XY8a: 'XY8b', XY8b: 'XY8r', XY11a: 'XY11b', XY11b: 'XY11r', XY1a: 'XY1x', XY1b: 'XY1y',
};
// Promo: sigle diverse per lo stesso set
Object.assign(ALIAS, { 'SV-P': 'SVP', 'M-P': 'MP' });
ALIAS.BW8a = 'BW8f';
const PROMO_DATE = { BWP: '2010-12-01', XYP: '2013-11-01', SMP: '2016-12-01', SP: '2019-11-01', SVP: '2022-12-16', MP: '2025-08-01' }; // le promo escono per anni: vale l'inizio dell'era
// Titoli dei set storici, che Limitless non ha (traduzione dei nomi giapponesi)
const OLD = { PMCG1: 'Expansion Pack', PMCG2: 'Pokémon Jungle', PMCG3: 'Mystery of the Fossils', PMCG4: 'Rocket Gang', PMCG5: 'Leaders’ Stadium', PMCG6: 'Challenge from the Darkness', neo1: 'Gold, Silver, to a New World…', neo2: 'Crossing the Ruins…', neo3: 'Awakening Legends', neo4: 'Darkness, and to Light…', VS1: 'Pokémon Card ★VS', web1: 'Pokémon Card ★web', E1: 'Base Expansion Pack', E2: 'The Town on No Map', E3: 'Wind from the Sea', E4: 'Split Earth', E5: 'Mysterious Mountains', ADV1: 'ADV Expansion Pack', ADV2: 'Miracle of the Desert', ADV3: 'Rulers of the Heavens', ADV4: 'Magma VS Aqua: Two Ambitions', ADV5: 'Undone Seal',
  PCG1: 'Flight of Legends', PCG2: 'Clash of the Blue Sky', PCG3: 'Rocket Gang Strikes Back', PCG4: 'Golden Sky, Silvery Ocean', PCG5: 'Mirage Forest', PCG6: 'Holon Research Tower', PCG7: 'Holon Phantom', PCG8: 'Miracle Crystal', PCG9: 'Offense and Defense of the Furthest Ends', PCG10: 'World Champions Pack', L1a: 'HeartGold Collection', L1b: 'SoulSilver Collection', L2: 'Reviving Legends', L3: 'Clash at the Summit', LL: 'Lost Link' };

(async () => {
  // specie PokeAPI: lingua 9 = inglese, 11 o 1 = giapponese
  const csv = await get('https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv', 'csv');
  const en = {}, ja = {};
  for (const line of csv.split(/\r?\n/).slice(1)) {
    const m = line.match(/^(\d+),(\d+),([^,]*),/); if (!m) continue;
    const id = +m[1], lang = +m[2], name = m[3];
    if (lang === 9 && !en[id]) en[id] = name;
    if ((lang === 11 || lang === 1) && (!ja[id] || lang === 11)) ja[id] = name;
  }
  const speciesIds = Object.keys(ja).map(Number).sort((a, b) => a - b).filter((id) => en[id] && ja[id]);
  const species = speciesIds.map((id) => [en[id], ja[id]]);
  console.log('specie', species.length);

  // set TCGdex (ja) e Limitless
  const jaSets = await json('https://api.tcgdex.net/v2/ja/sets');
  const allCards = (await json('https://api.tcgdex.net/v2/ja/cards?pagination:itemsPerPage=20000')) || [];
  const withCards = new Set();
  for (const c of allCards) { const k = String(c.id || '').lastIndexOf('-'); if (k > 0) withCards.add(c.id.slice(0, k)); }
  const empty = jaSets.filter((s) => !withCards.has(s.id)).map((s) => s.id);
  console.log('carte TCGdex', allCards.length, 'set vuoti', empty.length);
  const limHtml = await get('https://limitlesstcg.com/cards/jp', 'html');
  const lim = new Map(); // codice -> nome inglese e data di uscita
  for (const m of limHtml.matchAll(/<a href="\/cards\/jp\/([^"]+)"><img class="set"[^>]*>\s*([^<]+?)\s*<span[^>]*>[^<]*<\/span><\/a><\/td>\s*<td><a href="[^"]+">([^<]*)<\/a>/g)) lim.set(m[1], { name: dec(m[2]), date: m[3] ? isoDate(m[3].replace(/ (\d\d)$/, ' 20$1') + ' UTC') : PROMO_DATE[m[1]] || '' });
  console.log('set ja', jaSets.length, 'Limitless', lim.size); if (lim.size < 260) throw new Error('pagina dei set Limitless cambiata');

  const hide = jaSets.filter((s) => /^CS/i.test(s.id) || ['SM1+', 'sm2+', 'SM4+', 'SM5+'].includes(s.id)).map((s) => s.id);
  const hidden = new Set(hide);
  const sets = {}, used = new Set();
  for (const s of jaSets) {
    if (hidden.has(s.id)) continue;
    const code = ALIAS[s.id] || (lim.has(s.id) ? s.id : null), L = code && lim.get(code), o = sets[s.id] = {};
    if (L) { o.en = L.name; o.date = L.date; o.lim = code; used.add(code); continue; }
    if (OLD[s.id]) o.en = OLD[s.id];
    const full = await json('https://api.tcgdex.net/v2/ja/sets/' + encodeURIComponent(s.id)); if (full && full.releaseDate) o.date = full.releaseDate;
  }
  for (const [code, L] of lim) if (!used.has(code)) sets[code] = { en: L.name, date: L.date, lim: code }; // solo su Limitless: mazzi, promo, set nuovi

  // dex: solo carte il cui nome non contiene già il nome giapponese della specie
  const dex = {};
  for (let i = 0; i < species.length; i++) {
    const jaName = species[i][1], id = speciesIds[i];
    const cards = (await json('https://api.tcgdex.net/v2/ja/cards?dexId=eq:' + id + '&pagination:itemsPerPage=1000')) || [];
    for (const c of cards) if (c.id && !(c.name || '').includes(jaName)) dex[c.id] = id;
  }
  console.log('dex', Object.keys(dex).length);

  // nomi inglesi (pagina "English transl.") ed elenchi dei set che TCGdex non ha
  const rowsOf = (html) => [...html.matchAll(/<td><a href="\/cards\/jp\/[^"\/]+\/([^"?]+)(?:\?[^"]*)?">[^<]*<\/a><\/td>\s*<td><a href="[^"]+">([^<]*)<\/a><\/td>/g)].map((m) => [dec(m[1]), dec(m[2])]);
  const pad = (n) => (/^\d+$/.test(n) ? n.padStart(3, '0') : n), bare = (n) => String(n).replace(/^0+(?=\d)/, '');
  const extra = {}, en2 = {}, data = { species, dex, sets, hide: hide.sort(), empty, extra: {}, en: {} };
  global.PPJA_DATA = data; const J = require('../app/ja.js').make(data);
  const bySet = {}; for (const c of allCards) { const k = c.id.lastIndexOf('-'), sid = c.id.slice(0, k); (bySet[sid] = bySet[sid] || []).push(c); }
  for (const id of Object.keys(sets)) {
    const code = sets[id].lim; if (!code) continue;
    const base = 'https://limitlesstcg.com/cards/jp/' + encodeURIComponent(code) + '?display=list';
    const tr = new Map(rowsOf(await get(base + '&translate=en', 'html'))), differ = (cid, ja) => { const e = tr.get(bare(cid.slice(cid.lastIndexOf('-') + 1))); return e && e !== ja && e !== J.latin({ id: cid, name: ja }) ? e : ''; };
    if (bySet[id]) { const m = {}; for (const c of bySet[id]) { const e = differ(c.id, c.name); if (e) m[c.localId] = e; } if (Object.keys(m).length) en2[id] = m; }
    const seen = new Set((bySet[id] || []).map((c) => bare(c.localId))), rows = [];
    sets[id].n = seen.size; if (bySet[id] && [...tr.keys()].every((n) => seen.has(bare(n)))) continue; // TCGdex ce le ha tutte
    for (const [n, ja] of rowsOf(await get(base, 'html'))) { if (seen.has(bare(n))) continue; seen.add(bare(n)); const e = differ(id + '-' + n, ja); rows.push(e ? [pad(n), ja, e] : [pad(n), ja]); }
    if (rows.length) { extra[id] = rows; sets[id].n = seen.size; } else if (!jaSets.some((s) => s.id === id)) delete sets[id];
  }
  data.extra = extra; data.en = en2;
  const bp = await BP.enrich(data, (m) => console.log(m));
  // Un set Bulbapedia che unisce due set già presenti (es. Scarlet ex/Violet ex) è un doppione: non serve.
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const dup = [];
  for (const id of Object.keys(sets)) {
    if (!/^BP/.test(id) || !(sets[id].bp || '').includes('/')) continue;
    const parts = String(sets[id].bp).split('/').map(norm);
    const others = Object.keys(sets).filter((k) => k !== id);
    if (parts.every((p) => others.some((k) => norm(sets[k].en || k) === p || norm(sets[k].bp || '') === p))) {
      delete sets[id]; delete extra[id]; dup.push(id);
    }
  }
  console.log('set BP doppioni tolti', dup.length, dup.join(', ') || '(nessuno)');
  const out = '// Generato da tools/ja.js: non modificare a mano. Fonti: TCGdex, PokeAPI, Limitless, Bulbapedia.\nvar PPJA_DATA = ' + JSON.stringify(data) + ';\nif (typeof self !== "undefined") self.PPJA_DATA = PPJA_DATA;\nif (typeof module !== "undefined" && module.exports) module.exports = PPJA_DATA;\n';
  fs.writeFileSync(path.join(ROOT, 'app', 'ja-data.js'), out);
  const n = Object.values(extra).reduce((t, r) => t + r.length, 0);
  console.log('ja-data.js', Math.round(out.length / 1024), 'KB; set', Object.keys(sets).length, 'carte', allCards.length + n, 'di cui aggiunte', n);
  console.log('Bulbapedia: set nuovi', bp.added.length, ', pagine lette', bp.pages.size, ', carte attese', [...bp.pages.values()].reduce((s, p) => s + p.n, 0));
  console.log('senza elenco:', Object.keys(sets).filter((id) => !bySet[id] && !extra[id]).join(', ') || 'nessuno');
})().catch((e) => { console.error('ERRORE:', e.message); process.exitCode = 1; });
