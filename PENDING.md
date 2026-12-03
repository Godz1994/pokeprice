# PokéPrice – Attività in sospeso

File di lavoro per le esecuzioni notturne. **Ogni esecuzione lo legge per primo e lo aggiorna prima di chiudere.**
Branch di lavoro notturno: `notturno`. Non si pubblica mai su `main`: Matteo controlla la PR e la unisce lui.

Stati: `DA FARE` · `IN CORSO` · `FATTO (in PR)` · `BLOCCATO` · `SOLO MATTEO`

## Regole fisse
- Prezzi da TCGdex (Cardmarket €, TCGplayer $), aggiornati circa una volta al giorno: mai promettere tempo reale. TCGdex non dà prezzi per condizione.
- Ogni modifica va provata: `node tests/lib.test.js ../lib.js` + test dell'interfaccia (Playwright) con dati simulati. Scrivere sempre cosa NON è stato provato con dati veri.
- Non dichiarare coperture o dati non verificati.
- L'impaginazione attuale piace a Matteo: app semplice, intuitiva, professionale, riferita a Cardmarket. Niente stravolgimenti grafici.
- A ogni modifica che va online alzare `CACHE` in `sw.js`.
- Dal cloud TCGdex e Limitless di solito NON sono raggiungibili: se serve un dato vero, segnarlo come `BLOCCATO` con cosa va verificato a mano.
- Una sola attività per esecuzione, a pezzi piccoli e completi (meglio metà funzione finita e testata che tutto a metà).

## Attività

### 1. Provare l'app con dati e foto veri — SOLO MATTEO
La pubblicazione è fatta (v10 online su https://godz1994.github.io/pokeprice/). Resta da provare lo scanner con carte vere dal telefono (finora provato solo con testo e immagini simulati). Non si lavora di notte.

### 2. Verificare la copertura di set e carte su TCGdex e valutare una seconda fonte — DA FARE
Già noto (v4/v5): EN 1.781/23.912 carte senza immagine su TCGdex (recuperate 978), IT 1.159/15.867 (recuperate 830). Restano scoperte McDonald's 2014/15/17/18/23/24, alcune svp/swshp/mep, miscp.
Prossimo passo: scrivere un confronto (documento in `docs/`) delle possibili seconde fonti (pokemontcg.io, Limitless, Scrydex…): cosa offrono, licenza, prezzi, limiti. Le verifiche sui dati veri vanno segnate come da fare dal browser di Matteo.

### 3. Possesso per variante (normale / reverse / holo) — DA FARE
Oggi la collezione salva solo `qty` (+ `cond`). Serve quantità per variante, compatibile con i backup esistenti (vecchio `qty` = normale).

### 4. Storico prezzi per singola carta — DA FARE
Oggi solo medie a 30, 7 e 1 giorno. Idea: salvare in locale un punto al giorno per le carte in collezione/desiderate quando l'app le apre, e mostrare un grafico semplice. Dire chiaramente che lo storico parte dal primo giorno di uso.

### 5. Scanner migliore — DA FARE
Più foto di fila, inquadratura dal vivo, correzione dell'inclinazione. Provabile solo con immagini simulate: la prova vera la fa Matteo.

### 6. Avvisi quando una carta desiderata scende di prezzo — DA FARE
Soglia per carta nella lista desideri; avviso dentro l'app all'apertura (niente notifiche push senza server). Prezzi aggiornati ~1/giorno.

### 7. Importazione da altre app o da elenchi di testo — DA FARE
Incollare un elenco (es. "Pikachu 025/165", CSV) e trovare le carte. Formati di altre app da verificare: non inventarli.

## Registro esecuzioni
(Ogni esecuzione aggiunge in cima una riga: data/ora Italia, attività, cosa ha fatto, test, cosa non provato con dati veri, prossimo passo.)

- 2026-12-03 – File creato. Nessun lavoro ancora fatto.
