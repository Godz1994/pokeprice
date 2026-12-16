// v39: arricchisce i dati giapponesi con Bulbapedia (solo API MediaWiki, nessuna pagina HTML).
// Una richiesta alla volta, almeno 1,5 s tra richieste, cache su os.tmpdir() come tools/ja.js.
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const CACHE = path.join(os.tmpdir(), 'pokeprice-ja-cache');
const PAUSE = 1500;
const UA = 'card-list-generator/1.0';
let last = 0;
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const dec = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\{\{[^}]*\}\}/g, '').replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2').trim();
async function api(page) {
  const key = crypto.createHash('sha1').update('bulba:' + page).digest('hex') + '.bp';
  const file = path.join(CACHE, key);
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  for (let a = 0; a < 5; a++) {
    const wait = Math.max(PAUSE, a ? 3000 * a : 0) - (Date.now() - last); if (wait > 0) await sleep(wait);
    try {
      const u = 'https://bulbapedia.bulbagarden.net/w/api.php?action=parse&page=' + encodeURIComponent(page) + '&prop=wikitext&format=json&formatversion=2';
      const r = await fetch(u, { headers: { 'User-Agent': UA } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json(); last = Date.now();
      const text = j && j.parse ? j.parse.wikitext : '';
      fs.writeFileSync(file, text); return text;
    } catch (e) { if (a === 4) { console.log('Bulbapedia non raggiunta:', page, e.message); return ''; } }
  }
  return '';
}
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const pad = (n) => (/^\d+$/.test(String(n)) ? String(n).padStart(3, '0') : String(n));
const bare = (n) => String(n).replace(/^0+(?=\d)/, '');

// Indice: sezione, nome JP, titolo inglese, conteggio, data
function parseIndex(wikitext) {
  const out = []; let era = '', row = null;
  const flush = () => {
    if (!row) return;
    const line = row.join('\n'), t = line.match(/\{\{TCG\|([^|}]+)(?:\|([^}]+))?\}\}/);
    if (t) {
      const cells = line.split('\n').filter((x) => /^\|/.test(x)).map((x) => dec(x.replace(/^\|\s*/, '')));
      const jp = cells.find((x) => /[぀-ヿ一-龯]/.test(x)) || '';
      let count = cells[cells.length - 2] || '', date = cells[cells.length - 1] || '';
      if (!date || date === '}') { date = count; count = ''; } // righe senza conteggio: l'ultima cella è la data
      const nums = (count.match(/\d+/g) || []).map(Number);
      out.push({ era, title: t[1].trim(), name: dec(t[2] || t[1]), jp, count, date,
        code: /^\d+$/.test(cells[0]) ? cells[0] : '', n: nums.length ? Math.max(...nums) : 0 });
    }
    row = null;
  };
  for (const line of wikitext.split(/\r?\n/)) {
    const h = line.match(/^={2,}\s*(.+?)\s*=+$/);
    if (h) { flush(); era = h[1].trim(); continue; }
    if (/^\|-/.test(line)) { flush(); row = []; continue; }
    if (row) row.push(line);
  }
  flush(); return out;
}
const dateIso = (s) => {
  const d = new Date(String(s || '').replace(/(\d{1,2}) (\w+) (\d{4})/, '$2 $1, $3'));
  if (!isNaN(d)) return d.toISOString().slice(0, 10);
  const y = String(s || '').match(/\d{4}/); return y ? y[0] + '-01-01' : '';
};

// Pagina set: [[...|nome]]{{VMAX}} oppure {{TCG ID|set|nome|num}}
const SUF = { TCGV: 'V', V: 'V', VMAX: 'VMAX', VSTAR: 'VSTAR', GX: 'GX', ex: 'ex', EX: 'EX', BREAK: 'BREAK', Prime: 'Prime', 'LV.X': 'LV.X', LVX: 'LV.X' };
function parseCards(wikitext) {
  const rows = new Map(), totals = new Map();
  for (const line of wikitext.split(/\r?\n/)) {
    const m = line.match(/^\{\{Setlist\/entry\|([^|}]+)\|/); if (!m) continue;
    const [num, total] = m[1].trim().split('/'); if (!num) continue;
    if (total) totals.set(String(total), (totals.get(String(total)) || 0) + 1);
    let name = '';
    const id = line.match(/\{\{TCG ID\|[^|]*\|([^|}]+)\|/);
    if (id) name = dec(id[1]);
    else {
      const link = line.match(/\[\[[^\]|]*\|([^\]]+)\]\]/) || line.match(/\[\[([^\]]+)\]\]/);
      name = dec(link ? link[1] : '');
    }
    let suf = '';
    for (const t of line.matchAll(/\{\{([A-Za-z][A-Za-z0-9.X]*)\}\}/g)) { const w = SUF[t[1]]; if (w) suf += ' ' + w; }
    if (name) rows.set(bare(num), { num: pad(num), en: (name + suf).trim() });
  }
  const off = [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
  return { cards: [...rows.values()], n: rows.size, off: off ? +off[0] : 0 };
}

