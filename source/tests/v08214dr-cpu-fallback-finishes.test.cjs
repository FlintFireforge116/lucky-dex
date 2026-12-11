'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),classic=require(A+'tcg-classic-battle-data'),p=require(A+'tcgp-battle-planning'),effects=require(A+'tcgp-battle-effects');
const deck=classic.CLASSIC30_LOANER_DECK,other=w=>w==='player'?'opponent':'player',filler='base1-60';
function scene(viewer='opponent',id='base1-7'){
 const s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:120,firstSide:viewer});s.turnNumber=8;
 for(const who of ['player','opponent']){const b=s.sides[who],refs=(n,z)=>Array.from({length:n},(_,i)=>({uid:who+z+i,cardId:filler}));b.turnCount=4;b.active=core.makePokemonSlot(who===viewer?id:'base1-60',1,who+'active');b.bench=[];b.hand=[];b.deck=refs(5,'deck');b.discard=[];b.lostZone=[];b.energyUsed=false;b.energyAvailable=true;b.energyDiscard={};b.energyTypes=['Fighting'];b.energyType='Fighting';b.energySupply=Array(240).fill('Fighting');b.prizes=refs(5,'prize');}
 return s;
}
function bench(s,who,id){const slot=core.makePokemonSlot(id,1,who+'-b'+s.sides[who].bench.length);slot.benchSlot=s.sides[who].bench.length;s.sides[who].bench.push(slot);return slot;}
const AI=require(A+'tcgp-battle-ai');
function hand(s,w,...ids){s.sides[w].hand=ids.map((cardId,i)=>({uid:w+'hand'+i,cardId}));}
function choose(s,w,i=0){const a=AI.chooseAction(s,w,'Expert',i);assert.ok(a);assert.ok(core.legalActions(s,w).some(x=>JSON.stringify(x)===JSON.stringify(a)));return a;}
function step(s,w,i=0){const a=choose(s,w,i);core.applyAction(s,w,a);return a;}
function point(s,w,n=1){s.sides[w].prizes.length=n;s.sides[w].prizesTaken=5-n;}
function finish(s,w){for(let i=0;i<5&&s.phase==='effectChoice'&&s.choiceSide===w;i++)step(s,w,20+i);assert.equal(s.phase,'finished');assert.equal(s.winner,w);}
for(const w of ['player','opponent']){
 test(w+' immediate finish precedes an available Zone attachment and spare PlusPower',()=>{const s=scene(w),b=s.sides[w],f=s.sides[other(w)];point(s,w);b.active.energy={Fighting:1};f.active.damage=20;bench(s,other(w),'base1-60');hand(s,w,'base1-84');assert.ok(core.legalActions(s,w).some(a=>a.type==='attach'));const before=JSON.stringify(s);const a=choose(s,w);assert.equal(JSON.stringify(s),before);assert.equal(a.type,'attack');core.applyAction(s,w,a);finish(s,w);});
 test(w+' match point Gust and PlusPower are sequenced ahead of unrelated setup',()=>{const s=scene(w),b=s.sides[w],f=s.sides[other(w)];point(s,w);b.active.energy={Fighting:1};b.energyUsed=true;b.energyAvailable=false;f.active=core.makePokemonSlot('base1-23',1,other(w)+'active');bench(s,other(w),'base1-60').damage=10;hand(s,w,'base1-93','base1-84');const a=step(s,w);assert.ok(['base1-93','base1-84'].includes(a.cardId),JSON.stringify(a));const z=step(s,w,1);assert.ok(['base1-93','base1-84'].includes(z.cardId)&&z.cardId!==a.cardId,JSON.stringify(z));assert.equal(step(s,w,2).type,'attack');finish(s,w);});
 test(w+' two PlusPower copies can finish a match even with a spare Energy attachment',()=>{const s=scene(w),b=s.sides[w];point(s,w);b.active.energy={Fighting:1};bench(s,other(w),'base1-60');hand(s,w,'base1-84','base1-84');assert.equal(step(s,w).cardId,'base1-84');assert.equal(step(s,w,1).cardId,'base1-84');assert.equal(step(s,w,2).type,'attack');finish(s,w);});
 test(w+' board elimination is a finish even with five Prizes remaining',()=>{const s=scene(w);s.sides[w].active.energy={Fighting:1};s.sides[other(w)].active.damage=20;assert.equal(step(s,w).type,'attack');finish(s,w);});
 test(w+' finishing attack does not inspect hidden opposing hand or deck and is stable across RNG',()=>{const s=scene(w);point(s,w);s.sides[w].active.energy={Fighting:1};const f=s.sides[other(w)];f.active.damage=20;bench(s,other(w),'base1-60');const a=choose(s,w);f.hand=[{uid:'private',get cardId(){throw Error('hidden hand');}}];for(const r of f.deck)Object.defineProperty(r,'cardId',{get(){throw Error('hidden deck');}});s.rngState=98765;assert.deepEqual(choose(s,w,1),a);assert.equal(a.type,'attack');});
 test(w+' extra Prize requirement does not make ordinary one-Prize KO a certain win',()=>{const s=scene(w),b=s.sides[w];point(s,w);b.sm11ExtraPrizes=1;b.active.energy={Fighting:1};s.sides[other(w)].active.damage=20;bench(s,other(w),'base1-60');const a=choose(s,w);assert.equal(a.type,'attach');});
}
for(const w of ['player','opponent']){
 test(w+' Switch brings a ready attacker forward for a demonstrated finish',()=>{const s=scene(w,'base1-60'),b=s.sides[w];point(s,w);bench(s,w,'base1-7').energy={Fighting:1};s.sides[other(w)].active.damage=20;bench(s,other(w),'base1-60');hand(s,w,'base1-95');assert.equal(step(s,w).cardId,'base1-95');assert.equal(step(s,w,1).type,'attack');finish(s,w);});
 test(w+' ready Photon Kinesis takes match point before a productive Psychic Embrace',()=>{const s=scene(w,'sv4-58'),b=s.sides[w];point(s,w);b.active.energy={Psychic:2};b.energyDiscard={Psychic:2};bench(s,w,'sv1-86').energy={Psychic:2};bench(s,w,'sv1-84').energy={Psychic:1};bench(s,other(w),'base1-60');const root=core.legalActions(s,w).find(a=>a.type==='ability'&&a.cardId==='sv1-86');assert.ok(root);assert.ok(p.psychicEmbracePriority(s,w,root)>0);const a=step(s,w);assert.equal(a.type,'attack');assert.equal(a.attackIndex,1);finish(s,w);});
 test(w+' lethal retaliation is not treated as a demonstrated finish',()=>{const s=scene(w),b=s.sides[w],f=s.sides[other(w)];point(s,w);point(s,other(w));b.active.energy={Fighting:1};b.active.damage=50;f.active.damage=20;f.active.retaliate={type:'retaliateDamage',amount:40,duration:'opponentTurn',expiresTurn:8};bench(s,other(w),'base1-60');const a=choose(s,w);assert.equal(a.type,'attach');});
}
