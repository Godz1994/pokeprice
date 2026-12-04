const assert = require('assert');
const PP = require(process.argv[2] || '../lib.js');
let n=0; const t=(name,f)=>{f();n++;};
t('parseCollector', ()=>{ const r=PP.parseCollector('Pikachu\n025/165'); assert(r && PP.numPart(r.num)==='25' && PP.numPart(r.total)==='165', JSON.stringify(r)); });
t('promo', ()=>{ const r=PP.parseCollector('SWSH001'); assert(r && r.kind==='promo', JSON.stringify(r)); });
t('OCR O->0', ()=>{ const r=PP.parseCollector('O25/l65'); assert(r, 'nullo'); });
t('completion', ()=>{ assert.strictEqual(PP.completion(1,4),25); assert.strictEqual(PP.completion(0,0),0); });
t('pct', ()=>{ assert.strictEqual(PP.pct(110,100),10); assert.strictEqual(PP.pct(1,0),null); });
t('pickCM', ()=>{ const r=PP.pickCM({avg:2,trend:3,low:1,avg30:2.5}); assert(r); });
t('backup roundtrip', ()=>{ const st={coll:{'sv1-1':{qty:2}},wish:{}}; const code=PP.toCode(st); const b=PP.parseBackup(code); assert(b); });
t('sameNum', ()=>{ assert(PP.sameNum('025','25')); });
t('parseQuery', ()=>{ const q=PP.parseQuery('Pikachu 025'); assert(q); });
t('fmtEUR', ()=>{ assert(/€/.test(PP.fmtEUR(1.5))); });
t('guessName', ()=>{ assert.strictEqual(PP.guessName('Basic\nCharizard ex'),'Charizard ex'); });
// v4
t('cond default NM', ()=>{ assert.strictEqual(PP.condOf({qty:1}),'NM'); assert.strictEqual(PP.condOf({qty:1,cond:'LP'}),'LP'); assert.strictEqual(PP.condOf({cond:'XX'}),'NM'); });
t('cond label', ()=>{ assert.strictEqual(PP.condLabel('EX'),'Excellent'); });
t('backup conserva condizione', ()=>{ const st={coll:{'sv1-1':{qty:2,cond:'LP'},'sv1-2':{qty:1}},wish:{}}; const b=PP.parseBackup(PP.toCode(st)); assert.strictEqual(b.coll['sv1-1'].cond,'LP'); assert.strictEqual(b.coll['sv1-2'].cond,undefined); });
t('backup JSON condizione valida', ()=>{ const b=PP.parseBackup(JSON.stringify({coll:{'a-1':{qty:1,cond:'PO'},'a-2':{qty:1,cond:'<x>'}}})); assert.strictEqual(b.coll['a-1'].cond,'PO'); assert.strictEqual(b.coll['a-2'].cond,undefined); });
t('img: TCGdex prima', ()=>{ const u=PP.imgCandidates({id:'sv01-001',image:'https://assets.tcgdex.net/en/sv/sv01/001'},'low'); assert.strictEqual(u[0],'https://assets.tcgdex.net/en/sv/sv01/001/low.webp'); assert(u.includes('https://images.pokemontcg.io/sv1/1.png')); });
t('img: IT ripiega su EN', ()=>{ const u=PP.imgCandidates({id:'tk-xy-n-10',image:'https://assets.tcgdex.net/it/tk/tk-xy-n/10'},'high'); assert.strictEqual(u[1],'https://assets.tcgdex.net/en/tk/tk-xy-n/10/high.webp'); });
t('img: senza immagine usa pokemontcg.io', ()=>{ assert.deepStrictEqual(PP.imgCandidates({id:'sm7.5-1'},'low'),['https://images.pokemontcg.io/sm75/1.png','https://images.pokemontcg.io/sm7pt5/1.png']); assert.strictEqual(PP.imgCandidates({id:'swsh4.5sv-SV001'},'high')[0],'https://images.pokemontcg.io/swsh45sv/SV001_hires.png'); });
t('img: id strano', ()=>{ assert.deepStrictEqual(PP.imgCandidates({},'low'),[]); assert.deepStrictEqual(PP.imgCandidates(null,'low'),[]); });
t('img: kit allenatore prova altre lingue', ()=>{ const u=PP.imgCandidates({id:'tk-xy-n-1'},'low'); assert(u.includes('https://assets.tcgdex.net/it/tk/tk-xy-n/1/low.webp')); });
t('img: prefisso con zeri (H06 -> H6)', ()=>{ assert(PP.imgCandidates({id:'ecard2-H06'},'low').includes('https://images.pokemontcg.io/ecard2/H6.png')); });
// v5 promo
t('promo: immagini Limitless per set promo (IT poi EN)', ()=>{ const u=PP.imgCandidates({id:'svp-050'},'low','it'); assert.strictEqual(u[0],'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/SVP/SVP_050_R_IT_SM.png'); assert.strictEqual(u[1],'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/SVP/SVP_050_R_EN_SM.png'); });
t('promo: prefissi tolti e numero a 3 cifre', ()=>{ assert(PP.imgCandidates({id:'swshp-SWSH074'},'high')[0].endsWith('/SP/SP_074_R_EN_LG.png')); assert(PP.imgCandidates({id:'xyp-XY67a'},'low')[0].endsWith('/XYP/XYP_067a_R_EN_SM.png')); assert(PP.imgCandidates({id:'hgssp-HGSS01'},'low')[0].endsWith('/HSP/HSP_001_R_EN_SM.png')); });
t('promo: TCGdex resta la prima scelta', ()=>{ const u=PP.imgCandidates({id:'svp-001',image:'https://assets.tcgdex.net/en/sv/svp/001'},'low','en'); assert(u[0].startsWith('https://assets.tcgdex.net/')); assert(u[1].includes('limitless')); });
t('30th-c: numero stampato CC', ()=>{ assert.strictEqual(PP.printedNum({id:'30th-c-001',localId:'001'}),'CC2'); assert.strictEqual(PP.printedNum({id:'svp-001',localId:'001'}),'001'); assert(PP.imgCandidates({id:'30th-c-014'},'low')[0].endsWith('/30C/30C_CC1_R_EN_SM.png')); assert.strictEqual(Object.keys(PP.CC30).length,30); assert.strictEqual(new Set(Object.values(PP.CC30)).size,30); });
t('promo mancanti: MEP 111-117 e SMP 30a/103a/104a', ()=>{ assert.strictEqual(PP.extraCards('mep').length,7); assert.strictEqual(PP.extraCard('smp-SM30a').name,'Tapu Koko'); assert.strictEqual(PP.extraCard('sv01-001'),null); });
t('ordine naturale numeri', ()=>{ const a=['SM31','SM30a','SM30','SM2','SM104a','SM104']; a.sort(PP.cmpLocal); assert.deepStrictEqual(a,['SM2','SM30','SM30a','SM31','SM104','SM104a']); assert(PP.cmpLocal('110','111')<0); assert(PP.cmpLocal('MUSEUM','001')>0||PP.cmpLocal('MUSEUM','001')<0); });
t('IT: set completati con EN', ()=>{ const m=[{id:'svp',name:'Promo SVP',cardCount:{total:198}}], e=[{id:'basep',name:'Wizards',cardCount:{total:53}},{id:'svp',name:'SVP',cardCount:{total:226}}];
  const r=PP.mergeSetList(m,e); assert.strictEqual(r.length,2); assert.strictEqual(PP.withExtraCounts([{id:'mep',cardCount:{total:112}}])[0].cardCount.total,119); assert(r.find(x=>x.id==='basep').onlyEn); const sv=r.find(x=>x.id==='svp'); assert.strictEqual(sv.name,'Promo SVP'); assert.strictEqual(sv.cardCount.total,226); });
