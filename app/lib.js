/* PokéPrice – logica pura (testabile in Node) */
(function (root) {
  const pos = (v) => typeof v === 'number' && isFinite(v) && v > 0;

  // v40: come si leggono i prezzi Cardmarket di TCGdex. La serie principale (trend, avg…) è il prodotto stesso, nella sua
  // finitura: Normale se la carta esiste normale, altrimenti Holo (es. Charizard del Set Base: esiste solo holo).
  // La serie "-holo" è quella delle copie lucide aggiuntive: Reverse se la carta ha il reverse, Holo se ha normale e holo;
  // se la carta non ha una seconda versione quei numeri non riguardano nessuna copia vera e si ignorano.
  const known = (v) => !!(v && typeof v === 'object' && (v.normal === true || v.holo === true || v.reverse === true));
  function finishes(v) {
    if (!known(v)) return { main: '', second: 'Holo / Reverse' }; // varianti sconosciute: come prima
    const main = v.normal === true ? 'Normale' : v.holo === true ? 'Holo' : 'Reverse';
    const second = v.reverse === true && main !== 'Reverse' ? 'Reverse' : v.normal === true && v.holo === true ? 'Holo' : '';
    return { main, second };
  }
  // Sceglie i campi Cardmarket (EUR). Se la serie principale manca usa la seconda, ma solo se la seconda versione esiste.
  function pickCM(cm, variants) {
    if (!cm || typeof cm !== 'object') return null;
    const f = finishes(variants);
    const useHolo = !pos(cm.trend) && !pos(cm.avg) && !!f.second && (pos(cm['trend-holo']) || pos(cm['avg-holo']));
    const k = (n) => (useHolo ? cm[n + '-holo'] : cm[n]);
    const o = {
      trend: k('trend'), avg: k('avg'), low: k('low'),
      avg1: k('avg1'), avg7: k('avg7'), avg30: k('avg30'),
      holo: useHolo, updated: cm.updated || null, label: useHolo ? (f.second === 'Holo / Reverse' ? 'Holo' : f.second) : f.main,
    };
    const price = [o.trend, o.avg, o.low].find(pos);
    if (price === undefined) return null;
    o.price = price;
    return o;
  }

  // Righe di prezzo per versione: una per finitura che esiste davvero. Con variants sconosciute resta il vecchio schema.
  function cmVariants(cm, variants) {
    if (!cm || typeof cm !== 'object') return [];
    const f = finishes(variants), mk = (label, s) => {
      const o = { label, trend: cm['trend' + s], avg: cm['avg' + s], low: cm['low' + s], avg1: cm['avg1' + s], avg7: cm['avg7' + s], avg30: cm['avg30' + s] };
      return [o.trend, o.avg, o.low].some(pos) ? o : null;
    };
    return [mk(f.main || 'Normale', ''), f.second ? mk(f.second, '-holo') : null].filter(Boolean);
  }
  // v40: edizioni e varianti speciali (TCGdex variants_detailed): 1ª edizione, Shadowless, timbri, Jumbo, holo Cosmos…
  // Ognuna rimanda a un prodotto Cardmarket. Nello stesso prodotto la versione normale (o holo) usa la serie principale e il
  // reverse la serie "-holo". slimEditions(vd, prodotto principale) → [{ l: etichetta, p: prodotto, m: è il prodotto principale, cm }]
  // (null se non c'è niente oltre al prodotto principale); editionRows le unisce: stesso prodotto e stessa serie = un solo prezzo.
  const ED_TYPE = { normal: 'Normale', holo: 'Holo', reverse: 'Reverse' };
  const ED_SUB = { unlimited: 'Unlimited', shadowless: 'Shadowless', 'shadowless-red-cheek': 'Shadowless guance rosse', 'red-cheek': 'guance rosse', '1999-2000-copyright': 'copyright 1999-2000', 'first-edition': '1ª edizione' };
  const ED_STAMP = { '1st-edition': '1ª edizione', 'pokemon-together': 'timbro Pokémon Together', snowflake: 'timbro fiocco di neve', 'poketour-99': 'timbro Poké Tour 1999', 'pokemon-center': 'timbro Pokémon Center', staff: 'timbro Staff', 'w-promo': 'timbro W', prerelease: 'timbro Prerelease', 'league-promo': 'timbro Lega' };
  const ED_FOIL = { cosmos: 'Cosmos', cracked: 'Cracked Ice', tinsel: 'Tinsel', galaxy: 'Galaxy', 'mirror': 'Mirror', 'pokeball': 'Poké Ball', 'masterball': 'Master Ball' };
  const words = (k) => String(k).replace(/[-_]+/g, ' ');
  function edLabel(d) {
    const st = Array.isArray(d.stamp) ? d.stamp : [], first = st.includes('1st-edition');
    const parts = [d.foil ? 'Holo ' + (ED_FOIL[d.foil] || words(d.foil)) : ED_TYPE[d.type] || words(d.type || ''), first ? '1ª edizione' : '', d.subtype ? ED_SUB[d.subtype] || words(d.subtype) : '', d.size && d.size !== 'standard' ? (d.size === 'jumbo' ? 'Jumbo' : words(d.size)) : ''];
    for (const x of st) if (x !== '1st-edition') parts.push(ED_STAMP[x] || 'timbro ' + words(x));
    if (d.foil && d.type === 'reverse') parts[0] = 'Reverse ' + (ED_FOIL[d.foil] || words(d.foil));
    return parts.filter(Boolean).join(' ');
  }
  function slimEditions(vd, mainProduct) {
    if (!Array.isArray(vd)) return null;
    const list = vd.filter((d) => d && d.pricing && d.pricing.cardmarket), out = [];
    for (const d of list) { const cm = d.pricing.cardmarket, p = cm.idProduct || (d.thirdParty && d.thirdParty.cardmarket) || edLabel(d);
      const pair = list.some((x) => x !== d && (x.pricing.cardmarket.idProduct || '') === (cm.idProduct || '') && x.type !== d.type);
      const main = [cm.trend, cm.avg].some(pos), second = [cm['trend-holo'], cm['avg-holo']].some(pos); // il solo minimo non basta per dire che la serie c'è
      const s = d.type === 'reverse' && (pair || (!main && second)) ? '-holo' : ''; if (s ? !second : !main) continue;
      const k = {}; for (const n of ['trend', 'avg', 'low', 'avg7', 'avg30']) if (pos(cm[n + s])) k[n] = cm[n + s];
      out.push({ l: edLabel(d), p: String(p) + s, m: !!mainProduct && cm.idProduct === mainProduct, cm: k }); }
    return out.some((o) => !o.m) ? out : null;
  }
  function editionRows(ed) {
    if (!Array.isArray(ed)) return [];
    const by = new Map(); for (const o of ed) { const r = by.get(o.p); if (r) { if (!r.ls.includes(o.l)) r.ls.push(o.l); } else by.set(o.p, { ls: [o.l], m: o.m, ...o.cm }); }
    return [...by.values()].map((r) => ({ label: r.ls.join(' / '), main: !!r.m, trend: r.trend, avg: r.avg, low: r.low, avg7: r.avg7, avg30: r.avg30 }));
  }
  // Prezzi TCGplayer: nomi delle varianti in italiano
  const TP_LABEL = { normal: 'Normale', holofoil: 'Holo', reverseHolofoil: 'Reverse', '1stEditionHolofoil': 'Holo 1ª edizione', '1stEditionNormal': 'Normale 1ª edizione', unlimitedHolofoil: 'Holo Unlimited', unlimited: 'Unlimited', '1stEdition': '1ª edizione' };
  const tpLabel = (k) => { const c = String(k).replace(/-([a-z0-9])/g, (_, x) => x.toUpperCase()).replace(/^1st/, '1st'); return TP_LABEL[k] || TP_LABEL[c] || String(k).replace(/-/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'); }; // TCGdex scrive sia reverseHolofoil sia reverse-holofoil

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

  // v17: valore di una voce della collezione. Le copie Reverse/Holo usano il prezzo Cardmarket "holo"
  // (stessa serie mostrata come "Holo / Reverse" nella scheda) se c'è; altrimenti il prezzo normale. null = nessun prezzo.
  // v40: con le varianti note, la seconda serie vale solo per la seconda versione vera (Reverse, o Holo accanto alla Normale);
  // le copie Holo di una carta che esiste solo holo valgono il prezzo principale.
  function entryValue(e, cmRaw, variants) {
    const base = pickCM(cmRaw, variants); if (!base || !e) return null;
    const q = variantQty(e), qty = q.normal + q.reverse + q.holo;
    if (base.holo) return base.price * qty;
    const f = finishes(variants), hp = f.second ? [cmRaw['trend-holo'], cmRaw['avg-holo'], cmRaw['low-holo']].find(pos) : undefined, sp = hp || base.price;
    if (!known(variants)) return base.price * q.normal + sp * (q.reverse + q.holo);
    const of = (k) => (k === 'reverse' ? (f.second === 'Reverse' ? sp : base.price) : k === 'holo' ? (f.second === 'Holo' ? sp : base.price) : base.price);
    return base.price * q.normal + of('reverse') * q.reverse + of('holo') * q.holo;
  }
  function totalValue(coll, cards) {
    let total = 0, priced = 0, missing = 0, copies = 0;
    for (const [id, e] of Object.entries(coll)) {
      copies += e.qty;
      const c = cards[id];
      const v = c ? entryValue(e, c.cm, c.variants) : null;
      if (v !== null) { total += v; priced += 1; } else missing += 1;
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

  /* ---------- condizione (scala Cardmarket) ---------- */
  const CONDITIONS = [
    { id: 'MT', label: 'Mint' }, { id: 'NM', label: 'Near Mint' }, { id: 'EX', label: 'Excellent' },
    { id: 'GD', label: 'Good' }, { id: 'LP', label: 'Light Played' }, { id: 'PL', label: 'Played' }, { id: 'PO', label: 'Poor' },
  ];
  const COND_IDS = CONDITIONS.map((c) => c.id);
  const DEFAULT_COND = 'NM';
  const condOf = (e) => (e && COND_IDS.includes(e.cond) ? e.cond : DEFAULT_COND);
  const condLabel = (id) => (CONDITIONS.find((c) => c.id === id) || CONDITIONS[1]).label;

  // Stima per condizione: coefficienti FISSI e indicativi scelti da PokéPrice (non sono dati Cardmarket né TCGdex).
  // Si applicano al trend Cardmarket, che è una media su tutte le condizioni. Mostrare sempre l'etichetta "stima".
  const COND_FACTOR = { MT: 1, NM: 1, EX: 0.85, GD: 0.7, LP: 0.6, PL: 0.45, PO: 0.3 };
  function condEstimate(price, cond) {
    if (!pos(price)) return null;
    const f = COND_FACTOR[COND_IDS.includes(cond) ? cond : DEFAULT_COND];
    return Math.round(price * f * 100) / 100;
  }
  // Link Cardmarket (sito IT). Con condizione: filtro "condizione minima" (MT=1 … PO=7, ordine della scala Cardmarket).
  function cardmarketUrl(name, num, cond) {
    const q = [name, num].filter((x) => x !== undefined && x !== null && String(x).trim() !== '').join(' ');
    let u = 'https://www.cardmarket.com/it/Pokemon/Products/Search?searchString=' + encodeURIComponent(q);
    const i = COND_IDS.indexOf(cond);
    if (i >= 0) u += '&minCondition=' + (i + 1);
    return u;
  }

  /* ---------- promo: dati verificati il 02/12/2026 confrontando TCGdex con Limitless TCG ---------- */
  // Set TCGdex -> codice Limitless (immagini ufficiali per set promo ed energie)
  const LIMITLESS = { hgssp: 'HSP', bwp: 'BWP', xyp: 'XYP', smp: 'SMP', swshp: 'SP', svp: 'SVP', mep: 'MEP', sve: 'SVE', mee: 'MEE', '30th': '30C', '30th-c': '30C' };
  // 30th Classic Collection: TCGdex numera 001-030, la carta stampata dice CC1-CC30
  const CC30 = { '001': 'CC2', '002': 'CC8', '003': 'CC11', '004': 'CC20', '005': 'CC3', '006': 'CC9', '007': 'CC5', '008': 'CC25', '009': 'CC22', '010': 'CC13',
    '011': 'CC14', '012': 'CC27', '013': 'CC24', '014': 'CC1', '015': 'CC4', '016': 'CC19', '017': 'CC23', '018': 'CC15', '019': 'CC16', '020': 'CC17',
    '021': 'CC18', '022': 'CC12', '023': 'CC21', '024': 'CC6', '025': 'CC10', '026': 'CC28', '027': 'CC29', '028': 'CC26', '029': 'CC7', '030': 'CC30' };
  // McDonald's e Celebrations Classic: immagini da pokemontcg.io (numeri e nomi verificati uno per uno)
  const PTCG_SET = { '2011bw': 'mcd11', '2012bw': 'mcd12', '2014xy': 'mcd14', '2015xy': 'mcd15', '2016xy': 'mcd16', '2017sm': 'mcd17', '2018sm': 'mcd18', '2019sm': 'mcd19', '2021swsh': 'mcd21', '2022swsh': 'mcd22' };
  const CEL25CC = { CC001: '2_A', CC002: '4_A', CC003: '15_A', CC004: '73_A', CC005: '8_A', CC006: '15_B', CC007: '15_C', CC008: '24_A', CC009: '20_A', CC010: '66_A',
    CC011: '9_A', CC012: '86_A', CC013: '88_A', CC014: '93_A', CC015: '17_A', CC016: '15_D', CC017: '109_A', CC018: '145_A', CC019: '107_A', CC020: '113_A',
    CC021: '114_A', CC022: '54_A', CC023: '97_A', CC024: '76_A', CC025: '60_A' };
  /* ---------- loghi dei set: TCGdex, poi inglese, poi pokemontcg.io / Scrydex (verificati a vista) ---------- */
  const LOGO_PTCG = { basep: 'basep', 'tk-ex-latio': 'tk1b', 'tk-ex-latia': 'tk1a', 'tk-ex-p': 'tk2a', 'tk-ex-m': 'tk2b', hgss3: 'hgss3',
    '2011bw': 'mcd11', '2012bw': 'mcd12', rc: 'bw11', '2014xy': 'mcd14', xy3: 'xy3', '2015xy': 'mcd15', '2016xy': 'mcd16', '2017sm': 'mcd17',
    'sm3.5': 'sm35', 'sm7.5': 'sm75', '2018sm': 'mcd18', sma: 'sma', '2019sm': 'mcd19', '2021swsh': 'mcd21', 'swsh4.5sv': 'swsh45sv', cel25cc: 'cel25c',
    swsh9tg: 'swsh9tg', swsh10tg: 'swsh10tg', '2022swsh': 'mcd22', swsh11tg: 'swsh11tg', swsh12tg: 'swsh12tg', 'swsh12.5gg': 'swsh12pt5gg',
    svp: 'svp', sv05: 'sv5' };
  const LOGO_SCRYDEX = { mep: 'mep', mee: 'mee', '30th': 'me55', '30th-c': 'me55c', me06: 'me6', '2023sv': 'mcd23', '2024sv': 'mcd24',
    'tk-dp-l': 'tk3a', 'tk-dp-m': 'tk3b', 'tk-hs-r': 'tk4a', 'tk-hs-g': 'tk4b', 'tk-bw-z': 'tk5a', 'tk-bw-e': 'tk5b', 'tk-xy-sy': 'tk6a', 'tk-xy-n': 'tk6b',
    'tk-xy-b': 'tk7a', 'tk-xy-w': 'tk7b', 'tk-xy-latio': 'tk8a', 'tk-xy-latia': 'tk8b', 'tk-xy-su': 'tk9a', 'tk-xy-p': 'tk9b', 'tk-sm-l': 'tk10a', 'tk-sm-r': 'tk10b' };
  // Set senza logo proprio: logo ufficiale più vicino (verificato a vista)
  const GENERIC_LOGO = 'https://images.scrydex.com/pokemon/miscp-logo/logo'; // logo "Pokémon Trading Card Game"
  const LOGO_EXTRA = {
    'ex5.5': 'https://images.scrydex.com/pokemon/wb1-logo/logo',
    exu: 'https://assets.tcgdex.net/en/ex/ex10/logo.webp', // la Unown Collection fa parte di Unseen Forces
    bog: GENERIC_LOGO, miscp: GENERIC_LOGO, sve: GENERIC_LOGO, mfb: GENERIC_LOGO, xya: GENERIC_LOGO, B2a: GENERIC_LOGO, sp: GENERIC_LOGO, jumbo: GENERIC_LOGO, wp: GENERIC_LOGO,
    A3a: 'https://assets.tcgdex.net/en/tcgp/A3a/001/low.webp', A3b: 'https://assets.tcgdex.net/en/tcgp/A3b/001/low.webp', B1a: 'https://assets.tcgdex.net/en/tcgp/B1a/001/low.webp',
  };
  function logoCandidates(set) {
    const out = []; const add = (u) => { if (u && !out.includes(u)) out.push(u); };
    if (!set) return out;
    if (typeof set.logo === 'string' && set.logo) add(set.logo + '.webp');
    if (typeof set.logoEn === 'string' && set.logoEn) add(set.logoEn + '.webp');
    if (LOGO_PTCG[set.id]) add(`https://images.pokemontcg.io/${LOGO_PTCG[set.id]}/logo.png`);
    if (LOGO_SCRYDEX[set.id]) add(`https://images.scrydex.com/pokemon/${LOGO_SCRYDEX[set.id]}-logo/logo`);
    if (LOGO_EXTRA[set.id]) add(LOGO_EXTRA[set.id]);
    return out;
  }
  // Immagini "segnaposto" che alcuni server restituiscono al posto di un errore: vanno trattate come mancanti
  function isPlaceholderImg(url, w, h) {
    url = String(url || '');
    if (url.includes('images.pokemontcg.io') && w === 640 && h === 892) return true;
    // v29: Scrydex per le carte che non ha risponde col retro della carta (medium 367x511, large 640x892)
    if (/images\.scrydex\.com\/pokemon\/.+\/(medium|large)$/.test(url) && ((w === 367 && h === 511) || (w === 640 && h === 892))) return true;
    return false;
  }

  // Promo che esistono (Limitless) ma mancano in TCGdex. Ricontrollate il 06/12/2026 con tools/verifica-carte.js:
  // le promo mep 111-117 ora sono in TCGdex e sono state tolte (contarle due volte rendeva il set incompletabile).
  const EXTRA_CARDS = {
    smp: [['SM30a', 'Tapu Koko'], ['SM103a', 'Lunala-GX'], ['SM104a', 'Solgaleo-GX']],
  };
  // v29: ultima riserva per le immagini, Scrydex (stessi codici set di pokemontcg.io). Verificata il 06/12/2026
  // sulle 478 carte TCGdex senza immagine (McDonald's, kit allenatore, Pocket, promo).
  const SCRYDEX_SET = { 'ex5.5': 'pop1', exu: 'ex10' };
  const scrydexSet = (sid) => SCRYDEX_SET[sid] || PTCG_SET[sid] || LOGO_SCRYDEX[sid] || LOGO_PTCG[sid] || String(sid).toLowerCase();
  function extraCards(setId) {
    return (EXTRA_CARDS[setId] || []).map(([localId, name]) => ({ id: `${setId}-${localId}`, localId, name, image: null, extra: true }));
  }
  function extraCard(id) {
    const k = String(id).lastIndexOf('-');
    return k > 0 ? extraCards(id.slice(0, k)).find((c) => c.id === id) || null : null;
  }
  // Numero stampato sulla carta (diverso dal numero TCGdex solo per alcune collezioni)
  function printedNum(c) {
    const k = c && typeof c.id === 'string' ? c.id.lastIndexOf('-') : -1;
    if (k > 0 && c.id.slice(0, k) === '30th-c' && CC30[c.localId]) return CC30[c.localId];
    return c ? c.localId : '';
  }
  // Ordine naturale dei numeri carta: 2 < 10 < 30a < SM31, lettere finali dopo
  function cmpLocal(a, b) {
    const pa = String(a).match(/^([A-Za-z]*)(\d*)(.*)$/), pb = String(b).match(/^([A-Za-z]*)(\d*)(.*)$/);
    if (pa[1] !== pb[1]) return pa[1] < pb[1] ? -1 : 1;
    const na = pa[2] === '' ? Infinity : +pa[2], nb = pb[2] === '' ? Infinity : +pb[2];
    if (na !== nb) return na - nb;
    return pa[3] < pb[3] ? -1 : pa[3] > pb[3] ? 1 : 0;
  }
  // In italiano TCGdex ha meno set e meno carte: si completa con l'inglese
  function mergeSetList(main, en) {
    main = Array.isArray(main) ? main : []; en = Array.isArray(en) ? en : [];
    const byId = new Map(main.map((s) => [s.id, s]));
    const out = [];
    for (const e of en) {
      const m = byId.get(e.id);
      if (!m) { out.push({ ...e, onlyEn: true }); continue; }
      const mt = (m.cardCount && m.cardCount.total) || 0, et = (e.cardCount && e.cardCount.total) || 0;
      const r = et > mt ? { ...m, cardCount: { ...(m.cardCount || {}), total: et } } : { ...m };
      if (e.logo && e.logo !== m.logo) r.logoEn = e.logo;
      out.push(r);
      byId.delete(e.id);
    }
    for (const m of byId.values()) out.push(m);
    return withExtraCounts(out);
  }
  // Il conteggio del set include le promo aggiunte a mano
  function withExtraCounts(list) {
    return list.map((s) => {
      const x = (EXTRA_CARDS[s.id] || []).length;
      return x ? { ...s, cardCount: { ...(s.cardCount || {}), total: ((s.cardCount && s.cardCount.total) || 0) + x } } : s;
    });
  }
  function mergeSetCards(setId, main, en) {
    const base = (main && main.cards) || [];
    const have = new Set(base.map((c) => c.id));
    const add = [];
    for (const c of (en && en.cards) || []) if (!have.has(c.id)) { add.push({ ...c, onlyEn: !!main }); have.add(c.id); }
    for (const c of extraCards(setId)) if (!have.has(c.id)) { add.push(c); have.add(c.id); }
    const cards = base.concat(add);
    if (add.length) cards.sort((a, b) => cmpLocal(a.localId, b.localId));
    const r = { ...(main || en || { id: setId, name: setId }), cards };
    if (main && en && en.logo && en.logo !== main.logo) r.logoEn = en.logo;
    return r;
  }

  /* ---------- immagini: TCGdex, poi altra lingua, poi pokemontcg.io ---------- */
  // Restituisce gli indirizzi da provare in ordine; l'interfaccia passa al successivo se uno non carica.
  function imgCandidates(c, q, lang) {
    const out = []; const add = (u) => { if (!out.includes(u)) out.push(u); };
    const hi = q === 'high';
    if (c && typeof c.image === 'string' && c.image) {
      add(`${c.image}/${hi ? 'high' : 'low'}.webp`);
      const m = c.image.match(/^(https:\/\/assets\.tcgdex\.net\/)([a-z-]+)(\/.*)$/);
      if (m && m[2] !== 'en') add(`${m[1]}en${m[3]}/${hi ? 'high' : 'low'}.webp`);
    }
    const id = c && typeof c.id === 'string' ? c.id : '';
    const k = id.lastIndexOf('-');
    if (k > 0) {
      const set = id.slice(0, k).toLowerCase(), num = id.slice(k + 1);
      // Set promo ed energie: immagini ufficiali da Limitless (prima nella lingua scelta, poi in inglese)
      const lc = LIMITLESS[id.slice(0, k)];
      if (lc) {
        let n = id.slice(0, k) === '30th-c' ? CC30[num] : num.replace(/^(SWSH|HGSS|SVP|SM|XY|BW|SV)(?=\d)/i, '');
        if (n) {
          const m = n.match(/^(\d+)([a-z]?)$/i);
          if (m) n = m[1].padStart(3, '0') + m[2];
          const langs = lang && lang !== 'en' ? [lang.toUpperCase(), 'EN'] : ['EN'];
          for (const L of langs) add(`https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/${lc}/${lc}_${encodeURIComponent(n)}_R_${L}_${hi ? 'LG' : 'SM'}.png`);
        }
      }
      const sid = id.slice(0, k);
      if (PTCG_SET[sid]) add(`https://images.pokemontcg.io/${PTCG_SET[sid]}/${encodeURIComponent(num.replace(/^0+(?=\d)/, ''))}${hi ? '_hires' : ''}.png`);
      if (sid === 'cel25cc' && CEL25CC[num]) add(`https://images.pokemontcg.io/cel25c/${CEL25CC[num]}${hi ? '_hires' : ''}.png`);
      // Kit allenatore: TCGdex spesso ha l'immagine solo in altre lingue
      if (/^tk-/.test(set)) for (const l of ['en', 'it', 'fr', 'de', 'es']) add(`https://assets.tcgdex.net/${l}/tk/${id.slice(0, k)}/${encodeURIComponent(num)}/${hi ? 'high' : 'low'}.webp`);
      const norm = set.replace(/^([a-z]+)0(\d)/, '$1$2');
      const pt = [norm.replace('.5', 'pt5'), norm.replace('.5', '5')];
      const sets = !norm.includes('.5') ? [norm] : /^sv\d/.test(norm) ? pt : pt.reverse();
      const nums = [num.replace(/^0+(?=\d)/, ''), num, num.replace(/^([A-Za-z]+)0+(?=\d)/, '$1')].filter((v, i, a) => a.indexOf(v) === i);
      for (const st of sets) for (const n of nums) add(`https://images.pokemontcg.io/${encodeURIComponent(st)}/${encodeURIComponent(n)}${hi ? '_hires' : ''}.png`);
      // Scrydex: prima il numero senza zeri (mep-93 c'è, mep-093 no), poi com'è. Alcune carte vere in "medium"
      // misurano come il retro generico (367x511) e vengono scartate: per le miniature si riprova in "large".
      const sx = scrydexSet(sid);
      const sxNums = [num.replace(/^0+(?=\d)/, ''), num].filter((v, i, a) => a.indexOf(v) === i);
      for (const size of hi ? ['large'] : ['medium', 'large']) for (const n of sxNums) add(`https://images.scrydex.com/pokemon/${encodeURIComponent(sx)}-${encodeURIComponent(n)}/${size}`);
    }
    return out;
  }


  /* ---------- v17: possesso per variante (Normale / Reverse / Holo) ---------- */
  // Formato salvato: { qty, v?: { normal, reverse, holo } }. qty resta SEMPRE il totale, così totali, CSV,
  // backup e versioni vecchie dell'app continuano a funzionare. Senza "v" (dati vecchi) tutte le copie sono Normale.
  const VARIANTS = ['normal', 'reverse', 'holo'];
  const VARIANT_LABEL = { normal: 'Normale', reverse: 'Reverse', holo: 'Holo' };
  const cnt = (x) => { const n = Math.floor(+x); return n > 0 ? Math.min(n, 999) : 0; };
  // Ripartizione coerente con qty: se qty è cambiato altrove (scanner, versioni vecchie) la differenza va su Normale.
  function variantQty(e) {
    const qty = cnt(e && (typeof e === 'number' ? e : e.qty));
    const v = e && typeof e === 'object' && e.v && typeof e.v === 'object' ? e.v : {};
    const reverse = Math.min(cnt(v.reverse), qty), holo = Math.min(cnt(v.holo), qty - reverse);
    return { normal: qty - reverse - holo, reverse, holo };
  }
  // Nuova voce con la variante cambiata (n copie). null = nessuna copia rimasta (togliere dalla collezione).
  function setVariantQty(e, variant, n) {
    if (!VARIANTS.includes(variant)) return e && e.qty > 0 ? { ...e } : null;
    const q = variantQty(e); q[variant] = cnt(n);
    const qty = Math.min(999, q.normal + q.reverse + q.holo);
    if (!qty) return null;
    const r = { ...(e && typeof e === 'object' ? e : {}), qty };
    if (q.reverse || q.holo) r.v = { normal: q.normal, reverse: q.reverse, holo: q.holo }; else delete r.v;
    return r;
  }
  // Varianti da mostrare nella scheda: quelle che TCGdex segnala + quelle già possedute. Meno di 2 = contatore unico.
  function variantList(cardVariants, e) {
    const q = variantQty(e);
    const tv = cardVariants && typeof cardVariants === 'object' ? cardVariants : {};
    const out = VARIANTS.filter((k) => tv[k] === true || (k !== 'normal' && q[k] > 0));
    if (out.length < 2 && !q.reverse && !q.holo) return []; // carta con una sola variante: basta il contatore unico
    if (!out.includes('normal') && q.normal > 0) out.unshift('normal'); // copie non ancora assegnate a una variante
    return out.length >= 2 ? out : [];
  }
  // Nome della variante nella scheda. Le copie "Normale" di una carta che TCGdex non dà in versione normale
  // sono copie salvate prima delle varianti: si chiamano "Non indicata" finché l'utente non le sposta.
  function variantLabel(k, cardVariants) {
    if (k === 'normal' && cardVariants && typeof cardVariants === 'object' && cardVariants.normal !== true) return 'Non indicata';
    return VARIANT_LABEL[k] || k;
  }
  // Testo breve per le righe: "2 Normale · 1 Reverse" (vuoto se sono tutte Normale)
  function variantText(e) {
    const q = variantQty(e);
    if (!q.reverse && !q.holo) return '';
    return VARIANTS.filter((k) => q[k]).map((k) => `${q[k]} ${VARIANT_LABEL[k]}`).join(' · ');
  }

  /* ---------- avvisi prezzo dei desideri (v18) ---------- */
  // Soglia in € salvata nella voce dei desideri: { name, image, setName, target? }
  function parseEUR(v) {
    if (typeof v === 'number') return pos(v) && v < 1e6 ? Math.round(v * 100) / 100 : null;
    let s = String(v ?? '').replace(/[€\s]/g, '');
    if (!s) return null;
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, ''); // 1.250,50
    s = s.replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
    const n = +s; return pos(n) && n < 1e6 ? Math.round(n * 100) / 100 : null;
  }
  // v37: importi per la sezione Spese: come parseEUR ma 0 è un valore valido (carta trovata/regalo).
  function parseAmount(v) {
    if (typeof v === 'number') return isFinite(v) && v >= 0 && v < 1e6 ? Math.round(v * 100) / 100 : null;
    let s = String(v ?? '').replace(/[€\s]/g, '');
    if (!s) return null;
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, '');
    s = s.replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
    const n = +s; return isFinite(n) && n >= 0 && n < 1e6 ? Math.round(n * 100) / 100 : null;
  }
  const wishTarget = (e) => (e && pos(e.target) ? e.target : null);
  function wishAlerts(wish, cards) {
    const out = [];
    for (const [id, e] of Object.entries(wish || {})) {
      const t = wishTarget(e); if (t === null) continue;
      const c = cards && cards[id]; const cm = c && pickCM(c.cm);
      if (!cm || !(cm.price <= t)) continue;
      out.push({ id, name: (c && c.name) || (e && e.name) || id, price: cm.price, target: t, saving: Math.round((t - cm.price) * 100) / 100 });
    }
    return out.sort((a, b) => b.saving / b.target - a.saving / a.target || a.price - b.price);
  }

  /* ---------- backup / trasferimento ---------- */
  function cleanEntry(e) {
    const qty = Math.floor(typeof e === 'number' ? e : (e && e.qty));
    if (!(qty >= 1)) return null;
    const r = { qty: Math.min(qty, 999) };
    if (e && typeof e === 'object') {
      if (typeof e.name === 'string') r.name = e.name.slice(0, 80);
      if (typeof e.image === 'string') r.image = e.image.slice(0, 200);
      if (typeof e.setName === 'string') r.setName = e.setName.slice(0, 80);
      if (COND_IDS.includes(e.cond)) r.cond = e.cond;
      if (e.v && typeof e.v === 'object') { const q = variantQty({ qty: r.qty, v: e.v }); if (q.reverse || q.holo) r.v = q; }
      const b = parseEUR(e.buy); if (b !== null) r.buy = b; // v24: prezzo di acquisto per copia
    }
    return r;
  }
  /* ---------- v37: vendite (pp_sales) ---------- */
  const realDay = (s) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
    const d = new Date(String(s) + 'T00:00:00.000Z');
    return !isNaN(d) && d.toISOString().slice(0, 10) === s;
  };
  function cleanSale(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
    const k = typeof x.k === 'string' ? x.k.trim() : ''; if (!k) return null;
    let id = null;
    if (x.id !== null && x.id !== undefined && x.id !== '') {
      if (typeof x.id !== 'string' || !x.id.includes('-')) return null;
      id = x.id.slice(0, 200);
    }
    const name = typeof x.name === 'string' ? x.name.slice(0, 80) : '';
    if (!id && !name) return null;
    const qty = Math.floor(Number(x.qty));
    if (!(qty >= 1) || qty > 999) return null;
    const price = parseAmount(x.price); if (price === null) return null;
    const cost = x.cost === null || x.cost === undefined ? null : parseAmount(x.cost);
    if (!realDay(x.day)) return null;
    const r = { k, id, name, qty, cost, price, day: String(x.day) };
    if (typeof x.setName === 'string') r.setName = x.setName.slice(0, 80);
    if (typeof x.image === 'string') r.image = x.image.slice(0, 200);
    const back = cleanEntry(x.back); if (back) r.back = back;
    return r;
  }
  function cleanSales(arr) {
    if (!Array.isArray(arr)) return [];
    const out = [], seen = new Set();
    for (const x of arr) { const s = cleanSale(x); if (s && !seen.has(s.k)) { seen.add(s.k); out.push(s); } }
    return out;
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
          const t = parseEUR(e.target); if (t !== null) r.target = t;
        }
        out[id] = r;
      }
    }
    return out;
  }
  function toBase64(s) { return btoa(unescape(encodeURIComponent(s))); }
  function fromBase64(s) { return decodeURIComponent(escape(atob(s))); }

  function toCode(state) {
    const c = {}; const k = {}; const v = {}; const b = {};
    for (const [id, e] of Object.entries(state.coll)) {
      c[id] = e.qty; if (e.cond && e.cond !== DEFAULT_COND) k[id] = e.cond;
      const q = variantQty(e); if (q.reverse || q.holo) v[id] = [q.reverse, q.holo];
      const bb = buyOf(e); if (bb !== null) b[id] = bb;
    }
    const o = { c, w: Object.keys(state.wish || {}) };
    const t = {}; for (const [id, e] of Object.entries(state.wish || {})) { const x = wishTarget(e); if (x !== null) t[id] = x; }
    if (Object.keys(k).length) o.k = k;
    if (Object.keys(t).length) o.t = t; // soglie avviso prezzo dei desideri
    if (Object.keys(v).length) o.v = v; // [reverse, holo]; il resto è Normale
    if (Object.keys(b).length) o.b = b; // v24: prezzo di acquisto per copia (€)
    const sales = cleanSales(state.sales); // v37: solo se non vuote, i backup vecchi restano identici
    if (sales.length) o.s = sales;
    return toBase64(JSON.stringify(o));
  }
  function parseBackup(text) {
    text = String(text || '').trim();
    let obj;
    try { obj = JSON.parse(text); }
    catch { try { obj = JSON.parse(fromBase64(text.replace(/\s+/g, ''))); } catch { throw new Error('Formato non riconosciuto'); } }
    if (!obj || typeof obj !== 'object' || !(obj.coll || obj.c)) throw new Error('Il file non contiene una collezione');
    const hist = {};
    for (const [d, v] of Object.entries(obj.hist || {})) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && pos(v)) hist[d] = v;
    const coll = cleanMap(obj.coll || obj.c, true);
    if (obj.k && typeof obj.k === 'object') for (const [id, v] of Object.entries(obj.k)) if (coll[id] && COND_IDS.includes(v)) coll[id].cond = v;
    if (obj.v && typeof obj.v === 'object' && !Array.isArray(obj.v)) for (const [id, a] of Object.entries(obj.v)) {
      if (!coll[id] || !Array.isArray(a)) continue;
      const q = variantQty({ qty: coll[id].qty, v: { reverse: a[0], holo: a[1] } }); if (q.reverse || q.holo) coll[id].v = q;
    }
    if (obj.b && typeof obj.b === 'object' && !Array.isArray(obj.b)) for (const [id, x] of Object.entries(obj.b)) { const n = parseEUR(x); if (coll[id] && n !== null) coll[id].buy = n; }
    const wish = cleanMap(obj.wish || obj.w, false);
    if (obj.t && typeof obj.t === 'object' && !Array.isArray(obj.t)) for (const [id, v] of Object.entries(obj.t)) { const x = parseEUR(v); if (wish[id] && x !== null) wish[id].target = x; }
    return { coll, wish, hist, sales: cleanSales(obj.sales || obj.s) };
  }
  function mergeImport(cur, inc, mode) {
    // v37: i backup vecchi non hanno le vendite: in replace restano quelle attuali.
    const curSales = cleanSales(cur.sales), incSales = cleanSales(inc.sales);
    if (mode === 'replace') return {
      coll: inc.coll, wish: inc.wish, hist: { ...cur.hist, ...inc.hist },
      sales: incSales.length ? incSales : curSales,
    };
    const coll = { ...cur.coll };
    for (const [id, e] of Object.entries(inc.coll)) coll[id] = coll[id] ? { ...e, ...coll[id], qty: Math.max(coll[id].qty, e.qty) } : e;
    const wish = { ...inc.wish, ...cur.wish };
    for (const [id, e] of Object.entries(inc.wish)) if (cur.wish[id] && wishTarget(cur.wish[id]) === null && wishTarget(e) !== null) wish[id] = { ...cur.wish[id], target: e.target };
    return { coll, wish, hist: { ...inc.hist, ...cur.hist }, sales: cleanSales([...curSales, ...incSales]) };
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
      // v36: la sigla vale solo se è del numero (TG12/TG30, GG…, RC5/RC32: stampata due volte). "EN 081/198" o "SVI 081/198"
      // sono lingua e set stampati accanto: prese come sigla la carta non si trovava.
      const pre = m[1] && (m[1] === m[3] || /^(TG|GG)$/.test(m[1])) ? m[1] : '';
      return { kind: 'num', prefix: pre, num, total, totalPrefix: m[3] || '' };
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

  // v14: segnaposto di caricamento (skeleton). Solo forma grigia animata, nessun dato inventato.
  // kind: 'grid' (carte), 'rows' (elenco set), 'sheet' (scheda carta). n = quanti elementi (1..48).
  function skeleton(kind, n, label) {
    const k = Math.max(1, Math.min(48, Math.floor(+n) || 1));
    const wrap = (inner) => `<div class="sk" aria-busy="true" role="status"><span class="sr">${String(label || 'Caricamento…').replace(/[&<>"']/g, '')}</span>${inner}</div>`;
    if (kind === 'rows') return wrap(Array.from({ length: k }, () => '<div class="skr"><i class="skb lg"></i><div><i class="skb"></i><i class="skb sm"></i></div></div>').join(''));
    if (kind === 'sheet') return wrap('<div class="skt"><i class="skb img"></i><div><i class="skb"></i><i class="skb sm"></i><i class="skb pr"></i><i class="skb sm"></i></div></div><i class="skb ln"></i><i class="skb ln"></i>');
    return wrap(`<div class="grid">${Array.from({ length: k }, () => '<div class="skc"><i class="skb img"></i><i class="skb"></i><i class="skb sm"></i></div>').join('')}</div>`);
  }

  // v15: avanzamento dello scanner (0..1) per fase. Solo indicativo: non misura il lavoro reale del lettore.
  const SCAN_STAGES = { prep: 0.08, load: 0.22, bottom: 0.45, top: 0.68, full: 0.85, search: 0.94, done: 1 };
  function scanProgress(stage) { return Object.prototype.hasOwnProperty.call(SCAN_STAGES, stage) ? SCAN_STAGES[stage] : 0; }
  // v15: chiusura della scheda trascinandola in giù. dy = spostamento (px), v = velocità (px/ms), h = altezza scheda.
  function sheetDrag(dy, v, h) {
    if (!(dy > 0)) return false;
    const lim = Math.min(140, Math.max(60, (+h || 0) * 0.25));
    return dy >= lim || (dy >= 40 && +v >= 0.6);
  }

  /* ---------- v20: storico prezzi per singola carta (salvato solo sul dispositivo) ---------- */
  // Formato pp_phist: { id: [[giorno, centesimi], ...] } con giorno = giorni dal 1/1/1970 (data locale).
  // Un punto al giorno per carta (l'ultimo della giornata vince), al massimo PH_MAX punti.
  const PH_MAX = 365;
  function dayNum(d) {
    const x = d instanceof Date ? d : new Date(d);
    if (isNaN(x)) return null;
    return Math.round(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5);
  }
  function dayLabel(n) {
    const d = new Date(n * 864e5);
    return `${d.getUTCDate()} ${['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }
  function pricePoints(map, id) {
    const a = map && typeof map === 'object' && Array.isArray(map[id]) ? map[id] : [];
    return a.filter((x) => Array.isArray(x) && Number.isInteger(x[0]) && Number.isInteger(x[1]) && x[1] > 0);
  }
  // Restituisce una NUOVA mappa (o la stessa se non cambia nulla).
  function pushPricePoint(map, id, price, day, max = PH_MAX) {
    const m = map && typeof map === 'object' ? map : {};
    if (!id || !pos(price) || !Number.isInteger(day)) return m;
    const cents = Math.round(price * 100);
    const pts = pricePoints(m, id);
    const last = pts[pts.length - 1];
    if (last && last[0] > day) return m; // un dato più vecchio non riscrive lo storico
    if (last && last[0] === day && last[1] === cents) return m;
    const next = last && last[0] === day ? pts.slice(0, -1) : pts.slice();
    next.push([day, cents]);
    return { ...m, [id]: next.slice(-max) };
  }
  // Riepilogo per la scheda: prezzi in €, prima/ultima data, variazione, minimo e massimo.
  function priceHistory(map, id) {
    const pts = pricePoints(map, id);
    if (!pts.length) return { n: 0, prices: [] };
    const prices = pts.map((x) => x[1] / 100);
    return {
      n: pts.length, prices, first: pts[0][0], last: pts[pts.length - 1][0],
      change: pct(prices[prices.length - 1], prices[0]), min: Math.min(...prices), max: Math.max(...prices),
    };
  }
  // Se lo spazio finisce: tiene solo le carte indicate (collezione/desideri) e accorcia lo storico.
  function prunePriceHist(map, keep, max = PH_MAX) {
    const out = {};
    for (const id of Object.keys(map || {})) {
      if (keep && !keep.has(id)) continue;
      const p = pricePoints(map, id).slice(-max);
      if (p.length) out[id] = p;
    }
    return out;
  }

  // v21 scanner: coda delle carte aggiunte in questa sessione (più foto di fila). Il registro è un elenco di id in ordine di aggiunta.
  function scanLogGroups(log) {
    const m = new Map();
    (Array.isArray(log) ? log : []).forEach((id, i) => { if (typeof id !== 'string' || !id) return; const g = m.get(id) || { id, n: 0, last: 0 }; g.n++; g.last = i; m.set(id, g); });
    return [...m.values()].sort((a, b) => b.last - a.last).map(({ id, n }) => ({ id, n }));
  }
  // Toglie l'ultima aggiunta di quella carta (o l'ultima in assoluto senza id). Restituisce { log, id } con il registro nuovo.
  function scanLogRemove(log, id) {
    const a = Array.isArray(log) ? log.slice() : [];
    const i = id === undefined ? a.length - 1 : a.lastIndexOf(id);
    if (i < 0) return { log: a, id: null };
    const [out] = a.splice(i, 1);
    return { log: a, id: out };
  }
  // Voce della collezione dopo aver annullato una copia aggiunta dallo scanner (che aggiunge sempre Normale):
  // toglie una copia Normale; se l'utente l'ha già spostata, una Reverse, poi una Holo. null = nessuna copia rimasta.
  function scanUndoEntry(e) {
    if (!e || typeof e !== 'object' || !(e.qty > 0)) return null;
    const q = variantQty(e), k = q.normal ? 'normal' : q.reverse ? 'reverse' : 'holo';
    return setVariantQty(e, k, q[k] - 1);
  }

  // v22: inquadratura dal vivo. Cornice della carta (63×88 mm) al centro del riquadro video (ew×eh, mostrato con
  // object-fit:cover) e zona corrispondente nel fotogramma della fotocamera (vw×vh). Con un margine `pad` (frazione)
  // attorno alla cornice, così una carta un po' storta resta intera. null se le misure non sono valide.
  const CARD_RATIO = 88 / 63;
  // `top`/`bottom`: spazio occupato da scritta e bottoni, la cornice sta nel mezzo senza coprirli.
  function liveFrame(vw, vh, ew, eh, pad = 0.06, top = 0, bottom = 0) {
    if (![vw, vh, ew, eh].every((x) => typeof x === 'number' && isFinite(x) && x > 0)) return null;
    const free = Math.max(eh * 0.5, eh - (top || 0) - (bottom || 0)), y0f = free < eh - (top || 0) - (bottom || 0) ? (eh - free) / 2 : (top || 0);
    let fw = ew * 0.78, fh = fw * CARD_RATIO;
    if (fh > free * 0.9) { fh = free * 0.9; fw = fh / CARD_RATIO; }
    const frame = { x: (ew - fw) / 2, y: y0f + (free - fh) / 2, w: fw, h: fh };
    const s = Math.max(ew / vw, eh / vh), ox = (ew - vw * s) / 2, oy = (eh - vh * s) / 2;
    const px = fw * pad, py = fh * pad;
    let x0 = (frame.x - px - ox) / s, y0 = (frame.y - py - oy) / s, x1 = (frame.x + fw + px - ox) / s, y1 = (frame.y + fh + py - oy) / s;
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(vw, x1); y1 = Math.min(vh, y1);
    const r = (v) => Math.round(v);
    return { frame: { x: r(frame.x), y: r(frame.y), w: r(fw), h: r(fh) }, src: { x: r(x0), y: r(y0), w: Math.max(1, r(x1 - x0)), h: Math.max(1, r(y1 - y0)) } };
  }


  /* v36: scanner continuo (la fotocamera resta aperta e legge da sola, come negli scanner di carte delle app). */
  // Chiave di una lettura: due letture uguali = stessa carta. '' se non si è letto un numero valido.
  function scanKey(info) {
    if (!info || !info.num) return '';
    const n = String(info.num).replace(/^0+(?=\d)/, '');
    return info.kind === 'promo' ? `${info.prefix}${n}` : `${info.prefix || ''}${n}/${+info.total}`;
  }
  // Lettura tollerante, solo per lo scanner (poi il totale si controlla con i set veri): il simbolo di rarità accanto al numero
  // diventa spesso uno 0 in più ("36/1460") e la barra un 7 o un 1 ("1217149"). Scarta "01/198": con un totale a 3 cifre
  // lo zero iniziale si stampa solo nei numeri a 3 cifre, quindi manca una cifra.
  function parseLoose(text) {
    const t = String(text || '');
    let r = parseCollector(t) || parseCollector(t.replace(/(\/\s*[0-9OIl|]{2,3})[0Oo](?![0-9])/g, '$1'));
    if (!r) { const m = t.match(/(?:^|[^0-9])(\d{3})[17](\d{3})0?(?![0-9])/); if (m) r = parseCollector(`${m[1]}/${m[2]}`); }
    if (r && r.kind === 'num' && !r.prefix && r.num[0] === '0' && r.num.length < r.total.length) return null;
    return r;
  }
  // Nomi da provare a partire dalla riga letta in alto: senza "Basic"/"HP", parola per parola, e con una lettera in meno ai bordi.
  function nameTries(text) {
    const w = fold(text).split(/[^a-z'-]+/).filter((x) => x.length >= 4 && !STOP.test(x) && !/^(supporter|stadium|tool)/.test(x)).sort((a, b) => b.length - a.length).slice(0, 2);
    return [...new Set([...w, ...w.filter((x) => x.length >= 6).flatMap((x) => [x.slice(0, -1), x.slice(1)])])];
  }
  // Conferma: la stessa chiave deve uscire almeno `need` volte nelle ultime 8 letture. Una carta già confermata non
  // torna finché non ne viene letta un'altra o non si azzera `last` (tocco sullo schermo = un'altra copia uguale).
  function scanVote(st, key, need = 2) {
    const k = key || '', hist = [...((st && st.hist) || []), k].slice(-8), last = (st && st.last) || '';
    const ok = !!k && k !== last && hist.filter((x) => x === k).length >= need;
    return { hist: ok ? [] : hist, last: ok ? k : last, hit: ok ? k : '' };
  }
  // La carta migliore è sicura? (serve per l'aggiunta automatica) Il nome letto deve assomigliare e staccare la seconda.
  function scanSure(cands, text) {
    if (!cands || !cands.length) return false;
    const s = cands.map((c) => nameScore(text || '', c.name)), top = s[0];
    return top >= 0.6 && s.slice(1).every((x) => x < top);
  }
  // Zone da leggere dentro la cornice (src = riquadro nel video, margine 6% compreso), a rotazione: ognuna sbaglia in modo diverso e
  // due letture uguali confermano. Posizioni, misure e modi scelti provando 44 carte vere di 22 set: numero a sinistra dalle
  // Sole e Luna in poi, a destra nelle più vecchie. w = larghezza a cui ingrandire, psm = modo di Tesseract, wl = solo numeri e maiuscole.
  const ZONES = [
    { a: 0.05, t: 0.865, b: 0.46, d: 0.945, w: 600, psm: '11' }, { a: 0.1, t: 0.878, b: 0.42, d: 0.93, w: 600, psm: '7' },
    { a: 0.6, t: 0.875, b: 0.96, d: 0.955, w: 800, psm: '11' }, { a: 0.1, t: 0.878, b: 0.42, d: 0.93, w: 600, psm: '11', wl: true },
  ];
  const NAME_ZONE = { a: 0.05, t: 0.07, b: 0.75, d: 0.135, w: 900, psm: '6' }, NAME_ZONE2 = { ...NAME_ZONE, t: 0.1, b: 0.9, d: 0.18 }; // la seconda per gli Allenatori
  // Carte giapponesi: davanti al numero ci sono la sigla del set e la lettera in un riquadro, quindi serve una zona più stretta
  // (scelta su 44 carte vere di 44 set: 26 lette contro 16); nelle più vecchie il numero è a destra.
  const JA_NUM = { a: 0.2, t: 0.875, b: 0.37, d: 0.915, w: 480, psm: '7' };
  const ZONES_JA = [JA_NUM, { ...JA_NUM, a: 0.19, t: 0.885, b: 0.36, d: 0.935 }, { a: 0.6, t: 0.87, b: 0.96, d: 0.925, w: 800, psm: '11' }, { ...JA_NUM, b: 0.36, d: 0.92, wl: true }, ZONES[0]];
  // Somiglianza fra due figure piccole (RGBA, stesse misure): 1 = uguali. Ogni colore è confrontato rispetto alla sua media, così luce e tinta contano poco.
  function artScore(a, b) {
    let sum = 0;
    for (let k = 0; k < 3; k++) {
      let ma = 0, mb = 0, n = 0; for (let i = k; i < a.length; i += 4) { ma += a[i]; mb += b[i]; n++; }
      ma /= n; mb /= n; let ab = 0, aa = 0, bb = 0;
      for (let i = k; i < a.length; i += 4) { const x = a[i] - ma, y = b[i] - mb; ab += x * y; aa += x * x; bb += y * y; }
      sum += aa && bb ? ab / Math.sqrt(aa * bb) : 0;
    }
    return sum / 3;
  }
  // Fra le candidate con lo stesso numero vince la figura nettamente più simile; -1 = non si può dire
  function artPick(scores) {
    const o = scores.map((s, i) => [s, i]).filter((x) => x[0] !== null).sort((x, y) => y[0] - x[0]);
    if (!o.length || o[0][0] < 0.6) return -1;
    const gap = o.length < 2 ? 1 : o[0][0] - o[1][0]; return gap >= 0.15 || (o[0][0] >= 0.85 && gap >= 0.07) ? o[0][1] : -1; // carte vere: la giusta 0,89-0,95, le altre fino a 0,81
  }
  function liveStrips(src, ja) {
    if (!src || !(src.w > 0) || !(src.h > 0)) return null;
    const cut = (z) => ({ x: Math.round(src.x + src.w * z.a), y: Math.round(src.y + src.h * z.t), w: Math.max(1, Math.round(src.w * (z.b - z.a))), h: Math.max(1, Math.round(src.h * (z.d - z.t))), width: z.w, psm: z.psm, wl: !!z.wl });
    return { num: (ja ? ZONES_JA : ZONES).map(cut), name: cut(NAME_ZONE), name2: cut(NAME_ZONE2) };
  }
  // Contrasto locale su scala di grigi: ogni punto rispetto alla media attorno. Il numero è spesso scritto sopra l'illustrazione.
  function localContrast(g, w, h, win = 0.35, k = 2) {
    const I = new Float64Array((w + 1) * (h + 1)), out = new Uint8ClampedArray(w * h), R = Math.max(4, Math.round(h * win));
    for (let y = 0; y < h; y++) { let r = 0; for (let x = 0; x < w; x++) { r += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + r; } }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
      const m = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      out[y * w + x] = 200 + (g[y * w + x] - m) * k;
    }
    return out;
  }
  // Su iPhone ogni browser ha il suo permesso fotocamera in Impostazioni: serve il nome giusto nelle istruzioni.
  function browserName(ua) {
    const u = String(ua || '');
    if (/OPT\/|OPiOS|OPR\/|Opera/.test(u)) return 'Opera';
    if (/EdgiOS|EdgA|Edg\//.test(u)) return 'Edge';
    if (/FxiOS|Firefox/.test(u)) return 'Firefox';
    if (/CriOS|Chrome\//.test(u)) return 'Chrome';
    if (/Version\/[\d.]+.*Safari/.test(u)) return 'Safari';
    return '';
  }
  // Perché la fotocamera non parte e cosa fare. kind = nome dell'errore del browser o 'slow' | 'black' | 'ended' | 'ocr' | 'insecure' | 'none'.
  function camHelp(kind, o) {
    const { ios, browser, standalone } = o || {}, app = standalone ? 'PokéPrice' : browser || 'il browser che stai usando';
    const allow = ios
      ? [`Apri Impostazioni dell’iPhone e cerca ${app === 'Safari' ? 'Safari → Fotocamera' : app}.`, app === 'Safari' ? 'Scegli “Chiedi” o “Consenti”.' : 'Attiva “Fotocamera”.', 'Torna qui e tocca “Riprova”. Se non cambia, ricarica la pagina.']
      : ['Tocca l’icona accanto all’indirizzo del sito e consenti la fotocamera.', 'Torna qui e tocca “Riprova”.'];
    switch (kind) {
      case 'slow': return { title: 'Aspetto il permesso per la fotocamera', steps: ['Se vedi una richiesta, tocca “Consenti”: lo scanner parte da solo.', 'Se non vedi nessuna richiesta:', ...allow] };
      case 'NotAllowedError': case 'SecurityError': return { title: 'La fotocamera è bloccata', steps: allow };
      case 'NotReadableError': case 'AbortError': case 'ended': return { title: 'La fotocamera si è fermata', steps: ['Chiudi le altre app che la stanno usando (videochiamate, Fotocamera).', 'Poi tocca “Riprova”.'] };
      case 'NotFoundError': case 'OverconstrainedError': return { title: 'Non trovo una fotocamera', steps: ['Su questo dispositivo il browser non vede nessuna fotocamera.', 'Usa una foto già fatta o la ricerca per numero.'] };
      case 'black': return { title: 'L’immagine non parte', steps: ['Tocca “Riprova” per far partire il video.', 'Se resta nero, chiudi e riapri il browser.'] };
      case 'ocr': return { title: 'Non riesco a caricare il lettore', steps: ['La prima volta serve internet per scaricarlo.', 'Controlla la connessione e tocca “Riprova”.'] };
      case 'insecure': return { title: 'Serve l’indirizzo https', steps: ['La fotocamera dal vivo funziona solo aprendo l’app dal suo indirizzo https.'] };
      default: return { title: 'Questo browser non apre la fotocamera dal vivo', steps: ['Usa “Scatta foto” qui sotto.', ...(ios && browser !== 'Safari' ? ['Oppure apri lo stesso indirizzo in Safari.'] : [])] };
    }
  }

  // v23: raddrizzamento. Stima di quanto è storta la foto (gradi, positivo = ruotata in senso orario) da un'immagine
  // in scala di grigi `g` (w×h): punti di bordo orizzontali e verticali (bordi della carta, riquadri, righe di testo)
  // proiettati per ogni angolo tra ±maxDeg; vince l'angolo che li allinea meglio. `gain` = quanto l'angolo scelto
  // allinea meglio di 0° (1 = uguale); `n` = punti di bordo usati. null se le misure non sono valide.
  function skewAngle(g, w, h, maxDeg = 10, step = 0.5) {
    if (!g || !(w >= 8) || !(h >= 8) || g.length < w * h || !(maxDeg > 0) || !(step > 0)) return null;
    const hx = [], hy = [], vx = [], vy = [], hw = [], vw = [], thr = 40;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, gx = Math.abs(g[i + 1] - g[i - 1]), gy = Math.abs(g[i + w] - g[i - w]);
      if (gy >= thr && gy > 2 * gx) { hx.push(x); hy.push(y); hw.push(gy); }
      else if (gx >= thr && gx > 2 * gy) { vx.push(x); vy.push(y); vw.push(gx); }
    }
    const n = hx.length + vx.length;
    if (n < 30) return { deg: 0, gain: 1, n };
    const off = w + h, bins = new Float64Array(2 * off + 2);
    const score = (deg) => {
      const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); let tot = 0;
      for (const [X, Y, W, hor] of [[hx, hy, hw, true], [vx, vy, vw, false]]) {
        bins.fill(0);
        for (let k = 0; k < X.length; k++) { const r = hor ? Y[k] * c - X[k] * s : X[k] * c + Y[k] * s; bins[Math.round(r) + off] += W[k]; }
        for (let k = 0; k < bins.length; k++) tot += bins[k] * bins[k];
      }
      return tot;
    };
    const s0 = score(0); let best = 0, bs = s0;
    const m = Math.round(maxDeg / step);
    for (let k = -m; k <= m; k++) { if (!k) continue; const d = k * step, sc = score(d); if (sc > bs * 1.0001) { bs = sc; best = d; } }
    return { deg: Math.round(best * 100) / 100, gain: s0 > 0 ? Math.round((bs / s0) * 1000) / 1000 : 1, n };
  }
  // Ruotare solo se la stima è chiara: almeno `min` gradi, non oltre `max`, guadagno netto e abbastanza bordi.
  const deskewDeg = (r, min = 0.75, max = 10) => (r && Math.abs(r.deg) >= min && Math.abs(r.deg) <= max && r.gain >= 1.08 && r.n >= 200 ? r.deg : 0);

  /* ---------- v24: prezzo di acquisto, guadagno/perdita ---------- */
  // `buy` = prezzo pagato per UNA copia in € (facoltativo). Guadagno = valore Cardmarket della voce − buy × copie.
  const buyOf = (e) => (e && typeof e === 'object' ? parseEUR(e.buy) : null);
  function entryGain(e, value) {
    const b = buyOf(e);
    if (b === null || typeof value !== 'number' || !isFinite(value) || !(e.qty > 0)) return null;
    const cost = Math.round(b * e.qty * 100) / 100;
    return { cost, value, gain: value - cost, pct: pct(value, cost) };
  }
  // Totale solo sulle carte che hanno sia il prezzo di acquisto sia il valore. valueOf(id) -> € o null
  function collGain(coll, valueOf) {
    let cost = 0, value = 0, n = 0, noVal = 0;
    for (const [id, e] of Object.entries(coll || {})) {
      const g = entryGain(e, buyOf(e) === null ? null : valueOf(id));
      if (g) { cost += g.cost; value += g.value; n++; } else if (buyOf(e) !== null) noVal++;
    }
    cost = Math.round(cost * 100) / 100;
    return n ? { n, noVal, cost, value, gain: value - cost, pct: pct(value, cost) } : { n: 0, noVal };
  }

  /* ---------- v37: sezione Spese (acquisti e vendite) ---------- */
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  function saleGain(s) {
    const qty = cnt(s && s.qty), price = s && parseAmount(s.price);
    const income = round2((price === null ? 0 : price) * qty);
    const each = s && s.cost !== null && s.cost !== undefined ? parseAmount(s.cost) : null;
    if (each === null) return { income, cost: null, gain: null, pct: null };
    const cost = round2(each * qty), gain = round2(income - cost);
    return { income, cost, gain, pct: cost === 0 ? null : (gain / cost) * 100 };
  }
  // Toglie n copie: prima le Normali, poi Reverse, poi Holo. Restituisce la voce rimasta (null se vuota) e le copie tolte.
  function takeCopies(e, n) {
    const qty = cnt(e && e.qty), take = Math.min(Math.floor(Number(n)) || 0, qty);
    if (!(take > 0)) return { left: e, taken: null };
    const q = variantQty(e);
    let normal = q.normal, reverse = q.reverse, holo = q.holo, rem = take;
    const dn = Math.min(normal, rem); normal -= dn; rem -= dn;
    const dr = Math.min(reverse, rem); reverse -= dr; rem -= dr;
    const dh = Math.min(holo, rem); holo -= dh; rem -= dh;
    const left = { ...(e || {}) }, leftQty = qty - take;
    left.qty = leftQty;
    if (reverse || holo) left.v = { normal, reverse, holo }; else delete left.v;
    const taken = { qty: take };
    if (e && COND_IDS.includes(e.cond)) taken.cond = e.cond;
    const b = buyOf(e); if (b !== null) taken.buy = b;
    if (dr || dh) taken.v = { normal: dn, reverse: dr, holo: dh };
    return { left: leftQty > 0 ? left : null, taken };
  }
  // Rimette le copie di una vendita annullata, sommando le varianti (max 999). Non tocca cond/buy/nome di una voce esistente.
  function giveBack(e, back, info) {
    if (!back || typeof back !== 'object') return e;
    const bqty = cnt(back.qty); if (!bqty) return e;
    const oldQty = cnt(e && e.qty), qty = Math.min(999, oldQty + bqty);
    const q = variantQty(e), b = variantQty(back);
    const merged = variantQty({ qty, v: { normal: q.normal + b.normal, reverse: q.reverse + b.reverse, holo: q.holo + b.holo } });
    const r = oldQty > 0 ? { ...e } : { qty };
    r.qty = qty;
    if (merged.reverse || merged.holo) r.v = merged; else delete r.v;
    if (!(oldQty > 0)) {
      if (COND_IDS.includes(back.cond)) r.cond = back.cond;
      const bb = parseAmount(back.buy); if (bb !== null) r.buy = bb;
      if (info && typeof info === 'object') {
        if (typeof info.name === 'string') r.name = info.name.slice(0, 80);
        if (typeof info.image === 'string') r.image = info.image.slice(0, 200);
        if (typeof info.setName === 'string') r.setName = info.setName.slice(0, 80);
      }
    }
    return r;
  }
  function spendTotals(coll, sales, valueOf) {
    const val = typeof valueOf === 'function' ? valueOf : () => null;
    let costAll = 0, buyN = 0, toFill = 0;
    for (const e of Object.values(coll || {})) {
      const b = buyOf(e);
      if (b === null) { toFill++; continue; }
      buyN++; costAll += b * cnt(e && e.qty);
    }
    costAll = round2(costAll);
    const g = collGain(coll, val);
    const owned = { n: buyN, cost: costAll, value: g.n ? g.value : null, gain: g.n ? round2(g.gain) : null, pct: g.n ? g.pct : null, toFill };
    const list = cleanSales(sales);
    let copies = 0, income = 0, costSold = 0, gainSold = 0, noCost = 0;
    for (const s of list) {
      const x = saleGain(s);
      copies += cnt(s.qty); income += x.income;
      if (x.cost === null) noCost++;
      else { costSold += x.cost; gainSold += x.gain; }
    }
    income = round2(income); costSold = round2(costSold); gainSold = round2(gainSold);
    const sold = { n: list.length, copies, income, cost: costSold, gain: gainSold,
      pct: costSold === 0 ? null : (gainSold / costSold) * 100, noCost };
    const spent = round2(owned.cost + sold.cost);
    return { owned, sold, spent, balance: round2(income - spent) };
  }
  function salesRows(sales) {
    return (Array.isArray(sales) ? sales : []).map((s, i) => ({ s, i }))
      .sort((a, b) => String((b.s && b.s.day) || '').localeCompare(String((a.s && a.s.day) || '')) || b.i - a.i)
      .map((x) => x.s);
  }
  function salesCSV(sales) {
    const cell = (v, text) => {
      let s = String(v ?? '');
      if (text && /^[=+\-@]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const num = (v) => (v === null || v === undefined ? '' : String(v).replace('.', ','));
    const rows = ['data;id;nome;set;copie;pagata_cad;venduta_cad;pagato;incassato;guadagno'];
    for (const s of salesRows(sales)) {
      const g = saleGain(s), paid = g.cost === null ? '' : g.cost, gain = g.gain === null ? '' : g.gain;
      rows.push([cell(s.day, true), cell(s.id, true), cell(s.name, true), cell(s.setName, true), cell(s.qty),
        cell(num(s.cost)), cell(num(s.price)), cell(num(paid)), cell(num(g.income)), cell(num(gain))].join(';'));
    }
    return rows.join('\n');
  }

  /* ---------- v24: ricerca, filtro per set e ordinamento in Collezione ---------- */
  const fold = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const COLL_SORTS = [
    { id: 'value', label: 'Valore ↓' }, { id: 'gain', label: 'Guadagno ↓' },
    { id: 'name', label: 'Nome A–Z' }, { id: 'set', label: 'Set' },
  ];
  // info(id) -> { name, setName, value (€|null), gain (€|null) }. Restituisce gli id da mostrare, nell'ordine.
  function collRows(ids, opt, info) {
    const words = fold(opt && opt.q).split(/\s+/).filter(Boolean), set = (opt && opt.set) || '';
    const rows = ids.map((id) => ({ id, ...info(id) })).filter((r) => {
      if (set && r.setName !== set) return false;
      const hay = fold(`${r.name} ${r.setName} ${r.id}`);
      return words.every((w) => hay.includes(w));
    });
    const byName = (a, b) => String(a.name).localeCompare(String(b.name), 'it') || a.id.localeCompare(b.id);
    const num = (k) => (a, b) => { const x = a[k], y = b[k]; const nx = typeof x !== 'number', ny = typeof y !== 'number'; if (nx || ny) return nx - ny || byName(a, b); return y - x || byName(a, b); };
    const sorts = { value: num('value'), gain: num('gain'), name: byName,
      set: (a, b) => String(a.setName).localeCompare(String(b.setName), 'it') || a.id.localeCompare(b.id, 'en', { numeric: true }) };
    return rows.sort(sorts[opt && opt.sort] || sorts.value).map((r) => r.id);
  }
  const collSets = (ids, setOf) => [...new Set(ids.map(setOf).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it'));

  /* ---------- v25: dati al sicuro (L1) e prezzi senza rete (P2) ---------- */
  const BACKUP_DAYS = 14, NUDGE_SNOOZE_DAYS = 7, NUDGE_MIN_NEVER = 3;
  // Giorni interi passati da un istante (ms); null se l'istante manca o è nel futuro.
  function daysSince(ts, now) {
    if (!(Number(ts) > 0) || !(Number(now) >= Number(ts))) return null;
    return Math.floor((now - ts) / 864e5);
  }
  const backupAgo = (d) => (d === null || d === undefined ? 'mai' : d === 0 ? 'oggi' : d === 1 ? 'ieri' : `${d} giorni fa`);
  // iPhone/iPad (anche iPad che si presenta come Mac con il touch)
  const isIOS = (ua, platform, touch) => /iPhone|iPad|iPod/.test(String(ua || '')) || (platform === 'MacIntel' && Number(touch) > 1);
  // Quale promemoria mostrare: backup (mai fatto con almeno 3 carte, o più vecchio di 14 giorni),
  // altrimenti su iPhone nel browser l'invito ad aggiungere l'app alla Home. "Più tardi" lo zittisce per 7 giorni.
  function safetyNudge(o) {
    // v30: rinvii separati. "Più tardi" sull'invito Home (snoozeInstall) non zittisce il promemoria backup.
    const { n, last, snooze, snoozeInstall, now, ios, standalone } = o || {};
    if (!(n > 0)) return null;
    const d = daysSince(last, now);
    if (d === null ? n >= NUDGE_MIN_NEVER : d >= BACKUP_DAYS) return Number(snooze) > now ? null : { kind: 'backup', days: d };
    if (ios && !standalone) return Number(snoozeInstall) > now ? null : { kind: 'install' };
    return null;
  }
  // Data dei prezzi salvati per le carte indicate: il più vecchio e il più recente (ms), null se nessuno.
  function pricesAge(ids, cards) {
    let oldest = null, newest = null;
    for (const id of ids || []) {
      const c = cards && cards[id]; if (!c || !(c.t > 0) || !c.cm) continue;
      if (oldest === null || c.t < oldest) oldest = c.t;
      if (newest === null || c.t > newest) newest = c.t;
    }
    return { oldest, newest };
  }
  const shortDay = (ts) => { const d = new Date(ts); return isNaN(d) ? '' : `${d.getDate()} ${['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'][d.getMonth()]}`; };

  /* ---------- v26: Cerca per numero/totale, filtro set e ordine (L4) ---------- */
  const NUM_RE = /(?<![A-Za-z0-9])(?:[A-Za-z]{2,3}\s?)?[0-9OIl|]{1,4}\s*\/\s*(?:[A-Za-z]{2,3}\s?)?[0-9OIl|]{1,4}/;
  const PROMO_RE = /(?<![A-Za-z])(SWSH|SVP|HGSS|MEP|SV|SM|XY|BW|DP|ME)\s?-?\s?[0-9OIl]{3,4}(?![0-9])/i;
  const cleanName = (s) => String(s).replace(/[#,;:]+/g, ' ').replace(/\s+/g, ' ').trim();
  // Come cercare un testo: 'num' (numero/totale o promo, con nome facoltativo), 'name' (nome e numero facoltativo),
  // 'hint' (solo un numero senza totale: serve il totale), null (vuoto).
  function searchPlan(q) {
    const s = String(q || '').trim(); if (!s) return null;
    let info = parseCollector(s);
    if (!info) { info = parseCollector(s.toUpperCase()); if (info && info.kind !== 'promo') info = null; }
    if (info) return { mode: 'num', info, name: cleanName(s.replace(info.kind === 'promo' ? PROMO_RE : NUM_RE, ' ')) || null };
    if (/^#?\s*\d{1,3}$/.test(s)) return { mode: 'hint', num: s.replace(/\D/g, '') };
    const { name, num } = parseQuery(s);
    return { mode: 'name', name, num };
  }
  const setIdOf = (id) => { const s = String(id || ''), k = s.lastIndexOf('-'); return k > 0 ? s.slice(0, k) : ''; };
  // v32: confronto del numero stampato, usato da Cerca e dallo scanner.
  // TG/GG: la sigla è parte del numero stampato. Le sigle promo (SWSH/SVP/...) possono avere localId solo numerico.
  function matchCardNum(c, num, prefix) {
    if (!num) return true;
    const target = numPart(num); if (!target) return false;
    const pn = String(printedNum(c) || ''), lid = String((c && c.localId) || '');
    if (prefix && !PROMO_SET[prefix]) {
      const p = String(prefix).toUpperCase();
      const ok = (v) => String(v).toUpperCase().startsWith(p) && numPart(v) === target;
      return ok(pn) || ok(lid);
    }
    return numPart(pn) === target || numPart(lid) === target;
  }
  // v33: dopo aver trovato le carte per numero, sceglie quali tenere in base al nome.
  // strictName = nome scritto dall'utente: se non corrisponde a nessuna carta, si cerca per nome (piano B).
  // Senza strictName (nome letto dall'OCR) le carte per numero restano, ordinate per somiglianza col testo letto.
  function rankCandidates(list, opt) {
    const o = opt || {}, name = String(o.name || ''), cands = (list || []).slice();
    if (!name) return cands;
    const match = (c) => fold(c.name).includes(fold(name));
    const exact = cands.filter(match);
    if (exact.length) return exact;
    if (o.strictName) return [];
    const ref = String(o.ref || name);
    return cands.sort((a, b) => nameScore(ref, b.name) - nameScore(ref, a.name));
  }
  const SEARCH_SORTS = [
    { id: 'new', label: 'Più recenti' }, { id: 'price-desc', label: 'Prezzo: dal più alto' },
    { id: 'price-asc', label: 'Prezzo: dal più basso' }, { id: 'name', label: 'Nome' },
  ];
  // Filtra per set e ordina i risultati. priceOf(id) -> prezzo o null (senza prezzo sempre in fondo). Non cambia la lista data.
  function searchRows(list, o, priceOf) {
    const opt = o || {}, set = opt.set, sort = opt.sort;
    // v35: Possedute = quantità > 0. Valori sconosciuti o has assente = Tutte.
    const own = opt.own === 'owned' || opt.own === 'missing' ? opt.own : 'all';
    const has = typeof opt.has === 'function' ? opt.has : null;
    let L = (list || []).filter((c) => (!set || setIdOf(c.id) === set)
      && (own === 'all' || !has || (own === 'owned' ? !!has(c.id) : !has(c.id))));
    if (sort === 'name') L = L.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'it'));
    else if (sort === 'price-desc' || sort === 'price-asc') {
      const k = sort === 'price-desc' ? -1 : 1, pr = (c) => { const p = priceOf ? priceOf(c.id) : null; return pos(p) ? p : null; };
      L = L.map((c, i) => ({ c, i, p: pr(c) })).sort((a, b) => (a.p === null) - (b.p === null) || (a.p !== null && k * (a.p - b.p)) || a.i - b.i).map((x) => x.c);
    }
    return L;
  }

  /* ---------- v27: statistiche della collezione (P5) ---------- */
  // Valore per set e per rarità e carte più care (prezzo per copia). valOf(id) -> valore della voce o null.
  function collStats(coll, cards, valOf, top = 5) {
    const bySet = new Map(), byRar = new Map(), cardsList = [];
    const add = (m, k, v, q) => { const x = m.get(k) || { name: k, value: 0, count: 0, priced: 0 }; x.count += q; if (v !== null) { x.value += v; x.priced++; } m.set(k, x); };
    for (const [id, e] of Object.entries(coll || {})) {
      const q = Number(e && e.qty) || 0; if (q <= 0) continue;
      const c = (cards && cards[id]) || {}, v = valOf ? valOf(id) : null, vv = pos(v) ? v : null;
      add(bySet, c.setName || e.setName || 'Set sconosciuto', vv, q);
      add(byRar, c.rarity || 'Rarità non indicata', vv, q);
      if (vv !== null) cardsList.push({ id, name: c.name || e.name || id, setName: c.setName || e.setName || '', each: Math.round((vv / q) * 100) / 100, value: vv, qty: q });
    }
    const ord = (m) => [...m.values()].map((x) => ({ ...x, value: Math.round(x.value * 100) / 100 })).sort((a, b) => b.value - a.value || b.count - a.count || a.name.localeCompare(b.name, 'it'));
    const total = cardsList.reduce((s, x) => s + x.value, 0);
    return { sets: ord(bySet), rarities: ord(byRar), top: cardsList.sort((a, b) => b.each - a.each || a.name.localeCompare(b.name, 'it')).slice(0, top), total: Math.round(total * 100) / 100 };
  }

  /* ---------- v24: immagine da condividere ---------- */
  // Accorcia un testo con "…" finché measure(testo) <= max (measure = larghezza in px, es. ctx.measureText).
  function fitText(text, max, measure) {
    let t = String(text ?? '');
    if (measure(t) <= max) return t;
    while (t.length > 1 && measure(t + '…') > max) t = t.slice(0, -1);
    return t.trimEnd() + '…';
  }

  const api = {
    BACKUP_DAYS, NUDGE_SNOOZE_DAYS, daysSince, backupAgo, isIOS, safetyNudge, pricesAge, shortDay,
    searchPlan, setIdOf, matchCardNum, rankCandidates, SEARCH_SORTS, searchRows, collStats,
    buyOf, entryGain, collGain, fold, COLL_SORTS, collRows, collSets, fitText,
    liveFrame, CARD_RATIO, skewAngle, deskewDeg, scanKey, parseLoose, nameTries, scanVote, scanSure, liveStrips, localContrast, browserName, camHelp,
    scanLogGroups, scanLogRemove, scanUndoEntry,
    PH_MAX, dayNum, dayLabel, pricePoints, pushPricePoint, priceHistory, prunePriceHist,
    parseEUR, parseAmount, wishTarget, wishAlerts,
    cleanSale, cleanSales, saleGain, takeCopies, giveBack, spendTotals, salesRows, salesCSV,
    skeleton, scanProgress, sheetDrag,
    VARIANTS, VARIANT_LABEL, variantQty, setVariantQty, variantList, variantLabel, variantText, entryValue,
    pos, pickCM, cmVariants, finishes, slimEditions, editionRows, tpLabel, pickTCP, pct, sparkPoints, totalValue, completion, setStats, ownedBySet, movers,
    fmtEUR, fmtUSD, fmtPct, parseCollector, numPart, PROMO_SET, dice, nameScore, guessName, missingText, missingCSV, parseQuery, sameNum, toCode, parseBackup, mergeImport,
    CONDITIONS, DEFAULT_COND, condOf, condLabel, COND_FACTOR, condEstimate, cardmarketUrl, imgCandidates,
    LIMITLESS, CC30, PTCG_SET, CEL25CC, EXTRA_CARDS, extraCards, extraCard, printedNum, cmpLocal, mergeSetList, mergeSetCards, withExtraCounts,
    LOGO_PTCG, LOGO_SCRYDEX, LOGO_EXTRA, logoCandidates, isPlaceholderImg, artScore, artPick, SCRYDEX_SET, scrydexSet,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PP = api;
})(typeof self !== 'undefined' ? self : this);
