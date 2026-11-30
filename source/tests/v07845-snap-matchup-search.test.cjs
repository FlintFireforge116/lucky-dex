'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),B=require(A+'tcg-classic-deck-builder'),D=require(A+'tcg-classic-decks'),S=require(A+'tcg-deck-synergy'),fx=require(A+'tcgp-battle-effects'),core=require(A+'tcgp-battle-core');
const slot=(id,uid)=>core.makePokemonSlot(id,1,uid);
function battle(side='player'){const s=core.createBattle({format:'classic',playerDeck:D.LOANER_DECK,opponentDeck:D.LOANER_DECK,firstSide:'player',seed:199});s.phase='battle';s.activeSide=side;s.turnNumber=5;s.sides[side].turnCount=3;s.sides.player.bench=[];s.sides.opponent.bench=[];return s;}
for(const side of ['player','opponent'])for(const mode of ['normal','guard','suppressed'])test(`${side} Piercing Talons vs Hidden Fates Charizard-GX: ${mode}`,()=>{
 const s=battle(side),foe=side==='player'?'opponent':'player',a=s.sides[side].active=slot('SNAPFLORIO-072','hunter'),b=s.sides[foe].active=slot('sm115-9','charizard');a.energy={Fire:2};
 if(mode==='guard')b.weaknessGuard={expiresTurn:6};if(mode==='suppressed')s.xy7HexManiacUntil=6;
 assert.deepEqual(fx.effectiveTypes(s,side,a,C.cardById),mode==='suppressed'?['Colorless']:['Colorless','Water']);
 const action=core.legalActions(s,side).find(x=>x.type==='attack'&&x.attackIndex===0);assert.ok(action);core.applyAction(s,side,action);
 const log=s.log.findLast(x=>x.type==='attack');assert.equal(log.damage,mode==='normal'?320:160);assert.equal(s.log.some(x=>x.type==='ko'&&x.side===foe),mode==='normal');
 if(mode==='normal')assert.match(log.damageReason,/Water Weakness applied/);if(mode==='guard')assert.match(log.damageReason,/Water Weakness prevented/);if(mode==='suppressed')assert.match(log.damageReason,/Double Type suppressed/);
});
test('Pichu and Grookey also loses additional type under ability suppression',()=>{const s=battle(),a=s.sides.player.active=slot('SNAPFLORIO-049','tag');assert.deepEqual(fx.effectiveTypes(s,'player',a,C.cardById),['Lightning','Grass']);s.xy7HexManiacUntil=6;assert.deepEqual(fx.effectiveTypes(s,'player',a,C.cardById),['Lightning']);});
for(const id of ['SNAPFLORIO-107','SNAPFOUNJA-077'])test(`${id} requires a real Illumina named search target`,()=>{const c=C.cardById(id),other=C.cardById('base1-4'),mon=C.CARDS.find(p=>p.battleEnabled&&p.kind==='pokemon'&&p.name.includes('Illumina')),trainer=C.cardById('SNAPFOUNJA-081');assert.ok(mon);assert.equal(S.trainerScore(c,S.context([other,c],['Fire'])),-Infinity);for(const target of [mon,trainer])assert.ok(Number.isFinite(S.trainerScore(c,S.context([other,target],['Fire']))));});
const sets=['base1','SNAPFLORIO','SNAPFOUNJA'];const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&sets.includes(c.setId)&&!c.name.includes('Illumina')).map(c=>({gameplayId:c.id,quantity:4}));
for(const style of ['competitive','random'])test(`${style} generated deck cannot add targetless Crystalbloom`,()=>{const r=B.buildDeck(rows,{sets,style,types:['Fire'],randomSeed:17});assert.ok(r.ok,r.errors?.join(' '));assert.equal(r.cards.length,30);assert.ok(!r.cards.some(id=>C.cardById(id).name==='Crystalbloom'));});
