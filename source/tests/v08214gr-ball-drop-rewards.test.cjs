'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const b=require('../app/src/main/assets/arcade-ball-drop.js');
const coin=amount=>({type:'coin',amount,label:`${amount} COINS`});
const card={card:{id:'exact-card',name:'Pikachu'},set:{id:'set',name:'Set'}};
const booster={set:{id:'exact-set',name:'Set'}};
const model=prize=>{const m=b.createRun();m.prizeBoard=Array.from({length:7},()=>({...prize}));return m;};
const ball=()=>b.createRainBalls(720,()=>.5)[0];
const pickup=(m,p,type)=>b.applyPowerup(m,{type},p,()=>.5);
test('UP upgrades every outer target and mystery reveal, without rerolling or discarding booster art',()=>{
 const m=model(coin(20));m.prizeBoard[3]={type:'mystery',label:'MYSTERY'};m.prizeBoard[4]={type:'booster',resolvedBooster:booster,artUrl:'test.webp'};
 const p=ball();const effect=pickup(m,p,'rareCandy');assert.deepEqual(effect.slots,[0,1,2,3,4,5,6]);assert.equal(m.prizeBoard[0].amount,75);assert.equal(m.prizeBoard[6].amount,75);assert.equal(m.prizeBoard[3].type,'mystery');assert.equal(m.prizeBoard[3].upgradeOnReveal,1);assert.equal(m.prizeBoard[4].quantity,2);assert.equal(m.prizeBoard[4].resolvedBooster,booster);assert.equal(m.prizeBoard[4].artUrl,'test.webp');
});
test('UP boosts the actual centre mystery roll and won slot refresh clears its bonus',async()=>{
 const m=model({type:'mystery',label:'MYSTERY'}),p=ball();pickup(m,p,'rareCandy');const out=await b.resolvePrize(m,p,3,()=>.56);assert.equal(out.amount,1000);assert.equal(m.mysteryWins,1);b.refreshPrizeSlot(m,3,()=>.9);assert.equal(m.prizeBoard[3].upgradeOnReveal,undefined);assert.equal(m.prizeBoard[3].type,'mystery');
});
test('Lucky Egg doubles coins and mystery coins',async()=>{
 const m=model(coin(75)),p=ball();pickup(m,p,'luckyEgg');assert.equal((await b.resolvePrize(m,p,0)).amount,150);m.prizeBoard[3]={type:'mystery',label:'MYSTERY'};assert.equal((await b.resolvePrize(m,p,3,()=>.99)).amount,2000);assert.equal(m.coinRewards,2150);
});
test('Lucky Egg grants two copies of the exact displayed card',async()=>{
 const calls=[];global.LuckyDexFossilMuseumBridge={resolveBuriedCard:()=>{throw Error('unexpected reroll');},grantCard:(c,s)=>{calls.push([c.id,s.id]);return c;}};
 const m=model({type:'card',resolvedCard:card}),p=ball();pickup(m,p,'luckyEgg');const out=await b.resolvePrize(m,p,0);assert.deepEqual(calls,[['exact-card','set'],['exact-card','set']]);assert.equal(out.quantity,2);assert.equal(m.cardWins,2);assert.equal(m.cardReveals.length,2);assert.equal(m.haul.length,2);
});
test('Lucky Egg doubles sealed booster grants including upgraded quantity',async()=>{
 const calls=[];global.LuckyDexFossilMuseumBridge={grantBooster:r=>{calls.push(r.set.id);return 1;}};
 const m=model({type:'booster',resolvedBooster:booster}),p=ball();pickup(m,p,'rareCandy');pickup(m,p,'luckyEgg');const out=await b.resolvePrize(m,p,0);assert.deepEqual(calls,Array(4).fill('exact-set'));assert.equal(out.quantity,4);assert.equal(m.boosterWins,4);assert.equal(m.haul.length,4);
});
test('partial grants compensate only missing copies and unavailable packs double fallback',async()=>{
 let n=0;global.LuckyDexFossilMuseumBridge={grantCard:c=>++n===1?c:null,grantBooster:()=>0};const m=model({type:'card',resolvedCard:card}),p=ball();pickup(m,p,'luckyEgg');const out=await b.resolvePrize(m,p,0);assert.equal(out.quantity,1);assert.equal(m.coinRewards,250);assert.equal(m.cardWins,1);m.prizeBoard[1]={type:'booster',resolvedBooster:booster};assert.equal((await b.resolvePrize(m,p,1)).amount,1000);assert.equal(m.coinRewards,1250);
});
test('Master Ball changes only collecting ball, renders the Master Ball sprite, and preserves collision radius',async()=>{
 const m=model(coin(20)),p=ball(),other=ball(),r=p.collisionR;pickup(m,p,'masterBall');assert.equal(p.ballType,'masterBall');assert.equal(other.ballType,'pokeBall');assert.equal(p.collisionR,r);assert.equal(p.rewardUpgrades,1);const draws=[];const oldImage=global.Image;global.Image=class {constructor(){this.complete=true;this.naturalWidth=30;this.naturalHeight=30;}};try{const ctx=new Proxy({drawImage:(img,...args)=>draws.push([img.src,...args])},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true;}});b._testDrawPokeball(ctx,p);assert.deepEqual(draws,[[b.BALL_SPRITES.masterBall,-p.r,-p.r,p.r*2,p.r*2]]);}finally{if(oldImage===undefined)delete global.Image;else global.Image=oldImage;}assert.equal((await b.resolvePrize(m,p,0)).amount,75);
});
test('high coin and booster prizes are not downgraded by Master Ball',async()=>{
 const p=ball(),m=model({type:'mystery',label:'MYSTERY'});pickup(m,p,'masterBall');assert.equal((await b.resolvePrize(m,p,3,()=>.99)).amount,1500);global.LuckyDexFossilMuseumBridge={grantBooster:()=>1};m.prizeBoard[1]={type:'booster',resolvedBooster:booster};assert.equal((await b.resolvePrize(m,p,1)).quantity,2);
});
test('pickup cannot apply twice; separate balls do not inherit ×2',()=>{const p=ball(),q=ball(),m=model(coin(20)),x={type:'luckyEgg'};b.applyPowerup(m,x,p);assert.equal(b.applyPowerup(m,x,p),null);assert.equal(p.coinMultiplier,2);assert.equal(q.coinMultiplier,1);});
