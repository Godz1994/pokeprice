// Carte giapponesi: node tests/ja.test.js (nessuna rete)
const assert = require('assert'), D = require('../app/ja-data.js'), { make } = require('../app/ja.js'), J = make(D);
let n = 0; const t = (name, f) => { try { f(); n++; } catch (e) { console.error('FALLITO', name); throw e; } };
t('id', () => { assert(J.isJa('ja:SV2a-025') && !J.isJa('SV2a-025') && !J.isJa(null)); assert.strictEqual(J.raw('ja:SV2a-025'), 'SV2a-025'); assert.strictEqual(J.tag(J.tag('neo1')), 'ja:neo1'); assert.strictEqual(J.tag(null), ''); });
t('nomi latini', () => { for (const [id, ja, en] of [['X-1', 'メガゲンガーex', 'Mega Gengar ex'], ['X-1', 'ヒビキのカイロス', 'Pinsir'], ['X-1', 'アローラロコン', 'Alolan Vulpix'], ['X-1', 'ガラルダルマッカ', 'Galarian Darumaka'], ['X-1', 'メガニウム', 'Meganium'], ['X-1', 'メガヤンマ', 'Yanmega'],
  ['X-1', 'ロケット団のミュウツーex', 'Mewtwo ex'], ['X-1', 'ミュウ', 'Mew'], ['X-1', 'ピカチュウ&ゼクロムGX', 'Pikachu & Zekrom GX'], ['X-1', '基本水エネルギー', 'Basic Water Energy'], ['X-1', 'Pikachu', 'Pikachu'], ['X-1', '知らない', ''], ['X-1', '', ''], ['neo1-001', '奇妙な', 'Oddish'], ['neo4-008', '暗いforretress', 'Forretress'], ['M2a-001', 'ヒビキのカイロス', 'Ethan\'s Pinsir']]) assert.strictEqual(J.latin({ id: 'ja:' + id, name: ja }), en, id + ' ' + ja); assert.strictEqual(J.latin(null), ''); });
t('set', () => { const L = J.setList([{ id: 'SV2a', name: 'ポケモンカード151', cardCount: { total: 210, official: 165 } }, { id: 'CS1a', name: 'x' }, { id: 'neo1', name: 'y', cardCount: { total: 96, official: 96 } }, { id: 'XY2', name: 'ワイルドブレイズ', cardCount: { total: 80, official: 80 } }]);
  const g = (id) => L.find((s) => s.id === 'ja:' + id); assert.deepStrictEqual([g('SV2a').name, g('SV2a').cardCount.official, g('SV2a').cardCount.total, g('SV2a').empty, g('SV2a').releaseDate], ['Pokémon Card 151', 165, 210, false, '2023-06-16']);
  assert(!g('CS1a') && g('M7') && L.indexOf(g('neo1')) < L.indexOf(g('XY2')) && L.indexOf(g('XY2')) < L.indexOf(g('SV2a'))); assert(g('XY2').cardCount.total >= 80 && g('XY2').cardCount.official === 80 && !g('XY2').empty); assert(L.every((s) => s.releaseDate), 'tutti con la data'); assert(Array.isArray(J.setList(null))); });
t('carte di un set', () => { const r = J.setCards('ja:SV2a', { cards: [{ id: 'SV2a-010', localId: '010', name: 'キャタピー' }, { id: 'SV2a-002', localId: '002', name: 'フシギソウ' }, { id: 'SV2a-2', localId: '2', name: 'フシギソウ' }] }); assert.deepStrictEqual(r.cards.map((c) => [c.id, c.en]), [['ja:SV2a-002', 'Ivysaur'], ['ja:SV2a-010', 'Caterpie']]);
  const x = J.setCards('XY2', { cards: [] }).cards; assert(x.length >= 80 && x[0].id === 'ja:XY2-001' && x[0].en === 'Caterpie' && x[0].extra); assert.strictEqual(new Set(x.map((c) => c.id)).size, x.length); assert.deepStrictEqual(J.setCards(null).cards, []); });
