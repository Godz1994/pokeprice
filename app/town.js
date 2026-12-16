/* PokéPrice – la Home: un'isola a cubetti in assonometria disegnata su <canvas> (nessuna immagine esterna).
   Ogni sezione è un oggetto gigante da collezionista: lente (Cerca), bustine (Set), album (Collezione), moneta (Spese), mirino (Scanner).
   v40: luce e cielo morbidi, foschia, stagioni vere (a dicembre neve e laghetto ghiacciato), oggetti che si toccano per la loro forma
   (PPTown.objAt) e si illuminano (PPTown.mask), e un livello leggero di movimento (PPTown.anim) che si spegne con "riduci movimento".
   Posizioni in (u, v): u = destra/sinistra sullo schermo, v = lontano/vicino. PPTown.fit dà le misure, draw disegna, at dà il punto del cartello. */
(function (root) {
  const N = 176, H = 118, G = 30; // lato della griglia, altezza massima, quota del prato più basso
  const V = new Uint8Array(N * N * H), OBJ = new Uint8Array(N * N * H), ix = (x, y, z) => (x * N + y) * H + z; // OBJ: a quale sezione appartiene il cubetto (0 = paesaggio)
  const NAMES = ['search', 'sets', 'coll', 'spese', 'scan']; let cur = 0;
  const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < N && y < N && z < H;
  const get = (x, y, z) => (inside(x, y, z) ? V[ix(x, y, z)] : 0);
  const rnd = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
  // Colori: l'indice sta nella griglia. '*' = luce accesa (di notte non si scurisce), '+' = in evidenza (si scurisce poco)
  const PAL = [''], IDX = {};
  const ci = (c) => { if (!c) return 0; if (!(c in IDX)) { IDX[c] = PAL.length; PAL.push(c); } return IDX[c]; };
  const set = (x, y, z, c) => { if (inside(x, y, z)) { const i = ix(x, y, z); V[i] = ci(c); OBJ[i] = c ? cur : 0; } };
  const box = (x, y, z, w, d, h, c) => { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let k = 0; k < h; k++) { const q = typeof c === 'function' ? c(i, j, k) : c; if (q !== undefined) set(x + i, y + j, z + k, q); } };
  const C = { grass: ['#7fce5b', '#74c451', '#8ad765'], path: ['#f1dfb2', '#e7d19c', '#f6e8c4'], water: ['#45b0ee', '#5cc0f5', '#a5e4ff'], soil: ['#b57a48', '#a66d3e'], rock: ['#95858a', '#83747b', '#a3949a'],
    cream: '#fff4dc', grey: '#ccd4df', grey2: '#b4bfce', dark: '#37405e', red: '+#ef4a45', red2: '+#c93a38', red3: '+#a82e30', blue: '#3f82e6', blue2: '#2f66c4', white: '#ffffff', ice: '#eef3fa', glass: '*#9be0ff', lamp: '*#ffdc68', ice: ['#d6eef9', '#c6e5f5', '#e8f6fc'],
    gold: '+#ffcb30', gold2: '+#e9a91a', gold3: '+#ffe27a', trunk: '#8f5f39', trunk2: '#7b502f', teal: '#31bfab', teal2: '#229c8d', yel: '+#ffdb35', yel2: '+#f2c21b', brown: '#9c5d2d', black: '#2a2533', cheek: '+#f2574a',
    pur: '#8560c6', pur2: '#6d4bab', eye: '*#ff6a6a', page: '+#f4f6fb', page2: '+#dfe5f0', ink: '+#8d97ad', beam: '*#6ff3ff', beam2: '*#ffffff', sea: '#4aa8e8', sea2: '#2f86c9' };
  const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
  // Stagioni dal mese vero: prato, chiome, pini, fiori. In inverno la neve sui tetti e sui prati si aggiunge nel disegno.
  const SEASONS = {
    spring: { grass: ['#84d35d', '#78c852', '#91db6a'], leaf: ['#5cbf4f', '#6bcb5b', '#4fae45'], pink: ['#ffa9cb', '#ffbfd8', '#f692bb'], pine: ['#2f9a5e', '#2b8e57', '#38a768'], flowers: 1 },
    summer: { grass: ['#72c44f', '#67ba46', '#7fcd5a'], leaf: ['#47a845', '#55b64f', '#3d9a3d'], pink: ['#ff97bf', '#ffacca', '#f283b0'], pine: ['#2a8f56', '#278450', '#33995f'], flowers: 0.7 },
    autumn: { grass: ['#a7bf5c', '#b3b656', '#98b351'], leaf: ['#ec8a3a', '#f4a944', '#d8642f'], pink: ['#d9532f', '#e8703a', '#c4432b'], pine: ['#2f855a', '#2a7a52', '#368f61'], flowers: 0.25 },
    winter: { grass: ['#93b487', '#89ab7e', '#9dbd92'], leaf: ['#4f8a5f', '#5a9768', '#467e55'], pink: ['#e6edf6', '#d5e0ee', '#f4f7fb'], pine: ['#2a7651', '#266c4a', '#2f805a'], flowers: 0 },
  };
  const seasonAt = (mo) => (mo === 11 || mo <= 1 ? 'winter' : mo <= 4 ? 'spring' : mo <= 7 ? 'summer' : 'autumn');

  /* Le due disposizioni: 'tall' per il telefono (si sale verso il fondo), 'wide' per schermi larghi */
  const LAY = {
    tall: { v0: 12, v1: 300, R: 64, top: 50, under: 26, steps: [[74, 36], [122, 25], [168, 14], [214, 6]],
      at: { search: [-20, 54], sets: [27, 101], coll: [-27, 146], spese: [31, 190], scan: [-12, 249] },
      paths: [[[14, 296], [14, 226], [16, 214], [6, 206], [-2, 186], [-6, 166], [4, 148], [8, 128], [-2, 112], [-10, 96], [-16, 78]], [[14, 222], [28, 218]], [[-4, 180], [-27, 174]], [[6, 130], [22, 126]]],
      river: [[[20, 40], [10, 78], [-14, 92], [-40, 98], [-76, 106]]], pond: [[44, 246, 15]],
      pines: [[-50, 44], [-44, 34], [12, 26], [28, 44], [38, 54], [48, 66], [-4, 22], [55, 130], [-56, 118], [-58, 186], [56, 222], [-57, 78]], trees: [[-56, 208, 1], [33, 286, 0], [52, 272, 1], [-50, 262, 0], [57, 160, 0], [-58, 152, 1], [40, 72, 1]],
      lamps: [[22, 244], [6, 166], [-2, 130], [22, 280]], blob: [42, 240], ghost: [46, 150] },
    wide: { v0: 14, v1: 214, R: 124, top: 50, under: 24, steps: [[84, 24], [130, 11]],
      at: { search: [-78, 66], sets: [4, 62], coll: [-38, 128], spese: [80, 88], scan: [40, 160] },
      paths: [[[-4, 212], [0, 166], [2, 150], [0, 120], [4, 96], [4, 88]], [[2, 146], [-34, 160]], [[2, 108], [-40, 96], [-72, 92]], [[2, 112], [50, 112], [76, 116]]],
      river: [[[-40, 34], [-38, 70], [-46, 84], [-80, 116], [-130, 130]]], pond: [[-84, 164, 15], [88, 138, 11]],
      pines: [[-104, 70], [-96, 48], [-52, 36], [40, 34], [52, 40], [-22, 30], [108, 104], [112, 88], [-108, 102], [34, 78], [-70, 122], [104, 146]], trees: [[58, 58, 1], [-62, 186, 0], [-20, 196, 1], [88, 170, 0], [70, 190, 1], [-110, 132, 1], [26, 40, 0]],
      lamps: [[10, 190], [10, 140], [-50, 106], [58, 120]], blob: [-84, 160], ghost: [46, 92] },
  };
  { const W = LAY.wide, d = 56, up = (p) => { p[1] += d; }; W.v0 += d; W.v1 += d; W.steps.forEach((s) => { s[0] += d; }); Object.values(W.at).forEach(up); W.paths.forEach((l) => l.forEach(up)); W.river.forEach((l) => l.forEach(up)); [W.pond, W.pines, W.trees, W.lamps].forEach((l) => l.forEach(up)); up(W.blob); up(W.ghost); } // dentro la griglia anche ai lati
  const XY = (u, v) => [Math.round((v + u) / 2), Math.round((v - u) / 2)];
  const HT = new Int16Array(N * N), KIND = new Uint8Array(N * N); // quota del terreno; 1 prato, 2 sentiero, 3 acqua
  const ground = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? HT[x * N + y] : 0);
  const distSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot((p[0] - a[0] - t * dx), (p[1] - a[1] - t * dy) * 0.75); };
  const distLine = (p, L) => { let m = 1e9; for (let i = 1; i < L.length; i++) m = Math.min(m, distSeg(p, L[i - 1], L[i])); return m; };
  const terrace = (L, u, v) => { const t = v + Math.sin(u * 0.11) * 3.5 + Math.sin(u * 0.037 + 2) * 4; for (const [lim, h] of L.steps) if (t < lim) return G + h; return G; };
  const PAD = { search: 17, sets: 21, coll: 18, spese: 17, scan: 19 };

  let built = '', BEAM = null; const TOPZ = new Int16Array(N * N);
  function build(name, night, season) {
    const key = name + night + season; if (built === key) return; built = key; V.fill(0); OBJ.fill(0); HT.fill(0); KIND.fill(0); cur = 0;
    const L = LAY[name], base = {}, SE = SEASONS[season] || SEASONS.summer, winter = season === 'winter';
    for (const k in L.at) base[k] = terrace(L, L.at[k][0], L.at[k][1]);
    // terreno
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
      const u = x - y, v = x + y, mid = (L.v0 + L.v1) / 2, half = (L.v1 - L.v0) / 2, f = Math.abs(v - mid) / half;
      const R = L.R * Math.pow(Math.max(0, 1 - Math.pow(f, name === 'tall' ? 5 : 3.2)), 0.5) + Math.sin(v * 0.13) * 1.5 + Math.sin(v * 0.041 + 1) * 2.5, e = Math.min(R - Math.abs(u), half * (1 - f));
      if (!(e > 0)) continue;
      let h = terrace(L, u, v), kind = 1;
      for (const k in L.at) { const [px, py] = XY(...L.at[k]); if (Math.max(Math.abs(x - px), Math.abs(y - py)) < PAD[k]) h = base[k]; }
      const dp = Math.min(...L.paths.map((p) => distLine([u, v], p)));
      const dr = Math.min(...L.river.map((p) => distLine([u, v], p))), pond = L.pond.some(([a, b, r]) => Math.hypot(u - a, (v - b) * 0.62) < r - rnd(x >> 1, y >> 1, 4) * 1.5);
      if (dp < 3.6) { kind = 2; let s = 0; for (let t = -7; t <= 7; t++) s += terrace(L, u, v + t); h = Math.round(s / 15); } // sul sentiero i dislivelli diventano gradini
      if ((dr < 3.4 || pond) && kind !== 2) { kind = winter && pond && dr >= 3.4 ? 4 : 3; h -= 1; } // 4 = laghetto ghiacciato
      HT[x * N + y] = h; KIND[x * N + y] = kind;
      const deep = Math.min(L.under, 3 + e * 1.05 + rnd(x >> 2, y >> 2) * 5), lo = Math.max(1, Math.round(G - deep));
      for (let z = lo; z < h; z++) {
        const r = rnd(x >> 1, y >> 1, z >> 1), top = z === h - 1;
        V[ix(x, y, z)] = ci(kind === 4 ? (top ? pick(C.ice, rnd(x >> 1, y >> 1, 5)) : pick(C.rock, r)) : kind === 3 ? (z < G - 6 && dr >= 3.4 ? pick(C.rock, r) : pick(C.water, top ? rnd(x >> 1, y, 5) * 0.9 : rnd(x - y, z >> 2, 6)))
          : kind === 2 ? (z >= h - 9 ? pick(C.path, rnd(x >> 1, y >> 1, 5)) : pick(C.rock, r)) : z >= h - 2 - Math.round(rnd(x >> 1, y >> 1, 9)) ? pick(SE.grass, rnd(x >> 1, y >> 1, 2)) : z >= h - 5 ? pick(C.soil, r) : pick(C.rock, r));
      }
    }
    // ponticelli: dove il sentiero attraversa l'acqua
    for (let x = 1; x < N - 1; x++) for (let y = 1; y < N - 1; y++) { if (KIND[x * N + y] !== 2) continue; const dr = Math.min(...L.river.map((p) => distLine([x - y, x + y], p))); if (dr < 5) { const z = HT[x * N + y]; set(x, y, z - 1, (x + y) % 3 ? C.brown : C.trunk); } }
    const O = (k, w, d) => { const [px, py] = XY(...L.at[k]); return [px - (w >> 1), py - (d >> 1), base[k]]; };
    const sprite = (rows, map, f) => rows.forEach((r, k) => [...r].forEach((c, i) => c !== '.' && f(i, rows.length - 1 - k, map[c])));

    // COLLEZIONE: un album gigante aperto, 9 tasche per pagina
    cur = 3;
    { const w = 23, [x, y, z] = O('coll', w, w);
      box(x - 1, y - 1, z, w + 3, w + 3, 1, C.grey); box(x + 3, y + 3, z, w - 2, w - 2, 1, (i, j) => ((i >> 2) + (j >> 2)) % 2 ? C.path[0] : C.path[2]);
      const ph = 28; box(x, y, z + 1, w, 2, ph, C.red); box(x, y, z + 1, 2, w, ph, C.red); box(x, y, z + ph, w, 2, 1, C.red2); box(x, y, z + ph, 2, w, 1, C.red2); // copertina
      box(x + 2, y + 2, z + 2, w - 3, 1, ph - 3, C.page); box(x + 2, y + 2, z + 2, 1, w - 3, ph - 3, C.page);
      const ART = [['+#ff8a4c', '+#ffd9a8'], ['+#57b8ff', '+#cfeaff'], ['+#ffd23f', '+#fff2b8'], ['+#7ed36b', '+#d8f5cc'], ['+#b184f0', '+#e6d8ff'], ['+#ff7fae', '+#ffd6e5'], ['+#4c5f99', '+#aebdea'], ['+#e65348', '+#ffc4bd'], ['+#3dc7b4', '+#c5f3ec']];
      for (let p = 0; p < 2; p++) for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) {
        const a = ART[(p * 4 + r * 3 + q * 2 + p) % 9], s = 4 + q * 6, t = z + 3 + (2 - r) * 8, holo = (p * 9 + r * 3 + q) % 4 === 0, miss = p === 1 && r === 2 && q > 0; // due tasche vuote: c'è ancora da completare
        for (let i = 0; i < 5; i++) for (let k = 0; k < 7; k++) { const rim = i === 0 || i === 4 || k === 0 || k === 6, art = k >= 3 && k <= 5;
          const c = miss ? (rim ? C.page2 : C.page) : rim ? (holo ? C.gold : C.yel) : art ? (i === 2 && k === 4 ? C.white : k === 3 ? a[1] : a[0]) : k === 2 ? C.white : i === 3 ? C.white : C.ink;
          if (p === 0) set(x + s + i, y + 2, t + k, c); else set(x + 2, y + s + (4 - i), t + k, c); } }
      for (const k of [4, 13, 22]) { box(x + 2, y + 2, z + 1 + k, 3, 3, 1, C.grey2); set(x + 2, y + 2, z + 1 + k, C.red2); } // anelli
      box(x + 15, y + 15, z + 1, 5, 7, 1, C.yel); box(x + 16, y + 16, z + 2, 3, 5, 1, '+#57b8ff'); box(x + 8, y + 18, z + 1, 5, 7, 2, C.blue); box(x + 9, y + 19, z + 3, 3, 5, 1, C.gold); }

    // SET: tre bustine giganti su un podio
    cur = 2;
    { const w = 41, d = 12, [x, y, z] = O('sets', w, d);
      box(x - 2, y - 2, z, w + 4, d + 4, 1, C.grey); box(x - 1, y - 1, z + 1, w + 2, d + 2, 2, C.ice);
      const FLAME = ['...a...', '..aa...', '..aab..', '.aabba.', '.abbba.', '.abcba.', '..bcb..'], DROP = ['...a...', '...a...', '..aab..', '.aaabb.', '.acabb.', '.acabb.', '..abb..'], BOLT = ['...aa..', '..aa...', '.aaaa..', '...aa..', '..aa...', '..a....', '.a.....'];
      [[0, 4, 24, '+#ff7a3d', '+#d94a2b', FLAME, { a: C.gold, b: '+#ff5b34', c: C.white }], [14, 2, 30, '+#3f8cf0', '+#2a62c9', DROP, { a: '+#8fe0ff', b: '+#d4f5ff', c: C.white }], [28, 4, 24, '+#8a58d6', '+#6a3db4', BOLT, { a: C.gold, b: C.gold, c: C.gold }]].forEach(([dx, dy, h, c1, c2, art, map]) => {
        const X = x + dx, Y = y + dy, Z = z + 3;
        box(X, Y, Z, 13, 5, h, (i, j, k) => { const crimp = k < 2 || k >= h - 3; if (crimp) return j > 0 && j < 4 ? (i % 2 ? C.grey : C.white) : undefined; return (i === 0 || i === 12) && (j === 0 || j === 4) ? undefined : k > h * 0.62 ? c1 : (i + k) % 9 === 0 ? c1 : c2; });
        box(X + 2, Y + 4, Z + h - 8, 9, 1, 3, (i, j, k) => (k === 1 && i > 0 && i < 8 ? C.gold : C.white));
        sprite(art, map, (i, k, c) => set(X + 3 + i, Y + 4, Z + h - 17 + k, c)); box(X + 3, Y + 4, Z + 3, 7, 1, 2, C.white);
        if (h > 24) box(X + 4, Y + 4, Z + 7, 5, 1, 3, (i, j, k) => ((i + k) % 2 ? C.gold : '+#8fe0ff')); }); }

    // SPESE: il mercato con la moneta da un euro e le pile di monete
    cur = 4;
    { const w = 24, d = 17, [x, y, z] = O('spese', w, d);
      box(x - 1, y - 1, z, w + 2, d + 2, 1, C.grey); box(x, y, z + 1, w, d, 11, C.cream); box(x, y, z + 1, w, d, 2, C.grey2);
      box(x - 1, y - 1, z + 12, w + 2, d + 2, 1, C.blue2); box(x, y, z + 13, w, d, 2, C.blue); box(x + 2, y + 2, z + 15, w - 4, d - 4, 1, C.blue2);
      box(x + 10, y + d - 1, z + 1, 5, 1, 7, C.dark); box(x + 11, y + d - 1, z + 1, 3, 1, 6, C.glass);
      for (const a of [2, 17]) { box(x + a, y + d - 1, z + 3, 6, 1, 5, C.glass); box(x + a - 1, y + d, z + 2, 8, 2, 1, C.trunk); for (let i = 0; i < 6; i++) if (i % 2 === 0) set(x + a + i, y + d, z + 3, [C.red, C.gold, C.teal][i / 2]); }
      for (const b of [3, 10]) box(x + w - 1, y + b, z + 3, 1, 4, 5, C.glass);
      for (let s = 0; s < 3; s++) { box(x, y + d + s, z + 10 - s, w, 1, 1, (i) => ((i >> 1) % 2 ? C.blue : C.white)); box(x + w + s, y, z + 10 - s, 1, d, 1, (i, j) => ((j >> 1) % 2 ? C.blue : C.white)); } // tenda a righe
      const r = 9.4, cx = x + 12, cz = z + 25; for (let i = -10; i <= 10; i++) for (let k = -10; k <= 10; k++) { const q = Math.hypot(i, k); if (q < r) for (let j = 0; j < 3; j++) set(cx + i, y + 7 + j, cz + k, q > 7.6 ? C.gold2 : C.gold); }
      sprite(['...eeee.', '..ee..ee', '.ee.....', 'eeeeee..', '.ee.....', 'eeeeee..', '.ee.....', '..ee..ee', '...eeee.'], { e: '+#8a5a10' }, (i, k, c) => set(cx - 4 + i, y + 9, cz - 4 + k, c)); box(cx - 1, y + 7, z + 15, 3, 3, 2, C.gold2);
      [[w + 5, 4, 6], [w + 6, 11, 10], [w + 1, d + 5, 4]].forEach(([a, b, h]) => { for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.hypot(i, j) < 3.2) for (let k = 0; k < h; k++) set(x + a + i, y + b + j, z + k, k % 2 ? C.gold2 : C.gold); }); }

    // CERCA: l'osservatorio con la lente gigante
    cur = 1;
    { const [px, py] = XY(...L.at.search), z = base.search;
      for (let i = -13; i <= 13; i++) for (let j = -13; j <= 13; j++) { const q = Math.hypot(i, j);
        if (q < 13.2) set(px + i, py + j, z, C.grey);
        if (q < 11.4) { box(px + i, py + j, z + 1, 1, 1, 9, C.ice); set(px + i, py + j, z + 1, C.grey2); set(px + i, py + j, z + 9, C.teal2); }
        for (let k = 0; k < 9; k++) if (Math.hypot(i, j, k * 1.25) < 11.2) set(px + i, py + j, z + 10 + k, k % 4 === 3 ? C.teal2 : C.teal); }
      box(px - 2, py + 10, z + 1, 5, 2, 6, C.dark); box(px - 1, py + 11, z + 1, 3, 1, 5, C.glass); for (const a of [-7, 5]) box(px + a, py + 8, z + 4, 3, 3, 3, C.glass); box(px + 10, py - 2, z + 4, 2, 4, 3, C.glass); box(px + 8, py + 5, z + 4, 3, 2, 3, C.glass);
      const lz = z + 34, R = 11; // lente: anello dorato, vetro e manico che poggia sulla cupola
      for (let i = -12; i <= 12; i++) for (let k = -12; k <= 12; k++) { const q = Math.hypot(i, k); if (q < R + 0.3) for (let j = 0; j < 3; j++) { const ring = q > R - 2.6; if (ring) set(px - 2 + i, py + j, lz + k, q > R - 1 ? C.gold2 : C.gold); else if (j === 1) set(px - 2 + i, py + j, lz + k, (i + k > -9 && i + k < -5) || i + k === -3 ? C.white : '+#a9e6ff'); } }
      for (let t = 0; t < 11; t++) box(px + 5 + t, py, lz - 9 - t, 3, 3, 3, t < 2 ? C.gold2 : t > 8 ? C.red3 : C.red); }

    // SCANNER: la creatura nell'erba alta, dentro il mirino dello scanner (la linea che scorre la disegna anim)
    { const [px, py] = XY(...L.at.scan), z = base.scan; cur = 0;
      for (let i = -19; i <= 19; i++) for (let j = -19; j <= 19; j++) { const q = Math.hypot(i, j) + rnd(i, j, 8) * 3; if (q > 19 || KIND[(px + i) * N + py + j] !== 1) continue; const n = 1 + Math.floor(rnd(px + i, py + j, 3) * (q > 15 ? 3 : 6)); box(px + i, py + j, z, 1, 1, n, (a, b, k) => (k >= n - 1 ? '#63c76a' : k > 1 ? '#49ae58' : '#378f49')); }
      const x = px - 7, y = py - 8; box(x - 4, y - 2, z, 22, 18, 9, 0); cur = 5;
      [[2, 0, 4], [4, 4, 7], [7, 8, 11], [5, 12, 12]].forEach(([w, k], i) => box(x + 13 + i, y - 1, z + 4 + k, w > 4 ? 5 : 3, 2, 5, i ? C.yel2 : C.brown)); // coda a saetta
      const rbox = (a, b, c, w, d, h, col) => box(a, b, c, w, d, h, (i, j, k) => { const n = (i === 0 || i === w - 1) + (j === 0 || j === d - 1) + (k === 0 || k === h - 1); return n >= 2 ? undefined : col(i, j, k); });
      rbox(x, y, z, 14, 10, 13, (i, j, k) => (j < 2 && (k === 6 || k === 9) ? C.brown : C.yel)); box(x + 1, y + 8, z, 4, 4, 2, C.yel2); box(x + 9, y + 8, z, 4, 4, 2, C.yel2); box(x - 1, y + 5, z + 5, 2, 4, 3, C.yel2); box(x + 13, y + 5, z + 5, 2, 4, 3, C.yel2);
      const hx = x - 2, hy = y - 1, hz = z + 12; rbox(hx, hy, hz, 18, 13, 14, () => C.yel);
      for (const s of [0, 1]) for (let k = 0; k < 12; k++) { const o = k >> 2, a = s ? hx + 13 + o : hx + 2 - o; box(a, hy + 4, hz + 13 + k, k > 9 ? 2 : 3, 3, 1, k > 7 ? C.black : C.yel); } // orecchie
      const f = hy + 12; for (const a of [3, 12]) { box(hx + a, f, hz + 6, 3, 1, 4, C.black); box(hx + a + (a < 8 ? 1 : 0), f, hz + 8, 2, 1, 2, C.white); set(hx + a + 1, f, hz + 6, C.dark); }
      box(hx + 8, f, hz + 6, 2, 1, 1, C.black); box(hx + 6, f, hz + 3, 6, 1, 2, (i, j, k) => (k === 1 ? (i === 0 || i === 5 || i === 2 || i === 3 ? C.black : undefined) : i > 0 && i < 5 ? C.cheek : undefined)); box(hx + 1, f, hz + 2, 3, 1, 3, C.cheek); box(hx + 14, f, hz + 2, 3, 1, 3, C.cheek); box(hx + 17, hy + 7, hz + 2, 1, 4, 3, C.cheek);
      const a = hx, b = f + 5, c = z + 5, W = 28, Q = 37; // mirino: quattro angoli luminosi davanti
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, k]) => { box(a + (i ? W - 8 : 0), b, c + (k ? Q - 2 : 0), 8, 1, 2, C.beam); box(a + (i ? W - 2 : 0), b, c + (k ? Q - 8 : 0), 2, 1, 8, C.beam); });
      BEAM = { a, b, c, W, Q }; }
    cur = 0;

    // alberi, cespugli, fiori, lampioni, sassi
    const ball = (x, y, z, r, c) => { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) if (Math.hypot(i, j, k * 1.1) < r + 0.25 - rnd(x + i * 3 + k, y + j * 5, 7) * 0.7) set(x + i, y + j, z + k, pick(c, rnd(x + i, y + j, k))); };
    L.pines.forEach(([u, v], n) => { const [x, y] = XY(u, v), z = ground(x, y); if (!z) return; const h = 4 + (n % 3); box(x - 1, y - 1, z, 2, 2, 4, C.trunk); for (let t = 0; t < h; t++) for (let k = 0; k < 4; k++) { const r = Math.max(0.6, (h - t) * 1.05 + 1.6 - k * 0.95); for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) if (Math.hypot(i + 0.5, j + 0.5) < r) set(x + i, y + j, z + 3 + t * 3 + k, k === 0 ? '#246f48' : pick(SE.pine, rnd(x + i, y + j, t))); } });
    L.trees.forEach(([u, v, pink]) => { const [x, y] = XY(u, v), z = ground(x, y); if (!z) return; const c = pink ? SE.pink : SE.leaf; box(x - 1, y - 1, z, 3, 3, 8, C.trunk); box(x + 1, y + 1, z, 1, 1, 8, C.trunk2); ball(x, y, z + 12, 6, c); ball(x + 4, y - 2, z + 10, 4, c); ball(x - 3, y + 4, z + 10, 4, c); });
    const near = (x, y, r) => Object.keys(L.at).some((k) => { const [a, b] = XY(...L.at[k]); return Math.max(Math.abs(a - x), Math.abs(b - y)) < PAD[k] + r; });
    for (let x = 2; x < N - 2; x += 3) for (let y = 2; y < N - 2; y += 3) { const r = rnd(x, y, 12), z = ground(x, y); if (KIND[x * N + y] !== 1 || near(x, y, 1) || get(x, y, z)) continue;
      if (r > 1 - 0.07 * SE.flowers) { set(x, y, z, '#4aa844'); set(x, y, z + 1, [C.red, C.gold, C.white, '#ff9fc4'][Math.floor(rnd(x, y, 13) * 4)]); } else if (r > 0.78) { const g = winter ? '#7f9f75' : '#5fb84a'; set(x, y, z, g); if (r > 0.86) set(x, y, z + 1, winter ? '#8aa980' : '#6cc455'); } else if (r < 0.025) { ball(x, y, z, 2, C.rock); } }
    L.lamps.forEach(([u, v]) => { const [x, y] = XY(u, v), z = ground(x, y); box(x, y, z, 1, 1, 9, C.dark); box(x - 1, y - 1, z + 9, 3, 3, 3, C.lamp); box(x - 1, y - 1, z + 12, 3, 3, 1, C.dark); });
    { const [x, y] = XY(...L.blob), z = ground(x, y); ball(x, y, z + 3, 5, [C.sea, '#5bb5f0']); box(x - 2, y + 4, z + 4, 1, 2, 2, C.black); box(x + 2, y + 4, z + 4, 1, 2, 2, C.black); box(x - 1, y + 5, z + 2, 3, 1, 1, C.sea2); box(x, y - 1, z + 8, 1, 1, 3, C.sea2); ball(x, y - 1, z + 12, 1, [C.gold]); } // amico azzurro nel laghetto
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) { let t = H - 1; const o = (x * N + y) * H; while (t >= 0 && !V[o + t]) t--; TOPZ[x * N + y] = t; } // cubetto più alto di ogni colonna: lì si posa la neve
    if (night) { const [x, y] = XY(...L.ghost), z = ground(x, y) + 4; ball(x, y, z + 6, 6, [C.pur, C.pur, C.pur2]); box(x - 5, y, z + 11, 2, 2, 4, C.pur2); box(x + 4, y, z + 11, 2, 2, 4, C.pur2); box(x - 3, y + 5, z + 7, 2, 2, 2, C.eye); box(x + 2, y + 5, z + 7, 2, 2, 2, C.eye); box(x - 2, y + 5, z + 4, 5, 2, 1, C.white); }
  }

  // ambiente: colore della luce e dell'ombra; cielo in tre fasce e colore della foschia
  const MODES = { day: { l: [1, 1, 1], s: [0.66, 0.72, 0.9] }, sunset: { l: [1.05, 0.88, 0.78], s: [0.64, 0.53, 0.74] }, night: { l: [0.62, 0.68, 1], s: [0.38, 0.43, 0.74] } };
  const SKY = {
    day: { top: '#4f9fe8', mid: '#93cbf5', low: '#dff1ff', haze: '214,236,252' },
    winter: { top: '#6c9fd8', mid: '#a9cdee', low: '#eef6ff', haze: '226,238,250' },
    sunset: { top: '#40377f', mid: '#b95f97', low: '#ffb07c', haze: '255,190,160' },
    night: { top: '#060b20', mid: '#121d45', low: '#2a3b72', haze: '70,90,150' },
  };
  const modeAt = (h) => (h >= 7 && h < 17 ? 'day' : (h >= 17 && h < 20) || h === 6 ? 'sunset' : 'night');
  // misure: k = mezza larghezza di un cubetto. L'isola entra tutta in w × h, con un po' di cielo sopra
  function fit(w, h, { sky = 10, foot = 34 } = {}) {
    const name = w > h * 1.05 ? 'wide' : 'tall', L = LAY[name];
    const up = L.top + L.steps[0][1] - L.v0 / 2 - 8, down = L.v1 / 2 + L.under * 0.45, k = Math.min(w / (2 * L.R - 2), (h - sky - foot) / (up + down));
    return { name, w, h, k, cx: w / 2, cy: sky + up * k + Math.max(0, (h - sky - foot - (up + down) * k) / 2) };
  }
  const proj = (m, x, y, z) => [m.cx + (x - y) * m.k, m.cy + (x + y) * m.k * 0.5 - (z - G) * m.k];
  const FRONT = { search: 17, sets: 27, coll: 25, spese: 27, scan: 35 }, TALL = { search: 62, sets: 50, coll: 48, spese: 52, scan: 62 }, WIDE = { search: 28, sets: 54, coll: 48, spese: 46, scan: 46 };
  // punto del cartello (sotto l'oggetto) e misure della zona che si può toccare
  function at(k, m) { const L = LAY[m.name], [u, v] = L.at[k], z = terrace(L, u, v), [x, y] = [m.cx + u * m.k, m.cy + (v + FRONT[k]) * m.k * 0.5 - (z - G) * m.k]; return { x, y, w: WIDE[k] * m.k, h: TALL[k] * m.k }; }
  const mk = (w, h) => { const c = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(w, h); c.width = w; c.height = h; return c; };
  const IDS = 0.5; // la mappa delle sezioni (per il tocco e il contorno) è a metà risoluzione

  // Disegna l'isola e restituisce la "scena": mappa delle sezioni, luci, acqua, mirino, per tocco ed effetti
  function draw(cv, m, mode = 'day', opt = {}) {
    const season = opt.season || seasonAt(new Date().getMonth()), winter = season === 'winter', night = mode === 'night';
    build(m.name, night, season);
    const dpr = Math.min(3, (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1); cv.width = Math.round(m.w * dpr); cv.height = Math.round(m.h * dpr);
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineJoin = 'round';
    const idc = mk(Math.ceil(m.w * IDS), Math.ceil(m.h * IDS)), ic = idc.getContext('2d', { willReadFrequently: true }); ic.setTransform(IDS, 0, 0, IDS, 0, 0); ic.lineJoin = 'round';
    const IDF = ['#000000', ...NAMES.map((_, i) => `rgb(${(i + 1) * 40},0,0)`)];
    const L = MODES[mode] || MODES.day, k = m.k, memo = new Map(), day = mode === 'day';
    const hexOf = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
    const SNOW = '#f3f7fc';
    const col = (i, f, lit, j, snow) => { const key = (snow ? -1 : 1) * (i * 4096 + Math.round(f * 100) * 8 + (lit ? 4 : 0) + j); let r = memo.get(key); if (r) return r;
      const s = snow ? SNOW : PAL[i], on = s[0] === '*', up = s[0] === '+', hex = on || up ? s.slice(1) : s;
      if (on && !day) r = hex === '#9be0ff' ? '#ffe08a' : hex;
      else { const b = hexOf(hex), w = lit ? L.l : L.s, t = up && !day ? w.map((q) => q * 0.45 + 0.52) : up ? w.map((q) => q * 0.7 + 0.3) : w, v = f * (0.98 + j * 0.02) * (snow ? 0.97 : 1); r = `rgb(${b.map((q, n) => Math.min(255, Math.round(q * v * t[n]))).join()})`; }
      memo.set(key, r); return r; };
    const sun = (x, y, z) => { for (let t = 1; t < 44; t++) { const a = Math.round(x - t * 0.62), b = Math.round(y + t * 0.3), e = z + t; if (e >= H || a < 0 || b >= N) return true; if (V[(a * N + b) * H + e]) return false; } return true; };
    const quad = (a, b, d, e, f, g, h, i, fill, id) => {
      c.fillStyle = fill; c.strokeStyle = fill; c.lineWidth = 0.4; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.lineTo(f, g); c.lineTo(h, i); c.closePath(); c.fill(); c.stroke();
      ic.fillStyle = IDF[id]; ic.beginPath(); ic.moveTo(a, b); ic.lineTo(d, e); ic.lineTo(f, g); ic.lineTo(h, i); ic.closePath(); ic.fill(); };
    const glows = [], seen = new Set(), water = [];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) { const col0 = (x * N + y) * H, top = TOPZ[x * N + y], kd = KIND[x * N + y]; for (let z = 0; z <= top; z++) {
      const s = V[col0 + z]; if (!s) continue;
      const t = !get(x, y, z + 1), r = !get(x + 1, y, z), l = !get(x, y + 1, z); if (!t && !r && !l) continue;
      let hid = false; for (let i = 1; x + i < N && y + i < N && z + i < H; i++) if (V[((x + i) * N + y + i) * H + z + i]) { hid = true; break; } // coperto del tutto da un cubetto davanti
      if (hid) continue;
      const sx = m.cx + (x - y) * k, sy = m.cy + (x + y) * k * 0.5 - (z + 1 - G) * k, j = Math.floor(rnd(x, y, z) * 3), id = OBJ[col0 + z], p = PAL[s];
      if (p[0] === '*') { const g = Math.round(sx / 7) + ',' + Math.round(sy / 7); if (!seen.has(g)) { seen.add(g); glows.push([sx, sy + k, p]); } }
      if (l) { const ao = (get(x, y + 1, z - 1) ? 0.9 : 1) * (get(x, y + 1, z + 1) ? 0.86 : 1); quad(sx - k, sy + k / 2, sx, sy + k, sx, sy + 2 * k, sx - k, sy + 1.5 * k, col(s, 0.91 * ao, sun(x, y + 1, z), j), id); }
      if (r) { const ao = (get(x + 1, y, z - 1) ? 0.9 : 1) * (get(x + 1, y, z + 1) ? 0.86 : 1); quad(sx + k, sy + k / 2, sx, sy + k, sx, sy + 2 * k, sx + k, sy + 1.5 * k, col(s, 0.75 * ao, true, j), id); }
      if (t) { const n = (get(x - 1, y, z + 1) ? 1 : 0) + (get(x + 1, y, z + 1) ? 1 : 0) + (get(x, y - 1, z + 1) ? 1 : 0) + (get(x, y + 1, z + 1) ? 1 : 0), lit = sun(x, y, z);
        // neve: sul cubetto più alto della colonna, non sull'acqua, non sulle luci né sugli oggetti colorati; qua e là resta scoperto
        const snow = winter && z === top && !id && kd !== 3 && kd !== 4 && p[0] !== '*' && p[0] !== '+' && rnd(x >> 1, y >> 1, 21) > (kd === 2 ? 0.6 : 0.2); // gli oggetti restano puliti, si leggono meglio
        quad(sx, sy, sx + k, sy + k / 2, sx, sy + k, sx - k, sy + k / 2, col(s, 1.04 - n * 0.06, lit, j, snow), id);
        if (kd === 3 && z === top && (x * 7 + y * 13) % 11 === 0) water.push([sx, sy + k / 2]);
        if (lit && (l || r)) { c.strokeStyle = snow ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.34)'; c.lineWidth = Math.max(0.35, k * 0.16); c.beginPath(); if (l) { c.moveTo(sx - k, sy + k / 2); c.lineTo(sx, sy + k); } else c.moveTo(sx, sy + k); if (r) c.lineTo(sx + k, sy + k / 2); c.stroke(); } } // filo di luce sugli spigoli al sole
    } }
    const sk = SKY[mode === 'day' && winter ? 'winter' : mode] || SKY.day;
    // foschia: le parti lontane (in alto) prendono un velo del colore del cielo
    c.save(); c.globalCompositeOperation = 'source-atop'; const isl = proj(m, 0, 0, G + 40)[1], hz = c.createLinearGradient(0, isl, 0, m.h * 0.62);
    hz.addColorStop(0, `rgba(${sk.haze},${night ? 0.22 : 0.3})`); hz.addColorStop(1, `rgba(${sk.haze},0)`); c.fillStyle = hz; c.fillRect(0, 0, m.w, m.h); c.restore();
    // cielo dietro all'isola
    c.save(); c.globalCompositeOperation = 'destination-over'; c.drawImage(skyCanvas(m, mode, sk, winter), 0, 0, m.w, m.h); c.restore();
    // base: l'isola sfuma nella pagina, angoli appena più scuri
    const pg = '14,20,36', fh = Math.min(140, m.h * 0.2), bf = c.createLinearGradient(0, m.h - fh, 0, m.h); bf.addColorStop(0, `rgba(${pg},0)`); bf.addColorStop(0.7, `rgba(${pg},.72)`); bf.addColorStop(1, `rgb(${pg})`); c.fillStyle = bf; c.fillRect(0, m.h - fh, m.w, fh);
    const vg = c.createRadialGradient(m.w / 2, m.h * 0.45, Math.min(m.w, m.h) * 0.45, m.w / 2, m.h * 0.45, Math.max(m.w, m.h) * 0.85); vg.addColorStop(0, 'rgba(8,12,30,0)'); vg.addColorStop(1, `rgba(8,12,30,${night ? 0.42 : 0.22})`); c.fillStyle = vg; c.fillRect(0, 0, m.w, m.h);
    const beam = BEAM && { a: proj(m, BEAM.a + 2, BEAM.b + 1, BEAM.c), b: proj(m, BEAM.a + BEAM.W - 2, BEAM.b + 1, BEAM.c), h: BEAM.Q * k };
    return { m, mode, season, k, ids: { c: idc, d: ic.getImageData(0, 0, idc.width, idc.height) }, glows, water: water.filter((_, i) => i % Math.max(1, Math.round(water.length / 26)) === 0), beam, hl: {} };
  }

  // Il cielo: tre fasce morbide, sole o luna con alone, stelle, isolotti lontani nella foschia
  function skyCanvas(m, mode, sk, winter) {
    const dpr = Math.min(2, (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1), cv = mk(Math.round(m.w * dpr), Math.round(m.h * dpr)), c = cv.getContext('2d'); c.scale(dpr, dpr);
    const g = c.createLinearGradient(0, 0, 0, m.h); g.addColorStop(0, sk.top); g.addColorStop(0.5, sk.mid); g.addColorStop(1, sk.low); c.fillStyle = g; c.fillRect(0, 0, m.w, m.h);
    const R = Math.max(14, Math.min(m.w, m.h) * 0.04), sx = m.w * (m.name === 'wide' ? 0.86 : 0.83), sy = m.h * (mode === 'sunset' ? 0.2 : 0.11);
    const halo = (x, y, r, a, rgb) => { const h = c.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, `rgba(${rgb},${a})`); h.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = h; c.fillRect(x - r, y - r, r * 2, r * 2); };
    if (mode === 'night') {
      for (let i = 0; i < 140; i++) { const x = rnd(i, 1) * m.w, y = rnd(i, 2) * m.h * 0.75, a = 0.25 + rnd(i, 4) * 0.75, r = rnd(i, 3) > 0.92 ? 1.4 : 0.8; c.fillStyle = `rgba(${rnd(i, 5) > 0.7 ? '190,205,255' : '255,255,255'},${a})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      halo(sx, sy, R * 6, 0.22, '200,215,255'); c.fillStyle = '#f4f1e2'; c.beginPath(); c.arc(sx, sy, R * 0.85, 0, 7); c.fill();
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(sx + R * 0.42, sy - R * 0.22, R * 0.78, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; // luna crescente
    } else {
      const warm = mode === 'sunset'; halo(sx, sy, R * (warm ? 9 : 7), warm ? 0.55 : 0.45, warm ? '255,190,120' : '255,246,214');
      const d = c.createRadialGradient(sx - R * 0.3, sy - R * 0.3, 0, sx, sy, R); d.addColorStop(0, warm ? '#fff1c9' : '#fffdf3'); d.addColorStop(1, warm ? '#ffb45e' : '#ffe8a3'); c.fillStyle = d; c.beginPath(); c.arc(sx, sy, R, 0, 7); c.fill();
    }
    // isolotti lontani: profondità, sfumati nel colore del cielo
    const far = m.name === 'wide' ? [[0.09, 0.3, 1], [0.93, 0.5, 0.8], [0.2, 0.12, 0.55]] : [[0.12, 0.2, 0.75], [0.9, 0.32, 0.6]];
    for (const [a, b, s0] of far) { const x = m.w * a, y = m.h * b, s = Math.min(m.w, m.h) * 0.05 * s0, top = mode === 'night' ? '58,74,122' : winter ? '236,243,250' : '150,196,140', rock = mode === 'night' ? '34,44,84' : '128,140,170';
      // un isolotto a cubetti in miniatura: piano erboso, fianchi a gradini, punta di roccia; velato dalla foschia
      const lvl = [[2, 0], [1.75, 0.55], [1.3, 1.05], [0.8, 1.5], [0.35, 1.9]];
      c.fillStyle = `rgba(${rock},.55)`; c.beginPath(); c.moveTo(x - s * 2, y); lvl.forEach(([w, d]) => { c.lineTo(x - s * w, y + s * d); c.lineTo(x - s * w * 0.8, y + s * (d + 0.3)); }); c.lineTo(x, y + s * 2.3);
      [...lvl].reverse().forEach(([w, d]) => { c.lineTo(x + s * w * 0.8, y + s * (d + 0.3)); c.lineTo(x + s * w, y + s * d); }); c.lineTo(x + s * 2, y); c.closePath(); c.fill();
      c.fillStyle = `rgba(${top},.62)`; c.beginPath(); c.moveTo(x - s * 2, y); c.lineTo(x, y - s); c.lineTo(x + s * 2, y); c.lineTo(x, y + s); c.closePath(); c.fill();
      c.fillStyle = `rgba(${sk.haze},.35)`; c.beginPath(); c.moveTo(x - s * 2, y); c.lineTo(x, y + s); c.lineTo(x + s * 2, y); c.lineTo(x + s * 2, y + s * 0.4); c.lineTo(x, y + s * 1.4); c.lineTo(x - s * 2, y + s * 0.4); c.closePath(); c.fill();
      if (mode !== 'night') { const t = s * 0.55; c.fillStyle = `rgba(${winter ? '210,225,235' : '70,140,90'},.6)`; c.beginPath(); c.moveTo(x + s * 0.5 - t * 0.6, y - s * 0.1); c.lineTo(x + s * 0.5, y - s * 0.1 - t * 1.8); c.lineTo(x + s * 0.5 + t * 0.6, y - s * 0.1); c.closePath(); c.fill(); } }
    return cv;
  }

  // Quale sezione c'è sotto il punto (x, y) in px della pagina, '' se nessuna. Un dito non è un puntino:
  // se il punto è appena fuori dalla sagoma (entro "pad" px) vale l'oggetto più vicino.
  function objAt(sc, x, y, pad = 10) {
    if (!sc) return ''; const { d } = sc.ids, W = d.width, Hh = d.height, X = Math.round(x * IDS), Y = Math.round(y * IDS), R = Math.round(pad * IDS);
    const id = (px, py) => { if (px < 0 || py < 0 || px >= W || py >= Hh) return 0; const r = d.data[(py * W + px) * 4], i = Math.round(r / 40); return i && Math.abs(r - i * 40) < 8 ? i : 0; };
    let best = 0, bd = 1e9; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const q = a * a + b * b; if (q < bd && q <= R * R) { const i = id(X + a, Y + b); if (i) { best = i; bd = q; } } }
    return best ? NAMES[best - 1] : '';
  }
  // Sagoma luminosa di una sezione (contorno pieno e interno velato), alla risoluzione della mappa: si mostra al tocco o al passaggio
  function mask(sc, name) {
    if (!sc) return null; if (sc.hl[name]) return sc.hl[name];
    const { d } = sc.ids, W = d.width, Hh = d.height, want = (NAMES.indexOf(name) + 1) * 40, cv = mk(W, Hh), cx = cv.getContext('2d'), o = cx.createImageData(W, Hh);
    const inn = (i) => Math.abs(d.data[i * 4] - want) < 8;
    for (let y = 1; y < Hh - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!inn(i)) continue; const edge = !inn(i - 1) || !inn(i + 1) || !inn(i - W) || !inn(i + W);
      o.data[i * 4] = o.data[i * 4 + 1] = o.data[i * 4 + 2] = 255; o.data[i * 4 + 3] = edge ? 255 : 60; }
    cx.putImageData(o, 0, 0); return (sc.hl[name] = cv);
  }

  // Movimento leggero sopra l'isola: nuvole che scorrono, neve/petali/foglie/lucciole, riflessi sull'acqua, linea del mirino,
  // luci che respirano di sera. still = un solo fotogramma fermo (riduci movimento). Nessuno stato: tutto dipende da t (secondi).
  function anim(cv, sc, t, still) {
    const m = sc.m, dpr = Math.min(2, (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1);
    if (cv.width !== Math.round(m.w * dpr)) { cv.width = Math.round(m.w * dpr); cv.height = Math.round(m.h * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, m.w, m.h); if (still) t = 7.3;
    const night = sc.mode === 'night', sunset = sc.mode === 'sunset', k = sc.k;
    // luci della sera
    if (night || sunset) { const spr = sc.spr || (sc.spr = ['255,214,128', '130,245,255'].map((rgb) => { const q = mk(64, 64), x = q.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return q; }));
      for (let i = 0; i < sc.glows.length; i++) { const [x, y, p] = sc.glows[i], beam = p === '*#6ff3ff' || p === '*#ffffff', r = k * (beam ? 3.5 : 6);
        c.globalAlpha = (night ? 0.42 : 0.22) * (still ? 1 : 0.85 + 0.15 * Math.sin(t * 1.7 + i * 2.1)); c.drawImage(spr[beam ? 1 : 0], x - r, y - r, r * 2, r * 2); } c.globalAlpha = 1; } // luci della sera: una sola sfumatura pronta, riusata
    // nuvole morbide: oscillano piano, senza uscire dal cielo
    const cl = night ? ['rgba(70,88,150,.75)', 'rgba(40,52,100,.75)'] : sunset ? ['rgba(255,226,210,.95)', 'rgba(239,160,150,.9)'] : ['rgba(255,255,255,.96)', 'rgba(214,232,248,.92)'];
    const spots = m.name === 'wide' ? [[0.09, 0.17, 1], [0.86, 0.33, 0.8], [0.3, 0.07, 0.65], [0.97, 0.12, 0.6]] : [[0.13, 0.13, 0.8], [0.84, 0.25, 0.7], [0.05, 0.47, 0.55]];
    spots.forEach(([a, b, s0], i) => { const s = Math.min(m.w, m.h) * 0.06 * s0, x = m.w * a + Math.sin(t * 0.05 + i * 1.9) * m.w * 0.025, y = m.h * b;
      const g = c.createLinearGradient(0, y - s * 1.3, 0, y + s * 0.6); g.addColorStop(0, cl[0]); g.addColorStop(1, cl[1]); c.fillStyle = g; c.beginPath();
      for (const [dx, dy, r] of [[-1.5, 0.15, 0.62], [-0.6, -0.35, 0.85], [0.45, -0.55, 1], [1.4, -0.05, 0.72], [2.1, 0.25, 0.45]]) { c.moveTo(x + dx * s + r * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); }
      c.rect(x - 1.5 * s, y + 0.1 * s, 3.6 * s, 0.6 * s); c.fill(); });
    // riflessi sull'acqua
    if (!still) for (let i = 0; i < sc.water.length; i++) { const a = Math.pow(Math.max(0, Math.sin(t * 1.6 + i * 2.39)), 10); if (a < 0.05) continue; const [x, y] = sc.water[i], r = k * 1.6;
      c.strokeStyle = `rgba(255,255,255,${a * (night ? 0.5 : 0.95)})`; c.lineWidth = Math.max(1, k * 0.35); c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r * 0.55); c.lineTo(x, y + r * 0.55); c.stroke(); }
    // linea dello scanner che scorre nel mirino
    if (sc.beam) { const { a, b, h } = sc.beam, f = still ? 0.62 : 0.5 + 0.5 * Math.sin(t * 2.1), dy = -(0.12 + f * 0.76) * h;
      c.save(); c.shadowColor = 'rgba(111,243,255,.95)'; c.shadowBlur = k * 4; c.strokeStyle = 'rgba(236,255,255,.95)'; c.lineWidth = Math.max(1.5, k * 0.8); c.lineCap = 'round';
      c.beginPath(); c.moveTo(a[0], a[1] + dy); c.lineTo(b[0], b[1] + dy); c.stroke(); c.restore(); }
    // stagione: neve d'inverno, petali in primavera, foglie in autunno, lucciole d'estate di sera
    const P = sc.season === 'winter' ? { n: 70, col: 'rgba(255,255,255,.9)', sp: 18, r: 1.6 } : sc.season === 'spring' ? { n: 16, col: 'rgba(255,182,212,.95)', sp: 22, r: 2.2, petal: 1 } : sc.season === 'autumn' ? { n: 12, col: 'rgba(236,140,58,.95)', sp: 26, r: 2.4, petal: 1 } : night ? { n: 22, col: 'rgba(214,255,140,.9)', sp: 0, r: 1.5, fly: 1 } : null;
    if (P && !still) for (let i = 0; i < P.n; i++) {
      const sp = P.sp * (0.6 + rnd(i, 31)), x0 = rnd(i, 32) * m.w, y0 = rnd(i, 33) * m.h;
      let x = (x0 + Math.sin(t * 0.6 + i) * 14 + t * sp * 0.3) % m.w, y = P.fly ? y0 * 0.6 + m.h * 0.3 + Math.sin(t * 0.7 + i * 3) * 18 : (y0 + t * sp) % (m.h + 20) - 10;
      if (x < 0) x += m.w; const a = P.fly ? Math.max(0, Math.sin(t * 1.3 + i * 1.7)) : 1, r = P.r * (0.6 + rnd(i, 34) * 0.8);
      c.fillStyle = P.col; c.globalAlpha = a; c.beginPath(); if (P.petal) c.ellipse(x, y, r * 1.6, r * 0.8, t + i, 0, 7); else c.arc(x, y, r, 0, 7); c.fill();
      if (P.fly) { c.globalAlpha = a * 0.3; c.beginPath(); c.arc(x, y, r * 4, 0, 7); c.fill(); } c.globalAlpha = 1; }
  }
  root.PPTown = { draw, at, fit, modeAt, seasonAt, objAt, mask, anim, NAMES };
})(typeof window !== 'undefined' ? window : globalThis);
