'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-30th-celebration');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/me55-print-compact.json');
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
test('stage 2 preserves independent reprint identity and equal effects',()=>{for(const [b,a] of [[60,134],[73,136],[85,138],[89,139],[102,155]]){const base=pre.cardById('me55-'+b),alt=pre.cardById('me55-'+a);assert.ok(base.battleEnabled&&alt.battleEnabled);assert.notEqual(base.id,alt.id);assert.notEqual(base.image,alt.image);assert.deepEqual(alt.attacks,base.attacks);assert.deepEqual(alt.abilities,base.abilities);}assert.ok(pre.CARDS.length>=114);});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Pika Chain counts only Pikachu and Pikachu ex on own board',()=>{const {s,us,them}=scene(side,'me55-34');us.active.energy={Lightning:3};us.bench=[slot('me55-53','pikaex',0),slot('me55-23','pika',1),slot('me55-56','other',2)];them.active=slot('sv10-104','target');them.bench[0]=slot('me55-23','foe',0);const target=them.active;attack(s,side,0);assert.equal(target.damage,120);});
 test(side+' Tropical Vibes draws to six and applies sleep',()=>{const {s,us}=scene(side,'me55-43');us.active.energy={Fire:2};us.hand=[ref('me55-23','hand')];attack(s,side,0);assert.equal(us.hand.length,6);assert.ok(s.log.some(e=>e.type==='status'&&e.status==='sleep')||us.active.conditions.sleep||s.log.some(e=>e.status==='sleep'));});
 test(side+' Miraidon discards Lightning only',()=>{const {s,us,them}=scene(side,'me55-62');us.active.energy={Lightning:2,Grass:1};const actor=us.active;them.active=slot('me5-16','target');attack(s,side,1);assert.equal(actor.energy.Lightning||0,0);assert.equal(actor.energy.Grass,1);});
 test(side+' Jirachi ex draws to seven without discarding existing hand',()=>{const {s,us}=scene(side,'me55-102');us.active.energy={Metal:1};us.hand=[ref('me55-23','keep')];attack(s,side,0);assert.equal(us.hand.length,7);assert.ok(us.hand.some(r=>r.uid==='keep'));});
 test(side+' Lunala counts own discarded Energy, not opponent discard',()=>{const {s,us,them}=scene(side,'me55-80');us.active.energy={Psychic:1};us.energyDiscard={Fire:2,Grass:1};them.energyDiscard={Water:4};them.active=slot('me5-16','target');const target=them.active;attack(s,side,0);assert.equal(target.damage,80);});
 test(side+' Lucario damages only one opposing Bench Pokémon',()=>{const {s,us,them}=scene(side,'me55-83');us.active.energy={Fighting:2,Grass:1};them.active=slot('me5-16','target');const bench=them.bench.slice();attack(s,side,0);assert.deepEqual(bench.map(p=>p.damage).sort((a,b)=>a-b),[0,60]);});
 test(side+' Lugia discards Fire, Water and Lightning but preserves extra Energy',()=>{const {s,us,them}=scene(side,'me55-121');us.active.energy={Fire:1,Water:1,Lightning:1,Grass:1};const actor=us.active;them.active=slot('me5-16','target');attack(s,side,0);for(const t of ['Fire','Water','Lightning'])assert.equal(actor.energy[t]||0,0);assert.equal(actor.energy.Grass,1);});
 test(side+' Poké Pad rejects rule boxes and finds regular Pokémon',()=>{const {s,us}=scene(side,'me55-23');us.deck=[ref('me55-53','ex'),ref('me55-23','ordinary')];play(s,side,us,'me55-126');assert.ok(us.hand.some(x=>x.uid==='ordinary'));assert.ok(!us.hand.some(x=>x.uid==='ex'));});
 test(side+' Switch replaces the Active with own Bench',()=>{const {s,us}=scene(side,'me55-23');const old=us.active;play(s,side,us,'me55-127');assert.notEqual(us.active.uid,old.uid);assert.ok(us.bench.some(x=>x.uid===old.uid));});
 test(side+' Ultra Ball pays two other cards before search',()=>{const {s,us}=scene(side,'me55-23');us.hand=[ref('me55-128','trainer'),ref('me55-23','pay1'),ref('me55-24','pay2')];us.deck=[ref('me55-53','found')];act(s,side,a=>a.type==='trainer'&&a.cardId==='me55-128');finish(s);assert.ok(us.hand.some(x=>x.uid==='found'));assert.ok(us.discard.some(x=>x.uid==='pay1')&&us.discard.some(x=>x.uid==='pay2'));});
 test(side+' Nidorina heals exactly one chosen friendly Pokémon',()=>{const {s,us}=scene(side,'me55-88');us.active.damage=50;us.bench[0].damage=40;const before=us.active.damage+us.bench[0].damage;act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.active.damage+us.bench[0].damage,before-30);});
 test(side+' Cherrim searches Energy Zone and can distribute Energy',()=>{const {s,us}=scene(side,'me55-7');us.active.energy={Grass:1};us.energySupply=['Fire','Water'];attack(s,side,0);const board=[us.active,...us.bench];assert.equal(board.reduce((n,p)=>n+Number(p.energy.Fire||0),0),1);assert.equal(board.reduce((n,p)=>n+Number(p.energy.Water||0),0),1);});
 test(side+' Zoroark reduces retreat only from Bench',()=>{const {s,us}=scene(side,'me55-19');us.bench[0]=slot('me55-96','z',0);assert.equal(fx.modifierAmount(s,side,us.active,'retreatCost',data.cardById),-2);us.active=slot('me55-96','z');us.bench[0]=slot('me55-19','k',0);assert.equal(fx.modifierAmount(s,side,us.active,'retreatCost',data.cardById),0);});
 test(side+' Minior discards all Energy and hits a selected Bench target',()=>{const {s,us,them}=scene(side,'me55-124');us.active.energy={Grass:3,Fire:1};const actor=us.active,bench=them.bench.slice();act(s,side,a=>a.type==='attack'&&(a.effectSelection===bench[0].uid||a.target==='bench'||a.targetBenchIndex===0||a.benchIndex===0));finish(s);assert.equal(Object.values(actor.energy).reduce((a,b)=>a+b,0),0);assert.deepEqual(bench.map(p=>p.damage).sort((a,b)=>a-b),[0,120]);});

}
