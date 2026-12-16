// v40: audit dei prezzi Cardmarket/TCGplayer di TCGdex. Legge app/lib.js senza modificarlo.
// Una richiesta alla volta, 300 ms di pausa, cache su os.tmpdir()/pokeprice-price-cache.
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const L = require('../app/lib.js');
const ROOT = path.resolve(__dirname, '..');
const CACHE = path.join(os.tmpdir(), 'pokeprice-price-cache');
const PAUSE = 300;
fs.mkdirSync(CACHE, { recursive: true });
let last = 0;
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function json(url) {
  const file = path.join(CACHE, crypto.createHash('sha1').update(url).digest('hex') + '.json');
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  for (let a = 0; a < 5; a++) {
    const wait = Math.max(PAUSE, a ? 1500 * a : 0) - (Date.now() - last); if (wait > 0) await sleep(wait);
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'card-list-generator/1.0' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json(); last = Date.now(); fs.writeFileSync(file, JSON.stringify(j)); return j;
    } catch (e) { if (a === 4) { console.log('SALTATO', url, e.message); return null; } }
  }
  return null;
}
const pos = (v) => typeof v === 'number' && isFinite(v) && v > 0;
const SETS = ['base1', 'base2', 'base4', 'base5', 'gym1', 'neo1', 'ecard1', 'ex1', 'ex14', 'dp1', 'pl1', 'hgss1', 'bw1', 'xy1', 'sm1', 'swsh1', 'swsh7', 'swsh12.5', 'sv01', 'sv03.5', 'sv08', 'basep', 'swshp', 'svp'];
const CATS = ['senzaFlag', 'soloHolo', 'holoIgnorata', 'reverseSenzaHolo', 'edizioni', 'strani', 'tpSconosciute'];
const counts = {}, examples = {}, perSet = {};
for (const c of CATS) { counts[c] = 0; examples[c] = []; }
const add = (cat, set, card, variants, cm, detail) => {
  counts[cat]++; perSet[set] = perSet[set] || {}; perSet[set][cat] = (perSet[set][cat] || 0) + 1;
  if (examples[cat].length < 5) examples[cat].push({ id: card.id, name: card.name, set, variants: JSON.stringify(variants || {}), numbers: detail });
};
(async () => {
  let total = 0, failed = 0;
  for (const set of SETS) {
    const list = await json('https://api.tcgdex.net/v2/en/sets/' + set);
    const ids = (list && Array.isArray(list.cards) ? list.cards : []).map((c) => c.id);
    console.log('set', set, ids.length);
    for (const id of ids) {
      const c = await json('https://api.tcgdex.net/v2/en/cards/' + id);
      if (!c) { failed++; continue; }
      total++;
      const v = c.variants, cm = c.pricing && c.pricing.cardmarket, tp = c.pricing && c.pricing.tcgplayer;
      const f = L.finishes(v), main = [cm && cm.trend, cm && cm.avg, cm && cm.low].some(pos);
      const holo = [cm && cm['trend-holo'], cm && cm['avg-holo'], cm && cm['low-holo']].some(pos);
      const nums = cm ? `main ${cm.trend}/${cm.avg}/${cm.low} holo ${cm['trend-holo']}/${cm['avg-holo']}/${cm['low-holo']}` : 'no cm';
      if (!v || !(v.normal === true || v.holo === true || v.reverse === true)) add('senzaFlag', set, c, v, cm, nums);
      if (!main && holo) add('soloHolo', set, c, v, cm, nums);
      if (!f.second && holo) { const m = [cm.trend, cm.avg, cm.low].find(pos) || 0, h = [cm['trend-holo'], cm['avg-holo'], cm['low-holo']].find(pos) || 0;
        add('holoIgnorata', set, c, v, cm, nums + ` ratio ${m ? Math.round((h / m) * 100) / 100 : '?'}`); }
      if (v && v.reverse === true && !holo) add('reverseSenzaHolo', set, c, v, cm, nums);
      const ed = L.slimEditions(c.variants_detailed);
      if (ed) add('edizioni', set, c, v, cm, L.editionRows(ed).map((r) => r.label + ':' + (r.trend || r.avg || r.low)).join(' | '));
      let strange = '';
      if (/^(Common|Uncommon)$/.test(c.rarity || '') && !v.normal && v.holo) strange = c.rarity + ' solo holo';
      const m = [cm && cm.trend, cm && cm.avg, cm && cm.low].find(pos) || 0, h = [cm && cm['trend-holo'], cm && cm['avg-holo'], cm && cm['low-holo']].find(pos) || 0;
      if (!strange && m && h && (h / m > 3 || h / m < 0.33)) strange = 'seconda serie ' + Math.round((h / m) * 100) / 100 + '× la principale';
      if (!strange && cm && [cm.trend, cm.avg, cm.low, cm['trend-holo'], cm['avg-holo'], cm['low-holo']].some((x) => x === 0)) strange = 'prezzo 0';
      if (!strange && v && !v.normal && !v.holo && v.reverse) strange = 'solo reverse';
      if (strange) add('strani', set, c, v, cm, strange + ' · ' + nums);
      const tpKeys = (tp && typeof tp === 'object' ? Object.keys(tp).filter((k) => !['unit', 'updated'].includes(k)) : []);
      const unknown = tpKeys.filter((k) => L.tpLabel(k) === k.replace(/([a-z])([A-Z])/g, '$1 $2'));
      if (unknown.length) add('tpSconosciute', set, c, v, cm, unknown.join(',') + ' → ' + unknown.map(L.tpLabel).join(' / '));
    }
  }
  const out = [];
  out.push('# Audit prezzi TCGdex (v40)');
  out.push('');
  out.push(`Controllate ${total} carte in ${SETS.length} set (${failed} non scaricate). Categorie: ` + CATS.map((c) => `${c} ${counts[c]}`).join(' · ') + '.');
  out.push('');
  out.push('## Cinque cose da correggere');
  out.push('1. La serie "-holo" non può essere usata come prezzo di una copia quando la carta non ha una seconda finitura: il valore deve venire dalla serie principale.');
  out.push('2. Per le carte che esistono solo holo (es. base1-4 Charizard) la serie principale è il prezzo Holo: non cercare una serie "normale" altrove.');
  out.push('3. Dove `variants` dice reverse ma manca la serie "-holo", il prezzo della copia Reverse non va inventato: usa la principale e segnala il dato mancante.');
  out.push('4. Le edizioni di `variants_detailed` con prodotti Cardmarket diversi vanno mostrate come righe separate; quelle con lo stesso prodotto vanno unite.');
  out.push('5. Aggiungere etichette italiane per le varianti TCGplayer non tradotte e filtrare i prezzi 0 o sospetti prima di calcolare medie e confronto.');
  out.push('');
  out.push('## Dettaglio');
  for (const c of CATS) {
    out.push(`### ${c}: ${counts[c]}`);
    const by = Object.entries(perSet).filter(([, o]) => o[c]).map(([s, o]) => `${s}:${o[c]}`).join(', ');
    out.push('Per set: ' + (by || 'nessuno'));
    for (const e of examples[c]) out.push(`- ${e.id} (${e.set}) ${e.name} — variants ${e.variants} — ${e.numbers}`);
    out.push('');
  }
  fs.writeFileSync(path.join(ROOT, 'docs', 'audit-prezzi.md'), out.join('\n') + '\n');
  console.log('carousel', total, counts);
})();
