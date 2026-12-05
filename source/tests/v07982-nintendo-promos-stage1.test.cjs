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

const map={3:'ex1-76',4:'ex1-31',5:'ex1-60',6:'ex1-73',7:'ex1-76',8:'ex1-73',9:'ex1-27',10:'ex1-60',11:'ex1-40',22:'ex5-29',23:'ex5-21',29:'basep-50',30:'ecard2-37',34:'ex10-17',35:'ex12-93'};
for(const [n,id] of Object.entries(map))test('np-'+n+' preserves original mechanics and unique ownership',()=>{const c=data.cardById('np-'+n),o=data.cardById(id);assert.ok(c.battleEnabled&&c.deckEligible!==false);assert.equal(c.reprintOf,id);for(const k of ['name','hp','retreat','types','weakness','resistance','stage','evolvesFrom','attacks','abilities','prizeCards'])assert.deepEqual(c[k],o[k]);assert.equal(c.image,'https://images.pokemontcg.io/np/'+n+'.png');assert.deepEqual(data.projectOwnedCards([{id:'library:np:'+n.padStart(3,'0'),quantity:2},{setId:'np',number:n+'/40',quantity:1}]).map(x=>[x.gameplayId,x.quantity]),[['np-'+n,3]]);for(const a of c.attacks)for(const t of Object.keys(codes))if(t!=='Colorless'&&a.cost.includes(codes[t]))assert.ok(c.deckMeta.energyTypes.includes(t));});
test('Nintendo set is mixed only and retains original 15 registered prints',()=>{const set=data.SETS.find(x=>x.id==='np');assert.equal(set.complete,data.coverage().nintendoPromos.enabled===40);assert.equal(set.mixedOnly,true);assert.equal(set.printedTotal,40);assert.ok(data.coverage().nintendoPromos.enabled>=15);assert.equal(data.CARDS.filter(c=>c.setId==='np').length,data.coverage().nintendoPromos.enabled);const builder=require('../app/src/main/assets/tcg-classic-deck-builder'),cpu=require('../app/src/main/assets/tcg-classic-opponents');assert.ok(builder.SET_IDS.includes('np'));assert.ok(cpu.SETS.includes('np'));assert.equal(builder.buildDeck([],{sets:['np']}).ok,false);assert.equal(cpu.generate({sets:['np']}).ok,false);});
for(const side of ['player','opponent']){
 test(side+' np-34 Burning Aura applies to both actives at checkup',()=>{const {s,us,them}=scene(side,'np-34');const a=us.active,b=them.active;act(s,side,x=>x.type==='endTurn');assert.equal(a.damage,10);assert.equal(b.damage,10);assert.ok(s.log.some(x=>x.type==='ex10BurningAura'));});
 test(side+' np-30 Hypno Wave retains both coin outcomes',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'np-30');us.active.energy={Water:1,Fire:2};flip(s,us,heads);const target=them.active;attack(s,side,0);assert.equal(target.damage,heads?50:30);assert.equal(s.log.some(e=>e.type==='status'&&e.status==='sleep'),!heads);}});
 test(side+' np-30 Pure Body rejects first physical Water attachment',()=>{const {s,us}=scene(side,'np-30');const water=data.CARDS.find(c=>c.basicEnergy&&c.subtype==='Water');us.hand=[ref(water.id,'water')];const has=a=>a.type==='attachSpecial'&&a.target==='active';assert.ok(!core.legalActions(s,side).some(has));assert.ok(core.legalActions(s,side).some(a=>a.type==='attachSpecial'&&a.target==='bench'));us.active.energy={Fire:1};act(s,side,has);assert.equal(us.active.energy.Fire,0);assert.equal(us.active.energy.Water,1);});
}
