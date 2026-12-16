# Carte giapponesi (v39)

Elenco generato il 2026-12-16 da `tools/ja.js` (con `tools/ja-bulba.js`), da rivedere insieme. **357 set, 26868 carte**: prima 303 set / 22.980 carte (13.361 TCGdex + 9.619 Limitless). Tolti 21 set Bulbapedia che doppiavano prodotti già presenti e tutte le carte prese dalla Pokémon TCG API (elenchi inglesi, mai più usati per set giapponesi).
Dimensione `app/ja-data.js`: 552 KB (141 KB gzip).

## Cosa resta aperto
- **Set senza elenco (46):** BP-VENDING, BP-VENDING-2, BP-SOUTHERN, BP-J, BP-P, BP-MCDONALD'S, BP-T, ADVP, BP-PLAY, PCGP, DPP, DP1, DP2, BP-PPP, DP3, BP-10TH, DP4, DPtP, DP5, DP6, BP-11TH, DPt1, DPt2, LP, DPt3, DPt4, BP-WORLD, BP-MCDONALD'S-2, BP-spiral-force-thunder-knuckle, BP-magma-gang-vs-aqua-gang-double-crisis, BP-legendary-shine-collection, BP-blue-shock-red-flash, BP-rage-of-the-broken-heavens, BP-awakening-psychic-king, BP-premium-champion-pack, BP-fever-burst-fighter-cruel-traitor, BP-mythical-legendary-dream-shine-collection, BP-expansion-pack-20th-anniversary, BP-the-best-of-xy, BP-to-have-seen-the-battle-rainbow-darkness-that-consumes-light, BP-awakened-heroes-ultradimensional-beasts, BP-sky-splitting-charisma, BP-GREAT, BP-rebellion-crash, BP-PROMO, BP-transformation-mask. Nell’app compaiono con “elenco non disponibile”.
- **Conteggio Bulbapedia superiore al nostro (0):** .
- **Nomi inglesi mancanti:** 767 carte (principalmente Allenatori ed Energie dei set vecchi). Le carte Bulbapedia aggiunte hanno il nome inglese nel campo `en`.
- **Prezzi:** le carte aggiunte da Limitless/Bulbapedia/Pokémon TCG API non hanno prezzo; di quelle TCGdex, in un campione di 248 carte avevano un prezzo 2 su 54 prima del 2010 e 184 su 194 dopo.
- **Fonti non raggiunte:** Bulbapedia ha risposto 403/Cloudflare durante questa passata: ho riutilizzato le pagine già in cache e coperto DP1–DP6 (e DPP) con Pokémon TCG API (nomi inglesi, numeri con zeri stampati).
- Nascosti i set cinesi (sigla CS) e quattro doppioni TCGdex. Le sigle `DP1…`/`DPt1…` sono quelle stampate sulle carte; i set Bulbapedia senza sigla nota hanno id `BP-…` (scelta documentata qui).

## Motivo dei set senza elenco
- BP-VENDING: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-VENDING-2: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-SOUTHERN: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-J: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-P: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-MCDONALD'S: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-T: prodotto speciale/mazzo o serie promo senza elenco libero
- ADVP: nessun elenco libero trovato
- BP-PLAY: prodotto speciale/mazzo o serie promo senza elenco libero
- PCGP: nessun elenco libero trovato
- DPP: carte senza numero stampato, nessun elenco giapponese libero
- DP1: carte senza numero stampato, nessun elenco giapponese libero
- DP2: carte senza numero stampato, nessun elenco giapponese libero
- BP-PPP: prodotto speciale/mazzo o serie promo senza elenco libero
- DP3: carte senza numero stampato, nessun elenco giapponese libero
- BP-10TH: prodotto speciale/mazzo o serie promo senza elenco libero
- DP4: carte senza numero stampato, nessun elenco giapponese libero
- DPtP: carte senza numero stampato, nessun elenco giapponese libero
- DP5: carte senza numero stampato, nessun elenco giapponese libero
- DP6: carte senza numero stampato, nessun elenco giapponese libero
- BP-11TH: prodotto speciale/mazzo o serie promo senza elenco libero
- DPt1: carte senza numero stampato, nessun elenco giapponese libero
- DPt2: carte senza numero stampato, nessun elenco giapponese libero
- LP: nessun elenco libero trovato
- DPt3: carte senza numero stampato, nessun elenco giapponese libero
- DPt4: carte senza numero stampato, nessun elenco giapponese libero
- BP-WORLD: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-MCDONALD'S-2: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-spiral-force-thunder-knuckle: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-magma-gang-vs-aqua-gang-double-crisis: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-legendary-shine-collection: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-blue-shock-red-flash: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-rage-of-the-broken-heavens: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-awakening-psychic-king: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-premium-champion-pack: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-fever-burst-fighter-cruel-traitor: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-mythical-legendary-dream-shine-collection: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-expansion-pack-20th-anniversary: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-the-best-of-xy: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-to-have-seen-the-battle-rainbow-darkness-that-consumes-light: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-awakened-heroes-ultradimensional-beasts: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-sky-splitting-charisma: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-GREAT: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-rebellion-crash: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-PROMO: prodotto speciale/mazzo o serie promo senza elenco libero
- BP-transformation-mask: prodotto speciale/mazzo o serie promo senza elenco libero

