# Audit prezzi TCGdex (v40)

Controllate 3732 carte in 24 set (0 non scaricate). Categorie: senzaFlag 0 · soloHolo 0 · holoIgnorata 1085 · reverseSenzaHolo 16 · edizioni 2696 · strani 2428 · tpSconosciute 0.

## Cinque cose da correggere
1. **1085 `-holo` ignorate:** senza una seconda finitura vera i numeri `-holo` non sono una copia: regola proposta = usare sempre la serie principale e non mostrare la riga "Holo / Reverse" (lib.js lo fa già via `finishes`/`cmVariants`).
2. **2696 set con più edizioni:** `variants_detailed` ha prodotti Cardmarket diversi (es. Unlimited vs 1ª edizione Shadowless): regola = una riga per `idProduct`, righe unite solo se lo stesso prodotto, con prezzo preso da quel prodotto (`slimEditions`/`editionRows`).
3. **2428 casi "strani":** la seconda serie va dallo 0,19× al 7,56× della principale; regola = non usarla come prezzo quando la finitura non esiste, scartare trend/avg/low a 0 e non calcolare confronti con rapporti fuori da 0,33–3.
4. **16 reverse senza serie `-holo`:** regola = prezzo della copia Reverse dalla serie principale e segnalazione "dati mancanti", senza inventare un secondo prezzo.
5. **Nessun caso senza flag, nessuna serie principale assente, nessuna chiave TCGplayer non tradotta:** tenere il fallback solo per `variants` sconosciute e le etichette attuali; ri-auditare se compaiono nuove chiavi.

## Dettaglio
### senzaFlag: 0
Per set: nessuno

### soloHolo: 0
Per set: nessuno

### holoIgnorata: 1085
Per set: base1:99, base2:62, base4:121, base5:80, neo1:74, ex1:8, ex14:93, dp1:11, pl1:12, hgss1:16, bw1:3, xy1:144, sm1:172, swsh1:49, swsh12.5:1, basep:36, swshp:104
- base1-1 (base1) Alakazam — variants {"firstEdition":true,"holo":true,"normal":false,"reverse":false,"wPromo":false} — main 49.21/56.42/10 holo 19.66/null/null ratio 0.4
- base1-2 (base1) Blastoise — variants {"firstEdition":true,"holo":true,"normal":false,"reverse":false,"wPromo":false} — main 206.28/151.42/20 holo 73.51/null/null ratio 0.36
- base1-3 (base1) Chansey — variants {"firstEdition":true,"holo":true,"normal":false,"reverse":false,"wPromo":false} — main 30.76/33.02/4.69 holo 21.43/null/null ratio 0.7
- base1-4 (base1) Charizard — variants {"firstEdition":true,"holo":true,"normal":false,"reverse":false,"wPromo":false} — main 177.36/375.08/85 holo 123.63/null/null ratio 0.7
- base1-5 (base1) Clefairy — variants {"firstEdition":true,"holo":true,"normal":false,"reverse":false,"wPromo":false} — main 26.14/61.59/3 holo 14/null/null ratio 0.54

### reverseSenzaHolo: 16
Per set: dp1:4, pl1:1, hgss1:3, swsh1:1, sv08:6, svp:1
- dp1-65 (dp1) Unown A — variants {"firstEdition":false,"holo":false,"normal":true,"reverse":true,"wPromo":false} — no cm
- dp1-66 (dp1) Unown B — variants {"firstEdition":false,"holo":false,"normal":true,"reverse":true,"wPromo":false} — no cm
- dp1-67 (dp1) Unown C — variants {"firstEdition":false,"holo":false,"normal":true,"reverse":true,"wPromo":false} — no cm
- dp1-68 (dp1) Unown D — variants {"firstEdition":false,"holo":false,"normal":true,"reverse":true,"wPromo":false} — no cm
- pl1-8 (pl1) Gardevoir — variants {"firstEdition":false,"holo":true,"normal":true,"reverse":true,"wPromo":false} — no cm

### edizioni: 2696
Per set: base1:102, base2:64, base4:130, base5:83, gym1:132, neo1:111, ecard1:165, ex1:109, pl1:133, hgss1:121, bw1:115, swsh7:237, swsh12.5:160, sv03.5:207, sv08:252, basep:42, swshp:307, svp:226
- base1-1 (base1) Alakazam — variants {"firstEdition":true,"holo":true,"normal":false,"reverse":false,"wPromo":false} — Holo Unlimited:49.21 | Holo 1ª edizione Shadowless / Holo Shadowless:332.94
- base1-2 (base1) Blastoise — variants {"firstEdition":true,"holo":true,"normal":false,"reverse":false,"wPromo":false} — Holo Unlimited:206.28 | Holo 1ª edizione Shadowless / Holo Shadowless:857.24
- base1-3 (base1) Chansey — variants {"firstEdition":true,"holo":true,"normal":false,"reverse":false,"wPromo":false} — Holo Unlimited:30.76 | Holo 1ª edizione Shadowless / Holo Shadowless:300.49
- base1-4 (base1) Charizard — variants {"firstEdition":true,"holo":true,"normal":false,"reverse":false,"wPromo":false} — Holo Unlimited:177.36 | Holo 1ª edizione Shadowless / Holo Shadowless:3096.21
- base1-5 (base1) Clefairy — variants {"firstEdition":true,"holo":true,"normal":false,"reverse":false,"wPromo":false} — Holo Unlimited:26.14 | Holo 1ª edizione Shadowless / Holo Shadowless:140.92

### strani: 2428
Per set: base1:62, base2:15, base4:68, base5:31, neo1:73, ecard1:108, ex1:82, ex14:84, dp1:72, pl1:81, hgss1:85, bw1:76, xy1:82, sm1:87, swsh1:112, swsh7:179, swsh12.5:135, sv01:156, sv03.5:181, sv08:165, basep:40, swshp:228, svp:226
- base1-15 (base1) Venusaur — variants {"firstEdition":true,"holo":true,"normal":false,"reverse":false,"wPromo":false} — seconda serie 0.3× la principale · main 97.99/125.18/20 holo 29.85/null/null
- base1-17 (base1) Beedrill — variants {"firstEdition":true,"holo":false,"normal":true,"reverse":false,"wPromo":false} — seconda serie 0.19× la principale · main 8.21/5.17/0.1 holo 1.52/null/null
- base1-19 (base1) Dugtrio — variants {"firstEdition":true,"holo":false,"normal":true,"reverse":false,"wPromo":false} — seconda serie 0.21× la principale · main 13.55/10.38/0.36 holo 2.9/null/null
- base1-23 (base1) Arcanine — variants {"firstEdition":true,"holo":false,"normal":true,"reverse":false,"wPromo":false} — seconda serie 0.19× la principale · main 7.69/5.6/0.05 holo 1.48/null/null
- base1-24 (base1) Charmeleon — variants {"firstEdition":true,"holo":false,"normal":true,"reverse":false,"wPromo":false} — seconda serie 7.56× la principale · main 1.83/4.28/0.02 holo 13.83/null/null

### tpSconosciute: 0
Per set: nessuno