t('carta aggiunta', () => { assert.strictEqual(J.extraCard('ja:XY2-1').en, 'Caterpie'); assert.strictEqual(J.extraCard('ja:NO-1'), null); assert.strictEqual(J.extraCard(null), null); });
t('immagini', () => { assert.deepStrictEqual(J.images({ id: 'ja:BW1a-005', image: null }, 'low'), ['https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpc/BW1b/BW1b_5_R_JP_SM.png', 'https://images.scrydex.com/pokemon/bw1a_ja-5/medium']); assert(/\/SV2a\/025\/high\.webp$/.test(J.images({ id: 'ja:SV2a-025', image: 'https://assets.tcgdex.net/ja/SV/SV2a/025' }, 'high')[0])); assert.deepStrictEqual(J.images(null, 'low'), []); assert.deepStrictEqual(J.images({ id: 'boh' }, 'low'), []); });
t('Bulbapedia: S6a completo e 095 Umbreon VMAX', () => {
  const r = J.setCards('ja:S6a', null), c = r.cards.find((x) => x.localId === '095');
  assert(r.cards.length >= 101, 'carte S6a: ' + r.cards.length);
  assert(c && c.en === 'Umbreon VMAX', '095: ' + JSON.stringify(c));
  const s = J.setList([]).find((x) => x.id === 'ja:S6a');
  assert.strictEqual(s.cardCount.official, 69, 'totale stampato dall’indice Bulbapedia');
});
t('Bulbapedia: DP1 ha il totale ma nessun elenco inglese', () => {
  const s = J.setList([]).find((x) => x.id === 'ja:DP1'); assert(s && s.cardCount.total > 0 && s.cardCount.official > 0, JSON.stringify(s));
  const cards = J.setCards('ja:DP1', null).cards;
  assert(!cards.some((c) => /Dialga|Dusknoir/.test(c.en)), 'nessuna carta del set inglese in DP1');
});
t('Bulbapedia: promo SV-P e M-P complete', () => {
  for (const id of ['SV-P', 'M-P']) {
    const info = D.sets[id] || {}, cards = J.setCards('ja:' + id, null).cards;
    assert(cards.length > 0, id);
    if (info.n) assert(cards.length >= info.n, id + ': ' + cards.length + ' < ' + info.n);
  }
});
t('Bulbapedia: nessun doppione (anche 1 vs 001) e ogni set ha nome e data', () => {
  for (const s of J.setList([])) {
    assert(s.name && s.releaseDate, s.id + ' senza nome/data');
    const ids = J.setCards(s.id, null).cards.map((c) => c.id);
    assert.strictEqual(new Set(ids).size, ids.length, s.id + ' doppioni');
    const nums = J.setCards(s.id, null).cards.map((c) => String(c.localId).replace(/^0+(?=\d)/, ''));
    assert.strictEqual(new Set(nums).size, nums.length, s.id + ' doppioni per numero');
  }
});
t('empty coerente con le righe extra', () => {
  for (const s of J.setList([])) {
    const id = s.id.replace(/^ja:/, '');
    if ((D.extra[id] || []).length) assert.strictEqual(s.empty, false, id);
  }
  assert.strictEqual(J.setList([]).find((x) => x.id === 'ja:DP1').empty, true);
});
t('elenco TCGdex reale: set vuoti e doppioni BP', () => {
  const crypto = require('crypto'), os = require('os'), path = require('path'), fs = require('fs');
  const f = path.join(os.tmpdir(), 'pokeprice-ja-cache', crypto.createHash('sha1').update('https://api.tcgdex.net/v2/ja/sets').digest('hex') + '.json');
  if (!fs.existsSync(f)) { console.log('SKIP: cache di /v2/ja/sets non presente'); n++; return; }
  const list = JSON.parse(fs.readFileSync(f, 'utf8')), by = new Map(list.map((s) => [s.id, s]));
  const L = J.setList(list), norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  for (const s of L) {
    const id = s.id.replace(/^ja:/, ''), cc = by.get(id) || {}, hasTcg = (cc.cardCount && cc.cardCount.total) > 0, hasExtra = (D.extra[id] || []).length > 0;
    assert.strictEqual(s.empty, !(hasTcg || hasExtra), id + ' empty=' + s.empty);
    const parts = String((D.sets[id] || {}).bp || '').split('/').map(norm);
    if (parts.length > 1 && /^BP/.test(id)) assert(!parts.every((p) => L.some((o) => o.id !== s.id && norm(o.name) === p)), id + ' doppione');
  }
  assert.strictEqual(L.find((x) => x.id === 'ja:DP1').empty, true);
});
console.log('OK', n, 'prove sulle carte giapponesi');
