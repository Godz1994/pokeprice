#!/usr/bin/env node
'use strict';
/*
 * Verifica con la rete vera i dati scritti a mano in lib.js
 * (EXTRA_CARDS, CC30, PTCG_SET, CEL25CC, loghi, LIMITLESS, copertura immagini).
 *
 * Uso:
 *   node tools/verifica-carte.js
 *   node tools/verifica-carte.js --solo=1,2,5 --out=docs/verifica-carte.md
 */

const fs = require('node:fs');
const path = require('node:path');
const PP = require('../app/lib.js');

const TCGDEX = 'https://api.tcgdex.net/v2/en';
const PTCGIO = 'https://api.pokemontcg.io/v2';
const MAX_CONCURRENT = 8;   // richieste di rete contemporanee
const TIMEOUT_MS = 20000;   // timeout per singola richiesta
const RETRIES = 2;          // nuovi tentativi in caso di errore di rete
const HEAD_FALLBACK = new Set([400, 403, 405, 501]); // server che rifiutano HEAD

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- coda: al massimo 8 richieste contemporanee ---------- */
let active = 0;
const waiting = [];

function limit(task) {
  return new Promise((resolve, reject) => {
    const start = () => {
      active += 1;
      Promise.resolve()
        .then(task)
        .then(resolve, reject)
        .finally(() => {
          active -= 1;
          const next = waiting.shift();
          if (next) next();
        });
    };
    if (active < MAX_CONCURRENT) start();
    else waiting.push(start);
  });
}

/* ---------- GET JSON (timeout + 2 tentativi di rete; 5xx/429 più pazienti) ---------- */
async function getJson(url) {
  return limit(async () => {
    let netTries = 0, serverTries = 0;
    while (true) {
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
      try {
        const res = await fetch(url, { signal: ac.signal, redirect: 'follow', headers: { accept: 'application/json' } });
        clearTimeout(timer);
        if (!res.ok) {
          const err = new Error(`HTTP ${res.status} per ${url}`);
          err.status = res.status;
          throw err;
        }
        return await res.json();
      } catch (e) {
        clearTimeout(timer);
        const status = e && typeof e.status === 'number' ? e.status : 0;
        if (status >= 500 || status === 429) {
          // Il server risponde ma è instabile: qualche tentativo in più.
          serverTries += 1;
          if (serverTries > 5) throw e;
          await sleep(1000 * serverTries);
        } else if (status) {
          throw e; // 4xx: inutile ritentare
        } else {
          // Errore di rete: massimo 2 nuovi tentativi.
          netTries += 1;
          if (netTries > RETRIES) throw e;
          await sleep(400 * netTries);
        }
      }
    }
  });
}

/* ---------- immagine: HEAD, poi GET con Range se HEAD è rifiutata ---------- */
const imageCache = new Map();
// Scrydex e pokemontcg.io rispondono 200 con un'immagine generica al posto dell'errore:
// per loro si scarica l'immagine e si guarda la misura (stessa regola dell'app, PP.isPlaceholderImg).
// Per Scrydex l'ETag del retro della carta inizia sempre così (verificato il 06/12/2026).
const SCRYDEX_BACK_ETAG = 'cfl2loWl84E8tUjrC-Q-I0D0Jh';
const realButLooksPlaceholder = [];

function pngJpegSize(b) {
  if (b.length > 24 && b[0] === 0x89) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      const m = b[i + 1], len = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + len;
    }
  }
  return [0, 0];
}

