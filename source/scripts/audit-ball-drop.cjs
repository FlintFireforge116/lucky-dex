'use strict';
// Matched-seed headless pilot. Uses real physics, pickups, combos and reward resolver; no save or network.
const b=require('../app/src/main/assets/arcade-ball-drop.js'),a=require('node:assert/strict'),fs=require('node:fs');
const seeded=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
const events=['standard',...Object.keys(b.MACHINE_EVENTS)],types=Object.keys(b.BALL_TYPES);
async function simulate(seed,event,type){
 const old=global.LuckyDexFossilMuseumBridge,card={card:{id:'audit-card',name:'Audit card'},set:{id:'audit-set',name:'Audit set'}},pack={set:{id:'audit-set',name:'Audit set'}};
 global.LuckyDexFossilMuseumBridge={resolveBuriedCard:()=>card,resolveBuriedBooster:()=>pack,grantCard:c=>c,grantBooster:()=>true};
 try{
 const rng=seeded(seed),m=b.createRun();m.machineEvent=event==='standard'?null:event;m.pegField=b.createPegField(rng);b.configureEventField(m,rng);b.prepareTurn(m,rng);
 const s={seed,event,type,manual:0,landed:0,bonusBalls:0,assists:0,timeouts:0,pickupsOffered:m.powerups.length,pickups:0,combos:0,chainDrops:0,masterChains:0,coins:0,cards:0,boosters:0,jackpots:0,worstSeconds:0,slots:Array(7).fill(0)};
 let clock=1000;
 while(m.round<m.totalBalls){
  a.ok(m.totalBalls<=5);const round=m.round,control=seeded((seed+round*769)^0x9e3779b9);
  const x=[34,72,180,288,360,432,540,648,686][Math.floor(control()*9)],charge=[0,50,100][Math.floor(control()*3)],dir=control()<.5?-1:1;
  const main=b.createBall({x,y:96,type,charge,rng});b.applyRunPerks(m,main);b.applyMachineEventBall(m,main);Object.assign(m,{ball:main,activeBalls:[main],dropping:true,mainSettled:false,nudgeUsed:false,eventBonusUsed:false,splitUsed:false,turnCombos:0});b.createEventBonusBall(m,main,rng);
  const pending=[];let steps=0;
  for(;m.activeBalls.length&&steps<11000;steps++){
   const now=clock+Math.floor(steps/8)*16;
   if(steps>=250&&!m.nudgeUsed&&b.nudgeTarget(m))b.nudgeBall(m,dir);
   for(const ball of [...m.activeBalls]){
    const slot=b.stepBall(ball,.002,now,m.pegField,720,rng);
    a.ok(Number.isFinite(ball.x)&&Number.isFinite(ball.y)&&Number.isFinite(ball.vx)&&Number.isFinite(ball.vy)&&ball.x>=ball.collisionR-1e-6&&ball.x<=720-ball.collisionR+1e-6&&ball.y>=ball.collisionR-1e-6);
    if(ball.splitRequested||(ball.moveEvents||[]).length)b.consumeMoveEvents(m,ball,rng);b.checkPowerups(m,ball,rng);
    if(slot===null)continue;
    a.ok(Number.isInteger(slot)&&slot>=0&&slot<7);s.slots[slot]++;s.landed++;s.assists+=ball.recoveries||0;s.timeouts+=Number(ball.y+ball.collisionR<b.BOARD_CONFIG.floorY);s.worstSeconds=Math.max(s.worstSeconds,ball.activeTime);
    ball.settled=true;if(ball.countsAsDrop){m.mainSettled=true;m.round++;m.ballsRemaining=m.totalBalls-m.round;s.manual++;const chain=b.chainStatus(ball);s.chainDrops+=Number(chain.tier.coins>0);s.masterChains+=Number(chain.tier.points===b.CHAIN_TIERS.at(-1).points);}else s.bonusBalls++;
    pending.push(b.resolvePrize(m,ball,slot,rng));b.refreshPrizeSlot(m,slot,rng);m.activeBalls.splice(m.activeBalls.indexOf(ball),1);
   }
  }
  clock+=steps*2+850;a.equal(m.activeBalls.length,0);a.equal(m.round,round+1);await Promise.all(pending);m.dropping=false;b.prepareTurn(m,rng);const offer=b.offerRunPerks(m,rng);if(offer.length)a.ok(b.chooseRunPerk(m,offer[Math.floor(control()*offer.length)]));
 }
 Object.assign(s,{pickups:m.powerups.filter(p=>p.collected).length,combos:m.totalCombos,coins:m.coinRewards,cards:m.cardWins,boosters:m.boosterWins,jackpots:m.jackpots});a.equal(s.landed,s.manual+s.bonusBalls);return s;
 }finally{if(old===undefined)delete global.LuckyDexFossilMuseumBridge;else global.LuckyDexFossilMuseumBridge=old;}
}
function summarize(rows){const n=rows.length,sum=k=>rows.reduce((s,r)=>s+r[k],0),mean=k=>+(sum(k)/n).toFixed(2);return {runs:n,manual:sum('manual'),landed:sum('landed'),bonusBalls:sum('bonusBalls'),assists:sum('assists'),timeouts:sum('timeouts'),pickupRate:+(sum('pickups')/sum('pickupsOffered')).toFixed(3),combos:sum('combos'),chainDrops:sum('chainDrops'),masterChains:sum('masterChains'),meanCoins:mean('coins'),meanCards:mean('cards'),meanBoosters:mean('boosters'),maxCoins:Math.max(...rows.map(r=>r.coins)),worstSeconds:+Math.max(...rows.map(r=>r.worstSeconds)).toFixed(3),slots:Array.from({length:7},(_,i)=>rows.reduce((s,r)=>s+r.slots[i],0))};}
async function main(){const args=process.argv.slice(2),get=(key,def)=>{const i=args.indexOf(key);return i===-1?def:args[i+1];};const runs=Number(get('--runs-per-cell','8')),seed=Number(get('--seed','1214')),out=get('--out',null);if(!Number.isSafeInteger(runs)||runs<1||runs>1000||!Number.isSafeInteger(seed))throw Error('Invalid runs or seed');const rows=[];for(const event of events){for(const type of types)for(let i=0;i<runs;i++)rows.push(await simulate(seed+i*7919,event,type));console.error(`${event}: ${rows.length} runs complete`);}const report={runsPerCell:runs,seed,assumptions:'Forced equal event/chassis cells; matched seeds; deterministic varied controls and random offered perk; successful stub card/pack grants; raw coins before profile modifiers; not a live economy forecast.',total:summarize(rows),byEvent:Object.fromEntries(events.map(e=>[e,summarize(rows.filter(r=>r.event===e))])),byType:Object.fromEntries(types.map(t=>[t,summarize(rows.filter(r=>r.type===t))])),rows};if(out)fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,rows:undefined},null,2));}
module.exports={simulate,summarize};if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
