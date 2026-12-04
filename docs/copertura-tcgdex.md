# Copertura TCGdex e seconde fonti – documento del 4/12/2026

Attività J di PENDING.md. Solo documento: nessuna modifica all'app.
Come leggere: **[codice]** = fatto controllato nel codice di PokéPrice (lib.js, app.js) oggi; **[pagina]** = scritto su una pagina ufficiale o di confronto letta oggi (elenco in fondo); **[da provare]** = non verificato, serve una prova dal PC di Matteo. Dal cloud TCGdex, pokemontcg.io, Scrydex e Limitless non rispondono, quindi **nessun dato qui è stato provato con richieste vere**.

## 1. Da dove prende i dati oggi PokéPrice

| Cosa | Fonte principale | Ripieghi già nell'app |
|---|---|---|
| Elenco set e carte | API TCGdex `https://api.tcgdex.net/v2` [codice] | In italiano, set e carte mancanti vengono presi dall'inglese (`mergeSetList`, `mergeSetCards`) e segnati `onlyEn` [codice] |
| Promo mancanti in TCGdex | – | 10 promo aggiunte a mano, confrontate con Limitless il 2/12/2026: 7 in `mep` (111–117) e 3 in `smp` (SM30a, SM103a, SM104a) [codice] |
| Immagini carte | `assets.tcgdex.net` (lingua scelta, poi inglese) [codice] | Limitless per 11 set promo/energie; pokemontcg.io per 10 set McDonald's (2011–2022) e le 25 Celebrations Classic; altre lingue TCGdex per i kit allenatore; infine pokemontcg.io per numero di set [codice] |
| Loghi set | TCGdex (lingua scelta, poi inglese) [codice] | 67 voci a mano tra pokemontcg.io, Scrydex e logo generico TCG [codice] |
| Prezzi | TCGdex: Cardmarket € e TCGplayer $ [codice] | Nessuno. Stima per condizione con coefficienti fissi etichettata "stima" (v12) [codice] |
| Numero stampato diverso | – | 30th Classic Collection: tabella 001→CC1…CC30 [codice] |

## 2. Buchi noti della copertura TCGdex

- **Italiano**: meno set e meno carte che in inglese; l'app li completa con l'inglese (nome e immagine in inglese) [codice].
- **Immagini**: al 2/12/2026 circa 90 carte restavano senza immagine anche dopo i ripieghi (McDonald's di vari anni, alcune SVP/SWSH/MEP) (dato registrato con la v5; da ricontare) [da provare].
- **Promo recenti**: TCGdex può arrivare dopo Limitless sulle promo nuove (è il motivo delle 10 aggiunte a mano) [codice].
- **Prezzi**: niente prezzo per condizione, aggiornamento circa giornaliero; alcune carte senza prezzo Cardmarket o TCGplayer [codice: l'app gestisce il prezzo mancante].

## 3. Possibili seconde fonti (dati delle carte, non solo prezzi)

| Fonte | Gratis | Chiave | Lingue | Uso possibile in PokéPrice |
|---|---|---|---|---|
| **TCGdex** (attuale) | sì | no | oltre 10, tra cui italiano e giapponese [pagina: FAQ TCGdex] | fonte principale; dati curati dalla comunità, correzioni via GitHub/Discord [pagina: FAQ TCGdex] |
| **pokemontcg.io** (Pokémon TCG API) | sì, chiave facoltativa [pagina: ScrapingBee] | facoltativa | solo inglese dichiarato [pagina: ScrapingBee] | già usata come ripiego per immagini e loghi; confluita in Scrydex [pagina: ScrapingBee]; iscrizioni chiuse e chiavi valide fino a 1/3/2027 (vedi `fonti-prezzi.md`) |
| **Scrydex** | no, piani da 29 $/mese [pagina: ScrapingBee] | sì | non dichiarato | solo loghi pubblici già usati; come API dati è a pagamento |
| **Limitless TCG** | sito pubblico | – | immagini EN e in altre lingue per i set promo [codice] | ripiego per immagini promo; nessuna API ufficiale verificata |

Limiti di pokemontcg.io: l'articolo di ScrapingBee scrive "1.000 richieste al giorno e 30 al minuto" senza chiave e "20.000 al giorno" con chiave gratuita, ma nello stesso articolo un'altra frase dice 1.000 al giorno con chiave: numeri da confermare sulla pagina ufficiale [da provare].

Buchi dichiarati da TCGdex stesso [pagina: FAQ TCGdex]:
- niente prezzo per alcune carte: EX / Full Art dei set vecchi (era BW e HGSS), uscite molto recenti, esclusive regionali;
- stesso prezzo mostrato per una carta normale e la sua Special Illustration Rare (problema noto, in correzione);
- ID Cardmarket/TCGplayer a volte sbagliati (problema noto);
- carta senza campo `image` = immagine non ancora disponibile;
- nessun limite di richieste pubblicato, "usare con buon senso"; nessuna chiave.
- In arrivo un campo `variants_detailed` con ID Cardmarket e TCGplayer per variante (senza data): quando ci sarà, potrebbe migliorare i prezzi Reverse/Holo della v17.

Nessuna seconda fonte gratuita trovata ha **dati in italiano**: per l'italiano TCGdex resta l'unica.

## 4. Cosa conviene fare (proposta, decide Matteo)

1. **Restare su TCGdex come fonte unica dei dati e dei prezzi.** È l'unica gratuita, senza chiave, con italiano e con prezzi Cardmarket in €; una chiave nel codice di un sito statico sarebbe pubblica.
2. **Tenere i ripieghi solo per immagini e loghi** (come oggi): non servono chiavi, e se un indirizzo non carica l'app passa al successivo.
3. **Rifare il controllo delle carte dal PC di Matteo** (attività I): rilanciare il conteggio delle carte senza immagine e delle promo mancanti, perché TCGdex si aggiorna e alcune aggiunte a mano potrebbero diventare doppie. Nell'app, se TCGdex aggiunge una promo che noi abbiamo già a mano, non si crea un doppione: `mergeSetCards` aggiunge la carta a mano solo se l'id non c'è già [codice].
4. **Non aggiungere ora** una seconda fonte di prezzi: quelle con prezzi per condizione sono USA ($), con chiave e 100 richieste al giorno (vedi `fonti-prezzi.md`), e Matteo il 3/12 ha deciso di restare solo su Cardmarket.

## Cosa NON è stato verificato
- Nessuna richiesta vera a TCGdex, pokemontcg.io, Scrydex o Limitless dal cloud.
- Il numero di carte senza immagine (circa 90) è del 2/12/2026 e non è stato ricontato.
- Le condizioni d'uso delle immagini di Limitless, pokemontcg.io e Scrydex non sono state lette.

Fonti lette il 4/12/2026: tcgdex.dev/faq, tcgdex.dev/llms.txt, scrapingbee.com/blog/pokemon-card-api (articolo di terzi del 13/7/2026, dati secondari). Per i prezzi vedi anche `docs/fonti-prezzi.md` (3/12/2026).
