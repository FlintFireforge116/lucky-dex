'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcgp-battle-data.js'),core=require('../app/src/main/assets/tcgp-battle-core.js'),ai=require('../app/src/main/assets/tcgp-battle-ai.js');
function fixture(side,id,energy,bench,hand=[]){
 const s=core.createBattle({playerDeck:data.BEGINNER_IVYSAUR_DECK,opponentDeck:data.BEGINNER_IVYSAUR_DECK,seed:832,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;
 const p=s.sides[side],f=s.sides[side==='player'?'opponent':'player'];p.turnCount=4;p.active={...core.makePokemonSlot(id,1,'a'),energy};p.bench=bench.map(([cardId,en],i)=>({...core.makePokemonSlot(cardId,1,'b'+i),energy:en,benchSlot:i}));p.hand=hand.map((cardId,i)=>({cardId,uid:'h'+i}));p.deck=Array.from({length:6},(_,i)=>({cardId:'P-A-001',uid:'d'+i}));p.discard=[];p.energyUsed=true;p.energyAvailable=false;f.active=core.makePokemonSlot('A1-003',1,'f');f.bench=[];f.hand=[];return s;
}
function legal(s,side,type,pred=()=>true){const a=core.legalActions(s,side).find(x=>x.type===type&&pred(x));assert.ok(a,`missing ${type}`);return a;}
function before(s,side,a){return ai._test.pocketSequenceBefore(s,side,core.legalActions(s,side),a,ai._test.publicPosition(s,side),3);}
for(const side of ['player','opponent']){
 test(`${side}: Volt Charge before Magnezone evolution retains its Energy`,()=>{
  const s=fixture(side,'A1-098',{Lightning:2},[],['A2-053']),p=s.sides[side];const evo=legal(s,side,'evolve');const a=before(s,side,evo);assert.equal(a?.type,'ability');core.applyAction(s,side,a);assert.equal(p.active.energy.Lightning,3);assert.equal(before(s,side,legal(s,side,'evolve')),null);core.applyAction(s,side,legal(s,side,'evolve'));assert.equal(p.active.cardId,'A2-053');assert.equal(core.attackAvailability(s,side,0).usable,true);
 });
 test(`${side}: Forest Breath before retreat can charge the incoming reserve`,()=>{
  const s=fixture(side,'A2a-010',{Grass:3},[['A1-002',{Grass:2}]]),p=s.sides[side];const a=before(s,side,legal(s,side,'retreat'));assert.equal(a?.type,'ability');assert.equal(a.effectTarget,'bench');core.applyAction(s,side,a);assert.equal(p.bench[0].energy.Grass,3);assert.equal(before(s,side,legal(s,side,'retreat')),null);
 });
 test(`${side}: Copycat saves a useful visible evolution before the redraw`,()=>{
  const s=fixture(side,'A1-001',{Grass:2},[['A1-002',{Grass:4}]],['B1-225','A1-003']),p=s.sides[side];const a=before(s,side,legal(s,side,'trainer'));assert.equal(a?.type,'evolve');assert.equal(a.target,'bench');core.applyAction(s,side,a);assert.equal(p.bench[0].cardId,'A1-003');assert.equal(before(s,side,legal(s,side,'trainer')),null);
 });
}
test('Iono may preserve a useful backup, but Red Card and Mars never trigger the own-hand rule',()=>{
 for(const id of ['A2b-069','P-A-006','A2-155']){const s=fixture('player','A1-001',{Grass:2},[],[id,'A1-033']);s.sides.opponent.hand=[{cardId:'A1-001',uid:'enemy'}];const a=before(s,'player',legal(s,'player','trainer'));assert.equal(a?.type,id==='A2b-069'?'bench':undefined);}
});
test('a hand reset must not displace the only ready Active attack',()=>{
 const s=fixture('player','A1-001',{Grass:2},[],['B1-225','A1-002']);assert.ok(legal(s,'player','attack'));assert.equal(before(s,'player',legal(s,'player','trainer')),null);
});
test('Active-only draw is used before retreat, unless the deck is empty',()=>{
 const s=fixture('player','B4a-026',{Psychic:3},[['A1-002',{}]]),p=s.sides.player;const a=before(s,'player',legal(s,'player','retreat'));assert.equal(a?.type,'ability');core.applyAction(s,'player',a);assert.equal(p.hand.length,1);assert.equal(before(s,'player',legal(s,'player','retreat')),null);
 const t=fixture('player','B4a-026',{Psychic:3},[['A1-002',{}]]);t.sides.player.deck=[];assert.equal(before(t,'player',legal(t,'player','retreat')),null);
});
test('real action selection keeps Pocket sequence decisions legal and charges before evolution',()=>{
 const s=fixture('opponent','A1-098',{Lightning:2},[],['A2-053']),p=s.sides.opponent;const a=ai.chooseAction(s,'opponent','Expert',0);assert.ok(core.legalActions(s,'opponent').some(x=>ai.sameAction(x,a)));assert.equal(a.type,'ability');core.applyAction(s,'opponent',a);assert.equal(p.active.energy.Lightning,3);const b=ai.chooseAction(s,'opponent','Expert',1);assert.equal(b.type,'evolve');core.applyAction(s,'opponent',b);assert.equal(p.active.cardId,'A2-053');
});
