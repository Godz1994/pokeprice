# PokéPrice – Attività in sospeso

File di lavoro per le esecuzioni notturne. **Ogni esecuzione lo legge per primo e lo aggiorna prima di chiudere.**
Piano del 3/12/2026 (richiesta di Matteo): pubblicare direttamente su `main` (sito live https://godz1994.github.io/pokeprice/) così Matteo vede i miglioramenti dal sito. Scadenza: **4/12/2026 ore 11:00** (ora italiana). Esecuzioni ogni ora dalle 23:07 alle 10:07.

Stati: `DA FARE` · `IN CORSO` · `FATTO (online)` · `BLOCCATO` · `SOLO MATTEO`

## Regole fisse
- Si pubblica su `main` **solo con tutti i test verdi** (test Node + test interfaccia). Se qualcosa non passa, non si pubblica: si annulla e si scrive nel registro.
- Prima di ogni push: `git pull --rebase origin main` (un'esecuzione precedente può aver pubblicato). A ogni pubblicazione alzare `CACHE` in `sw.js` (pokeprice-v11, v12, …).
- Prezzi da TCGdex (Cardmarket €, TCGplayer $), aggiornati circa una volta al giorno: mai promettere tempo reale.
- **TCGdex NON dà prezzi per condizione.** Non inventare prezzi per stato: vedi attività B.
- Dal cloud TCGdex, pokemontcg.io, Limitless e il sito live NON sono raggiungibili (verificato il 3/12/2026). Tutto si prova con dati simulati; nessuna esecuzione può dichiarare di aver controllato dati veri.
- Non dichiarare coperture o dati non verificati. Non inventare formati di altre app.
- Stile: Matteo vuole un'app semplice, intuitiva, professionale, "catchy", riferita a Cardmarket. Usa Brave e iPhone: provare sempre anche a larghezza 390px. Rispettare `prefers-reduced-motion`.
- Una attività (o un pezzo chiaro di una) per esecuzione, finita e testata.
- **Home: ogni modifica vale sia su mobile sia su desktop** (richiesta di Matteo 3/12). Se cambi la Home per il telefono, adegua anche il desktop e viceversa; prova sempre entrambe (390px e 1440px).

## Attività (in ordine di priorità)

### A. Home: hero a tutta prima schermata con i 4 Pokémon — FATTO (online, v11)
Fatto il 3/12 sera (v11): hero alto quanto la prima schermata (100svh meno barra e menu) su iPhone; su desktop (≥900px) hero largo fino a 1180px con sfondo sfocato + carta intera nitida a destra (mai oltre la sua misura, con leggera rotazione ed entrata laterale), testo a sinistra; entrata morbida dei testi; immagini `high` TCGdex con riserva `_hires` pokemontcg.io; tutto disattivato con `prefers-reduced-motion`. Da controllare da Matteo sul sito: resa delle illustrazioni vere su iPhone e PC.
Rayquaza VMAX, Pikachu ex, Gengar VMAX, Mewtwo ex (vedi v10: carosello con illustrazioni vere ed etichetta prezzo). Obiettivo: prima schermata piena, immagini alla massima risoluzione disponibile (es. versione `high` di TCGdex o `_hires` di pokemontcg.io, con riserva), layout più curato, animazioni d'ingresso. Nota onesta: non esiste una "foto full HD" ufficiale riutilizzabile; le illustrazioni delle carte sono ~600–750 px di larghezza, quindi su schermi grandi vanno composte (sfondo sfocato + ritaglio) e non stirate. Le immagini non sono verificabili dal cloud: Matteo controlla dal sito.

### B. Prezzo in base alla condizione — FATTO (online, v12)
Fatto il 3/12 (v12): in lib.js `COND_FACTOR` (MT 1, NM 1, EX 0,85, GD 0,70, LP 0,60, PL 0,45, PO 0,30; coefficienti fissi indicativi scelti da PokéPrice, NON dati Cardmarket), `condEstimate()` e `cardmarketUrl()`. Nella scheda carta, se la copia è EX…PO compare "La tua copia: € x STIMA" sotto il trend vero; il link diventa "Offerte EX o migliori su Cardmarket" con `&minCondition=N` (MT=1…PO=7). Nota a piè di scheda aggiornata. Da verificare da Matteo: che Cardmarket applichi davvero `minCondition` partendo dalla pagina di ricerca (non verificabile dal cloud). Il valore totale della collezione resta sul trend (non usa la stima).
Matteo ha scelto il 3/12 alle 19:39: (1) link Cardmarket già filtrato per la condizione della carta **e** (2) stima in app per condizione con coefficienti fissi, sempre etichettata "stima" accanto alla media vera, con nota breve sull'origine. Coefficienti in un'unica tabella in lib.js, con test. Il parametro di filtro condizione dell'URL Cardmarket non è verificabile dal cloud: segnarlo nel registro.
Ricerca fonti gratuite (vedi docs/fonti-prezzi.md): nessuna dà prezzi Cardmarket € per condizione; esistono solo prezzi USA (TCGplayer $) per condizione con chiave (JustTCG, TCG API). Matteo (3/12 19:45): NO ai prezzi USA, si resta su Cardmarket. Niente JustTCG né chiavi.

### A2. Slideshow della Home più grande e più animato — FATTO (online, v13)
Fatto il 3/12 sera (v13). Telefono: hero da bordo a bordo, alto esattamente fino al menu in basso; illustrazione con zoom lento + spostamento diverso per ogni carta, dissolvenza, parallasse allo scroll, swipe con il dito (avanti/indietro), contatore "01 / 04", etichetta prezzo che rientra a ogni cambio. Desktop: hero largo fino a 1600px e alto quasi tutta la finestra (fino a 1000px), carta grande (fino a 825px di altezza, mai oltre la sua misura) con inclinazione 3D che segue il mouse, la carta successiva che si affaccia dietro, uscita laterale della precedente, sfondo sfocato con zoom lento; frecce ← → da tastiera. Tutto il movimento spento con `prefers-reduced-motion`. Da controllare da Matteo sul sito: resa con le illustrazioni vere (ritagli su iPhone, nitidezza su PC) e fluidità dello swipe su iPhone/Brave.
Richiesta di Matteo 3/12 19:53: lo slideshow deve essere molto più grande, più animato e prendere molto più schermo di adesso, su mobile E su desktop. Idee: su desktop carta/illustrazione molto più grande (altezza vicina a tutta la prima schermata, la carta ancora non stirata oltre la sua risoluzione: ingrandire l'area, lo sfondo sfocato e la composizione), su mobile illustrazione che riempie quasi tutta la prima schermata; transizioni più ricche tra una slide e l'altra (dissolvenza + zoom lento tipo Ken Burns, leggero parallasse, entrata del testo e dell'etichetta prezzo), indicatori/puntini e scorrimento con il dito. Tutto spento con `prefers-reduced-motion`. Matteo controlla la resa vera dal sito.

### C. UX/UI e animazioni su tutte le pagine — FATTO (online, v14–v16)
Fatto il 4/12 alle 02:15 (v16, terza e ultima parte): ripasso di Set e Collezione a 390px senza cambiare l'impaginazione. Filtri a segmenti sempre su una riga ("Non iniziati" andava a capo e allungava la barra); contatore "7/21" dei set con stile proprio (prima prendeva per errore lo stile vetro dell'etichetta della Home); nome set, sottotitolo e barra con spaziature regolari; in Collezione titolo di lista "Le tue carte · dalla più preziosa" e in Desideri "Carte desiderate · N"; prezzi delle righe allineati (cifre tabulari, etichetta condizione staccata, "cad." non va a capo); totale grande più compatto; segnaposto del logo nel singolo set non più enorme (prendeva il font da 30px del totale); menu "Ordina" alto come i bottoni. Corretto un difetto vecchio: una riga CSS orfana (dal v11) spegneva l'entrata animata del testo dell'hero Home su telefono e PC; ora funziona (spenta con riduci movimento). Nuovo test Node che blocca dichiarazioni CSS orfane e graffe sbilanciate.
Fatto il 4/12 alle 01:15 (v15): Collezione e Desideri mostrano "aggiorno i prezzi" con un puntino che pulsa e un segnaposto animato al posto del prezzo delle sole carte da aggiornare (anche al posto del totale se non c'è ancora nessun prezzo, e "senza prezzo" nascosto finché carica); righe a cascata al primo disegno. Scanner: barra di avanzamento per fase (preparazione, lettore, numero, nome, carta intera, ricerca; indicativa, non misura il lavoro reale) + linea luminosa che scorre sulla foto durante la lettura; durante "Cerco la carta…" segnaposto a righe. Scheda carta: maniglia in alto su telefono e chiusura trascinandola in giù (solo se la scheda è in cima; trascinamento corto = torna su). Corretto un difetto vecchio: il "Risultato migliore" dello scanner non era impaginato (immagine a tutta larghezza, a 390px sforava a destra). Helper `scanProgress`/`sheetDrag` in lib.js. Tolti 8 screenshot di prova finiti per errore nella cartella del sito.
Prossimo passo preciso (terza parte, ultima di C): ripasso spaziature/tipografia di Set e Collezione a 390px senza cambiare l'impaginazione (titoli delle sezioni, margini tra riepilogo e righe, allineamento prezzo/etichetta condizione nelle righe). Poi passare a D.
Fatto il 4/12 alle 00:15 (v14): feedback al tap (pressione/schiarimento su bottoni, carte, righe, set, menu; icona del menu che "rimbalza"), hover leggero su desktop, entrata morbida di ogni pagina (tranne la Home, che ha già la sua), carte delle griglie che compaiono a cascata solo al primo caricamento, spunta/de-spunta animata delle carte nel set, scheda carta che sale dal basso con sfondo in dissolvenza, toast animato, comparsa allo scroll delle sezioni della Home (`data-rv` + IntersectionObserver), skeleton di caricamento (`PP.skeleton` in lib.js) per Cerca, elenco Set, singolo set e scheda carta. Con "riduci movimento" resta solo lo schiarimento al tap.
Prossimo passo preciso (seconda parte): (1) collezione/desideri: skeleton o comparsa delle righe durante "aggiorno…"; (2) scanner: stato di lettura più curato (barra di avanzamento animata); (3) chiusura della scheda carta trascinandola in giù su telefono; (4) ripasso spaziature/tipografia di Set e Collezione a 390px senza cambiare l'impaginazione.
Animazioni al tap (feedback pressione su bottoni/carte) e allo scroll (comparsa morbida delle sezioni/griglie), transizioni tra schede, stati di caricamento curati (skeleton), coerenza di spaziature e tipografia. Senza stravolgere l'impaginazione che piace a Matteo.

### D. Possesso per variante (normale / reverse / holo) — DA FARE (prossima)
Prossimo passo preciso: in lib.js helper puri `variantQty(entry)` (vecchio `{qty}` = tutto normale) e `setVariantQty(entry, v, n)` che tengono `qty` = somma delle varianti (così totali, CSV, backup e versioni vecchie restano compatibili); poi nella scheda carta tre contatori (Normale / Reverse / Holo) mostrati solo per le varianti che TCGdex segnala in `variants`; test di compatibilità con backup vecchi.
Oggi la collezione salva `qty` (+ `cond`). Quantità per variante, compatibile con i backup esistenti (vecchio `qty` = normale).

### E. Avvisi quando una carta desiderata scende di prezzo — DA FARE
Soglia per carta nella lista desideri; avviso nell'app all'apertura (niente push senza server).

### F. Importazione da elenchi di testo — DA FARE
Incollare un elenco (es. "Pikachu 025/165", righe CSV) e trovare le carte. Formati di altre app solo se verificati.

### G. Storico prezzi per singola carta — DA FARE
Salvare in locale un punto al giorno per le carte in collezione/desideri e mostrare un grafico semplice. Dire chiaramente che lo storico parte dal primo giorno d'uso.

### H. Scanner migliore — DA FARE
Più foto di fila, inquadratura dal vivo, correzione dell'inclinazione. Solo prove simulate.

### I. Controllo finale di tutte le carte — BLOCCATO (dal cloud)
Le carte e i prezzi arrivano già da TCGdex nel browser a ogni uso. Le parti scritte a mano (promo aggiunte, mappe immagini e loghi in lib.js) si possono verificare solo con accesso a TCGdex/Limitless, che dal cloud non c'è. Si può fare con Matteo dal suo PC (browser integrato) o in una sessione con il suo computer collegato.

### J. Copertura TCGdex e seconda fonte — DA FARE (solo documento)
Confronto scritto in `docs/` delle possibili seconde fonti, senza dati non verificati.

### K. Prova con carte e foto vere — SOLO MATTEO

## Registro esecuzioni
(Ogni esecuzione aggiunge in cima: data/ora Italia, attività, cosa fatto, test con esito, pubblicato sì/no, cosa NON provato con dati veri, prossimo passo.)

- 2026-12-04 02:15 – C (terza parte, C chiusa) – Ripasso Set/Collezione a 390px (filtri su una riga, contatore set, titoli di lista, prezzi allineati, logo segnaposto del set) + corretta l'entrata del testo dell'hero Home spenta da una riga CSS orfana. Test Node 46/46 OK (+1 controllo CSS, verificato che fallisce sul CSS vecchio), Playwright 390px, 1440px e 390px con riduci movimento OK (Set, filtro In corso, singolo set con prezzi, Collezione, Desideri; animazione hero attiva solo senza riduci movimento), nessun errore console, niente scroll orizzontale. Pubblicato sì, v16 (CACHE pokeprice-v16). NON provato con dati veri: TCGdex reale (nomi set/carte veri più lunghi), resa su iPhone/Brave veri. Prossimo: D (vedi sopra).
- 2026-12-04 01:15 – C (seconda parte) – Prezzi "in aggiornamento" con segnaposto in Collezione/Desideri, barra e linea di lettura nello scanner, chiusura della scheda trascinandola in giù su telefono, risultato scanner impaginato (prima sforava a 390px). Test Node 45/45 OK (+2), Playwright 390px, 1440px e 390px con riduci movimento OK (risposte TCGdex rallentate 0,9 s, lettore OCR finto, trascinamento con tocchi veri via CDP: corto resta aperta, lungo chiude, riapertura pulita), nessun errore console, niente scroll orizzontale. Pubblicato sì, v15 (CACHE pokeprice-v15). NON provato con dati veri: TCGdex reale, lettore OCR vero (Tesseract) con foto vere, trascinamento su iPhone/Brave veri (possibile conflitto con il gesto di Safari). Prossimo: C terza parte (spaziature Set/Collezione a 390px), poi D.
- 2026-12-04 00:15 – C (prima parte) – Feedback al tap, entrata delle pagine, cascata delle griglie, spunta animata, scheda che sale dal basso, comparsa allo scroll in Home, skeleton di caricamento (Cerca, Set, singolo set, scheda carta). Test Node 43/43 OK (+2 skeleton), Playwright 390px, 1440px e 390px con riduci movimento OK (anche con risposte rallentate di 1,2 s per vedere gli skeleton): nessun errore console, niente scroll orizzontale, 12/12 sezioni Home visibili dopo lo scroll. Pubblicato sì, v14 (CACHE pokeprice-v14). NON provato con dati veri: TCGdex reale, fluidità delle animazioni su iPhone/Brave veri. Prossimo: C seconda parte (vedi sopra).
- 2026-12-03 20:25 – A2 – Slideshow Home più grande e animato (dettagli sopra). Struttura nuova: sfondi e carte su due livelli (`.bgs`/`.cards`), helper `slideIndex`/`swipeDir` in lib.js. Test Node 41/41 OK (+2), Playwright 390px (normale e riduci movimento), 1440px e 1920px OK: swipe avanti/indietro, puntini, frecce, autoplay 6s, ritorno alla Home, tap sull'etichetta apre la scheda, prezzo simulato visibile, nessun errore console, niente scroll orizzontale. Pubblicato sì, v13 (CACHE pokeprice-v13). NON provato con dati veri: illustrazioni reali TCGdex (prove con immagini finte 600×825), swipe su iPhone vero, altezza reale con le barre di Safari/Brave. Prossimo: C (feedback al tap, comparsa allo scroll, skeleton di caricamento).

- 2026-12-03 19:55 – Nuova richiesta di Matteo: A2 slideshow Home più grande e animato (priorità alta) + regola fissa Home mobile = desktop.
- 2026-12-03 19:53 – B – Stima per condizione (coefficienti fissi, etichetta "stima") nella scheda carta + link Cardmarket filtrato `minCondition` per la condizione della copia; si aggiornano al cambio condizione/quantità. Test Node 39/39 OK (+3), Playwright 390/1440px OK (EX 8,50 €, NM nascosta, PO 3,00 €, qty 0 senza filtro), nessun errore console, niente scroll orizzontale. Pubblicato sì, v12 (CACHE pokeprice-v12). NON provato con dati veri: prezzi TCGdex reali, comportamento reale del parametro `minCondition` su cardmarket.com (anche dopo il redirect dalla ricerca alla pagina prodotto). Prossimo: C (animazioni al tap e allo scroll, skeleton di caricamento).
- 2026-12-03 19:50 – A – Hero a tutta prima schermata (iPhone) e versione desktop con sfondo sfocato + carta nitida, entrata animata. Test Node 36/36 OK (+1 test hero), Playwright 390/1440px e reduced-motion OK, nessun errore console, nessuno scroll orizzontale. Pubblicato sì, v11 (CACHE pokeprice-v11). NON provato con dati veri: illustrazioni reali TCGdex, resa su iPhone/Brave veri, altezza reale con barre di Safari. Prossimo: B (link Cardmarket filtrato per condizione + stima etichettata).

- 2026-12-03 19:45 – Matteo: niente prezzi USA per condizione, solo Cardmarket (media vera + link filtrato + stima).
- 2026-12-03 19:50 – Ricerca fonti prezzi gratuite in docs/fonti-prezzi.md.
- 2026-12-03 19:39 – Matteo ha scelto per B: link Cardmarket filtrato + stima etichettata.
- 2026-12-03 19:40 – Piano aggiornato: pubblicazione diretta su main, scadenza 4/12 ore 11, nuove attività A, B, C, I.
- 2026-12-03 – File creato.
