'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
const opponent=require('../app/src/main/assets/tcg-classic-opponents');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Psychic'].includes(t));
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

const ids=['bwp-BW95','xyp-XY27','xyp-XY91','xyp-XY176','smp-SM78','smp-SM148','smp-SM231'];
test('all seven distinct Festival prints map to their own gameplay IDs',()=>{
 assert.equal(data.coverage().bwPromos.enabled,99);assert.ok(data.coverage().xyPromos.enabled>=208);assert.ok(data.coverage().smPromos.enabled>=249);assert.equal(data.SETS.find(x=>x.id==='bwp').complete,true);
 const art=new Set();for(const id of ids){const c=data.cardById(id);assert.ok(c?.battleEnabled&&c.deckEligible&&c.image);assert.equal(c.name,'Champions Festival');assert.equal(c.trainerType,'Stadium');assert.deepEqual(c.effect,data.cardById(ids[0]).effect);assert.deepEqual(fx.validateEffect(c.effect),[]);assert.equal(data.projectOwnedCards([{id:id.toUpperCase(),quantity:2}])[0]?.gameplayId,id);art.add(c.image);}assert.equal(art.size,7);
});
for(const side of ['player','opponent'])for(const id of ids){const foe=side==='player'?'opponent':'player';
 test(side+' '+id+' requires three Benched and heals only own team once per turn',()=>{
  const {s,us,them}=scene(side,'sv10-104');us.hand=[ref(id,'festival')];us.active.damage=30;us.bench[0].damage=5;us.bench[1].damage=20;them.active.damage=30;
  act(s,side,a=>a.type==='trainer'&&a.cardId===id);assert.equal(s.stadium?.cardId,id);
  assert.ok(!core.legalActions(s,side).some(a=>a.type==='stadiumAction'));
  us.bench.push(slot('sv10-104','third',2));us.bench[2].damage=10;
  act(s,side,a=>a.type==='stadiumAction');assert.deepEqual([us.active,...us.bench].map(p=>p.damage),[20,0,10,0]);assert.equal(them.active.damage,30);assert.ok(!core.legalActions(s,side).some(a=>a.type==='stadiumAction'));
  act(s,side,a=>a.type==='endTurn');them.bench.push(slot('sv10-104','foethird',2));them.bench[1].damage=20;
  act(s,foe,a=>a.type==='stadiumAction');assert.equal(them.active.damage,20);assert.equal(them.bench[1].damage,10);assert.equal(us.active.damage,20);
 });
}

test('older promo collection projection supports canonical and library IDs, unusual numbering, suffixes and excludes Pocket rows',()=>{
 for(const [id,set,number] of [['hgssp-HGSS01','hgssp','HGSS01'],['bwp-BW004','bwp','BW004'],['bwp-BW95','bwp','95'],['xyp-XY67a','xyp','XY67a'],['xyp-XY176','xyp','176']]){
 const rows=data.projectOwnedCards([{id:id.toUpperCase(),quantity:2},{setId:'library:'+set,number,quantity:3},{id,source:'tcgp',quantity:9}]);assert.equal(rows.length,1,id);assert.equal(rows[0].gameplayId,id);assert.equal(rows[0].quantity,5);}
 assert.equal(data.projectOwnedCards([{setId:'bwp',number:'XY95'}]).length,0);
});