function imageOk(url) {
  if (!url) return Promise.resolve(false);
  if (imageCache.has(url)) return imageCache.get(url);
  const generic = /images\.(scrydex\.com\/pokemon\/[^/]+\/(medium|large|small)$|pokemontcg\.io\/)/.test(url);
  const p = !generic ? imageHeadOk(url) : limit(async () => {
    for (let attempt = 0; attempt <= RETRIES; attempt++) {
      if (attempt) await sleep(300 * attempt);
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
      try {
        const res = await fetch(url, { signal: ac.signal, redirect: 'follow' });
        const b = Buffer.from(await res.arrayBuffer());
        clearTimeout(timer);
        if (res.status !== 200) return false;
        const [w, h] = pngJpegSize(b);
        const etag = String(res.headers.get('etag') || '').replace(/^W\//, '').replace(/"/g, '');
        const back = url.includes('scrydex') && etag.startsWith(SCRYDEX_BACK_ETAG);
        const ph = PP.isPlaceholderImg(url, w, h);
        if (ph && !back && url.includes('scrydex')) realButLooksPlaceholder.push(`${url} (${w}x${h})`);
        return !ph && !back;
      } catch {
        clearTimeout(timer);
        if (attempt === RETRIES) return false;
      }
    }
    return false;
  });
  imageCache.set(url, p);
  return p;
}

function imageHeadOk(url) {
  return limit(async () => {
    for (let attempt = 0; attempt <= RETRIES; attempt++) {
      if (attempt) await sleep(300 * attempt);
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
      try {
        let res = await fetch(url, { method: 'HEAD', signal: ac.signal, redirect: 'follow' });
        if (HEAD_FALLBACK.has(res.status)) {
          res = await fetch(url, { method: 'GET', signal: ac.signal, redirect: 'follow', headers: { range: 'bytes=0-0' } });
        }
        clearTimeout(timer);
        try { await res.arrayBuffer(); } catch { /* corpo non necessario */ }
        return res.status === 200 || res.status === 206;
      } catch {
        clearTimeout(timer);
        if (attempt === RETRIES) return false;
      }
    }
    return false;
  });
}

/* ---------- cache dei set già scaricati ---------- */
const setCache = new Map();

function getSet(id) {
  if (!setCache.has(id)) {
    const p = getJson(`${TCGDEX}/sets/${encodeURIComponent(id)}`);
    setCache.set(id, p);
    p.catch(() => setCache.delete(id)); // un errore non resta in cache
  }
  return setCache.get(id);
}

let listPromise = null;

function getSetsList() {
  if (!listPromise) {
    listPromise = getJson(`${TCGDEX}/sets`);
    listPromise.catch(() => { listPromise = null; });
  }
  return listPromise;
}

async function getCardOrNull(id) {
  try {
    return await getJson(`${TCGDEX}/cards/${encodeURIComponent(id)}`);
  } catch (e) {
    if (e && e.status === 404) return null;
    throw e;
  }
}

async function getPokemonTcgCards(setId, select = 'id,number,name') {
  const url = `${PTCGIO}/cards?q=set.id:${encodeURIComponent(setId)}&pageSize=250&select=${select}`;
  const j = await getJson(url);
  return (j && j.data) || [];
}

/* ---------- utilità ---------- */
// Nome confrontabile: minuscolo, senza accenti, senza caratteri non alfanumerici.
function normName(s) {
  return String(s ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

// Numero senza zeri iniziali (2 == 02).
function bareNum(v) {
  return String(v ?? '').replace(/^0+(?=\d)/, '');
}

const sameNumber = (a, b) => bareNum(a) === bareNum(b);
const firstLimitless = (urls) => (urls || []).find((u) => u.includes('limitlesstcg')) || '';

/* ---------- righe del rapporto ---------- */
const rows = [];
const notes = new Map();

function adder(n, nome) {
  return (chiave, esito, dettaglio) => rows.push({ n, nome, chiave, esito, dettaglio });
}

/* ---------- 1. EXTRA_CARDS ---------- */
async function checkExtraCards(add) {
  for (const [setId, list] of Object.entries(PP.EXTRA_CARDS)) {
    for (const [localId, savedName] of list) {
      const id = `${setId}-${localId}`;

      // La carta esiste ora in TCGdex?
      let tcg = null;
      try {
        tcg = await getCardOrNull(id);
      } catch (e) {
        add(id, 'ERRORE', `TCGdex non raggiungibile: ${e.message}`);
        continue;
      }
      if (tcg) {
        add(id, 'avviso', `TCGdex ora ha la carta "${tcg.name}": togliere ${savedName} da EXTRA_CARDS`);
      } else {
        add(id, 'ok', 'assente in TCGdex, come previsto');
      }

      // Immagine Limitless costruita da lib.js
      const url = firstLimitless(PP.imgCandidates({ id }, 'low', 'en'));
      if (!url) {
        add(`${id} immagine`, 'ERRORE', 'nessun indirizzo Limitless generato');
      } else {
        const ok = await imageOk(url);
        add(`${id} immagine`, ok ? 'ok' : 'ERRORE', ok ? url : `immagine Limitless mancante: ${url}`);
      }
    }
  }
}

/* ---------- 2. CC30 ---------- */
async function checkCC30(add) {
  let set;
  try {
    set = await getSet('30th-c');
  } catch (e) {
    add('30th-c', 'ERRORE', `set TCGdex non disponibile: ${e.message}`);
    return;
  }
  for (const card of set.cards || []) {
    const printed = PP.CC30[card.localId] || card.localId;
    const url = firstLimitless(PP.imgCandidates(card, 'low', 'en'));
    if (!url) {
      add(card.id, 'ERRORE', `"${card.name}" (${printed}): nessun indirizzo Limitless generato`);
      continue;
    }
    const ok = await imageOk(url);
    add(card.id, ok ? 'ok' : 'ERRORE',
      ok ? `"${card.name}" (${printed}): ${url}` : `"${card.name}" (${printed}): immagine mancante ${url}`);
  }
}

/* ---------- 3. PTCG_SET ---------- */
async function checkPtcgSet(add) {
  for (const [tcgId, ptcgId] of Object.entries(PP.PTCG_SET)) {
    const coppia = `${tcgId} -> ${ptcgId}`;
    let tset, pcards;
    try {
      [tset, pcards] = await Promise.all([getSet(tcgId), getPokemonTcgCards(ptcgId)]);
    } catch (e) {
      add(coppia, 'ERRORE', `download fallito: ${e.message}`);
      continue;
    }
    for (const card of tset.cards || []) {
      const match = pcards.find((p) => sameNumber(p.number, card.localId));
      if (!match) {
        add(`${tcgId} ${card.localId}`, 'ERRORE', `numero assente in pokemontcg.io ${ptcgId}`);
      } else if (normName(match.name) !== normName(card.name)) {
        add(`${tcgId} ${card.localId}`, 'ERRORE',
          `nome diverso: TCGdex "${card.name}" vs pokemontcg.io "${match.name}"`);
      } else {
        add(`${tcgId} ${card.localId}`, 'ok', `"${card.name}"`);
      }
    }
  }
}

/* ---------- 4. CEL25CC ---------- */
async function checkCel25cc(add) {
  let tset, pcards;
  try {
    // Per cel25c servono le immagini: l'API tronca il numero ("15" invece di "15_A"/"15_B"…).
    [tset, pcards] = await Promise.all([getSet('cel25cc'), getPokemonTcgCards('cel25c', 'id,number,name,images')]);
  } catch (e) {
    add('cel25cc', 'ERRORE', `download fallito: ${e.message}`);
    return;
  }
  const tc = new Map((tset.cards || []).map((c) => [c.localId, c]));
  // Numero stampato ricavato dal nome del file immagine (es. .../15_B.png -> 15_B).
  const numFromImage = (p) => {
    const u = p && p.images && p.images.small;
    const m = u && String(u).match(/([^/]+)\.png$/);
    return m ? m[1] : '';
  };
  for (const [cc, numero] of Object.entries(PP.CEL25CC)) {
    const tcard = tc.get(cc);
    const pcard = pcards.find((p) => p.id === `cel25c-${numero}`)
      || pcards.find((p) => numFromImage(p) === numero)
      || pcards.find((p) => sameNumber(p.number, numero));
    if (!tcard) {
      add(cc, 'ERRORE', `carta ${cc} assente in TCGdex cel25cc`);
    } else if (!pcard) {
      add(cc, 'ERRORE', `numero ${numero} assente in pokemontcg.io cel25c`);
    } else if (normName(tcard.name) !== normName(pcard.name)) {
      add(cc, 'ERRORE',
        `nome diverso: TCGdex "${tcard.name}" vs pokemontcg.io "${pcard.name}" (${pcard.id})`);
    } else {
      add(cc, 'ok', `"${tcard.name}" -> ${pcard.id}`);
    }
  }
}

/* ---------- 5. Loghi ---------- */
async function checkLogos(add) {
  const sets = await getSetsList();
  const ids = new Set(sets.map((s) => s.id));

  const voci = [
    ...Object.entries(PP.LOGO_PTCG).map(([k, v]) => ({ tipo: 'LOGO_PTCG', k, url: `https://images.pokemontcg.io/${v}/logo.png` })),
    ...Object.entries(PP.LOGO_SCRYDEX).map(([k, v]) => ({ tipo: 'LOGO_SCRYDEX', k, url: `https://images.scrydex.com/pokemon/${v}-logo/logo` })),
    ...Object.entries(PP.LOGO_EXTRA).map(([k, v]) => ({ tipo: 'LOGO_EXTRA', k, url: v })),
  ];

  await Promise.all(voci.map(async ({ tipo, k, url }) => {
    // La chiave deve essere un set presente nella lista TCGdex
    if (ids.has(k)) add(`${tipo}:${k} (set)`, 'ok', 'set presente in TCGdex');
    else add(`${tipo}:${k} (set)`, 'avviso', 'la chiave non è un set della lista TCGdex');

    const ok = await imageOk(url);
    add(`${tipo}:${k}`, ok ? 'ok' : 'ERRORE', ok ? url : `logo mancante: ${url}`);
  }));
}

/* ---------- 6. LIMITLESS ---------- */
async function checkLimitless(add) {
  for (const setId of Object.keys(PP.LIMITLESS)) {
    let set;
    try {
      set = await getSet(setId);
    } catch (e) {
      add(setId, 'ERRORE', `set TCGdex non disponibile: ${e.message}`);
      continue;
    }
    const cards = set.cards || [];
    const scelte = new Map();
    const pick = (c) => { if (c) scelte.set(c.id, c); };
    cards.slice(0, 5).forEach(pick);
    cards.slice(-5).forEach(pick);
    for (let i = 0; i < 5 && cards.length; i++) pick(cards[Math.floor(Math.random() * cards.length)]);

    for (const card of scelte.values()) {
      const url = firstLimitless(PP.imgCandidates(card, 'low', 'en'));
      const chiave = `${setId} ${card.localId}`;
      if (!url) {
        add(chiave, 'ERRORE', `"${card.name}": nessun indirizzo Limitless generato`);
        continue;
      }
      const ok = await imageOk(url);
      add(chiave, ok ? 'ok' : 'ERRORE',
        ok ? `"${card.name}": ${url}` : `"${card.name}": immagine mancante ${url}`);
    }
  }
}

/* ---------- 7. Copertura immagini di tutte le carte ---------- */
async function checkImageCoverage(add) {
  const sets = await getSetsList();
  let total = 0;
  let withImage = 0;

  for (let i = 0; i < sets.length; i++) {
    const s = sets[i];
    let set;
    try {
      set = await getSet(s.id);
    } catch (e) {
      add(s.id, 'ERRORE', `set non scaricabile: ${e.message}`);
      continue;
    }
    const senza = (set.cards || []).filter((c) => !c.image);
    total += (set.cards || []).length;
    withImage += (set.cards || []).length - senza.length;

    await Promise.all(senza.map(async (card) => {
      const urls = PP.imgCandidates(card, 'low', 'en');
      let found = null;
      for (const url of urls) {
        if (await imageOk(url)) { found = url; break; }
      }
      if (found) add(card.id, 'ok', `immagine trovata: ${found}`);
      else add(card.id, 'ERRORE', `nessuna immagine per "${card.name}" (provati ${urls.length} indirizzi)`);
    }));

    if ((i + 1) % 20 === 0 || i === sets.length - 1) {
      console.log(`  ... ${i + 1}/${sets.length} set`);
    }
  }

  const senza = total - withImage;
  notes.set(7, `Carte totali esaminate: **${total}**. Con \`image\` TCGdex: **${withImage}**. ` +
    `Senza \`image\`: **${senza}** (tutte verificate).`);
}

/* ---------- 8. Set senza logo ---------- */
async function checkMissingLogos(add) {
  const sets = await getSetsList();
  for (const s of sets) {
    if (s.logo) continue;
    const cands = PP.logoCandidates(s);
    if (!cands.length) {
      add(s.id, 'avviso', 'nessun logo disponibile (logoCandidates vuoto)');
      continue;
    }
    let found = null;
    for (const url of cands) {
      if (await imageOk(url)) { found = url; break; }
    }
    if (found) add(s.id, 'ok', found);
    else add(s.id, 'ERRORE', `nessuno dei ${cands.length} loghi esiste`);
  }
}

/* ---------- registro dei controlli ---------- */
const CHECKS = [
  { n: 1, nome: 'EXTRA_CARDS', run: checkExtraCards },
  { n: 2, nome: 'CC30', run: checkCC30 },
  { n: 3, nome: 'PTCG_SET', run: checkPtcgSet },
  { n: 4, nome: 'CEL25CC', run: checkCel25cc },
  { n: 5, nome: 'Loghi', run: checkLogos },
  { n: 6, nome: 'LIMITLESS', run: checkLimitless },
  { n: 7, nome: 'Copertura immagini', run: checkImageCoverage },
  { n: 8, nome: 'Set senza logo', run: checkMissingLogos },
];

/* ---------- argomenti ---------- */
function expandEnv(s) {
  return String(s).replace(/%([A-Za-z_][A-Za-z0-9_]*)%/g, (m, k) => process.env[k] || m);
}

function parseArgs(argv) {
  const out = {
    solo: null,
    out: path.join(__dirname, '..', 'docs', 'verifica-carte.md'),
  };
  for (const a of argv.slice(2)) {
    const mSolo = a.match(/^--solo=(.*)$/);
    const mOut = a.match(/^--out=(.*)$/);
    if (mSolo) {
      out.solo = new Set(mSolo[1].split(',').map((x) => Number(x.trim())).filter((n) => Number.isInteger(n)));
    } else if (mOut) {
      out.out = path.resolve(expandEnv(mOut[1]));
    }
  }
  return out;
}

/* ---------- rapporto ---------- */
function pad2(n) { return String(n).padStart(2, '0'); }

function nowLabel() {
  const d = new Date();
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

const md = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

function countsOf(n) {
  const rr = rows.filter((r) => r.n === n);
  return {
    ok: rr.filter((r) => r.esito === 'ok').length,
    avvisi: rr.filter((r) => r.esito === 'avviso').length,
    errori: rr.filter((r) => r.esito === 'ERRORE').length,
  };
}

function buildReport(selected, when) {
  const L = [];
  L.push('# Verifica carte');
  L.push('');
  L.push(`Rapporto generato il ${when}.`);
  L.push('');
  L.push('Dati controllati con TCGdex, pokemontcg.io, Limitless e Scrydex.');
  L.push('');

  for (const c of selected) {
    const x = countsOf(c.n);
    L.push(`## ${c.n}. ${c.nome}`);
    L.push('');
    L.push(`- ok: ${x.ok}`);
    L.push(`- avvisi: ${x.avvisi}`);
    L.push(`- errori: ${x.errori}`);
    if (notes.has(c.n)) {
      L.push('');
      L.push(notes.get(c.n));
    }
    L.push('');
  }

  if (realButLooksPlaceholder.length) {
    L.push('## Immagini Scrydex vere scartate dall\'app');
    L.push('');
    L.push('Hanno la stessa misura del retro generico, quindi l\'app le salta (la carta resta senza immagine o usa la riserva dopo):');
    L.push('');
    for (const u of realButLooksPlaceholder) L.push(`- ${u}`);
    L.push('');
  }

  const bad = rows
    .filter((r) => r.esito !== 'ok')
    .sort((a, b) => a.n - b.n || String(a.chiave).localeCompare(String(b.chiave), 'it'));

  L.push('## Avvisi ed errori');
  L.push('');
  if (!bad.length) {
    L.push('Nessun avviso o errore.');
  } else {
    L.push('| Controllo | Chiave | Esito | Dettaglio |');
    L.push('| --- | --- | --- | --- |');
    for (const r of bad) {
      L.push(`| ${r.n}. ${md(r.nome)} | ${md(r.chiave)} | ${r.esito} | ${md(r.dettaglio)} |`);
    }
  }
  L.push('');
  return L.join('\n');
}

/* ---------- main ---------- */
async function main() {
  const args = parseArgs(process.argv);
  const selected = CHECKS.filter((c) => !args.solo || args.solo.has(c.n));

  if (!selected.length) {
    console.error('Nessun controllo selezionato con --solo.');
    process.exit(2);
  }

  for (const c of selected) {
    console.log(`Controllo ${c.n}: ${c.nome}...`);
    const t0 = Date.now();
    try {
      await c.run(adder(c.n, c.nome));
    } catch (e) {
      // Un errore imprevisto non blocca gli altri controlli
      adder(c.n, c.nome)('controllo', 'ERRORE', `errore imprevisto: ${e.message}`);
    }
    console.log(`  completato in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }

  const when = nowLabel();
  const report = buildReport(selected, when);
  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  fs.writeFileSync(args.out, report, 'utf8');

  console.log('');
  console.log('=== Riepilogo ===');
  let totOk = 0, totAv = 0, totEr = 0;
  for (const c of selected) {
    const x = countsOf(c.n);
    totOk += x.ok; totAv += x.avvisi; totEr += x.errori;
    console.log(`${c.n}. ${c.nome}: ${x.ok} ok, ${x.avvisi} avvisi, ${x.errori} errori`);
  }
  console.log(`Totale: ${totOk} ok, ${totAv} avvisi, ${totEr} errori`);
  console.log(`Rapporto scritto in ${args.out}`);

  process.exit(totEr ? 1 : 0);
}

main();