async function enrich(data, log) {
  const idx = parseIndex(await api('List_of_Japanese_Pokémon_Trading_Card_Game_expansions'));
  log('Bulbapedia: indice ' + idx.length + ' set');
  const byName = new Map(idx.map((x) => [norm(x.name), x]));
  const byTitle = new Map(idx.map((x) => [norm(x.title), x]));
  const ID_ALIAS = {
    'S-P Promotional cards': 'SP', 'SV-P Promotional cards': 'SV-P', 'M-P Promotional cards': 'M-P',
    'SM-P Promotional cards': 'SMP', 'BW-P Promotional cards': 'BWP', 'XY-P Promotional cards': 'XYP',
    'DP-P Promotional cards': 'DPP', 'PCG-P Promotional cards': 'PCGP', 'ADV-P Promotional cards': 'ADVP',
    'DPt-P Promotional cards': 'DPtP', 'L-P Promotional cards': 'LP',
  };
  const idOf = {}; const usedIds = new Set(Object.keys(data.sets).map(rawId));
  function rawId(id) { return String(id || '').replace(/^ja:/, ''); }
  const added = [];
  for (const x of idx) {
    let id = Object.keys(data.sets).find((k) => norm(data.sets[k].en || '') === norm(x.name) || norm(data.sets[k].en || '') === norm(x.title));
    if (!id && ID_ALIAS[x.title]) id = ID_ALIAS[x.title];
    if (id && !data.sets[id]) { data.sets[id] = { en: x.name, date: dateIso(x.date) }; usedIds.add(id); added.push(id); }
    if (!id) {
      const era = x.era || '';
      if (/(Diamond & Pearl|DP Era)/.test(era) && x.code) id = 'DP' + x.code;
      else if (/(DPt|DP Trainer)/i.test(era) && x.code) id = 'DPt' + x.code;
      else if (/Promotional/.test(era)) id = 'BP-' + String(x.title.split(/\s+/)[0] || 'SET').toUpperCase();
      else id = 'BP-' + norm(x.title).replace(/\s+/g, '-');
      if (usedIds.has(id)) id += '-2';
      usedIds.add(id); data.sets[id] = { en: x.name, date: dateIso(x.date) }; added.push(id);
    }
    idOf[x.title] = id; data.sets[id].bp = x.title;
  }
  const missing = [], pages = new Map();
  for (const [title, id] of Object.entries(idOf)) {
    const info = data.sets[id], x = idx.find((y) => y.title === title);
    if (!info.date && x && x.date) info.date = dateIso(x.date);
    if (!info.n && x) info.n = x.n;
    if (!info.off && x) info.off = x.n;
    const wt = await api(title + ' (TCG)');
    if (!wt) continue;
    const p = parseCards(wt);
    if (!p.cards.length) continue;
    pages.set(id, p);
    info.n = p.n; info.off = p.off || (x && x.n) || 0;
    const seen = new Set((data.extra[id] || []).map((r) => bare(r[0])));
    for (const c of p.cards) {
      if (seen.has(bare(c.num))) continue; seen.add(bare(c.num));
      (data.extra[id] = data.extra[id] || []).push([c.num, '', c.en]);
    }
  }
  data.empty = data.empty.filter((id) => !(pages.get(id) && pages.get(id).n));
  log('Bulbapedia: aggiunti ' + added.length + ' set, ' + [...pages.values()].reduce((n, p) => n + p.n, 0) + ' carte lette');
  return { added, pages, missing };
}
module.exports = { enrich, parseIndex, parseCards, norm, pad, bare };
