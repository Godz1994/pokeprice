/* PokéPrice – carte giapponesi: funzioni pure sui dati di ja-data.js (nessuna rete, nessun DOM).
   Nell'app gli id giapponesi hanno il prefisso "ja:", perché TCGdex usa gli stessi codici per alcuni set inglesi (neo1…). */
(function (root) {
  function make(D) {
    D = D || {};
    const SP = D.species || [], DEX = D.dex || {}, SETS = D.sets || {}, HIDDEN = new Set(D.hide || []), EMPTY = new Set(D.empty || []), EXTRA = D.extra || {}, EN = D.en || {};
    const hasJa = (s) => /[\u3040-\u30ff\u4e00-\u9fff]/.test(String(s || ''));
    const isJa = (id) => String(id || '').startsWith('ja:'), raw = (id) => String(id || '').replace(/^ja:/, ''), tag = (id) => (!id ? '' : isJa(id) ? String(id) : 'ja:' + id);
    const split = (id) => { const s = raw(id), k = s.lastIndexOf('-'); return k > 0 ? [s.slice(0, k), s.slice(k + 1)] : ['', '']; };
    const bare = (n) => String(n).replace(/^0+(?=\d)/, '');
    const FORMS = [['メガ', 'Mega'], ['アローラ', 'Alolan'], ['ガラル', 'Galarian'], ['ヒスイ', 'Hisuian'], ['パルデア', 'Paldean']];
    const ENERGY = { 草: 'Grass', 炎: 'Fire', 水: 'Water', 雷: 'Lightning', 超: 'Psychic', 闘: 'Fighting', 悪: 'Darkness', 鋼: 'Metal' };

    // Nome in caratteri latini, '' se non si sa. Ordine: nome inglese noto, Pokédex (nei set vecchi TCGdex ha nomi
    // tradotti male), poi la specie col nome giapponese PIÙ LUNGO contenuto (ミュウツー non è ミュウ).
    function latin(card) {
      const s = String((card && card.name) || ''), id = raw(card && card.id), [set, num] = split(id);
      if (EN[set] && EN[set][num]) return EN[set][num];
      if (!s) return '';
      const en0 = s.match(/^基本(.)エネルギー/); if (en0 && ENERGY[en0[1]]) return `Basic ${ENERGY[en0[1]]} Energy`;
      let en = DEX[id] && SP[DEX[id] - 1] ? SP[DEX[id] - 1][0] : '', ja = '';
      if (!en && !hasJa(s)) return s;
      if (!en) for (const [e, j] of SP) if (j.length > ja.length && s.includes(j)) { ja = j; en = e; }
      if (!en) return '';
      // TAG TEAM: due o tre specie nello stesso nome (ピカチュウ&ゼクロムGX)
      if (/[&＆]/.test(s)) { const p = s.split(/[&＆]/).map((x) => latin({ name: x })); if (p.every(Boolean)) return p.join(' & '); }
      const suf = (s.match(/(VMAX|VSTAR|BREAK|EX|GX|ex|V)$/) || [''])[0], form = FORMS.find(([j]) => s.includes(j) && !ja.startsWith(j) && (!ja || s.includes(j + ja)));
      return [form ? form[1] : '', en, suf].filter(Boolean).join(' ');
    }
    // Lista dei set per l'app: dal più vecchio al più nuovo, senza i doppioni e i set cinesi di TCGdex, con quelli che TCGdex non ha
    function setList(list) {
      const all = new Map((Array.isArray(list) ? list : []).filter((s) => s && s.id && !HIDDEN.has(s.id)).map((s) => [s.id, s]));
      for (const id of Object.keys(SETS)) if (!all.has(id) && !HIDDEN.has(id)) all.set(id, null);
      for (const id of Object.keys(EXTRA)) if (!all.has(id)) all.set(id, null);
      return [...all].map(([id, s]) => {
        const info = SETS[id] || {}, n = info.n || 0, cc = (s && s.cardCount) || {}, nameJa = (s && s.name) || '';
        const hasTcg = (cc.total || 0) > 0, hasExtra = (EXTRA[id] || []).length > 0;
        return { id: tag(id), name: info.en || nameJa || id, nameJa, releaseDate: info.date || '', cardCount: { total: Math.max(cc.total || 0, n), official: cc.official || info.off || n }, empty: !hasTcg && !hasExtra };
      }).sort((a, b) => (a.releaseDate || '9999').localeCompare(b.releaseDate || '9999') || a.id.localeCompare(b.id));
    }
    const card = (id, localId, name, image, en) => { const c = { id: tag(id), localId: String(localId), name: name || '' }; return { ...c, en: en || latin(c), image: image || null }; };
    function setCards(idSet, set) {
      const id = raw(idSet), info = SETS[id] || {}, out = [], seen = new Set();
      const add = (c) => { const k = bare(c.localId); if (!seen.has(k)) { seen.add(k); out.push(c); } };
      for (const c of (set && Array.isArray(set.cards) ? set.cards : [])) if (c && c.localId) add(card(c.id || `${id}-${c.localId}`, c.localId, c.name, c.image));
      for (const [num, ja, en] of EXTRA[id] || []) add({ ...card(`${id}-${num}`, num, ja, null, en), extra: true });
      out.sort((a, b) => a.localId.localeCompare(b.localId, 'en', { numeric: true }));
      return { id: tag(id), name: info.en || (set && set.name) || id, nameJa: (set && set.name) || '', cards: out };
    }
    function extraCard(id) {
      const [set, num] = split(id), r = (EXTRA[set] || []).find((x) => bare(x[0]) === bare(num));
      return r ? { ...card(`${set}-${r[0]}`, r[0], r[1], null, r[2]), extra: true } : null;
    }
    // Indirizzi da provare in ordine: TCGdex, Limitless, Scrydex
    function images(c, q) {
      const [set, num] = split(c && c.id), hi = q === 'high', out = []; if (!set) return out;
      const lim = (SETS[set] || {}).lim, n = encodeURIComponent(bare(num));
      if (c.image) out.push(`${c.image}/${hi ? 'high' : 'low'}.webp`);
      if (lim) out.push(`https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpc/${lim}/${lim}_${n}_R_JP_${hi ? 'LG' : 'SM'}.png`);
      out.push(`https://images.scrydex.com/pokemon/${encodeURIComponent(set.toLowerCase())}_ja-${n}/${hi ? 'large' : 'medium'}`);
      return out;
    }
    return { isJa, raw, tag, latin, setList, setCards, extraCard, images };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { make };
  else root.PPJA = { make };
})(typeof self !== 'undefined' ? self : this);
