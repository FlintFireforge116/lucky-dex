'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-ascended-heroes');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/me2pt5-print-compact.json');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless'].includes(t));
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
const ledger=require('../docs/ME2PT5_CANONICAL_SOURCE.json');
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;return h.toString(16).padStart(8,'0');}
const ids=new Set('96,116,117,120,143,148,197,237,242,268,283'.split(','));
test('11 additional prints match pinned source metadata and compile',()=>{const selected=rows.filter(c=>ids.has(c.number));assert.equal(selected.length,11);assert.ok(pre.coverage().registered>=281);for(const c of selected){const canon=[c.id,c.number,c.name,c.rarity,c.image,c.imageLarge,c.subtypes,+c.hp||null,c.types||[],c.evolvesFrom||null,c.retreat||0,c.weakness||null,c.weaknessValue||null,c.resistance||null,c.resistanceValue||null,c.attacks?.map(a=>[a.name,a.cost,a.damage,a.text])||[],c.abilities?.map(a=>[a.name,a.text,a.type])||[],c.kind==='pokemon'?[]:c.rules];assert.equal(hash(JSON.stringify(canon)),ledger.metadataFNV1aByNumber[c.number],c.id);const card=pre.cardById(c.id);assert.ok(card.battleEnabled,c.id);assert.equal(data.cardById(c.id),card);for(const a of [...(card.attacks||[]),...(card.abilities||[]),...(card.effect?[card]:[])])assert.ok(fx.supportsEffect(a.effect),c.id);if(c.subtypes.includes('MEGA'))assert.equal(data.prizeValue(card),3);}});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Trevenant requires an opposing attack KO of a Hop Pokemon last turn',()=>{for(const valid of [true,false]){const {s,us,them}=scene(side,'me2pt5-237');them.active=slot('me2pt5-152','def');us.active.energy={Psychic:1};us.lastOpponentAttackKoTurn=s.turnNumber-1;us.lastOpponentAttackKoCardIds=[valid?'me2pt5-95':'me2pt5-1'];attack(s,side,0);assert.equal(them.active.damage,valid?130:30);}});
 test(side+' Hawlucha adds 140 and discards Stadium only if present',()=>{for(const stadium of [true,false]){const {s,us,them}=scene(side,'me2pt5-268');them.active=slot('me2pt5-152','def');us.active.energy={Fighting:3};if(stadium)s.stadium={cardId:'me2pt5-197',uid:'mine',ownerSide:side};const d=them.active;attack(s,side,0);assert.equal(d.damage,stadium?260:120);assert.ok(!s.stadium);if(stadium)assert.ok(us.discard.some(r=>r.uid==='mine'));}});
 test(side+' Carbink gains Psychic typing and bonus at two remaining prizes',()=>{for(const n of [2,3]){const {s,us,them}=scene(side,'me2pt5-242');them.active=slot('me2pt5-152','def');us.active.energy={Fighting:3};them.prizes=Array.from({length:n},(_,i)=>ref('me2pt5-1','pr'+i));assert.deepEqual(fx.effectiveTypes(s,side,us.active,data.cardById).sort(),['Fighting','Psychic']);attack(s,side,0);assert.equal(them.active.damage,n===2?170:70);}});
 test(side+' Coalossal needs ten discarded Basic Fighting energy',()=>{for(const n of [9,10]){const {s,us,them}=scene(side,'me2pt5-120');them.active=slot('me2pt5-152','def');us.active.energy={Fighting:1};us.energyDiscard={Fighting:n};const d=them.active;attack(s,side,0);assert.equal(d.damage,n===10?140:0);}});
 test(side+' Kingambit adds damage per opposing prize and recoils',()=>{const {s,us,them}=scene(side,'me2pt5-148');them.active=slot('me2pt5-152','def');them.prizesTaken=2;us.active.energy={Metal:2};const d=them.active;attack(s,side,0);assert.equal(d.damage,240);assert.equal(us.active.damage,50);});
 test(side+' Pecharunt searches after direct attack KO',()=>{const {s,us,them}=scene(side,'me2pt5-148');us.active.energy={Metal:2};them.active=slot('me2pt5-143','pech');attack(s,side,0);assert.ok(them.hand.length>0);});
 test(side+' Nighttime Mine taxes Tera Pokemon on both sides only',()=>{const {s,us,them}=scene(side,'me2pt5-63');us.active=slot('me2pt5-276','normal');them.active=slot('me2pt5-152','tera');play(s,side,us,'me2pt5-197');assert.equal(fx.modifierAmount(s,side,us.active,'attackCost',data.cardById),0);for(const who of [side,foe]){const b=s.sides[who];b.active=slot('sv8-57',who+'tera');assert.equal(data.cardById(b.active.cardId).tera,true);assert.equal(fx.modifierAmount(s,who,b.active,'attackCost',data.cardById),1);}});
}
for(const side of ['player','opponent']){
 test(side+' Hawlucha survives a lethal attack on heads but not on tails',()=>{const outcomes=new Set();for(let seed=1;seed<=32&&outcomes.size<2;seed++){const {s,us,them}=scene(side,'me2pt5-148');s.rngState=(seed*123456789)>>>0;us.active.energy={Metal:2};them.active=slot('me2pt5-283','hawk');them.active.damage=100;const d=them.active;attack(s,side,0);const roll=s.log.find(x=>x.reason==='koGuard');assert.ok(roll);outcomes.add(roll.heads);if(roll.heads){assert.equal(d.damage,240);assert.equal(them.active,d);}else assert.notEqual(them.active,d);}assert.equal(outcomes.size,2);});
}
