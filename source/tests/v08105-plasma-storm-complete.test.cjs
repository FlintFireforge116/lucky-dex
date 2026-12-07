'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),O=require('../app/src/main/assets/tcg-classic-opponents'),B=require('../app/src/main/assets/tcg-classic-deck-builder');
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
const choose=(x,side,part)=>act(x.s,side,a=>a.type==='effectChoice'&&a.choiceLabel?.includes(part));
const play=(x,side,id)=>{x.us.hand.push(ref(id,'played-'+id));act(x.s,side,a=>a.type==='trainer'&&a.cardId===id);finish(x.s);};
const veil=side=>{const x=scene(side,'sv10-104');x.them.active=slot('bw8-104','veil');return x;};
function effect(x,side,trainer,e,extra={}){fx.applyEffect(e,{state:x.s,side,foeSide:side==='player'?'opponent':'player',attacker:x.us.active,defender:x.them.active,cardById:data.cardById,trainerRef:ref(trainer,'item'),random:()=>0.1,action:{},...extra});}
for(const side of ['player','opponent']){
 test(side+' Bright Veil protects Active and Bench from opposing Items, not Supporters or attacks',()=>{const x=veil(side);for(const p of [x.them.active,...x.them.bench]){assert.ok(fx.protectedFromEffects(p,{state:x.s,side,foeSide:side==='player'?'opponent':'player',cardById:data.cardById,trainerRef:ref('bw8-123','laser')}));assert.equal(fx.protectedFromEffects(p,{state:x.s,side,foeSide:side==='player'?'opponent':'player',cardById:data.cardById,trainerRef:ref('bw8-118','colress')}),false);assert.equal(fx.protectedFromEffects(p,{state:x.s,side,foeSide:side==='player'?'opponent':'player',cardById:data.cardById,isAttack:true}),false);}});
 test(side+' Laser flips but cannot inflict status through Bright Veil; suppression and Bench remove protection',()=>{for(const mode of ['active','suppressed','bench']){const x=veil(side);if(mode==='suppressed')x.s.xy7HexManiacUntil=x.s.turnNumber;if(mode==='bench'){x.them.bench[0]=x.them.active;x.them.bench[0].benchSlot=0;x.them.active=slot('bw8-1','other');}effect(x,side,'bw8-123',data.cardById('bw8-123').effect);assert.equal(Boolean(x.them.active.conditions.poison),mode!=='active');assert.equal(Boolean(x.them.active.conditions.sleep),mode!=='active');assert.ok(x.s.log.some(l=>l.type==='coin'&&l.reason==='bw8:hypnotoxicLaser'));}});
 test(side+' Escape Rope switches its user but not the protected opponent',()=>{const x=veil(side),before=x.us.active;play(x,side,'bw8-120');assert.equal(x.them.active.cardId,'bw8-104');assert.notEqual(x.us.active,before);assert.ok(x.us.discard.some(r=>r.cardId==='bw8-120'));});
 test(side+' Bicycle still draws and own Items still work with Bright Veil',()=>{const x=veil(side);play(x,side,'bw8-117');assert.equal(x.us.hand.length,4);x.us.active=slot('bw8-104','own-veil');x.us.active.damage=40;play(x,side,'sv1-188');assert.equal(x.us.active.damage,10);});
 test(side+' Picnic Basket heals its user but cannot heal the opposing protected board',()=>{const x=veil(side);for(const p of [x.us.active,...x.us.bench,x.them.active,...x.them.bench])p.damage=40;play(x,side,'sv1-184');assert.ok([x.us.active,...x.us.bench].every(p=>p.damage===10));assert.ok([x.them.active,...x.them.bench].every(p=>p.damage===40));});
 test(side+' Boss\'s Orders bypasses Item-only protection',()=>{const x=veil(side),before=x.them.active;play(x,side,'sv2-172');assert.notEqual(x.them.active,before);});
 test(side+' Return does damage and draws to six',()=>{const x=scene(side,'bw8-104');x.us.active.energy={Colorless:1};x.them.active=slot('bw8-104','target');attack(x.s,side,0);assert.equal(x.us.hand.length,6);assert.equal(x.them.active.damage,30);});
}
test('Plasma Storm all 138 prints battle-enabled',()=>{const set=require('../app/src/main/assets/tcg-classic-plasma-storm');assert.equal(set.coverage().battleEnabled,138);assert.deepEqual(set.coverage().gated,[]);assert.ok(data.cardById('bw8-104').deckEligible);});
