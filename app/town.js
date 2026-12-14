/* PokéPrice – la Home: un piccolo mondo a cubetti in assonometria, disegnato una volta sola su <canvas> (nessuna immagine, nessuna animazione).
   PPTown.draw(canvas, { w, h, k, cx, cy, mode }) disegna; PPTown.at(nome, misure) dà il punto sopra un edificio, per i cartelli. */
(function (root) {
  const N = 52, H = 40, G = 12; // lato, altezza massima, quota del prato (sotto c'è la roccia dell'isola)
  const V = new Array(N * N * H).fill(0), ix = (x, y, z) => (x * N + y) * H + z;
  const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < N && y < N && z < H;
  const get = (x, y, z) => (inside(x, y, z) ? V[ix(x, y, z)] : 0);
  const set = (x, y, z, c) => { if (inside(x, y, z)) V[ix(x, y, z)] = c; };
  const box = (x, y, z, w, d, h, c) => { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let k = 0; k < h; k++) set(x + i, y + j, z + k, typeof c === 'function' ? c(i, j, k) : c); };
  const rnd = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
  // '*' davanti = luce accesa (di notte non si scurisce), '+' = in evidenza (di notte si scurisce poco)
  const C = { grass: '#74c353', grass2: '#69b84a', path: '#ecd7a4', path2: '#e2ca92', water: '#49b4ee', water2: '#83d3f7', soil: '#a8703f', rock: '#8a7a78', rock2: '#746667',
    cream: '#fff4dc', grey: '#c9d1dc', dark: '#39415c', red: '#ee4b42', red2: '#c93832', blue: '#3f7fe0', blue2: '#2f63bd', white: '#ffffff', glass: '*#8fd8ff', lamp: '*#ffd75e',
    gold: '+#ffc928', trunk: '#8a5a35', pine: '#2f8f58', pine2: '#277d4c', leaf: '#4aa844', leaf2: '#3f983b', tall: '#3a9d4b', tall2: '#2d8a41', tall3: '#4fb457', teal: '#2bb6a3', teal2: '#22998a',
    yel: '+#ffd82e', yel2: '+#f3c417', brown: '#9a5b2c', black: '#2a2533', cheek: '+#f0523f', pur: '#7a56b8', pur2: '#6646a0', eye: '*#ff5d5d', pink: '#ff9cc0', fire: '#ff7043', bolt: '#ffcf2e', drop: '#4fb0f0', weed: '#66c46b' };

  const hill = (x, y) => (x < 17 && y < 17 ? 5 : 0);
  let built = null;
  function build(night) {
    if (built === night) return; built = night; V.fill(0);
    // isola: prato, terra e roccia che si stringe verso il basso
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
      const top = G + hill(x, y), e = Math.min(x, y, N - 1 - x, N - 1 - y), deep = Math.min(11, 3 + e * 0.75 + rnd(x >> 1, y >> 1) * 3);
      for (let z = Math.max(0, Math.round(G - deep)); z < top; z++) set(x, y, z, z === top - 1 ? (rnd(x >> 1, y >> 1, 2) > 0.5 ? C.grass : C.grass2) : z >= top - 3 ? C.soil : rnd(x >> 1, y >> 1, z >> 1) > 0.45 ? C.rock : C.rock2);
    }
    const road = (x, y, w, d) => box(x, y, G - 1, w, d, 1, (i, j) => (rnd(x + i, y + j, 5) > 0.8 ? C.path2 : C.path));
    road(7, 21, 22, 3); road(26, 17, 3, 28); road(7, 42, 22, 3); road(26, 36, 20, 3); road(26, 17, 15, 3); road(38, 14, 3, 5);
    // gradini verso la collina
    for (let s = 0; s < 5; s++) box(7, 17 + s, G, 3, 1, 4 - s, C.path2);
    // laghetto, ruscello e cascata che cade dal bordo
    const wat = (x, y, w, d) => box(x, y, G - 1, w, d, 1, 0) || box(x, y, G - 2, w, d, 1, (i, j) => (rnd(x + i, y + j, 9) > 0.86 ? C.water2 : C.water));
    wat(1, 24, 5, 6); wat(2, 23, 3, 1); wat(2, 30, 3, N - 30);
    for (let z = 2; z < G - 1; z++) box(2, N - 1, z, 3, 1, 1, (i) => ((z + i * 2) % 4 === 0 ? C.water2 : C.water));
    box(1, 42, G - 1, 5, 3, 1, C.brown); box(1, 42, G, 5, 1, 1, C.trunk); box(1, 44, G, 5, 1, 1, C.trunk); // ponticello

    // COLLEZIONE: il centro col tetto rosso
    { const x = 8, y = 29, w = 15, d = 11, z = G;
      box(x, y, z, w, d, 1, C.grey); box(x, y, z + 1, w, d, 7, C.cream);
      box(x - 1, y - 1, z + 8, w + 2, d + 2, 1, C.red2); box(x - 1, y - 1, z + 9, w + 2, d + 2, 1, C.red); box(x, y, z + 10, w, d, 1, C.red); box(x + 1, y + 1, z + 11, w - 2, d - 2, 1, C.red); box(x + 3, y + 3, z + 12, w - 6, d - 6, 1, C.red2);
      box(x + 6, y + d - 1, z, 3, 1, 5, C.glass); box(x + 1, y + d - 1, z + 3, 4, 1, 3, C.glass); box(x + 10, y + d - 1, z + 3, 4, 1, 3, C.glass);
      box(x + w - 1, y + 2, z + 3, 1, 3, 3, C.glass); box(x + w - 1, y + 6, z + 3, 1, 3, 3, C.glass);
      // insegna tonda sul fronte
      const B = ['..rrr..', '.rrrrr.', 'rrrrrrr', 'kkkwkkk', 'wwwwwww', '.wwwww.', '..www..']; box(x + 3, y + d, z + 7, 9, 1, 9, C.dark);
      B.forEach((r, k) => [...r].forEach((c, i) => c !== '.' && set(x + 4 + i, y + d, z + 14 - k, { k: C.dark, r: C.red, w: C.white }[c]))); }
    // SPESE: il mercato col tetto blu e la tenda a righe
    { const x = 35, y = 25, w = 13, d = 10, z = G;
      box(x, y, z, w, d, 1, C.grey); box(x, y, z + 1, w, d, 6, C.cream);
      box(x - 1, y - 1, z + 7, w + 2, d + 2, 1, C.blue2); box(x, y, z + 8, w, d, 2, C.blue); box(x + 2, y + 2, z + 10, w - 4, d - 4, 1, C.blue2);
      box(x, y + d, z + 5, w, 2, 1, (i) => (i % 4 < 2 ? C.white : C.blue)); box(x + 5, y + d - 1, z, 3, 1, 5, C.glass); box(x + 1, y + d - 1, z + 1, 3, 1, 4, C.glass); box(x + 9, y + d - 1, z + 1, 3, 1, 4, C.glass);
      box(x + w - 1, y + 2, z + 2, 1, 6, 3, C.glass);
      const D = ['..ggg..', '.gyyyg.', 'gyywyyg', 'gyywyyg', 'gyywyyg', '.gyyyg.', '..ggg..']; // moneta
      D.forEach((r, k) => [...r].forEach((c, i) => c !== '.' && box(x + 3 + i, y + 5, z + 17 - k, 1, 1, 1, { g: C.yel2, y: C.gold, w: C.white }[c])));
      box(x + w + 1, y + d - 1, z, 2, 2, 2, C.brown); set(x + w + 1, y + d, z + 2, C.red); set(x + w + 2, y + d, z + 2, C.gold); }
    // CERCA: l'osservatorio sulla collina
    { const cx = 8, cy = 8, z = G + 5;
      for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const r = Math.hypot(i, j);
        if (r < 6.3) { box(cx + i, cy + j, z, 1, 1, 1, C.grey); box(cx + i, cy + j, z + 1, 1, 1, 5, C.white); set(cx + i, cy + j, z + 6, C.teal2); }
        for (let k = 0; k < 7; k++) if (Math.hypot(i, j, k * 1.05) < 6.2) set(cx + i, cy + j, z + 7 + k, i === 0 && j > 0 ? C.dark : k % 3 === 2 ? C.teal2 : C.teal); }
      box(cx - 1, cy + 6, z, 3, 1, 4, C.glass); box(cx + 6, cy - 1, z + 2, 1, 3, 2, C.glass);
      for (let t = 0; t < 7; t++) box(cx, cy + 3 + t, z + 8 + (t >> 1), 1, 1, 2, t > 5 ? C.glass : C.gold); }
    // SET: la torre, un piano per ogni energia
    { const x = 36, y = 4, w = 8, d = 8; let z = G; box(x - 1, y - 1, z, w + 2, d + 2, 1, C.grey); z++;
      [C.pur, C.weed, C.drop, C.bolt, C.fire].forEach((c, f) => { box(x, y, z, w, d, 4, c); box(x + 1, y + d - 1, z + 1, 2, 1, 2, C.glass); box(x + 5, y + d - 1, z + 1, 2, 1, 2, C.glass); box(x + w - 1, y + 1, z + 1, 1, 2, 2, C.glass); box(x + w - 1, y + 5, z + 1, 1, 2, 2, C.glass); box(x - (f < 4 ? 1 : 0), y - (f < 4 ? 1 : 0), z + 4, w + (f < 4 ? 2 : 0), d + (f < 4 ? 2 : 0), 1, C.white); z += 5; });
      box(x + 3, y + d - 1, G + 1, 2, 1, 3, C.dark); }
    // SCANNER: l'erba alta, con chi ti aspetta dentro
    for (let x = 27; x < 51; x++) for (let y = 41; y < 51; y++) { const n = 1 + Math.floor(rnd(x, y, 3) * 3.4); if (rnd(x, y, 8) > 0.12) box(x, y, G, 1, 1, n, (i, j, k) => (k === n - 1 ? C.tall3 : rnd(x, y, 4) > 0.5 ? C.tall : C.tall2)); }
    { const x = 33, y = 42, z = G; box(x - 1, y - 1, z, 9, 8, 4, 0); // creatura gialla
      box(x, y, z, 7, 5, 7, C.yel); box(x + 1, y, z + 3, 5, 1, 1, C.brown); box(x - 1, y + 2, z + 4, 1, 2, 2, C.yel2); box(x + 7, y + 2, z + 4, 1, 2, 2, C.yel2); box(x + 1, y + 4, z, 2, 2, 1, C.yel2); box(x + 4, y + 4, z, 2, 2, 1, C.yel2);
      box(x - 1, y - 1, z + 7, 9, 7, 7, C.yel); [[x - 1, y - 1], [x + 7, y - 1], [x - 1, y + 5], [x + 7, y + 5]].forEach(([a, b]) => { set(a, b, z + 7, 0); set(a, b, z + 13, 0); });
      box(x, y + 1, z + 14, 2, 2, 4, C.yel); box(x - 1, y + 1, z + 17, 2, 2, 3, C.black); box(x + 5, y + 1, z + 14, 2, 2, 4, C.yel); box(x + 6, y + 1, z + 17, 2, 2, 3, C.black);
      const fy = y + 5; box(x + 1, fy, z + 10, 1, 1, 2, C.black); box(x + 5, fy, z + 10, 1, 1, 2, C.black); set(x + 1, fy, z + 11, C.white); set(x + 5, fy, z + 11, C.white); set(x + 3, fy, z + 10, C.black); box(x + 2, fy, z + 8, 3, 1, 1, C.black); set(x + 3, fy, z + 8, C.cheek); box(x - 1, fy, z + 8, 2, 1, 2, C.cheek); box(x + 6, fy, z + 8, 2, 1, 2, C.cheek); box(x + 7, y + 4, z + 8, 1, 2, 2, C.cheek);
      for (let i = 0; i < 9; i++) for (let j = 5; j < 8; j++) if (rnd(x + i, y + j, 6) > 0.3) box(x - 1 + i, y + j, z, 1, 1, 1 + Math.floor(rnd(i, j, 7) * 3), C.tall3); }
    // alberi, fiori, lampioni
    const pine = (x, y, h = 0) => { const z = G + hill(x, y); box(x, y, z, 2, 2, 2, C.trunk); for (let k = 0; k < 4 + h; k++) { const r = Math.max(0, 2 - (k >> 1) - (h ? 0 : 0)) + (k % 2 ? 0 : 1) * (k < 4 + h - 1 ? 1 : 0); box(x - r, y - r, z + 2 + k * 2, 2 + r * 2, 2 + r * 2, 2, k % 2 ? C.pine2 : C.pine); } };
    const tree = (x, y, c = C.leaf, c2 = C.leaf2) => { box(x + 1, y + 1, G, 2, 2, 3, C.trunk); box(x, y, G + 3, 4, 4, 4, c); box(x - 1, y, G + 4, 6, 4, 2, c2); box(x, y - 1, G + 4, 4, 6, 2, c2); box(x + 1, y + 1, G + 7, 2, 2, 1, c); };
    pine(21, 3, 1); pine(27, 2); pine(31, 6, 1); pine(49, 3); pine(48, 12, 1); pine(25, 10); pine(3, 18); pine(14, 2);
    tree(46, 18); tree(20, 12, C.pink, '#f786b0'); tree(31, 11); tree(8, 46, C.pink, '#f786b0'); tree(22, 47); tree(31, 29);
    [[30, 21], [34, 22], [19, 26], [12, 25], [33, 33], [23, 33], [7, 40], [20, 18], [44, 22], [13, 49], [22, 45], [50, 24], [50, 31]].forEach(([x, y], i) => { set(x, y, G, C.leaf2); set(x, y, G + 1, [C.red, C.gold, C.white, C.pink][i % 4]); });
    [[25, 25], [29, 40], [24, 40]].forEach(([x, y]) => { box(x, y, G, 1, 1, 5, C.dark); set(x, y, G + 5, C.lamp); });
    // di notte compare un fantasmino vicino alla torre
    if (night) { const x = 30, y = 15, z = G + 1; box(x, y, z, 6, 5, 6, C.pur); box(x, y, z + 6, 1, 2, 2, C.pur2); box(x + 5, y, z + 6, 1, 2, 2, C.pur2); box(x + 1, y + 4, z + 3, 1, 1, 2, C.eye); box(x + 4, y + 4, z + 3, 1, 1, 2, C.eye); box(x + 1, y + 4, z + 1, 4, 1, 1, C.white); }
  }

  const ANCHOR = { coll: [15, 35, G + 14], spese: [42, 30, G + 19], search: [8, 8, G + 19], sets: [40, 8, G + 27], scan: [43, 50, G + 1] };
  // ambiente: colore della luce, dell'ombra e quanto sono accese le finestre
  const MODES = { day: { l: [1, 1, 1], s: [0.62, 0.68, 0.86] }, sunset: { l: [1.04, 0.86, 0.76], s: [0.6, 0.5, 0.72] }, night: { l: [0.64, 0.7, 1], s: [0.36, 0.42, 0.72] } };
  const modeAt = (h) => (h >= 7 && h < 17 ? 'day' : (h >= 17 && h < 20) || h === 6 ? 'sunset' : 'night');
  // misure: k = mezza larghezza di un cubetto. maxH = altezza disponibile, wide = quanto l'isola può uscire ai lati, x = centro (0-1), sky = spazio sopra
  const fit = (w, maxH, { wide = 1.1, x = 0.5, sky = 42, foot = 30 } = {}) => { const k = Math.min((w * wide) / (2 * N), (maxH - sky - foot) / 78); return { w, h: Math.round(sky + 78 * k + foot), k, cx: w * x, cy: sky + 14 * k }; };
  const proj = (m, x, y, z) => [m.cx + (x - y) * m.k, m.cy + (x + y) * m.k * 0.5 - (z - G) * m.k * 1.12];
  const at = (name, m) => proj(m, ...ANCHOR[name]);

  function draw(cv, m, mode = 'day') {
    build(mode === 'night');
    const dpr = Math.min(3, root.devicePixelRatio || 1); cv.width = Math.round(m.w * dpr); cv.height = Math.round(m.h * dpr);
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineWidth = 0.5; c.lineJoin = 'round';
    const L = MODES[mode] || MODES.day, rgb = {}, k = m.k, kz = k * 1.12;
    const col = (s, f, lit, x, y, z) => { const on = s[0] === '*', up = s[0] === '+', hex = on || up ? s.slice(1) : s; const b = rgb[hex] || (rgb[hex] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
      if (on && mode !== 'day') return hex === '#8fd8ff' ? '#ffe08a' : hex;
      const v = f * (0.975 + rnd(x, y, z) * 0.05), w = lit ? L.l : L.s, t = up && mode !== 'day' ? w.map((q) => q * 0.4 + 0.58) : w; return `rgb(${b.map((q, i) => Math.min(255, Math.round(q * v * t[i]))).join()})`; };
    const sun = (x, y, z) => { for (let t = 1; t < 26; t++) { const a = Math.round(x - t * 0.62), b = Math.round(y + t * 0.3), e = z + t; if (e >= H || a < 0 || b >= N) return true; if (get(a, b, e)) return false; } return true; };
    const quad = (p, fill) => { c.fillStyle = fill; c.strokeStyle = fill; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.lineTo(p[4], p[5]); c.lineTo(p[6], p[7]); c.closePath(); c.fill(); c.stroke(); };
    // cielo: nuvole a cubetti (di notte stelle) e in basso quadretti che sfumano nel colore della pagina
    const block = (px, py, a, b, h, cs) => { const q = k * 1.5; quad([px, py, px + a * q, py + a * q / 2, px + (a - b) * q, py + (a + b) * q / 2, px - b * q, py + b * q / 2], cs[0]);
      quad([px - b * q, py + b * q / 2, px + (a - b) * q, py + (a + b) * q / 2, px + (a - b) * q, py + (a + b) * q / 2 + h * q, px - b * q, py + b * q / 2 + h * q], cs[1]);
      quad([px + a * q, py + a * q / 2, px + (a - b) * q, py + (a + b) * q / 2, px + (a - b) * q, py + (a + b) * q / 2 + h * q, px + a * q, py + a * q / 2 + h * q], cs[2]); };
    if (mode === 'night') for (let i = 0; i < 46; i++) { const q = rnd(i, 3) > 0.7 ? 3 : 2; c.fillStyle = rnd(i, 4) > 0.5 ? '#ffffff' : '#9fb4ea'; c.fillRect(Math.round(rnd(i, 1) * m.w), Math.round(rnd(i, 2) * m.h * 0.8), q, q); }
    const cl = { day: ['#ffffff', '#e3f3fd', '#c6e4f7'], sunset: ['#ffe3cf', '#ffc9ad', '#f3a98f'], night: ['#36457a', '#2c3968', '#243059'] }[mode];
    (m.clouds || [[0.1, 0.12], [0.86, 0.07], [0.04, 0.8], [0.93, 0.86]]).forEach(([a, b], i) => { const x = m.w * a, y = m.h * b; block(x - k * 5, y + k * 2, 5, 3, 2, cl); block(x, y, 7, 4, 3, cl); if (i % 2 === 0) block(x + k * 8, y + k * 5, 4, 3, 2, cl); });
    const cell = 10, rows = 7; c.fillStyle = m.page || '#0e1424';
    for (let j = 0; j < rows; j++) for (let i = 0; i * cell < m.w; i++) if (j === rows - 1 || rnd(i, j, 11) < Math.pow((j + 1) / rows, 1.5)) c.fillRect(i * cell, m.h - (rows - j) * cell, cell + 0.5, cell + 0.5);
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < H; z++) {
      const s = V[ix(x, y, z)]; if (!s) continue;
      const t = !get(x, y, z + 1), r = !get(x + 1, y, z), l = !get(x, y + 1, z); if (!t && !r && !l) continue;
      const [sx, sy] = proj(m, x, y, z + 1);
      if (l) { const ao = (get(x, y + 1, z - 1) ? 0.9 : 1) * (get(x, y + 1, z + 1) ? 0.86 : 1); quad([sx - k, sy + k / 2, sx, sy + k, sx, sy + k + kz, sx - k, sy + k / 2 + kz], col(s, 0.9 * ao, sun(x, y + 1, z), x, y, z)); }
      if (r) { const ao = (get(x + 1, y, z - 1) ? 0.9 : 1) * (get(x + 1, y, z + 1) ? 0.86 : 1); quad([sx + k, sy + k / 2, sx, sy + k, sx, sy + k + kz, sx + k, sy + k / 2 + kz], col(s, 0.74 * ao, true, x, y, z)); }
      if (t) { const n = (get(x - 1, y, z + 1) ? 1 : 0) + (get(x + 1, y, z + 1) ? 1 : 0) + (get(x, y - 1, z + 1) ? 1 : 0) + (get(x, y + 1, z + 1) ? 1 : 0); quad([sx, sy, sx + k, sy + k / 2, sx, sy + k, sx - k, sy + k / 2], col(s, 1.04 - n * 0.06, sun(x, y, z), x, y, z)); }
    }
  }
  root.PPTown = { draw, at, fit, modeAt };
})(typeof window !== 'undefined' ? window : globalThis);
