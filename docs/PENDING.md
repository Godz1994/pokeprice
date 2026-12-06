# PokéPrice – Attività in sospeso

File corto per chi lavora sull'app: leggerlo per primo, aggiornarlo prima di chiudere. Il dettaglio delle attività vecchie (A–K, v11–v23) e il registro completo sono in `docs/registro.md`: aprirlo solo se serve.
Cartelle (dalla v28): `app/` l'app pubblicata (index.html, app.js, lib.js, style.css, sw.js, manifest, icone) · `docs/` questo file, registro e documenti · `tests/` test e package.json · `tools/` script di verifica · `.github/workflows/` test e pubblicazione.
Stati: `DA FARE` · `IN CORSO` · `FATTO (online)` · `BLOCCATO` · `SOLO MATTEO` · `PROPOSTA`

## Regole fisse
- Prezzi da TCGdex (Cardmarket €, TCGplayer $), aggiornati circa una volta al giorno: mai "tempo reale". TCGdex NON dà prezzi per condizione (la stima per condizione usa coefficienti fissi, sempre etichettata "stima").
- Dal cloud TCGdex, pokemontcg.io, Limitless e il sito live NON sono raggiungibili: si prova con dati simulati e non si dichiarano mai prove con dati veri.
- Compatibilità: dati e backup già salvati dagli utenti devono continuare a funzionare. Campi nuovi sempre opzionali.
- Stile: app semplice, intuitiva, professionale, riferita a Cardmarket. Prima iPhone (390px), poi desktop (1440px). Ogni modifica alla Home vale per mobile e desktop. Rispettare `prefers-reduced-motion`.
- Test prima di pubblicare: `npm test` dentro `tests/` (dalla cartella principale: `npm --prefix tests test`) (test di lib.js + test dell'interfaccia con Playwright, TCGdex e immagini simulati, 390px e 1440px, nessun errore in console). Aggiungere test per ogni cosa nuova.
- A ogni pubblicazione alzare `CACHE` in `app/sw.js`. Pubblica il workflow `pubblica` (GitHub Pages, sorgente "GitHub Actions") a ogni push su main: va online solo la cartella `app/`, l'indirizzo resta lo stesso.
- Non inventare dati, formati o coperture.

## Formati salvati (localStorage)
- `pp_coll`: id → `{ qty, name, image, setName, cond?, v?, buy? }` — `cond` condizione (MT…PO, assente = NM), `v` copie per variante `{normal, reverse, holo}` con `qty` = totale, `buy` prezzo di acquisto per UNA copia in € (v24). Nel backup a codice: `k` condizioni, `v` [reverse, holo], `b` acquisto, `t` soglie desideri. CSV: colonna `acquisto_eur` in fondo.
- `pp_wish`: id → `{ name, image, setName, target? }` (`target` soglia avviso €).
- `pp_csort` ordine scelto in Possedute (v24); `pp_ssort` ordine dei risultati di Cerca (v26); `pp_bkp` istante dell'ultimo backup su file, `pp_bsnooze` promemoria rinviato fino a, `pp_ok` prova di scrittura (v25); `pp_hist` valore totale per giorno; `pp_phist` storico prezzo per carta (solo dispositivo); `pp_cards` cache carte/prezzi (TTL 6 h).
- Backup a codice: vedi `toCode`/`parseBackup` in lib.js.

## Attività aperte
Piano del 4/12 sera (dettagli e stime in `piano-dopo-v23.md` nei file del progetto).

- R1 Snellire PENDING.md — FATTO (v24)
- R2 Test interfaccia salvato nel repo (`tests/ui.test.js`, `npm test`) — FATTO (v24)
- P1 Prezzo di acquisto e guadagno/perdita — FATTO (v24)
- L3 Ricerca, filtro per set e ordinamento in Collezione — FATTO (v24)
- P3 Condividi carta come immagine — FATTO (v24)
- L2 Versione Tesseract fissata — FATTO (v24)
- L1 Collezione che può sparire senza avviso — FATTO (v27)
- P2 Modalità senza rete con "prezzi del gg/mm" — FATTO (v27)
- L4 Cerca per numero/totale e filtri nei risultati — FATTO (v27)
- L5 Accessibilità (prima passata: tastiera, ruoli, focus, tocchi 44px) — FATTO (v27)
- P5 Statistiche per set/rarità — FATTO (v27)
- P4 Esportazione verso lista desideri Cardmarket (formato da verificare con Matteo) — PROPOSTA
- R3 Test automatici a ogni push (GitHub Actions, `.github/workflows/test.yml`) — FATTO (primo giro verde il 5/12)
- I Controllo carte scritte a mano — BLOCCATO (serve il PC di Matteo)
- K Prova con carte e foto vere — SOLO MATTEO

## Registro (solo le ultime righe; il resto in docs/registro.md)
- 2026-12-06 – Riordino cartelle (v28, richiesta di Matteo) – app spostata in `app/`, PENDING.md in `docs/`, package.json in `tests/`, tolti `.nojekyll` e lo zip della v3 (identico al primo commit); pubblicazione passata al workflow `pubblica` (Pages da GitHub Actions, stesso indirizzo, dati e icona sull'iPhone invariati); CACHE pokeprice-v28 senza modifiche al codice dell'app. Test: Node e interfaccia OK in locale. Da fare SOLO MATTEO: Settings → Pages → Source: GitHub Actions, poi unione su main. Rami vecchi aperti (es. feat/l4-ricerca): all'unione git riconosce gli spostamenti, controllare eventuali conflitti.
- 2026-12-05 20:30 – L1, P2, L4, P5, L5 (v27, richiesta di Matteo; opencode non usabile dal cloud: rete bloccata) – L1: se il salvataggio di collezione/desideri fallisce si libera la cache prezzi e si riprova, poi barra rossa fissa "Non riesco a salvare" con "Salva un backup ora" (anche all'avvio se la memoria non è scrivibile); promemoria in Home e in Possedute (mai fatto backup con 3+ carte, o più vecchio di 14 giorni; "Più tardi" = 7 giorni); "Salva backup" usa il menu Condividi su telefono (iPhone: Salva in File) e il download su computer; in Backup "Ultimo backup su file: …"; su iPhone fuori dall'app installata invito e 3 passi per aggiungerla alla Home (con backup e importazione, perché ha dati separati); `navigator.storage.persist()` solo con carte in collezione. P2: in Possedute "prezzi del 3 dic" e, senza rete, riquadro "Sei senza rete" con valori dagli ultimi prezzi salvati; niente punto di storico del valore con prezzi vecchi. L4: Cerca accetta "025/165", "Pikachu 025/165", "SVP 050"; solo "025" spiega di aggiungere il totale; risultati con filtro per set e ordine (recenti, prezzo ↑/↓ che scarica i prezzi dei primi 60, nome) e prezzo sulle tessere. P5: riquadro apribile "Statistiche" in Possedute (5 carte più care per copia, valore per set e per rarità con barre). L5: carte/righe/set raggiungibili con Tab e apribili con Invio/Spazio, ruolo e nome, focus visibile, aria-current sulla scheda attiva, zone di tocco ≥44px (bottoni piccoli, ✕, −/+, condizioni in altezza). Test: Node 90/90 OK (+7), interfaccia 390 (iPhone simulato)/1440/390 riduci movimento OK con i nuovi controlli, nessun errore console, niente scroll orizzontale. Pubblicato: sì, su main (CACHE pokeprice-v27). NON provato con dati veri: menu Condividi con file .json su iPhone/Brave, cancellazione reale dei dati da parte di Safari/Brave, Aggiungi alla Home su Brave iOS, TCGdex reale (set veri con lo stesso totale, prezzi veri nell'ordine per prezzo), lettore di schermo vero (VoiceOver). Le condizioni MT…PO restano larghe 36–42px (alte 44). R3 fatto subito dopo: workflow `test` a ogni push, primo giro su GitHub verde. Prossimo: P4 con Matteo (formato lista desideri Cardmarket).
- 2026-12-04 19:50 – R1, R2, P1, L3, P3, L2 (v24, richiesta di Matteo) – PENDING.md accorciato (archivio in docs/registro.md); test interfaccia salvato in tests/ui.test.js (`npm test`); prezzo di acquisto per copia nella scheda carta con guadagno/perdita (scheda, righe e riepilogo Collezione, backup a codice `b`, CSV `acquisto_eur`, import elenco CSV); ricerca, filtro per set e ordine (valore, guadagno, nome, set) in Possedute; "Condividi" nella scheda = immagine PNG 1080×1350 (carta, set, prezzo Cardmarket, data) con menu Condividi o download; Tesseract fissato a 5.1.1; corretto bug v15–v23: con 2+ giorni di storico la Collezione si fermava con un errore (assegnazione a costante) e non aggiornava prezzi e storico. Test: Node 83/83 OK, interfaccia 390/1440/390 riduci movimento OK, nessun errore console, niente scroll orizzontale. Pubblicato: pull request (in attesa dell'ok di Matteo per main). NON provato con dati veri: immagini TCGdex vere nel disegno condiviso (se TCGdex non permette l'uso da canvas l'immagine esce col solo nome), menu Condividi su iPhone/Brave, tesseract.js 5.1.1 da jsDelivr. Prossimo: L1 (avvisi salvataggio e promemoria backup).
