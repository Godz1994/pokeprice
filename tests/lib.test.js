const assert = require('assert');
const PP = require(process.argv[2] || '../app/lib.js');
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
t('img: senza immagine usa pokemontcg.io', ()=>{ assert.deepStrictEqual(PP.imgCandidates({id:'sm7.5-1'},'low'),['https://images.pokemontcg.io/sm75/1.png','https://images.pokemontcg.io/sm7pt5/1.png','https://images.scrydex.com/pokemon/sm75-1/medium','https://images.scrydex.com/pokemon/sm75-1/large']); assert.strictEqual(PP.imgCandidates({id:'swsh4.5sv-SV001'},'high')[0],'https://images.pokemontcg.io/swsh45sv/SV001_hires.png'); });
t('img: id strano', ()=>{ assert.deepStrictEqual(PP.imgCandidates({},'low'),[]); assert.deepStrictEqual(PP.imgCandidates(null,'low'),[]); });
t('img: kit allenatore prova altre lingue', ()=>{ const u=PP.imgCandidates({id:'tk-xy-n-1'},'low'); assert(u.includes('https://assets.tcgdex.net/it/tk/tk-xy-n/1/low.webp')); });
t('img: prefisso con zeri (H06 -> H6)', ()=>{ assert(PP.imgCandidates({id:'ecard2-H06'},'low').includes('https://images.pokemontcg.io/ecard2/H6.png')); });
// v5 promo
t('promo: immagini Limitless per set promo (IT poi EN)', ()=>{ const u=PP.imgCandidates({id:'svp-050'},'low','it'); assert.strictEqual(u[0],'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/SVP/SVP_050_R_IT_SM.png'); assert.strictEqual(u[1],'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/SVP/SVP_050_R_EN_SM.png'); });
t('promo: prefissi tolti e numero a 3 cifre', ()=>{ assert(PP.imgCandidates({id:'swshp-SWSH074'},'high')[0].endsWith('/SP/SP_074_R_EN_LG.png')); assert(PP.imgCandidates({id:'xyp-XY67a'},'low')[0].endsWith('/XYP/XYP_067a_R_EN_SM.png')); assert(PP.imgCandidates({id:'hgssp-HGSS01'},'low')[0].endsWith('/HSP/HSP_001_R_EN_SM.png')); });
t('promo: TCGdex resta la prima scelta', ()=>{ const u=PP.imgCandidates({id:'svp-001',image:'https://assets.tcgdex.net/en/sv/svp/001'},'low','en'); assert(u[0].startsWith('https://assets.tcgdex.net/')); assert(u[1].includes('limitless')); });
t('30th-c: numero stampato CC', ()=>{ assert.strictEqual(PP.printedNum({id:'30th-c-001',localId:'001'}),'CC2'); assert.strictEqual(PP.printedNum({id:'svp-001',localId:'001'}),'001'); assert(PP.imgCandidates({id:'30th-c-014'},'low')[0].endsWith('/30C/30C_CC1_R_EN_SM.png')); assert.strictEqual(Object.keys(PP.CC30).length,30); assert.strictEqual(new Set(Object.values(PP.CC30)).size,30); });
t('promo mancanti: SMP 30a/103a/104a (MEP 111-117 ora in TCGdex)', ()=>{ assert.strictEqual(PP.extraCards('mep').length,0); assert.strictEqual(PP.extraCards('smp').length,3); assert.strictEqual(PP.extraCard('smp-SM30a').name,'Tapu Koko'); assert.strictEqual(PP.extraCard('sv01-001'),null); });
t('ordine naturale numeri', ()=>{ const a=['SM31','SM30a','SM30','SM2','SM104a','SM104']; a.sort(PP.cmpLocal); assert.deepStrictEqual(a,['SM2','SM30','SM30a','SM31','SM104','SM104a']); assert(PP.cmpLocal('110','111')<0); assert(PP.cmpLocal('MUSEUM','001')>0||PP.cmpLocal('MUSEUM','001')<0); });
t('IT: set completati con EN', ()=>{ const m=[{id:'svp',name:'Promo SVP',cardCount:{total:198}}], e=[{id:'basep',name:'Wizards',cardCount:{total:53}},{id:'svp',name:'SVP',cardCount:{total:226}}];
  const r=PP.mergeSetList(m,e); assert.strictEqual(r.length,2); assert.strictEqual(PP.withExtraCounts([{id:'mep',cardCount:{total:119}}])[0].cardCount.total,119); assert.strictEqual(PP.withExtraCounts([{id:'smp',cardCount:{total:248}}])[0].cardCount.total,251); assert(r.find(x=>x.id==='basep').onlyEn); const sv=r.find(x=>x.id==='svp'); assert.strictEqual(sv.name,'Promo SVP'); assert.strictEqual(sv.cardCount.total,226); });
t('IT: carte del set completate con EN + promo nuove, senza doppioni', ()=>{
  const it={id:'smp',name:'SMP IT',cards:[{id:'smp-SM02',localId:'SM02',name:'Pikachu'}]};
  const en={id:'smp',name:'SMP',cards:[{id:'smp-SM01',localId:'SM01',name:'Rowlet'},{id:'smp-SM02',localId:'SM02',name:'Pikachu'}]};
  const r=PP.mergeSetCards('smp',it,en); assert.strictEqual(r.name,'SMP IT'); assert.strictEqual(r.cards.length,2+3); assert.strictEqual(r.cards[0].id,'smp-SM01'); assert(r.cards[0].onlyEn); assert(!r.cards[1].onlyEn); assert.strictEqual(r.cards[r.cards.length-1].id,'smp-SM104a');
  const r2=PP.mergeSetCards('smp',null,en); assert(!r2.cards[0].onlyEn); assert.strictEqual(r2.name,'SMP');
  const en2={...en,cards:en.cards.concat([{id:'smp-SM30a',localId:'SM30a',name:'Tapu Koko'}])}; assert.strictEqual(PP.mergeSetCards('smp',null,en2).cards.filter(c=>c.id==='smp-SM30a').length,1);
  assert.strictEqual(PP.mergeSetCards('mep',null,{id:'mep',cards:[{id:'mep-111',localId:'111',name:'Masquerain'}]}).cards.length,1); });