## Set
| Sigla | Nome | Anno | Bulbapedia | Noi | Fonte |
|---|---|---|---:|---:|---|
| PMCG1 | Expansion Pack | 1996 | 102 | 102 | Bulbapedia |
| PMCG2 | Pokémon Jungle | 1997 | 48 | 48 | Bulbapedia |
| PMCG3 | Mystery of the Fossils | 1997 | 48 | 48 | Bulbapedia |
| PMCG4 | Rocket Gang | 1997 | 65 | 65 | Bulbapedia |
| BP-VENDING | Expansion Sheet: Vending Machine cards Series 1 (Blue) | 1998 | — | 0 | Bulbapedia |
| PMCG5 | Leaders’ Stadium | 1998 | 96 | 96 | Bulbapedia |
| BP-VENDING-2 | Expansion Sheet: Vending Machine cards Series 3 (Green) | 1998 | 36 | 36 | Bulbapedia |
| PMCG6 | Challenge from the Darkness | 1999 | — | 98 | Bulbapedia |
| BP-SOUTHERN | Southern Islands | 1999 | 18 | 18 | Bulbapedia |
| neo1 | Gold, Silver, to a New World… | 2000 | 96 | 96 | Bulbapedia |
| neo2 | Crossing the Ruins… | 2000 | 56 | 57 | Bulbapedia |
| neo3 | Awakening Legends | 2000 | 57 | 57 | Bulbapedia |
| BP-J | J Promotional cards | 2001 | 2 | 2 | Bulbapedia |
| BP-P | P Promotional cards | 2001 | 47 | 47 | Bulbapedia |
| neo4 | Darkness, and to Light… | 2001 | — | 113 | Bulbapedia |
| VS1 | Pokémon Card ★VS | 2001 | — | 143 | Bulbapedia |
| web1 | Pokémon Card ★web | 2001 | — | 48 | Bulbapedia |
| E1 | Base Expansion Pack | 2001 | 128 | 128 | Bulbapedia |
| BP-MCDONALD'S | McDonald's Original Minimum★Pack | 2002 | 30 | 30 | Bulbapedia |
| BP-T | T Promotional cards | 2002 | 24 | 24 | Bulbapedia |
| E2 | The Town on No Map | 2002 | 92 | 92 | Bulbapedia |
| E3 | Wind from the Sea | 2002 | 87 | 90 | Bulbapedia |
| E4 | Split Earth | 2002 | 88 | 91 | Bulbapedia |
| E5 | Mysterious Mountains | 2002 | — | 91 | Bulbapedia |
| ADVP | ADV-P Promotional cards | 2003 | 63 | 63 | Bulbapedia |
| BP-PLAY | PLAY Promotional cards | 2003 | 32 | 32 | Bulbapedia |
| ADV1 | ADV Expansion Pack | 2003 | 55 | 55 | Bulbapedia |
| ADV2 | Miracle of the Desert | 2003 | 53 | 53 | Bulbapedia |
| ADV3 | Rulers of the Heavens | 2003 | 54 | 54 | Bulbapedia |
| ADV4 | Magma VS Aqua: Two Ambitions | 2003 | 80 | 80 | Bulbapedia |
| PCGP | PCG-P Promotional cards | 2004 | 154 | 154 | Bulbapedia |
| ADV5 | Undone Seal | 2004 | — | 83 | Bulbapedia |
| PCG1 | Flight of Legends | 2004 | 82 | 82 | Bulbapedia |
| PCG2 | Clash of the Blue Sky | 2004 | 82 | 82 | Bulbapedia |
| PCG3 | Rocket Gang Strikes Back | 2004 | 84 | 85 | Bulbapedia |
| PCG4 | Golden Sky, Silvery Ocean | 2005 | 106 | 106 | Bulbapedia |
| PCG5 | Mirage Forest | 2005 | 86 | 86 | Bulbapedia |
| PCG6 | Holon Research Tower | 2005 | 86 | 86 | Bulbapedia |
| DPP | DP-P Promotional cards | 2006 | 127 | 127 | Bulbapedia |
| PCG7 | Holon Phantom | 2006 | 52 | 52 | Bulbapedia |
| PCG8 | Miracle Crystal | 2006 | 75 | 75 | Bulbapedia |
| PCG9 | Offense and Defense of the Furthest Ends | 2006 | 68 | 68 | Bulbapedia |
| DP1 | Space-Time Creation: Diamond Collection • Pearl Collection | 2006 | 119 | 119 | Bulbapedia |
| DP2 | Secret of the Lakes | 2007 | 123 | 123 | Bulbapedia |
| BP-PPP | PPP Promotional cards | 2007 | 7 | 7 | Bulbapedia |
| DP3 | Shining Darkness | 2007 | 119 | 119 | Bulbapedia |
| PCG10 | World Champions Pack | 2007 | — | 108 | Bulbapedia |
| BP-10TH | Movie 10: 10th Anniversary Premium Sheet | 2007 | 11 | 11 | Bulbapedia |
| DP4 | Moonlit Pursuit • Dawn Dash | 2007 | 70 | 70 | Bulbapedia |
| DPtP | DPt-P Promotional cards | 2008 | 51 | 51 | Bulbapedia |
| DP5 | Cry from the Mysterious • Temple of Anger | 2008 | 65 | 65 | Bulbapedia |
| DP6 | Intense Fight in the Destroyed Sky | 2008 | — | 0 | Bulbapedia |
| BP-11TH | Movie Commemoration Premium Sheet | 2008 | 9 | 9 | Bulbapedia |
| DPt1 | Galactic's Conquest | 2008 | 96 | 96 | Bulbapedia |
| DPt2 | Bonds to the End of Time | 2008 | 90 | 90 | Bulbapedia |
| LP | L-P Promotional cards | 2009 | 79 | 79 | Bulbapedia |
| DPt3 | Beat of the Frontier | 2009 | 100 | 100 | Bulbapedia |
| DPt4 | Advent of Arceus | 2009 | — | 0 | Bulbapedia |
| L1a | HeartGold Collection | 2009 | — | 70 | TCGdex |
| L1b | SoulSilver Collection | 2009 | — | 70 | TCGdex |
| L2 | Reviving Legends | 2010 | 80 | 80 | Bulbapedia |
| LL | Lost Link | 2010 | — | 40 | Bulbapedia |
| BP-WORLD | World Collection | 2010 | 11 | 11 | Bulbapedia |
| L3 | Clash at the Summit | 2010 | — | 70 | Bulbapedia |
| BP-MCDONALD'S-2 | Collection Sheet Journey Partners | 2010 | 9 | 9 | Bulbapedia |
| CS1 | Snivy - Tepig - Oshawott Collection Sheet | 2010 | 9 | 9 | Limitless |
| HS | Starting Set BW | 2010 | 57 | 57 | Limitless |
| BWP | Black & White Promotional Cards | 2010 | 246 | 246 | Bulbapedia |
| BW1a | Black Collection | 2010 | 53 | 53 | Limitless |
| BW1b | White Collection | 2010 | 54 | 54 | Limitless |
| BKc | Cobalion Deck | 2011 | 14 | 14 | Limitless |
| BKt | Terrakion Deck | 2011 | 14 | 14 | Limitless |
| BKv | Virizion Deck | 2011 | 14 | 14 | Limitless |
| BTV | Victini Deck | 2011 | 26 | 26 | Limitless |
| BW2 | Red Collection | 2011 | 67 | 67 | Bulbapedia |
| BW3a | Psycho Drive | 2011 | 52 | 52 | Limitless |
| BW3b | Hail Blizzard | 2011 | 52 | 52 | Limitless |
| BKR | Reshiram-EX Deck | 2011 | 20 | 20 | Limitless |
| BKZ | Zekrom-EX Deck | 2011 | 20 | 20 | Limitless |
| BGS | Thundurus VS Tornadus Battle Gift Set | 2011 | 32 | 32 | Limitless |
| HSP | Starting Set BW Pikachu Edition | 2011 | 48 | 48 | Limitless |
| BW4 | Dark Rush | 2011 | 69 | 69 | Bulbapedia |
| DS | Dragon Selection | 2012 | 20 | 20 | Bulbapedia |
| BW5a | Dragon Blast | 2012 | 50 | 50 | Limitless |
| BW5b | Dragon Blade | 2012 | 50 | 50 | Limitless |
| GBR | Garchomp Half Deck | 2012 | 18 | 18 | Limitless |
| SZD | Hydreigon Half Deck | 2012 | 18 | 18 | Limitless |
| HSZ | Starting Set BW Pokedex Edition | 2012 | 48 | 48 | Limitless |
| KLD | Keldeo Half Deck | 2012 | 18 | 18 | Limitless |
| BW6a | Freeze Bolt | 2012 | 59 | 59 | Limitless |
| BW6b | Cold Flare | 2012 | 59 | 59 | Limitless |
| BW7 | Plasma Gale | 2012 | 70 | 70 | Bulbapedia |
| MDB | Master Deck Build Box EX | 2012 | 51 | 51 | Limitless |
| PPD | Team Plasma Powered Deck | 2012 | 19 | 19 | Limitless |
| BKB | Black Kyurem-EX Deck | 2012 | 20 | 20 | Limitless |
| BKW | White Kyurem-EX Deck | 2012 | 20 | 20 | Limitless |
| PBG | Team Plasma Battle Gift Set | 2012 | 18 | 18 | Limitless |
| WAK | Everyone's Exciting Battle | 2012 | 72 | 72 | Limitless |
| BP-spiral-force-thunder-knuckle | Spiral Force • Thunder Knuckle | 2012 | 51 | 51 | Bulbapedia |
| BW8a | Spiral Force | 2012 | 58 | 58 | Limitless |
| BW8b | Raiden Knuckle | 2012 | 51 | 51 | Limitless |
| SC | Shiny Collection | 2013 | 20 | 20 | Bulbapedia |
| BW9 | Megalo Cannon | 2013 | 76 | 76 | Bulbapedia |
| KK | Blastoise & Kyurem-EX Deck | 2013 | 19 | 19 | Limitless |
| EBB | EX Battle Boost | 2013 | 97 | 97 | Bulbapedia |
| MGg | Genesect Half Deck | 2013 | 17 | 17 | Limitless |
| MGm | Mewtwo Half Deck | 2013 | 17 | 17 | Limitless |
| XYP | XY Promotional Cards | 2013 | 459 | 459 | Bulbapedia |
| HXY | Starting Set XY | 2013 | 51 | 51 | Limitless |
| XY1a | Collection X | 2013 | 63 | 63 | Limitless |
| XY1b | Collection Y | 2013 | 63 | 63 | Limitless |
| X30 | Xerneas Half Deck | 2014 | 15 | 15 | Limitless |
| Y30 | Yveltal Half Deck | 2014 | 15 | 15 | Limitless |
| XY2 | Wild Blaze | 2014 | 87 | 87 | Bulbapedia |
| XYA | MEGA Charizard Deck | 2014 | 23 | 23 | Limitless |
| XY3 | Rising Fist | 2014 | 103 | 103 | Bulbapedia |
| XY4 | Phantom Gate | 2014 | 95 | 95 | Bulbapedia |
| XYB | Dialga-EX and Aegislash-EX Deck | 2014 | 19 | 19 | Limitless |
| XYC | Xerneas-EX and Yveltal-EX Deck | 2014 | 25 | 25 | Limitless |
| XY5a | Gaia Volcano | 2014 | 78 | 78 | Limitless |
| XY5b | Tidal Storm | 2014 | 78 | 78 | Limitless |
| BP-magma-gang-vs-aqua-gang-double-crisis | Magma Gang VS Aqua Gang: Double Crisis | 2015 | 34 | 34 | Bulbapedia |
| CP1 | Team Magma VS Team Aqua Double Crisis | 2015 | 34 | 34 | Limitless |
| XY6 | Emerald Break | 2015 | 89 | 89 | Bulbapedia |
| XYD | MEGA Rayquaza-EX Deck | 2015 | 20 | 20 | Limitless |
| XY7 | Bandit Ring | 2015 | 95 | 95 | Bulbapedia |
| BP-legendary-shine-collection | Legendary Shine Collection | 2015 | — | 0 | Bulbapedia |
| CP2 | Legendary Holo Collection | 2015 | 27 | 27 | Limitless |
| XYE | Emboar-EX VS Togekiss-EX Half Decks | 2015 | 32 | 32 | Limitless |
| MMBp | Master Deck Build Box MEGA Power Style | 2015 | 58 | 58 | Limitless |
| MMBs | Master Deck Build Box MEGA Speed Style | 2015 | 58 | 58 | Limitless |
| BP-blue-shock-red-flash | Blue Shock • Red Flash | 2015 | 59 | 59 | Bulbapedia |
| SNPo | Noivern BREAK Evolution Pack | 2015 | 10 | 10 | Limitless |
| SNPr | Raichu BREAK Evolution Pack | 2015 | 10 | 10 | Limitless |
| XY8a | Blue Counterattack | 2015 | 64 | 64 | Limitless |
| XY8b | Red Light Flash | 2015 | 64 | 64 | Limitless |
| XYF | Golduck BREAK and Palkia-EX Deck | 2015 | 17 | 17 | Limitless |
| BP-rage-of-the-broken-heavens | Rage of the Broken Heavens | 2015 | 80 | 80 | Bulbapedia |
| XY9 | Rage of the Broken Heaven | 2015 | 88 | 88 | Limitless |
| CP3 | Pokekyun Collection | 2016 | 32 | 32 | Bulbapedia |
| 20th | Pokemon Card Game Starter Pack | 2016 | 84 | 84 | Limitless |
| BP-awakening-psychic-king | Awakening Psychic King | 2016 | 78 | 78 | Bulbapedia |
| XY10 | Awakened Psychic King | 2016 | 87 | 87 | Limitless |
| XYG | Perfect Battle Deck Zygarde-EX | 2016 | 20 | 20 | Limitless |
| XYH | Mega Battle Deck Audino-EX | 2016 | 27 | 27 | Limitless |
| BP-premium-champion-pack | Premium Champion Pack | 2016 | 131 | 131 | Bulbapedia |
| CP4 | EX x MEGA x BREAK Champion Pack | 2016 | 140 | 140 | Limitless |
| BP-fever-burst-fighter-cruel-traitor | Fever-Burst Fighter • Cruel Traitor | 2016 | — | 0 | Bulbapedia |
| XY11a | Heat Burst Fighter | 2016 | 58 | 58 | Limitless |
| XY11b | Cruel Traitor | 2016 | 58 | 58 | Limitless |
| BP-mythical-legendary-dream-shine-collection | Mythical & Legendary Dream Shine Collection | 2016 | 36 | 36 | Bulbapedia |
| CP5 | Illusion - Legend - Dream Holo Collection | 2016 | 38 | 38 | Limitless |
| BP-expansion-pack-20th-anniversary | Expansion Pack 20th Anniversary | 2016 | — | 0 | Bulbapedia |
| CP6 | 20th Anniversary Pack | 2016 | 103 | 103 | Limitless |
| BP-pikachu-s-new-friends | Pikachu's New Friends | 2016 | 4 | 4 | Bulbapedia |
| SM0 | Pikachu and new Friends | 2016 | 4 | 4 | Limitless |
| SMP | Sun and Moon Promotional Cards | 2016 | 409 | 444 | Bulbapedia |
| SM1M | Collection Moon | 2016 | 73 | 73 | Limitless |
| SM1S | Collection Sun | 2016 | 73 | 73 | Limitless |
| SMA | Starter Set SM | 2016 | 68 | 68 | Limitless |
| SMB | Premium Trainer Box | 2016 | 15 | 15 | Limitless |
| SMP1 | Rockruff Full Strength Deck | 2016 | 13 | 13 | Limitless |
| BP-enhanced-expansion-pack-sun-moon | Sun & Moon | 2017 | 68 | 68 | Bulbapedia |
| SM1p | Sun and Moon plus | 2017 | 68 | 68 | Limitless |
| SM2K | Islands Await You | 2017 | 61 | 61 | Limitless |
| SM2L | Alolan Moonlight | 2017 | 62 | 62 | Limitless |
| SMC | Starter Set Tapu Bulu-GX | 2017 | 21 | 21 | Limitless |
| BP-facing-a-new-trial | Facing a New Trial | 2017 | 66 | 66 | Bulbapedia |
| BP-the-best-of-xy | THE BEST OF XY | 2017 | — | 0 | Bulbapedia |
| SM2p | Let's Face New Trials | 2017 | 65 | 65 | Limitless |
| SMD | Ash VS Team Rocket Half Decks | 2017 | 32 | 32 | Limitless |
| XY | Best of XY | 2017 | 314 | 314 | Limitless |
| BP-to-have-seen-the-battle-rainbow-darkness-that-consumes-light | To Have Seen the Battle Rainbow • Darkness that Consumes Light | 2017 | 51 | 51 | Bulbapedia |
| SM3H | Did You See The Fighting Rainbow | 2017 | 64 | 64 | Limitless |
| SM3N | Light Consuming Darkness | 2017 | 64 | 64 | Limitless |
| SM3p | Shining Legends | 2017 | 82 | 82 | Bulbapedia |
| BP-awakened-heroes-ultradimensional-beasts | Awakened Heroes • Ultradimensional Beasts | 2017 | 50 | 50 | Bulbapedia |
| SM4A | Beasts from the Ultradimension | 2017 | 61 | 61 | Limitless |
| SM4S | Awakened Heroes | 2017 | 62 | 62 | Limitless |
| SM4p | GX Battle Boost | 2017 | 125 | 125 | Bulbapedia |
| SME | Starter Set Solgaleo-GX & Lunala-GX | 2017 | 21 | 21 | Limitless |
| SM5M | Ultra Moon | 2017 | 78 | 78 | Limitless |
| SM5S | Ultra Sun | 2017 | 78 | 78 | Limitless |
| SMF | Premium Trainer Box Ultra Sun & Ultra Moon | 2017 | 12 | 12 | Limitless |
| SM5p | Ultra Force | 2018 | 63 | 63 | Bulbapedia |
| SMG | Ultra Sun & Ultra Moon Deck Battle Box | 2018 | 12 | 12 | Limitless |
| SM6 | Forbidden Light | 2018 | 110 | 110 | Bulbapedia |
| SM6a | Dragon Storm | 2018 | 66 | 66 | Bulbapedia |
| SM6b | Champion's Road | 2018 | 86 | 86 | Limitless |
| BP-champion-road | Champion Road | 2018 | 86 | 86 | Bulbapedia |
| BP-sky-splitting-charisma | Sky-Splitting Charisma | 2018 | 96 | 96 | Bulbapedia |
| SM7 | Charisma of the Ripped Sky | 2018 | 112 | 112 | Limitless |
| SM7a | Thunderclap Spark | 2018 | 73 | 73 | Bulbapedia |
| SMH | GX Starter Decks | 2018 | 131 | 131 | Limitless |
| SM7b | Fairy Rise | 2018 | 63 | 63 | Bulbapedia |
| SM8 | Super Burst Impact | 2018 | 111 | 111 | Bulbapedia |
| SM8a | Dark Order | 2018 | 65 | 65 | Bulbapedia |
| SM8b | GX Ultra Shiny | 2018 | 250 | 250 | Bulbapedia |
| SMI | Starter Sets Flareon & Jolteon & Vaporeon | 2018 | 38 | 38 | Limitless |
| SM9 | Tag Bolt | 2018 | 118 | 118 | Bulbapedia |
| SMJ | Tag Team GX Premium Trainer Box | 2018 | 35 | 35 | Limitless |
| SM9a | Night Unison | 2019 | 70 | 70 | Bulbapedia |
| SMK | Brock & Misty Trainer Battle Decks | 2019 | 31 | 31 | Limitless |
| BP-full-metal-wall | Full Metal Wall | 2019 | 69 | 69 | Bulbapedia |
| SM9b | Full Metal Force | 2019 | 69 | 69 | Limitless |
| SM10 | Double Blaze | 2019 | 116 | 116 | Bulbapedia |
| SMN | Tag Team GX Deck Build Box | 2019 | 29 | 29 | Limitless |
| SML | Family Pokémon Card Game | 2019 | 51 | 51 | Limitless |
| SM10a | GG End | 2019 | 69 | 69 | Bulbapedia |
| BP-GREAT | Great Detective Pikachu | 2019 | 24 | 24 | Bulbapedia |
| SM10b | Sky Legend | 2019 | 69 | 69 | Bulbapedia |
| SMP2 | Movie Special Pack Great Detective Pikachu | 2019 | 25 | 25 | Limitless |
| SM11 | Miracle Twin | 2019 | 115 | 115 | Bulbapedia |
| SMM | Tag Team GX Starter Sets | 2019 | 31 | 31 | Limitless |
| SM11a | Remix Bout | 2019 | 80 | 80 | Bulbapedia |
| SM11b | Dream League | 2019 | 75 | 75 | Bulbapedia |
| SM12 | Alter Genesis | 2019 | 117 | 117 | Bulbapedia |
| SM12a | Tag All Stars | 2019 | 227 | 227 | Bulbapedia |
| SP | Sword & Shield Promotional Cards | 2019 | 334 | 338 | Bulbapedia |
| SAf | Starter Set V Fighting | 2019 | 25 | 25 | Limitless |
| SAg | Starter Set V Grass | 2019 | 24 | 24 | Limitless |
| SAl | Starter Set V Lightning | 2019 | 25 | 25 | Limitless |
| SAr | Starter Set V Fire | 2019 | 24 | 24 | Limitless |
| SAw | Starter Set V Water | 2019 | 24 | 24 | Limitless |
| S1H | Shield | 2019 | 68 | 68 | Limitless |
| S1W | Sword | 2019 | 68 | 68 | Limitless |
| SB | Premium Trainer Box Sword & Shield | 2019 | 24 | 24 | Limitless |
| SP1 | Zacian & Zamazenta Box | 2019 | 7 | 7 | Limitless |
| S1a | VMAX Rising | 2020 | 86 | 86 | Bulbapedia |
| BP-rebellion-crash | Rebellion Crash | 2020 | 96 | 96 | Bulbapedia |
| S2 | Rebel Clash | 2020 | 106 | 106 | Limitless |
| SCd | Grimmsnarl VMAX Starter Set | 2020 | 20 | 20 | Limitless |
| SCr | Charizard VMAX Starter Set | 2020 | 21 | 21 | Limitless |
| S2a | Explosive Walker | 2020 | 86 | 86 | Bulbapedia |
| S3 | Infinity Zone | 2020 | 110 | 110 | Bulbapedia |
| S3a | Legendary Heartbeat | 2020 | 94 | 94 | Bulbapedia |
| SD | V Starter Decks | 2020 | 127 | 127 | Limitless |
| S4 | Amazing Volt Tackle | 2020 | 111 | 111 | Bulbapedia |
| SP2 | VMAX Special Set | 2020 | 8 | 8 | Limitless |
| S4a | Shiny Star V | 2020 | 326 | 326 | Bulbapedia |
| SC2 | Charizard VMAX Starter Set 2 | 2020 | 21 | 21 | Limitless |
| SEF | Venusaur VMAX Starter Set | 2020 | 21 | 21 | Limitless |
| SEK | Blastoise VMAX Starter Set | 2020 | 20 | 20 | Limitless |
| S5I | Single Strike Master | 2021 | 91 | 91 | Limitless |
| S5R | Rapid Strike Master | 2021 | 91 | 91 | Limitless |
| SF | Premium Trainer Box Single Strike & Rapid Strike | 2021 | 33 | 33 | Limitless |
| BP-peerless-fighters | Peerless Fighters | 2021 | 96 | 96 | Bulbapedia |
| S5a | Matchless Fighters | 2021 | 84 | 84 | Limitless |
| S6H | Silver Lance | 2021 | 95 | 95 | Limitless |
| S6K | Jet-Black Spirit | 2021 | 95 | 95 | Limitless |
| SP3 | Jumbo-Pack Set Silver Lance & Jet-Black Spirit | 2021 | 6 | 6 | Limitless |
| S6a | Eevee Heroes | 2021 | 101 | 101 | Bulbapedia |
| SGG | High-Class Deck Gengar VMAX | 2021 | 21 | 21 | Limitless |
| SGI | High-Class Deck Inteleon VMAX | 2021 | 24 | 24 | Limitless |
| SP4 | VMAX Special Set Eevee Heroes | 2021 | 8 | 8 | Limitless |
| S7D | Skyscraping Perfection | 2021 | 90 | 90 | Limitless |
| S7R | Blue Sky Stream | 2021 | 79 | 79 | Limitless |
| SH | Family Pokémon Card Game | 2021 | 59 | 59 | Limitless |
| SP5 | V-UNION Special Card Sets | 2021 | 13 | 13 | Limitless |
| S8 | Fusion Arts | 2021 | 129 | 129 | Bulbapedia |
| BP-PROMO | Promo Card Pack 25th Anniversary Edition | 2021 | 25 | 25 | Bulbapedia |
| S8a | 25th Anniversary Collection | 2021 | 37 | 37 | Bulbapedia |
| SJ | Special Deck Set: Zacian & Zamazenta vs Eternatus | 2021 | 30 | 30 | Limitless |
| S8b | VMAX Climax | 2021 | 285 | 285 | Bulbapedia |
| SI | Starter Decks 100 | 2021 | 427 | 427 | Limitless |
| S9 | Star Birth | 2022 | 127 | 127 | Bulbapedia |
| SK | VSTAR Premium Trainer Box | 2022 | 30 | 30 | Limitless |
| S9a | Battle Region | 2022 | 93 | 93 | Bulbapedia |
| SLD | Starter Set Darkrai VSTAR | 2022 | 20 | 20 | Limitless |
| SLL | Starter Set Lucario VSTAR | 2022 | 21 | 21 | Limitless |
| SN | Starter Deck 100 CoroCoro ver. | 2022 | 25 | 25 | Limitless |
| S10D | Time Gazer | 2022 | 88 | 88 | Limitless |
| S10P | Space Juggler | 2022 | 88 | 88 | Limitless |
| S10a | Dark Phantasma | 2022 | 99 | 99 | Bulbapedia |
| S10b | Pokémon GO | 2022 | 101 | 109 | Bulbapedia |
| S11 | Lost Abyss | 2022 | 127 | 127 | Bulbapedia |
| SPD | VSTAR&VMAX High-Class Deck Deoxys | 2022 | 21 | 21 | Limitless |
| SPZ | VSTAR&VMAX High-Class Deck Zeraora | 2022 | 21 | 21 | Limitless |
| SP6 | VSTAR Special Set | 2022 | 6 | 6 | Limitless |
| S11a | Incandescent Arcana | 2022 | 94 | 94 | Bulbapedia |
| S12 | Paradigm Trigger | 2022 | 125 | 125 | Bulbapedia |
| SO | Special Deck Set: Charizard VSTAR vs Rayquaza VMAX | 2022 | 32 | 32 | Limitless |
| S12a | VSTAR Universe | 2022 | 258 | 258 | Bulbapedia |
| SV-P | Scarlet & Violet Promotional Cards | 2022 | 290 | 302 | Bulbapedia |
| SV1S | Scarlet ex | 2023 | 108 | 108 | Limitless |
| SV1V | Violet ex | 2023 | 108 | 108 | Limitless |
| SVAL | ex Starter Set Fuecoco & Ampharos ex | 2023 | 21 | 21 | Limitless |
| SVAM | ex Starter Set Sprigatito & Lucario ex | 2023 | 23 | 23 | Limitless |
| SVAW | ex Starter Set Quaxly & Mimikyu ex | 2023 | 23 | 23 | Limitless |
| SVB | Premium Trainer Box ex | 2023 | 28 | 28 | Limitless |
| SV1a | Triplet Beat | 2023 | 103 | 103 | Bulbapedia |
| SVC | ex Starter Set Pikachu ex & Pawmot | 2023 | 21 | 21 | Limitless |
| SV2D | Clay Burst | 2023 | 99 | 99 | Limitless |
| SV2P | Snow Hazard | 2023 | 99 | 99 | Limitless |
| SVP1 | ex Special Set | 2023 | 7 | 7 | Limitless |
| SV2a | Pokémon Card 151 | 2023 | 210 | 210 | Bulbapedia |
| SVD | ex Starter Decks | 2023 | 139 | 139 | Limitless |
| SV3 | Ruler of the Black Flame | 2023 | 141 | 141 | Bulbapedia |
| SVF | Deck Build Box Ruler of the Black Flame | 2023 | 38 | 38 | Limitless |
| WCS23 | World Championships 2023 Yokohama Deck –Pikachu– | 2023 | 32 | 32 | Limitless |
| SV3a | Raging Surf | 2023 | 92 | 92 | Bulbapedia |
| SVEL | Terastal Starter Set Skeledirge ex | 2023 | 20 | 20 | Limitless |
| SVEM | Terastal Starter Set Mewtwo ex | 2023 | 20 | 20 | Limitless |
| SV4K | Ancient Roar | 2023 | 95 | 95 | Limitless |
| SV4M | Future Flash | 2023 | 95 | 95 | Limitless |
| SVG | Special Deck Set ex Venusaur & Charizard & Blastoise | 2023 | 52 | 52 | Limitless |
| SV4a | Shiny Treasure ex | 2023 | 360 | 360 | Bulbapedia |
| SV5K | Wild Force | 2024 | 100 | 100 | Limitless |
| SV5M | Cyber Judge | 2024 | 100 | 100 | Limitless |
| SVHK | Ancient Koraidon ex Starter Deck & Build Set | 2024 | 53 | 53 | Limitless |
| SVHM | Future Miradon ex Starter Deck & Build Set | 2024 | 53 | 53 | Limitless |
| SVI | Scarlet & Violet: Battle Academy | 2024 | 74 | 74 | Limitless |
| SV5a | Crimson Haze | 2024 | 96 | 96 | Bulbapedia |
| BP-transformation-mask | Transformation Mask | 2024 | 101 | 101 | Bulbapedia |
| SV6 | Mask of Change | 2024 | 133 | 133 | Limitless |
| SVJL | Battle Master Deck Charizard ex | 2024 | 21 | 21 | Limitless |
| SVJP | Battle Master Deck Chien-Pao ex | 2024 | 19 | 19 | Limitless |
| SV6a | Night Wanderer | 2024 | 94 | 94 | Bulbapedia |
| SV7 | Stellar Miracle | 2024 | 135 | 135 | Bulbapedia |
| SVK | Stellar Miracle Deck Build Box | 2024 | 44 | 44 | Limitless |
| SVLN | Stellar Tera Type Starter Set Sylveon ex | 2024 | 22 | 22 | Limitless |
| SVLS | Stellar Tera Type Starter Set Ceruledge ex | 2024 | 22 | 22 | Limitless |
| SV7a | Paradise Dragona | 2024 | 94 | 94 | Bulbapedia |
| SV8 | Super Electric Breaker | 2024 | 138 | 138 | Bulbapedia |
| SVM | Starter Decks Generations | 2024 | 175 | 175 | Limitless |
| SV8a | Terastal Fest ex | 2024 | 237 | 237 | Bulbapedia |
| SV9 | Battle Partners | 2025 | 132 | 132 | Bulbapedia |
| SVN | Battle Partners Deck Build Box | 2025 | 45 | 45 | Limitless |
| SVOD | ex Starter Set Steven's Beldum & Metagross ex | 2025 | 19 | 19 | Limitless |
| SVOM | ex Starter Set Marnie's Morpeko & Grimmsnarl ex | 2025 | 20 | 20 | Limitless |
| BP-hot-wind-arena | Hot Wind Arena | 2025 | 92 | 92 | Bulbapedia |
| SV9a | Heat Wave Arena | 2025 | 92 | 92 | Limitless |
| BP-glory-of-the-rocket-gang | Glory of the Rocket Gang | 2025 | 132 | 132 | Bulbapedia |
| SV10 | Glory of Team Rocket | 2025 | 132 | 132 | Limitless |
| SV11B | Black Bolt | 2025 | 174 | 174 | Limitless |
| SV11W | White Flare | 2025 | 174 | 174 | Limitless |
| M-P | Mega Promotional Cards | 2025 | 170 | 176 | Bulbapedia |
| M1L | Mega Brave | 2025 | 92 | 92 | Limitless |
| M1S | Mega Symphonia | 2025 | 92 | 92 | Limitless |
| MA | Premium Trainer Box MEGA | 2025 | 43 | 43 | Limitless |
| MBD | MEGA Starter Set Mega Diancie ex | 2025 | 22 | 22 | Limitless |
| MBG | MEGA Starter Set Mega Gengar ex | 2025 | 22 | 22 | Limitless |
| M2 | Inferno X | 2025 | 116 | 116 | Bulbapedia |
| M2a | Mega Dream ex | 2025 | 250 | 250 | Bulbapedia |
| MC | Starter Decks 100 Battle Collection | 2025 | 774 | 774 | Limitless |
| MP1 | Starter Decks 100 Battle Collection CoroCiao ver. | 2025 | 23 | 23 | Limitless |
| M3 | Nihil Zero | 2026 | 117 | 117 | Bulbapedia |
| M4 | Ninja Spinner | 2026 | 120 | 120 | Bulbapedia |
| M5 | Abyss Eye | 2026 | 118 | 118 | Bulbapedia |
| M6 | Storm Emeralda | 2026 | 113 | 113 | Bulbapedia |
| MEE | ex Starter Set Eevee ex | 2026 | 20 | 20 | Limitless |
| MEM | ex Starter Set Sprigatito & Meowscarada ex | 2026 | 18 | 18 | Limitless |
| MEZ | ex Starter Set Zorua & Zoroark ex | 2026 | 20 | 20 | Limitless |
| M6a | 30th Celebration | 2026 | 200 | 200 | Bulbapedia |
| MF | 30th Celebration Premium Deck Set Espeon & Umbreon | 2026 | 49 | 49 | Limitless |
| MG | Special Deck Set MEGA | 2026 | 38 | 38 | Limitless |
| M7 | Aura Seeker | 2026 | 114 | 114 | Bulbapedia |

