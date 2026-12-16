/* PokéPrice v27 – UI. Dati: TCGdex (nessuna chiave). Prezzi: Cardmarket (EUR) e TCGplayer (USD). */
(function () {
  const P = PP;
  const { pickCM, cmVariants, editionRows, slimEditions, tpLabel, pickTCP, pct, sparkPoints, totalValue, completion, setStats, ownedBySet, movers,
    fmtEUR, fmtUSD, fmtPct, missingText, missingCSV, parseQuery, fold, sameNum, toCode, parseBackup, mergeImport,
    parseCollector, numPart, PROMO_SET, nameScore, guessName, CONDITIONS, condOf, condLabel, condEstimate, cardmarketUrl, imgCandidates, extraCard, printedNum, mergeSetList, mergeSetCards, logoCandidates, isPlaceholderImg, skeleton, scanProgress, sheetDrag, variantQty, setVariantQty, variantList, variantLabel, variantText, entryValue, parseEUR, wishTarget, wishAlerts, dayNum, dayLabel, pushPricePoint, priceHistory, prunePriceHist, scanLogGroups, scanLogRemove, scanUndoEntry, liveFrame, skewAngle, deskewDeg, scanKey, scanVote, scanSure, liveStrips, localContrast, artScore, artPick, parseLoose, nameTries, browserName, camHelp, daysSince, backupAgo, isIOS, safetyNudge, pricesAge, shortDay, NUDGE_SNOOZE_DAYS, searchPlan, setIdOf, matchCardNum, rankCandidates, SEARCH_SORTS, searchRows, collStats, buyOf, entryGain, collGain, COLL_SORTS, collRows, collSets, fitText, parseAmount, cleanSale, cleanSales, saleGain, takeCopies, giveBack, spendTotals, salesRows, salesCSV } = P;
  const API = 'https://api.tcgdex.net/v2';
  const APP_V = 'v40'; // uguale a CACHE in sw.js (controllato dai test)
  const TTL = 6 * 3600 * 1000; // i prezzi Cardmarket cambiano ~1 volta al giorno
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  };

  let lang = store.get('pp_lang', 'en');
  let tab = 'home';
  let coll = store.get('pp_coll', {});      // id -> {qty, name, image, setName}
  let wish = store.get('pp_wish', {});      // id -> {name, image, setName, target?} (target = soglia avviso in €)
  let sales = cleanSales(store.get('pp_sales', [])); // v37: vendite [{k,id,name,qty,cost,price,day,back?}], importi per copia in €
  let hist = store.get('pp_hist', {});      // YYYY-MM-DD -> valore totale
  let cards = store.get('pp_cards', {});    // cache carte con prezzi
  let phist = store.get('pp_phist', {});   // v20: id -> [[giorno, centesimi]] storico prezzi delle carte tue (solo su questo dispositivo)
  const mem = new Map();
  let nav = 0; // token per ignorare risposte vecchie
  // v25: se il salvataggio fallisce (memoria piena, navigazione privata) lo si dice, invece di perdere i dati in silenzio.
  let saveBroken = false;
  function persist(k, v) {
    if (!store.set(k, v)) {
      try { localStorage.removeItem('pp_cards'); } catch {} // la cache dei prezzi si può riscaricare: libera spazio e riprova
      Object.keys(cards).filter((i) => !coll[i] && !wish[i]).forEach((i) => delete cards[i]); // v30: anche in memoria, o il prossimo salvataggio della cache la riempie di nuovo
      if (!store.set(k, v)) { if (!saveBroken) { saveBroken = true; drawSaveBar(); setTimeout(() => toast('Non riesco a salvare: scarica subito un backup'), 0); } return false; }
    }
    if (saveBroken) { saveBroken = false; drawSaveBar(); }
    return true;
  }
  const saveColl = () => persist('pp_coll', coll);
  const saveWish = () => persist('pp_wish', wish);
  const saveSales = () => persist('pp_sales', sales);

  /* ---------- utilità ---------- */
  let toastT;
  // v38: act = { label, fn } aggiunge un pulsante (es. Annulla) e lascia più tempo
  function toast(msg, act) { const t = $('#toast'); t.textContent = msg; if (act) { const b = document.createElement('button'); b.textContent = act.label; b.onclick = () => { t.style.display = 'none'; act.fn(); }; t.append(b); } t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => (t.style.display = 'none'), act ? 6000 : 2600); }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; }
    catch {
      const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select(); let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      ta.remove(); return ok;
    }
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: type || 'text/plain' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  // v25: backup in un file. Su telefono si apre il menu Condividi (su iPhone "Salva in File"), altrimenti si scarica.
  const backupText = () => JSON.stringify({ app: 'pokeprice', v: 2, coll, wish, hist, sales });
  const backupName = () => `pokeprice-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const coarse = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  async function saveBackupFile() {
    const name = backupName(), text = backupText();
    if (coarse() && navigator.share && navigator.canShare && typeof File === 'function') {
      try {
        const file = new File([text], name, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Backup PokéPrice' });
          return backupDone('Backup pronto: tienilo in File o mandalo a te stesso');
        }
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    download(name, text, 'application/json');
    backupDone('Backup scaricato');
  }
  function backupDone(msg) { store.set('pp_bkp', Date.now()); store.set('pp_bsnooze', 0); toast(msg); drawNudges(); if (tab === 'coll' && ctab === 'backup') collBackup(); }
  const IOS = isIOS(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
  const standalone = () => navigator.standalone === true || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  const nudgeNow = () => safetyNudge({ n: Object.keys(coll).length, last: store.get('pp_bkp', null), snooze: store.get('pp_bsnooze', 0), snoozeInstall: store.get('pp_isnooze', 0), now: Date.now(), ios: IOS, standalone: standalone() });
  function nudgeHTML() {
    const k = nudgeNow(); if (!k) return '';
    const n = Object.keys(coll).length;
    const body = k.kind === 'backup'
      ? `<b>${k.days === null ? 'Non hai ancora un backup della collezione' : `Ultimo backup ${backupAgo(k.days)}`}</b><span>Le tue ${n} ${n === 1 ? 'carta è salvata' : 'carte sono salvate'} solo in questo browser. Un file di backup le tiene al sicuro se cambi telefono o se il browser cancella i dati.</span>
        <div class="tools"><button class="btn small" data-nb="save">Salva backup</button><button class="btn sec small" data-nb="later">Più tardi</button></div>`
      : `<b>Aggiungi PokéPrice alla schermata Home</b><span>Su iPhone il browser può cancellare i dati dei siti che non apri da qualche giorno. L’app aggiunta alla Home è più al sicuro, ma parte vuota: prima salva un backup, poi importalo lì.</span>
        <div class="tools"><button class="btn small" data-nb="how">Come si fa</button><button class="btn sec small" data-nb="later">Più tardi</button></div>`;
    return `<div class="nudge" role="status">${ico('shield')}<div>${body}</div></div>`;
  }
  function drawNudges() {
    document.querySelectorAll('.safe').forEach((el) => {
      el.innerHTML = nudgeHTML();
      el.onclick = (e) => {
        const b = e.target.closest('[data-nb]'); if (!b) return;
        if (b.dataset.nb === 'save') saveBackupFile();
        else if (b.dataset.nb === 'how') { ctab = 'backup'; store.set('pp_ctab', ctab); setTab('coll'); }
        else { const k = nudgeNow(); store.set(k && k.kind === 'install' ? 'pp_isnooze' : 'pp_bsnooze', Date.now() + NUDGE_SNOOZE_DAYS * 864e5); drawNudges(); }
      };
    });
  }
  function drawSaveBar() {
    const el = $('#savebar'); if (!el) return;
    el.hidden = !saveBroken;
    el.innerHTML = saveBroken ? `<b>Non riesco a salvare sul dispositivo.</b> <span>Memoria piena o navigazione privata: le ultime modifiche potrebbero sparire chiudendo l’app.</span> <button class="btn small" id="sbk">Salva un backup ora</button>` : '';
    if (saveBroken) $('#sbk').onclick = saveBackupFile;
  }
  const valOf = (id) => { const c = cards[id]; return c && coll[id] ? entryValue(coll[id], c.cm, c.variants) : null; }; // v17: valore della voce con le varianti
  const priceOf = (id) => { const c = cards[id]; const cm = c && pickCM(c.cm, c.variants); return cm ? cm.price : null; };

  /* ---------- rete ---------- */
  // v39: carte giapponesi. Id con prefisso "ja:" (TCGdex usa gli stessi codici per certi set inglesi, es. neo1).
  // I dati (nomi dei Pokémon, set, elenchi mancanti) sono in ja-data.js e si caricano solo quando servono.
  let J = null, jaP = null;
  const SRC = (document.currentScript || {}).src || location.href;
  const isJa = (id) => String(id || '').startsWith('ja:'), rawId = (id) => (isJa(id) ? String(id).slice(3) : String(id || ''));
  const west = () => (lang === 'ja' ? 'en' : lang); // lingua per le carte non giapponesi
  const addScript = (n) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = new URL(n, SRC).href; e.onload = ok; e.onerror = () => { e.remove(); no(new Error('Dati giapponesi non caricati')); }; document.head.append(e); });
  const loadJa = () => jaP || (jaP = addScript('ja-data.js').then(() => addScript('ja.js')).then(() => { J = window.PPJA.make(window.PPJA_DATA); }).catch((e) => { jaP = null; throw e; }));
  const hasJaCards = () => [coll, wish].some((m) => Object.keys(m).some(isJa)) || sales.some((x) => isJa(x.id));
  const jaCard = (c, en) => ({ ...c, nameJa: c.name, name: c.en || en || c.name });
  const jaSetName = (s) => `${s.name} · JP`;
  async function jaSets() { await loadJa(); return J.setList(await jget('/sets', 'ja').catch(() => [])).map((s) => ({ ...s, name: jaSetName(s) })); }
  async function jaSet(id) {
    await loadJa();
    const m = await jget('/sets/' + encodeURIComponent(rawId(id)), 'ja').catch(() => null), r = J.setCards(id, m);
    if (!m && !r.cards.length) throw new Error('Set non trovato');
    const info = (await jaSets()).find((s) => s.id === id) || {};
    return { ...info, ...r, name: info.name || jaSetName(r), cardCount: info.cardCount || { total: r.cards.length, official: r.cards.length }, cards: r.cards.map((c) => jaCard(c)) };
  }
  async function jaFull(id) {
    await loadJa();
    const j = await jget('/cards/' + encodeURIComponent(rawId(id)), 'ja').catch((e) => { if (J.extraCard(id)) return null; throw e; });
    const x = j || J.extraCard(id), sid = setIdOf(id), set = (await jaSets()).find((s) => s.id === sid) || (j && j.set) || { name: rawId(sid) };
    const dex = j && Array.isArray(j.dexId) && j.dexId.length === 1 ? (PPJA_DATA.species[j.dexId[0] - 1] || [])[0] : '';
    return { ...x, id, nameJa: x.name, name: J.latin({ id, name: x.name }) || dex || x.name, set: { ...set, id: sid } };
  }
  // Ricerca: il nome latino diventa il numero del Pokédex (vale anche per le carte col nome sbagliato su TCGdex)
  const JA_FORM = /^(ex|gx|v|vmax|vstar|break|mega|alolan|galarian|hisuian|paldean|dark|shining)$/;
  async function jaSearch(name) {
    await loadJa();
    const sets = await jaSets(), pos = new Map(sets.map((s, i) => [s.id, i])), toks = fold(name).split(/\s+/).filter(Boolean), base = toks.filter((t) => !JA_FORM.test(t)).join(' ') || toks.join(' ');
    const kana = /[\u3040-\u30ff\u4e00-\u9fff]/.test(name), P0 = 'pagination:itemsPerPage=1000&';
    const found = kana ? [] : PPJA_DATA.species.map((x, i) => ({ en: x[0], ja: x[1], n: i + 1, f: fold(x[0]) })).filter((x) => x.f.startsWith(base) || (base.length > 3 && x.f.includes(base))).sort((a, b) => (b.f === base) - (a.f === base) || a.f.length - b.f.length).slice(0, 6);
    const asks = kana ? [[{ ja: name.trim() }, 'name=' + encodeURIComponent(name.trim())]] : found.flatMap((x) => [[x, 'dexId=eq:' + x.n], [x, 'name=' + encodeURIComponent(x.ja)]]);
    let fail = 0; const out = new Map();
    await Promise.all(asks.map(async ([x, q]) => {
      const list = await jget('/cards?' + P0 + q, 'ja').catch(() => { fail++; return []; });
      for (const c of list) { const id = J.tag(c.id); if (!pos.has(setIdOf(id))) continue; const en = J.latin({ id, name: c.name }), by = q.startsWith('dexId'); if (!out.has(id) || (by && !out.get(id).en)) out.set(id, { ...c, id, en: en || (by ? x.en : '') }); }
    }));
    if (asks.length && fail === asks.length) throw new Error('Nessuna risposta da TCGdex');
    if (!kana) for (const sid of Object.keys(PPJA_DATA.en)) for (const n in PPJA_DATA.en[sid]) { const en = PPJA_DATA.en[sid][n], id = `ja:${sid}-${n}`; if (!out.has(id) && pos.has('ja:' + sid) && toks.every((t) => fold(en).includes(t))) out.set(id, { id, localId: n, name: en, en, image: null }); }
    for (const sid of Object.keys(PPJA_DATA.extra)) for (const c of J.setCards(sid, null).cards) if (!out.has(c.id) && (kana ? c.name.includes(name.trim()) : c.en && toks.every((t) => fold(c.en).includes(t)))) out.set(c.id, c);
    return [...out.values()].map((c) => jaCard({ ...c, setName: sets[pos.get(setIdOf(c.id))] ? sets[pos.get(setIdOf(c.id))].name : '' })).filter((c) => kana || toks.every((t) => fold(c.name).includes(t)))
      .sort((a, b) => pos.get(setIdOf(a.id)) - pos.get(setIdOf(b.id)) || String(a.localId).localeCompare(String(b.localId), 'en', { numeric: true }));
  }
  const cmNum = (c) => (isJa(c.id) ? `${rawId(setIdOf(c.id))} ${c.localId}` : printedNum(c)); // Cardmarket distingue le carte giapponesi dalla sigla del set
  const noCard = () => (lang === 'ja' ? 'Nessuna carta giapponese trovata. Scrivi il nome del Pokémon (<i>Pikachu</i> o <i>ピカチュウ</i>) oppure numero e totale.' : 'Nessuna carta trovata. Prova il nome in inglese o cambia lingua in alto.');
  const byName = (name) => (lang === 'ja' ? jaSearch(name) : jget('/cards?name=' + encodeURIComponent(name))); // dalla più vecchia alla più recente
  async function jget(path, l = west()) {
    const key = l + path;
    if (mem.has(key)) return mem.get(key);
    const r = await fetch(`${API}/${l}${path}`);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    mem.set(key, j);
    return j;
  }
  // In italiano si completa con i set e le carte che esistono solo in inglese
  async function getSets() {
    if (lang === 'ja') return jaSets();
    if (lang === 'en') return P.withExtraCounts(await jget('/sets'));
    const [m, e] = await Promise.all([jget('/sets').catch(() => []), jget('/sets', 'en').catch(() => [])]);
    if (!m.length && !e.length) throw new Error('Nessuna risposta da TCGdex');
    return mergeSetList(m, e);
  }
  async function getSet(id) {
    if (isJa(id)) return jaSet(id);
    const p = '/sets/' + encodeURIComponent(id);
    const [m, e] = await Promise.all([jget(p).catch(() => null), west() === 'en' ? null : jget(p, 'en').catch(() => null)]);
    if (!m && !e) throw new Error('Set non trovato');
    return mergeSetCards(id, m, e);
  }
  function slim(c) {
    const cm = c.pricing && c.pricing.cardmarket;
    const mp = cm && cm.idProduct, ed = slimEditions(c.variants_detailed, mp);
    if (cm) delete cm.idProduct;
    return {
      id: c.id, name: c.name, ...(c.nameJa ? { nameJa: c.nameJa } : {}), image: c.image || null, localId: c.localId, extra: !!c.extra,
      setId: c.set && c.set.id, setName: c.set && c.set.name, setTotal: c.set && c.set.cardCount && c.set.cardCount.official,
      rarity: c.rarity || null, variants: c.variants || null, ...(ed ? { ed } : {}),
      cm: cm || null, tp: (c.pricing && c.pricing.tcgplayer) || null, t: Date.now(),
    };
  }
  let saveT;
  function saveCards() { // salvataggio ritardato: caricare un set intero non deve riscrivere la cache 200 volte
    clearTimeout(saveT);
    saveT = setTimeout(flushCards, 500);
  }
  function flushCards() {
    clearTimeout(saveT);
    const ids = Object.keys(cards);
    if (ids.length > 1500) {
      ids.filter((i) => !coll[i] && !wish[i]).sort((a, b) => cards[a].t - cards[b].t).slice(0, ids.length - 1200).forEach((i) => delete cards[i]);
    }
    if (!store.set('pp_cards', cards)) { // spazio finito: tieni solo le carte tue
      Object.keys(cards).filter((i) => !coll[i] && !wish[i]).forEach((i) => delete cards[i]);
      store.set('pp_cards', cards);
    }
  }
  window.addEventListener('pagehide', flushCards);
  // v20: un prezzo al giorno per le carte in collezione/desideri. Il giorno è quello in cui il prezzo è stato scaricato.
  let phT, phDirty = false;
  function notePrice(id) {
    const c = cards[id];
    if (!c || !(coll[id] || wish[id])) return;
    const cm = pickCM(c.cm, c.variants);
    if (!cm) return;
    const next = pushPricePoint(phist, id, cm.price, dayNum(c.t));
    if (next === phist) return;
    phist = next; phDirty = true;
    clearTimeout(phT); phT = setTimeout(flushPH, 800);
  }
  function flushPH() {
    clearTimeout(phT);
    if (!phDirty) return;
    phDirty = false;
    if (store.set('pp_phist', phist)) return;
    const keep = new Set([...Object.keys(coll), ...Object.keys(wish)]); // spazio finito: solo carte tue, storico più corto
    for (const max of [180, 60]) { phist = prunePriceHist(phist, keep, max); if (store.set('pp_phist', phist)) return; }
  }
  window.addEventListener('pagehide', flushPH);
  async function getCard(id, force) {
    const c = cards[id];
    if (c && !force && Date.now() - c.t < TTL) { notePrice(id); return c; }
    let j;
    try { j = await (isJa(id) ? jaFull(id) : jget('/cards/' + encodeURIComponent(id))); }
    catch (e) {
      if (isJa(id)) throw e;
      try { if (west() !== 'en') j = await jget('/cards/' + encodeURIComponent(id), 'en'); else throw e; }
      catch (e2) { // promo aggiunta a mano (assente in TCGdex): niente prezzi
        const x = extraCard(id); if (!x) throw e2;
        const k = id.lastIndexOf('-'), sid = id.slice(0, k);
        const s = await getSet(sid).catch(() => null);
        j = { ...x, set: { id: sid, name: s ? s.name : sid } };
      }
    }
    cards[id] = slim(j);
    notePrice(id);
    mem.delete((isJa(id) ? 'ja' : west()) + '/cards/' + encodeURIComponent(rawId(id))); // la cache persistente basta, non tenere 2 copie
    saveCards();
    return cards[id];
  }
  // Immagine con riserve: se un indirizzo non carica si passa al successivo, poi al segnaposto col nome.
  const picUrls = (c, q) => (!isJa(c.id) ? imgCandidates(c, q, west()) : J ? J.images(c, q) : c.image ? [`${c.image}/${q}.webp`] : []);
  const img = (c, q = 'low', id) => {
    const u = picUrls({ ...c, id: c.id || id }, q);
    if (!u.length) return `<div class="ph">${esc(c.name || '')}</div>`;
    return `<img loading="lazy"${JA_SCAN.test(u[0]) ? ' crossorigin="anonymous"' : ''} src="${esc(u[0])}" data-alt="${esc(u.slice(1).join('|'))}" alt="${esc(c.name || '')}">`;
  };
  // v39: per le carte giapponesi che non ha, Scrydex manda il retro della carta con le misure di una carta vera: si riconosce dai colori
  const JA_SCAN = /images\.scrydex\.com\/pokemon\/.+_ja-/, BACK = [[5, 5, 163, 144, 140], [5, 8, 240, 228, 227], [0, 7, 146, 129, 101], [8, 9, 76, 98, 150]];
  function isJaBack(el) {
    if (!JA_SCAN.test(el.src)) return false;
    try {
      const c = document.createElement('canvas'); c.width = 10; c.height = 14; const x = c.getContext('2d'); x.drawImage(el, 0, 0, 10, 14);
      return BACK.every(([a, b, ...rgb]) => { const d = x.getImageData(a, b, 1, 1).data; return rgb.every((v, i) => Math.abs(d[i] - v) < 40); });
    } catch { return false; }
  }
  function nextImg(el) {
    const rest = el.dataset.alt ? el.dataset.alt.split('|') : [];
    if (rest.length) { el.dataset.alt = rest.slice(1).join('|'); if (JA_SCAN.test(rest[0])) el.crossOrigin = 'anonymous'; el.src = rest[0]; return; }
    const ph = document.createElement('div');
    ph.className = el.hasAttribute('data-logo') ? 'lph ' + el.className : 'ph';
    ph.textContent = el.alt || 'Immagine non disponibile';
    el.replaceWith(ph);
  }
  document.addEventListener('error', (e) => {
    const el = e.target;
    if (el instanceof HTMLImageElement && el.hasAttribute('data-alt')) nextImg(el);
  }, true);
  // pokemontcg.io per le carte che non ha risponde con un'immagine generica 640x892: va trattata come mancante
  document.addEventListener('load', (e) => {
    const el = e.target;
    if (el instanceof HTMLImageElement && el.hasAttribute('data-alt') && (isPlaceholderImg(el.src, el.naturalWidth, el.naturalHeight) || isJaBack(el))) nextImg(el);
  }, true);
  // Logo del set con riserve; se non c'è nessun logo resta la sigla del set
  const logo = (s, cls) => {
    const jl = isJa(s.id) && J && (PPJA_DATA.sets[rawId(s.id)] || {}).lim, u = isJa(s.id) ? (jl ? [`https://s3.limitlesstcg.com/sets/jp/${jl}.png`] : []) : logoCandidates(s);
    const ph = `<div class="lph ${cls || ''}">${esc(isJa(s.id) ? rawId(s.id) : String(s.id || '').toUpperCase())}</div>`;
    if (!u.length) return ph;
    return `<img loading="lazy" data-logo class="${cls || ''}" src="${esc(u[0])}" data-alt="${esc(u.slice(1).join('|'))}" alt="${esc(isJa(s.id) ? rawId(s.id) : String(s.id || '').toUpperCase())}">`;
  };
  // v17: piccolo "salto" del numero quando cambia (spento con riduci movimento, via CSS)
  const bump = (el) => { if (!el) return; el.classList.remove('bmp'); void el.offsetWidth; el.classList.add('bmp'); };
  const condTag = (e) => `<span class="cond c-${condOf(e)}" title="${esc(condLabel(condOf(e)))}">${condOf(e)}</span>`;
  async function pool(ids, worker, n = 8, tick) {
    const q = ids.slice(); let done = 0, fail = 0;
    await Promise.all(Array.from({ length: n }, async () => {
      while (q.length) {
        const id = q.shift();
        try { await worker(id); } catch { fail++; }
        done++; if (tick) tick(done, ids.length);
      }
    }));
    return { done, fail };
  }

  /* ---------- griglia generica ---------- */
  function renderGrid(el, list, o = {}) {
    const perPage = o.perPage || 60, tile = o.tile || cardTile;
    let shown = 0;
    const fresh = !el.querySelector('.grid'); // entrata a cascata solo la prima volta (non a ogni ridisegno)
    el.innerHTML = `${o.title ? `<p class="muted small">${esc(o.title)}</p>` : ''}<div class="grid"></div><div class="more" style="text-align:center;margin:14px"></div>`;
    const grid = el.querySelector('.grid'), more = el.querySelector('.more');
    const add = () => {
      grid.insertAdjacentHTML('beforeend', list.slice(shown, shown + perPage).map(tile).join(''));
      shown += perPage;
      more.innerHTML = shown < list.length ? `<button class="btn sec">Mostra altre (${list.length - shown})</button>` : '';
      if (more.firstChild) more.firstChild.onclick = add;
    };
    grid.onclick = o.onclick || ((e) => { const t = e.target.closest('.card'); if (t) openCard(t.dataset.id); });
    if (fresh) { grid.classList.add('ani'); setTimeout(() => grid.classList.remove('ani'), 900); }
    add();
    return grid;
  }
  function cardTile(c) {
    const q = coll[c.id] ? coll[c.id].qty : 0;
    return `<div class="card ${q ? 'own' : ''}" data-id="${esc(c.id)}">${q ? `<span class="badge">×${q}</span>` : ''}${img(c)}<div class="n">${esc(c.name)}</div><div class="s">${esc(rawId(c.id))}</div></div>`;
  }
  const errBox = (e) => `<div class="err"><b>Non riesco a contattare i prezzi.</b><br><span class="small">${esc(e.message || e)}. Controlla la connessione e riprova.</span></div>`;

  /* ---------- navigazione ---------- */
  const view = $('#view');
  const TITLES = { search: 'Cerca', sets: 'Set', scan: 'Scanner', coll: 'Collezione' };
  function setHead(t) { tab = t; $('#home').hidden = t === 'home'; $('#title').innerHTML = t === 'home' ? 'Poké<span>Price</span>' : TITLES[t]; }
  function setTab(t, pop) {
    const top = t === 'home'; setHead(t); nav++; openEd = null;
    ({ home: viewHome, search: viewSearch, sets: viewSets, scan: viewScan, coll: viewColl })[t]();
    window.scrollTo(0, 0);
    enter(!top);
    if (!pop) step(top ? null : { pp: t, d: 1 });
  }
  // v38: senza barra in basso si torna all'isola col pulsante in alto o col gesto/tasto "indietro" del telefono.
  // Profondità nella cronologia: 0 = Home, 1 = sezione (o una scheda aperta dalla Home), 2 = un set aperto.
  // here = dove si è; cur = profondità della voce attuale del browser. Un salto indietro finisce dopo un attimo:
  // finché è in corso (busy) non si tocca la cronologia, poi la si rimette pari.
  let here = null, cur = 0, busy = false;
  function step(to) { here = to; if (!busy) syncHist(); }
  function syncHist() {
    const d = here ? here.d : 0;
    try {
      if (d < cur) { busy = true; history.go(d - cur); cur = d; return; }
      if (d === cur) { history.replaceState(here, ''); return; }
      if (d - cur > 1) history.pushState({ pp: 'sets', d: 1 }, '');
      history.pushState(here, ''); cur = d;
    } catch { busy = false; }
  }
  addEventListener('popstate', (e) => {
    const st = e.state && e.state.pp ? e.state : null;
    if (busy) { busy = false; syncHist(); return; }
    cur = st ? st.d : 0;
    const over = liveCtl || ($('#sheet').classList.contains('open') ? closeSheet : null);
    if (over) { // "indietro" chiude prima ciò che è aperto sopra e si resta nella sezione
      if (here && here.pp === 'home') here = null;
      over(); syncHist(); return;
    }
    here = st;
    if (here && here.pp === 'set') openSet(here.id, true); else setTab(here ? here.pp : 'home', true);
  });
  // v14: entrata morbida della pagina. Spenta con "riduci movimento".
  function enter(fade) {
    view.classList.remove('vin');
    if (fade && !calm()) { void view.offsetWidth; view.classList.add('vin'); }
  }

  /* ---------- avvisi prezzo dei desideri (v18) ---------- */
  // Nessuna notifica push (non c'è un server): l'avviso compare in Home e in Desideri quando apri l'app.
  const alertText = (a) => `${esc(a.name)} a <b>${fmtEUR(a.price)}</b> <span class="muted">(tuo prezzo ${fmtEUR(a.target)})</span>`;
  function drawWishAlert() {
    const box = $('#walert'); if (!box || tab !== 'home') return;
    const al = wishAlerts(wish, cards);
    if (!al.length) { box.innerHTML = ''; drawTown(); return; }
    box.innerHTML = `<button class="wnote" id="wab">${ico('bell')}<span>${al.length === 1 ? 'Una carta dei desideri è sotto il tuo prezzo' : `${al.length} carte dei desideri sono sotto il tuo prezzo`}</span>${ico('chev', 'ico chev')}</button>`;
    const go = () => { ctab = 'wish'; store.set('pp_ctab', ctab); setTab('coll'); };
    $('#wab').onclick = go; drawTown();
  }
  // All'avvio aggiorna (se vecchi) i prezzi delle sole carte desiderate con una soglia, poi ridisegna l'avviso.
  async function checkWishAlerts() {
    const ids = Object.keys(wish).filter((id) => wishTarget(wish[id]) !== null && !(cards[id] && Date.now() - cards[id].t < TTL));
    if (!ids.length) return;
    await pool(ids, (id) => getCard(id).catch(() => null), 4);
    flushCards(); drawWishAlert();
  }

  /* ---------- Home ---------- */
  const IC = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><rect x="8.5" y="7.5" width="7" height="9" rx="1"/>',
    sets: '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="15" width="7" height="5" rx="1.5"/><rect x="14" y="15" width="7" height="5" rx="1.5"/>',
    coll: '<path d="M3 7h18v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M3 12h18"/>',
    chart: '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>',
    euro: '<path d="M17 6.5A7 7 0 1 0 17 17.5"/><path d="M4 10h9M4 14h9"/>',
    shield: '<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    share: '<path d="M12 3v12"/><path d="m7.5 7.5 4.5-4.5 4.5 4.5"/><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  };
  const ico = (k, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // v39: la Home è solo il diorama, alto quanto lo schermo: ogni oggetto è una sezione (town.js). Niente importi qui.
  // v40: ogni posto ha un nome e una riga che dice a cosa serve (la riga si vede dove c'è spazio)
  const PLACES = [['search', 'Cerca', 'search', 'Prezzo e andamento'], ['sets', 'Set', 'sets', 'Tutte le espansioni'], ['coll', 'Collezione', 'coll', 'Le tue carte'], ['spese', 'Spese', 'euro', 'Acquisti e vendite'], ['scan', 'Scanner', 'scan', 'Inquadra una carta']];
  let townCv = null, townKey = '', townSc = null, fxCv = null, hlCv = null, townRaf = 0, hot = '';
  const layer = (cls) => { const c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true'); return c; };
  function drawTown() {
    const box = $('#town'); if (!box) return;
    const w = box.clientWidth, h = box.clientHeight, mode = PPTown.modeAt(new Date().getHours()), over = $('.over').offsetHeight, m = PPTown.fit(w, h, { sky: over > 4 ? over + 16 : 10 }), key = [w, h, over, mode, new Date().getMonth()].join(); // sotto gli avvisi, se ce ne sono
    if (key === townKey && box.contains(townCv)) return;
    if (key !== townKey) { townCv = layer('base'); townSc = PPTown.draw(townCv, m, mode); townKey = key; hlCv = layer('hl'); fxCv = layer('fx'); hot = ''; } // si ridisegna solo se cambiano misure, luce o stagione
    box.className = 'town ' + mode + ' ' + townSc.season;
    box.innerHTML = PLACES.map(([go, t, i, sub]) => { const p = PPTown.at(go, m); return `<button class="place p-${go}" data-go="${go}" style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px">${ico(i)}<span class="pt"><b>${t}</b><small>${sub}</small></span></button>`; }).join('');
    box.prepend(townCv, hlCv, fxCv); lightTown(hot); townFx();
  }
  // Illumina la sagoma di un oggetto (al passaggio del mouse, al tocco, con il tasto Tab sul suo cartello)
  function lightTown(name) {
    hot = name; if (!hlCv || !townSc) return; const m = townSc.m, dpr = Math.min(2, devicePixelRatio || 1);
    if (hlCv.width !== Math.round(m.w * dpr)) { hlCv.width = Math.round(m.w * dpr); hlCv.height = Math.round(m.h * dpr); }
    const c = hlCv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, hlCv.width, hlCv.height);
    document.querySelectorAll('#town .place').forEach((b) => b.classList.toggle('on', b.dataset.go === name)); $('#town')?.classList.toggle('pick', !!name);
    if (!name) return; const k = townSc.tint || (townSc.tint = {});
    const t = k[name] || (k[name] = (() => { const mk = PPTown.mask(townSc, name), q = document.createElement('canvas'); q.width = mk.width; q.height = mk.height; const x = q.getContext('2d'); x.drawImage(mk, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff3c2'; x.fillRect(0, 0, q.width, q.height); return q; })());
    c.save(); c.shadowColor = 'rgba(255,214,102,.95)'; c.shadowBlur = 14 * dpr; c.drawImage(t, 0, 0, hlCv.width, hlCv.height); c.restore(); c.drawImage(t, 0, 0, hlCv.width, hlCv.height);
  }
  // Movimento leggero (nuvole, neve, riflessi, linea dello scanner) a 30 fotogrammi al secondo, solo con la Home in vista;
  // con "riduci movimento" un fotogramma fermo
  function townFx() {
    cancelAnimationFrame(townRaf); if (!fxCv || !townSc) return;
    if (calm()) { PPTown.anim(fxCv, townSc, 0, true); return; }
    const t0 = performance.now(); let last = -1e9;
    const step = (now) => { if (tab !== 'home' || !fxCv.isConnected) return; townRaf = requestAnimationFrame(step); if (document.hidden || now - last < 33) return; last = now; PPTown.anim(fxCv, townSc, (now - t0) / 1000, false); };
    townRaf = requestAnimationFrame(step);
  }
  addEventListener('resize', () => { if (tab === 'home') drawTown(); });
  function viewHome() {
    view.innerHTML = `<section class="hx" id="hx"><div class="town" id="town"></div><div class="over"><div id="walert"></div>${Object.keys(coll).length ? '' : '<p class="hello">Tocca un oggetto per iniziare</p>'}</div></section>
      <p class="foot">App non ufficiale. Illustrazioni © dei rispettivi autori.</p>`;
    const box = $('#town'), pt = (e) => { const r = box.getBoundingClientRect(); return PPTown.objAt(townSc, e.clientX - r.left, e.clientY - r.top); };
    box.onclick = (e) => { const b = e.target.closest('[data-go]'), n = b ? b.dataset.go : pt(e); if (n) go(n); };
    box.onpointermove = (e) => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('[data-go]'), n = b ? b.dataset.go : pt(e); if (n !== hot) lightTown(n); };
    box.onpointerleave = () => { if (hot) lightTown(''); };
    box.onpointerdown = (e) => { if (e.pointerType === 'mouse') return; const b = e.target.closest('[data-go]'); lightTown(b ? b.dataset.go : pt(e)); };
    box.onpointercancel = () => lightTown('');
    box.addEventListener('focusin', (e) => { const b = e.target.closest('[data-go]'); if (b) lightTown(b.dataset.go); }); box.addEventListener('focusout', () => lightTown(''));
    drawWishAlert();
  }
  // Vai a una sezione; 'spese' è una voce della Collezione
  function go(t) {
    if (t === 'spese') { ctab = 'spese'; store.set('pp_ctab', ctab); setTab('coll'); return; }
    if (t === 'coll' && ctab === 'spese') { ctab = 'own'; store.set('pp_ctab', ctab); }
    setTab(t);
  }

  /* ---------- Cerca ---------- */
  let lastQ = store.get('pp_q', '');
  function viewSearch() {
    view.innerHTML = `<form class="search" id="sf" role="search"><span class="sic" aria-hidden="true">${ico('search')}</span><input id="q" type="search" placeholder="Nome o numero, es. Pikachu o 025/165" aria-label="Cerca una carta" value="${esc(lastQ)}" autocomplete="off"><button class="btn">Cerca</button></form><div id="res"></div>`;
    $('#sf').onsubmit = (e) => { e.preventDefault(); doSearch($('#q').value); };
    if (lastQ) doSearch(lastQ);
    else $('#res').innerHTML = `<div class="empty">Cerca una carta per vedere prezzo e andamento.<br>Per nome (<i>Charizard</i>), con il numero (<i>Pikachu 025</i>)<br>o con numero e totale come stampati sulla carta (<i>025/165</i>, <i>SVP 050</i>).<br><br>Per spuntare le carte che hai, vai in <b>Set</b>.</div>`;
  }
  // v26 (L4): si cerca per nome, per numero/totale ("025/165", anche con il nome) o per promo ("SVP 050");
  // nei risultati filtro per set e ordine (più recenti, prezzo, nome). Il prezzo si scarica solo se serve.
  const sf = { set: '', own: 'all', sort: store.get('pp_ssort', 'new') };
  let redrawSearch = null; // v35: richiamato alla chiusura della scheda per riapplicare i filtri
  async function doSearch(q) {
    q = q.trim(); lastQ = q; store.set('pp_q', q);
    const res = $('#res'); const my = ++nav;
    if (!q) { res.innerHTML = ''; return; }
    const plan = searchPlan(q);
    if (plan.mode === 'hint') { res.innerHTML = `<div class="empty">Con il solo numero non so di che set è.<br>Scrivi anche il totale stampato sulla carta, es. <i>${esc(plan.num)}/165</i>,<br>oppure il nome: <i>Pikachu ${esc(plan.num)}</i>.</div>`; return; }
    res.innerHTML = skeleton('grid', 8, 'Cerco…');
    redrawSearch = null;
    try {
      const list = await findCards(plan);
      if (my !== nav) return;
      if (!list.length) {
        res.innerHTML = plan.mode === 'num' && plan.info.kind === 'num' && plan.info.prefix && !plan.name
          ? `<div class="empty">Nessuna carta ${esc(plan.info.prefix)}${esc(plan.info.num)} in un set da ${esc(plan.info.total)} carte.<br>Controlla la sigla e il totale stampati in basso sulla carta.</div>`
          : plan.mode === 'num' && plan.info.kind === 'num'
          ? `<div class="empty">Nessuna carta numero ${esc(plan.info.num)} in un set da ${esc(plan.info.total)} carte.<br>Controlla il totale stampato in basso sulla carta, o aggiungi il nome.</div>`
          : `<div class="empty">${noCard()}</div>`;
        return;
      }
      sf.set = ''; sf.own = 'all'; // il filtro possedimento non si salva: ogni ricerca ricomincia da Tutte
      const names = new Map((await getSets().catch(() => [])).map((x) => [x.id, x.name]));
      list.forEach((c) => { if (c.setName) names.set(setIdOf(c.id), c.setName); });
      if (my !== nav) return;
      drawResults(res, list, names, my, plan.mode === 'num');
    } catch (e) { if (my === nav) res.innerHTML = errBox(e); }
  }
  const searchTile = (c) => {
    const q = coll[c.id] ? coll[c.id].qty : 0, p = priceOf(c.id);
    return `<div class="card ${q ? 'own' : ''}" data-id="${esc(c.id)}">${q ? `<span class="badge">×${q}</span>` : ''}${img(c)}<div class="n">${esc(c.name)}</div><div class="s">${p !== null ? `<b class="sp">${fmtEUR(p)}</b> · ` : ''}${esc(rawId(c.id))}</div></div>`;
  };
  function drawResults(res, list, names, my, byNum) {
    const sets = [...new Set(list.map((c) => setIdOf(c.id)))];
    if (!SEARCH_SORTS.some((o) => o.id === sf.sort)) sf.sort = 'new';
    const has = (id) => !!(coll[id] && Number(coll[id].qty) > 0);
    res.innerHTML = `<div class="stools" style="flex-wrap:wrap">
      ${sets.length > 1 ? `<select id="rset" aria-label="Filtra per set"><option value="">Tutti i set (${sets.length})</option>${sets.map((id) => `<option value="${esc(id)}">${esc(names.get(id) || id)}</option>`).join('')}</select>` : ''}
      <div class="seg" id="sfown" role="group" aria-label="Filtra per possedimento"><button data-o="all">Tutte</button><button data-o="owned">Possedute</button><button data-o="missing">Mancanti</button></div>
      <select id="rsort" aria-label="Ordina i risultati">${SEARCH_SORTS.map((o) => `<option value="${o.id}" ${o.id === sf.sort ? 'selected' : ''}>${o.label}</option>`).join('')}</select></div><div id="rlist"></div>`;
    const syncOwn = () => document.querySelectorAll('#sfown button').forEach((b) => {
      const on = b.dataset.o === sf.own; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    });
    syncOwn();
    let loaded = false;
    const draw = async () => {
      const el = $('#rlist'); if (!el || my !== nav) return;
      const byPrice = sf.sort.startsWith('price');
      const L0 = searchRows(list, { set: sf.set, own: sf.own, has }, null);
      if (byPrice && !loaded) { // prezzi dei primi 60 risultati FILTRATI
        const need = L0.slice(0, 60).map((c) => c.id).filter((id) => !(cards[id] && Date.now() - cards[id].t < TTL));
        if (need.length) {
          el.innerHTML = skeleton('grid', 8, 'Carico i prezzi…');
          await pool(need, (id) => getCard(id), 6); flushCards();
          if (my !== nav || !$('#rlist')) return;
        }
        loaded = true;
      }
      const L = searchRows(list, { set: sf.set, own: sf.own, sort: sf.sort, has }, priceOf);
      const title = `${L.length} ${L.length === 1 ? 'carta' : 'carte'}${byNum ? ' con questo numero' : ''}${sf.set ? ` in ${names.get(sf.set) || sf.set}` : ''}${sf.own === 'owned' ? ' in Possedute' : sf.own === 'missing' ? ' mancanti' : ''}`;
      if (!L.length && sf.own !== 'all') {
        renderGrid($('#rlist'), [], { title, tile: searchTile });
        const grid = $('#rlist .grid'); if (grid) grid.innerHTML = `<div class="empty">${sf.own === 'owned' ? 'Nessuna di queste carte è in collezione.' : 'Le hai già tutte.'}</div>`;
        return;
      }
      renderGrid($('#rlist'), L, { title, tile: searchTile });
    };
    redrawSearch = draw;
    if ($('#rset')) $('#rset').onchange = (e) => { sf.set = e.target.value; loaded = false; draw(); };
    if ($('#sfown')) $('#sfown').onclick = (e) => { const b = e.target.closest('button'); if (!b || sf.own === b.dataset.o) return; sf.own = b.dataset.o; loaded = false; syncOwn(); draw(); };
    if ($('#rsort')) $('#rsort').onchange = (e) => { sf.sort = e.target.value; store.set('pp_ssort', sf.sort); draw(); };
    draw();
  }

  /* ---------- Set ---------- */
  let setFilter = 'all';
  async function viewSets() {
    view.innerHTML = `<div id="sumsets"></div><input class="filter" id="sfilter" placeholder="Filtra i set (es. Promo, 151, Base, McDonald)"><div class="seg" id="sseg"><button data-f="all">Tutti</button><button data-f="going">In corso</button><button data-f="done">Completi</button><button data-f="none">Non iniziati</button></div><div id="sl" class="sets">${skeleton('rows', 8, 'Carico i set…')}</div>`;
    const my = nav;
    try {
      // i set vuoti in TCGdex (0 carte) non servono: si nascondono
      const sets = (await getSets()).filter((x) => !(x.cardCount && x.cardCount.total === 0)).reverse();
      if (my !== nav) return;
      const draw = () => {
        const own = ownedBySet(coll);
        const f = $('#sfilter').value.toLowerCase();
        document.querySelectorAll('#sseg button').forEach((b) => b.classList.toggle('on', b.dataset.f === setFilter));
        const done = sets.filter((s) => (own[s.id] || 0) >= ((s.cardCount && s.cardCount.total) || Infinity)).length;
        const going = sets.filter((s) => own[s.id]).length;
        $('#sumsets').innerHTML = `<div class="summary"><b>${sets.length} set disponibili</b> · ${going} iniziati · ${done} completi<div class="muted small">Apri un set e spunta le carte che hai: il resto lo calcolo io.</div></div>`;
        const L = sets.filter((s) => {
          const o = own[s.id] || 0, t = (s.cardCount && s.cardCount.total) || 0;
          if (f && !(s.name + ' ' + s.id + ' ' + (s.nameJa || '')).toLowerCase().includes(f)) return false;
          if (setFilter === 'going') return o > 0 && o < t;
          if (setFilter === 'done') return t > 0 && o >= t;
          if (setFilter === 'none') return o === 0;
          return true;
        });
        $('#sl').innerHTML = L.length ? L.map((s) => {
          const o = own[s.id] || 0, t = (s.cardCount && s.cardCount.total) || 0;
          return `<div class="set" data-id="${esc(s.id)}">${logo(s)}<div class="t"><b>${esc(s.name)}</b><span class="muted small">${esc(rawId(s.id))} · ${t} carte${s.onlyEn ? ' · solo in inglese' : ''}${s.empty ? ' · elenco non disponibile' : ''}</span>${s.nameJa && !s.name.startsWith(s.nameJa) ? `<span class="muted small" lang="ja">${esc(s.nameJa)}</span>` : ''}${o ? `<div class="bar"><i style="width:${completion(o, t)}%"></i></div>` : ''}</div>${o ? `<span class="pill">${o}/${t}</span>` : ''}</div>`;
        }).join('') : '<div class="empty">Nessun set trovato.</div>';
      };
      draw();
      $('#sfilter').oninput = draw;
      $('#sseg').onclick = (e) => { const b = e.target.closest('button'); if (b) { setFilter = b.dataset.f; draw(); } };
      $('#sl').onclick = (e) => { const t = e.target.closest('.set'); if (!t) return; const x = sets.find((s) => s.id === t.dataset.id); if (x && x.empty) toast('Di questo set giapponese non esiste ancora un elenco di carte'); else openSet(t.dataset.id); };
    } catch (e) { $('#sl').innerHTML = errBox(e); }
  }

  /* ---------- Singolo set: spunta rapida, mancanti, prezzi ---------- */
  let S = null;
  async function openSet(id, pop) {
    setHead('sets'); if (!pop) step({ pp: 'set', id, d: 2 });
    view.innerHTML = '<div class="summary"><i class="skb"></i><i class="skb sm"></i><div class="bar"></div></div>' + skeleton('grid', 12, 'Carico il set…');
    const my = ++nav;
    try {
      const s = await getSet(id);
      if (my !== nav) return;
      const list = s.cards || [];
      S = { set: s, list, map: new Map(list.map((c) => [c.id, c])), mode: store.get('pp_mode', 'check'), filter: 'all', sort: 'num', busy: false };
      view.innerHTML = `<button class="btn sec small" id="back">← Set</button>
        <div class="summary" style="margin-top:10px"><div style="display:flex;gap:12px;align-items:center">${logo(s, 'big')}<div><b>${esc(s.name)}</b><div class="muted small">${esc(rawId(s.id))}${s.nameJa ? ` · <span lang="ja">${esc(s.nameJa)}</span>` : ''}${s.serie && s.serie.name ? ' · ' + esc(s.serie.name) : ''}${s.releaseDate ? ' · ' + esc(s.releaseDate) : ''}</div></div></div><div id="st" style="margin-top:8px"></div></div>
        <div class="seg" id="modeSeg"><button data-m="check">✓ Spunta carte</button><button data-m="info">ⓘ Apri dettagli</button></div>
        <div class="seg" id="filtSeg"><button data-f="all">Tutte</button><button data-f="missing">Mancanti</button><button data-f="owned">Possedute</button></div>
        <div class="tools"><select id="sortSel" aria-label="Ordina"><option value="num">Ordina: numero</option><option value="price">Ordina: prezzo ↓</option></select>
          <button class="btn sec small" id="loadP">Carica prezzi</button><button class="btn sec small" id="cpy">Copia mancanti</button><button class="btn sec small" id="csvm">CSV mancanti</button>
          <button class="btn sec small" id="allOn">Segna tutte</button><button class="btn sec small" id="allOff">Azzera set</button></div>
        <div id="sg"></div>`;
      $('#back').onclick = () => setTab('sets');
      $('#modeSeg').onclick = (e) => { const b = e.target.closest('button'); if (b) { S.mode = b.dataset.m; store.set('pp_mode', S.mode); markSeg(); } };
      $('#filtSeg').onclick = (e) => { const b = e.target.closest('button'); if (b) { S.filter = b.dataset.f; markSeg(); drawGrid(); } };
      $('#sortSel').onchange = async (e) => {
        S.sort = e.target.value;
        if (S.sort === 'price' && !S.list.some((c) => priceOf(c.id) !== null)) await loadPrices();
        drawGrid();
      };
      $('#loadP').onclick = loadPrices;
      $('#cpy').onclick = async () => { const ok = await copyText(missingText(S.set.name, S.list, coll, cards)); toast(ok ? 'Lista dei mancanti copiata' : 'Copia non riuscita'); };
      $('#csvm').onclick = () => { download(`mancanti-${rawId(S.set.id)}.csv`, missingCSV(S.set.name, S.list, coll, cards), 'text/csv'); };
      $('#allOn').onclick = () => {
        const n = S.list.filter((c) => !coll[c.id]).length;
        if (!n) return toast('Le hai già tutte');
        if (!confirm(`Segnare come possedute le ${n} carte mancanti di ${S.set.name}?`)) return;
        S.list.forEach((c) => { if (!coll[c.id]) coll[c.id] = { qty: 1, name: c.name, image: c.image, setName: S.set.name }; });
        saveColl(); updStats(); drawGrid();
      };
      $('#allOff').onclick = () => {
        const n = S.list.filter((c) => coll[c.id]).length;
        if (!n) return toast('Nessuna carta di questo set in collezione');
        if (!confirm(`Togliere dalla collezione le ${n} carte di ${S.set.name}?`)) return;
        S.list.forEach((c) => delete coll[c.id]);
        saveColl(); updStats(); drawGrid();
      };
      markSeg(); updStats(); drawGrid();
    } catch (e) { view.innerHTML = `<button class="btn sec small" id="back">← Set</button>${errBox(e)}`; $('#back').onclick = () => setTab('sets'); }
  }
  function markSeg() {
    document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.m === S.mode));
    document.querySelectorAll('#filtSeg button').forEach((b) => b.classList.toggle('on', b.dataset.f === S.filter));
  }
  function updStats() {
    const st = setStats(S.list, coll, cards); S.st = st;
    let h = `<div class="bar"><i style="width:${st.pct}%"></i></div><b>${st.owned}/${st.total}</b> possedute (${st.pct}%) · <b>mancano ${st.total - st.owned}</b>`;
    if (st.priced) {
      h += `<div class="stline small"><span>Valore set: <b>${fmtEUR(st.valueAll)}</b></span><span>Le tue: <b>${fmtEUR(st.valueOwned)}</b></span><span>Per completarlo: <b>${fmtEUR(st.cost)}</b>${st.unknownMissing ? ` (+${st.unknownMissing} senza prezzo)` : ''}</span></div>`;
      if (st.priced < st.total) h += `<div class="muted small">Prezzi caricati per ${st.priced} carte su ${st.total}.</div>`;
    } else h += `<div class="muted small" style="margin-top:4px">Premi “Carica prezzi” per vedere quanto costa completare il set.</div>`;
    $('#st').innerHTML = h;
  }
  function setTile(c) {
    const q = coll[c.id] ? coll[c.id].qty : 0, p = priceOf(c.id);
    return `<div class="card ${q ? 'own' : 'miss'}" data-id="${esc(c.id)}">${q ? `<span class="badge">✓${q > 1 ? ' ×' + q : ''}</span>` : ''}<button class="info" data-info aria-label="Dettagli">ⓘ</button>${img(c)}<div class="n">${esc(c.name)}</div><div class="s">#${esc(printedNum(c))}${c.onlyEn ? ' <span class="tag">EN</span>' : ''}${c.extra ? ' <span class="tag">nuova</span>' : ''}${p !== null ? ' · ' + fmtEUR(p) : ''}${q ? ' ' + condTag(coll[c.id]) : ''}</div></div>`;
  }
  function drawGrid() {
    let L = S.list;
    if (S.filter === 'missing') L = L.filter((c) => !coll[c.id]);
    else if (S.filter === 'owned') L = L.filter((c) => coll[c.id]);
    if (S.sort === 'price') L = L.slice().sort((a, b) => (priceOf(b.id) ?? -1) - (priceOf(a.id) ?? -1));
    if (!L.length) { $('#sg').innerHTML = `<div class="empty">${S.filter === 'missing' ? 'Non ti manca nessuna carta di questo set 🎉' : 'Nessuna carta da mostrare.'}</div>`; return; }
    renderGrid($('#sg'), L, { perPage: 120, tile: setTile, onclick: onSetClick });
  }
  function onSetClick(e) {
    const t = e.target.closest('.card'); if (!t) return;
    const id = t.dataset.id, c = S.map.get(id);
    if (e.target.closest('[data-info]') || S.mode === 'info') return openCard(id);
    if (coll[id]) delete coll[id]; else coll[id] = { qty: 1, name: c.name, image: c.image, setName: S.set.name };
    saveColl(); updStats();
    if (S.filter === 'all') {
      const box = document.createElement('div'); box.innerHTML = setTile(c);
      const nt = box.firstElementChild; t.replaceWith(nt); if (!calm()) nt.classList.add(coll[id] ? 'tick' : 'untick');
    } else drawGrid();
  }
  async function loadPrices() {
    if (S.busy) return; S.busy = true;
    const btn = $('#loadP');
    const ids = S.list.map((c) => c.id).filter((id) => !(cards[id] && Date.now() - cards[id].t < TTL));
    if (ids.length) {
      const r = await pool(ids, (id) => getCard(id), 8, (d, n) => { if ($('#loadP') === btn) btn.textContent = `Prezzi ${d}/${n}…`; });
      if (r.fail) toast(`${r.fail} carte senza risposta, riprova più tardi`);
      flushCards();
    }
    S.busy = false;
    if (!$('#loadP')) return; // l'utente è uscito dal set
    btn.textContent = 'Aggiorna prezzi'; updStats(); drawGrid();
  }

  /* ---------- Collezione ---------- */
  let ctab = store.get('pp_ctab', 'own');
  let statsOpen = false, sumOpen = false;
  const cf = { q: '', set: '', sort: store.get('pp_csort', 'value') }; // v24: ricerca/filtro/ordine in Possedute
  function viewColl() {
    view.innerHTML = `<div class="seg" id="cseg"><button data-c="own">Possedute</button><button data-c="wish">Desideri</button><button data-c="spese">Spese</button><button data-c="backup">Backup</button></div><div id="cbody"></div>`;
    $('#cseg').onclick = (e) => { const b = e.target.closest('button'); if (b) { ctab = b.dataset.c; store.set('pp_ctab', ctab); viewColl(); } };
    document.querySelectorAll('#cseg button').forEach((b) => b.classList.toggle('on', b.dataset.c === ctab));
    ({ own: collOwn, wish: collWish, spese: collSpese, backup: collBackup })[ctab]();
  }
  async function collOwn() {
    const ids = Object.keys(coll); const body = $('#cbody');
    if (!ids.length) { body.innerHTML = '<div class="empty"><p>La collezione è vuota.</p><button class="btn" id="cadd">＋ Aggiungi carte</button></div>'; $('#cadd').onclick = () => openAdd(); return; }
    const my = nav;
    const nm = (id) => (cards[id] && cards[id].name) || coll[id].name || id;
    const stale = ids.filter((id) => !(cards[id] && Date.now() - cards[id].t < TTL));
    const staleSet = new Set(stale); let first = true, isLoading = true;
    // v24: riepilogo, strumenti (ricerca/set/ordine) e righe in tre parti, così scrivere nella ricerca non perde il fuoco
    body.innerHTML = '<div id="csum"></div><button class="btn cadd" id="cadd">＋ Aggiungi carte</button><div id="ctools"></div><div id="crows"></div><div id="cstat"></div><div class="safe"></div>';
    $('#cadd').onclick = () => openAdd(); drawNudges();
    let offline = false; // v25 (P2): senza rete si usano gli ultimi prezzi salvati, con la loro data
    const setOf = (id) => (cards[id] && cards[id].setName) || coll[id].setName || '';
    if (!COLL_SORTS.some((o) => o.id === cf.sort)) cf.sort = 'value';
    if (cf.set && !ids.some((id) => setOf(id) === cf.set)) cf.set = '';
    const drawTools = () => {
      const sets = collSets(ids, setOf), el = $('#ctools'); if (!el) return;
      el.innerHTML = ids.length < 2 ? '' : `<div class="ctools"><input id="cq" type="search" class="filter" placeholder="Cerca nella collezione" aria-label="Cerca nella collezione" autocomplete="off" value="${esc(cf.q)}">
        <div class="cts">${sets.length > 1 ? `<select id="cset" aria-label="Filtra per set"><option value="">Tutti i set (${sets.length})</option>${sets.map((x) => `<option ${x === cf.set ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : ''}
        <select id="csort" aria-label="Ordina">${COLL_SORTS.map((o) => `<option value="${o.id}" ${o.id === cf.sort ? 'selected' : ''}>${o.label}</option>`).join('')}</select></div></div>`;
      if (!el.innerHTML) return;
      $('#cq').oninput = (e) => { cf.q = e.target.value; drawRows(isLoading); };
      if ($('#cset')) $('#cset').onchange = (e) => { cf.set = e.target.value; drawRows(isLoading); };
      $('#csort').onchange = (e) => { cf.sort = e.target.value; store.set('pp_csort', cf.sort); drawRows(isLoading); };
    };
    const rowHtml = (id, loading) => {
      const e = coll[id], c = cards[id] || e, vv = valOf(id), p = vv !== null && e.qty ? vv / e.qty : null, g = entryGain(e, vv);
      return `<div class="row crow" data-id="${esc(id)}">${img(c, 'low', id)}<div class="t"><b>${esc(nm(id))}</b><span class="muted small">${esc(setOf(id) || id)} · ×${e.qty}${variantText(e) ? `<span class="vt">${esc(variantText(e))}</span>` : ''}</span></div><div class="p${loading && staleSet.has(id) ? ' ld' : ''}"><b>${vv !== null ? fmtEUR(vv) : '—'}</b> ${condTag(e)}<div class="muted small">${p !== null ? fmtEUR(p) + (variantText(e) ? ' media' : ' cad.') : loading && staleSet.has(id) ? '…' : 'no prezzo'}</div>${g ? `<div class="small gn ${g.gain >= 0 ? 'up' : 'down'}">${g.gain >= 0 ? '+' : '−'}${fmtEUR(Math.abs(g.gain))}</div>` : ''}</div>${editBar(id, e)}</div>${openEd === id ? editBox(id, e) : ''}`;
    };
    const drawRows = (loading) => {
      const el = $('#crows'), f = document.activeElement; if (!el) return;
      if (el.contains(f) && f.matches('.redit input')) { // sta scrivendo il prezzo: si aspetta che finisca
        f.addEventListener('blur', () => setTimeout(() => { if (document.contains(el)) drawRows(isLoading); }, 300), { once: true }); return;
      }
      const info = (id) => { const v = valOf(id), g = entryGain(coll[id], v); return { name: nm(id), setName: setOf(id), value: v, gain: g ? g.gain : null }; };
      const list = collRows(ids, cf, info), filtered = list.length !== ids.length;
      const sub = { value: 'dalla più preziosa', gain: 'dal guadagno più alto', name: 'in ordine alfabetico', set: 'per set e numero' }[cf.sort];
      el.innerHTML = `<div class="lh">${filtered ? `${list.length} di ${ids.length} carte` : 'Le tue carte'}<span>${sub}</span></div>
        ${list.length ? list.map((id) => {
          return rowHtml(id, loading);
        }).join('') : `<div class="empty">Nessuna carta trovata${cf.q ? ` per “${esc(cf.q)}”` : ''}${cf.set ? ` in ${esc(cf.set)}` : ''}.</div>${cf.q.trim() ? `<button class="btn sec" id="cnew" style="width:100%">Cerca “${esc(cf.q.trim())}” tra tutte le carte e aggiungila</button>` : ''}`}`;
      if ($('#cnew')) $('#cnew').onclick = () => openAdd(cf.q.trim());
      bindRows(el);
    };
    // v38: copie, condizione e prezzo pagato si cambiano nella riga, che resta dov'è (l'elenco si riordina alla prossima apertura)
    const redraw = (id) => {
      const r = [...document.querySelectorAll('#crows .crow')].find((x) => x.dataset.id === id); if (!r) return;
      if (r.nextElementSibling && r.nextElementSibling.classList.contains('redit')) r.nextElementSibling.remove();
      r.outerHTML = rowHtml(id, isLoading); drawSum(isLoading);
    };
    const change = (id, e) => {
      const old = coll[id];
      if (e) { coll[id] = e; saveColl(); redraw(id); return; }
      const name = nm(id); delete coll[id]; saveColl(); openEd = null; viewColl();
      toast(`${name} tolta`, { label: 'Annulla', fn: () => { coll[id] = coll[id] ? giveBack(coll[id], old, old) : old; saveColl(); if (tab === 'coll') viewColl(); } });
    };
    const bindRows = (el) => {
      el.onclick = (ev) => {
        const box = ev.target.closest('.crow,.redit'); if (!box) return; const id = box.dataset.id, e = coll[id]; if (!e) return;
        const b = ev.target.closest('button'), act = b && b.dataset.a;
        if (act === 'inc') change(id, addOne(id));
        else if (act === 'dec') change(id, takeCopies(e, 1).left);
        else if (act === 'edit') { const prev = openEd; openEd = prev === id ? null : id; if (prev && prev !== id && coll[prev]) redraw(prev); redraw(id); }
        else if (act === 'var') change(id, setVariantQty(e, b.dataset.v, variantQty(e)[b.dataset.v] + +b.dataset.d));
        else if (act === 'cond') change(id, { ...e, cond: b.dataset.c });
        else if (act === 'sell') openSale({ id });
        else if (act === 'del') change(id, null);
        else if (act === 'info' || (box.classList.contains('crow') && !ev.target.closest('.ebar'))) openCard(id);
      };
      el.onchange = (ev) => {
        const i = ev.target.closest('.redit input'); if (!i) return; const id = i.closest('.redit').dataset.id, raw = i.value.trim(), v = parseEUR(raw);
        if (raw && v === null) { i.classList.add('bad'); toast('Importo non valido: scrivi per esempio 4,50'); return; }
        const e = { ...coll[id] }; if (v === null) delete e.buy; else e.buy = v;
        coll[id] = e; saveColl(); setTimeout(() => { if (coll[id]) redraw(id); }, 300); // dopo: se ha toccato un pulsante, il tocco deve arrivare
      };
      el.onkeydown = (ev) => { if (ev.key === 'Enter' && ev.target.matches('.redit input')) ev.target.blur(); };
    };
    const drawSum = (loading) => {
      const t = totalValue(coll, cards);
      const gs = collGain(coll, valOf);
      const days = Object.keys(hist).sort();
      const h0 = days.length > 1 ? hist[days[0]] : null;
      const d = h0 ? pct(t.total, h0) : null;
      const mv = movers(coll, cards);
      const age = pricesAge(ids, cards), old = age.oldest !== null && Date.now() - age.oldest > TTL;
      const when = age.oldest === null ? '' : shortDay(age.oldest) === shortDay(age.newest) ? shortDay(age.oldest) : `${shortDay(age.oldest)}–${shortDay(age.newest)}`;
      const off = offline && when ? `<div class="offl">${ico('bell')}<span><b>${navigator.onLine === false ? 'Sei senza rete.' : 'Non riesco a scaricare i prezzi.'}</b> Valori calcolati con gli ultimi prezzi salvati (del ${esc(when)}).</span></div>` : '';
      const summary = `${off}<div class="summary"><div class="muted small">Valore stimato (Cardmarket, trend)${when && !loading ? ` · <span class="pday${old ? ' old' : ''}">prezzi del ${esc(when)}</span>` : ''}</div><div class="big">${loading && stale.length && !t.total ? '<i class="skb bigsk"></i>' : fmtEUR(t.total)}</div>
        <div class="small muted">${t.copies} carte · ${ids.length} diverse${t.missing && !(loading && stale.length) ? ` · ${t.missing} senza prezzo` : ''}${loading && stale.length ? ' · <span class="upd">aggiorno i prezzi</span>' : ''}</div>
        <details class="smore"${sumOpen ? ' open' : ''}><summary>Andamento e guadagno${gs.n ? ` <b class="${gs.gain >= 0 ? 'up' : 'down'}">${gs.gain >= 0 ? '+' : '−'}${fmtEUR(Math.abs(gs.gain))}</b>` : ''}</summary>
        ${days.length > 1 ? `<div style="margin-top:8px">${spark(days.map((k) => hist[k]), 300, 46)}<div class="small muted">Dal ${esc(days[0])}: <span class="${d >= 0 ? 'up' : 'down'}">${fmtPct(d)}</span></div></div>` : '<div class="small muted" style="margin-top:6px">Lo storico del valore si costruisce giorno dopo giorno, aprendo l’app.</div>'}
        ${mv.up.length || mv.down.length ? `<div class="mv"><div><b class="up">Salgono (vs 30g)</b>${mv.up.map((m) => `${esc(m.name)} ${fmtPct(m.d)}`).join('<br>') || '—'}</div><div><b class="down">Scendono (vs 30g)</b>${mv.down.map((m) => `${esc(m.name)} ${fmtPct(m.d)}`).join('<br>') || '—'}</div></div><div class="muted small">Solo carte da 1 € in su.</div>` : ''}
        ${gs.n ? `<div class="gain"><div class="small muted">Rispetto a quanto hai pagato${gs.n < ids.length ? ` (${gs.n} ${gs.n === 1 ? 'carta' : 'carte'} su ${ids.length})` : ''}</div>
          <div><span class="muted small">Speso</span> <b>${fmtEUR(gs.cost)}</b> · <span class="muted small">ora</span> <b>${fmtEUR(gs.value)}</b> · <b class="${gs.gain >= 0 ? 'up' : 'down'}">${gs.gain >= 0 ? '+' : '−'}${fmtEUR(Math.abs(gs.gain))} (${fmtPct(gs.pct)})</b></div></div>`
          : '<div class="small muted" style="margin-top:6px">Tocca Modifica su una carta e scrivi quanto l’hai pagata per vedere guadagno o perdita.</div>'}
        <div style="margin-top:10px"><button class="btn sec small" id="csv">Esporta CSV</button></div></details></div>`;
      $('#csum').innerHTML = summary;
      $('#csv').onclick = exportCSV; $('.smore').ontoggle = (e) => { sumOpen = e.target.open; };
      drawStats(loading);
    };
    const draw = (loading) => {
      if (my !== nav || tab !== 'coll' || ctab !== 'own') return;
      isLoading = loading;
      drawSum(loading);
      if (first) drawTools();
      drawRows(loading);
      if (first) { first = false; rowsIn($('#crows')); }
    };
    // v27 (P5): statistiche (carte più care, valore per set e per rarità), in un riquadro che si apre
    const drawStats = (loading) => {
      const el = $('#cstat'); if (!el) return;
      if (ids.length < 2 || (loading && stale.length)) { el.innerHTML = ''; return; }
      const st = collStats(coll, cards, valOf);
      if (!st.top.length) { el.innerHTML = ''; return; }
      const bars = (list) => list.slice(0, 6).map((x) => { const w = st.total ? Math.max(2, Math.round((x.value / st.total) * 100)) : 0;
        return `<div class="sbar"><div class="sl"><span>${esc(x.name)}</span><b>${fmtEUR(x.value)}</b></div><div class="bar"><i style="width:${w}%"></i></div><div class="muted small">${x.count} ${x.count === 1 ? 'carta' : 'carte'}${st.total ? ` · ${Math.round((x.value / st.total) * 100)}% del valore` : ''}</div></div>`; }).join('')
        + (list.length > 6 ? `<div class="muted small">e altri ${list.length - 6}</div>` : '');
      el.innerHTML = `<details class="stats summary"${statsOpen ? ' open' : ''}><summary><b>Statistiche</b><span class="muted small">carte più care, valore per set e per rarità</span></summary>
        <div class="sh">Le più care (prezzo per copia)</div>${st.top.map((x, i) => `<button class="srow" data-id="${esc(x.id)}"><i>${i + 1}</i><span><b>${esc(x.name)}</b><span class="muted small">${esc(x.setName)}${x.qty > 1 ? ` · ×${x.qty}` : ''}</span></span><b>${fmtEUR(x.each)}</b></button>`).join('')}
        <div class="sh">Valore per set</div>${bars(st.sets)}
        <div class="sh">Valore per rarità</div>${bars(st.rarities)}
        <p class="muted small">Prezzo Cardmarket (trend). Le carte senza prezzo contano solo nel numero.</p></details>`;
      el.querySelector('details').ontoggle = (e) => { statsOpen = e.target.open; };
      el.querySelectorAll('.srow').forEach((b) => (b.onclick = () => openCard(b.dataset.id)));
    };
    draw(true);
    const r = await pool(stale, (id) => getCard(id), 6);
    flushCards(); ids.forEach(notePrice);
    if (my !== nav || tab !== 'coll' || ctab !== 'own') return;
    offline = r.fail > 0 && (navigator.onLine === false || r.fail === stale.length);
    draw(false);
    if (!r.fail && ids.every((id) => priceOf(id) !== null || cards[id])) { // una rilevazione al giorno (non con prezzi vecchi)
      hist[new Date().toISOString().slice(0, 10)] = Math.round(totalValue(coll, cards).total * 100) / 100;
      store.set('pp_hist', hist); draw(false);
    }
    if (r.fail && !offline) toast(`${r.fail} carte senza risposta`);
  }
  /* ---------- v38: modifica nella riga e pannello "Aggiungi carte" ---------- */
  let openEd = null; // carta con il riquadro di modifica aperto
  const varsOf = (id) => variantList(cards[id] && cards[id].variants, coll[id]);
  // Una copia in più: variante Normale, o la prima che esiste per quella carta
  function addOne(id, info) {
    const c = cards[id], vl = variantList(c && c.variants, coll[id]), k = vl[0] || 'normal', e = coll[id] || { ...(info || {}) };
    return setVariantQty(e, k, variantQty(coll[id])[k] + 1);
  }
  const editBar = (id, e) => `<div class="ebar"><div class="stp"><button data-a="dec" aria-label="Togli una copia">−</button><b>${e.qty}</b><button data-a="inc" aria-label="Aggiungi una copia">+</button></div><button class="elink" data-a="edit" aria-expanded="${openEd === id}">${openEd === id ? 'Chiudi' : 'Modifica'}</button></div>`;
  function editBox(id, e) {
    const vl = varsOf(id), q = variantQty(e);
    return `<div class="redit" data-id="${esc(id)}">
      ${vl.length ? `<div class="el">Copie per variante</div>${vl.map((k) => `<div class="ev"><span>${esc(variantLabel(k, cards[id] && cards[id].variants))}</span><div class="stp"><button data-a="var" data-v="${k}" data-d="-1" aria-label="Togli una copia ${esc(variantLabel(k, cards[id] && cards[id].variants))}" ${q[k] ? '' : 'disabled'}>−</button><b>${q[k]}</b><button data-a="var" data-v="${k}" data-d="1" aria-label="Aggiungi una copia ${esc(variantLabel(k, cards[id] && cards[id].variants))}">+</button></div></div>`).join('')}` : ''}
      <div class="el">Condizione: ${esc(condLabel(condOf(e)))}</div><div class="conds">${CONDITIONS.map((k) => `<button data-a="cond" data-c="${k.id}" class="cond c-${k.id} ${condOf(e) === k.id ? 'on' : ''}" aria-pressed="${condOf(e) === k.id}" title="${esc(k.label)}">${k.id}</button>`).join('')}</div>
      <label class="el">Pagata, a copia<span class="pin"><span>€</span><input type="text" inputmode="decimal" autocomplete="off" maxlength="10" placeholder="0,00" value="${eurIn(buyOf(e))}"></span></label>
      <div class="tools"><button class="btn sec small" data-a="info">Prezzi e dettagli</button><button class="btn sec small" data-a="sell">L’ho venduta</button><button class="btn sec small del" data-a="del">Togli dalla collezione</button></div></div>`;
  }
  // Pannello per aggiungere: si cerca per nome/numero oppure si sceglie un set e si toccano le carte, quante se ne vuole, senza uscire.
  const af = { set: '', miss: true };
  let addSeq = 0;
  async function findCards(plan) {
    if (plan.mode === 'num') return lookupCard({ info: plan.info, name: plan.name, text: plan.name || '', max: 60, strictName: true });
    const list = await byName(plan.name);
    return (plan.num ? list.filter((c) => sameNum(c.localId, plan.num)) : list).slice().reverse(); // le più recenti prima
  }
  async function openAdd(q = '') {
    cardSeq++; af.set = ''; let added = 0, sets = [], timer = 0;
    openSheet(`<div class="addp"><button class="x" id="cx" aria-label="Chiudi">✕</button><h3 class="sh3">Aggiungi carte</h3>
      <input id="aq" type="search" class="filter" placeholder="Nome o numero, es. Pikachu o 025/165" aria-label="Cerca una carta da aggiungere" autocomplete="off" value="${esc(q)}">
      <select id="aset" aria-label="Scegli un set"><option value="">Tutti i set</option></select>
      <label class="ptodo" id="aml"><input type="checkbox" id="am" ${af.miss ? 'checked' : ''}><span>Solo carte che non ho</span></label>
      <div id="ares"></div><div class="adone"><span id="an" aria-live="polite">Tocca una carta per aggiungerla</span><button class="btn" id="ad">Fatto</button></div></div>`);
    const ares = $('#ares'), alive = (n) => n === addSeq && document.body.contains(ares);
    const setName = (id) => (sets.find((s) => s.id === id) || {}).name || '';
    $('#cx').onclick = closeSheet; $('#ad').onclick = closeSheet;
    const count = () => { $('#an').textContent = added > 0 ? `${added} ${added === 1 ? 'carta aggiunta' : 'carte aggiunte'}` : 'Tocca una carta per aggiungerla'; };
    const tile = (c) => { const n = coll[c.id] ? coll[c.id].qty : 0;
      return `<div class="card acard ${n ? 'own' : ''}" data-id="${esc(c.id)}">${img(c)}<div class="n">${esc(c.name)}</div><div class="s">${esc(af.set ? '#' + printedNum(c) : `${setName(setIdOf(c.id)) || c.setName || rawId(setIdOf(c.id))} · #${c.localId || printedNum(c)}`)}</div>${n ? `<div class="stp"><button data-d="-1" aria-label="Togli una copia di ${esc(c.name)}">−</button><b>${n}</b><button data-d="1" aria-label="Aggiungi una copia di ${esc(c.name)}">+</button></div>` : '<div class="aplus">＋ Aggiungi</div>'}</div>`; };
    const show = (list) => {
      const L = af.miss ? list.filter((c) => !coll[c.id]) : list, by = new Map(list.map((c) => [c.id, c]));
      if (!L.length) { ares.innerHTML = `<div class="empty">${list.length ? 'Queste le hai già tutte.<br><button class="btn sec small" id="aall">Mostrale lo stesso</button>' : ''}${list.length ? '' : noCard()}</div>`; if ($('#aall')) $('#aall').onclick = () => { af.miss = false; $('#am').checked = false; show(list); }; return; }
      renderGrid(ares, L, { perPage: 60, tile, onclick: (e) => {
        const t = e.target.closest('.card'); if (!t) return; const id = t.dataset.id, c = by.get(id), b = e.target.closest('button');
        if (!b && coll[id]) return; // già aggiunta: si cambia solo con − e +
        const d = b ? +b.dataset.d : 1, had = coll[id] ? coll[id].qty : 0;
        const r = d > 0 ? addOne(id, { name: c.name, image: c.image, setName: setName(setIdOf(id)) || c.setName || '' }) : takeCopies(coll[id], 1).left;
        if (r) coll[id] = r; else delete coll[id];
        saveColl(); added += (coll[id] ? coll[id].qty : 0) - had; count();
        const box = document.createElement('div'); box.innerHTML = tile(c); const nt = box.firstElementChild; t.replaceWith(nt);
        if (!calm()) nt.classList.add(d > 0 ? 'tick' : 'untick'); const f = nt.querySelector('[data-d="1"]'); if (f && e.detail === 0) f.focus();
      } });
    };
    const start = () => { // senza ricerca: i set che hai già iniziato, per completarli
      const own = ownedBySet(coll), mine = sets.filter((s) => own[s.id] && own[s.id] < ((s.cardCount && s.cardCount.total) || Infinity)).sort((a, b) => own[b.id] - own[a.id]).slice(0, 6);
      ares.innerHTML = `${mine.length ? `<div class="lh">Continua un set</div><div class="asets">${mine.map((s) => `<button data-s="${esc(s.id)}">${logo(s)}<span><b>${esc(s.name)}</b><span class="muted small">ne hai ${own[s.id]} su ${s.cardCount.total}</span></span></button>`).join('')}</div>` : '<p class="muted">Scrivi il nome di una carta oppure scegli un set: vedrai le carte e le aggiungi con un tocco.</p>'}<button class="btn sec" id="ascan" style="width:100%">${ico('scan')}Usa lo scanner</button>`;
      ares.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { af.set = b.dataset.s; $('#aset').value = af.set; run(); }));
      $('#ascan').onclick = () => { closeSheet(); setTab('scan'); };
    };
    const run = async () => {
      const n = ++addSeq, t = $('#aq').value.trim(); $('#aml').hidden = !t && !af.set;
      if (!t && !af.set) return start();
      const plan = af.set ? null : searchPlan(t);
      if (plan && plan.mode === 'hint') { ares.innerHTML = `<p class="muted">Con il solo numero non so di che set è: aggiungi il totale (<i>${esc(plan.num)}/165</i>), il nome, o scegli un set qui sopra.</p>`; return; }
      if (plan && t.length < 2) { ares.innerHTML = ''; return; }
      ares.innerHTML = skeleton('grid', 6, 'Cerco…');
      try {
        let list;
        if (af.set) { const f = fold(t); list = ((await getSet(af.set)).cards || []).filter((c) => !t || fold(c.name).includes(f) || (/^\d+(\/\d+)?$/.test(t) && numPart(String(c.localId)) === numPart(t.split('/')[0]))); }
        else list = await findCards(plan);
        if (alive(n)) show(list);
      } catch (e) { if (alive(n)) ares.innerHTML = errBox(e); }
    };
    $('#aq').oninput = () => { clearTimeout(timer); timer = setTimeout(() => { if (document.body.contains(ares)) run(); }, 350); };
    $('#aq').onkeydown = (e) => { if (e.key === 'Enter') { clearTimeout(timer); run(); e.target.blur(); } };
    $('#aset').onchange = (e) => { af.set = e.target.value; run(); };
    $('#am').onchange = (e) => { af.miss = e.target.checked; run(); };
    if (q) run(); else { ares.innerHTML = skeleton('rows', 3, 'Carico i set…'); if (!coarse()) $('#aq').focus(); }
    try { sets = (await getSets()).filter((x) => !x.empty && !(x.cardCount && x.cardCount.total === 0)).reverse(); } catch { sets = []; }
    if (!document.body.contains(ares)) return;
    const own = ownedBySet(coll), opt = (s) => `<option value="${esc(s.id)}">${esc(s.name)}${own[s.id] ? ` (${own[s.id]}/${s.cardCount ? s.cardCount.total : '?'})` : ''}</option>`, mine = sets.filter((s) => own[s.id]);
    $('#aset').insertAdjacentHTML('beforeend', (mine.length ? `<optgroup label="I tuoi set">${mine.map(opt).join('')}</optgroup>` : '') + `<optgroup label="Tutti i set">${sets.filter((s) => !own[s.id]).map(opt).join('')}</optgroup>`);
    if (!$('#aq').value.trim() && !af.set) run();
  }
  // v15: righe della collezione che entrano a cascata solo al primo disegno
  function rowsIn(el) { el.classList.add('rani'); setTimeout(() => el.classList.remove('rani'), 900); }
  function exportCSV() {
    const lines = ['id;nome;set;quantita;condizione;prezzo_eur;totale_eur;normale;reverse;holo;acquisto_eur'];
    for (const [id, e] of Object.entries(coll)) {
      const p = priceOf(id), c = cards[id], vv = valOf(id);
      lines.push([id, (c && c.name) || e.name || '', (c && c.setName) || e.setName || '', e.qty, condOf(e), p ?? '', vv !== null ? vv.toFixed(2) : '', ...Object.values(variantQty(e)), buyOf(e) !== null ? buyOf(e).toFixed(2).replace('.', ',') : ''].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'));
    }
    download('collezione-pokeprice.csv', lines.join('\n'), 'text/csv');
  }
  function collWish() {
    const ids = Object.keys(wish); const body = $('#cbody');
    if (!ids.length) { body.innerHTML = '<div class="empty">Nessuna carta nei desideri.<br>Apri una carta e premi “☆ Desideri”.</div>'; return; }
    const my = nav;
    const stale = ids.filter((id) => !(cards[id] && Date.now() - cards[id].t < TTL));
    const staleSet = new Set(stale); let first = true;
    const draw = (loading) => {
      if (my !== nav || ctab !== 'wish') return;
      const tot = ids.reduce((s, id) => s + (priceOf(id) || 0), 0);
      const al = wishAlerts(wish, cards), hit = new Set(al.map((a) => a.id));
      const nT = ids.filter((id) => wishTarget(wish[id]) !== null).length;
      const ord = [...al.map((a) => a.id), ...ids.filter((id) => !hit.has(id))];
      body.innerHTML = `<div class="summary"><div class="muted small">Costo dei desideri (1 copia ciascuna)</div><div class="big">${fmtEUR(tot)}</div><div class="small muted">${ids.length} carte${nT ? ` · ${nT} con avviso prezzo` : ''}${loading && stale.length ? ' · <span class="upd">aggiorno i prezzi</span>' : ''}</div></div>` +
        (al.length ? `<div class="walert in">${ico('bell')}<div><b>${al.length === 1 ? '1 carta è sotto il tuo prezzo' : `${al.length} carte sono sotto il tuo prezzo`}</b><span>Le trovi in cima alla lista. Prezzo Cardmarket (trend) aggiornato circa una volta al giorno.</span></div></div>` : nT ? '' : '<div class="small muted wtip">Suggerimento: apri una carta desiderata e imposta “Avvisami sotto €…”: quando il prezzo scende te lo segnalo qui e in Home.</div>') +
        `<div class="lh">Carte desiderate<span>${ids.length}</span></div>` +
        ord.map((id) => {
          const e = wish[id], c = cards[id] || e, p = priceOf(id), t = wishTarget(e), h = hit.has(id);
          return `<div class="row${h ? ' hit' : ''}" data-id="${esc(id)}">${img(c, 'low', id)}<div class="t"><b>${esc((cards[id] && cards[id].name) || e.name || id)}</b><span class="muted small">${esc((cards[id] && cards[id].setName) || e.setName || id)}</span></div><div class="p${loading && staleSet.has(id) ? ' ld' : ''}"><b>${p !== null ? fmtEUR(p) : '—'}</b>${t !== null ? `<span class="wtg${h ? ' ok' : ''}">${h ? '✓ ' : ''}sotto ${fmtEUR(t)}</span>` : ''}</div></div>`;
        }).join('');
      body.querySelectorAll('.row').forEach((r) => (r.onclick = () => openCard(r.dataset.id)));
      if (first) { first = false; rowsIn(body); }
    };
    draw(true);
    pool(stale, (id) => getCard(id), 6).then(() => { flushCards(); ids.forEach(notePrice); draw(false); });
  }
  /* ---------- v37: Spese (quanto ho pagato, a quanto ho venduto, quanto ho guadagnato) ---------- */
  // Acquisti: il prezzo pagato resta nella voce della collezione (coll[id].buy). Vendite: elenco pp_sales.
  const money = (v) => `<b class="${v >= 0 ? 'up' : 'down'}">${v > 0 ? '+' : v < 0 ? '−' : ''}${fmtEUR(Math.abs(v))}</b>`;
  const eurIn = (v) => (v === null || v === undefined ? '' : v.toFixed(2).replace('.', ','));
  const todayISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const dmy = (s) => String(s).split('-').reverse().join('/');
  const nameOf = (id) => (cards[id] && cards[id].name) || (coll[id] && coll[id].name) || id;
  const setNameOf = (id) => (cards[id] && cards[id].setName) || (coll[id] && coll[id].setName) || '';
  let pf = { q: '', todo: false, n: 40 }; // filtro dei prezzi pagati
  function collSpese() {
    const my = nav, body = $('#cbody'), gone = () => my !== nav || tab !== 'coll' || ctab !== 'spese';
    body.innerHTML = '<div id="spsum"></div><div id="spsold"></div><div id="spbuy"></div>';
    const drawSum = () => {
      const t = spendTotals(coll, sales, valOf), o = t.owned, s = t.sold;
      $('#spsum').innerHTML = `<div class="summary ledger"><div class="muted small">Guadagno dalle vendite</div><div class="big">${s.n > s.noCost ? money(s.gain) : fmtEUR(0)}</div>
        <div class="small muted">${s.n ? `${s.copies} ${s.copies === 1 ? 'carta venduta' : 'carte vendute'}${s.pct !== null ? ` · ${fmtPct(s.pct)} su quanto le avevi pagate` : ''}` : 'Non hai ancora registrato vendite.'}</div>
        <dl><div><dt>Speso in tutto</dt><dd>${fmtEUR(t.spent)}</dd></div><div><dt>Incassato vendendo</dt><dd>${fmtEUR(s.income)}</dd></div>
        ${o.n ? `<div><dt>Carte che hai ancora<small>pagate ${fmtEUR(o.cost)}${o.value !== null ? `, oggi valgono ${fmtEUR(o.value)}` : ''}${o.toFill ? `<br>${o.toFill === 1 ? '1 carta' : `${o.toFill} carte`} senza prezzo pagato` : ''}</small></dt><dd>${o.gain !== null ? money(o.gain) : '—'}</dd></div>` : ''}</dl>
        ${s.noCost ? `<p class="small muted">${s.noCost === 1 ? '1 vendita è senza prezzo pagato: conta' : `${s.noCost} vendite sono senza prezzo pagato: contano`} nell’incasso ma non nel guadagno.</p>` : ''}
        <div class="tools"><button class="btn" id="spadd">Registra una vendita</button>${sales.length ? '<button class="btn sec small" id="spcsv">Esporta CSV</button>' : ''}</div></div>`;
      $('#spadd').onclick = () => openSale({});
      if ($('#spcsv')) $('#spcsv').onclick = () => download('vendite-pokeprice.csv', salesCSV(sales), 'text/csv');
    };
    const drawSold = () => {
      $('#spsold').innerHTML = !sales.length ? '' : `<div class="lh">Vendute<span>${sales.length}</span></div>${salesRows(sales).map((s) => {
        const g = saleGain(s), c = cards[s.id] || { id: s.id || s.k, name: s.name, image: s.image };
        return `<div class="row srw" data-k="${esc(s.k)}" tabindex="0" role="button" aria-label="Modifica la vendita di ${esc(s.name || s.id)}">${s.id ? img(c, 'low', s.id) : '<div class="ph">?</div>'}<div class="t"><b>${esc(s.name || s.id)}</b><span class="muted small">${s.setName ? `${esc(s.setName)} · ` : ''}×${s.qty} · ${dmy(s.day)}</span></div><div class="p">${g.gain !== null ? money(g.gain) : `<b>${fmtEUR(g.income)}</b>`}<div class="muted small">${g.cost !== null ? `${fmtEUR(g.cost)} → ${fmtEUR(g.income)}` : 'prezzo pagato?'}</div></div></div>`;
      }).join('')}`;
      $('#spsold').querySelectorAll('.srw').forEach((r) => {
        r.onclick = () => openSale({ sale: sales.find((s) => s.k === r.dataset.k) });
        r.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); r.onclick(); } };
      });
    };
    const gainTxt = (id) => { const e = coll[id], v = valOf(id), g = entryGain(e, v); return g ? `oggi ${fmtEUR(v)} · ${money(g.gain)}` : v !== null ? `oggi ${fmtEUR(v)}` : 'senza prezzo di mercato'; };
    const drawBuy = () => {
      const ids = Object.keys(coll), el = $('#spbuy');
      if (!ids.length) { el.innerHTML = '<div class="empty">Quando aggiungi carte alla collezione, qui scrivi quanto le hai pagate.</div>'; return; }
      el.innerHTML = `<div class="lh">Quanto hai pagato<span>€ a copia</span></div>
        ${ids.length > 5 ? `<input id="pfq" type="search" class="filter" placeholder="Cerca tra le tue carte" aria-label="Cerca tra le tue carte" autocomplete="off" value="${esc(pf.q)}">` : ''}
        <label class="ptodo" id="pftl"><input type="checkbox" id="pft" ${pf.todo ? 'checked' : ''}><span></span></label><div id="pfl"></div>`;
      const left = () => ids.filter((id) => coll[id] && buyOf(coll[id]) === null).length;
      const count = () => { const n = left(); $('#pftl').hidden = !n && !pf.todo; $('#pftl span').textContent = `Mostra solo quelle senza prezzo (${n})`; };
      const list = () => {
        const q = fold(pf.q).trim(), all = ids.filter((id) => (!pf.todo || buyOf(coll[id]) === null) && (!q || fold(nameOf(id) + ' ' + setNameOf(id) + ' ' + id).includes(q)))
          .sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'it') || a.localeCompare(b));
        $('#pfl').innerHTML = (all.slice(0, pf.n).map((id) => `<div class="prow" data-id="${esc(id)}">${img(cards[id] || coll[id], 'low', id)}<div class="t"><b>${esc(nameOf(id))}</b><span class="muted small">${esc(setNameOf(id) || id)} · ×${coll[id].qty}</span><span class="muted small pg">${gainTxt(id)}</span></div><label class="pin"><span>€</span><input type="text" inputmode="decimal" autocomplete="off" maxlength="10" placeholder="0,00" aria-label="Quanto hai pagato ${esc(nameOf(id))}, a copia" value="${eurIn(buyOf(coll[id]))}"></label></div>`).join(''))
          || `<div class="empty">${pf.todo && !q ? 'Hai scritto il prezzo di tutte le carte.' : 'Nessuna carta trovata.'}</div>`;
        if (all.length > pf.n) { $('#pfl').insertAdjacentHTML('beforeend', `<button class="btn sec" id="pfm" style="width:100%">Mostra altre (${all.length - pf.n})</button>`); $('#pfm').onclick = () => { pf.n += 60; list(); }; }
      };
      $('#pfl').onchange = (e) => {
        const r = e.target.closest('.prow'); if (!r) return; const id = r.dataset.id, raw = e.target.value.trim(), v = parseEUR(raw);
        if (!coll[id]) return;
        e.target.classList.toggle('bad', !!raw && v === null);
        if (raw && v === null) { toast('Importo non valido: scrivi per esempio 4,50'); return; }
        if (v === null) delete coll[id].buy; else coll[id].buy = v;
        saveColl(); e.target.value = eurIn(v); r.querySelector('.pg').innerHTML = gainTxt(id); count(); drawSum();
      };
      $('#pfl').onkeydown = (e) => { if (e.key === 'Enter') e.target.blur(); };
      $('#pfl').onclick = (e) => { const r = e.target.closest('.prow'); if (r && !e.target.closest('.pin')) openCard(r.dataset.id); };
      if ($('#pfq')) $('#pfq').oninput = (e) => { pf.q = e.target.value; pf.n = 40; list(); };
      $('#pft').onchange = (e) => { pf.todo = e.target.checked; pf.n = 40; list(); count(); };
      list(); count();
    };
    drawSum(); drawSold(); drawBuy();
    const stale = Object.keys(coll).filter((id) => buyOf(coll[id]) !== null && !(cards[id] && Date.now() - cards[id].t < TTL));
    if (stale.length) pool(stale, (id) => getCard(id), 6).then(() => { flushCards(); if (gone()) return; drawSum();
      document.querySelectorAll('#pfl .prow').forEach((r) => { if (coll[r.dataset.id]) r.querySelector('.pg').innerHTML = gainTxt(r.dataset.id); }); });
  }
  // Scheda per registrare o modificare una vendita. {} = si sceglie la carta, {id} = carta della collezione, {sale} = modifica
  function openSale({ id = null, name = '', sale = null }) {
    cardSeq++;
    const head = (t) => `<button class="x" id="cx" aria-label="Chiudi">✕</button><h3 class="sh3">${t}</h3>`;
    if (!id && !name && !sale) { // scelta della carta
      openSheet(`${head('Quale carta hai venduto?')}<input id="sq" type="search" class="filter" placeholder="Nome, set o numero" aria-label="Cerca la carta venduta" autocomplete="off"><div id="sl" class="spick"></div>`);
      $('#cx').onclick = closeSheet;
      const ids = Object.keys(coll).sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'it'));
      const list = () => {
        const raw = $('#sq').value.trim(), q = fold(raw), hit = ids.filter((x) => !q || fold(nameOf(x) + ' ' + setNameOf(x) + ' ' + x).includes(q));
        $('#sl').innerHTML = hit.slice(0, 12).map((x) => `<div class="row" data-id="${esc(x)}">${img(cards[x] || coll[x], 'low', x)}<div class="t"><b>${esc(nameOf(x))}</b><span class="muted small">${esc(setNameOf(x) || x)} · ne hai ${coll[x].qty}</span></div></div>`).join('')
          + (hit.length > 12 ? `<p class="small muted">Altre ${hit.length - 12}: scrivi il nome per trovarle.</p>` : '')
          + (raw ? `<button class="btn sec" id="sman" style="width:100%">Non è in collezione: usa “${esc(raw)}”</button>` : `<p class="small muted">${ids.length ? 'Se l’hai venduta tempo fa e non è in collezione, scrivi il suo nome.' : 'La collezione è vuota: scrivi il nome della carta che hai venduto.'}</p>`);
        if ($('#sman')) $('#sman').onclick = () => openSale({ name: raw.slice(0, 80) });
        $('#sl').querySelectorAll('.row').forEach((r) => (r.onclick = () => openSale({ id: r.dataset.id })));
      };
      $('#sq').oninput = list; list(); return;
    }
    const e = id ? coll[id] : null, max = e ? e.qty : 999;
    const c = sale ? (cards[sale.id] || { id: sale.id, image: sale.image }) : cards[id] || e || {}, cid = sale ? sale.id : id;
    const nm = sale ? sale.name || sale.id : id ? nameOf(id) : name, sn = sale ? sale.setName || '' : id ? setNameOf(id) : '';
    let n = sale ? sale.qty : 1;
    const mk = id ? priceOf(id) : null;
    openSheet(`${head(sale ? 'Modifica la vendita' : 'Registra una vendita')}
      <div class="shd">${cid ? img(c, 'low', cid) : ''}<div><b>${esc(nm)}</b><span class="muted small">${esc(sn)}${e ? `${sn ? ' · ' : ''}ne hai ${e.qty}` : ''}</span>${mk !== null ? `<span class="muted small">Prezzo Cardmarket oggi: ${fmtEUR(mk)}</span>` : ''}</div></div>
      ${sale ? `<p class="small muted">Copie vendute: <b>${n}</b></p>` : `<div class="qty"><button id="sm" aria-label="Una copia in meno">−</button><b id="sn">1</b><button id="sp" aria-label="Una copia in più">+</button><span class="muted small">copie vendute</span></div>`}
      <div class="sgrid"><label>Pagata, a copia<span class="pin"><span>€</span><input id="sc" type="text" inputmode="decimal" autocomplete="off" maxlength="10" placeholder="non lo so" value="${eurIn(sale ? sale.cost : buyOf(e))}"></span></label>
      <label>Venduta, a copia<span class="pin"><span>€</span><input id="sv" type="text" inputmode="decimal" autocomplete="off" maxlength="10" placeholder="0,00" value="${sale ? eurIn(sale.price) : ''}"></span></label>
      <label>Data<span class="pin"><input id="sd" type="date" max="${todayISO()}" value="${sale ? sale.day : todayISO()}"></span></label></div>
      <p class="small muted">Se hai pagato commissioni o spedizione, scrivi quanto ti è rimasto davvero.</p>
      ${e ? '<label class="ptodo"><input type="checkbox" id="sr" checked><span>Togli le copie vendute dalla collezione</span></label>' : ''}
      <div class="sres" id="sres" aria-live="polite"></div>
      <button class="btn" id="ss" style="width:100%">${sale ? 'Salva le modifiche' : 'Salva la vendita'}</button>
      ${sale ? `<div class="tools sdel">${sale.back ? '<button class="btn sec small" id="su">Annulla e rimetti in collezione</button>' : ''}<button class="btn sec small" id="sx">${sale.back ? 'Elimina solo la vendita' : 'Elimina la vendita'}</button></div>` : ''}`);
    $('#cx').onclick = closeSheet;
    const read = () => { const cr = $('#sc').value.trim(); return { cost: cr ? parseAmount(cr) : null, badCost: !!cr && parseAmount(cr) === null, price: parseAmount($('#sv').value), badPrice: !!$('#sv').value.trim() && parseAmount($('#sv').value) === null }; };
    const res = () => {
      const r = read(), el = $('#sres');
      if (r.badCost || r.badPrice) { el.innerHTML = '<span class="down">Importo non valido: scrivi per esempio 12,50</span>'; return; }
      if (r.price === null) { el.innerHTML = '<span class="muted">Scrivi a quanto l’hai venduta per vedere il guadagno.</span>'; return; }
      const g = saleGain({ qty: n, cost: r.cost, price: r.price });
      el.innerHTML = g.gain === null ? `Incassi <b>${fmtEUR(g.income)}</b>. <span class="muted">Scrivi quanto l’avevi pagata per sapere il guadagno.</span>`
        : `${g.gain >= 0 ? 'Guadagno' : 'Perdita'} ${money(g.gain)}${g.pct !== null ? ` <span class="muted">(${fmtPct(g.pct)})</span>` : ''}`;
    };
    const step = (d) => { n = Math.min(max, Math.max(1, n + d)); $('#sn').textContent = n; $('#sm').disabled = n <= 1; $('#sp').disabled = n >= max; res(); };
    if (!sale) { $('#sm').onclick = () => step(-1); $('#sp').onclick = () => step(1); step(0); }
    $('#sc').oninput = res; $('#sv').oninput = res; res();
    let saved = false; // una scheda salva una volta sola (doppio tocco)
    const done = (msg) => { saved = true; saveSales(); toast(msg); if (tab === 'coll') { ctab = 'spese'; store.set('pp_ctab', ctab); } closeSheet(); };
    $('#ss').onclick = () => {
      if (saved) return;
      const r = read(), day = $('#sd').value || todayISO();
      if (r.badCost || r.price === null) { res(); (r.badCost ? $('#sc') : $('#sv')).focus(); return; }
      const g = saleGain({ qty: n, cost: r.cost, price: r.price });
      const msg = g.gain === null ? 'Vendita salvata' : `Vendita salvata: ${g.gain < 0 ? '−' : '+'}${fmtEUR(Math.abs(g.gain))}`;
      const rec = cleanSale(sale ? { ...sale, cost: r.cost, price: r.price, day }
        : { k: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id, name: nm, setName: sn, image: c.image, qty: n, cost: r.cost, price: r.price, day });
      if (!rec) { $('#sres').innerHTML = '<span class="down">Controlla la data.</span>'; return; }
      if (sale) sales = sales.map((s) => (s.k === sale.k ? rec : s));
      else {
        if (e && $('#sr').checked) { const t = takeCopies(coll[id], n); rec.back = t.taken; if (t.left) coll[id] = t.left; else delete coll[id]; saveColl(); }
        sales = [...sales, rec];
      }
      done(msg);
    };
    if (sale) {
      const drop = () => { sales = sales.filter((s) => s.k !== sale.k); };
      $('#sx').onclick = () => { if (!confirm(`Eliminare la vendita di ${nm}? La collezione non cambia.`)) return; drop(); done('Vendita eliminata'); };
      if ($('#su')) $('#su').onclick = () => { if (saved) return; coll[sale.id] = giveBack(coll[sale.id], sale.back, sale); saveColl(); drop(); done(`${nm} è di nuovo in collezione`); };
    }
  }
  function collBackup() {
    const last = daysSince(store.get('pp_bkp', null), Date.now()), n = Object.keys(coll).length;
    $('#cbody').innerHTML = `<div class="summary"><b>Backup e trasferimento</b>
      <p class="small muted">La collezione sta solo in questo browser. Su iPhone l’app aggiunta alla Home e Safari hanno dati separati. Per spostarla tra PC e telefono, o per sicurezza, usa uno dei due metodi.</p>
      <div class="bstat${n && (last === null || last >= 14) ? ' warn' : ''}" id="bstat">Ultimo backup su file: <b>${backupAgo(last)}</b>${n ? ` · ${n} ${n === 1 ? 'carta' : 'carte'} in collezione` : ''}</div>
      <div class="tools"><button class="btn small" id="bx">Salva backup (file)</button><button class="btn sec small" id="bi">Importa file…</button></div>
      <input type="file" id="bf" accept=".json,application/json,text/plain" hidden>
      <hr><b class="small">Codice di trasferimento</b>
      <p class="small muted">Copia il codice qui, incollalo sull’altro dispositivo (anche via messaggio o nota). Contiene carte, quantità, prezzi pagati e vendite.</p>
      <button class="btn sec small" id="cc">Copia codice</button>
      <textarea id="ct" placeholder="Incolla qui un codice o il contenuto di un backup…"></textarea>
      <div class="tools"><select id="im"><option value="merge">Unisci alla collezione attuale</option><option value="replace">Sostituisci la collezione</option></select><button class="btn small" id="ci">Importa</button></div></div>`;
    $('#bx').onclick = saveBackupFile;
    if (IOS && !standalone()) $('#cbody').insertAdjacentHTML('afterbegin', `<div class="summary" id="ihome"><b>${ico('shield')} Su iPhone: aggiungi PokéPrice alla Home</b>
      <p class="small muted">Il browser può cancellare i dati dei siti che non apri da qualche giorno (Safari lo fa dopo 7 giorni senza visite). L’app aggiunta alla schermata Home è più al sicuro, ma ha dati suoi e parte vuota.</p>
      <ol class="small isteps"><li>Qui sotto tocca <b>Salva backup</b> e tieni il file (per esempio in File).</li><li>Nel browser tocca <b>Condividi</b> (il quadrato con la freccia) e poi <b>Aggiungi alla schermata Home</b>.</li><li>Apri PokéPrice dalla Home, vai in Collezione › Backup, tocca <b>Importa file…</b> e scegli il backup.</li></ol></div>`);
    $('#bi').onclick = () => $('#bf').click();
    $('#bf').onchange = async (e) => { const f = e.target.files[0]; if (f) { $('#ct').value = await f.text(); toast('File letto: scegli come importarlo e premi Importa'); } e.target.value = ''; };
    $('#cc').onclick = async () => toast((await copyText(toCode({ coll, wish, sales }))) ? 'Codice copiato' : 'Copia non riuscita');
    $('#ci').onclick = () => {
      try {
        const inc = parseBackup($('#ct').value);
        const mode = $('#im').value;
        if (mode === 'replace' && Object.keys(coll).length && !confirm('Sostituire la collezione attuale con quella importata?')) return;
        const m = mergeImport({ coll, wish, hist, sales }, inc, mode);
        coll = m.coll; wish = m.wish; hist = m.hist; sales = m.sales;
        saveColl(); saveWish(); saveSales(); store.set('pp_hist', hist);
        toast(`Importate ${Object.keys(inc.coll).length} carte`);
        ctab = 'own'; store.set('pp_ctab', ctab); viewColl();
      } catch (e) { toast(e.message || 'Importazione non riuscita'); }
    };
  }

  /* ---------- scheda carta ---------- */
  function spark(pts, w, h) {
    if (pts.length < 2) return '';
    const min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
    const p = pts.map((v, i) => `${(i / (pts.length - 1)) * (w - 8) + 4},${h - 4 - ((v - min) / span) * (h - 8)}`).join(' ');
    const up = pts[pts.length - 1] >= pts[0];
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none"><polyline fill="none" stroke="${up ? '#3ddc97' : '#ff6b6b'}" stroke-width="2.5" stroke-linejoin="round" points="${p}"/></svg>`;
  }
  // v20: "Il tuo storico" nella scheda carta (punti salvati sul dispositivo, uno al giorno)
  function phBox(id) {
    if (!coll[id] && !wish[id]) return '';
    const h = priceHistory(phist, id);
    const head = `<div class="phh"><b>Il tuo storico</b><span class="muted small">${h.n >= 2 ? `${h.n} giorni salvati` : 'parte da qui'}</span></div>`;
    if (h.n >= 2) return `${head}${spark(h.prices, 300, 46)}<div class="phs small"><span>Dal ${esc(dayLabel(h.first))}: ${chg(h.change)}</span><span class="muted">min ${fmtEUR(h.min)} · max ${fmtEUR(h.max)}</span></div>
      <div class="muted small">Prezzo Cardmarket (trend) salvato da PokéPrice un giorno alla volta, solo su questo dispositivo.</div>`;
    return `${head}<div class="muted small">${h.n ? `Primo prezzo salvato: <b>${fmtEUR(h.prices[0])}</b> il ${esc(dayLabel(h.first))}. ` : ''}Lo storico parte dal primo giorno in cui hai aperto la carta con PokéPrice: salvo un prezzo Cardmarket al giorno per le carte in collezione e nei desideri, solo su questo dispositivo. Il grafico compare dal secondo giorno.</div>`;
  }
  const chg = (p) => `<span class="${p === null ? '' : p >= 0 ? 'up' : 'down'}">${fmtPct(p)}</span>`;
  const VAR_LABEL = { normal: 'Normale', reverse: 'Reverse', holo: 'Holo', firstEdition: '1ª edizione', wPromo: 'W Promo' };

  // v30 (L5): la scheda è un dialogo: prende il fuoco quando si apre, Esc la chiude, il fuoco torna dov'era.
  let sheetBack = null;
  // v40: "dentro la carta". Tenendo premuta l'immagine (o con un clic/Invio) la carta si apre a tutto schermo, grande e nitida;
  // si inclina seguendo il dito o il mouse con un riflesso di luce, come in mano. Si chiude toccando fuori, con ✕ o con Esc.
  function bindZoom(el, c) {
    if (!el) return; let t = 0, sx = 0, sy = 0, long = false;
    const stop = () => { clearTimeout(t); t = 0; };
    el.addEventListener('pointerdown', (e) => { long = false; sx = e.clientX; sy = e.clientY; stop(); t = setTimeout(() => { long = true; t = 0; try { navigator.vibrate && navigator.vibrate(12); } catch {} openZoom(c, el); }, 380); });
    el.addEventListener('pointermove', (e) => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) stop(); }); // si sta scorrendo la scheda
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => el.addEventListener(n, stop));
    el.addEventListener('contextmenu', (e) => e.preventDefault()); // niente menu "salva immagine" alla pressione lunga
    el.onclick = (e) => { if (long) { e.preventDefault(); long = false; return; } openZoom(c, el); };
  }
  function openZoom(c, from) {
    if ($('#zoom')) return;
    const src = from && from.querySelector('img'), z = document.createElement('div'); z.id = 'zoom'; z.className = 'zoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', 'Carta da vicino: ' + (c.name || ''));
    z.innerHTML = `<button class="x" id="zx" aria-label="Chiudi">✕</button><div class="zst"><div class="zcard">${src ? `<img src="${esc(src.currentSrc || src.src)}" alt="${esc(c.name || '')}">` : img(c, 'high')}<i class="zglare"></i></div></div>
      <div class="zcap"><b>${esc(c.name || '')}</b><span>${esc(c.setName || '')}${c.localId ? ' · ' + esc(printedNum(c)) + (c.setTotal ? '/' + esc(c.setTotal) : '') : ''}</span><span class="muted">${calm() ? 'Tocca fuori per chiudere' : 'Muovi il dito sulla carta per inclinarla · tocca fuori per chiudere'}</span></div>`;
    document.body.appendChild(z); const card = z.querySelector('.zcard'), back = document.activeElement;
    requestAnimationFrame(() => z.classList.add('in'));
    const tilt = (e) => { if (calm()) return; const r = card.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      card.style.setProperty('--rx', ((0.5 - y) * 22).toFixed(2) + 'deg'); card.style.setProperty('--ry', ((x - 0.5) * 26).toFixed(2) + 'deg'); card.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); card.style.setProperty('--gy', (y * 100).toFixed(1) + '%'); card.classList.add('lit'); };
    const rest = () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); card.classList.remove('lit'); };
    z.addEventListener('pointermove', tilt); z.addEventListener('pointerdown', tilt); z.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') rest(); }); z.addEventListener('pointerleave', rest);
    const close = () => { removeEventListener('keydown', key, true); z.classList.remove('in'); setTimeout(() => z.remove(), calm() ? 0 : 180); try { back && back.focus({ preventScroll: true }); } catch {} };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    addEventListener('keydown', key, true); z.onclick = (e) => { if (!e.target.closest('.zcard')) close(); }; $('#zx').onclick = close;
    try { $('#zx').focus({ preventScroll: true }); } catch {}
  }
  function openSheet(html) {
    resetDrag();
    const was = $('#sheet').classList.contains('open');
    if (!was) { sheetBack = document.activeElement; if (tab === 'home') step({ pp: 'home', d: 1 }); } // dalla Home "indietro" deve chiudere la scheda, non uscire
    $('#pane').innerHTML = html; $('#sheet').classList.add('open'); $('#pane').scrollTop = 0;
    if (!was) { try { $('#pane').focus({ preventScroll: true }); } catch {} }
  }
  function closeSheet() {
    if (!$('#sheet').classList.contains('open')) return;
    $('#sheet').classList.remove('open'); if (here && here.pp === 'home') step(null);
    const back = sheetBack; sheetBack = null;
    setTimeout(() => { if (back && back !== document.body && document.contains(back)) { try { back.focus({ preventScroll: true }); } catch {} } }, 0);
    if (tab === 'coll') viewColl();
    else if (tab === 'home') drawWishAlert();
    else if (tab === 'sets' && S && $('#sg')) { updStats(); drawGrid(); }
    else if (tab === 'search') {
      // v35: aggiornare solo le tessere lascerebbe righe obsolete con Possedute/Mancanti: ridisegna coi filtri attivi.
      // Con Tutte bastano i badge: ridisegnando si tornerebbe alle prime 60 carte dopo "Mostra altre".
      if (redrawSearch && sf.own !== 'all') redrawSearch();
      else document.querySelectorAll('#res .card').forEach((el) => {
        const q = coll[el.dataset.id]; el.classList.toggle('own', !!q); const b = el.querySelector('.badge'); if (b) b.remove();
        if (q) el.insertAdjacentHTML('afterbegin', `<span class="badge">×${q.qty}</span>`);
      });
    }
  }
  $('#sheet .bg').onclick = closeSheet;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !liveCtl && $('#sheet').classList.contains('open')) closeSheet(); });

  // v15: su telefono la scheda si chiude trascinandola in giù (solo se è già in cima).
  const pane = $('#pane'), sbg = $('#sheet .bg');
  let drag = null;
  function resetDrag() { drag = null; pane.style.transform = ''; pane.style.transition = ''; pane.style.animation = ''; sbg.style.opacity = ''; }
  pane.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || pane.scrollTop > 0 || e.target.closest('input,select,textarea,.qty')) { drag = null; return; }
    drag = { y: e.touches[0].clientY, x: e.touches[0].clientX, t: performance.now(), dy: 0, on: false };
  }, { passive: true });
  pane.addEventListener('touchmove', (e) => {
    if (!drag) return;
    const dy = e.touches[0].clientY - drag.y, dx = e.touches[0].clientX - drag.x;
    if (!drag.on) {
      if (dy < 8 || Math.abs(dx) > dy || pane.scrollTop > 0) { if (dy < -4 || Math.abs(dx) > 12) drag = null; return; }
      drag.on = true; pane.style.animation = 'none'; pane.style.transition = 'none';
    }
    if (e.cancelable) e.preventDefault();
    drag.dy = Math.max(0, dy); drag.v = drag.dy / Math.max(1, performance.now() - drag.t);
    pane.style.transform = `translateY(${drag.dy}px)`;
    sbg.style.opacity = String(Math.max(0.2, 1 - drag.dy / (pane.offsetHeight || 600)));
  }, { passive: false });
  pane.addEventListener('touchend', () => {
    if (!drag || !drag.on) { drag = null; return; }
    const close = sheetDrag(drag.dy, drag.v, pane.offsetHeight);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    pane.style.transition = still ? 'none' : 'transform .22s cubic-bezier(.2,.8,.2,1)';
    sbg.style.transition = still ? 'none' : 'opacity .22s ease';
    if (close) {
      pane.style.transform = 'translateY(100%)'; sbg.style.opacity = '0';
      setTimeout(() => { closeSheet(); resetDrag(); sbg.style.transition = ''; }, still ? 0 : 220);
    } else { pane.style.transform = ''; sbg.style.opacity = ''; setTimeout(() => { sbg.style.transition = ''; }, 240); }
    drag = null;
  });
  pane.addEventListener('touchcancel', () => { if (drag && drag.on) resetDrag(); drag = null; });

  /* ---------- v24: immagine da condividere ---------- */
  function loadImg(src) {
    return new Promise((ok, ko) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = ko; i.src = src; });
  }
  async function cardPic(c) { // prima immagine utilizzabile (CORS ok, non generica); null se nessuna
    for (const u of picUrls(c, 'high')) {
      try {
        const i = await loadImg(u); if (isPlaceholderImg(u, i.naturalWidth, i.naturalHeight) || isJaBack(i)) continue;
        const t = document.createElement('canvas'); t.width = t.height = 1; const x = t.getContext('2d'); x.drawImage(i, 0, 0, 1, 1); x.getImageData(0, 0, 1, 1); // lancia se la fonte non permette l'uso
        return i;
      } catch {}
    }
    return null;
  }
  function rrect(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
  async function cardImage(c, cm) {
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'), F = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif';
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1f2b47'); g.addColorStop(1, '#0e1424'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const pic = await cardPic(c);
    const ch = 820, cw = Math.round(ch * 63 / 88), cx = (W - cw) / 2, cy = 70;
    x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 60; x.shadowOffsetY = 24; rrect(x, cx, cy, cw, ch, 26); x.fillStyle = '#172036'; x.fill(); x.restore();
    x.save(); rrect(x, cx, cy, cw, ch, 26); x.clip();
    if (pic) { const s = Math.max(cw / pic.naturalWidth, ch / pic.naturalHeight), dw = pic.naturalWidth * s, dh = pic.naturalHeight * s; x.drawImage(pic, cx + (cw - dw) / 2, cy + (ch - dh) / 2, dw, dh); }
    else { x.fillStyle = '#93a0bd'; x.font = `600 40px ${F}`; x.textAlign = 'center'; x.fillText(fitText(c.name, cw - 60, (t) => x.measureText(t).width), W / 2, cy + ch / 2); }
    x.restore();
    x.textAlign = 'center'; x.fillStyle = '#eef2fb'; x.font = `800 58px ${F}`;
    x.fillText(fitText(c.name, W - 120, (t) => x.measureText(t).width), W / 2, 975);
    x.fillStyle = '#93a0bd'; x.font = `500 32px ${F}`;
    const sub = [c.setName, `#${printedNum(c)}${c.setTotal ? '/' + c.setTotal : ''}`, c.rarity].filter(Boolean).join(' · ');
    x.fillText(fitText(sub, W - 120, (t) => x.measureText(t).width), W / 2, 1025);
    if (cm) {
      x.fillStyle = '#ffcb05'; x.font = `800 92px ${F}`; x.fillText(fmtEUR(cm.price), W / 2, 1140);
      x.fillStyle = '#93a0bd'; x.font = `500 28px ${F}`;
      x.fillText(`Prezzo Cardmarket (tendenza)${cm.updated ? ' · aggiornato ' + String(cm.updated).slice(0, 10) : ''}`, W / 2, 1190);
    } else { x.fillStyle = '#93a0bd'; x.font = `500 32px ${F}`; x.fillText('Prezzo Cardmarket non disponibile', W / 2, 1130); }
    x.font = `800 34px ${F}`; const a = 'Poké', b = 'Price', wa = x.measureText(a).width, wb = x.measureText(b).width, sx = (W - wa - wb) / 2;
    x.textAlign = 'left'; x.fillStyle = '#eef2fb'; x.fillText(a, sx, 1290); x.fillStyle = '#ffcb05'; x.fillText(b, sx + wa, 1290);
    return new Promise((ok) => cv.toBlob((bl) => ok(bl), 'image/png'));
  }
  async function shareCardFile(blob, c) {
    if (!blob) { toast('Immagine non disponibile, riprova'); return; }
    const name = `pokeprice-${String(c.id || 'carta').replace(/[^\w.-]+/g, '_')}.png`;
    let file = null; try { file = new File([blob], name, { type: 'image/png' }); } catch {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: c.name }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Immagine scaricata');
  }

  // v30: se la scheda viene chiusa (Esc, sfondo) o si apre un'altra carta mentre i prezzi arrivano, non riaprirla.
  let cardSeq = 0;
  const cardGone = (my) => my !== cardSeq || !$('#sheet').classList.contains('open');
  async function openCard(id, force) {
    const my = ++cardSeq;
    openSheet(skeleton('sheet', 1, 'Carico prezzi…'));
    try {
      const c = await getCard(id, force);
      if (cardGone(my)) return;
      const cm = pickCM(c.cm, c.variants), tp = pickTCP(c.tp), vars = cmVariants(c.cm, c.variants), eds = editionRows(c.ed);
      const mainEd = cm && !cm.holo && eds.find((e) => e.main && e.trend === cm.trend); if (mainEd && /Unlimited|edizione|Shadowless/.test(mainEd.label)) cm.label = mainEd.label; const xeds = eds.filter((e) => !e.main); // con le edizioni, il prezzo principale è quello di una di loro (es. Holo Unlimited)
      const q = coll[id] ? coll[id].qty : 0;
      const d7 = cm ? pct(cm.avg1 || cm.price, cm.avg7) : null;
      const d30 = cm ? pct(cm.price, cm.avg30) : null;
      const sp = cm ? sparkPoints(cm) : [];
      const vl = variantList(c.variants, coll[id]), vq = variantQty(coll[id]);
      const have = c.variants ? Object.entries(c.variants).filter(([, v]) => v === true).map(([k]) => VAR_LABEL[k] || k) : [];
      const prow = (v) => `<tr><td>${esc(v.label)}</td><td><b>${fmtEUR(v.trend ?? v.avg)}</b></td><td>${fmtEUR(v.low)}</td><td>${fmtEUR(v.avg30)}</td></tr>`;
      const sec = (t, body, cls = '', more = '') => `<section class="cs ${cls}"${more}><h3>${t}</h3>${body}</section>`;
      // v40: la scheda in sezioni (carta, prezzo, prezzi per versione, la tua copia, desideri); tenendo premuta la carta la si guarda da vicino
      openSheet(`<button class="x" id="cx" aria-label="Chiudi">✕</button>
        <div class="ch"><button class="cimg" id="cimg" aria-label="Guarda la carta da vicino">${img(c, 'high')}<span class="cz">${ico('search')}Tieni premuto</span></button>
          <div class="cinfo"><h2>${esc(c.name)}</h2>${c.nameJa && c.nameJa !== c.name ? `<div class="small" lang="ja">${esc(c.nameJa)}</div>` : ''}
            <dl class="cmeta"><div><dt>Set</dt><dd>${esc(c.setName || '—')}</dd></div><div><dt>Numero</dt><dd>${esc(printedNum(c))}${c.setTotal ? '/' + esc(c.setTotal) : ''}</dd></div>${c.rarity ? `<div><dt>Rarità</dt><dd>${esc(c.rarity)}</dd></div>` : ''}${have.length ? `<div><dt>Esiste in</dt><dd>${have.map((v) => `<span class="chip">${esc(v)}</span>`).join(' ')}</dd></div>` : ''}</dl></div></div>
        ${sec('Prezzo', cm ? `<div class="pbig"><div><div class="price">${fmtEUR(cm.price)} <span id="ptag">${q ? condTag(coll[id]) : ''}</span></div>
            <div class="muted small">Cardmarket${cm.label ? ' · ' + esc(cm.label) : ''} · tendenza, tutte le condizioni</div></div>
            <div class="pchg"><span>7 giorni ${chg(d7)}</span><span>30 giorni ${chg(d30)}</span></div></div>
            <div class="est" id="est" hidden></div>${sp.length > 1 ? `${spark(sp, 300, 46)}<div class="muted small">Media a 30 giorni → 7 giorni → ieri → oggi</div>` : ''}`
          : `<div class="muted">${isJa(c.id) ? 'Nessun prezzo per questa carta giapponese: controllalo su Cardmarket.' : c.extra ? 'Promo non ancora presente nella fonte dei prezzi (TCGdex): controlla il prezzo su Cardmarket.' : 'Nessun prezzo Cardmarket per questa carta (può essere troppo recente o non listata).'}</div>`, 'cprice')}
        ${vars.length > 1 || xeds.length || tp ? sec('Prezzi per versione', `${vars.length > 1 || xeds.length ? `<table class="tbl ptbl"><tr><th>Versione</th><th>Tendenza</th><th>Minimo</th><th>Media 30g</th></tr>${vars.map((v, i) => prow(i === 0 && cm && !cm.holo && cm.label ? { ...v, label: cm.label } : v)).join('')}${xeds.length ? `<tr class="tsub"><td colspan="4">Altre edizioni e varianti</td></tr>${xeds.map(prow).join('')}` : ''}</table>
            <div class="muted small">Cardmarket, euro. Aggiornato il ${esc(String((cm && cm.updated) || '—').slice(0, 10))}.${xeds.some((e) => e.label.includes(' / ')) ? ' Le edizioni nella stessa riga hanno un solo prezzo su Cardmarket.' : ''}</div>` : ''}
          ${tp ? `<div class="tpr"><span class="muted small">TCGplayer (dollari)</span>${tp.items.map((i) => `<span class="chip">${esc(tpLabel(i.variant))} <b>${fmtUSD(i.market)}</b></span>`).join('')}</div>` : ''}`) : ''}
        <section class="cs"><h3>La tua collezione</h3>
          ${vl.length ? `<div class="vars" id="vars"><div class="muted small">Copie per versione</div><div class="vgrid" style="--n:${vl.length}">${vl.map((k) => `<div class="vbox v-${k}" data-v="${k}"><span class="vl">${esc(variantLabel(k, c.variants))}</span><div class="vq"><button data-d="-1" aria-label="Togli ${esc(variantLabel(k, c.variants))}">−</button><b>${vq[k]}</b><button data-d="1" aria-label="Aggiungi ${esc(variantLabel(k, c.variants))}">+</button></div></div>`).join('')}</div></div>` : ''}
          <div class="qty${vl.length ? ' tot' : ''}">${vl.length ? `<b id="qv">${q}</b><span class="muted small">copie in totale</span>` : `<button id="m" aria-label="Meno">−</button><b id="qv">${q}</b><button id="p" aria-label="Più">+</button><span class="muted small">copie</span>`}</div>
          <div class="condrow" id="condrow" ${q ? '' : 'hidden'}><span class="muted small">Condizione</span>
            <div class="conds">${CONDITIONS.map((k) => `<button data-cond="${k.id}" class="cond c-${k.id} ${condOf(coll[id]) === k.id ? 'on' : ''}" title="${esc(k.label)}">${k.id}</button>`).join('')}</div>
            <div class="muted small" id="condname">${esc(condLabel(condOf(coll[id])))}</div></div>
          <div class="wt buyrow" id="buyrow" ${q ? '' : 'hidden'}><label class="muted small" for="bui">${ico('coll')}Quanto l’hai pagata (€ a copia)</label>
            <div class="wtin"><span class="eur">€</span><input id="bui" type="text" inputmode="decimal" autocomplete="off" placeholder="es. 4,50" maxlength="10" value="${buyOf(coll[id]) !== null ? esc(buyOf(coll[id]).toFixed(2).replace('.', ',')) : ''}"><button class="btn sec small" id="bus">Salva</button></div>
            <div class="small bumsg" id="bumsg"></div><button class="btn sec small" id="sellb">L’ho venduta</button></div>
          <div class="phx" id="phbox" ${coll[id] || wish[id] ? '' : 'hidden'}>${phBox(id)}</div></section>
        <section class="cs"><h3>Desideri</h3>
          <button class="btn sec small wish ${wish[id] ? 'on' : ''}" id="wb">${wish[id] ? '★ Nei desideri' : '☆ Aggiungi ai desideri'}</button>
          <div class="wt" id="wtrow" ${wish[id] ? '' : 'hidden'}><label class="muted small" for="wti">${ico('bell')}Avvisami quando scende sotto</label>
            <div class="wtin"><span class="eur">€</span><input id="wti" type="text" inputmode="decimal" autocomplete="off" placeholder="es. 10,00" maxlength="10" value="${wishTarget(wish[id]) !== null ? esc(String(wishTarget(wish[id]).toFixed(2)).replace('.', ',')) : ''}"><button class="btn sec small" id="wts">Salva</button></div>
            <div class="small" id="wtmsg"></div></div></section>
        <div class="cmrow"><a class="small cmlink" id="cml" target="_blank" rel="noopener" href="${esc(cardmarketUrl(c.name, cmNum(c)))}">Apri su Cardmarket ↗</a>
          <button class="btn sec small shr" id="shr" aria-label="Condividi la carta come immagine">${ico('share')}Condividi</button></div>
        <div class="foot">Il prezzo è la tendenza di mercato Cardmarket per tutte le condizioni (fonte TCGdex, aggiornata circa una volta al giorno): una copia giocata di solito vale meno. Ogni versione ha il suo prezzo: la versione principale è quella con cui la carta è stampata (es. Holo se esiste solo holo); Reverse e le edizioni hanno righe proprie. La "stima" per condizione usa coefficienti fissi indicativi scelti da PokéPrice (es. EX ×0,85, LP ×0,60), non prezzi Cardmarket. Non sono offerte in tempo reale.</div>`);
      bindZoom($('#cimg'), c);
      // Stima per condizione + link Cardmarket filtrato per la condizione della copia
      const syncCond = () => {
        const e = coll[id], cd = e ? condOf(e) : null, est = $('#est'), a = $('#cml');
        if (a) { a.href = cardmarketUrl(c.name, cmNum(c), cd); a.textContent = cd ? `Offerte ${cd} o migliori su Cardmarket ↗` : 'Apri su Cardmarket ↗'; }
        if (!est) return;
        const v = cm && cd && cd !== 'MT' && cd !== 'NM' ? condEstimate(cm.price, cd) : null;
        est.hidden = v === null;
        if (v !== null) est.innerHTML = `<span class="cond c-${cd}">${cd}</span> La tua copia: <b>${fmtEUR(v)}</b> <span class="lbl">stima</span>`;
      };
      syncCond();
      const syncPH = () => { notePrice(id); const b = $('#phbox'); if (b) { b.hidden = !coll[id] && !wish[id]; b.innerHTML = phBox(id); } };
      $('#cx').onclick = closeSheet;
      const meta = { name: c.name, image: c.image, setName: c.setName };
      const afterQ = () => {
        const n = coll[id] ? coll[id].qty : 0;
        saveColl(); const qv = $('#qv'); qv.textContent = n; $('#condrow').hidden = !n;
        if ($('#ptag')) $('#ptag').innerHTML = n ? condTag(coll[id]) : '';
        const vv = variantQty(coll[id]);
        $('#vars') && $('#vars').querySelectorAll('[data-v]').forEach((b) => { const el = b.querySelector('b'); if (el.textContent !== String(vv[b.dataset.v])) { el.textContent = vv[b.dataset.v]; b.classList.toggle('has', vv[b.dataset.v] > 0); bump(el); } });
        bump(qv); syncCond(); syncPH(); $('#buyrow').hidden = !n; syncBuy();
      };
      const setQ = (n) => { // contatore unico: si cambia la variante Normale (le altre restano)
        const v = variantQty(coll[id]); const r = setVariantQty(coll[id], 'normal', Math.max(0, n - v.reverse - v.holo));
        if (r) coll[id] = { ...r, ...meta }; else delete coll[id];
        afterQ();
      };
      $('#vars') && $('#vars').querySelectorAll('[data-v]').forEach((box) => {
        box.classList.toggle('has', vq[box.dataset.v] > 0);
        box.querySelectorAll('button').forEach((b) => (b.onclick = () => {
          const k = box.dataset.v; const r = setVariantQty(coll[id], k, variantQty(coll[id])[k] + +b.dataset.d);
          if (r) coll[id] = { ...r, ...meta }; else delete coll[id];
          afterQ();
        }));
      });
      $('#condrow').querySelectorAll('[data-cond]').forEach((b) => (b.onclick = () => {
        if (!coll[id]) return;
        coll[id].cond = b.dataset.cond; saveColl();
        $('#condrow').querySelectorAll('[data-cond]').forEach((x) => x.classList.toggle('on', x === b));
        $('#condname').textContent = condLabel(b.dataset.cond);
        if ($('#ptag')) $('#ptag').innerHTML = condTag(coll[id]);
        syncCond();
      }));
      if ($('#m')) { $('#m').onclick = () => setQ((coll[id] ? coll[id].qty : 0) - 1); $('#p').onclick = () => setQ((coll[id] ? coll[id].qty : 0) + 1); }
      const syncWT = () => {
        const m = $('#wtmsg'), t = wishTarget(wish[id]); if (!m) return;
        if (t === null) { m.className = 'small muted'; m.textContent = 'Scrivi un prezzo: quando la media Cardmarket scende sotto, te lo segnalo in Home e in Desideri all\'apertura dell\'app.'; return; }
        if (cm && cm.price <= t) { m.className = 'small wok'; m.innerHTML = `✓ Già sotto il tuo prezzo: ora ${fmtEUR(cm.price)}`; return; }
        m.className = 'small muted'; m.innerHTML = `Avviso attivo sotto <b>${fmtEUR(t)}</b>${cm ? ` · ora ${fmtEUR(cm.price)}` : ' · prezzo non disponibile'}`;
      };
      const saveWT = () => {
        if (!wish[id]) return;
        const raw = $('#wti').value.trim(), v = parseEUR(raw);
        if (raw && v === null) { const m = $('#wtmsg'); m.className = 'small down'; m.textContent = 'Importo non valido: scrivi per esempio 12,50'; return; }
        const before = wishTarget(wish[id]);
        if (v === null) delete wish[id].target; else wish[id].target = v;
        saveWish(); if (v !== null) $('#wti').value = v.toFixed(2).replace('.', ',');
        syncWT(); if (before !== v) toast(v === null ? 'Avviso prezzo tolto' : `Avviso impostato: sotto ${fmtEUR(v)}`);
      };
      syncWT();
      $('#wts').onclick = saveWT;
      // v24: prezzo di acquisto per copia e guadagno/perdita sul valore Cardmarket della voce
      function syncBuy() {
        const m = $('#bumsg'), e = coll[id]; if (!m || !e) return;
        const g = entryGain(e, entryValue(e, c.cm, c.variants));
        if (buyOf(e) === null) { m.className = 'small muted bumsg'; m.textContent = 'Facoltativo: serve per vedere quanto guadagni o perdi rispetto al prezzo Cardmarket.'; return; }
        if (!g) { m.className = 'small muted bumsg'; m.innerHTML = `Speso <b>${fmtEUR(buyOf(e) * e.qty)}</b> · prezzo Cardmarket non disponibile`; return; }
        m.className = 'small bumsg';
        m.innerHTML = `<span class="muted">Speso</span> <b>${fmtEUR(g.cost)}</b>${e.qty > 1 ? ` <span class="muted">(${e.qty} copie)</span>` : ''} · <span class="muted">ora</span> <b>${fmtEUR(g.value)}</b> · <b class="${g.gain >= 0 ? 'up' : 'down'}">${g.gain >= 0 ? '+' : '−'}${fmtEUR(Math.abs(g.gain))} (${fmtPct(g.pct)})</b>`;
      }
      const saveBuy = () => {
        if (!coll[id]) return;
        const raw = $('#bui').value.trim(), v = parseEUR(raw);
        if (raw && v === null) { const m = $('#bumsg'); m.className = 'small down bumsg'; m.textContent = 'Importo non valido: scrivi per esempio 4,50'; return; }
        const before = buyOf(coll[id]);
        if (v === null) delete coll[id].buy; else coll[id].buy = v;
        saveColl(); if (v !== null) $('#bui').value = v.toFixed(2).replace('.', ',');
        syncBuy(); if (before !== v) toast(v === null ? 'Prezzo di acquisto tolto' : `Prezzo di acquisto salvato: ${fmtEUR(v)}`);
      };
      syncBuy();
      $('#bus').onclick = saveBuy;
      $('#sellb').onclick = () => { if (coll[id]) openSale({ id }); };
      $('#bui').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); saveBuy(); e.target.blur(); } };
      $('#bui').onchange = saveBuy;
      // v24: condividi come immagine (preparata subito, così su iPhone il menu Condividi parte al tocco)
      let shareP = null;
      const prepShare = () => (shareP = shareP || cardImage(c, cm).catch(() => null));
      setTimeout(prepShare, 300);
      $('#shr').onclick = async () => {
        const btn = $('#shr'); btn.disabled = true;
        try { await shareCardFile(await prepShare(), c); } finally { if ($('#shr') === btn) btn.disabled = false; }
      };
      $('#wti').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); saveWT(); e.target.blur(); } };
      $('#wti').onchange = saveWT;
      $('#wb').onclick = (e) => {
        if (wish[id]) delete wish[id]; else wish[id] = { name: c.name, image: c.image, setName: c.setName };
        saveWish(); e.target.classList.toggle('on', !!wish[id]); e.target.textContent = wish[id] ? '★ Nei desideri' : '☆ Aggiungi ai desideri';
        $('#wtrow').hidden = !wish[id]; $('#wti').value = ''; syncWT(); drawWishAlert(); syncPH();
      };
    } catch (e) { if (cardGone(my)) return; openSheet(`<button class="x" id="cx" aria-label="Chiudi">✕</button>${errBox(e)}`); $('#cx').onclick = closeSheet; }
  }


  /* ---------- Scanner ---------- */
  // La foto viene letta (OCR) nel browser: nessuna immagine esce dal dispositivo.
  // Si legge il numero stampato in basso (es. 025/165): il totale identifica il set, il numero la carta.
  // v24: versione fissata. v36: due fonti con gli stessi pacchetti npm: alcune reti (es. il DNS di un router) non trovano jsDelivr
  // e senza lettore lo scanner non partiva. Si prova la prima, poi la seconda; funziona quella che risponde.
  const OCR_SRC = ['https://cdn.jsdelivr.net/npm/', 'https://unpkg.com/'].map((b) => ({ host: new URL(b).host, js: b + 'tesseract.js@5.1.1/dist/tesseract.min.js',
    opt: { workerPath: b + 'tesseract.js@5.1.1/dist/worker.min.js', corePath: b + 'tesseract.js-core@5.1.1', langPath: b + '@tesseract.js-data/eng@1.0.0/4.0.0_best_int' } }));
  let ocrSrc = 0;
  let scanLog = [], scanOnFile = null, scanBest = null;
  // v21: bottone "Scansiona la prossima" = etichetta con il campo foto dentro (su iPhone apre la fotocamera solo così, al tocco)
  // v22: se l'ultima foto è stata fatta con l'inquadratura dal vivo, "Scansiona la prossima" riapre quella
  const nextBtn = (cls = '') => liveUsed && canLive() ? `<button class="btn ${cls} nxl">🎯 Scansiona la prossima</button>`
    : `<label class="btn filebtn ${cls}">📷 Scansiona la prossima<input type="file" accept="image/*" capture="environment" class="nxt fileover"></label>`;
  const bindNext = (root) => { if (!root) return;
    root.querySelectorAll('input.nxt').forEach((i) => (i.onchange = (e) => scanOnFile && scanOnFile(e, true)));
    root.querySelectorAll('button.nxl').forEach((b) => (b.onclick = () => openLive(true))); };

  /* v22: inquadratura dal vivo; v36: scanner continuo. La fotocamera resta aperta e legge da sola il numero nella
     cornice: dopo due letture uguali mostra la carta in alto, si aggiunge con un tocco (o da sola in modalità rapida)
     e si passa alla successiva senza chiudere nulla. Il pulsante tondo resta per leggere la foto intera.
     Se la fotocamera non parte, il motivo e cosa fare restano scritti sullo schermo (mai solo un avviso che sparisce). */
  let liveUsed = false, liveCtl = null, scanOnBlob = null;
  const canLive = () => !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const BROWSER = browserName(navigator.userAgent);
  const helpOf = (kind) => camHelp(kind, { ios: IOS, browser: BROWSER, standalone: standalone() });
  // Diario tecnico dello scanner: solo in memoria, esce dal telefono solo se l'utente lo copia.
  const camLog = [], camT0 = Date.now();
  const clog = (m) => { camLog.push(((Date.now() - camT0) / 1000).toFixed(1) + 's ' + m); if (camLog.length > 60) camLog.shift(); };
  const camReport = async () => {
    let perm = 'non disponibile'; try { perm = (await navigator.permissions.query({ name: 'camera' })).state; } catch {}
    return ['PokéPrice ' + APP_V + ' – diagnosi scanner', 'Browser: ' + (BROWSER || '?') + (standalone() ? ' (app sulla Home)' : ''), navigator.userAgent,
      'https: ' + (window.isSecureContext ? 'sì' : 'no') + ' · fotocamera dal vivo: ' + (canLive() ? 'sì' : 'no') + ' · permesso: ' + perm,
      'schermo: ' + innerWidth + '×' + innerHeight, ...camLog].join('\n');
  };
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const closeStream = (st) => { if (st) st.getTracks().forEach((t) => { t.onended = null; t.stop(); }); };
  async function camStream() {
    const ask = (video) => navigator.mediaDevices.getUserMedia({ audio: false, video });
    try { return await ask({ facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1440 } }); }
    catch (e) { // misure o fotocamera posteriore non accettate: si prova senza pretese. Un permesso negato non si richiede.
      if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) throw e;
      clog('fotocamera: ' + ((e && e.name) || e) + ', riprovo senza misure'); return ask(true);
    }
  }
  const FOTO_INPUT = (id, label, cap, cls) => `<label class="btn filebtn ${cls}">${label}<input type="file" accept="image/*" ${cap ? 'capture="environment"' : ''} class="fileover ${id}"></label>`;
  async function openLive(next) {
    if (liveCtl || !canLive()) return;
    const ov = document.createElement('div'); ov.className = 'live'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Inquadra la carta');
    ov.innerHTML = `<video playsinline webkit-playsinline muted autoplay></video><div class="lmask"></div><div class="lframe"><i></i><i></i><i></i><i></i><span class="lnum"></span></div>
      <div class="ltop"><p class="lhint" aria-live="polite">Avvio la fotocamera…</p><div class="lres" hidden></div></div>
      <div class="lalts" hidden></div><div class="lhelp" role="alert" hidden></div>
      <div class="lbar"><button class="btn sec small lx">Chiudi</button><button class="lshot" aria-label="Scatta e leggi la foto intera" disabled><span></span></button><div class="lr"><button class="btn sec small lquick" aria-pressed="false" aria-label="Aggiunta rapida">⚡ Rapida</button><button class="btn sec small ltorch" aria-label="Luce" hidden aria-pressed="false">💡</button></div></div>`;
    document.body.appendChild(ov); document.body.classList.add('nolive-scroll');
    const q = (x) => ov.querySelector(x);
    const video = q('video'), fr = q('.lframe'), hint = q('.lhint'), shot = q('.lshot'), top = q('.ltop'), res = q('.lres'), alts = q('.lalts'), help = q('.lhelp'), quick = q('.lquick');
    video.muted = true; video.playsInline = true;
    let stream = null, done = false, geo = null, run = 0, vote = null, cands = null, weak = new Set(), added = 0, asking = false, adding = false, fast = !!store.get('pp_squick', false), busy = false;
    const say = (m) => { if (hint.textContent !== m) hint.textContent = m; };
    const place = () => {
      const r = ov.getBoundingClientRect(), hb = top.getBoundingClientRect(), bb = q('.lbar').getBoundingClientRect();
      geo = liveFrame(video.videoWidth || 720, video.videoHeight || 1280, r.width, r.height, 0.06, hb.bottom - r.top + 6, r.bottom - bb.top);
      if (!geo) return; const f = geo.frame; fr.style.cssText = `left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px`;
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    // App in secondo piano: si spegne la fotocamera e la si riaccende al ritorno (prima lo scanner si chiudeva).
    const onVis = () => {
      if (document.hidden) { if (stream) { clog('in secondo piano'); run++; closeStream(stream); stream = null; shot.disabled = true; } }
      else if (!stream && !asking && !done && help.hidden) start(); // se la richiesta è ancora aperta non se ne fa un'altra
    };
    function close() {
      if (done) return; done = true; run++; liveCtl = null; clog('chiuso');
      closeStream(stream); stream = null; video.srcObject = null;
      removeEventListener('resize', place); removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis);
      document.body.classList.remove('nolive-scroll'); ov.classList.add('out');
      setTimeout(() => ov.remove(), calm() ? 0 : 200);
      if (cands && $('#scanRes')) showScanResults(cands); // l'ultima carta letta resta nella pagina
      if (added) liveUsed = true;
    }
    // Riquadro di aiuto: resta finché non si risolve, con le alternative sempre a portata di dito.
    function showHelp(kind) {
      const h = helpOf(kind); clog('aiuto: ' + kind); say(kind === 'slow' ? 'Aspetto la fotocamera…' : kind === 'ocr' ? 'Lettore non disponibile' : 'Fotocamera ferma');
      help.innerHTML = `<b>${esc(h.title)}</b><ol>${h.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><div class="qacts"><button class="btn lretry">Riprova</button>${FOTO_INPUT('hshot', '📷 Scatta foto', true, 'sec')}${FOTO_INPUT('hpick', 'Scegli immagine', false, 'sec')}</div>`;
      help.hidden = false;
      help.querySelector('.lretry').onclick = () => { vote = null; weak.clear(); clearRes(); start(); };
      help.querySelectorAll('input').forEach((i) => (i.onchange = (e) => { const f = e.target.files[0]; if (!f) return; clog('foto ricevuta'); cands = null; close(); if (scanOnBlob) scanOnBlob(f, next); }));
    }
    async function start() {
      const my = ++run; help.hidden = true; shot.disabled = true; closeStream(stream); stream = null;
      say('Avvio la fotocamera…'); clog('chiedo la fotocamera'); place();
      const slow = setTimeout(() => { if (my === run) showHelp('slow'); }, 7000); // non annulla la richiesta: può arrivare il permesso
      let st; asking = true; try { st = await camStream(); }
      catch (err) { if (my === run) asking = false; clearTimeout(slow); clog('fotocamera: ' + ((err && err.name) || err)); if (my === run) showHelp((err && err.name) || 'NotReadableError'); return; }
      clearTimeout(slow);
      if (my !== run) { closeStream(st); return; }
      asking = false;
      stream = st; help.hidden = true; const track = st.getVideoTracks()[0];
      if (track) track.onended = () => { if (my === run) { run++; stream = null; shot.disabled = true; showHelp('ended'); } };
      video.srcObject = st;
      // play() non si aspetta: in alcuni browser su iPhone non risponde mai e lo scatto restava spento
      const play = () => { try { const p = video.play(); if (p && p.catch) p.catch((e) => clog('play: ' + (e && e.name))); } catch {} };
      play(); video.onloadedmetadata = () => { play(); place(); };
      for (let i = 0; i < 40 && my === run && !(video.videoWidth && video.readyState >= 2); i++) { await sleep(150); if (i % 10 === 9) play(); }
      if (my !== run) return;
      if (!video.videoWidth) { closeStream(stream); stream = null; showHelp('black'); return; }
      clog(`video ${video.videoWidth}×${video.videoHeight}`); place(); shot.disabled = false;
      // luce (torcia) solo dove il browser la offre
      let caps = {}; try { caps = track.getCapabilities ? track.getCapabilities() : {}; } catch {}
      const tb = q('.ltorch'); tb.hidden = !(caps && caps.torch); tb.setAttribute('aria-pressed', 'false');
      tb.onclick = async () => { const on = tb.getAttribute('aria-pressed') !== 'true'; try { await track.applyConstraints({ advanced: [{ torch: on }] }); tb.setAttribute('aria-pressed', String(on)); } catch {} };
      watch(my);
    }
    const IDLE = 'Metti la carta nella cornice: leggo da solo il numero in basso';
    async function watch(my) {
      let w; say('Carico il lettore (solo la prima volta)…');
      try { w = await ocrWorker(); } catch (e) { clog('lettore: ' + (e.message || e)); if (my === run) { run++; closeStream(stream); stream = null; shot.disabled = true; showHelp('ocr'); } return; }
      if (my !== run) return;
      say(IDLE); let since = Date.now(), reads = 0, names = [], noName = new Set();
      while (my === run) {
        if (busy || !alts.hidden || document.hidden || !geo) { await sleep(200); since = Date.now(); continue; }
        try {
          const zs = liveStrips(geo.src, lang === 'ja'), n = zs.num.length, info0 = parseLoose(await readZone(w, video, zs.num[reads % n], [1, 0.8, 1.3][Math.floor(reads / n) % 3])); // misure diverse a ogni giro
          if (my !== run) return;
          const info = info0 && await plausible(info0) ? info0 : null; vote = scanVote(vote, scanKey(info)); reads++;
          if (reads === 1) clog('prima lettura fatta');
          if (info) names = [];
          if (vote.hit) { clog('letto ' + vote.hit); await found(my, w, info, vote.hit); since = Date.now(); names = []; }
          else if (lang === 'ja') { if (Date.now() - since > 9000 && !busy) say(cands ? 'Pronto per la prossima carta' : 'Non leggo il numero: avvicina la carta, evita i riflessi o premi il pulsante tondo'); } // il nome in giapponese non si legge
          else if (Date.now() - since > 2500 && reads % 4 === 0) {
            // Il numero non si legge: si prova col nome (due letture uguali), poi la versione la sceglie chi ha la carta in mano
            const tries = nameTries(await readZone(w, video, reads % 8 ? zs.name : zs.name2)); if (my !== run) return;
            const seen = names.flat(); names = [...names, tries].slice(-4); let hit = false;
            for (const nm of tries) if (seen.includes(nm) && !noName.has(nm)) { if (nm === lastName || await byName(my, nm)) { hit = nm !== lastName || !!cands; break; } noName.add(nm); if (my !== run) return; }
            if (hit) { names = []; since = Date.now(); } else if (Date.now() - since > 8000 && !busy) say(cands ? 'Pronto per la prossima carta' : 'Non leggo la carta: avvicinala, evita i riflessi o premi il pulsante tondo');
          }
        } catch (e) { clog('lettura: ' + (e.message || e)); if (my !== run) return; dropWorker(); run++; closeStream(stream); stream = null; shot.disabled = true; showHelp('ocr'); return; }
        await sleep(60);
      }
    }
    let lastName = ''; const refused = new Set(); // v39: numeri giapponesi smentiti dalla figura
    async function byName(my, nm) {
      busy = true;
      try {
        const L = await lookupCard({ info: null, name: nm, text: nm, strictName: true, max: 24 }); if (my !== run || !L.length) return false;
        if (cands && fold(cands[0].name).includes(nm)) { lastName = nm; return true; } // è la carta già mostrata
        await getCard(L[0].id).catch(() => null); flushCards(); if (my !== run) return false;
        clog('letto il nome ' + nm); lastName = nm; vote = { hist: [], last: '' }; show(L);
        say(L.length > 1 ? 'Letto solo il nome: tocca “Altre” e scegli la tua' : 'Letto solo il nome: controlla e tocca ＋'); return true;
      } catch { return false; } finally { busy = false; }
    }
    async function found(my, w, info, key) {
      busy = true; say(`Letto ${key}, cerco la carta…`);
      try {
        const ja = lang === 'ja', snap = ja ? mkCanvas(264, 360) : null;
        if (snap) { const g = geo.src; snap.getContext('2d').drawImage(video, g.x, g.y, g.w, g.h, 0, 0, snap.width, snap.height); } // la carta com'è adesso: intanto può cambiare
        let top1 = ''; if (!ja) try { top1 = await readZone(w, video, liveStrips(geo.src, lang === 'ja').name); } catch {}
        if (!ja && nameTries(top1).length === 0) try { top1 += '\n' + await readZone(w, video, liveStrips(geo.src, lang === 'ja').name2); } catch {}
        const L = await lookupCard({ info, name: '', text: '', strictName: false, max: ja ? 24 : 8 }); // dal set più recente
        L.sort((a, b) => { const s = (c) => { const v = nameScore(top1, c.name); return v >= 0.5 ? v : 0; }; return s(b) - s(a); });
        if (my !== run) return;
        // senza una carta con quel numero il ripiego per nome sarebbe un'ipotesi: meglio rileggere
        const ok = L.filter((c) => matchCardNum(c, info.num, info.prefix));
        if (!ok.length) { vote = { hist: [], last: '' }; clearRes(); say(`Nessuna carta ${key}: riprovo a leggere`); return; }
        await getCard(ok[0].id).catch(() => null); flushCards(); if (my !== run) return;
        let sure = !ja && scanSure(ok, top1), ask = false;
        if (ja) { // più set giapponesi hanno lo stesso totale: decide la figura, altrimenti sceglie chi ha la carta in mano
          const { i, no } = await artBest(snap, ok); if (my !== run) return;
          // nessuna candidata somiglia: di solito è un numero letto male (062 → 082). Si rilegge; se esce di nuovo, si chiede
          if (no && !refused.has(key)) { refused.add(key); vote = { hist: [], last: '' }; say('Controllo meglio il numero…'); return; }
          if (i >= 0) { ok.unshift(...ok.splice(i, 1)); await getCard(ok[0].id).catch(() => null); flushCards(); if (my !== run) return; } else ask = ok.length > 1;
        }
        // Una lettura incerta già vista per questa carta non scalza quella sicura (niente avanti e indietro)
        if (!sure && !ask && weak.has(key)) { say('Pronto per la prossima carta'); return; }
        if (!sure) weak.add(key);
        if (navigator.vibrate) try { navigator.vibrate(30); } catch {}
        lastName = fold(ok[0].name); show(ok);
        if (ask) { res.querySelector('.lalt').click(); say(`${ok.length} carte giapponesi hanno questo numero: tocca la tua`); }
        else if (fast && sure) await add(); else say(fast ? 'Non sono sicuro: controlla e tocca ＋' : 'È questa? Tocca ＋ per aggiungerla, o passa alla prossima');
      } catch (e) { if (my === run) { vote = { hist: [], last: '' }; say('Non riesco a cercarla: ' + (e.message || e)); } }
      finally { busy = false; }
    }
    function show(L) {
      cands = L; const b = L[0], bc = cards[b.id], cm = bc && pickCM(bc.cm, bc.variants), own = coll[b.id] ? coll[b.id].qty : 0;
      res.innerHTML = `${img(b, 'low')}<div class="lt"><b>${esc(b.name)}</b><span>${esc(b.setName || (bc && bc.setName) || '')} · #${esc(b.localId)}</span><span class="lp">${cm ? fmtEUR(cm.price) : 'Prezzo non disponibile'}${own ? ` · ne hai ${own}` : ''}</span></div>
        ${L.length > 1 ? `<button class="btn sec small lalt" aria-label="Altre ${L.length - 1} carte possibili">Altre ${L.length - 1}</button>` : ''}<button class="btn small ladd" aria-label="Aggiungi ${esc(b.name)}">＋</button>`;
      res.hidden = false; place();
      res.querySelector('.ladd').onclick = () => add();
      const al = res.querySelector('.lalt'); if (al) al.onclick = () => {
        alts.innerHTML = `<b>Qual è la tua?</b><div class="grid">${L.map((c, i) => `<button class="lc" data-i="${i}">${img(c)}<span class="n">${esc(c.name)}</span><span class="s">${esc(c.setName || c.id)} #${esc(c.localId)}</span></button>`).join('')}</div><button class="btn sec wide lnone">Nessuna di queste</button>`;
        alts.hidden = false;
        alts.onclick = async (e) => { if (e.target.closest('.lnone')) { vote = { hist: [], last: '' }; clearRes(); say('Riprovo a leggere il numero'); return; } const t = e.target.closest('[data-i]'); if (!t) return; const i = +t.dataset.i; alts.hidden = true; await getCard(L[i].id).catch(() => null); flushCards(); if (!done) { show([L[i], ...L.filter((_, j) => j !== i)]); say('Tocca ＋ per aggiungerla'); } };
      };
    }
    async function add() {
      if (!cands || adding) return; const b = cands[0]; adding = true; // un doppio tocco non aggiunge due copie
      try {
        const r = await addScanned(b.id); if (done) return; added++;
        show(cands); res.classList.remove('ok'); void res.offsetWidth; res.classList.add('ok');
        say(`${r.name} aggiunta (×${r.qty}). Passa alla prossima · stessa carta: tocca lo schermo`); count();
      } catch (e) { say('Non riesco ad aggiungerla: ' + (e.message || e)); }
      finally { adding = false; }
    }
    const clearRes = () => { cands = null; res.hidden = true; res.innerHTML = ''; alts.hidden = true; };
    const count = () => { q('.lx').textContent = added ? `Fine · ${added}` : 'Chiudi'; };
    const drawQuick = () => { quick.setAttribute('aria-pressed', String(fast)); };
    quick.onclick = () => { fast = !fast; store.set('pp_squick', fast); drawQuick(); say(fast ? 'Aggiunta rapida attiva: se sono sicuro aggiungo da solo' : 'Aggiunta rapida spenta: confermi tu ogni carta'); };
    // Tocco sull'inquadratura: rilegge anche la stessa carta (per le copie doppie)
    q('.lmask').onclick = fr.onclick = () => { if (!stream || busy) return; vote = { hist: [], last: '' }; weak.clear(); lastName = ''; say('Rileggo la carta…'); };
    liveCtl = close; drawQuick();
    addEventListener('resize', place); addEventListener('keydown', onKey); document.addEventListener('visibilitychange', onVis);
    q('.lx').onclick = close;
    shot.onclick = () => {
      if (!geo || !video.videoWidth) return; place(); clog('scatto');
      const s = geo.src, c = grabZone(video, s, Math.max(s.w, Math.min(1000, s.w * 2.5))); // ritagli piccoli ingranditi: aiuta l'OCR sul numero
      ov.classList.add('flash'); shot.disabled = true; cands = null;
      c.toBlob((b) => { close(); if (b && scanOnBlob) { liveUsed = true; scanOnBlob(b, next); } }, 'image/jpeg', 0.92);
    };
    start();
  }
  // v36: un solo lettore condiviso tra foto e scanner continuo (prima se ne creava uno a ogni foto); si spegne dopo 90 s.
  let ocrP = null, ocrT = null, ocrChain = Promise.resolve();
  function dropWorker() { const p = ocrP; ocrP = null; clearTimeout(ocrT); if (p) p.then((w) => w.terminate()).catch(() => {}); }
  function ocrWorker() {
    if (!ocrP) {
      const t = Date.now(); clog('carico il lettore');
      const one = (src) => { // una fonte: al massimo 45 s; se arriva dopo si spegne
        let late = false; const p = loadTesseract(src.js).then((T) => new Promise((ok, no) => {
          T.createWorker('eng', 1, { ...src.opt, errorHandler: (e) => no(e instanceof Error ? e : new Error(String(e))) }).then(ok, no);
        }));
        p.then((w) => { if (late) w.terminate(); }).catch(() => {});
        return Promise.race([p, new Promise((_, no) => setTimeout(() => { late = true; no(new Error('il lettore non risponde')); }, 45000))]);
      };
      const mine = ocrP = (async () => {
        let err; for (let i = 0; i < OCR_SRC.length; i++) {
          const k = (ocrSrc + i) % OCR_SRC.length;
          try { const w = await one(OCR_SRC[k]); ocrSrc = k; return w; } catch (e) { err = e; clog('lettore da ' + OCR_SRC[k].host + ': ' + ((e && e.message) || e)); }
        }
        throw err instanceof Error ? err : new Error(String(err));
      })();
      mine.then(() => clog('lettore pronto in ' + ((Date.now() - t) / 1000).toFixed(1) + 's'), () => { if (ocrP === mine) ocrP = null; });
    }
    return ocrP;
  }
  function ocrRead(w, canvas, psm, wl, ready) { // una lettura alla volta
    clearTimeout(ocrT); ocrT = setTimeout(() => { if (!liveCtl) dropWorker(); }, 90000);
    const job = ocrChain.then(async () => { await w.setParameters({ tessedit_pageseg_mode: psm, tessedit_char_whitelist: wl ? '0123456789/ABCDEFGHIJKLMNOPQRSTUVWXYZ ' : '' }); const r = await w.recognize(ready ? canvas : enhance(canvas)); return (r && r.data && r.data.text) || ''; });
    ocrChain = job.catch(() => {}); return job;
  }
  // Aggiunge una copia dalla scansione (scanner continuo e risultati nella pagina)
  async function addScanned(id) {
    const c = await getCard(id), qty = (coll[c.id] ? coll[c.id].qty : 0) + 1;
    coll[c.id] = { ...(coll[c.id] || {}), qty, name: c.name, image: c.image, setName: c.setName }; saveColl(); scanLog.push(c.id); renderLog();
    return { name: c.name, qty };
  }
  function loadTesseract(url) {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    return new Promise((res, rej) => {
      const el = document.createElement('script'); el.src = url;
      el.onload = () => (window.Tesseract ? res(window.Tesseract) : rej(new Error('Lettore di testo non disponibile')));
      el.onerror = () => { el.remove(); rej(new Error('Non riesco a caricare il lettore di testo (serve internet)')); };
      document.head.appendChild(el);
    });
  }
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  async function prepImage(file) {
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch { // v36: alcuni browser non accettano l'opzione o non hanno createImageBitmap: si passa da <img>, che rispetta l'orientamento
      const u = URL.createObjectURL(file);
      try { bmp = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('immagine non leggibile')); i.src = u; }); } finally { setTimeout(() => URL.revokeObjectURL(u), 10000); }
    }
    if (!bmp.width || !bmp.height) throw new Error('immagine vuota');
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const W = Math.max(1, Math.round(bmp.width * k)), H = Math.max(1, Math.round(bmp.height * k));
    const raw = mkCanvas(W, H); raw.getContext('2d').drawImage(bmp, 0, 0, W, H);
    const { canvas: full, deg } = straighten(raw);
    const crop = (y0, y1) => { const h = Math.max(1, Math.round(H * (y1 - y0))); const c = mkCanvas(W, h); c.getContext('2d').drawImage(full, 0, Math.round(H * y0), W, h, 0, 0, W, h); return c; };
    return { full, deg, bottom: crop(0.62, 1), top: crop(0, 0.28) };
  }
  // v23: se la carta è storta di qualche grado (stima sui bordi in una copia piccola), la ruota dritta prima della lettura
  function straighten(src) {
    try {
      const k = Math.min(1, 320 / Math.max(src.width, src.height)), w = Math.max(8, Math.round(src.width * k)), h = Math.max(8, Math.round(src.height * k));
      const t = mkCanvas(w, h), tx = t.getContext('2d', { willReadFrequently: true }); tx.drawImage(src, 0, 0, w, h);
      const d = tx.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h); let sum = 0;
      for (let i = 0, j = 0; j < g.length; i += 4, j++) { g[j] = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) | 0; sum += g[j]; }
      const deg = deskewDeg(skewAngle(g, w, h));
      if (!deg) return { canvas: src, deg: 0 };
      const c = mkCanvas(src.width, src.height), cx = c.getContext('2d'), m = Math.round(sum / g.length);
      cx.fillStyle = `rgb(${m},${m},${m})`; cx.fillRect(0, 0, c.width, c.height);
      cx.translate(c.width / 2, c.height / 2); cx.rotate((-deg * Math.PI) / 180); cx.imageSmoothingQuality = 'high';
      cx.drawImage(src, -src.width / 2, -src.height / 2);
      return { canvas: c, deg };
    } catch { return { canvas: src, deg: 0 }; }
  }
  // Scala di grigi + contrasto: aiuta l'OCR sui numeri piccoli
  function enhance(src) {
    const c = mkCanvas(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0);
    const im = x.getImageData(0, 0, c.width, c.height), d = im.data, hist = new Array(256).fill(0);
    for (let i = 0; i < d.length; i += 4) { const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]); d[i] = g; hist[g]++; }
    const n = d.length / 4; let acc = 0, lo = 0, hi = 255;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * 0.02) { lo = v; break; } }
    acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= n * 0.02) { hi = v; break; } }
    const span = Math.max(1, hi - lo);
    for (let i = 0; i < d.length; i += 4) { const g = Math.max(0, Math.min(255, ((d[i] - lo) * 255) / span)); d[i] = d[i + 1] = d[i + 2] = g; }
    x.putImageData(im, 0, 0); return c;
  }
  // v36: contrasto locale per le zone piccole (numero e nome): vedi localContrast in lib.js
  function sharpen(src) {
    const c = mkCanvas(src.width, src.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0);
    const im = x.getImageData(0, 0, c.width, c.height), d = im.data, g = new Uint8Array(c.width * c.height);
    for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const o = localContrast(g, c.width, c.height); for (let i = 0, j = 0; j < o.length; i += 4, j++) d[i] = d[i + 1] = d[i + 2] = o[j];
    x.putImageData(im, 0, 0); return c;
  }
  // Ritaglia una zona (video o foto) alla larghezza adatta al lettore
  const grabZone = (src, z, width) => { const k = Math.min(4, Math.max(0.5, width / z.w)), c = mkCanvas(Math.max(1, Math.round(z.w * k)), Math.max(1, Math.round(z.h * k))), cx = c.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(src, z.x, z.y, z.w, z.h, 0, 0, c.width, c.height); return c; };
  const readZone = (w, src, z, scale = 1) => ocrRead(w, sharpen(grabZone(src, z, z.width * scale)), z.psm, z.wl, true);
  // v39: quale candidata ha la figura inquadrata? Solo dalle fonti che permettono di leggere i punti (TCGdex e Scrydex). -1 = non si può dire
  async function artBest(snap, list) {
    const W = 22, H = 30, px = (src, x, y, w, h) => { const c = mkCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, x, y, w, h, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
    const w = snap.width / 1.12, h = snap.height / 1.12, views = []; // la carta sta nel riquadro con un margine del 6%: si provano piccoli spostamenti e misure
    for (const k of [0.94, 1]) for (const dx of [-0.02, 0, 0.02]) for (const dy of [-0.02, 0, 0.02]) views.push(px(snap, (snap.width - w * k) / 2 + dx * w, (snap.height - h * k) / 2 + dy * h, w * k, h * k));
    const scores = await Promise.all(list.map(async (c) => {
      for (const u of picUrls(c, 'low')) {
        if (/limitlesstcg/.test(u)) continue;
        try { const i = await Promise.race([loadImg(u), sleep(4000).then(() => { throw 0; })]); if (isPlaceholderImg(u, i.naturalWidth, i.naturalHeight) || isJaBack(i)) continue; const p = px(i, 0, 0, i.naturalWidth, i.naturalHeight); return Math.max(...views.map((v) => artScore(v, p))); } catch {}
      }
      return null;
    }));
    clog('figura ' + scores.map((s, i) => `${rawId(list[i].id)} ${s === null ? '?' : s.toFixed(2)}`).join(', '));
    return { i: artPick(scores), no: scores.every((s) => s !== null && s < 0.45) };
  }
  // Totali stampati che esistono davvero: scarta letture come 051/196 o 030/2038. Se l'elenco set manca non si scarta nulla.
  async function plausible(info) {
    if (!info || info.kind !== 'num' || info.prefix) return !!info;
    const sets = await getSets().catch(() => []); return !sets.length || sets.some((s) => s.cardCount && +s.cardCount.official === +info.total);
  }
  async function readPhoto(file, status) {
    status('Preparo la foto…', 'prep');
    const pr = await prepImage(file);
    const prev = $('#scanPrev'); if (prev) { pr.full.style.cssText = 'width:100%;height:170px;object-fit:contain;background:#0e1424;border-radius:12px;margin-top:10px'; const note = []; if (pr.deg) { const p = document.createElement('p'); p.className = 'deskew'; p.textContent = `↻ Foto raddrizzata di ${Math.abs(pr.deg).toLocaleString('it-IT')}°`; note.push(p); } prev.replaceChildren(pr.full, ...note); prev.classList.add('reading'); }
    status('Carico il lettore (la prima volta può volerci un po’)…', 'load');
    const w = await ocrWorker().catch((e) => { const pv = $('#scanPrev'); if (pv) pv.classList.remove('reading'); throw e; }), out = {};
    try {
      const step = async (k, psm, label) => { status(`Leggo ${label}…`, k); out[k] = await ocrRead(w, pr[k], psm); };
      // v36: prima le zone strette dello scanner (carta che riempie la foto), poi la fascia larga
      const zs = liveStrips({ x: 0, y: 0, w: pr.full.width, h: pr.full.height }, lang === 'ja'); status('Leggo il numero…', 'bottom');
      for (const z of zs.num) { const t = await readZone(w, pr.full, z), inf = parseLoose(t); if (inf && inf.kind === 'num' && await plausible(inf)) { out.bottom = `${inf.prefix}${inf.num}/${inf.totalPrefix}${inf.total}`; break; } }
      if (!out.bottom) await step('bottom', '6', 'il numero');
      await step('top', '6', 'il nome');
      if (!parseCollector(out.bottom)) await step('full', '3', 'la carta intera');
    } catch (e) { dropWorker(); throw e; } finally { const pv = $('#scanPrev'); if (pv) pv.classList.remove('reading'); }
    return out;
  }

  // Dalla lettura (numero/totale/nome) alle carte candidate
  async function lookupCard({ info, name, text, max = 8, strictName = false }) {
    let cands = [];
    // v32: anche i numeri con sigla (TG/GG) si risolvono dal totale, non solo i numeri semplici.
    const byTotal = info && info.kind === 'num' && info.total && (!info.prefix || !PROMO_SET[info.prefix]);
    if (byTotal) {
      const sets = await getSets().catch(() => []);
      // v30: dal set più recente (TCGdex li dà dal più vecchio), così il taglio a `max` non butta i più nuovi
      for (const st of sets.filter((x) => x.cardCount && x.cardCount.official === +info.total).reverse()) {
        const full = await getSet(st.id).catch(() => null); if (!full) continue;
        for (const c of full.cards || []) if (matchCardNum(c, info.num, info.prefix)) cands.push({ ...c, setName: full.name, setId: st.id });
      }
    } else if (info && info.kind === 'promo' && PROMO_SET[info.prefix]) {
      const sid = lang !== 'ja' ? PROMO_SET[info.prefix] : { SVP: 'ja:SV-P', MEP: 'ja:M-P' }[info.prefix];
      const full = await getSet(sid).catch(() => null);
      for (const c of (full && full.cards) || []) if (matchCardNum(c, info.num, info.prefix)) cands.push({ ...c, setName: full.name, setId: sid });
    }
    // v33: il nome pesa solo se è affidabile. Con strictName (testo scritto dall'utente) un nome
    // che non corrisponde manda alla ricerca per nome; con il nome letto dall'OCR riordina i candidati.
    if (cands.length && name) {
      const ranked = rankCandidates(cands, { name, strictName, ref: text || name });
      if (ranked.length) cands = ranked;
      else if (strictName) cands = []; // piano B qui sotto
    }
    if (!cands.length && name) { // piano B: nome (e numero, se combacia)
      let list = await byName(name);
      if (info && info.num) {
        const f = list.filter((c) => matchCardNum(c, info.num, info.prefix));
        if (f.length) list = f;
      }
      cands = list.slice(-40).reverse();
    }
    const ref = text || name || '';
    if (ref && cands.length > 1 && !strictName) cands.sort((a, b) => nameScore(ref, b.name) - nameScore(ref, a.name));
    return cands.slice(0, max);
  }

  function viewScan() {
    view.innerHTML = `<div class="summary"><b>Scansiona una carta</b>
      <p class="small muted">Appoggia la carta su un piano chiaro, senza riflessi. Lo scanner legge da solo il numero in basso (es. 025/165).</p>
      ${canLive() ? '<button class="btn wide" id="live">🎯 Apri lo scanner</button>' : `<p class="small muted nolive" role="note">${window.isSecureContext ? 'Questo browser non dà accesso alla fotocamera dal vivo.' : 'La fotocamera dal vivo funziona solo aprendo l’app dal suo indirizzo https (non da un indirizzo http o da un file).'} Usa “Scatta foto”: si apre la fotocamera del telefono.</p>`}
      <div class="tools"><label class="btn filebtn${canLive() ? ' sec' : ''}">📷 Scatta foto<input type="file" accept="image/*" capture="environment" id="shot" class="fileover"></label>
        <label class="btn sec filebtn">Scegli immagine<input type="file" accept="image/*" id="pick" class="fileover"></label></div>
      <details class="camhelp" id="camHelp"><summary>La fotocamera non si apre?</summary><ol>${helpOf(canLive() ? 'NotAllowedError' : window.isSecureContext ? 'none' : 'insecure').steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
        <p class="small muted">Se “Scatta foto” non apre nulla, usa “Scegli immagine”: nel menu dell’iPhone c’è anche “Scatta foto”.</p>
        <button class="btn sec small" id="camDiag">Copia la diagnosi</button></details>
      <div class="scanbar" id="scanBar" hidden><i></i></div><div id="scanStatus" class="muted small" aria-live="polite"></div><div id="scanPrev"></div></div>
      <div class="summary"><b>Oppure cerca per numero</b>
        <p class="small muted">Se la lettura sbaglia, correggi qui. Numero e totale bastano: il totale identifica il set.</p>
        <div class="tools"><input class="filter" id="sn" placeholder="Numero (es. 025)" inputmode="text" style="flex:1 1 40%">
          <input class="filter" id="stt" placeholder="Totale (es. 165)" inputmode="numeric" style="flex:1 1 40%">
          <input class="filter" id="snm" placeholder="Nome (facoltativo)" style="flex:1 1 100%"><button class="btn small" id="sgo">Cerca</button></div></div>
      <div id="scanRes"></div><div id="scanLog"></div>`;
    // v15: messaggio + barra di avanzamento per fase (stage). Senza fase la barra resta com'è; 'err' la nasconde.
    const status = (m, stage) => {
      const e = $('#scanStatus'); if (e) e.textContent = m;
      const b = $('#scanBar'); if (!b || !stage) return;
      if (stage === 'err') { b.hidden = true; return; }
      b.hidden = false; b.classList.toggle('end', stage === 'done');
      b.firstChild.style.width = Math.round(scanProgress(stage) * 100) + '%';
      if (stage === 'done') setTimeout(() => { if (b.classList.contains('end')) b.hidden = true; }, 1200);
    };
    const onFile = (e, next) => { const f = e.target.files[0]; e.target.value = ''; if (f) { clog(`foto: ${f.type || '?'} ${Math.round(f.size / 1024)} KB`); liveUsed = false; onImage(f, next); } };
    const onImage = async (f, next) => {
      if (next) { // foto successiva: pulisco il risultato vecchio e torno in cima, dove si vede la lettura
        const r = $('#scanRes'); if (r) r.innerHTML = '';
        const top = view.querySelector('.summary'); if (top && top.scrollIntoView) top.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
      }
      try { handleScan(await readPhoto(f, status), status); }
      catch (err) { clog('foto non letta: ' + (err.message || err)); const pv = $('#scanPrev'); if (pv) pv.classList.remove('reading'); status('Lettura non riuscita: ' + (err.message || err) + '. Usa la ricerca per numero qui sotto.', 'err'); }
    };
    scanOnFile = onFile; $('#shot').onchange = (e) => onFile(e); $('#pick').onchange = (e) => onFile(e);
    scanOnBlob = onImage; const lv = $('#live'); if (lv) lv.onclick = () => openLive(false);
    // v36: se il tocco non apre nulla la spiegazione è già lì (quando la fotocamera si apre non si vede nemmeno)
    $('#shot').onclick = () => { clog('tocco su Scatta foto'); const e = $('#scanStatus'); if (e) e.textContent = ''; if (IOS) setTimeout(() => { const e = $('#scanStatus'); if (e && !e.textContent) e.textContent = 'Non si è aperta la fotocamera? Usa “Scegli immagine” e poi “Scatta foto” dal menu.'; }, 600); };
    $('#pick').onclick = () => clog('tocco su Scegli immagine');
    $('#camDiag').onclick = async () => { const t = await camReport(); toast((await copyText(t)) ? 'Diagnosi copiata: incollala in chat' : 'Copia non riuscita'); };
    $('#sgo').onclick = () => {
      const num = $('#sn').value.trim(), total = $('#stt').value.trim(), name = $('#snm').value.trim();
      if (!num && !name) return toast('Scrivi almeno il numero o il nome');
      const cl = parseCollector(num && total ? `${num}/${total}` : '');
      runScan({ info: cl || (num ? { kind: 'num', prefix: '', num: num.replace(/\D/g, '') || num, total: '' } : null), name, text: name, strictName: true });
    };
    renderLog();
  }
  async function handleScan(texts, status) {
    const all = Object.values(texts).join('\n');
    const info = parseCollector(texts.bottom) || parseCollector(texts.full || '') || parseCollector(all);
    const name = guessName(texts.top || '') || guessName(texts.full || '');
    const sn = $('#sn'), stt = $('#stt'), snm = $('#snm');
    if (sn && info) sn.value = info.kind === 'promo' ? info.prefix + info.num : (info.prefix || '') + info.num;
    if (stt) stt.value = info && info.kind === 'num' ? info.total : '';
    if (snm) snm.value = name;
    if (status) status('', 'search');
    if (status) status(info ? `Letto: ${info.kind === 'promo' ? info.prefix + ' ' + info.num : info.prefix + info.num + '/' + info.totalPrefix + info.total}${name ? ' · nome: ' + name : ''}` : 'Numero non letto: controlla la foto o scrivilo qui sotto.');
    await runScan({ info, name, text: all, strictName: false });
    if (status) status($('#scanStatus') ? $('#scanStatus').textContent : '', 'done');
  }
  async function runScan(q) {
    const box = $('#scanRes'); if (!box) return;
    const my = nav; box.innerHTML = skeleton('rows', 3, 'Cerco la carta…');
    try {
      if (!q.info && !q.name) { box.innerHTML = '<div class="empty">Non ho letto né il numero né il nome.<br>Prova una foto più ravvicinata o usa la ricerca per numero.</div>'; return; }
      const cands = await lookupCard(q);
      if (my !== nav) return;
      showScanResults(cands);
    } catch (e) { if (my === nav) box.innerHTML = errBox(e); }
  }
  async function showScanResults(cands) {
    const box = $('#scanRes'); if (!box) return;
    if (!cands.length) { box.innerHTML = '<div class="empty">Nessuna carta trovata con questi dati.<br>Controlla numero e totale, o prova con il nome.</div>'; return; }
    await Promise.all(cands.slice(0, 3).map((c) => getCard(c.id).catch(() => null))); flushCards();
    const best = cands[0], bc = cards[best.id], cm = bc && pickCM(bc.cm, bc.variants);
    box.innerHTML = `<div class="summary"><div class="muted small">Risultato migliore</div><div class="top" style="margin-top:8px">${img(best, 'high')}<div style="flex:1;min-width:0">
      <b style="font-size:18px">${esc(best.name)}</b><div class="muted small">${esc(best.setName || (bc && bc.setName) || '')} · #${esc(best.localId)}</div>
      ${cm ? `<div class="price">${fmtEUR(cm.price)}</div><div class="muted small">Trend Cardmarket${cm.holo ? ' (holo)' : ''}</div>` : '<div class="muted small" style="margin-top:8px">Prezzo non disponibile</div>'}
      <div class="qacts" id="qacts"><button class="btn" id="qa">＋ Aggiungi</button><button class="btn sec" id="qd">Dettagli</button></div>
      <div class="small muted" id="qn" style="margin-top:6px">${coll[best.id] ? 'In collezione: ×' + coll[best.id].qty : ''}</div></div></div></div>
      ${cands.length > 1 ? '<p class="muted small">Non è questa? Tocca un’altra possibile:</p><div class="grid" id="alt"></div>' : ''}`;
    scanBest = best.id;
    $('#qd').onclick = () => openCard(best.id);
    $('#qa').onclick = async () => {
      try {
        const r = await addScanned(best.id);
        $('#qn').textContent = 'In collezione: ×' + r.qty; toast(`${r.name} aggiunta (×${r.qty})`);
        const qa = $('#qa'), acts = $('#qacts');
        if (acts && !acts.querySelector('input.nxt')) { // v21: dopo l'aggiunta il passo naturale è la carta successiva
          qa.textContent = '＋ Un’altra copia'; qa.className = 'btn sec';
          acts.insertAdjacentHTML('afterbegin', nextBtn('pop')); bindNext(acts);
        }
      } catch (e) { toast('Non riesco ad aggiungerla: ' + (e.message || e)); }
    };
    const alt = $('#alt');
    if (alt) {
      alt.innerHTML = cands.slice(1).map((c) => `<div class="card" data-id="${esc(c.id)}">${img(c)}<div class="n">${esc(c.name)}</div><div class="s">${esc(c.setName || c.id)} #${esc(c.localId)}</div></div>`).join('');
      alt.onclick = (e) => { const t = e.target.closest('.card'); if (!t) return; const i = cands.findIndex((c) => c.id === t.dataset.id); showScanResults([cands[i], ...cands.filter((_, j) => j !== i)]); };
    }
  }
  function renderLog() {
    const el = $('#scanLog'); if (!el) return;
    if (!scanLog.length) { el.innerHTML = ''; return; }
    const groups = scanLogGroups(scanLog);
    let val = 0, priced = 0;
    for (const g of groups) { const cm = cards[g.id] && pickCM(cards[g.id].cm, cards[g.id].variants); if (cm) { val += cm.price * g.n; priced++; } }
    el.innerHTML = `<div class="summary slog"><div class="slh"><b>Aggiunte in questa sessione: ${scanLog.length}</b>${priced ? `<span class="muted small">≈ ${fmtEUR(val)} trend Cardmarket</span>` : ''}</div>
      <div class="slrows">${groups.map((g) => { const c = cards[g.id] || (coll[g.id] ? { id: g.id, ...coll[g.id] } : { id: g.id }); const cm = cards[g.id] && pickCM(cards[g.id].cm, cards[g.id].variants);
        return `<div class="row" data-id="${esc(g.id)}">${img(c, 'low', g.id)}<div class="t"><b>${esc(c.name || g.id)}</b><span class="muted small">${esc(c.setName || g.id)}${c.localId ? ' #' + esc(c.localId) : ''} · ×${g.n}</span></div><div class="p"><b>${cm ? fmtEUR(cm.price) : '—'}</b><button class="unq" data-un="${esc(g.id)}" aria-label="Togli una copia di ${esc(c.name || g.id)}">−</button></div></div>`; }).join('')}</div>
      <div class="qacts">${nextBtn()}<button class="btn sec small" id="undo">Annulla l’ultima</button></div></div>`;
    bindNext(el);
    $('#undo').onclick = () => undoScan();
    el.querySelector('.slrows').onclick = (e) => {
      const u = e.target.closest('[data-un]'); if (u) { e.stopPropagation(); return undoScan(u.dataset.un); }
      const r = e.target.closest('.row'); if (r) openCard(r.dataset.id);
    };
  }
  // Annulla una copia aggiunta dallo scanner (l'ultima, o l'ultima di quella carta)
  function undoScan(id) {
    const r = scanLogRemove(scanLog, id); if (!r.id) return renderLog();
    scanLog = r.log;
    if (coll[r.id]) { const e = scanUndoEntry(coll[r.id]); if (e) coll[r.id] = e; else delete coll[r.id]; saveColl(); }
    const nm = (cards[r.id] && cards[r.id].name) || r.id;
    toast(`Tolta una copia di ${nm}`); renderLog();
    const qn = $('#qn'); if (qn && scanBest === r.id) qn.textContent = coll[r.id] ? 'In collezione: ×' + coll[r.id].qty : '';
  }

  /* ---------- v27 (L5): accessibilità ---------- */
  // Carte, righe e set sono <div> toccabili: diventano raggiungibili con Tab e si aprono con Invio o Spazio.
  const TAPPABLE = '.card[data-id],.row[data-id],.set[data-id]';
  const markTappable = (root) => root.querySelectorAll(TAPPABLE).forEach((el) => {
    if (el.hasAttribute('tabindex')) return;
    el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button');
    const n = el.querySelector('.n, .t b'); if (n && !el.hasAttribute('aria-label')) el.setAttribute('aria-label', n.textContent.trim());
  });
  if ('MutationObserver' in window) {
    const mo = new MutationObserver(() => { markTappable(view); markTappable($('#pane')); });
    mo.observe(view, { childList: true, subtree: true }); mo.observe($('#pane'), { childList: true, subtree: true });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest && e.target.closest(TAPPABLE);
    if (el && el === e.target) { e.preventDefault(); el.click(); }
  });

  /* ---------- avvio ---------- */
  $('#home').onclick = () => setTab('home');
  $('#lang').value = lang;
  $('#lang').onchange = async (e) => {
    const v = e.target.value; if (v === 'ja') { try { await loadJa(); } catch { e.target.value = lang; toast('Carte giapponesi non disponibili: controlla la connessione'); return; } }
    lang = v; store.set('pp_lang', lang); mem.clear(); setTab(tab);
  };
  const boot = () => { const st = history.state; here = st && st.pp ? st : null; cur = here ? here.d : 0; // ricaricando la pagina si resta dove si era
    if (here && here.pp === 'set') openSet(here.id, true); else setTab(here ? here.pp : 'home', true); };
  if (lang === 'ja' || hasJaCards()) loadJa().catch(() => {}).then(() => { boot(); checkWishAlerts(); }); else { boot(); checkWishAlerts(); }
  try { if (Object.keys(coll).length && navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch {}
  if (!store.set('pp_ok', 1)) { saveBroken = true; drawSaveBar(); } // v25: memoria non scrivibile (es. navigazione privata)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  window.__pp = { backupText, openAdd, openCard, setTab, handleScan, lookupCard, get scanLog() { return scanLog; }, get coll() { return coll; }, get wish() { return wish; }, get saveBroken() { return saveBroken; } }; // per i test
})();
