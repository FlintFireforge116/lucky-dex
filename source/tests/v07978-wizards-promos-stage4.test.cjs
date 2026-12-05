'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Fairy'].includes(t));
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
function flip(s,us,result){us.sm12WillTurn=s.turnNumber;us.sm12WillResult=result;}

for(const side of ['player','opponent']){
 test(side+' Pain Split places matching counters, without normal weakness',()=>{const {s,us,them}=scene(side,'basep-39');us.active.damage=30;us.active.energy={Psychic:1};const target=them.active;attack(s,side,0);assert.equal(target.damage,30);});
 test(side+' Burning Fire can stop or discard Fire from the entire board',()=>{for(const n of [0,2]){const {s,us,them}=scene(side,'basep-44');us.active.energy={Fire:1};us.bench[0].energy={Fire:2,Water:1};const target=them.active;let count=0;attack(s,side,0,choices=>count++<n?choices.find(a=>a.choiceTarget==='bench'&&a.effectEnergyType==='Fire'):choices.find(a=>a.choiceSkip));assert.equal(target.damage,10+10*n);assert.equal(us.bench[0].energy.Fire,2-n);assert.equal(us.bench[0].energy.Water,1);}});
 test(side+' Suicune Hypno Wave has the original heads and tails outcomes',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'basep-53');us.active.energy={Water:1,Fire:2};flip(s,us,heads);const target=them.active;attack(s,side,0);assert.equal(target.damage,heads?50:30);assert.equal(s.log.some(e=>e.type==='status'&&e.status==='sleep'),!heads);}});
}
test('Suicune retains its historical source identity and Pure Body',()=>{const c=data.cardById('basep-53');assert.equal(c.reprintOf,'ecard2-37');assert.deepEqual(c.abilities,data.cardById('ecard2-37').abilities);});
test('legacy birthday field is explicitly removed from loaded and saved state',()=>{const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/src/main/assets/app-v0167.js'),'utf8');assert.match(src,/delete migrated\.settings\.classicBirthday/);assert.match(src,/delete state\.settings\.classicBirthday/);});

test('both Birthday Pikachu rule displays explain the two-flip rule without registering dates',()=>{const ui=require('../app/src/main/assets/tcgp-battle-ui');for(const id of ['basep-24','cel25c-24_A']){const html=ui.cardRulesHtml(data.cardById(id));assert.ok(html.includes('Flip a coin to see if it is your birthday'));assert.ok(!html.includes('With a registered birthday'));}});
