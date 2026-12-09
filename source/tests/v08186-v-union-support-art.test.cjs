'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),B=require(A+'tcg-classic-deck-builder'),D=require(A+'tcg-classic-decks');
const editor=require(A+'tcg-classic-deck-editor')({LuckyDexClassicTCGDeckBuilder:B});
const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const id=n=>'swshp-SWSH'+n,c=C.cardById,groups=[139,155,159,163,215,287];
for(const n of groups)for(const style of ['competitive','random'])for(const seed of [123,7,981])test(`${n} ${style} seed ${seed}: balanced owned assembly and utility`,()=>{
 const r=B.buildDeck(rows,{focusCardId:id(n),style,randomSeed:seed});assert.ok(r.ok,r.errors.join(' '));assert.equal(r.cards.length,30);assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.equal(r.cards.filter(x=>c(x).aceSpec).length<=1,true);
 const u=r.plan.vUnion,qty=ids=>r.cards.filter(x=>ids.includes(x)).length;
 assert.deepEqual(r.cards.filter(x=>c(x).pokemonVUnion).sort(),c(id(n)).vUnionParts.slice().sort());assert.equal(qty(u.deckOutletIds),3);assert.equal(qty(u.handOutletIds),3);assert.ok(qty(u.supportIds.switch)>=2);assert.ok(qty(u.supportIds.healing)>=2);assert.ok(qty(u.supportIds.draw)>=3);assert.ok(qty(u.supportIds.search)>=2);assert.ok(u.discardCapacity>=8);assert.ok(r.cards.filter(x=>c(x).kind==='pokemon'&&c(x).stage==='Basic').length>=6);assert.equal(r.cards.includes('base1-83'),false);
 for(const role of ['switch','healing','draw','search'])for(const x of u.supportIds[role])assert.ok(r.selectionReport.entries.find(e=>e.cardId===x).reasons.some(e=>e.role==='v-union-'+role));
});
for(const n of groups)test(`${n}: all four actual card art URLs and labelled finite fallback`,()=>{
 const cards=c(id(n)).vUnionParts.map(c),seen=new Set();for(const card of cards){const urls=editor.unionArtworkCandidates(card,'https://example.invalid/broken.png');assert.equal(urls[0],'https://example.invalid/broken.png');assert.ok(urls.includes(card.image));assert.ok(urls.includes(card.imageLarge));const alt=urls.find(u=>u.includes('/tpci/SP/'));assert.match(alt,new RegExp('SP_'+card.number.slice(4)+'_R_EN\\.png$'));assert.ok(!seen.has(alt));seen.add(alt);
 const html=editor.cardArtworkHtml(card,urls[0]);assert.match(html,new RegExp('Piece '+card.vUnionPart+'/4'));assert.ok(html.includes('data-art-retries'));const handler=html.match(/onerror="([^"]+)"/)[1];const fake={dataset:{artRetries:JSON.stringify(urls.slice(1))},src:urls[0],style:{},nextElementSibling:{hidden:true}};for(const url of urls.slice(1)){new Function(handler).call(fake);assert.equal(fake.src,url);assert.equal(fake.nextElementSibling.hidden,true);}new Function(handler).call(fake);assert.equal(fake.style.display,'none');assert.equal(fake.nextElementSibling.hidden,false);
 }
});
test('ordinary cards retain normal artwork path',()=>{const html=editor.cardArtworkHtml(c('base1-1'),'https://example.invalid/owned.png');assert.ok(html.includes('https://example.invalid/owned.png'));assert.ok(!html.includes('data-art-retries'));});
test('restricted legal pools cannot manufacture out-of-set utility',()=>{const sets=['base1','swshp','swsh1','swsh9'];const inv=rows.filter(r=>sets.includes(c(r.gameplayId).setId)&&c(r.gameplayId).name!=='Switch'&&c(r.gameplayId).name!=='Potion');const r=B.buildDeck(inv,{focusCardId:id(215),style:'competitive',sets,randomSeed:123});assert.ok(r.ok,r.errors.join(' '));assert.ok(D.validateDraft(r.cards,inv,{requireFull:true}).ok);assert.ok(r.cards.every(x=>sets.includes(c(x).setId)));assert.ok(!r.cards.some(x=>['Switch','Potion'].includes(c(x).name)));});
