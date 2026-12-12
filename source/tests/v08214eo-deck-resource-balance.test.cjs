'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),S=require(A+'tcg-deck-synergy'),B=require(A+'tcg-classic-deck-builder'),D=require(A+'tcg-classic-decks');
const c=C.cardById,fire=c('me2-119'),lady=c('sm6-109'),welder=c('sm10-189'),anchor=c('pgo-10');
const route=S.metadata(c('rsv10pt5-13')).resourceRoutes.find(r=>S.resourceMatch(r,anchor,['Fire'])&&r.repeat);
test('pure supply is restricted to verified direct Basic Energy search, matching type and source',()=>{
 assert.equal(B.pureZoneSupplyAmount(fire,'Fire'),7);assert.equal(B.pureZoneSupplyAmount(fire,'Water'),0);assert.equal(B.pureZoneSupplyAmount(lady,'Water'),4);assert.equal(B.pureZoneSupplyAmount(welder,'Fire'),0);
 for(const effect of [{...fire.effect,source:'discard'},{...fire.effect,condition:{type:'koLastOpponentTurn'}},{...fire.effect,filter:{...fire.effect.filter,name:'Fire Energy'}},{type:'sequence',effects:[fire.effect,{type:'draw',amount:2}]},{...fire.effect,side:'opponent'}])assert.equal(B.pureZoneSupplyAmount({...fire,effect},'Fire'),0);
});
test('optional supplier filler penalty counts existing physical card slots, throughput and matching Energy only',()=>{
 assert.equal(B.surplusSupplyPenalty(lady,[fire],'Fire'),0);assert.equal(B.surplusSupplyPenalty(lady,[fire,fire],'Fire'),36);
 assert.equal(B.surplusSupplyPenalty(lady,[fire,fire],'Water'),0);assert.equal(B.surplusSupplyPenalty(welder,[fire,fire],'Fire'),0);
 assert.equal(B.surplusSupplyPenalty(lady,[{...fire,effect:{...fire.effect,amount:1}},{...fire,effect:{...fire.effect,amount:1}}],'Fire'),0);
});
test('third hand supply slot is optional only for high-capacity repeat engines in eligible broad construction',()=>{
 assert.ok(route);assert.equal(B.handEngineSupplySlots(3,anchor,route,fire,2,true),2);
 for(const [r,card,n,broad] of [[route,fire,1,true],[route,fire,2,false],[{...route,repeat:false},fire,2,true],[{...route,source:'discard'},fire,2,true],[{...route,type:'Water'},fire,2,true],[route,{...fire,effect:{...fire.effect,amount:2}},2,true]])assert.equal(B.handEngineSupplySlots(3,anchor,r,card,n,broad),3);
 assert.equal(B.handEngineSupplySlots(2,anchor,route,fire,2,true),2);
});
test('matched Fire fixture preserves a repeatable engine and Welder, improves Basic access, and remains legal',()=>{
 const rows=C.CARDS.filter(x=>x.battleEnabled&&x.deckEligible!==false&&!x.basicEnergy).map(x=>({gameplayId:x.id,quantity:4}));
 const r=B.buildDeck(rows,{style:'competitive',theme:'any',types:['Fire'],requireSelectedTypes:true,randomSeed:41731});
 assert.ok(r.ok,r.errors.join('; '));assert.equal(r.focusCardId,anchor.id);assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.equal(r.cards.filter(id=>id===fire.id).length,2);assert.ok(!r.cards.includes(lady.id));assert.ok(r.cards.some(id=>c(id).name==='Buddy-Buddy Poffin'));assert.ok(B.deckSetupProfile(r.cards.map(c)).reliableEarlySlots>=3);
 const engine=r.plan.resourceEngines.find(p=>p.anchor===anchor.id);assert.ok(engine);assert.ok([engine.accelerator,...engine.prerequisites,...engine.sources].every(id=>r.cards.includes(id)));assert.ok(r.plan.trainerResourceEngines.some(p=>c(p.cardId).name==='Welder'&&p.sources.includes(fire.id)));
});