t('McDonald\'s e Celebrations Classic', ()=>{ assert.strictEqual(PP.imgCandidates({id:'2021swsh-12'},'low')[0],'https://images.pokemontcg.io/mcd21/12.png'); assert.strictEqual(PP.imgCandidates({id:'cel25cc-CC016'},'high')[0],'https://images.pokemontcg.io/cel25c/15_D_hires.png'); assert.strictEqual(Object.keys(PP.CEL25CC).length,25); });
t('loghi: TCGdex, poi EN, poi riserve', ()=>{ const u=PP.logoCandidates({id:'svp',logo:'https://assets.tcgdex.net/it/sv/svp/logo',logoEn:'https://assets.tcgdex.net/en/sv/svp/logo'}); assert.deepStrictEqual(u,['https://assets.tcgdex.net/it/sv/svp/logo.webp','https://assets.tcgdex.net/en/sv/svp/logo.webp','https://images.pokemontcg.io/svp/logo.png']); });
t('loghi: set senza logo TCGdex', ()=>{ assert.deepStrictEqual(PP.logoCandidates({id:'2024sv'}),['https://images.scrydex.com/pokemon/mcd24-logo/logo']); assert.deepStrictEqual(PP.logoCandidates({id:'A3a'}),['https://assets.tcgdex.net/en/tcgp/A3a/001/low.webp']); assert.deepStrictEqual(PP.logoCandidates({id:'zzz'}),[]); assert.deepStrictEqual(PP.logoCandidates(null),[]); });
t('loghi: logo EN conservato nel merge IT', ()=>{ const r=PP.mergeSetList([{id:'sv01',name:'Scarlatto',cardCount:{total:1}}],[{id:'sv01',name:'SV',logo:'https://assets.tcgdex.net/en/sv/sv01/logo',cardCount:{total:1}}]); assert.strictEqual(r[0].logoEn,'https://assets.tcgdex.net/en/sv/sv01/logo'); const c=PP.mergeSetCards('sv01',{id:'sv01',cards:[]},{id:'sv01',logo:'L',cards:[]}); assert.strictEqual(c.logoEn,'L'); });
// v29: riserva Scrydex e retro generico
t('img: Scrydex come ultima riserva (codici set come pokemontcg.io)', ()=>{ let u=PP.imgCandidates({id:'2014xy-1'},'low'); assert.deepStrictEqual(u.slice(-2),['https://images.scrydex.com/pokemon/mcd14-1/medium','https://images.scrydex.com/pokemon/mcd14-1/large']); assert(!PP.imgCandidates({id:'2014xy-1'},'high').some(x=>x.endsWith('/medium'))); u=PP.imgCandidates({id:'tk-hs-g-1'},'high'); assert(u.includes('https://images.scrydex.com/pokemon/tk4b-1/large')); u=PP.imgCandidates({id:'mep-093'},'low'); assert(u.indexOf('https://images.scrydex.com/pokemon/mep-93/medium')<u.indexOf('https://images.scrydex.com/pokemon/mep-093/medium')); assert(PP.imgCandidates({id:'exu-!'},'low').includes('https://images.scrydex.com/pokemon/ex10-!/medium')); assert(PP.imgCandidates({id:'ex5.5-2'},'low').includes('https://images.scrydex.com/pokemon/pop1-2/medium')); assert(PP.imgCandidates({id:'B2a-001'},'low').includes('https://images.scrydex.com/pokemon/b2a-1/medium')); });
t('segnaposto Scrydex (retro della carta)', ()=>{ assert(PP.isPlaceholderImg('https://images.scrydex.com/pokemon/b2a-1/medium',367,511)); assert(PP.isPlaceholderImg('https://images.scrydex.com/pokemon/b2a-1/large',640,892)); assert(!PP.isPlaceholderImg('https://images.scrydex.com/pokemon/sv1-1/medium',367,512)); assert(!PP.isPlaceholderImg('https://images.scrydex.com/pokemon/mcd23-logo/logo',367,511)); });t('segnaposto riconosciuti', ()=>{ assert(PP.isPlaceholderImg('https://images.pokemontcg.io/a/1.png',640,892)); assert(!PP.isPlaceholderImg('https://images.scrydex.com/pokemon/me6-logo/logo',273,140)); });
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
t('style.css: graffe bilanciate e nessuna dichiarazione orfana', ()=>{ const fs=require('fs'), path=require('path'); const css=fs.readFileSync(path.join(__dirname,'..','app','style.css'),'utf8').replace(/\/\*[\s\S]*?\*\//g,''); let d=0, top=''; for(const ch of css){ if(ch==='{'){ d++; top=''; } else if(ch==='}'){ d--; assert(d>=0,'graffa chiusa di troppo'); top=''; } else if(d===0){ top+=ch; assert(!/^\s*[a-z-]+\s*:[^{]*;/.test(top),'dichiarazione orfana: '+top.trim().slice(0,60)); } } assert.strictEqual(d,0,'graffe non bilanciate'); });
// v17: possesso per variante, compatibile con dati e backup vecchi
t('varianti: voce vecchia = tutto Normale', ()=>{ assert.deepStrictEqual(PP.variantQty({qty:3}),{normal:3,reverse:0,holo:0}); assert.deepStrictEqual(PP.variantQty(null),{normal:0,reverse:0,holo:0}); assert.deepStrictEqual(PP.variantQty({qty:2,v:'x'}),{normal:2,reverse:0,holo:0}); assert.strictEqual(PP.variantText({qty:3}),''); });
t('varianti: qty resta il totale', ()=>{ let e={qty:1,cond:'LP',name:'P'}; e=PP.setVariantQty(e,'reverse',2); assert.strictEqual(e.qty,3); assert.deepStrictEqual(e.v,{normal:1,reverse:2,holo:0}); assert.strictEqual(e.cond,'LP'); assert.strictEqual(e.name,'P'); e=PP.setVariantQty(e,'holo',1); assert.strictEqual(e.qty,4); assert.strictEqual(PP.variantText(e),'1 Normale · 2 Reverse · 1 Holo'); e=PP.setVariantQty(e,'reverse',0); e=PP.setVariantQty(e,'holo',0); assert.strictEqual(e.qty,1); assert.strictEqual(e.v,undefined); assert.strictEqual(PP.setVariantQty(e,'normal',0),null); assert.strictEqual(PP.setVariantQty(null,'holo',-2),null); assert.strictEqual(PP.setVariantQty(null,'reverse',1).qty,1); });
t('varianti: qty cambiato da scanner/versioni vecchie', ()=>{ assert.deepStrictEqual(PP.variantQty({qty:4,v:{normal:1,reverse:2,holo:0}}),{normal:2,reverse:2,holo:0}); assert.deepStrictEqual(PP.variantQty({qty:1,v:{normal:0,reverse:2,holo:3}}),{normal:0,reverse:1,holo:0}); assert.deepStrictEqual(PP.variantQty({qty:2,v:{reverse:1,holo:5}}),{normal:0,reverse:1,holo:1}); });
t('varianti: elenco da mostrare', ()=>{ assert.deepStrictEqual(PP.variantList({normal:true,reverse:true,holo:false,firstEdition:false},{qty:1}),['normal','reverse']); assert.deepStrictEqual(PP.variantList({holo:true},{qty:1}),[]); assert.deepStrictEqual(PP.variantList(null,{qty:1}),[]); assert.deepStrictEqual(PP.variantList({holo:true},{qty:2,v:{reverse:1}}),['normal','reverse','holo']); assert.deepStrictEqual(PP.variantList({normal:true,reverse:true,holo:true}),['normal','reverse','holo']); assert.deepStrictEqual(PP.variantList({normal:false,reverse:true,holo:true},{qty:1}),['normal','reverse','holo']); assert.strictEqual(PP.variantLabel('normal',{holo:true,reverse:true}),'Non indicata'); assert.strictEqual(PP.variantLabel('normal',{normal:true}),'Normale'); assert.strictEqual(PP.variantLabel('normal',null),'Normale'); assert.strictEqual(PP.variantLabel('holo',{}),'Holo'); });
t('varianti: backup codice e JSON', ()=>{ const st={coll:{'sv1-1':{qty:3,v:{normal:1,reverse:2,holo:0}},'sv1-2':{qty:1}},wish:{}}; const code=PP.toCode(st); const b=PP.parseBackup(code); assert.deepStrictEqual(b.coll['sv1-1'].v,{normal:1,reverse:2,holo:0}); assert.strictEqual(b.coll['sv1-1'].qty,3); assert.strictEqual(b.coll['sv1-2'].v,undefined); assert(!JSON.parse(Buffer.from(PP.toCode({coll:{'a-1':{qty:1}},wish:{}}),'base64').toString()).v);
  const j=PP.parseBackup(JSON.stringify({coll:{'a-1':{qty:2,v:{reverse:9,holo:'<x>'}},'a-2':{qty:1,v:{normal:1}}}})); assert.deepStrictEqual(j.coll['a-1'].v,{normal:0,reverse:2,holo:0}); assert.strictEqual(j.coll['a-2'].v,undefined);
  const old=PP.parseBackup(Buffer.from(JSON.stringify({c:{'a-1':2},w:[]})).toString('base64')); assert.deepStrictEqual(old.coll['a-1'],{qty:2}); });
t('varianti: valore con prezzo holo per Reverse/Holo', ()=>{ const cm={trend:2,avg:2,'trend-holo':5}; assert.strictEqual(PP.entryValue({qty:3},cm),6); assert.strictEqual(PP.entryValue({qty:3,v:{reverse:1,holo:1}},cm),2+5+5); assert.strictEqual(PP.entryValue({qty:2,v:{reverse:2}},{trend:2}),4); assert.strictEqual(PP.entryValue({qty:2,v:{holo:1}},{'trend-holo':7}),14); assert.strictEqual(PP.entryValue({qty:1},null),null);
  const tv=PP.totalValue({'a-1':{qty:2,v:{reverse:1}},'a-2':{qty:1}},{'a-1':{cm}}); assert.strictEqual(tv.total,7); assert.strictEqual(tv.missing,1); assert.strictEqual(tv.copies,3); });
// v18 avvisi prezzo desideri
t('parseEUR', ()=>{ assert.strictEqual(PP.parseEUR('12,50'),12.5); assert.strictEqual(PP.parseEUR('€ 8'),8); assert.strictEqual(PP.parseEUR('1.250,5'),1250.5); assert.strictEqual(PP.parseEUR('3.99'),3.99); assert.strictEqual(PP.parseEUR(2.345),2.35);
  for (const x of ['', '0', '-3', 'abc', '1,2,3', '12,345', null, undefined, 1e7, NaN]) assert.strictEqual(PP.parseEUR(x),null,String(x)); });
t('wishAlerts: solo sotto soglia, ordinati', ()=>{ const wish={'a-1':{target:10},'a-2':{target:5},'a-3':{},'a-4':{target:3},'a-5':{target:20}};
  const cards={'a-1':{name:'Uno',cm:{trend:8}},'a-2':{cm:{trend:5}},'a-3':{cm:{trend:1}},'a-4':{cm:{trend:3.5}},'a-5':{cm:{'trend-holo':10}}};
  const r=PP.wishAlerts(wish,cards); assert.deepStrictEqual(r.map(x=>x.id),['a-5','a-1','a-2']); assert.strictEqual(r[1].name,'Uno'); assert.strictEqual(r[1].saving,2); assert.strictEqual(r[2].saving,0);
  assert.deepStrictEqual(PP.wishAlerts({'a-1':{target:10}},{}),[]); assert.deepStrictEqual(PP.wishAlerts(null,null),[]); });
t('backup: soglia desideri (codice e JSON) compatibile', ()=>{ const st={coll:{'a-1':{qty:1}},wish:{'b-1':{name:'X',target:4.5},'b-2':{}}};
  const b=PP.parseBackup(PP.toCode(st)); assert.strictEqual(b.wish['b-1'].target,4.5); assert.strictEqual(b.wish['b-2'].target,undefined);
  const j=PP.parseBackup(JSON.stringify({coll:{'a-1':{qty:1}},wish:{'b-1':{name:'X',target:'<x>'},'b-2':{target:7}}})); assert.strictEqual(j.wish['b-1'].target,undefined); assert.strictEqual(j.wish['b-2'].target,7);
  const old=PP.parseBackup(Buffer.from(JSON.stringify({c:{'a-1':2},w:['b-1']})).toString('base64')); assert.deepStrictEqual(old.wish,{'b-1':{}});
  const m=PP.mergeImport({coll:{},wish:{'b-1':{name:'X'}},hist:{}},{coll:{},wish:{'b-1':{target:3}},hist:{}},'merge'); assert.strictEqual(m.wish['b-1'].target,3); assert.strictEqual(m.wish['b-1'].name,'X');
  const m2=PP.mergeImport({coll:{},wish:{'b-1':{target:2}},hist:{}},{coll:{},wish:{'b-1':{target:3}},hist:{}},'merge'); assert.strictEqual(m2.wish['b-1'].target,2); });
// v19 importazione elenchi
t('parseList: testo libero', ()=>{ const r=PP.parseList('Pikachu 025/165\n\n# commento\n2x Charizard ex 199/165\nMew ex 151/165 x3\n025/165\nSVP 050\nSWSH074\nCharizard ex\n123\n?!');
  assert.strictEqual(r.length,9);
  assert.deepStrictEqual(r[0].info,{kind:'num',prefix:'',num:'025',total:'165',totalPrefix:''}); assert.strictEqual(r[0].name,'Pikachu'); assert.strictEqual(r[0].qty,1); assert.strictEqual(r[0].line,1);
  assert.strictEqual(r[1].qty,2); assert.strictEqual(r[1].name,'Charizard ex'); assert.strictEqual(r[1].info.num,'199'); assert.strictEqual(r[1].line,4);
  assert.strictEqual(r[2].qty,3); assert.strictEqual(r[2].name,'Mew ex');
  assert.strictEqual(r[3].name,''); assert.strictEqual(r[3].info.total,'165');
  assert.deepStrictEqual(r[4].info,{kind:'promo',prefix:'SVP',num:'050'}); assert.deepStrictEqual(r[5].info,{kind:'promo',prefix:'SWSH',num:'074'});
  assert.strictEqual(r[6].info,undefined); assert.strictEqual(r[6].name,'Charizard ex');
  assert(r[7].bad); assert(r[8].bad); });
t('parseList: prefissi e quantità strane', ()=>{ const r=PP.parseList('Pikachu TG05/TG30\n0x Mew 1/1\n1000 x Mew 2/2\nPikachu (025/165) ×2');
  assert.deepStrictEqual(r[0].info,{kind:'num',prefix:'TG',num:'05',total:'30',totalPrefix:'TG'}); assert.strictEqual(r[1].qty,1); assert.strictEqual(r[3].qty,2); assert.strictEqual(r[3].name,'Pikachu');
  assert.strictEqual(r[2].qty,1); assert(r[2].info); });
t('parseList: nostro CSV collezione e mancanti', ()=>{ const coll={'sv01-025':{qty:3,cond:'LP',v:{normal:1,reverse:2,holo:0}},'svp-050':{qty:1}};
  const lines=['id;nome;set;quantita;condizione;prezzo_eur;totale_eur;normale;reverse;holo'];
  for (const [id,e] of Object.entries(coll)) lines.push([id,'Pika; "chu"','Set',e.qty,PP.condOf(e),'','',...Object.values(PP.variantQty(e))].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(';'));
  const r=PP.parseList(lines.join('\n')); assert.strictEqual(r.length,2);
  assert.strictEqual(r[0].id,'sv01-025'); assert.strictEqual(r[0].qty,3); assert.strictEqual(r[0].cond,'LP'); assert.deepStrictEqual(r[0].v,{normal:1,reverse:2,holo:0}); assert.strictEqual(r[0].name,'Pika; "chu"');
  assert.strictEqual(r[1].id,'svp-050'); assert.strictEqual(r[1].cond,'NM'); assert.strictEqual(r[1].v,undefined);
  const mc=PP.missingCSV('Base',[{id:'base1-4',localId:'4',name:'Charizard'},{id:'base1-5',localId:'5',name:'X'}],{'base1-5':{qty:1}},{});
  const r2=PP.parseList(mc); assert.strictEqual(r2.length,1); assert.strictEqual(r2[0].id,'base1-4'); assert.strictEqual(r2[0].qty,1);
  const r3=PP.parseList('id;nome\n"<script>";"x"'); assert(r3[0].bad);
  assert.strictEqual(PP.parseList(Array(300).fill('Pikachu 1/2').join('\n')).length,200); assert.deepStrictEqual(PP.parseList(null),[]); });
t('addListEntry: somma senza toccare le scelte esistenti', ()=>{ const c={name:'Pikachu',image:'img',setName:'S'};
  assert.deepStrictEqual(PP.addListEntry(undefined,{qty:2},c),{qty:2,name:'Pikachu',image:'img',setName:'S'});
  assert.strictEqual(PP.addListEntry(undefined,{qty:1,cond:'LP'},c).cond,'LP'); assert.strictEqual(PP.addListEntry(undefined,{qty:1,cond:'NM'},c).cond,undefined);
  const ex=PP.addListEntry({qty:2,cond:'EX',v:{normal:0,reverse:2,holo:0}},{qty:1,cond:'PO',v:{normal:0,reverse:0,holo:1}},c); assert.strictEqual(ex.qty,3); assert.strictEqual(ex.cond,'EX'); assert.deepStrictEqual(ex.v,{normal:1,reverse:2,holo:0});
  assert.deepStrictEqual(PP.addListEntry(undefined,{qty:3,v:{normal:1,reverse:2,holo:0}},null),{qty:3,v:{normal:1,reverse:2,holo:0}});
  assert.strictEqual(PP.addListEntry({qty:998},{qty:5},null).qty,999); });
// v20 storico prezzi per carta
t('dayNum/dayLabel', ()=>{ const d=PP.dayNum(new Date(2026,11,4,23,59)); assert.strictEqual(d,PP.dayNum(new Date(2026,11,4,0,1))); assert.strictEqual(PP.dayNum(new Date(2026,11,5,0,1))-d,1); assert.strictEqual(PP.dayLabel(d),'4 dic 2026'); assert.strictEqual(PP.dayNum('boh'),null); });
t('pushPricePoint: un punto al giorno, immutabile', ()=>{ const m0={}; const m1=PP.pushPricePoint(m0,'a-1',10.5,100); assert.deepStrictEqual(m0,{}); assert.deepStrictEqual(m1['a-1'],[[100,1050]]);
  const m2=PP.pushPricePoint(m1,'a-1',11,100); assert.deepStrictEqual(m2['a-1'],[[100,1100]]); assert.deepStrictEqual(m1['a-1'],[[100,1050]]);
  assert.strictEqual(PP.pushPricePoint(m2,'a-1',11,100),m2); const m3=PP.pushPricePoint(m2,'a-1',9.99,101); assert.deepStrictEqual(m3['a-1'],[[100,1100],[101,999]]);
  assert.strictEqual(PP.pushPricePoint(m3,'a-1',5,99),m3); assert.strictEqual(PP.pushPricePoint(m3,'a-1',0,102),m3); assert.strictEqual(PP.pushPricePoint(m3,'a-1',null,102),m3); assert.strictEqual(PP.pushPricePoint(m3,'',5,102),m3);
  let m={}; for(let i=0;i<400;i++) m=PP.pushPricePoint(m,'b',1+i/100,i); assert.strictEqual(m.b.length,365); assert.strictEqual(m.b[0][0],35); assert.strictEqual(PP.pushPricePoint(m,'b',2,500,3).b.length,3);
  assert.deepStrictEqual(PP.pushPricePoint(null,'c',1,1),{c:[[1,100]]}); });
t('priceHistory e dati rovinati', ()=>{ assert.deepStrictEqual(PP.priceHistory({}, 'x'),{n:0,prices:[]}); assert.strictEqual(PP.priceHistory(null,'x').n,0);
  const h=PP.priceHistory({x:[[10,1000],'boh',[11,-5],[12,1250],[13.5,1]]},'x'); assert.strictEqual(h.n,2); assert.deepStrictEqual(h.prices,[10,12.5]); assert.strictEqual(h.change,25); assert.strictEqual(h.first,10); assert.strictEqual(h.last,12); assert.strictEqual(h.min,10); assert.strictEqual(h.max,12.5);
  assert.deepStrictEqual(PP.pricePoints({x:'rotto'},'x'),[]); });
t('prunePriceHist', ()=>{ const m={a:[[1,100],[2,200],[3,300]],b:[[1,5]],c:'rotto'}; assert.deepStrictEqual(PP.prunePriceHist(m,new Set(['a','c']),2),{a:[[2,200],[3,300]]}); assert.deepStrictEqual(Object.keys(PP.prunePriceHist(m)),['a','b']); });
// v21 scanner: più foto di fila
t('scanLogGroups: raggruppa e ordina per ultima aggiunta', ()=>{ assert.deepStrictEqual(PP.scanLogGroups(['a','b','a','c']),[{id:'c',n:1},{id:'a',n:2},{id:'b',n:1}]); assert.deepStrictEqual(PP.scanLogGroups([]),[]); assert.deepStrictEqual(PP.scanLogGroups(null),[]); assert.deepStrictEqual(PP.scanLogGroups(['',5,'x']),[{id:'x',n:1}]); });
t('scanLogRemove: ultima o per carta, senza toccare l\'originale', ()=>{ const l=['a','b','a','c']; let r=PP.scanLogRemove(l); assert.strictEqual(r.id,'c'); assert.deepStrictEqual(r.log,['a','b','a']); r=PP.scanLogRemove(l,'a'); assert.deepStrictEqual(r.log,['a','b','c']); assert.strictEqual(r.id,'a'); assert.deepStrictEqual(l,['a','b','a','c']); r=PP.scanLogRemove(l,'z'); assert.strictEqual(r.id,null); assert.strictEqual(PP.scanLogRemove([]).id,null); });
t('scanUndoEntry: toglie Normale, poi Reverse/Holo, conserva condizione', ()=>{ assert.strictEqual(PP.scanUndoEntry({qty:1}),null); assert.deepStrictEqual(PP.scanUndoEntry({qty:3,cond:'LP'}),{qty:2,cond:'LP'}); const r=PP.scanUndoEntry({qty:3,v:{normal:1,reverse:2,holo:0}}); assert.strictEqual(r.qty,2); assert.strictEqual(PP.variantQty(r).normal,0); assert.strictEqual(PP.variantQty(r).reverse,2); const h=PP.scanUndoEntry({qty:2,v:{normal:0,reverse:0,holo:2}}); assert.strictEqual(h.qty,1); assert.strictEqual(PP.variantQty(h).holo,1); assert.strictEqual(PP.scanUndoEntry(null),null); assert.strictEqual(PP.scanUndoEntry({qty:0}),null); });
// v22 inquadratura dal vivo
t('liveFrame: cornice centrata in proporzione carta', ()=>{ const r=PP.liveFrame(1280,720,390,700,0); assert(r); assert.strictEqual(r.frame.w,Math.round(390*0.78)); assert(Math.abs(r.frame.h/r.frame.w-88/63)<0.01); assert.strictEqual(r.frame.x,Math.round((390-r.frame.w)/2)); const d=PP.liveFrame(1280,720,1000,600,0); assert(d.frame.h<=540+1); assert(Math.abs(d.frame.h/d.frame.w-88/63)<0.01); });
t('liveFrame: zona del video con object-fit cover', ()=>{ const r=PP.liveFrame(1000,1000,500,500,0); const near=(a,b)=>Math.abs(a-b)<=2; assert(near(r.src.x,r.frame.x*2)&&near(r.src.y,r.frame.y*2)&&near(r.src.w,r.frame.w*2)&&near(r.src.h,r.frame.h*2), JSON.stringify(r)); const c=PP.liveFrame(1920,1080,390,700,0.06); assert(c.src.x>=0&&c.src.y>=0&&c.src.x+c.src.w<=1920&&c.src.y+c.src.h<=1080); assert(Math.abs(c.src.h/c.src.w-88/63)<0.05); });
t('liveFrame: non copre scritta e bottoni', ()=>{ const r=PP.liveFrame(1920,1080,1440,900,0.06,60,110); assert(r.frame.y>=60); assert(r.frame.y+r.frame.h<=900-110); assert(Math.abs(r.frame.h/r.frame.w-88/63)<0.01); const s=PP.liveFrame(1920,1080,390,300,0,200,200); assert(s && s.frame.h>0); });
t('liveFrame: misure non valide', ()=>{ assert.strictEqual(PP.liveFrame(0,720,390,700),null); assert.strictEqual(PP.liveFrame(1280,720,NaN,700),null); assert.strictEqual(PP.liveFrame(),null); });
// v23 raddrizzamento: carta sintetica (bordo, riquadro immagine, righe di testo) su sfondo scuro, ruotata di `deg`
const fakeCard=(deg,W=240,H=320,noise=0)=>{ const g=new Uint8Array(W*H), a=deg*Math.PI/180, c=Math.cos(a), s=Math.sin(a), cx=W/2, cy=H/2; let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647;};
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){ const dx=x-cx, dy=y-cy, u=dx*c+dy*s, v=-dx*s+dy*c; let val=30;
    if(Math.abs(u)<84&&Math.abs(v)<117){ val=Math.abs(u)>76||Math.abs(v)>109?200:235; if(Math.abs(u)<66&&v>-90&&v<-10) val=110; for(let k=0;k<5;k++){ const yy=10+k*16; if(v>yy&&v<yy+5&&u>-60&&u<(k%2?40:55)) val=60; } }
    g[y*W+x]=Math.max(0,Math.min(255,val+(noise?(rnd()-0.5)*noise:0))); }
  return {g,W,H}; };
t('skewAngle: carta dritta resta a 0', ()=>{ const {g,W,H}=fakeCard(0); const r=PP.skewAngle(g,W,H); assert(r && Math.abs(r.deg)<=0.5, JSON.stringify(r)); assert.strictEqual(PP.deskewDeg(r),0); });
t('skewAngle: trova la rotazione (orario e antiorario)', ()=>{ for(const d of [3,-4,6.5,-8]){ const {g,W,H}=fakeCard(d,240,320,20); const r=PP.skewAngle(g,W,H); assert(Math.abs(r.deg-d)<=0.75, d+' -> '+JSON.stringify(r)); assert(Math.abs(PP.deskewDeg(r)-r.deg)<1e-9 && r.gain>=1.08, JSON.stringify(r)); } });
t('skewAngle: immagine piatta o misure non valide', ()=>{ const g=new Uint8Array(100*100).fill(128); const r=PP.skewAngle(g,100,100); assert.strictEqual(r.deg,0); assert.strictEqual(PP.deskewDeg(r),0); assert.strictEqual(PP.skewAngle(null,10,10),null); assert.strictEqual(PP.skewAngle(new Uint8Array(4),10,10),null); assert.strictEqual(PP.deskewDeg(null),0); });
t('deskewDeg: soglie', ()=>{ assert.strictEqual(PP.deskewDeg({deg:0.5,gain:2,n:999}),0); assert.strictEqual(PP.deskewDeg({deg:3,gain:1.01,n:999}),0); assert.strictEqual(PP.deskewDeg({deg:3,gain:1.5,n:50}),0); assert.strictEqual(PP.deskewDeg({deg:12,gain:2,n:999}),0); assert.strictEqual(PP.deskewDeg({deg:-3,gain:1.5,n:999}),-3); });
// v24 prezzo di acquisto
t('buy: pulizia e backup a codice', ()=>{ const st={coll:{'sv1-1':{qty:2,buy:'3,50'},'sv1-2':{qty:1,buy:-4},'sv1-3':{qty:1}},wish:{}}; const b=PP.parseBackup(PP.toCode({coll:{'sv1-1':{qty:2,buy:3.5},'sv1-3':{qty:1}},wish:{}})); assert.strictEqual(b.coll['sv1-1'].buy,3.5); assert.strictEqual(b.coll['sv1-3'].buy,undefined); const j=PP.parseBackup(JSON.stringify(st)); assert.strictEqual(j.coll['sv1-1'].buy,3.5); assert.strictEqual(j.coll['sv1-2'].buy,undefined); });
t('buy: backup vecchi senza b restano validi', ()=>{ const old=Buffer.from(JSON.stringify({c:{'sv1-1':2},w:[]})).toString('base64'); const b=PP.parseBackup(old); assert.strictEqual(b.coll['sv1-1'].qty,2); assert.strictEqual(b.coll['sv1-1'].buy,undefined); });
t('buy: varianti e import non lo perdono', ()=>{ const r=PP.setVariantQty({qty:1,buy:2},'reverse',1); assert.strictEqual(r.buy,2); const m=PP.mergeImport({coll:{'a-1':{qty:1}},wish:{},hist:{}},{coll:{'a-1':{qty:1,buy:5}},wish:{},hist:{}},'merge'); assert.strictEqual(m.coll['a-1'].buy,5); });
t('entryGain', ()=>{ const g=PP.entryGain({qty:2,buy:5},14); assert.strictEqual(g.cost,10); assert.strictEqual(g.gain,4); assert.strictEqual(Math.round(g.pct),40); assert.strictEqual(PP.entryGain({qty:2},14),null); assert.strictEqual(PP.entryGain({qty:2,buy:5},null),null); const l=PP.entryGain({qty:1,buy:10},6); assert.strictEqual(l.gain,-4); });
t('collGain: solo carte con acquisto e valore', ()=>{ const coll={'a-1':{qty:1,buy:10},'a-2':{qty:3,buy:1},'a-3':{qty:1},'a-4':{qty:1,buy:2}}; const val={'a-1':12,'a-2':6,'a-3':50,'a-4':null}; const g=PP.collGain(coll,(id)=>val[id]); assert.strictEqual(g.n,2); assert.strictEqual(g.noVal,1); assert.strictEqual(g.cost,13); assert.strictEqual(g.gain,5); assert.strictEqual(PP.collGain({'a-3':{qty:1}},()=>1).n,0); });
t('elenco CSV con acquisto_eur', ()=>{ const r=PP.parseList('id;nome;quantita;acquisto_eur\nsv1-1;Pikachu;2;"1,20"'); assert.strictEqual(r[0].buy,1.2); const e=PP.addListEntry(null,r[0],{name:'Pikachu'}); assert.strictEqual(e.buy,1.2); const e2=PP.addListEntry({qty:1,buy:9},r[0],null); assert.strictEqual(e2.buy,9); });
// v24 ricerca/filtri collezione
const INFO={'sv1-1':{name:'Pikachu',setName:'Scarlatto e Violetto',value:3,gain:1},'sv1-2':{name:'Pokémon Center Lady',setName:'Scarlatto e Violetto',value:null,gain:null},'swsh7-218':{name:'Rayquaza VMAX',setName:'Evolving Skies',value:400,gain:-20},'sv1-10':{name:'Arcanine',setName:'Scarlatto e Violetto',value:3,gain:null}};
const ids=Object.keys(INFO), inf=(id)=>INFO[id];
t('collRows: ordini', ()=>{ assert.deepStrictEqual(PP.collRows(ids,{sort:'value'},inf),['swsh7-218','sv1-10','sv1-1','sv1-2']); assert.deepStrictEqual(PP.collRows(ids,{sort:'gain'},inf),['sv1-1','swsh7-218','sv1-10','sv1-2']); assert.deepStrictEqual(PP.collRows(ids,{sort:'name'},inf),['sv1-10','sv1-1','sv1-2','swsh7-218']); assert.deepStrictEqual(PP.collRows(ids,{sort:'set'},inf),['swsh7-218','sv1-1','sv1-2','sv1-10']); assert.strictEqual(PP.collRows(ids,{sort:'boh'},inf)[0],'swsh7-218'); });
t('collRows: ricerca senza accenti e filtro set', ()=>{ assert.deepStrictEqual(PP.collRows(ids,{q:'pokemon'},inf),['sv1-2']); assert.deepStrictEqual(PP.collRows(ids,{q:'  RAY  vmax'},inf),['swsh7-218']); assert.deepStrictEqual(PP.collRows(ids,{q:'skies'},inf),['swsh7-218']); assert.deepStrictEqual(PP.collRows(ids,{set:'Evolving Skies'},inf),['swsh7-218']); assert.deepStrictEqual(PP.collRows(ids,{q:'pika',set:'Evolving Skies'},inf),[]); assert.deepStrictEqual(PP.collSets(ids,(id)=>INFO[id].setName),['Evolving Skies','Scarlatto e Violetto']); });
t('fitText', ()=>{ const m=(s)=>s.length*10; assert.strictEqual(PP.fitText('Pikachu',100,m),'Pikachu'); const r=PP.fitText('Rayquaza VMAX alternativa',100,m); assert(m(r)<=100 && r.endsWith('…'), r); assert.strictEqual(PP.fitText(null,100,m),''); });
// v25 dati al sicuro e prezzi offline
const D=864e5, NOW=Date.UTC(2026,11,5,12);
t('daysSince/backupAgo', ()=>{ assert.strictEqual(PP.daysSince(NOW-3*D-1000,NOW),3); assert.strictEqual(PP.daysSince(null,NOW),null); assert.strictEqual(PP.daysSince(NOW+D,NOW),null); assert.strictEqual(PP.backupAgo(null),'mai'); assert.strictEqual(PP.backupAgo(0),'oggi'); assert.strictEqual(PP.backupAgo(1),'ieri'); assert.strictEqual(PP.backupAgo(20),'20 giorni fa'); });
t('isIOS', ()=>{ assert(PP.isIOS('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)','iPhone',5)); assert(PP.isIOS('Mozilla/5.0 (Macintosh)','MacIntel',5)); assert(!PP.isIOS('Mozilla/5.0 (Macintosh)','MacIntel',0)); assert(!PP.isIOS('Mozilla/5.0 (Linux; Android 14)','Linux',5)); assert(!PP.isIOS(null)); });
t('safetyNudge', ()=>{ const b={n:5,now:NOW,ios:false,standalone:false};
  assert.strictEqual(PP.safetyNudge({...b,n:0}),null);
  assert.deepStrictEqual(PP.safetyNudge(b),{kind:'backup',days:null});
  assert.strictEqual(PP.safetyNudge({...b,n:2}),null); // poche carte e mai fatto: niente
  assert.strictEqual(PP.safetyNudge({...b,last:NOW-3*D}),null);
  assert.deepStrictEqual(PP.safetyNudge({...b,last:NOW-14*D}),{kind:'backup',days:14});
  assert.strictEqual(PP.safetyNudge({...b,snooze:NOW+D}),null);
  assert.deepStrictEqual(PP.safetyNudge({...b,snooze:NOW-1}),{kind:'backup',days:null});
  assert.deepStrictEqual(PP.safetyNudge({...b,last:NOW-D,ios:true}),{kind:'install'});
  assert.strictEqual(PP.safetyNudge({...b,last:NOW-D,ios:true,standalone:true}),null);
  assert.deepStrictEqual(PP.safetyNudge({...b,n:1,ios:true}),{kind:'install'}); assert.strictEqual(PP.safetyNudge(null),null); });
t('safetyNudge: rinvii separati per backup e invito Home (v30)', ()=>{ const b={n:5,now:NOW,ios:true,standalone:false};
  assert.strictEqual(PP.safetyNudge({...b,last:NOW-D,snoozeInstall:NOW+D}),null); // invito rinviato
  assert.deepStrictEqual(PP.safetyNudge({...b,last:NOW-D,snoozeInstall:NOW-1}),{kind:'install'}); // rinvio scaduto
  assert.deepStrictEqual(PP.safetyNudge({...b,last:NOW-14*D,snoozeInstall:NOW+D}),{kind:'backup',days:14}); // il rinvio dell'invito non zittisce il backup
  assert.deepStrictEqual(PP.safetyNudge({...b,last:NOW-D,snooze:NOW+D}),{kind:'install'}); // il rinvio del backup non zittisce l'invito
  assert.strictEqual(PP.safetyNudge({...b,last:NOW-14*D,snooze:NOW+D}),null); }); // backup dovuto ma rinviato: niente, nemmeno l'invito
t('pricesAge/shortDay', ()=>{ const c={a:{t:NOW-2*D,cm:{trend:1}},b:{t:NOW,cm:{trend:1}},x:{t:NOW-9*D,cm:null}}; assert.deepStrictEqual(PP.pricesAge(['a','b','x','zz'],c),{oldest:NOW-2*D,newest:NOW}); assert.deepStrictEqual(PP.pricesAge([],c),{oldest:null,newest:null}); assert.strictEqual(PP.shortDay(new Date(2026,11,3,10).getTime()),'3 dic'); assert.strictEqual(PP.shortDay(NaN),''); });
// v26 Cerca per numero
t('searchPlan', ()=>{ let r=PP.searchPlan('025/165'); assert.strictEqual(r.mode,'num'); assert.strictEqual(r.info.num,'025'); assert.strictEqual(r.info.total,'165'); assert.strictEqual(r.name,null);
  r=PP.searchPlan('Pikachu 025/165'); assert.strictEqual(r.mode,'num'); assert.strictEqual(r.name,'Pikachu');
  r=PP.searchPlan('svp 050'); assert.strictEqual(r.mode,'num'); assert.strictEqual(r.info.kind,'promo'); assert.strictEqual(r.info.prefix,'SVP'); assert.strictEqual(r.name,null);
  r=PP.searchPlan('Pikachu SWSH074'); assert.strictEqual(r.info.prefix,'SWSH'); assert.strictEqual(r.name,'Pikachu');
  assert.deepStrictEqual(PP.searchPlan('025'),{mode:'hint',num:'025'});
  assert.deepStrictEqual(PP.searchPlan('Pikachu 025'),{mode:'name',name:'Pikachu',num:'025'});
  assert.deepStrictEqual(PP.searchPlan('Charizard'),{mode:'name',name:'Charizard',num:null});
  assert.deepStrictEqual(PP.searchPlan('Mew ex'),{mode:'name',name:'Mew ex',num:null}); assert.strictEqual(PP.searchPlan('  '),null); });
t('searchRows: set e ordine', ()=>{ const L=[{id:'sv1-2',name:'Zubat',localId:'2'},{id:'sv1-10',name:'Abra',localId:'10'},{id:'swsh7-5',name:'Abra',localId:'5'},{id:'sv1-3',name:'Mew',localId:'3'}]; const pr={'sv1-2':5,'sv1-10':1,'swsh7-5':9};
  assert.strictEqual(PP.setIdOf('swsh4.5sv-SV001'),'swsh4.5sv'); assert.strictEqual(PP.setIdOf('x'),'');
  assert.deepStrictEqual(PP.searchRows(L,{set:'sv1'}).map(c=>c.id),['sv1-2','sv1-10','sv1-3']);
  assert.deepStrictEqual(PP.searchRows(L,{sort:'price-desc'},(id)=>pr[id]??null).map(c=>c.id),['swsh7-5','sv1-2','sv1-10','sv1-3']);
  assert.deepStrictEqual(PP.searchRows(L,{sort:'price-asc'},(id)=>pr[id]??null).map(c=>c.id),['sv1-10','sv1-2','swsh7-5','sv1-3']);
  assert.deepStrictEqual(PP.searchRows(L,{sort:'name'}).map(c=>c.id),['sv1-10','swsh7-5','sv1-3','sv1-2']);
  assert.deepStrictEqual(PP.searchRows(L,{sort:'new'}).map(c=>c.id),L.map(c=>c.id)); assert.strictEqual(L[0].id,'sv1-2'); });
// v27 statistiche
t('collStats', ()=>{ const coll={a:{qty:2,setName:'S1'},b:{qty:1},c:{qty:1,setName:'S2'},d:{qty:0}}; const cards={a:{name:'A',setName:'S1',rarity:'Rare'},b:{name:'B',setName:'S2',rarity:'Common'},c:{name:'C',setName:'S2'}}; const v={a:10,b:6,c:null};
  const r=PP.collStats(coll,cards,(id)=>v[id]??null);
  assert.deepStrictEqual(r.sets.map(x=>[x.name,x.value,x.count,x.priced]),[['S1',10,2,1],['S2',6,2,1]]);
  assert.deepStrictEqual(r.rarities.map(x=>x.name),['Rare','Common','Rarità non indicata']);
  assert.deepStrictEqual(r.top.map(x=>[x.id,x.each]),[['b',6],['a',5]]); assert.strictEqual(r.total,16);
  assert.deepStrictEqual(PP.collStats({},{},null),{sets:[],rarities:[],top:[],total:0}); });
// v32: confronto del numero stampato condiviso tra Cerca e scanner
t('matchCardNum: numero semplice e zeri', ()=>{ assert.strictEqual(PP.matchCardNum({id:'sv01-025',localId:'025'},'25',''),true); assert.strictEqual(PP.matchCardNum({id:'sv01-026',localId:'026'},'25',''),false); assert.strictEqual(PP.matchCardNum(null,'',''),true); });
t('matchCardNum: sigle TG/GG', ()=>{ assert.strictEqual(PP.matchCardNum({id:'swsh7-TG12',localId:'TG12'},'12','TG'),true); assert.strictEqual(PP.matchCardNum({id:'swsh7-012',localId:'012'},'12','TG'),false); assert.strictEqual(PP.matchCardNum({id:'swsh7-GG30',localId:'GG30'},'30','GG'),true); assert.strictEqual(PP.matchCardNum({id:'swsh7-TG12',localId:'TG12'},'13','TG'),false); });
t('matchCardNum: promo con localId solo numerico', ()=>{ assert.strictEqual(PP.matchCardNum({id:'svp-050',localId:'050'},'050','SVP'),true); assert.strictEqual(PP.matchCardNum({id:'svp-051',localId:'051'},'050','SVP'),false); });
// v33: scelta dei candidati in base al nome (nome scritto vs nome letto)
t('rankCandidates: strict filtra e segnala il piano B', ()=>{ const L=[{id:'a',name:'Lunatone'},{id:'b',name:'Darkrai'},{id:'c',name:'Darkrai ex'}]; assert.deepStrictEqual(PP.rankCandidates(L,{name:'darkrai',strictName:true}).map(x=>x.id),['b','c']); assert.deepStrictEqual(PP.rankCandidates(L,{name:'Pikachu',strictName:true}),[]); assert.deepStrictEqual(PP.rankCandidates(L,{}).map(x=>x.id),['a','b','c']); });
t('rankCandidates: non strict riordina per somiglianza', ()=>{ const L=[{id:'a',name:'Lunatone'},{id:'b',name:'Darkrai'}]; assert.deepStrictEqual(PP.rankCandidates(L,{name:'Darkra1',strictName:false,ref:'Darkra1 / 012/030'}).map(x=>x.id),['b','a']); assert.deepStrictEqual(PP.rankCandidates(L,{name:'Darkrai',strictName:false}).map(x=>x.id),['b']); });
// v36: scanner continuo
t('scanKey e scanVote: due letture uguali, poi non si ripete', ()=>{ const k=(x)=>PP.scanKey(PP.parseCollector(x)); assert.strictEqual(k('025/165'),'25/165'); assert.strictEqual(k('TG12/TG30'),'TG12/30'); assert.strictEqual(k('SVP 050'),'SVP50'); assert.strictEqual(k('niente'),'');
  let v=PP.scanVote(null,'25/165'); assert.strictEqual(v.hit,''); v=PP.scanVote(v,''); assert.strictEqual(v.hit,''); v=PP.scanVote(v,'25/165'); assert.strictEqual(v.hit,'25/165','una lettura vuota in mezzo non conta');
  for(let i=0;i<6;i++){ v=PP.scanVote(v,i%3?'25/165':''); assert.strictEqual(v.hit,'','stessa carta ferma: una volta sola'); }
  v=PP.scanVote(v,'26/165'); assert.strictEqual(v.hit,''); v=PP.scanVote(v,'26/165'); assert.strictEqual(v.hit,'26/165');
  v=PP.scanVote({hist:[],last:''},'26/165'); v=PP.scanVote(v,'26/165'); assert.strictEqual(v.hit,'26/165','dopo il tocco si rilegge la stessa'); });
t('scanVote: letture sempre diverse non confermano', ()=>{ let v=null; for(const k of ['1/10','2/10','3/10','4/10','5/10','1/10']){ v=PP.scanVote(v,k); assert.strictEqual(v.hit,''); } });
t('parseCollector: lingua e set accanto al numero non sono sigle', ()=>{ for(const x of ['SVI EN 081/198','EN081/198','SBI 081/198']){ const r=PP.parseCollector(x); assert.strictEqual(r.prefix,'',x); assert.strictEqual(r.num,'081'); } assert.strictEqual(PP.parseCollector('TG12/TG30').prefix,'TG'); assert.strictEqual(PP.parseCollector('GG05/70').prefix,'GG'); assert.strictEqual(PP.parseCollector('RC5/RC32').prefix,'RC'); assert.strictEqual(PP.parseCollector('SV001/SV122').prefix,'SV'); });
t('scanSure', ()=>{ const L=[{name:'Pikachu'},{name:'Raichu'}]; assert.strictEqual(PP.scanSure(L,'Pikachu HP 60'),true); assert.strictEqual(PP.scanSure([{name:'Pikachu'},{name:'Pikachu'}],'Pikachu'),false,'stesso nome: non sicuro'); assert.strictEqual(PP.scanSure(L,'xx'),false); assert.strictEqual(PP.scanSure([],''),false); });
t('liveStrips', ()=>{ const z=PP.liveStrips({x:10,y:100,w:700,h:1000}); assert.deepStrictEqual(z.num,{x:10,y:940,w:700,h:160}); assert.deepStrictEqual(z.name,{x:10,y:130,w:700,h:150}); assert.strictEqual(PP.liveStrips(null),null); });
t('browserName e camHelp', ()=>{ const ip='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ';
  assert.strictEqual(PP.browserName(ip+'Version/18.0 Mobile/15E148 Safari/604.1 OPT/5.2.1'),'Opera'); assert.strictEqual(PP.browserName(ip+'Version/18.0 Mobile/15E148 Safari/604.1'),'Safari'); assert.strictEqual(PP.browserName(ip+'CriOS/130.0 Mobile/15E148 Safari/604.1'),'Chrome'); assert.strictEqual(PP.browserName(''),'');
  const h=PP.camHelp('NotAllowedError',{ios:true,browser:'Opera'}); assert(/bloccata/.test(h.title)&&/Impostazioni.*Opera/.test(h.steps[0]));
  for(const k of ['slow','NotAllowedError','SecurityError','NotReadableError','ended','NotFoundError','OverconstrainedError','black','ocr','insecure','none','Boh']) for(const ios of [true,false]){ const x=PP.camHelp(k,{ios}); assert(x.title&&x.steps.length&&!/undefined/.test(x.title+x.steps.join()),k); } });
t('versione: APP_V in app.js = CACHE in sw.js', ()=>{ const fs=require('fs'),p=require('path'),r=(f)=>fs.readFileSync(p.join(__dirname,'..','app',f),'utf8'); assert.strictEqual(r('app.js').match(/APP_V = '(v\d+)'/)[1],r('sw.js').match(/pokeprice-(v\d+)/)[1]); });
console.log('OK', n, 'test passati (v36)');