t('IT: carte del set completate con EN + promo nuove, senza doppioni', ()=>{
  const it={id:'mep',name:'MEP IT',cards:[{id:'mep-002',localId:'002',name:'Inteleon'}]};
  const en={id:'mep',name:'MEP',cards:[{id:'mep-001',localId:'001',name:'Meganium'},{id:'mep-002',localId:'002',name:'Inteleon'}]};
  const r=PP.mergeSetCards('mep',it,en); assert.strictEqual(r.name,'MEP IT'); assert.strictEqual(r.cards.length,2+7); assert.strictEqual(r.cards[0].id,'mep-001'); assert(r.cards[0].onlyEn); assert(!r.cards[1].onlyEn); assert.strictEqual(r.cards[r.cards.length-1].id,'mep-117');
  const r2=PP.mergeSetCards('mep',null,en); assert(!r2.cards[0].onlyEn); assert.strictEqual(r2.name,'MEP');
  const en2={...en,cards:en.cards.concat([{id:'mep-111',localId:'111',name:'Masquerain'}])}; assert.strictEqual(PP.mergeSetCards('mep',null,en2).cards.filter(c=>c.id==='mep-111').length,1); });
t('McDonald\'s e Celebrations Classic', ()=>{ assert.strictEqual(PP.imgCandidates({id:'2021swsh-12'},'low')[0],'https://images.pokemontcg.io/mcd21/12.png'); assert.strictEqual(PP.imgCandidates({id:'cel25cc-CC016'},'high')[0],'https://images.pokemontcg.io/cel25c/15_D_hires.png'); assert.strictEqual(Object.keys(PP.CEL25CC).length,25); });
t('loghi: TCGdex, poi EN, poi riserve', ()=>{ const u=PP.logoCandidates({id:'svp',logo:'https://assets.tcgdex.net/it/sv/svp/logo',logoEn:'https://assets.tcgdex.net/en/sv/svp/logo'}); assert.deepStrictEqual(u,['https://assets.tcgdex.net/it/sv/svp/logo.webp','https://assets.tcgdex.net/en/sv/svp/logo.webp','https://images.pokemontcg.io/svp/logo.png']); });
t('loghi: set senza logo TCGdex', ()=>{ assert.deepStrictEqual(PP.logoCandidates({id:'2024sv'}),['https://images.scrydex.com/pokemon/mcd24-logo/logo']); assert.deepStrictEqual(PP.logoCandidates({id:'A3a'}),['https://assets.tcgdex.net/en/tcgp/A3a/001/low.webp']); assert.deepStrictEqual(PP.logoCandidates({id:'zzz'}),[]); assert.deepStrictEqual(PP.logoCandidates(null),[]); });
t('loghi: logo EN conservato nel merge IT', ()=>{ const r=PP.mergeSetList([{id:'sv01',name:'Scarlatto',cardCount:{total:1}}],[{id:'sv01',name:'SV',logo:'https://assets.tcgdex.net/en/sv/sv01/logo',cardCount:{total:1}}]); assert.strictEqual(r[0].logoEn,'https://assets.tcgdex.net/en/sv/sv01/logo'); const c=PP.mergeSetCards('sv01',{id:'sv01',cards:[]},{id:'sv01',logo:'L',cards:[]}); assert.strictEqual(c.logoEn,'L'); });
t('segnaposto riconosciuti', ()=>{ assert(PP.isPlaceholderImg('https://images.pokemontcg.io/a/1.png',640,892)); assert(!PP.isPlaceholderImg('https://images.scrydex.com/pokemon/me6-logo/logo',273,140)); });
t('Home e loghi: ogni set problematico ha un logo', ()=>{ for (const id of ['miscp','wp','jumbo','sp','ex5.5','exu','xya','mfb','bog','sve','A3a','A3b','B1a','B2a','rc']) assert(PP.logoCandidates({id}).length>0, id); });
// v13 slideshow
t('slideIndex: giro avanti e indietro', ()=>{ assert.strictEqual(PP.slideIndex(3,1,4),0); assert.strictEqual(PP.slideIndex(0,-1,4),3); assert.strictEqual(PP.slideIndex(1,1,4),2); assert.strictEqual(PP.slideIndex(2,1,0),0); });
t('swipeDir: orizzontale sì, verticale/corto no', ()=>{ assert.strictEqual(PP.swipeDir(-80,10),1); assert.strictEqual(PP.swipeDir(90,-5),-1); assert.strictEqual(PP.swipeDir(-20,0),0); assert.strictEqual(PP.swipeDir(-60,70),0); assert.strictEqual(PP.swipeDir(NaN,0),0); });
// v11 hero
t('hero: alta risoluzione TCGdex con riserva _hires', ()=>{ const u=PP.imgCandidates({id:'swsh7-218',image:'https://assets.tcgdex.net/en/swsh/swsh7/218'},'high','en'); assert.strictEqual(u[0],'https://assets.tcgdex.net/en/swsh/swsh7/218/high.webp'); assert(u.includes('https://images.pokemontcg.io/swsh7/218_hires.png')); });
// v12: stima per condizione + link Cardmarket filtrato
t('stima condizione: coefficienti ordinati', ()=>{ const f=PP.CONDITIONS.map(c=>PP.COND_FACTOR[c.id]); assert.strictEqual(f.length,7); f.forEach((x,i)=>{ assert(x>0&&x<=1); if(i) assert(x<=f[i-1]); }); });
t('stima condizione: calcolo', ()=>{ assert.strictEqual(PP.condEstimate(10,'NM'),10); assert.strictEqual(PP.condEstimate(10,'EX'),8.5); assert.strictEqual(PP.condEstimate(10,'PO'),3); assert.strictEqual(PP.condEstimate(10,'XX'),10); assert.strictEqual(PP.condEstimate(0,'EX'),null); assert.strictEqual(PP.condEstimate(undefined,'LP'),null); assert.strictEqual(PP.condEstimate(1.99,'LP'),1.19); });
t('link Cardmarket con condizione', ()=>{ assert.strictEqual(PP.cardmarketUrl('Pikachu ex','057'),'https://www.cardmarket.com/it/Pokemon/Products/Search?searchString=Pikachu%20ex%20057'); assert(PP.cardmarketUrl('Pikachu','1','MT').endsWith('&minCondition=1')); assert(PP.cardmarketUrl('Pikachu','1','EX').endsWith('&minCondition=3')); assert(PP.cardmarketUrl('Pikachu','1','PO').endsWith('&minCondition=7')); assert(!PP.cardmarketUrl('Pikachu','1','ZZ').includes('minCondition')); assert(PP.cardmarketUrl('A&B','',null).endsWith('A%26B')); });
// v14 skeleton
t('skeleton: griglia, righe, scheda', ()=>{ const g=PP.skeleton('grid',6); assert.strictEqual((g.match(/class="skc"/g)||[]).length,6); assert(/aria-busy="true"/.test(g)); assert.strictEqual((PP.skeleton('rows',4).match(/class="skr"/g)||[]).length,4); assert(/class="skt"/.test(PP.skeleton('sheet'))); });
t('skeleton: limiti ed etichetta pulita', ()=>{ assert.strictEqual((PP.skeleton('grid',999).match(/class="skc"/g)||[]).length,48); assert.strictEqual((PP.skeleton('grid',-3).match(/class="skc"/g)||[]).length,1); assert(!/<b>/.test(PP.skeleton('grid',1,'<b>x</b>'))); assert(/Cerco/.test(PP.skeleton('grid',1,'Cerco…'))); });
// v15 scanner e scheda
t('scanProgress: fasi in ordine', ()=>{ const k=['prep','load','bottom','top','full','search','done'].map(PP.scanProgress); k.forEach((x,i)=>{ if(i) assert(x>k[i-1]); }); assert.strictEqual(PP.scanProgress('done'),1); assert.strictEqual(PP.scanProgress('zzz'),0); assert.strictEqual(PP.scanProgress('toString'),0); });
t('sheetDrag: chiude solo con trascinamento deciso', ()=>{ assert(!PP.sheetDrag(30,0.2,700)); assert(PP.sheetDrag(150,0.1,700)); assert(PP.sheetDrag(50,0.9,700)); assert(!PP.sheetDrag(-200,2,700)); assert(!PP.sheetDrag(NaN,1,700)); assert(PP.sheetDrag(65,0,200)); assert(!PP.sheetDrag(55,0,200)); });
// v16: il CSS non deve avere dichiarazioni fuori da una regola (una riga orfana ha spento l'entrata del testo della Home da v11 a v15)
t('style.css: graffe bilanciate e nessuna dichiarazione orfana', ()=>{ const fs=require('fs'), path=require('path'); const css=fs.readFileSync(path.join(__dirname,'..','style.css'),'utf8').replace(/\/\*[\s\S]*?\*\//g,''); let d=0, top=''; for(const ch of css){ if(ch==='{'){ d++; top=''; } else if(ch==='}'){ d--; assert(d>=0,'graffa chiusa di troppo'); top=''; } else if(d===0){ top+=ch; assert(!/^\s*[a-z-]+\s*:[^{]*;/.test(top),'dichiarazione orfana: '+top.trim().slice(0,60)); } } assert.strictEqual(d,0,'graffe non bilanciate'); });
console.log('OK', n, 'test passati (v16)');
