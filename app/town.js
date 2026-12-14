/* PokéPrice – la Home: un mondo a cubetti in assonometria, disegnato una volta sola su <canvas> (nessuna immagine, nessuna animazione).
   Ogni sezione è un oggetto gigante da collezionista: lente (Cerca), bustine (Set), album (Collezione), moneta (Spese), mirino (Scanner).
   Posizioni in (u, v): u = destra/sinistra sullo schermo, v = lontano/vicino. PPTown.fit dà le misure, draw disegna, at dà il punto del cartello. */
(function (root) {
  const N = 176, H = 118, G = 30; // lato della griglia, altezza massima, quota del prato più basso
  const V = new Uint8Array(N * N * H), ix = (x, y, z) => (x * N + y) * H + z;
  const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < N && y < N && z < H;
  const get = (x, y, z) => (inside(x, y, z) ? V[ix(x, y, z)] : 0);
  const rnd = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
  // Colori: l'indice sta nella griglia. '*' = luce accesa (di notte non si scurisce), '+' = in evidenza (si scurisce poco)
  const PAL = [''], IDX = {};
  const ci = (c) => { if (!c) return 0; if (!(c in IDX)) { IDX[c] = PAL.length; PAL.push(c); } return IDX[c]; };
  const set = (x, y, z, c) => { if (inside(x, y, z)) V[ix(x, y, z)] = ci(c); };
  const box = (x, y, z, w, d, h, c) => { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let k = 0; k < h; k++) { const q = typeof c === 'function' ? c(i, j, k) : c; if (q !== undefined) set(x + i, y + j, z + k, q); } };
  const C = { grass: ['#7fce5b', '#74c451', '#8ad765'], path: ['#f1dfb2', '#e7d19c', '#f6e8c4'], water: ['#45b0ee', '#5cc0f5', '#a5e4ff'], soil: ['#b57a48', '#a66d3e'], rock: ['#95858a', '#83747b', '#a3949a'],
    cream: '#fff4dc', grey: '#ccd4df', grey2: '#b4bfce', dark: '#37405e', red: '+#ef4a45', red2: '+#c93a38', red3: '+#a82e30', blue: '#3f82e6', blue2: '#2f66c4', white: '#ffffff', ice: '#eef3fa', glass: '*#9be0ff', lamp: '*#ffdc68',
    gold: '+#ffcb30', gold2: '+#e9a91a', gold3: '+#ffe27a', trunk: '#8f5f39', trunk2: '#7b502f', teal: '#31bfab', teal2: '#229c8d', yel: '+#ffdb35', yel2: '+#f2c21b', brown: '#9c5d2d', black: '#2a2533', cheek: '+#f2574a',
    pur: '#8560c6', pur2: '#6d4bab', eye: '*#ff6a6a', page: '+#f4f6fb', page2: '+#dfe5f0', ink: '+#8d97ad', beam: '*#6ff3ff', beam2: '*#ffffff', sea: '#4aa8e8', sea2: '#2f86c9' };
  const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))];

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

  let built = '';
  function build(name, night) {
    const key = name + night; if (built === key) return; built = key; V.fill(0); HT.fill(0); KIND.fill(0);
    const L = LAY[name], base = {};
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
      if ((dr < 3.4 || pond) && kind !== 2) { kind = 3; h -= 1; }
      HT[x * N + y] = h; KIND[x * N + y] = kind;
      const deep = Math.min(L.under, 3 + e * 1.05 + rnd(x >> 2, y >> 2) * 5), lo = Math.max(1, Math.round(G - deep));
      for (let z = lo; z < h; z++) {
        const r = rnd(x >> 1, y >> 1, z >> 1), top = z === h - 1;
        V[ix(x, y, z)] = ci(kind === 3 ? (z < G - 6 && dr >= 3.4 ? pick(C.rock, r) : pick(C.water, top ? rnd(x >> 1, y, 5) * 0.9 : rnd(x - y, z >> 2, 6)))
          : kind === 2 ? (z >= h - 9 ? pick(C.path, rnd(x >> 1, y >> 1, 5)) : pick(C.rock, r)) : z >= h - 2 - Math.round(rnd(x >> 1, y >> 1, 9)) ? pick(C.grass, rnd(x >> 1, y >> 1, 2)) : z >= h - 5 ? pick(C.soil, r) : pick(C.rock, r));
      }
    }
    // ponticelli: dove il sentiero attraversa l'acqua
    for (let x = 1; x < N - 1; x++) for (let y = 1; y < N - 1; y++) { if (KIND[x * N + y] !== 2) continue; const dr = Math.min(...L.river.map((p) => distLine([x - y, x + y], p))); if (dr < 5) { const z = HT[x * N + y]; set(x, y, z - 1, (x + y) % 3 ? C.brown : C.trunk); } }
    const O = (k, w, d) => { const [px, py] = XY(...L.at[k]); return [px - (w >> 1), py - (d >> 1), base[k]]; };
    const sprite = (rows, map, f) => rows.forEach((r, k) => [...r].forEach((c, i) => c !== '.' && f(i, rows.length - 1 - k, map[c])));

    // COLLEZIONE: un album gigante aperto, 9 tasche per pagina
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
    { const [px, py] = XY(...L.at.search), z = base.search;
      for (let i = -13; i <= 13; i++) for (let j = -13; j <= 13; j++) { const q = Math.hypot(i, j);
        if (q < 13.2) set(px + i, py + j, z, C.grey);
        if (q < 11.4) { box(px + i, py + j, z + 1, 1, 1, 9, C.ice); set(px + i, py + j, z + 1, C.grey2); set(px + i, py + j, z + 9, C.teal2); }
        for (let k = 0; k < 9; k++) if (Math.hypot(i, j, k * 1.25) < 11.2) set(px + i, py + j, z + 10 + k, k % 4 === 3 ? C.teal2 : C.teal); }
      box(px - 2, py + 10, z + 1, 5, 2, 6, C.dark); box(px - 1, py + 11, z + 1, 3, 1, 5, C.glass); for (const a of [-7, 5]) box(px + a, py + 8, z + 4, 3, 3, 3, C.glass); box(px + 10, py - 2, z + 4, 2, 4, 3, C.glass); box(px + 8, py + 5, z + 4, 3, 2, 3, C.glass);
      const lz = z + 34, R = 11; // lente: anello dorato, vetro e manico che poggia sulla cupola
      for (let i = -12; i <= 12; i++) for (let k = -12; k <= 12; k++) { const q = Math.hypot(i, k); if (q < R + 0.3) for (let j = 0; j < 3; j++) { const ring = q > R - 2.6; if (ring) set(px - 2 + i, py + j, lz + k, q > R - 1 ? C.gold2 : C.gold); else if (j === 1) set(px - 2 + i, py + j, lz + k, (i + k > -9 && i + k < -5) || i + k === -3 ? C.white : '+#a9e6ff'); } }
      for (let t = 0; t < 11; t++) box(px + 5 + t, py, lz - 9 - t, 3, 3, 3, t < 2 ? C.gold2 : t > 8 ? C.red3 : C.red); }

    // SCANNER: la creatura nell'erba alta, dentro il mirino dello scanner
    { const [px, py] = XY(...L.at.scan), z = base.scan;
      for (let i = -19; i <= 19; i++) for (let j = -19; j <= 19; j++) { const q = Math.hypot(i, j) + rnd(i, j, 8) * 3; if (q > 19 || KIND[(px + i) * N + py + j] !== 1) continue; const n = 1 + Math.floor(rnd(px + i, py + j, 3) * (q > 15 ? 3 : 6)); box(px + i, py + j, z, 1, 1, n, (a, b, k) => (k >= n - 1 ? '#63c76a' : k > 1 ? '#49ae58' : '#378f49')); }
      const x = px - 7, y = py - 8; box(x - 4, y - 2, z, 22, 18, 9, 0);
      [[2, 0, 4], [4, 4, 7], [7, 8, 11], [5, 12, 12]].forEach(([w, k], i) => box(x + 13 + i, y - 1, z + 4 + k, w > 4 ? 5 : 3, 2, 5, i ? C.yel2 : C.brown)); // coda a saetta
      const rbox = (a, b, c, w, d, h, col) => box(a, b, c, w, d, h, (i, j, k) => { const n = (i === 0 || i === w - 1) + (j === 0 || j === d - 1) + (k === 0 || k === h - 1); return n >= 2 ? undefined : col(i, j, k); });
      rbox(x, y, z, 14, 10, 13, (i, j, k) => (j < 2 && (k === 6 || k === 9) ? C.brown : C.yel)); box(x + 1, y + 8, z, 4, 4, 2, C.yel2); box(x + 9, y + 8, z, 4, 4, 2, C.yel2); box(x - 1, y + 5, z + 5, 2, 4, 3, C.yel2); box(x + 13, y + 5, z + 5, 2, 4, 3, C.yel2);
      const hx = x - 2, hy = y - 1, hz = z + 12; rbox(hx, hy, hz, 18, 13, 14, () => C.yel);
      for (const s of [0, 1]) for (let k = 0; k < 12; k++) { const o = k >> 2, a = s ? hx + 13 + o : hx + 2 - o; box(a, hy + 4, hz + 13 + k, k > 9 ? 2 : 3, 3, 1, k > 7 ? C.black : C.yel); } // orecchie
      const f = hy + 12; for (const a of [3, 12]) { box(hx + a, f, hz + 6, 3, 1, 4, C.black); box(hx + a + (a < 8 ? 1 : 0), f, hz + 8, 2, 1, 2, C.white); set(hx + a + 1, f, hz + 6, C.dark); }
      box(hx + 8, f, hz + 6, 2, 1, 1, C.black); box(hx + 6, f, hz + 3, 6, 1, 2, (i, j, k) => (k === 1 ? (i === 0 || i === 5 || i === 2 || i === 3 ? C.black : undefined) : i > 0 && i < 5 ? C.cheek : undefined)); box(hx + 1, f, hz + 2, 3, 1, 3, C.cheek); box(hx + 14, f, hz + 2, 3, 1, 3, C.cheek); box(hx + 17, hy + 7, hz + 2, 1, 4, 3, C.cheek);
      const a = hx, b = f + 5, c = z + 5, W = 28, Q = 37; // mirino: quattro angoli luminosi davanti
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, k]) => { box(a + (i ? W - 8 : 0), b, c + (k ? Q - 2 : 0), 8, 1, 2, C.beam); box(a + (i ? W - 2 : 0), b, c + (k ? Q - 8 : 0), 2, 1, 8, C.beam); });
      box(a + 2, b, c + 9, W - 4, 1, 1, C.beam2); }

    // alberi, cespugli, fiori, lampioni, sassi
    const ball = (x, y, z, r, c) => { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) if (Math.hypot(i, j, k * 1.1) < r + 0.25 - rnd(x + i * 3 + k, y + j * 5, 7) * 0.7) set(x + i, y + j, z + k, pick(c, rnd(x + i, y + j, k))); };
    L.pines.forEach(([u, v], n) => { const [x, y] = XY(u, v), z = ground(x, y); if (!z) return; const h = 4 + (n % 3); box(x - 1, y - 1, z, 2, 2, 4, C.trunk); for (let t = 0; t < h; t++) for (let k = 0; k < 4; k++) { const r = Math.max(0.6, (h - t) * 1.05 + 1.6 - k * 0.95); for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) if (Math.hypot(i + 0.5, j + 0.5) < r) set(x + i, y + j, z + 3 + t * 3 + k, k === 0 ? '#277a4d' : pick(['#33975f', '#2f8d58', '#3aa469'], rnd(x + i, y + j, t))); } });
    L.trees.forEach(([u, v, pink]) => { const [x, y] = XY(u, v), z = ground(x, y); if (!z) return; const c = pink ? ['#ff9fc4', '#ffb3d1', '#f58bb5'] : ['#55b84c', '#63c558', '#49a843']; box(x - 1, y - 1, z, 3, 3, 8, C.trunk); box(x + 1, y + 1, z, 1, 1, 8, C.trunk2); ball(x, y, z + 12, 6, c); ball(x + 4, y - 2, z + 10, 4, c); ball(x - 3, y + 4, z + 10, 4, c); });
    const near = (x, y, r) => Object.keys(L.at).some((k) => { const [a, b] = XY(...L.at[k]); return Math.max(Math.abs(a - x), Math.abs(b - y)) < PAD[k] + r; });
    for (let x = 2; x < N - 2; x += 3) for (let y = 2; y < N - 2; y += 3) { const r = rnd(x, y, 12), z = ground(x, y); if (KIND[x * N + y] !== 1 || near(x, y, 1) || get(x, y, z)) continue;
      if (r > 0.93) { set(x, y, z, '#4aa844'); set(x, y, z + 1, [C.red, C.gold, C.white, '#ff9fc4'][Math.floor(rnd(x, y, 13) * 4)]); } else if (r > 0.78) { set(x, y, z, '#5fb84a'); if (r > 0.86) set(x, y, z + 1, '#6cc455'); } else if (r < 0.025) { ball(x, y, z, 2, C.rock); } }
    L.lamps.forEach(([u, v]) => { const [x, y] = XY(u, v), z = ground(x, y); box(x, y, z, 1, 1, 9, C.dark); box(x - 1, y - 1, z + 9, 3, 3, 3, C.lamp); box(x - 1, y - 1, z + 12, 3, 3, 1, C.dark); });
    { const [x, y] = XY(...L.blob), z = ground(x, y); ball(x, y, z + 3, 5, [C.sea, '#5bb5f0']); box(x - 2, y + 4, z + 4, 1, 2, 2, C.black); box(x + 2, y + 4, z + 4, 1, 2, 2, C.black); box(x - 1, y + 5, z + 2, 3, 1, 1, C.sea2); box(x, y - 1, z + 8, 1, 1, 3, C.sea2); ball(x, y - 1, z + 12, 1, [C.gold]); } // amico azzurro nel laghetto
    if (night) { const [x, y] = XY(...L.ghost), z = ground(x, y) + 4; ball(x, y, z + 6, 6, [C.pur, C.pur, C.pur2]); box(x - 5, y, z + 11, 2, 2, 4, C.pur2); box(x + 4, y, z + 11, 2, 2, 4, C.pur2); box(x - 3, y + 5, z + 7, 2, 2, 2, C.eye); box(x + 2, y + 5, z + 7, 2, 2, 2, C.eye); box(x - 2, y + 5, z + 4, 5, 2, 1, C.white); }
  }

  // ambiente: colore della luce e dell'ombra
  const MODES = { day: { l: [1, 1, 1], s: [0.66, 0.72, 0.9] }, sunset: { l: [1.05, 0.88, 0.78], s: [0.64, 0.53, 0.74] }, night: { l: [0.62, 0.68, 1], s: [0.38, 0.43, 0.74] } };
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

  function draw(cv, m, mode = 'day') {
    build(m.name, mode === 'night');
    const dpr = Math.min(3, root.devicePixelRatio || 1); cv.width = Math.round(m.w * dpr); cv.height = Math.round(m.h * dpr);
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineWidth = 0.4; c.lineJoin = 'round';
    const L = MODES[mode] || MODES.day, k = m.k, memo = new Map(), day = mode === 'day';
    const hexOf = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
    const col = (i, f, lit, j) => { const key = i * 4096 + Math.round(f * 100) * 8 + (lit ? 4 : 0) + j; let r = memo.get(key); if (r) return r;
      const s = PAL[i], on = s[0] === '*', up = s[0] === '+', hex = on || up ? s.slice(1) : s;
      if (on && !day) r = hex === '#9be0ff' ? '#ffe08a' : hex;
      else { const b = hexOf(hex), w = lit ? L.l : L.s, t = up && !day ? w.map((q) => q * 0.45 + 0.52) : up ? w.map((q) => q * 0.7 + 0.3) : w, v = f * (0.98 + j * 0.02); r = `rgb(${b.map((q, n) => Math.min(255, Math.round(q * v * t[n]))).join()})`; }
      memo.set(key, r); return r; };
    const sun = (x, y, z) => { for (let t = 1; t < 44; t++) { const a = Math.round(x - t * 0.62), b = Math.round(y + t * 0.3), e = z + t; if (e >= H || a < 0 || b >= N) return true; if (V[(a * N + b) * H + e]) return false; } return true; };
    const quad = (a, b, d, e, f, g, h, i, fill) => { c.fillStyle = fill; c.strokeStyle = fill; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.lineTo(f, g); c.lineTo(h, i); c.closePath(); c.fill(); c.stroke(); };
    sky(c, m, mode, quad);
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) { const col0 = (x * N + y) * H; for (let z = 0; z < H; z++) {
      const s = V[col0 + z]; if (!s) continue;
      const t = !get(x, y, z + 1), r = !get(x + 1, y, z), l = !get(x, y + 1, z); if (!t && !r && !l) continue;
      let hid = false; for (let i = 1; x + i < N && y + i < N && z + i < H; i++) if (V[((x + i) * N + y + i) * H + z + i]) { hid = true; break; } // coperto del tutto da un cubetto davanti
      if (hid) continue;
      const sx = m.cx + (x - y) * k, sy = m.cy + (x + y) * k * 0.5 - (z + 1 - G) * k, j = Math.floor(rnd(x, y, z) * 3);
      if (l) { const ao = (get(x, y + 1, z - 1) ? 0.9 : 1) * (get(x, y + 1, z + 1) ? 0.86 : 1); quad(sx - k, sy + k / 2, sx, sy + k, sx, sy + 2 * k, sx - k, sy + 1.5 * k, col(s, 0.91 * ao, sun(x, y + 1, z), j)); }
      if (r) { const ao = (get(x + 1, y, z - 1) ? 0.9 : 1) * (get(x + 1, y, z + 1) ? 0.86 : 1); quad(sx + k, sy + k / 2, sx, sy + k, sx, sy + 2 * k, sx + k, sy + 1.5 * k, col(s, 0.75 * ao, true, j)); }
      if (t) { const n = (get(x - 1, y, z + 1) ? 1 : 0) + (get(x + 1, y, z + 1) ? 1 : 0) + (get(x, y - 1, z + 1) ? 1 : 0) + (get(x, y + 1, z + 1) ? 1 : 0), lit = sun(x, y, z); quad(sx, sy, sx + k, sy + k / 2, sx, sy + k, sx - k, sy + k / 2, col(s, 1.04 - n * 0.06, lit, j));
        if (lit && (l || r)) { c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = Math.max(0.35, k * 0.16); c.beginPath(); if (l) { c.moveTo(sx - k, sy + k / 2); c.lineTo(sx, sy + k); } else c.moveTo(sx, sy + k); if (r) c.lineTo(sx + k, sy + k / 2); c.stroke(); c.lineWidth = 0.4; } } // filo di luce sugli spigoli
    } }
  }
  // cielo: sole o luna a quadretti, stelle, nuvole a cubetti, isolotti lontani; in basso sfuma nella pagina
  function sky(c, m, mode, quad) {
    const q = Math.max(3, Math.min(6, m.w / 130)), disc = (x, y, r, f) => { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.hypot(i, j) < r + 0.3) { const s = f(i, j); if (s) { c.fillStyle = s; c.fillRect(Math.round(x + i * q), Math.round(y + j * q), q + 0.5, q + 0.5); } } };
    if (mode === 'night') for (let i = 0; i < 90; i++) { const s = rnd(i, 3) > 0.75 ? 3 : 2; c.fillStyle = rnd(i, 4) > 0.5 ? '#ffffff' : '#9fb4ea'; c.fillRect(Math.round(rnd(i, 1) * m.w), Math.round(rnd(i, 2) * m.h * 0.9), s, s); }
    if (mode === 'night') disc(m.w * 0.84, m.h * 0.09, 6, (i, j) => (Math.hypot(i + 3, j - 1) < 5.4 ? '' : '#fff3c4')); else disc(m.w * 0.85, m.h * (mode === 'day' ? 0.08 : 0.13), 6, (i, j) => (mode === 'day' ? (Math.hypot(i, j) > 4.6 ? '#ffe98a' : '#fff6c9') : Math.hypot(i, j) > 4.6 ? '#ffcf7a' : '#ffe9b0'));
    const s = Math.max(4, Math.min(8, m.w / 90)), B = (x, y, a, b, h, f) => { quad(x, y, x + a * s, y + a * s / 2, x + (a - b) * s, y + (a + b) * s / 2, x - b * s, y + b * s / 2, f[0]); quad(x - b * s, y + b * s / 2, x + (a - b) * s, y + (a + b) * s / 2, x + (a - b) * s, y + (a + b) * s / 2 + h * s, x - b * s, y + b * s / 2 + h * s, f[1]); quad(x + a * s, y + a * s / 2, x + (a - b) * s, y + (a + b) * s / 2, x + (a - b) * s, y + (a + b) * s / 2 + h * s, x + a * s, y + a * s / 2 + h * s, f[2]); };
    const cl = { day: ['#ffffff', '#e6f4fe', '#cbe7f9'], sunset: ['#ffe6d4', '#ffcdb3', '#f5ae96'], night: ['#3a4a80', '#2f3d6e', '#263360'] }[mode];
    const at = m.name === 'wide' ? [[0.08, 0.2], [0.93, 0.36], [0.05, 0.74], [0.9, 0.78], [0.3, 0.06]] : [[0.1, 0.16], [0.9, 0.24], [0.02, 0.52], [0.99, 0.6], [0.06, 0.9], [0.95, 0.93]];
    at.forEach(([a, b], i) => { const x = m.w * a, y = m.h * b; B(x - s * 4, y + s * 1.5, 4, 3, 1.6, cl); B(x, y - s, 6, 3, 2.6, cl); if (i % 2 === 0) B(x + s * 6, y + s * 3, 4, 2, 1.6, cl); });
    const cell = 10, rows = 5; c.fillStyle = '#0e1424';
    for (let j = 0; j < rows; j++) for (let i = 0; i * cell < m.w; i++) if (j === rows - 1 || rnd(i, j, 11) < Math.pow((j + 1) / rows, 1.6)) c.fillRect(i * cell, m.h - (rows - j) * cell, cell + 0.5, cell + 0.5);
  }
  root.PPTown = { draw, at, fit, modeAt };
})(typeof window !== 'undefined' ? window : globalThis);
