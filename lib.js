/* PokéPrice – logica pura (testabile in Node) */
(function (root) {
  const pos = (v) => typeof v === 'number' && isFinite(v) && v > 0;

  // Sceglie i campi Cardmarket (EUR). Carte solo-holo: usa le chiavi "-holo".
  function pickCM(cm) {
    if (!cm || typeof cm !== 'object') return null;
    const useHolo = !pos(cm.trend) && !pos(cm.avg) && (pos(cm['trend-holo']) || pos(cm['avg-holo']));
    const k = (n) => (useHolo ? cm[n + '-holo'] : cm[n]);
    const o = {
      trend: k('trend'), avg: k('avg'), low: k('low'),
      avg1: k('avg1'), avg7: k('avg7'), avg30: k('avg30'),
      holo: useHolo, updated: cm.updated || null,
    };
    const price = [o.trend, o.avg, o.low].find(pos);
    if (price === undefined) return null;
    o.price = price;
    return o;
  }

  // Le carte con versione normale e holo/reverse hanno due serie di prezzi
  function cmVariants(cm) {
    if (!cm || typeof cm !== 'object') return [];
    const mk = (label, s) => {
      const o = { label, trend: cm['trend' + s], avg: cm['avg' + s], low: cm['low' + s], avg1: cm['avg1' + s], avg7: cm['avg7' + s], avg30: cm['avg30' + s] };
      return [o.trend, o.avg, o.low].some(pos) ? o : null;
    };
    return [mk('Normale', ''), mk('Holo / Reverse', '-holo')].filter(Boolean);
  }

  // Prezzi TCGplayer (USD) per variante (normal, holofoil, reverse-holofoil…)
  function pickTCP(tp) {
    if (!tp || typeof tp !== 'object') return null;
    const items = [];
    for (const [variant, v] of Object.entries(tp)) {
      if (v && typeof v === 'object' && pos(v.marketPrice)) {
        items.push({ variant, market: v.marketPrice, low: pos(v.lowPrice) ? v.lowPrice : null });
      }
    }
    return items.length ? { updated: tp.updated || null, items } : null;
  }

  const pct = (now, before) => (pos(now) && pos(before) ? ((now - before) / before) * 100 : null);

  // Punti per la mini-curva: 30g -> 7g -> 1g -> trend
  function sparkPoints(cm) {
    if (!cm) return [];
    return [cm.avg30, cm.avg7, cm.avg1, cm.price].filter(pos);
  }

  function totalValue(coll, cards) {
    let total = 0, priced = 0, missing = 0, copies = 0;
    for (const [id, e] of Object.entries(coll)) {
      copies += e.qty;
      const c = cards[id];
      const cm = c && pickCM(c.cm);
      if (cm) { total += cm.price * e.qty; priced += 1; } else missing += 1;
    }
    return { total, priced, missing, copies };
  }

  const completion = (owned, total) => (total > 0 ? Math.round((owned / total) * 100) : 0);

  // Statistiche di un set: posseduto, mancante, costo per completare (1 copia per carta)
  function setStats(list, coll, cards) {
    const st = { owned: 0, total: list.length, missing: [], valueAll: 0, valueOwned: 0, cost: 0, unknownMissing: 0, priced: 0 };
    for (const c of list) {
      const have = !!coll[c.id];
      const cm = cards[c.id] && pickCM(cards[c.id].cm);
      const p = cm ? cm.price : null;
      if (p !== null) { st.priced++; st.valueAll += p; }
      if (have) { st.owned++; if (p !== null) st.valueOwned += p; }
      else { st.missing.push(c.id); if (p !== null) st.cost += p; else st.unknownMissing++; }
    }
    st.pct = completion(st.owned, st.total);
    return st;
  }

  // Quante carte possiedi per set (l'id carta è "<set>-<numero>")
  function ownedBySet(coll) {
    const m = {};
    for (const id of Object.keys(coll)) {
      const i = id.lastIndexOf('-');
      if (i > 0) { const s = id.slice(0, i); m[s] = (m[s] || 0) + 1; }
    }
    return m;
  }

  // Maggiori rialzi/ribassi rispetto alla media a 30 giorni (carte sopra minPrice per ridurre il rumore)
  function movers(coll, cards, minPrice = 1, n = 3) {
    const rows = [];
    for (const id of Object.keys(coll)) {
      const c = cards[id]; const cm = c && pickCM(c.cm);
      if (!cm || cm.price < minPrice) continue;
      const d = pct(cm.price, cm.avg30);
      if (d !== null) rows.push({ id, name: c.name, price: cm.price, d });
    }
    rows.sort((a, b) => b.d - a.d);
    return { up: rows.filter((r) => r.d > 0).slice(0, n), down: rows.filter((r) => r.d < 0).slice(-n).reverse() };
  }

  const fmtEUR = (n) => (typeof n === 'number' && isFinite(n)
    ? n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' }) : '—');
  const fmtUSD = (n) => (typeof n === 'number' && isFinite(n)
    ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD' }) : '—');
  const fmtPct = (p) => (p === null || p === undefined ? '—'
    : (p > 0 ? '+' : '') + p.toFixed(1).replace('.', ',') + '%');

  // Lista mancanti da incollare in un messaggio / nota
  function missingText(setName, list, coll, cards) {
    const miss = list.filter((c) => !coll[c.id]);
    const lines = miss.map((c) => {
      const cm = cards[c.id] && pickCM(cards[c.id].cm);
      return `#${c.localId} ${c.name}${cm ? ' — ' + fmtEUR(cm.price) : ''}`;
    });
    return `${setName} — mancanti ${miss.length}/${list.length}\n` + lines.join('\n');
  }
  const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  function missingCSV(setName, list, coll, cards) {
    const rows = ['set;id;numero;nome;prezzo_eur'];
    for (const c of list) {
      if (coll[c.id]) continue;
      const cm = cards[c.id] && pickCM(cards[c.id].cm);
      rows.push([setName, c.id, c.localId, c.name, cm ? cm.price : ''].map(csvCell).join(';'));
    }
    return rows.join('\n');
  }

  // "pikachu 025" o "pikachu 025/165" -> {name:'pikachu', num:'025'}
  function parseQuery(q) {
    const m = String(q).trim().match(/^(.*?)\s+(\d{1,3})(?:\s*\/\s*\d+)?$/);
    return m && m[1] ? { name: m[1].trim(), num: m[2] } : { name: String(q).trim(), num: null };
  }
  const sameNum = (a, b) => String(a).replace(/^0+/, '') === String(b).replace(/^0+/, '');

  /* ---------- backup / trasferimento ---------- */
  function cleanEntry(e) {
    const qty = Math.floor(typeof e === 'number' ? e : (e && e.qty));
    if (!(qty >= 1)) return null;
    const r = { qty: Math.min(qty, 999) };
    if (e && typeof e === 'object') {
      if (typeof e.name === 'string') r.name = e.name.slice(0, 80);
      if (typeof e.image === 'string') r.image = e.image.slice(0, 200);
      if (typeof e.setName === 'string') r.setName = e.setName.slice(0, 80);
    }
    return r;
  }
  function cleanMap(o, withQty) {
    const out = {};
    if (Array.isArray(o)) { for (const id of o) if (typeof id === 'string' && id.includes('-')) out[id] = withQty ? { qty: 1 } : {}; return out; }
    for (const [id, e] of Object.entries(o || {})) {
      if (typeof id !== 'string' || !id.includes('-')) continue;
      if (withQty) { const r = cleanEntry(e); if (r) out[id] = r; }
      else {
        const r = {};
        if (e && typeof e === 'object') {
          if (typeof e.name === 'string') r.name = e.name.slice(0, 80);
          if (typeof e.image === 'string') r.image = e.image.slice(0, 200);
          if (typeof e.setName === 'string') r.setName = e.setName.slice(0, 80);
        }
        out[id] = r;
      }
    }
    return out;
  }
  function toBase64(s) { return btoa(unescape(encodeURIComponent(s))); }
  function fromBase64(s) { return decodeURIComponent(escape(atob(s))); }

  function toCode(state) {
    const c = {}; for (const [id, e] of Object.entries(state.coll)) c[id] = e.qty;
    return toBase64(JSON.stringify({ c, w: Object.keys(state.wish || {}) }));
  }
  function parseBackup(text) {
    text = String(text || '').trim();
    let obj;
    try { obj = JSON.parse(text); }
    catch { try { obj = JSON.parse(fromBase64(text.replace(/\s+/g, ''))); } catch { throw new Error('Formato non riconosciuto'); } }
    if (!obj || typeof obj !== 'object' || !(obj.coll || obj.c)) throw new Error('Il file non contiene una collezione');
    const hist = {};
    for (const [d, v] of Object.entries(obj.hist || {})) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && pos(v)) hist[d] = v;
    return { coll: cleanMap(obj.coll || obj.c, true), wish: cleanMap(obj.wish || obj.w, false), hist };
  }
  function mergeImport(cur, inc, mode) {
    if (mode === 'replace') return { coll: inc.coll, wish: inc.wish, hist: { ...cur.hist, ...inc.hist } };
    const coll = { ...cur.coll };
    for (const [id, e] of Object.entries(inc.coll)) coll[id] = coll[id] ? { ...e, ...coll[id], qty: Math.max(coll[id].qty, e.qty) } : e;
    return { coll, wish: { ...inc.wish, ...cur.wish }, hist: { ...inc.hist, ...cur.hist } };
  }

  /* ---------- scanner: lettura del numero collezione dall'OCR ---------- */
  const fixDigits = (s) => String(s).replace(/[Oo]/g, '0').replace(/[Il|]/g, '1');
  const numPart = (s) => String(s).replace(/\D/g, '').replace(/^0+/, '');
  const PROMO_SET = { SWSH: 'swshp', SVP: 'svp', SV: 'svp', SM: 'smp', XY: 'xyp', BW: 'bwp', HGSS: 'hgssp', DP: 'dpp', ME: 'mep', MEP: 'mep' };

  // Cerca "025/165", "58/102", "TG12/TG30" oppure "SWSH001" / "SVP 001" nel testo letto dalla foto
  function parseCollector(text) {
    const t = String(text || '');
    const re = /(?:^|[^A-Za-z0-9])([A-Z]{2,3})?\s?([0-9OIl|]{1,4})\s*\/\s*([A-Z]{2,3})?\s?([0-9OIl|]{1,4})(?![0-9])/g;
    let m;
    while ((m = re.exec(t))) {
      const num = fixDigits(m[2]), total = fixDigits(m[4]);
      if (!/^\d{1,3}$/.test(num) || !/^\d{1,3}$/.test(total) || !(+total > 0)) continue;
      return { kind: 'num', prefix: m[1] || '', num, total, totalPrefix: m[3] || '' };
    }
    const pm = t.match(/(?:^|[^A-Za-z])(SWSH|SVP|HGSS|MEP|SV|SM|XY|BW|DP|ME)\s?-?\s?([0-9OIl]{3,4})(?![0-9])/);
    if (pm) { const num = fixDigits(pm[2]); if (/^\d{3,4}$/.test(num)) return { kind: 'promo', prefix: pm[1], num }; }
    return null;
  }

  // Somiglianza tra due testi (coefficiente di Dice sui bigrammi)
  function dice(a, b) {
    const g = (s) => { s = String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); const o = []; for (let i = 0; i < s.length - 1; i++) o.push(s.slice(i, i + 2)); return o; };
    const A = g(a), B = g(b); if (!A.length || !B.length) return 0;
    const cnt = new Map(); for (const x of B) cnt.set(x, (cnt.get(x) || 0) + 1);
    let hit = 0; for (const x of A) { const c = cnt.get(x); if (c) { hit++; cnt.set(x, c - 1); } }
    return (2 * hit) / (A.length + B.length);
  }
  // Quanto il nome della carta compare nel testo letto
  function nameScore(text, name) {
    const nm = String(name).toLowerCase().replace(/[^a-z0-9 ]/g, '').trim(); if (!nm) return 0;
    const low = String(text).toLowerCase();
    if (low.includes(nm)) return 1;
    return Math.max(0, ...String(text).split(/\n|\|/).map((l) => dice(l, name)));
  }
  const STOP = /^(basic|stage|trainer|item|supporter|energy|pokemon|pokémon|hp|illus|weakness|resistance|retreat|ability|rule)$/i;
  // Prima parola "da nome" nel testo (per quando manca il numero)
  function guessName(text) {
    for (const line of String(text || '').split(/\n/)) {
      const m = line.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’.\-]{2,}(?:\s[A-Za-zÀ-ÿ'’.\-]{2,})?/);
      if (m && !m[0].split(/\s/).every((w) => STOP.test(w))) return m[0].trim();
    }
    return '';
  }

  const api = {
    pos, pickCM, cmVariants, pickTCP, pct, sparkPoints, totalValue, completion, setStats, ownedBySet, movers,
    fmtEUR, fmtUSD, fmtPct, parseCollector, numPart, PROMO_SET, dice, nameScore, guessName, missingText, missingCSV, parseQuery, sameNum, toCode, parseBackup, mergeImport,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PP = api;
})(typeof self !== 'undefined' ? self : this);
