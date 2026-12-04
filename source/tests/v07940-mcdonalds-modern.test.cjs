'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-mcdonalds');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const sets=['mcd23','mcd24'];
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Metal'].includes(t));
const ref=(cardId,uid)=>({cardId,uid});
const slot=(id,uid,benchSlot)=>({...core.makePokemonSlot(id,1,uid),...(benchSlot===undefined?{}:{benchSlot})});
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
function scene(side,id){
 const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:types,opponentEnergyTypes:types});
 s.phase='battle';s.activeSide=side;s.turnNumber=8;
 for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=slot(who===side?id:'sv10-104',who+'a');b.active.energy={};b.bench=[slot('sv10-104',who+'b',0),slot('sv10-104',who+'c',1)];b.hand=[];b.discard=[];b.energySupply=[];b.energyDiscard={};b.deck=Array.from({length:10},(_,i)=>ref('sv1-30',who+'d'+i));}
 return {s,us:s.sides[side],them:s.sides[foe]};
}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
function finish(s,choose){for(let i=0;i<30&&s.phase==='effectChoice';i++){const who=s.choiceSide;const choices=core.legalActions(s,who);const a=choose?.(choices)||choices.find(x=>x.type==='effectChoice'&&!x.choiceSkip)||choices.find(x=>x.type==='effectChoice'&&x.choiceSkip);assert.ok(a,JSON.stringify(choices));core.applyAction(s,who,a);}assert.notEqual(s.phase,'effectChoice');}
function attack(s,side,index,choose){act(s,side,a=>a.type==='attack'&&a.attackIndex===index);finish(s,choose);}
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);finish(s);}
test('all 30 new reprints have unique print IDs and retain original mechanics',()=>{
 const source=require('../docs/MCD_2023_2024_CANONICAL_SOURCE.json');
 assert.equal(pre.CARDS.filter(c=>sets.includes(c.setId)).length,30);
 for(const id of sets){assert.equal(data.SETS.find(s=>s.id===id).complete,true);const rows=require('../data/classic/'+id+'-print-compact.json');assert.equal(rows.length,15);for(const r of rows){const c=data.cardById(r.id);assert.ok(c?.battleEnabled&&c.deckEligible);assert.equal(c.name,r.name);assert.equal(c.hp,r.hp);assert.equal(c.setId,id);assert.equal(c.imageLarge,`https://images.scrydex.com/pokemon/${c.id}/large`);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[]);const original=data.cardById(source.origins[c.id]);if(original){assert.deepEqual(c.attacks,original.attacks);assert.deepEqual(c.abilities,original.abilities);assert.deepEqual(c.types,original.types);}}}
});
test('TCGdex and Scrydex IDs resolve to the correct new print',()=>{
 const p=data.projectOwnedCards([{id:'library:2023sv-001',count:2},{id:'library:mcd23-1',count:1},{id:'foo',setId:'2024sv',number:'014/15',count:1},{id:'2024sv-009',count:1}]);assert.deepEqual(p.map(x=>[x.gameplayId,x.quantity]),[['mcd23-1',3],['mcd24-9',1],['mcd24-14',1]]);
});
for(const side of ['player','opponent']){
 test(side+' Blindside only hits a damaged Pokemon and ignores bench weakness',()=>{const {s,us,them}=scene(side,'mcd24-9');us.active.energy={Darkness:1};them.bench[0]=slot('sv1-85','weak-bench',0);them.bench[0].damage=10;const target=them.bench[0];attack(s,side,0);assert.equal(target.damage,70);assert.equal(them.active.damage,0);assert.equal(them.bench[1].damage,0);});
 test(side+' Moon Mirage inflicts confusion and deals 80 damage',()=>{const {s,us,them}=scene(side,'mcd24-9');us.active.energy={Darkness:3};them.active=slot('me55-2','target');const target=them.active;attack(s,side,1);assert.equal(target.damage,80);assert.equal(target.conditions.confusion,true);});
 test(side+' Power Blast discards exactly one Energy',()=>{const {s,us,them}=scene(side,'mcd24-14');us.active.energy={Fire:3};them.active=slot('me55-2','target');const t=them.active;attack(s,side,1);assert.equal(us.active.energy.Fire,2);assert.equal(t.damage,120);});
 test(side+' Jaw Lock stops retreat on the following turn',()=>{const {s,us,them}=scene(side,'mcd24-14');us.active.energy={Fire:2};them.active.energy={Fire:5};attack(s,side,0);assert.equal(core.legalActions(s,side==='player'?'opponent':'player').some(a=>a.type==='retreat'),false);});
}
