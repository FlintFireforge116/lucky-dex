'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const A='../app/src/main/assets/',P=require(A+'snap99-final-pokemon'),L=require(A+'tcg-classic-snap99'),C=require(A+'tcg-classic-battle-data'),D=require(A+'tcgp-battle-data'),core=require(A+'tcgp-battle-core');
const fields=['rarity','hp','retreat','types','stage','evolvesFrom','weakness','weaknessValue','resistance','resistanceValue'];
const norm=v=>v??null;
test('all 78 printed Pokémon match the live registry for defensive and evolution metadata',()=>{a.equal(P.POKEMON.length,78);for(const p of P.POKEMON){for(const db of [L,C,D]){const c=db.cardById(p.id);a.ok(c,p.id);for(const f of fields)a.deepEqual(norm(c[f]),norm(p[f]),`${p.id} ${f}`);}}});
function scene(side,attacker,defender){const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:214,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;s.stadium=null;const foe=side==='player'?'opponent':'player';for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?attacker:defender,1,who+'a');b.active.energy={Grass:3,Fighting:3,Fairy:3};b.bench=[{...core.makePokemonSlot('SNAP99-131',1,who+'b'),benchSlot:0}];b.hand=[];b.discard=[];}return {s,us:s.sides[side],them:s.sides[foe]};}
function hit(side,attacker,defender,index,expected){const {s,them}=scene(side,attacker,defender),p=them.active;const action=core.legalActions(s,side).find(x=>x.type==='attack'&&x.attackIndex===index);a.ok(action,attacker);core.applyAction(s,side,action);a.equal(p.damage,expected,`${attacker} against ${defender}`);}
for(const side of ['player','opponent']){
 for(const id of ['SNAP99-ball-chansey','SNAP99-mystery-vileplume','SNAP99-mystery-porygon','SNAP99-mystery-ditto'])test(side+' Fighting no longer doubles against '+id,()=>hit(side,'SNAP99-056',id,0,10));
 for(const id of ['SNAP99-147','SNAP99-149'])test(side+' Fairy weakness doubles actual damage against '+id,()=>hit(side,'xy10-70',id,0,20));
 for(const id of ['SNAP99-124','SNAP99-144'])test(side+' Fighting resistance reduces 50 by 30 against '+id,()=>hit(side,'SNAP99-051',id,0,20));
 for(const id of ['SNAP99-delta-3','SNAP99-mystery-magnemite'])test(side+' Grass resistance reduces 30 to zero against '+id,()=>hit(side,'SNAP99-001',id,1,0));
 test(side+' regular Snorlax receives the Rare Evaluation score, sleeping print remains Uncommon',()=>{const {s,us}=scene(side,'SNAP99-143','SNAP99-131');a.equal(core.snap99EvaluationBase(s,side).special,40);us.active=core.makePokemonSlot('SNAP99-sleeping-snorlax',1,side+'a');a.equal(core.snap99EvaluationBase(s,side).special,20);});
}
