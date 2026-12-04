# PokéPrice – Attività in sospeso

File corto per chi lavora sull'app: leggerlo per primo, aggiornarlo prima di chiudere. Il dettaglio delle attività vecchie (A–K, v11–v23) e il registro completo sono in `docs/registro.md`: aprirlo solo se serve.
Stati: `DA FARE` · `IN CORSO` · `FATTO (online)` · `BLOCCATO` · `SOLO MATTEO` · `PROPOSTA`

## Regole fisse
- Prezzi da TCGdex (Cardmarket €, TCGplayer $), aggiornati circa una volta al giorno: mai "tempo reale". TCGdex NON dà prezzi per condizione (la stima per condizione usa coefficienti fissi, sempre etichettata "stima").
- Dal cloud TCGdex, pokemontcg.io, Limitless e il sito live NON sono raggiungibili: si prova con dati simulati e non si dichiarano mai prove con dati veri.
- Compatibilità: dati e backup già salvati dagli utenti devono continuare a funzionare. Campi nuovi sempre opzionali.
- Stile: app semplice, intuitiva, professionale, riferita a Cardmarket. Prima iPhone (390px), poi desktop (1440px). Ogni modifica alla Home vale per mobile e desktop. Rispettare `prefers-reduced-motion`.
- Test prima di pubblicare: `npm test` (test di lib.js + test dell'interfaccia con Playwright, TCGdex e immagini simulati, 390px e 1440px, nessun errore in console). Aggiungere test per ogni cosa nuova.
- A ogni pubblicazione alzare `CACHE` in `sw.js`.
- Non inventare dati, formati o coperture.

## Formati salvati (localStorage)
- `pp_coll`: id → `{ qty, name, image, setName, cond?, v?, buy? }` — `cond` condizione (MT…PO, assente = NM), `v` copie per variante `{normal, reverse, holo}` con `qty` = totale, `buy` prezzo di acquisto per UNA copia in € (v24). Nel backup a codice: `k` condizioni, `v` [reverse, holo], `b` acquisto, `t` soglie desideri. CSV: colonna `acquisto_eur` in fondo.
- `pp_wish`: id → `{ name, image, setName, target? }` (`target` soglia avviso €).
- `pp_csort` ordine scelto in Possedute (v24); `pp_hist` valore totale per giorno; `pp_phist` storico prezzo per carta (solo dispositivo); `pp_cards` cache carte/prezzi (TTL 6 h).
- Backup a codice: vedi `toCode`/`parseBackup` in lib.js.

## Attività aperte
Piano del 4/12 sera (dettagli e stime in `piano-dopo-v23.md` nei file del progetto).

- R1 Snellire PENDING.md — FATTO (v24)
- R2 Test interfaccia salvato nel repo (`tests/ui.test.js`, `npm test`) — FATTO (v24)
- P1 Prezzo di acquisto e guadagno/perdita — FATTO (v24)
- L3 Ricerca, filtro per set e ordinamento in Collezione — FATTO (v24)
- P3 Condividi carta come immagine — FATTO (v24)
- L2 Versione Tesseract fissata — FATTO (v24)
- L1 Collezione che può sparire senza avviso (avviso salvataggio fallito, promemoria backup, invito "Aggiungi alla Home" su iPhone) — PROPOSTA
- P2 Modalità senza rete con "prezzi del gg/mm" — PROPOSTA
- L4 Cerca per numero/totale e filtri nei risultati — PROPOSTA
- L5 Accessibilità — PROPOSTA
- P5 Statistiche per set/rarità — PROPOSTA
- P4 Esportazione verso lista desideri Cardmarket (formato da verificare con Matteo) — PROPOSTA
- R3 Test automatici a ogni push (GitHub Actions) — PROPOSTA
- I Controllo carte scritte a mano — BLOCCATO (serve il PC di Matteo)
- K Prova con carte e foto vere — SOLO MATTEO

## Registro (solo le ultime righe; il resto in docs/registro.md)
- 2026-12-04 19:50 – R1, R2, P1, L3, P3, L2 (v24, richiesta di Matteo) – PENDING.md accorciato (archivio in docs/registro.md); test interfaccia salvato in tests/ui.test.js (`npm test`); prezzo di acquisto per copia nella scheda carta con guadagno/perdita (scheda, righe e riepilogo Collezione, backup a codice `b`, CSV `acquisto_eur`, import elenco CSV); ricerca, filtro per set e ordine (valore, guadagno, nome, set) in Possedute; "Condividi" nella scheda = immagine PNG 1080×1350 (carta, set, prezzo Cardmarket, data) con menu Condividi o download; Tesseract fissato a 5.1.1; corretto bug v15–v23: con 2+ giorni di storico la Collezione si fermava con un errore (assegnazione a costante) e non aggiornava prezzi e storico. Test: Node 83/83 OK, interfaccia 390/1440/390 riduci movimento OK, nessun errore console, niente scroll orizzontale. Pubblicato: pull request (in attesa dell'ok di Matteo per main). NON provato con dati veri: immagini TCGdex vere nel disegno condiviso (se TCGdex non permette l'uso da canvas l'immagine esce col solo nome), menu Condividi su iPhone/Brave, tesseract.js 5.1.1 da jsDelivr. Prossimo: L1 (avvisi salvataggio e promemoria backup).
