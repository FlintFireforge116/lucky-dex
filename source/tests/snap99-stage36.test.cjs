'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const effects=require('../app/src/main/assets/tcgp-battle-effects'),snap=require('../app/src/main/assets/tcg-classic-snap99'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core');
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
const ref=(cardId,uid)=>({cardId,uid});
function scene(side,id,foeId='sv8-133'){const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:['Fighting','Fire'],opponentEnergyTypes:['Fighting','Fire']});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?id:foeId,1,who+'a');b.active.energy={Grass:4,Lightning:4,Fire:4,Water:4,Darkness:4,Psychic:4,Fighting:4};b.bench=[{...core.makePokemonSlot('sv1-36',1,who+'b'),benchSlot:0}];}return {s,foe,us:s.sides[side],them:s.sides[foe]};}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
const choose=(s,pred)=>act(s,s.choiceSide,a=>a.type==='effectChoice'&&pred(a));
const evaluation='SNAP99-evaluation',tree='SNAP99-sign-4',cosmic='SNAP99-cosmic-4';
test('all 98 completed prints registered, exactly five unfinished slots gated',()=>{
 assert.equal(snap.CARDS.length,98);assert.equal(snap.CARDS.filter(c=>c.category==='main').length,63);assert.deepEqual(snap.DESIGN.filter(c=>!c.battleReady).map(c=>c.id),['SNAP99-delta-6','SNAP99-mystery-magnemite','SNAP99-mystery-vileplume','SNAP99-mystery-porygon','SNAP99-egg-articuno']);
 for(const id of [evaluation,tree,cosmic]){const c=data.cardById(id);assert.ok(c?.battleEnabled&&c.deckEligible);assert.ok(c.text);assert.ok(effects.supportsEffect(c.effect));}
 assert.equal(data.cardById(evaluation).maxDeckCopies,1);assert.equal(data.cardById(evaluation).aceSpec,true);assert.equal(data.cardById(cosmic).text,data.cardById(tree).text);
});
test('Classic deck validation accepts one Evaluation but rejects two ACE SPEC cards and excess same-name Stadium copies',()=>{
 const d=deck.slice(0,27).concat([tree,cosmic,evaluation]);assert.equal(data.validateDeck(d).ok,true,JSON.stringify(data.validateDeck(d)));assert.match(data.validateDeck([...d.slice(0,-2),evaluation,evaluation]).errors.join(' '),/one ACE SPEC/);
 const other=data.CARDS.find(c=>c.aceSpec&&c.id!==evaluation&&c.battleEnabled&&c.deckEligible);assert.ok(other);assert.match(data.validateDeck([...d.slice(0,-2),other.id,evaluation]).errors.join(' '),/one ACE SPEC/);
 assert.match(data.validateDeck([...d.slice(0,25),tree,tree,tree,cosmic,cosmic]).errors.join(' '),/Cubone Tree exceeds the four-copy limit/);
});
for(const side of ['player','opponent'])for(const id of [tree,cosmic]){
 test(side+' normal Stadium play '+id+' with recovery and matching-name restriction',()=>{
  const {s,us,them}=scene(side,'SNAP99-146','SNAP99-130');us.hand=[ref(id,'stadium'),ref(id===tree?cosmic:tree,'other')];us.energyDiscard={};us.active.energy={Fire:4,Grass:2};us.active.specialEnergy=[ref('ex1-95','rainbow')];
  act(s,side,a=>a.type==='trainer'&&a.cardId===id);assert.equal(s.stadium.cardId,id);assert.equal(us.stadiumUsed,true);us.stadiumUsed=false;assert.ok(!core.legalActions(s,side).some(a=>a.type==='trainer'&&a.cardId===(id===tree?cosmic:tree)));
  const target=them.active;act(s,side,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(s.phase,'effectChoice');assert.match(s.pendingChoice.prompt,/Cubone Tree/);choose(s,a=>a.choiceOption===1);assert.ok(us.hand.some(r=>r.uid==='rainbow'));assert.equal(us.energyDiscard.Grass,2);assert.equal(target.damage,180);
 });
 test(side+' Oak Discovery installs actual Cubone print '+id+' and excludes matching sign',()=>{
  const {s,us,foe}=scene(side,'SNAP99-146','SNAP99-130');s.stadium={cardId:'SNAP99-sign-1',uid:'rock',ownerSide:foe};us.hand=[ref('SNAP99-discovery','oak')];us.deck=[ref(id,'tree'),ref('SNAP99-cosmic-1','same')];
  act(s,side,a=>a.type==='trainer'&&a.cardId==='SNAP99-discovery');assert.ok(core.legalActions(s,side).some(a=>a.choiceCardId===id));assert.ok(!core.legalActions(s,side).some(a=>a.choiceCardId==='SNAP99-cosmic-1'));choose(s,a=>a.choiceCardId===id);assert.equal(s.snap99SecondStadium.cardId,id);assert.ok(effects.snap99HasSign(s,4,us.active,data.cardById));
  us.hand.push(ref('SNAP99-lab','lab'));act(s,side,a=>a.type==='trainer'&&a.cardId==='SNAP99-lab');assert.equal(s.stadium.cardId,'SNAP99-lab');assert.equal(s.snap99SecondStadium,undefined);assert.ok(us.discard.some(r=>r.uid==='tree'));
 });
}
for(const side of ['player','opponent'])for(const energy of [false,true]){
 test(side+' real Evaluation resolves every enabled Snap Pokémon against Rapidash, energy '+energy,()=>{
  const errors=[];for(const c of snap.CARDS.filter(c=>c.kind==='pokemon')){
   const {s,us,foe}=scene(side,c.id,'SNAP99-078');if(!energy)for(const b of Object.values(s.sides))b.active.energy={};us.hand=[ref(evaluation,'eval')];
   try{act(s,side,a=>a.type==='trainer'&&a.cardId===evaluation);const r=s.snap99EvaluationLast;assert.ok(r);assert.ok(Number.isFinite(r.reports[side].provisionalTotal));assert.ok(Number.isFinite(r.reports[foe].provisionalTotal));assert.equal(s.sides[side].discard.filter(x=>x.uid==='eval').length,1);assert.equal(s.log.filter(x=>x.type==='snap99Evaluation').length,1);}catch(e){errors.push(c.id+': '+e.message);}
  }assert.deepEqual(errors,[]);
 });
}
