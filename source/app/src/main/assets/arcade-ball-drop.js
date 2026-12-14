(function(root){
  'use strict';

  const BOARD_CONFIG={width:720,height:1004,pegRows:11,firstPegY:134,rowGap:68,slotTop:910,floorY:1004,labelY:970};
  const BALL_RADIUS=26,RAIN_RADIUS=18,BALL_COLLISION_RADIUS=16,RAIN_COLLISION_RADIUS=11,PEG_RADIUS=9,EDGE_PIN_INSET=26.8,PIN_BONUS=12,PHYSICS_MAX_STEP=.002;
  // Launch chassis is separate from collectible reward-ball appearance.
  const BALL_TYPES=Object.freeze({
    pokeBall:Object.freeze({label:'Poké Ball',gravity:1,bounce:.77,pickupReach:0}),
    heavyBall:Object.freeze({label:'Heavy Ball',gravity:1.75,bounce:.38,pickupReach:0}),
    sportBall:Object.freeze({label:'Sport Ball',gravity:.65,bounce:.96,pickupReach:0}),
    lureBall:Object.freeze({label:'Lure Ball',gravity:1,bounce:.77,pickupReach:44})
  });
  const MAX_LAUNCH_SPEED=320, NUDGE_IMPULSE=180;
  const RUN_PERKS=Object.freeze({
    magnet:Object.freeze({label:'Magnet',description:'Main balls collect pickups from 8 units further away.'}),
    luckyCharm:Object.freeze({label:'Lucky Charm',description:'Every remaining main ball earns 50 bonus coins.'}),
    wishCharm:Object.freeze({label:'Wish Charm',description:'Upgrade every remaining main ball’s landing prize once.'}),
    safetyGoggles:Object.freeze({label:'Safety Goggles',description:'Every remaining main ball starts with one Protect shield.'}),
    pinPayday:Object.freeze({label:'Pin Payday',description:'Earn 3 coins per main-ball pin hit, up to 60 per drop.'}),
    extraLife:Object.freeze({label:'Extra Life',description:'Add one manual ball, within the usual five-ball limit.'})
  });
  const MAX_RUN_PERKS=2;
  const FINAL_PERK={label:"Cash out",description:"Take 150 bonus coins and finish the run."};
  const MACHINE_EVENT_CHANCE=.10;
  const MACHINE_EVENTS=Object.freeze({
    shinyFrenzy:Object.freeze({label:'Shiny Frenzy',description:'Each main ball glows gold and earns 100 extra coins.',color:'#ffe16a'}),
    distortionWorld:Object.freeze({label:'Distortion World',description:'Two extra linked Warp pins and reduced gravity for every ball.',color:'#c3a2ff'}),
    jackpotFever:Object.freeze({label:'Jackpot Fever',description:'All seven starting prizes are upgraded; replacements are normal.',color:'#ffd17a'}),
    metronomeMadness:Object.freeze({label:'Metronome Madness',description:'Every special pin begins as a mystery move.',color:'#ff9adf'}),
    multiballMadness:Object.freeze({label:'Multiball Madness',description:'Each manual drop releases one extra prize-winning mini ball.',color:'#86e9ff'})
  });
  function rollMachineEvent(rng=Math.random){
    const roll=clamp(Number(rng())||0,0,.999999);if(roll>=MACHINE_EVENT_CHANCE)return null;
    const ids=Object.keys(MACHINE_EVENTS);return ids[Math.min(ids.length-1,Math.floor(roll/MACHINE_EVENT_CHANCE*ids.length))];
  }
  function configureEventField(model,rng=Math.random){
    if(model.machineEvent==='metronomeMadness'){for(const p of model.pegField){if(p.special){p.special='metronome';p.warpId=null;}}}
    if(model.machineEvent==='distortionWorld'){
      const pool=model.pegField.filter(p=>!p.edge&&!p.special&&p.row>=2&&p.row<=BOARD_CONFIG.pegRows-2);
      for(let i=0;i<2&&pool.length;i++){const p=pool.splice(clamp(Math.floor(rng()*pool.length),0,pool.length-1),1)[0];p.special='teleport';p.warpId='warp-b';}
    }
  }
  function applyMachineEventBall(model,ball){
    if(!model||!ball||ball.machineEventApplied)return false;ball.machineEventApplied=true;
    if(model.machineEvent==='distortionWorld')ball.eventGravity=.85;
    if(model.machineEvent==='shinyFrenzy'&&ball.countsAsDrop&&!ball.isRain){ball.shinyEvent=true;ball.eventLandingCoins=100;}
    return true;
  }
  function createEventBonusBall(model,main,rng=Math.random){
    if(model.machineEvent!=='multiballMadness'||model.eventBonusUsed||!main?.countsAsDrop||main.isRain||main.settled)return null;
    model.eventBonusUsed=true;const dir=main.x<BOARD_CONFIG.width/2?1:-1;
    const child=createBall({x:clamp(main.x+dir*64,RAIN_RADIUS+4,BOARD_CONFIG.width-RAIN_RADIUS-4),y:64,r:RAIN_RADIUS,isRain:true,rng});
    applyMachineEventBall(model,child);model.activeBalls.push(child);addEvent(model,'MULTIBALL MADNESS · BONUS BALL','power');return child;
  }
  function renderMachineEvent(model=run){
    const machine=machineElement();if(machine?.style)machine.style.setProperty('--ball-drop-accent',machinePalette(model?.machineEvent)[3]);const panel=el('ballDropMachineEvent');if(!panel)return;const event=MACHINE_EVENTS[model?.machineEvent];panel.hidden=!event;
    if(event){panel.textContent=`RARE MACHINE · ${event.label.toUpperCase()} · ${event.description}`;panel.style.setProperty('--machine-event-color',event.color);}else{panel.textContent='';panel.style.removeProperty('--machine-event-color');}
  }
  const launchType=id=>Object.prototype.hasOwnProperty.call(BALL_TYPES,id)?id:'pokeBall';
  const launchSpec=ball=>BALL_TYPES[launchType(ball?.launchType)];
  const SLOT_POINTS=[150,250,400,1000,400,250,150]; // legacy model compatibility
  const EXPANSION_MOVES=['flamethrower','iceBeam','thunderbolt','phantomForce','trickRoom','doubleTeam','surf','whirlwind','hyperBeam','leechSeed','protect','wish'];
  const SPECIAL_PIN_TYPES=['explosion','teleport','stickyWeb','gravity','metronome',...EXPANSION_MOVES];
  const MAX_MOVE_PINS=10;
  // Combos are order-independent and earned by actual successful move activations.
  const COMBOS=[
    {id:'electrifiedSurge',label:'ELECTRIFIED SURGE',moves:['surf','thunderbolt']},
    {id:'steamCloud',label:'STEAM CLOUD',moves:['iceBeam','flamethrower']},
    {id:'spectralHarvest',label:'SPECTRAL HARVEST',moves:['leechSeed','phantomForce']},
    {id:'guardianWish',label:'GUARDIAN WISH',moves:['protect','wish']},
    {id:'webBurn',label:'WEB BURN',moves:['stickyWeb','flamethrower']}
  ];
  // Only distinct physical pin contacts on the main ball build the chain.
  const CHAIN_TIERS=Object.freeze([
    Object.freeze({points:0,label:'Ready',coins:0}),
    Object.freeze({points:8,label:'Great',coins:50}),
    Object.freeze({points:12,label:'Ultra',coins:100}),
    Object.freeze({points:18,label:'Master',coins:200})
  ]);
  function chainStatus(ball){
    const eligible=!!(ball?.countsAsDrop&&!ball.isRain);
    const moves=eligible?Object.keys(ball.activatedMoves||{}).filter(t=>t!=='metronome'&&SPECIAL_PIN_TYPES.includes(t)&&ball.activatedMoves[t]).length:0;
    const pickups=eligible?POWERUP_TYPES.filter(t=>ball.chainPickups?.[t]).length:0;
    const combos=eligible?COMBOS.filter(c=>ball.combos?.[c.id]).length:0;
    const points=eligible?Object.keys(ball.pinChainPins||{}).length:0;
    let tier=CHAIN_TIERS[0];for(const t of CHAIN_TIERS)if(points>=t.points)tier=t;
    const next=CHAIN_TIERS.find(t=>t.points>points)||null;
    return {moves,pickups,combos,points,tier,next};
  }
  function awardChainBonus(model,ball){
    if(!model||!ball||model.legacyMode||ball.chainPaid||!ball.countsAsDrop||ball.isRain)return 0;
    ball.chainPaid=true;const c=chainStatus(ball),coins=c.tier.coins;
    model.bestChainPoints=Math.max(model.bestChainPoints||0,c.points);
    model.chainCoins=(model.chainCoins||0)+coins;
    if(coins)addEvent(model,`PIN CHAIN · ${c.tier.label.toUpperCase()} · +${fmt(coins)} COINS`,'power');
    return coins;
  }
  const POWERUP_TYPES=['extraBall','ballRain','luckyEgg','rareCandy','masterBall','greatBall','ultraBall','amuletCoin','duskBall','runPerk'];
  const SPECIAL_META={
    explosion:{label:'EXPLOSION',short:'X',color:'#ff7a58'},
    teleport:{label:'WARP',short:'W',color:'#b384ff'},
    stickyWeb:{label:'WEB',short:'S',color:'#69b7ff'},
    gravity:{label:'GRAVITY',short:'G',color:'#ffef72'},
    metronome:{label:'METRONOME',short:'?',color:'#ff78d5'},
    flamethrower:{label:'FLAMETHROWER',short:'FL',color:'#ff9947'},
    iceBeam:{label:'ICE BEAM',short:'IC',color:'#a8f4ff'},
    thunderbolt:{label:'THUNDERBOLT',short:'TH',color:'#ffe05c'},
    phantomForce:{label:'PHANTOM FORCE',short:'PH',color:'#be98fc'},
    trickRoom:{label:'TRICK ROOM',short:'TR',color:'#f4a0e4'},
    doubleTeam:{label:'DOUBLE TEAM',short:'DT',color:'#98f0aa'},
    surf:{label:'SURF',short:'SU',color:'#56b9ff'},
    whirlwind:{label:'WHIRLWIND',short:'WH',color:'#b3e7d4'},
    hyperBeam:{label:'HYPER BEAM',short:'HB',color:'#ffae63'},
    leechSeed:{label:'LEECH SEED',short:'LS',color:'#91df5c'},
    protect:{label:'PROTECT',short:'PR',color:'#b7e9ff'},
    wish:{label:'WISH',short:'WI',color:'#fff1be'}
  };
  const POWER_META={
    extraBall:{label:'+1 BALL',short:'+1',color:'#78e5a6'},
    ballRain:{label:'BALL RAIN',short:'RAIN',color:'#72c8ff'},
    luckyEgg:{label:'LUCKY EGG ×2',short:'×2',color:'#ffe68a'},
    rareCandy:{label:'RARE CANDY',short:'UP',color:'#ff8fc7'},
    masterBall:{label:'MASTER BALL',short:'M',color:'#b98cff'},
    greatBall:{label:'GREAT BALL · COINS ×1.5 / OTHER PRIZES +50 COINS',short:'GB',color:'#80baff'},
    ultraBall:{label:'ULTRA BALL · COINS ×3 / OTHER PRIZES +100 COINS',short:'UB',color:'#ffe16a'},
    amuletCoin:{label:'AMULET COIN · +5 COINS PER NEW PIN HIT (MAX 100)',short:'AC',color:'#ffc05a'},
    duskBall:{label:'DUSK BALL · MYSTERY COINS AT LEAST 500 / OTHER SLOTS +50 COINS',short:'DB',color:'#93d798'},
    runPerk:{label:'RUN PERK · CHOOSE AN UPGRADE AFTER LANDING',short:'PERK',color:'#e7a6ff'}
  };
  // Relative weights, sampled without replacement. Rare pickups stay rare.
  const POWER_WEIGHTS={extraBall:17,ballRain:12,luckyEgg:14,rareCandy:11,masterBall:5,greatBall:16,ultraBall:4,amuletCoin:14,duskBall:7,runPerk:18};
  const COIN_TABLE=[[20,.25],[30,.23],[50,.20],[75,.14],[100,.10],[150,.06],[250,.02]];
  let run=null,raf=null,turnTimer=null,ballSeq=0,eventSeq=0;
  const toastTimers=new Set(),machineFxTimers=new Map();
  const imageCache=new Map();
  const platform=()=>root.LuckyDexArcadePlatform||globalThis.LuckyDexArcadePlatform;
  const session=()=>root.LuckyDexArcadeSession||globalThis.LuckyDexArcadeSession;
  const rewardBridge=()=>root.LuckyDexFossilMuseumBridge||globalThis.LuckyDexFossilMuseumBridge;
  const el=id=>typeof document!=='undefined'?document.getElementById(id):null;
  const fmt=n=>Number(n||0).toLocaleString();
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const clone=v=>v&&typeof v==='object'?{...v}:v;
  // Presentation-only state: never consumes gameplay RNG or changes a ball's velocity.
  const FX_LIMIT=72,FX_TRAIL_LIMIT=5,FX_LINK_LIMIT=8;
  const FX_TONES={launch:[330,440],move:[440],warp:[520,330],pickup:[523,659],combo:[523,659,784],tier:[659,784,988],reward:[523,784],jackpot:[523,659,784,1047]};
  function createFeedback(){return {particles:[],links:[],trails:new Map()};}
  let feedback=createFeedback(),soundEnabled=false,visualEnabled=true,audioContext=null,voice=null,lastTone=-Infinity;
  const fxNow=()=>typeof performance!=='undefined'?performance.now():Date.now();
  function motionAllowed(){return visualEnabled&&!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;}
  function liveFeedback(model){return typeof document!=='undefined'&&model===run&&!!model?.dropping;}
  function burstFx(fx,x,y,color,now,kind='move'){
    if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(now))return;
    const count=kind==='jackpot'?20:kind==='combo'?12:kind==='pickup'?8:6;
    for(let i=0;i<count;i++){const angle=i*Math.PI*2/count, speed=kind==='jackpot'?110+(i%4)*24:65+(i%3)*25;
      fx.particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,color,born:now,life:kind==='jackpot'?680:380+(i%3)*60,size:kind==='jackpot'?5:3});}
    if(fx.particles.length>FX_LIMIT)fx.particles.splice(0,fx.particles.length-FX_LIMIT);
  }
  function linkFx(fx,x,y,toX,toY,color,now,kind='lightning'){
    if(![x,y,toX,toY,now].every(Number.isFinite))return;
    fx.links.push({x,y,toX,toY,color,born:now,life:kind==='warp'?380:220,kind});if(fx.links.length>FX_LINK_LIMIT)fx.links.shift();
  }
  function sampleTrails(fx,balls,now){
    const active=new Set();for(const b of balls){if(b.settled)continue;active.add(b.id);let trail=fx.trails.get(b.id);if(!trail){trail=[];fx.trails.set(b.id,trail);}const last=trail.at(-1);
      // A Warp must not leave a fake continuous streak across the board.
      if(last&&Math.hypot(b.x-last.x,b.y-last.y)>170)trail.length=0;
      if(!trail.length||now-trail.at(-1).born>=42){trail.push({x:b.x,y:b.y,r:b.r,born:now,color:b.shinyEvent?'#ffe16a':b.ballType==='masterBall'?'#b98cff':b.ballType==='ultraBall'?'#ffe16a':b.ballType==='greatBall'?'#80baff':'#b3dfff'});if(trail.length>FX_TRAIL_LIMIT)trail.shift();}}
    for(const [id,trail] of fx.trails){while(trail.length&&now-trail[0].born>=240)trail.shift();if(!active.has(id)||!trail.length)fx.trails.delete(id);}
  }
  function drawFeedback(ctx,fx,now){
    fx.particles=fx.particles.filter(p=>now-p.born<p.life);fx.links=fx.links.filter(p=>now-p.born<p.life);
    ctx.save();for(const trail of fx.trails.values())for(const p of trail){const t=now-p.born;if(t<0||t>=240)continue;ctx.globalAlpha=.22*(1-t/240);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,Math.max(2,p.r*.6*(1-t/260)),0,Math.PI*2);ctx.fill();}
    for(const p of fx.particles){const age=Math.max(0,now-p.born),t=age/1000;ctx.globalAlpha=.8*(1-age/p.life);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x+p.vx*t,p.y+p.vy*t+70*t*t,p.size,0,Math.PI*2);ctx.fill();}
    for(const l of fx.links){ctx.globalAlpha=.8*(1-Math.max(0,now-l.born)/l.life);ctx.strokeStyle=l.color;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(l.x,l.y);if(l.kind==='lightning'){const dx=l.toX-l.x,dy=l.toY-l.y,len=Math.hypot(dx,dy)||1;for(let i=1;i<5;i++){const off=(i%2?1:-1)*12;ctx.lineTo(l.x+dx*i/5-dy/len*off,l.y+dy*i/5+dx/len*off);}}ctx.lineTo(l.toX,l.toY);ctx.stroke();}ctx.restore();
  }
  function stopVoice(){if(!voice)return;try{voice.osc.stop();}catch(_){}try{voice.osc.disconnect();voice.gain.disconnect();}catch(_){}voice=null;}
  function unlockAudio(){if(!soundEnabled||typeof document==='undefined')return;try{const C=root.AudioContext||root.webkitAudioContext;if(!C)return;audioContext ||= new C();if(audioContext.state==='suspended')Promise.resolve(audioContext.resume()).catch(()=>{});}catch(_){} }
  function playFeedbackTone(kind,now=fxNow()){
    if(!soundEnabled||audioContext?.state!=='running'||now-lastTone<95||!FX_TONES[kind])return false;
    try{stopVoice();const ctx=audioContext,osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime,notes=FX_TONES[kind];osc.type='sine';notes.forEach((n,i)=>osc.frequency.setValueAtTime(n,t+i*.065));gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.045,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+notes.length*.065+.045);osc.connect(gain);gain.connect(ctx.destination);const current={osc,gain};voice=current;osc.onended=()=>{try{osc.disconnect();gain.disconnect();}catch(_){}if(voice===current)voice=null;};osc.start(t);osc.stop(t+notes.length*.065+.05);lastTone=now;return true;}catch(_){stopVoice();return false;}
  }
  function feedbackAt(model,x,y,color,kind,now=fxNow()){
    if(!liveFeedback(model))return;
    if(motionAllowed())burstFx(feedback,x,y,color,now,kind);
    playFeedbackTone(kind,now);
    if(kind==='combo'||kind==='tier')try{root.vibrate?.(kind==='combo'?[12,12,22]:[10,10,30]);}catch(_){}
  }
  function resetFeedback(){feedback=createFeedback();stopVoice();lastTone=-Infinity;}
  function withRewardDeadline(value,timeoutMs=4500){
    if(value===undefined||value===null)return Promise.resolve(null);
    const ms=Math.max(1,Number(timeoutMs)||4500);
    return new Promise(resolve=>{
      let done=false,timer=null;
      const finish=result=>{if(done)return;done=true;if(timer!==null)clearTimeout(timer);resolve(result??null);};
      timer=setTimeout(()=>finish(null),ms);
      Promise.resolve(value).then(finish,()=>finish(null));
    });
  }

  function createRun(){
    return {round:0,totalBalls:3,ballsRemaining:3,extraBallsAwarded:0,score:0,coinRewards:0,ordinaryPoints:0,jackpots:0,cardWins:0,boosterWins:0,mysteryWins:0,dropping:false,finished:false,awarded:false,activeBalls:[],pendingRewards:0,mainSettled:false,settledSlot:null,token:0,pegField:[],prizeBoard:[],powerups:[],powerupsInitialized:false,prizeBoardInitialized:false,haul:[],cardReveals:[],events:[],toasts:[],aimX:BOARD_CONFIG.width/2,boardSerial:0,legacyMode:false,turnCombos:0,totalCombos:0,bestDropCombos:0,bestChainPoints:0,chainCoins:0,selectedBallType:'pokeBall',launchCharge:0,nudgeUsed:false,nudgesUsed:0,runPerks:[],perkOffer:[],perkRoundsOffered:[],perkPickupPending:false,machineEvent:null,eventBonusUsed:false,landedBalls:0,watchdogAssists:0,forcedLandings:0};
  }

  // A collected Perk pickup unlocks one choice after all rewards settle.
  function offerRunPerks(model,rng=Math.random){
    if(!model||model.finished||model.legacyMode||model.dropping||model.pendingRewards>0||model.activeBalls?.length||model.round<1)return [];
    model.runPerks ||= [];model.perkRoundsOffered ||= [];model.perkOffer ||= [];
    if(model.perkOffer.length)return [...model.perkOffer];
    if(!model.perkPickupPending||model.runPerks.length>=MAX_RUN_PERKS||model.perkRoundsOffered.includes(model.round))return [];
    model.perkPickupPending=false;
    const pool=Object.keys(RUN_PERKS).filter(id=>!model.runPerks.includes(id)&&(id!=='extraLife'||(model.extraBallsAwarded<2&&model.totalBalls<5)));
    model.perkRoundsOffered.push(model.round);
    if(model.round>=model.totalBalls){model.perkOffer=['cashOut',...pool.filter(id=>id==='extraLife')];return [...model.perkOffer];}
    for(let i=0;i<3&&pool.length;i++){const at=Math.floor(clamp(Number(rng())||0,0,.999999)*pool.length);model.perkOffer.push(pool.splice(at,1)[0]);}
    return [...model.perkOffer];
  }
  function chooseRunPerk(model,id){
    if(!model||model.finished||model.dropping||model.pendingRewards>0||model.activeBalls?.length||!model.perkOffer?.includes(id)||(!Object.prototype.hasOwnProperty.call(RUN_PERKS,id)&&id!=='cashOut')||model.runPerks?.includes(id))return false;
    if(id==='cashOut'){if(model.round<model.totalBalls)return false;model.perkOffer=[];model.coinRewards+=150;model.score+=150;addEvent(model,'RUN PERK · CASH OUT +150 COINS','coin');if(model===run){renderPerkOffer(model);renderRun();model.finished=true;completeRun(model);}return true;}
    if(model.round>=model.totalBalls&&id!=='extraLife')return false;
    if(id==='extraLife'&&(model.extraBallsAwarded>=2||model.totalBalls>=5))return false;
    model.perkOffer=[];model.runPerks ||= [];model.runPerks.push(id);
    if(id==='extraLife'){model.extraBallsAwarded++;model.totalBalls++;model.ballsRemaining=Math.max(0,model.totalBalls-model.round);}
    addEvent(model,`RUN PERK · ${RUN_PERKS[id].label.toUpperCase()}`,'power');
    if(model===run){renderPerkOffer(model);renderComboStatus(model);renderRun();renderBallSelector(model);const button=el('ballDropBtn');if(button){button.disabled=false;button.textContent='DROP BALL';}}
    return true;
  }
  function applyRunPerks(model,ball){
    if(!model||!ball||ball.isRain||!ball.countsAsDrop||ball.runPerksApplied)return false;
    ball.runPerksApplied=true;const perks=model.runPerks||[];
    if(perks.includes('magnet'))ball.perkPickupReach=8;
    if(perks.includes('luckyCharm'))ball.perkLandingCoins=50;
    if(perks.includes('wishCharm'))ball.rewardUpgrades=(Number(ball.rewardUpgrades)||0)+1;
    if(perks.includes('safetyGoggles'))ball.protectReady=true;
    if(perks.includes('pinPayday'))ball.perkPinPayday=true;
    return true;
  }
  function renderPerkOffer(model=run){
    const panel=el('ballDropPerkOffer'),choices=el('ballDropPerkChoices');if(!panel||!choices)return;
    const offer=model?.perkOffer||[];panel.hidden=!offer.length;choices.replaceChildren();
    for(const id of offer){const perk=id==='cashOut'?FINAL_PERK:RUN_PERKS[id];if(!perk)continue;const button=document.createElement('button');button.type='button';button.className='ball-drop-perk-choice';const name=document.createElement('b'),detail=document.createElement('small');name.textContent=perk.label;detail.textContent=perk.description;button.append(name,detail);button.onclick=()=>{if(run===model)chooseRunPerk(model,id);};choices.appendChild(button);}
  }

  // Legacy payout helpers retained so old save/tests and old in-flight models remain valid.
  function payoutFor(model){return platform()?.ballDropPayout?.(model)||{ordinaryCoins:0,jackpotCoins:0,totalCoins:0};}
  function payoutDelta(before,after){const a=payoutFor(before),b=payoutFor(after);return {ordinaryCoins:b.ordinaryCoins-a.ordinaryCoins,jackpotCoins:b.jackpotCoins-a.jackpotCoins,totalCoins:b.totalCoins-a.totalCoins};}
  function applyLanding(model,{slot,slotPoints=SLOT_POINTS[slot]||0,pinBonus=0,pinHits=0}={}){
    if(!model||model.finished||model.round>=3)return null;model.legacyMode=true;
    const before={ordinaryPoints:model.ordinaryPoints,jackpots:model.jackpots};
    const bonus=Math.max(0,Number(pinBonus)||0),points=Math.max(0,Number(slotPoints)||0),jackpot=Number(slot)===3;
    model.round++;model.ballsRemaining=Math.max(0,3-model.round);model.score+=points+bonus;model.ordinaryPoints+=bonus;if(jackpot)model.jackpots++;else model.ordinaryPoints+=points;
    if(model.round>=3)model.finished=true;
    const after={ordinaryPoints:model.ordinaryPoints,jackpots:model.jackpots},delta=payoutDelta(before,after);
    const message=jackpot?`JACKPOT · +${delta.jackpotCoins} jackpot${delta.ordinaryCoins?` + ${fmt(delta.ordinaryCoins)} ordinary`:''} = +${fmt(delta.totalCoins)} coins`:`${fmt(points)} points · +${fmt(delta.totalCoins)} coins`;
    return {slot,slotPoints:points,pinBonus:bonus,pinHits:Number(pinHits)||0,jackpot,delta,message};
  }

  function weightedCoin(rng=Math.random){let roll=clamp(Number(rng())||0,0,.999999),sum=0;for(const [amount,w] of COIN_TABLE){sum+=w;if(roll<sum)return amount;}return 20;}
  const coinPrize=amount=>({type:'coin',amount:Number(amount)||20,label:`${Number(amount)||20} COINS`});
  function generatePrizeBoard(rng=Math.random){
    const board=Array.from({length:7},()=>null),free=[0,1,2,4,5,6];
    if(rng()<.25){const at=free.splice(Math.min(free.length-1,Math.floor(rng()*free.length)),1)[0];board[at]={type:'card',label:'CARD'};}
    if(rng()<.08&&free.length){const at=free.splice(Math.min(free.length-1,Math.floor(rng()*free.length)),1)[0];board[at]={type:'booster',label:'BOOSTER'};}
    for(const i of [0,1,2,4,5,6])if(!board[i])board[i]=coinPrize(weightedCoin(rng));
    board[3]={type:'mystery',label:'MYSTERY'};return board;
  }
  function rollMysteryReward(rng=Math.random){
    const r=clamp(Number(rng())||0,0,.999999);
    if(r<.30)return {type:'coin',amount:100,label:'100 COINS'};
    if(r<.55)return {type:'coin',amount:250,label:'250 COINS'};
    if(r<.70)return {type:'coin',amount:500,label:'500 COINS'};
    if(r<.85)return {type:'card',label:'CARD'};
    if(r<.93)return {type:'booster',label:'BOOSTER'};
    return {type:'coin',amount:1000,label:'★ 1000 JACKPOT ★',jackpot:true};
  }
  function upgradePrize(prize){
    const p=clone(prize)||coinPrize(20);
    if(p.type==='mystery')return {type:'coin',amount:1000,label:'★ 1000 JACKPOT ★',jackpot:true};
    if(p.type==='booster'){const quantity=Math.min(4,Math.max(1,Number(p.quantity)||1)+1);return {...p,quantity,label:`${quantity} BOOSTERS`};}
    if(p.type==='card')return {type:'booster',label:'BOOSTER'};
    if(p.type!=='coin')return p;
    const n=Number(p.amount)||20;
    if(n<=30)return coinPrize(75);if(n<=75)return coinPrize(150);if(n<500)return {type:'card',label:'CARD'};const amount=n<1000?1000:n+500;return {...coinPrize(amount),jackpot:true};
  }

  function basePegField(){
    const out=[],w=BOARD_CONFIG.width;
    for(let row=0;row<BOARD_CONFIG.pegRows;row++){
      const count=row%2?7:6,margin=row%2?72:122,span=(w-margin*2)/(count-1),y=BOARD_CONFIG.firstPegY+row*BOARD_CONFIG.rowGap;
      for(let i=0;i<count;i++)out.push({id:`${row}:${i}`,row,index:i,x:margin+i*span,y,r:PEG_RADIUS,special:null,warpId:null,hitUntil:0});
      if(row%2===0){const edgeX=margin-span;out.push({id:`${row}:edge-l`,row,index:-1,x:edgeX,y,r:PEG_RADIUS,special:null,warpId:null,hitUntil:0,edge:true});out.push({id:`${row}:edge-r`,row,index:count,x:w-edgeX,y,r:PEG_RADIUS,special:null,warpId:null,hitUntil:0,edge:true});}
    }
    return out;
  }
  function createPegField(rng=Math.random){
    const field=basePegField(),candidates=field.filter(p=>!p.edge&&p.row>=2&&p.row<=BOARD_CONFIG.pegRows-2),chosen=[];
    while(chosen.length<MAX_MOVE_PINS&&candidates.length){const i=Math.min(candidates.length-1,Math.floor(rng()*candidates.length));chosen.push(candidates.splice(i,1)[0]);}
    const types=['teleport','teleport','explosion','stickyWeb','gravity','metronome'];
    const pool=[...EXPANSION_MOVES];
    // Some boards deliberately contain a discoverable pair; other boards remain random.
    let plannedCombo=null;
    if(rng()<.75){const combo=plannedCombo=COMBOS[clamp(Math.floor(rng()*COMBOS.length),0,COMBOS.length-1)];for(const type of combo.moves){const i=pool.indexOf(type);if(i>=0&&types.length<chosen.length){types.push(type);pool.splice(i,1);}}}
    while(types.length<chosen.length&&pool.length){const i=clamp(Math.floor(rng()*pool.length),0,pool.length-1);types.push(pool.splice(i,1)[0]);}
    // Keep the guaranteed pair in the same local area, rather than opposite edges.
    // Only rearrange move assignments; Warp locations and board geometry stay intact.
    if(plannedCombo){
      const [a,b]=plannedCombo.moves.map(t=>types.indexOf(t));
      if(a>=2&&b>=2){let pair=null,best=Infinity;
        for(let i=2;i<chosen.length;i++)for(let j=i+1;j<chosen.length;j++){
          const dx=chosen[i].x-chosen[j].x,dy=Math.abs(chosen[i].y-chosen[j].y);
          const score=Math.hypot(dx,dy-BOARD_CONFIG.rowGap)+(dy===0?80:0);
          if(score<best){best=score;pair=[chosen[i],chosen[j]];}
        }
        if(pair){for(const [target,pin] of [[a,pair[0]],[b,pair[1]]]){const i=chosen.indexOf(pin);[chosen[target],chosen[i]]=[chosen[i],chosen[target]];}}
      }
    }
    chosen.forEach((p,i)=>{p.special=types[i];if(i<2)p.warpId='warp-a';});
    return field;
  }

  function powerupPocketCandidates(pinList=basePegField()){
    const out=[];
    for(let y=210;y<=BOARD_CONFIG.slotTop-72;y+=24)for(let x=48;x<=672;x+=24){
      if(pinList.every(p=>Math.hypot(x-p.x,y-p.y)>=40))out.push({x,y});
    }
    return out;
  }
  function pickPowerType(rng,used){
    const table=Object.entries(POWER_WEIGHTS).filter(([type])=>!used.has(type));if(!table.length)return null;
    let roll=clamp(Number(rng())||0,0,.999999)*table.reduce((sum,[,w])=>sum+w,0);for(const [type,w] of table){roll-=w;if(roll<0)return type;}return table[table.length-1][0];
  }
  function generatePowerups(rng=Math.random,pinList=basePegField()){
    const count=rng()<.35?3:2,out=[],used=new Set(),pockets=powerupPocketCandidates(pinList);
    for(let n=0;n<count&&pockets.length;n++){
      const type=pickPowerType(rng,used);used.add(type);
      const viable=pockets.filter(pt=>!out.some(p=>Math.hypot(pt.x-p.x,pt.y-p.y)<92));
      if(!viable.length)break;const pool=viable,idx=clamp(Math.floor(rng()*pool.length),0,pool.length-1),pos=pool[idx];
      out.push({id:`pickup-${n}-${type}`,type,x:pos.x,y:pos.y,r:22,collected:false,flashUntil:0});
    }
    return out;
  }
  function setAimX(model,x){if(!model)return null;const n=Number(x);model.aimX=clamp(Number.isFinite(n)?n:BOARD_CONFIG.width/2,BALL_RADIUS+8,BOARD_CONFIG.width-BALL_RADIUS-8);return model.aimX;}
  function selectBallType(model,type){
    if(!model||model.dropping||model.finished||model.perkOffer?.length||model.round>=model.totalBalls||!Object.prototype.hasOwnProperty.call(BALL_TYPES,type))return false;
    model.selectedBallType=type;if(model===run){renderBallSelector(model);renderBalls();}return true;
  }
  function setLaunchCharge(model,value){
    if(!model||model.dropping||model.finished||model.perkOffer?.length||model.round>=model.totalBalls)return false;
    const n=Number(value);if(!Number.isFinite(n))return false;
    model.launchCharge=Math.round(clamp(n,0,100));if(model===run)renderLaunchControls(model);return true;
  }
  function launchSpeed(charge){const n=Number(charge);return Number.isFinite(n)?MAX_LAUNCH_SPEED*clamp(n,0,100)/100:0;}
  function nudgeTarget(model){
    if(!model||!model.dropping||model.finished||model.nudgeUsed||model.mainSettled)return null;
    const b=model.ball;
    if(!b||b.settled||b.isRain||!b.countsAsDrop||!model.activeBalls?.includes(b)||b.webbedPinId||b.enteredPrizeWells||!Number.isFinite(b.y)||!Number.isFinite(b.vx)||b.y+collisionRadius(b)>=BOARD_CONFIG.slotTop)return null;
    return b;
  }
  function nudgeBall(model,direction){
    if(direction!==-1&&direction!==1)return false;
    const b=nudgeTarget(model);if(!b)return false;
    b.vx+=direction*NUDGE_IMPULSE;model.nudgeUsed=true;model.nudgesUsed=(model.nudgesUsed||0)+1;
    addEvent(model,direction<0?'NUDGE · LEFT':'NUDGE · RIGHT','power');
    if(model===run){renderLaunchControls(model);feedbackAt(model,b.x,b.y,'#b3dfff','move');}return true;
  }
  function renderLaunchControls(model=run){
    const status=el('ballDropNudgeStatus');
    const idle=!!model&&!model.dropping&&!model.finished&&!model.perkOffer?.length&&model.round<model.totalBalls;
    const canNudge=!!nudgeTarget(model);
    for(const id of ['ballDropNudgeLeft','ballDropNudgeRight']){const button=el(id);if(button&&button.disabled===canNudge)button.disabled=!canNudge;}
    const message=idle?'1 nudge per drop':model?.nudgeUsed?'Nudge used':canNudge?'Nudge ready':model?.ball?.webbedPinId&&!model?.mainSettled?'Nudge blocked by web':'Nudge unavailable';
    if(status&&status.textContent!==message)status.textContent=message;
  }
  function renderBallSelector(model=run){const picker=el('ballDropBallType');if(!picker)return;picker.value=launchType(model?.selectedBallType);picker.disabled=!model||model.dropping||model.finished||!!model.perkOffer?.length||model.round>=model.totalBalls;renderLaunchControls(model);}
  function createBall({x,y=64,r=BALL_RADIUS,isRain=false,type='pokeBall',charge=0,rng=Math.random}={}){
    const chassis=isRain?'pokeBall':launchType(type);
    return {id:`ball-${++ballSeq}`,x:Number(x)||BOARD_CONFIG.width/2,y,r,collisionR:isRain?RAIN_COLLISION_RADIUS:BALL_COLLISION_RADIUS,vx:(rng()-.5)*(isRain?150:38),vy:isRain?30+rng()*80:launchSpeed(charge),angle:0,omega:(rng()-.5)*1.4,pinHits:0,pinCooldown:{},specialCooldown:{},coinMultiplier:1,rewardUpgrades:0,ballType:chassis,launchType:chassis,isRain:!!isRain,rewardEligible:true,settled:false,countsAsDrop:!isRain,slowTime:0,stallTime:0,activeTime:0,progressY:y,recoveries:0,webbedPinId:null,gravityUntil:0};
  }
  function createRainBalls(w=BOARD_CONFIG.width,rng=Math.random){
    const balls=[];for(let i=0;i<5;i++){const base=w*(i+1)/6,jitter=(rng()-.5)*42;balls.push(createBall({x:clamp(base+jitter,RAIN_RADIUS+4,w-RAIN_RADIUS-4),y:58-(i%2)*18,r:RAIN_RADIUS,isRain:true,rng}));}return balls;
  }

  function applyPowerup(model,powerup,ball,rng=Math.random){
    if(!model||!powerup||powerup.collected)return null;
    if(powerup.type==='runPerk'&&(!ball||model.perkPickupPending||model.runPerks?.length>=MAX_RUN_PERKS))return null;
    powerup.collected=true;
    if(powerup.type==='runPerk'){model.perkPickupPending=true;ball.chainPickups ||= {};ball.chainPickups.runPerk=true;return {type:'runPerk',message:'RUN PERK · CHOOSE AFTER LANDING'};}
    if(ball&&POWERUP_TYPES.includes(powerup.type)){ball.chainPickups ||= {};ball.chainPickups[powerup.type]=true;}
    if(powerup.type==='extraBall'){
      if(Number(model.extraBallsAwarded||0)<2){model.extraBallsAwarded=Number(model.extraBallsAwarded||0)+1;model.totalBalls=Number(model.totalBalls||3)+1;model.ballsRemaining=Math.max(0,model.totalBalls-Number(model.round||0));return {type:'extraBall',message:'+1 EXTRA BALL'};}
      model.coinRewards=Number(model.coinRewards||0)+100;model.score=Number(model.score||0)+100;return {type:'extraBall',message:'EXTRA BALL CAP · +100 COINS',bonusCoins:100};
    }
    if(powerup.type==='ballRain')return {type:'ballRain',message:'POKÉ BALL RAIN!',spawnRain:true};
    if(powerup.type==='luckyEgg'){if(ball)ball.coinMultiplier=Math.max(1,Number(ball.coinMultiplier)||1)*2;return {type:'luckyEgg',message:'LUCKY EGG · ALL PRIZES ×2'};}
    if(powerup.type==='masterBall'){if(ball){ball.ballType='masterBall';ball.rewardUpgrades=Number(ball.rewardUpgrades||0)+1;}return {type:'masterBall',message:'MASTER BALL · LANDING PRIZE UP'};}
    if(powerup.type==='greatBall'||powerup.type==='ultraBall'){
      const ultra=powerup.type==='ultraBall',factor=ultra?3:1.5;if(ball){ball.coinOnlyMultiplier=Math.min(4.5,(Number(ball.coinOnlyMultiplier)||1)*factor);ball.nonCoinBonus=(Number(ball.nonCoinBonus)||0)+(ultra?100:50);if(ball.ballType!=='masterBall'&&(ultra||ball.ballType!=='ultraBall'))ball.ballType=powerup.type;}
      return {type:powerup.type,message:`${ultra?'ULTRA':'GREAT'} BALL · COINS ×${factor}`};
    }
    if(powerup.type==='amuletCoin'){if(ball&&ball.amuletStart==null)ball.amuletStart=Number(ball.pinHits)||0;return {type:'amuletCoin',message:'AMULET COIN · NEW PIN HITS +5 COINS'};}
    if(powerup.type==='duskBall'){if(ball){ball.duskBonus=true;if(!ball.ballType||Object.prototype.hasOwnProperty.call(BALL_TYPES,ball.ballType))ball.ballType='duskBall';}return {type:'duskBall',message:'DUSK BALL · MYSTERY BOOST / OTHER SLOTS +50'};}
    if(powerup.type==='rareCandy'){
      const slots=[];for(let idx=0;idx<(model.prizeBoard||[]).length;idx++){const p=model.prizeBoard[idx];if(!p)continue;model.prizeBoard[idx]=p.type==='mystery'?{...p,upgradeOnReveal:Math.min(2,(Number(p.upgradeOnReveal)||0)+1)}:upgradePrize(p);slots.push(idx);}if(slots.length)return {type:'rareCandy',message:`RARE CANDY · ALL ${slots.length} SLOTS UP`,slots};
      return {type:'rareCandy',message:'RARE CANDY'};
    }
    return {type:powerup.type,message:powerup.type};
  }

  function clearTimers(){if(raf&&typeof cancelAnimationFrame==='function'){cancelAnimationFrame(raf);raf=null;}if(turnTimer){clearTimeout(turnTimer);turnTimer=null;}for(const timer of toastTimers)clearTimeout(timer);toastTimers.clear();for(const timer of machineFxTimers.values())clearTimeout(timer);for(const cls of machineFxTimers.keys())machineElement()?.classList.remove(cls);machineFxTimers.clear();}
  function stop(){clearTimers();resetFeedback();if(run){run.token++;run.dropping=false;run.activeBalls=[];run.perkOffer=[];renderPerkOffer(run);renderLaunchControls(run);}clearLayer('ball');clearLayer('effects');return true;}


  function machineElement(){return typeof document!=='undefined'?document.querySelector?.('.ball-drop-machine'):null;}
  function pulseMachine(className,duration=900){const machine=machineElement();if(!machine)return false;const prior=machineFxTimers.get(className);if(prior)clearTimeout(prior);machine.classList.remove(className);void machine.offsetWidth;machine.classList.add(className);const timer=setTimeout(()=>{machineFxTimers.delete(className);machine.classList.remove(className);},duration);machineFxTimers.set(className,timer);return true;}
  function fanfareKindForPrize(prize,wasMystery=false){if(prize?.type==='booster')return 'booster';if(prize?.type==='card')return 'card';if(wasMystery)return 'mystery';return 'none';}
  function triggerFanfare(kind){if(!kind||kind==='none')return false;const durations={mystery:1150,card:1350,booster:1600};return pulseMachine(`fanfare-${kind}`,durations[kind]||1000);}
  function triggerLaunchGlow(){return pulseMachine('ball-drop-launch-glow',650);}

  const LAYER_IDS={backboard:'ballDropBackboardCanvas',pins:'ballDropPinsCanvas',prize:'ballDropPrizeCanvas',powerup:'ballDropPowerupCanvas',ball:'ballDropBallCanvas',effects:'ballDropEffectsCanvas'};
  function layerCanvas(name){return el(LAYER_IDS[name]);}
  function layerContext(name){const c=layerCanvas(name);return c?.getContext?.('2d')||null;}
  function clearLayer(name){const c=layerCanvas(name),ctx=c?.getContext?.('2d');if(ctx)ctx.clearRect(0,0,c.width,c.height);return ctx||null;}

  const BALL_SPRITES=Object.freeze({pokeBall:'arcade/sprites/items/poke-ball.png',greatBall:'arcade/fossil-museum-v0257/items/great-ball.png',ultraBall:'arcade/fossil-museum-v0257/items/ultra-ball.png',masterBall:'arcade/sprites/items/master-ball.png',duskBall:'arcade/sprites/items/dusk-ball.png',heavyBall:'arcade/sprites/items/heavy-ball.png',sportBall:'arcade/sprites/items/sport-ball.png',lureBall:'arcade/sprites/items/lure-ball.png'});
  const spriteReady=()=>renderBalls();
  function cachedImage(src,onReady){
    if(!src||typeof Image==='undefined')return null;let record=imageCache.get(src);
    if(!record){const img=new Image();record={img,ready:false,error:false,waiters:new Set()};imageCache.set(src,record);img.onload=()=>{record.ready=true;const waiters=[...record.waiters];record.waiters.clear();for(const callback of waiters){try{callback();}catch(_){}}};img.onerror=()=>{record.error=true;record.waiters.clear();};img.src=src;}
    if(!record.ready&&record.img?.complete&&record.img?.naturalWidth)record.ready=true;if(onReady&&!record.ready&&!record.error)record.waiters.add(onReady);return record.img;
  }
  function drawPokeball(ctx,b){
    const r=b.r,src=BALL_SPRITES[b.ballType]||BALL_SPRITES.pokeBall;
    const image=cachedImage(src,spriteReady),fallback=cachedImage(BALL_SPRITES.pokeBall,spriteReady);
    const img=image?.complete&&image.naturalWidth?image:fallback;
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.angle||0);ctx.imageSmoothingEnabled=false;
    if(img?.complete&&img.naturalWidth){ctx.drawImage(img,-r,-r,r*2,r*2);}
    else{const q=r*.6;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,q,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d84242';ctx.beginPath();ctx.arc(0,0,q,Math.PI,0);ctx.fill();ctx.strokeStyle='#20252d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-q,0);ctx.lineTo(q,0);ctx.stroke();}
    ctx.restore();
  }
  const MACHINE_PALETTES=Object.freeze({
    standard:['#173a68','#091b38','#050b17','#68cfff','#193352','#081222'],
    shinyFrenzy:['#765b20','#382910','#191207','#ffe16a','#664d19','#261b09'],
    distortionWorld:['#492575','#211039','#0f071d','#c3a2ff','#3b2059','#170c2a'],
    jackpotFever:['#8a351b','#431a12','#1c0908','#ffc35c','#702b16','#2b100b'],
    metronomeMadness:['#71366c','#3a1b45','#190c26','#ff9adf','#552959','#220d30'],
    multiballMadness:['#11677b','#0b344a','#041a29','#86e9ff','#16495e','#092131']
  });
  function machinePalette(event){return MACHINE_PALETTES[event]||MACHINE_PALETTES.standard;}
  function glowColor(ball){if(ball.isRain)return null;return ball.shinyEvent?'#ffe16a':({masterBall:'#c39aff',ultraBall:'#ffe16a',greatBall:'#80baff',duskBall:'#93d798'})[ball.ballType]||null;}
  function drawBallGlow(ctx,b,now){const color=glowColor(b);if(!color)return;const pulse=motionAllowed()?1+.12*Math.sin(now/150):1,outer=b.r*1.65*pulse;ctx.save();const g=ctx.createRadialGradient(b.x,b.y,b.r*.25,b.x,b.y,outer);g.addColorStop(0,color+'dd');g.addColorStop(.4,color+'99');g.addColorStop(1,color+'00');ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,outer,0,Math.PI*2);ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x,b.y,b.r*.85,0,Math.PI*2);ctx.stroke();ctx.restore();}
  function drawContained(ctx,img,x,y,w,h){if(!img?.complete||!img.naturalWidth)return false;const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight),dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);return true;}
  function slotStyle(prize){if(prize?.type==='booster')return ['#5b4014','#ffe28a'];if(prize?.type==='card')return ['#163e6d','#8cd0ff'];if(prize?.type==='mystery')return ['#45285f','#f7a8ff'];return ['#172942','#d1ddf0'];}
  function drawPrizeSlot(ctx,p,i,sw){
    const fg=slotStyle(p)[1],x=i*sw,y=BOARD_CONFIG.slotTop;ctx.save();ctx.beginPath();ctx.rect(x+2,y+2,sw-4,BOARD_CONFIG.floorY-y-4);ctx.clip();
    if((p?.type==='booster'||p?.type==='card')&&p.artUrl){const img=cachedImage(p.artUrl,()=>{if(run?.prizeBoard?.[i]===p)renderPrizeSlot(i);});if(drawContained(ctx,img,x+8,y+5,sw-16,BOARD_CONFIG.floorY-y-10)){if(Number(p.quantity)>1){ctx.strokeStyle='#12192a';ctx.lineWidth=4;ctx.fillStyle='#fff';ctx.font='900 16px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText(`×${p.quantity}`,x+sw-22,y+16);ctx.fillText(`×${p.quantity}`,x+sw-22,y+16);}ctx.restore();return;}}
    ctx.fillStyle=fg;ctx.shadowColor=fg;ctx.shadowBlur=p?.type==='coin'?4:13;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=p?.type==='coin'?'900 24px sans-serif':'900 16px sans-serif';const label=p?.type==='coin'?String(p.amount):p?.type==='mystery'?(p.upgradeOnReveal?'MYSTERY ↑':'? MYSTERY ?'):p?.label||String(p?.type||'').toUpperCase();ctx.fillText(label,x+sw/2,y+39);ctx.restore();
  }
  // The same solid polygon drives rendering and contact resolution. The upper
  // face slopes down toward the deflection direction; mirror each half-board.
  function pinVertices(p,w=BOARD_CONFIG.width){
    const r=Math.max(1,Number(p.r)||PEG_RADIUS),side=p.x<w/2?1:-1;
    const direction=p.edge?side:side*((Number(p.row)||0)%2?-1:1);
    const outer=p.edge?(side>0?0:w):p.x-direction*r,inner=p.x+direction*r;
    return [{x:outer,y:p.y-r},{x:inner,y:p.y+r*.6},{x:outer,y:p.y+r}];
  }
  function pinPath(ctx,p){const vertices=pinVertices(p);ctx.beginPath();ctx.moveTo(vertices[0].x,vertices[0].y);for(let i=1;i<vertices.length;i++)ctx.lineTo(vertices[i].x,vertices[i].y);ctx.closePath();}
  function drawSpecialPin(ctx,p){const meta=SPECIAL_META[p.special];ctx.save();ctx.shadowBlur=17;ctx.shadowColor=meta.color;ctx.fillStyle=meta.color;pinPath(ctx,p);ctx.fill();ctx.strokeStyle=meta.color;ctx.lineWidth=2;ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#101826';ctx.font='900 10px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(meta.short,p.x,p.y+2);ctx.restore();}
  function drawNormalPin(ctx,p){const g=ctx.createLinearGradient(p.x,p.y-p.r,p.x,p.y+p.r);g.addColorStop(0,'#fff1a5');g.addColorStop(.42,'#d6b756');g.addColorStop(1,'#655020');ctx.fillStyle=g;pinPath(ctx,p);ctx.fill();ctx.strokeStyle='#c7aa50';ctx.lineWidth=1.5;ctx.stroke();}
  function drawPowerup(ctx,p){if(p.collected)return;const meta=POWER_META[p.type];ctx.save();ctx.shadowBlur=24;ctx.shadowColor=meta.color;ctx.fillStyle='#0f1a2b';ctx.strokeStyle=meta.color;ctx.lineWidth=4;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle=meta.color;ctx.font=meta.short.length>2?'900 9px sans-serif':'900 13px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(meta.short,p.x,p.y+1);ctx.restore();}

  function renderBackboard(){
    const c=layerCanvas('backboard'),ctx=clearLayer('backboard');if(!c||!ctx)return false;const w=c.width,h=c.height,sw=w/7,palette=machinePalette(run?.machineEvent);
    const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,palette[0]);bg.addColorStop(.62,palette[1]);bg.addColorStop(1,palette[2]);ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.strokeStyle=palette[3]+'aa';ctx.lineWidth=3;ctx.shadowColor=palette[3];ctx.shadowBlur=16;ctx.strokeRect(10,10,w-20,h-20);ctx.restore();
    ctx.font='800 13px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.save();ctx.strokeStyle=palette[3]+'bf';ctx.lineWidth=3;ctx.shadowColor=palette[3];ctx.shadowBlur=12;ctx.beginPath();ctx.moveTo(BALL_RADIUS+8,96);ctx.lineTo(w-BALL_RADIUS-8,96);ctx.stroke();ctx.restore();ctx.fillStyle='rgba(160,226,255,.78)';ctx.font='800 10px sans-serif';ctx.fillText('DRAG TO AIM',w/2,83);
    const wellTop=BOARD_CONFIG.slotTop,floor=BOARD_CONFIG.floorY;const well=ctx.createLinearGradient(0,wellTop,0,floor);well.addColorStop(0,palette[4]);well.addColorStop(1,palette[5]);ctx.fillStyle=well;ctx.fillRect(0,wellTop,w,floor-wellTop);
    ctx.save();ctx.strokeStyle=palette[3]+'99';ctx.lineWidth=4;ctx.shadowColor=palette[3];ctx.shadowBlur=5;for(let i=0;i<=7;i++){ctx.beginPath();ctx.moveTo(i*sw,BOARD_CONFIG.slotTop);ctx.lineTo(i*sw,BOARD_CONFIG.floorY);ctx.stroke();}ctx.restore();ctx.strokeStyle=palette[3];ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,BOARD_CONFIG.floorY);ctx.lineTo(w,BOARD_CONFIG.floorY);ctx.stroke();
    return true;
  }
  function renderPins(){const ctx=clearLayer('pins');if(!ctx)return false;for(const p of run?.pegField?.length?run.pegField:basePegField())p.special?drawSpecialPin(ctx,p):drawNormalPin(ctx,p);return true;}
  function renderPrizeSlot(slot){const c=layerCanvas('prize'),ctx=c?.getContext?.('2d');if(!c||!ctx||!Number.isInteger(slot)||slot<0||slot>6)return false;const sw=c.width/7,x=slot*sw;ctx.clearRect(x,BOARD_CONFIG.slotTop,sw,BOARD_CONFIG.floorY-BOARD_CONFIG.slotTop);const board=run?.prizeBoard?.length?run.prizeBoard:generatePrizeBoard(()=>.5);drawPrizeSlot(ctx,board[slot],slot,sw);return true;}
  function renderPrizeBoard(){const ctx=clearLayer('prize'),c=layerCanvas('prize');if(!ctx||!c)return false;const sw=c.width/7,board=run?.prizeBoard?.length?run.prizeBoard:generatePrizeBoard(()=>.5);board.forEach((p,i)=>drawPrizeSlot(ctx,p,i,sw));return true;}
  function renderPowerups(){const ctx=clearLayer('powerup');if(!ctx)return false;for(const p of run?.powerups||[])drawPowerup(ctx,p);return true;}
  function clearPowerupRegion(p){const ctx=layerContext('powerup');if(!ctx||!p)return false;const pad=Number(p.r||22)+30;ctx.clearRect(p.x-pad,p.y-pad,pad*2,pad*2);return true;}
  function drawLureReach(ctx,b){if(launchType(b.launchType||b.ballType)!=='lureBall'||b.isRain||b.settled)return;ctx.save();ctx.strokeStyle='#78e5c6';ctx.globalAlpha=.48;ctx.lineWidth=2;ctx.setLineDash([7,6]);ctx.beginPath();ctx.arc(b.x,b.y,collisionRadius(b)+22+launchSpec({launchType:'lureBall'}).pickupReach+(Number(b.perkPickupReach)||0),0,Math.PI*2);ctx.stroke();ctx.restore();}
  function renderBalls(){const ctx=clearLayer('ball');if(!ctx)return false;for(const b of run?.activeBalls||[]){const now=fxNow();drawLureReach(ctx,b);drawBallGlow(ctx,b,now);drawPokeball(ctx,b);const color=b.protectReady?SPECIAL_META.protect.color:now<Number(b.phaseUntil||0)?SPECIAL_META.phantomForce.color:now<Number(b.reverseUntil||0)?SPECIAL_META.trickRoom.color:now<Number(b.burnUntil||0)&&b.burnPasses>0?SPECIAL_META.flamethrower.color:now<Number(b.iceUntil||0)?SPECIAL_META.iceBeam.color:null;if(color){ctx.save();ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x,b.y,b.r+3,0,Math.PI*2);ctx.stroke();ctx.restore();}}if(!run?.dropping){const aim=Number(run?.aimX??BOARD_CONFIG.width/2);const preview={x:aim,y:96,r:BALL_RADIUS,collisionR:BALL_COLLISION_RADIUS,angle:0,ballType:launchType(run?.selectedBallType),shinyEvent:run?.machineEvent==='shinyFrenzy'};drawLureReach(ctx,preview);drawBallGlow(ctx,preview,fxNow());drawPokeball(ctx,preview);}return true;}
  function renderEffects(now=typeof performance!=='undefined'?performance.now():Date.now()){
    const c=layerCanvas('effects'),ctx=clearLayer('effects');if(!c||!ctx)return false;for(const p of run?.pegField||[]){if(!p.special||now>=Number(p.hitUntil||0))continue;const meta=SPECIAL_META[p.special];ctx.save();ctx.strokeStyle=meta.color;ctx.lineWidth=4;ctx.shadowColor=meta.color;ctx.shadowBlur=22;ctx.globalAlpha=.72;ctx.beginPath();ctx.arc(p.x,p.y,p.r+10,0,Math.PI*2);ctx.stroke();ctx.restore();}
    if(motionAllowed()){sampleTrails(feedback,run?.activeBalls||[],now);drawFeedback(ctx,feedback,now);}else if(feedback.particles.length||feedback.links.length||feedback.trails.size){feedback=createFeedback();}
    if(Number.isInteger(run?.settledSlot)){const sw=c.width/7;ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(run.settledSlot*sw,BOARD_CONFIG.slotTop,sw,BOARD_CONFIG.floorY-BOARD_CONFIG.slotTop);}return true;
  }
  function renderPowerLegend(model){const legend=el('ballDropPowerLegend');if(!legend)return;const pickups=(model?.powerups||[]).filter(p=>!p.collected);legend.textContent=pickups.length?pickups.map(p=>`${POWER_META[p.type].short} ${POWER_META[p.type].label}`).join(' · '):'ALL PICKUPS COLLECTED';}
  function renderMoveLegend(model){const legend=el('ballDropMoveLegend');if(!legend)return;const types=[...new Set((model?.pegField||[]).map(p=>p.special).filter(Boolean))];legend.textContent=types.map(t=>`${SPECIAL_META[t].short} ${SPECIAL_META[t].label}`).join(' · ');}
  function renderAllLayers(){renderBackboard();renderPins();renderPrizeBoard();renderPowerups();renderBalls();renderEffects();return true;}
  function draw(){return renderAllLayers();}


  function collisionRadius(ball){return Math.max(1,Number(ball?.collisionR)||Number(ball?.r)||BALL_COLLISION_RADIUS);}
  function pinContactRadius(ball,p){return collisionRadius(ball)+Math.max(1,Number(p?.r)||PEG_RADIUS);}
  function renderPinRegion(p){const ctx=layerContext('pins');if(!ctx||!p)return false;const pad=Math.max(36,(Number(p.r)||PEG_RADIUS)+28);ctx.clearRect(p.x-pad,p.y-pad,pad*2,pad*2);p.special?drawSpecialPin(ctx,p):drawNormalPin(ctx,p);return true;}

  function chainMove(ball,p,now,pinList,rng,radius){
    // At most two remotely activated pins per ball, including the ordinary Thunderbolt.
    if((ball.remoteActivations||0)>=2)return null;
    const target=pinList.filter(q=>q!==p&&q.special&&SPECIAL_META[q.special]&&!['teleport','metronome','thunderbolt'].includes(q.special)&&Math.hypot(q.x-p.x,q.y-p.y)<=radius&&!ball.activatedMoves?.[q.special]&&!ball.moveUsed?.[q.special]&&(ball.specialCooldown?.[q.id]==null||now-ball.specialCooldown[q.id]>=180)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
    if(!target)return null;
    ball.remoteActivations=(ball.remoteActivations||0)+1;
    const effect=triggerSpecial(ball,target,now,pinList,rng);if(effect&&liveFeedback(run)&&run.activeBalls.includes(ball)&&motionAllowed())linkFx(feedback,p.x,p.y,target.x,target.y,SPECIAL_META.thunderbolt.color,now);return effect;
  }
  function recordMove(ball,type,p,now,pinList,rng){
    ball.activatedMoves ||= {};ball.activatedMoves[type]=true;
    if(liveFeedback(run)&&run.activeBalls.includes(ball)){feedbackAt(run,p.x,p.y,SPECIAL_META[type].color,type==='teleport'?'warp':'move',now);if(type==='teleport'&&motionAllowed()){linkFx(feedback,p.x,p.y,ball.x,ball.y,SPECIAL_META.teleport.color,now,'warp');burstFx(feedback,ball.x,ball.y,SPECIAL_META.teleport.color,now);}}
    ball.combos ||= {};
    for(const combo of COMBOS){
      if(ball.combos[combo.id]||!combo.moves.every(t=>ball.activatedMoves[t]))continue;
      // Mark before dispatching any follow-on move, so nested chains cannot re-enter.
      ball.combos[combo.id]=true;ball.comboCount=(ball.comboCount||0)+1;
      ball.moveEvents ||= [];ball.moveEvents.push('COMBO · '+combo.label);
      if(combo.id==='electrifiedSurge'){
        const effect=chainMove(ball,p,now,pinList,rng,260);
        if(effect)ball.moveEvents.push('SURGE → '+SPECIAL_META[effect.effect].label);
        else ball.comboCoins=(ball.comboCoins||0)+30;
      }else if(combo.id==='steamCloud'){
        ball.phaseUntil=Math.max(Number(ball.phaseUntil)||0,now+650);
      }else if(combo.id==='spectralHarvest'){
        ball.comboCoins=(ball.comboCoins||0)+40;
      }else if(combo.id==='guardianWish'){
        ball.rewardUpgrades=Math.min(4,(Number(ball.rewardUpgrades)||0)+1);
      }else if(combo.id==='webBurn'){
        ball.webbedPinId=null;ball.burnPasses=Math.min(5,Math.max(0,Number(ball.burnPasses)||0)+2);ball.burnUntil=Math.max(Number(ball.burnUntil)||0,now+1200);ball.burnedPins ||= {};
        if(Math.abs(ball.vy)<150)ball.vy=150;
      }
    }
  }
  function triggerSpecial(ball,p,now,pinList,rng=Math.random){
    if(!p.special||!SPECIAL_META[p.special])return null;ball.specialCooldown ||= {};const last=ball.specialCooldown[p.id];if(last!=null&&now-last<180)return null;ball.specialCooldown[p.id]=now;p.hitUntil=now+300;let type=p.special;
    if(type==='metronome'){
      const choices=['explosion','stickyWeb','gravity',...EXPANSION_MOVES];type=choices[clamp(Math.floor(rng()*choices.length),0,choices.length-1)];
      p.special=type;p.metronomeResolved=true;if(run?.pegField?.includes?.(p)){renderPinRegion(p);renderMoveLegend(run);}
    }
    // Protect absorbs one disruptive activation, including a resolved Metronome.
    if(ball.protectReady&&['explosion','teleport','stickyWeb','gravity','trickRoom','whirlwind','hyperBeam','surf'].includes(type)){ball.protectReady=false;ball.moveEvents ||= [];ball.moveEvents.push('PROTECT · BLOCKED '+SPECIAL_META[type].label);return null;}
    if(EXPANSION_MOVES.includes(type)){
      ball.moveUsed ||= {};if(ball.moveUsed[type])return null;ball.moveUsed[type]=true;
      ball.moveEvents ||= [];ball.moveEvents.push(SPECIAL_META[type].label);
      if(type==='flamethrower'){ball.burnPasses=3;ball.burnedPins={};ball.burnUntil=now+1800;}
      else if(type==='iceBeam'){ball.iceUntil=now+1100;}
      else if(type==='phantomForce'){ball.phaseUntil=now+850;}
      else if(type==='trickRoom'){ball.reverseUntil=now+600;ball.gravityUntil=0;ball.vy=Math.min(ball.vy,-220);}
      else if(type==='surf'){const dir=ball.x<BOARD_CONFIG.width/2?1:-1;ball.vx=dir*650;ball.vy=Math.max(100,Math.abs(ball.vy)*.25);}
      else if(type==='whirlwind'){ball.vy=-760;ball.vx=clamp(ball.vx+(ball.x<BOARD_CONFIG.width/2?1:-1)*140,-600,600);ball.webbedPinId=null;ball.gravityUntil=0;ball.reverseUntil=0;}
      else if(type==='hyperBeam'){ball.vx=(ball.x<BOARD_CONFIG.width/2?1:-1)*580;ball.vy=880;ball.webbedPinId=null;ball.reverseUntil=0;ball.gravityUntil=0;}
      else if(type==='leechSeed'){ball.leechStart=Number(ball.pinHits)||0;}
      else if(type==='protect'){ball.protectReady=true;}
      else if(type==='wish'){ball.rewardUpgrades=Math.min(4,(Number(ball.rewardUpgrades)||0)+1);}
      else if(type==='doubleTeam'){if(!ball.isRain&&ball.countsAsDrop)ball.splitRequested=true;}
      else if(type==='thunderbolt'){
        const effect=chainMove(ball,p,now,pinList,rng,200);
        if(effect)ball.moveEvents.push('THUNDERBOLT → '+SPECIAL_META[effect.effect].label);
        else{ball.vx+=(ball.x<BOARD_CONFIG.width/2?1:-1)*250;}
      }
      recordMove(ball,type,p,now,pinList,rng);
      return {source:p.special,effect:type};
    }
    if(type==='explosion'){
      let dx=ball.x-p.x,dy=ball.y-p.y,dist=Math.hypot(dx,dy);if(dist<.001){dx=ball.vx||1;dy=ball.vy||0;dist=Math.hypot(dx,dy)||1;}
      const nx=dx/dist,ny=dy/dist,blast=820;ball.vx=nx*blast+ball.vx*.06;ball.vy=ny*blast+ball.vy*.06;ball.omega+=(nx>=0?1:-1)*4.2;
    }
    else if(type==='stickyWeb'){
      if(ball.webbedPinId!==p.id){ball.webbedPinId=p.id;ball.webbedSince=now;ball.webbedSlipDir=Math.sign(ball.x-p.x)||Math.sign(ball.vx)||((rng()<.5)?-1:1);ball.vx=0;ball.vy=0;ball.omega=0;}
    }
    else if(type==='gravity'){
      ball.gravityUntil=Math.max(Number(ball.gravityUntil||0),now+1050);ball.vx*=.12;ball.vy=Math.max(720,Math.abs(Number(ball.vy)||0)*.3+560);ball.omega*=.35;
    }
    else if(type==='teleport'){
      const other=pinList.find(x=>x!==p&&x.special==='teleport'&&x.warpId===p.warpId);if(!other)return null;if(other){const cr=collisionRadius(ball);ball.specialCooldown[other.id]=now;ball.x=other.x;ball.y=clamp(other.y+other.r+cr+5,cr,BOARD_CONFIG.slotTop-cr-2);ball.vy=Math.max(100,Math.abs(ball.vy)*.8);ball.vx+=(rng()-.5)*80;other.hitUntil=now+260;}
    }
    recordMove(ball,type,p,now,pinList,rng);
    return {source:p.special,effect:type};
  }
  function resolvePin(ball,p,now,pinList,rng=Math.random){
    const cr=collisionRadius(ball),r=Math.max(1,Number(p.r)||PEG_RADIUS);
    if(Math.abs(ball.y-p.y)>cr+r||(!p.edge&&Math.abs(ball.x-p.x)>cr+r))return false;
    const vertices=pinVertices(p),orientation=(vertices[1].x-vertices[0].x)*(vertices[2].y-vertices[0].y)-(vertices[1].y-vertices[0].y)*(vertices[2].x-vertices[0].x);
    let inside=true,best=Infinity,nearest=null,face=null;
    for(let i=0;i<3;i++){
      const a=vertices[i],b=vertices[(i+1)%3],ex=b.x-a.x,ey=b.y-a.y,len2=ex*ex+ey*ey;
      if(((ball.x-a.x)*ey-(ball.y-a.y)*ex)*orientation>0)inside=false;
      const t=clamp(((ball.x-a.x)*ex+(ball.y-a.y)*ey)/len2,0,1),x=a.x+t*ex,y=a.y+t*ey,d2=(ball.x-x)**2+(ball.y-y)**2;
      if(d2<best){best=d2;nearest={x,y};const length=Math.sqrt(len2),sign=orientation>0?1:-1;face={nx:sign*ey/length,ny:-sign*ex/length};}
    }
    if(!inside&&best>=cr*cr)return false;
    if(!p.special&&!p.edge){
      if(now<Number(ball.phaseUntil||0))return false;
      if(now<Number(ball.burnUntil||0)){
        ball.burnedPins ||= {};
        if(ball.burnedPins[p.id])return false;
        if(ball.burnPasses>0){ball.burnPasses--;ball.burnedPins[p.id]=true;return false;}
      }
    }
    const dist=Math.sqrt(best),nx=inside||dist<.000001?face.nx:(ball.x-nearest.x)/dist,ny=inside||dist<.000001?face.ny:(ball.y-nearest.y)/dist,tx=-ny,ty=nx,overlap=inside?cr+dist:cr-dist;
    ball.x+=nx*overlap;ball.y+=ny*overlap;const vn=ball.vx*nx+ball.vy*ny;
    const webbed=ball.webbedPinId===p.id;
    if(vn<0){
      if(webbed){
        // Sticky Web has no bounce: remove the inward normal component but
        // preserve a heavily damped tangent so the ball can slowly creep off.
        const vt=ball.vx*tx+ball.vy*ty;ball.vx=vt*tx*.82;ball.vy=vt*ty*.82;ball.omega*=.55;
      }else{
        const restitution=launchSpec(ball).bounce,jn=-(1+restitution)*vn;ball.vx+=jn*nx;ball.vy+=jn*ny;const cr=collisionRadius(ball),inertia=.5*cr*cr,relativeTangent=ball.vx*tx+ball.vy*ty-ball.omega*cr,tangentDenom=1+(cr*cr/inertia);let jt=-relativeTangent/tangentDenom;const maxFriction=Math.abs(jn)*(now<Number(ball.iceUntil||0)?.025:.26);jt=clamp(jt,-maxFriction,maxFriction);ball.vx+=jt*tx;ball.vy+=jt*ty;ball.omega-=jt*cr/inertia;ball.vx+=(rng()-.5)*4;
      }
      if(-vn>70){ball.pinCooldown ||= {};const last=Number(ball.pinCooldown[p.id]||0);if(now-last>65){ball.pinCooldown[p.id]=now;ball.pinHits=Number(ball.pinHits||0)+1;ball.pinChainPins ||= Object.create(null);ball.pinChainPins[p.id]=true;}}
    }
    if(p.special)triggerSpecial(ball,p,now,pinList,rng);return true;
  }
  function resolveWalls(ball,w){
    const cr=collisionRadius(ball),sw=w/7;
    if(ball.y+cr>=BOARD_CONFIG.slotTop)ball.enteredPrizeWells=true;
    if(ball.y+cr>BOARD_CONFIG.slotTop){for(let i=1;i<7;i++){const wall=i*sw,dx=ball.x-wall;if(Math.abs(dx)<cr&&ball.y-cr<BOARD_CONFIG.floorY){const side=dx>=0?1:-1;ball.x=wall+side*cr;if(ball.vx*side<0){ball.vx=-ball.vx*.55;ball.omega+=-ball.vx/cr*.32;}}}}
    if(ball.x-cr<0){ball.x=cr;ball.vx=Math.abs(ball.vx)*.62;}
    if(ball.x+cr>w){ball.x=w-cr;ball.vx=-Math.abs(ball.vx)*.62;}
    if(ball.y-cr<0){ball.y=cr;ball.vy=Math.abs(ball.vy)*.62;}
  }
  function recoverBall(ball,pinList,w){
    let direction=Math.sign(Number(ball.vx)||0);if(!direction){let nearest=null,best=Infinity;for(const p of pinList||[]){const d=Math.hypot(ball.x-p.x,ball.y-p.y);if(d<best){best=d;nearest=p;}}direction=nearest?Math.sign(ball.x-nearest.x)||((ball.x<w/2)?1:-1):((ball.x<w/2)?1:-1);}
    if(ball.x<=collisionRadius(ball)+1)direction=1;else if(ball.x>=w-collisionRadius(ball)-1)direction=-1;
    ball.vx+=direction*8;ball.vy+=12;ball.omega+=direction*.15;ball.slowTime=0;ball.stallTime=0;ball.progressY=ball.y;ball.recoveries=Number(ball.recoveries||0)+1;return true;
  }
  function stepBall(ball,dt,now,pinList=basePegField(),w=BOARD_CONFIG.width,rng=Math.random){
    ball.activeTime=Math.max(0,Number(ball.activeTime)||0)+Math.max(0,Number(dt)||0);if(ball.activeTime>=20)return clamp(Math.floor(ball.x/(w/7)),0,6);
    const gravity=now<Number(ball.reverseUntil||0)?-1100:now<Number(ball.gravityUntil||0)?5200:1300*launchSpec(ball).gravity*(ball.eventGravity||1);ball.vy+=gravity*dt;ball.vx*=Math.pow(.999,dt/.004);ball.omega*=Math.pow(.9985,dt/.004);ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.angle+=ball.omega*dt;resolveWalls(ball,w);for(const p of pinList)resolvePin(ball,p,now,pinList,rng);
    if(ball.webbedPinId){
      const web=pinList.find(p=>p.id===ball.webbedPinId);
      if(!web||Math.hypot(ball.x-web.x,ball.y-web.y)>pinContactRadius(ball,web)+4){ball.webbedPinId=null;ball.webbedSince=0;ball.webbedSlipDir=0;}
      else{
        const elapsed=Math.max(0,(now-Number(ball.webbedSince||now))/1000),ramp=Math.min(1.35,elapsed/1.05),slip=Number(ball.webbedSlipDir)||1;
        // Start almost motionless, then rapidly build downward pull and a small
        // tangent creep so the ball visibly seeps around and off the peg.
        ball.vx+=slip*(55+520*ramp*ramp)*dt;ball.vy+=(120+4700*ramp*ramp)*dt;
      }
    }
    // A pin or an intentional Warp may move the centre after the first wall
    // pass. Enforce the same symmetric containment before exposing the frame.
    resolveWalls(ball,w);const cr=collisionRadius(ball);if(ball.y+cr>=BOARD_CONFIG.floorY)return clamp(Math.floor(ball.x/(w/7)),0,6);
    ball.progressY ??= ball.y;ball.slowTime=Math.hypot(ball.vx,ball.vy)<30?(ball.slowTime||0)+dt:0;if(ball.y>=ball.progressY+4){ball.progressY=ball.y;ball.stallTime=0;}else ball.stallTime=(ball.stallTime||0)+dt;if(!ball.webbedPinId&&ball.y+cr<BOARD_CONFIG.slotTop&&(ball.slowTime>=1.25||(ball.slowTime>=.9&&ball.stallTime>=1.25)))recoverBall(ball,pinList,w);return null;
  }

  function renderEventLog(model=run){const log=el('ballDropEventLog');if(!log)return;log.replaceChildren();const events=(model?.events||[]).slice(0,2);if(!events.length){const row=document.createElement('div');row.className='ball-drop-log-entry empty';row.textContent='DROP A BALL · EVENTS APPEAR HERE';log.appendChild(row);return;}for(const evt of events){const row=document.createElement('div');row.className=`ball-drop-log-entry ${evt.kind||''}`;row.textContent=evt.message;log.appendChild(row);}}
  function renderToastStack(model=run){const stack=el('ballDropToastStack');if(!stack)return;stack.replaceChildren();for(const evt of (model?.toasts||[]).slice(0,5)){const row=document.createElement('div');row.className=`ball-drop-toast ${evt.kind||''}`;row.textContent=evt.message;stack.appendChild(row);}}
  function renderEvents(model=run){renderEventLog(model);renderToastStack(model);}
  function addEvent(model,message,kind='normal'){if(!model||!message)return null;const evt={id:++eventSeq,message:String(message),kind,ts:Date.now()};model.events.unshift(evt);model.events=model.events.slice(0,5);model.toasts ||= [];model.toasts.unshift(evt);model.toasts=model.toasts.slice(0,5);renderEvents(model);if(typeof document!=='undefined'){const timer=setTimeout(()=>{toastTimers.delete(timer);if(!model?.toasts)return;model.toasts=model.toasts.filter(x=>x.id!==evt.id);if(run===model)renderToastStack(model);},2400);toastTimers.add(timer);}return evt;}
  function renderRun(){if(!run)return;const next=Math.min(run.totalBalls,run.round+1),roundEl=el('ballDropRound'),maxEl=el('ballDropRoundMax');if(roundEl)roundEl.textContent=String(run.finished?run.totalBalls:next);if(maxEl)maxEl.textContent=String(run.totalBalls);if(el('ballDropScore'))el('ballDropScore').textContent=fmt(run.coinRewards);session()?.update?.('ballDrop',{runText:`Ball ${run.finished?run.totalBalls:next} / ${run.totalBalls}`,liveLabel:'COINS',liveValue:fmt(run.coinRewards)});}
  function showLanding(title,message,detail='',jackpot=false){const box=el('ballDropLanding');if(!box)return;const a=el('ballDropLandingTitle'),b=el('ballDropLandingScore'),c=el('ballDropLandingDetail');if(a)a.textContent=title;if(b)b.textContent=message;if(c)c.textContent=detail;box.classList.toggle('jackpot',!!jackpot);box.hidden=false;}
  function hideLanding(){const box=el('ballDropLanding');if(box){box.hidden=true;box.classList.remove('jackpot');}}

  async function hydratePrizeForSlot(model,slot){
    const prize=model?.prizeBoard?.[slot];if(!prize)return prize;const b=rewardBridge();
    if(prize.type==='card'&&!prize.resolvedCard&&b?.resolveBuriedCard){
      try{const resolved=await b.resolveBuriedCard();if(model?.prizeBoard?.[slot]===prize&&resolved?.card){prize.resolvedCard=resolved;prize.artUrl=resolved.card.image||'';}}catch(_){}
    }else if(prize.type==='booster'&&!prize.resolvedBooster&&b?.resolveBuriedBooster){
      try{const reward=await b.resolveBuriedBooster();if(model?.prizeBoard?.[slot]===prize&&reward?.set?.id){prize.resolvedBooster=reward;prize.artUrl=reward.boosterArt||root.LuckyDexBoosterMiniArt?.directPath?.(reward.set||{})||'';}}catch(_){}
    }
    if(run===model&&model?.prizeBoard?.[slot]===prize)renderPrizeSlot(slot);return prize;
  }
  function hydratePrizeBoard(model){for(let i=0;i<(model?.prizeBoard||[]).length;i++)hydratePrizeForSlot(model,i);}
  function refreshPrizeSlot(model,slot,rng=Math.random){
    if(!model||!Number.isInteger(slot)||slot<0||slot>6)return null;model.boardSerial++;const prize=generatePrizeBoard(rng)[slot];model.prizeBoard[slot]=prize;if(run===model)renderPrizeSlot(slot);hydratePrizeForSlot(model,slot);return prize;
  }
  function prepareTurn(model=run,rng=Math.random){
    if(!model||model.finished)return false;let prizeInit=false,powerInit=false;if(!model.prizeBoardInitialized){model.boardSerial++;model.prizeBoard=generatePrizeBoard(rng);if(model.machineEvent==='jackpotFever')model.prizeBoard=model.prizeBoard.map(p=>p.type==='mystery'?{...p,upgradeOnReveal:1}:upgradePrize(p));model.prizeBoardInitialized=true;prizeInit=true;hydratePrizeBoard(model);}if(!model.powerupsInitialized){model.powerups=generatePowerups(rng,model.pegField);model.powerupsInitialized=true;powerInit=true;}model.mainSettled=false;model.settledSlot=null;renderRun();if(run===model){if(prizeInit)renderPrizeBoard();if(powerInit){renderPowerups();renderPowerLegend(model);}renderBalls();renderEffects();}return true;
  }

  function applyRewardUpgrades(reward,count){let out=clone(reward);for(let i=0;i<Math.max(0,Number(count)||0);i++)out=upgradePrize(out);return out;}
  function awardPickupBonuses(model,ball,prize,wasMystery){
    if(ball.pickupBonusesPaid)return 0;ball.pickupBonusesPaid=true;const hits=Number(ball.pinHits)||0;
    const amulet=ball.amuletStart==null?0:Math.min(100,Math.max(0,hits-ball.amuletStart)*5),leech=ball.leechStart==null?0:Math.min(40,Math.max(0,hits-ball.leechStart)*5);
    const runBonus=(Number(ball.eventLandingCoins)||0)+(Number(ball.perkLandingCoins)||0)+(ball.perkPinPayday?Math.min(60,Math.max(0,hits)*3):0);
    const bonus=awardChainBonus(model,ball)+runBonus+amulet+leech+Math.min(70,Math.max(0,Number(ball.comboCoins)||0))+(prize.type==='coin'?0:Number(ball.nonCoinBonus)||0)+(ball.duskBonus&&!wasMystery?50:0);
    if(bonus){model.coinRewards+=bonus;model.score+=bonus;addEvent(model,`BONUS · +${fmt(bonus)} COINS`,'coin');}return bonus;
  }
  async function resolvePrize(model,ball,slot,rng=Math.random){
    let prize=clone(model.prizeBoard?.[slot]||coinPrize(20));const wasMystery=prize.type==='mystery';if(wasMystery){model.mysteryWins++;triggerFanfare('mystery');root.vibrate?.([18,12,18,12,34]);const revealUpgrades=Number(prize.upgradeOnReveal)||0;let reveal=rollMysteryReward(rng);if(ball.duskBonus&&reveal.type==='coin'&&reveal.amount<500)reveal=coinPrize(500);prize=applyRewardUpgrades(reveal,revealUpgrades);}
    prize=applyRewardUpgrades(prize,ball.rewardUpgrades);const bonus=awardPickupBonuses(model,ball,prize,wasMystery);const fanfare=fanfareKindForPrize(prize,wasMystery);if(fanfare!=='none'&&fanfare!=='mystery')triggerFanfare(fanfare);const source=ball.isRain?'RAIN BALL':'BALL';
    if(prize.type==='coin'){
      const amount=Math.max(0,Math.round((Number(prize.amount)||0)*Math.max(1,Number(ball.coinMultiplier)||1)*Math.max(1,Number(ball.coinOnlyMultiplier)||1)));model.coinRewards+=amount;model.score+=amount;if(prize.jackpot||amount>=1000){model.jackpots++;addEvent(model,`${source} · ★ ${fmt(amount)} COINS ★`,'jackpot');root.vibrate?.([18,18,30,18,60]);}else{addEvent(model,`${source} · +${fmt(amount)} COINS`,'coin');root.vibrate?.(8);}return {type:'coin',amount,jackpot:!!prize.jackpot,title:prize.jackpot?'★ JACKPOT ★':`${fmt(amount)} COINS`,message:`+${fmt(amount)} Lucky Coins`,...(bonus?{detail:`+${fmt(bonus)} bonus coins`}:{})};
    }
    const bridge=rewardBridge();
    // The displayed card or sealed booster is the exact prize: grant copies of it,
    // not new random rolls. Count successful grants, compensating only missing ones.
    if(prize.type==='card'||prize.type==='booster'){
      const isCard=prize.type==='card',kind=prize.type;
      const quantity=Math.min(8,Math.max(1,Math.floor(Number(prize.quantity)||1))*Math.max(1,Math.floor(Number(ball.coinMultiplier)||1)));
      let resolved=null,won=0,name=isCard?'Mystery Card':'Mystery Booster',detail='';
      try{resolved=isCard?(prize.resolvedCard||await withRewardDeadline(bridge?.resolveBuriedCard?.(),ball.isRain?1800:4500)):(prize.resolvedBooster||await withRewardDeadline(bridge?.resolveBuriedBooster?.(),ball.isRain?1800:4500));}catch(_){}
      for(let i=0;i<quantity;i++){
        try{
          if(isCard){
            const row=resolved?.card?bridge?.grantCard?.(resolved.card,resolved.set||{}):null;if(!row)continue;
            model.cardWins++;won++;name=row.name||resolved.card.name||name;detail=row.setName||resolved.set?.name||'Added to Card Collection';
            model.haul.push({title:name,subtitle:'Ball Drop card prize',kind});model.cardReveals.push({id:row.id||resolved.card.id||'',name,image:row.image||resolved.card.image||'',setName:row.setName||resolved.set?.name||'',rarity:row.rarity||resolved.card.rarity||''});
          }else{
            if(!resolved?.set?.id||!bridge?.grantBooster?.(resolved))continue;
            model.boosterWins++;won++;name=`${resolved.set.name||'Mystery'} Booster`;detail='Saved unopened · Sealed Packs';model.haul.push({title:name,subtitle:'Saved to Sealed Packs',kind,prizePackId:String(resolved.set._libraryKey||resolved.set._libraryCode||resolved.set.id)});
          }
        }catch(_){}
      }
      const fallback=(quantity-won)*(isCard?250:500);if(fallback){model.coinRewards+=fallback;model.score+=fallback;addEvent(model,`${source} · ${kind.toUpperCase()} FALLBACK +${fmt(fallback)}`,'coin');}
      if(won){const message=`${won>1?`×${won} `:''}${name}`;addEvent(model,`${source} · ${kind.toUpperCase()} · ${message}`,kind);root.vibrate?.(isCard?[14,10,24,10,42]:[18,10,24,10,34,10,60]);return {type:kind,quantity:won,title:isCard?'CARD WIN!':'BOOSTER WIN!',message,detail:[detail,fallback?`+${fmt(fallback)} fallback coins`:'',bonus?`+${fmt(bonus)} bonus coins`:''].filter(Boolean).join(' · ')};}
      return {type:'coin',amount:fallback,title:`${kind.toUpperCase()} CACHE MISSED`,message:`+${fmt(fallback)} Lucky Coins`,detail:`${isCard?'Card':'Booster'} data unavailable`};
    }
    return {type:'none',title:'PRIZE',message:'No prize'};
  }

  function pickupContact(ball,p){return Math.hypot(ball.x-p.x,p.y-ball.y)<=collisionRadius(ball)+p.r+launchSpec(ball).pickupReach+(Number(ball.perkPickupReach)||0);}
  function checkPowerups(model,ball,rng=Math.random){
    for(const p of model.powerups||[]){if(p.collected)continue;if(!pickupContact(ball,p))continue;const result=applyPowerup(model,p,ball,rng);if(!result)continue;if(run===model){clearPowerupRegion(p);renderPowerLegend(model);}addEvent(model,result.message,'power');feedbackAt(model,p.x,p.y,POWER_META[p.type].color,'pickup');root.vibrate?.([8,8,14]);if(result.type==='rareCandy'){for(const slot of result.slots||[]){if(run===model)renderPrizeSlot(slot);hydratePrizeForSlot(model,slot);}}if(result.spawnRain){const rainBalls=createRainBalls(BOARD_CONFIG.width,rng);for(const rain of rainBalls)applyMachineEventBall(model,rain);model.activeBalls.push(...rainBalls);addEvent(model,'5 RAIN BALLS RELEASED','power');}renderRun();}
  }
  function settleBall(model,ball,slot){
    if(!model||ball.settled)return;model.landedBalls=(model.landedBalls||0)+1;model.watchdogAssists=(model.watchdogAssists||0)+(ball.recoveries||0);if(ball.activeTime>=20&&ball.y+collisionRadius(ball)<BOARD_CONFIG.floorY)model.forcedLandings=(model.forcedLandings||0)+1;ball.settled=true;const sw=BOARD_CONFIG.width/7;ball.x=sw*(slot+.5);ball.y=BOARD_CONFIG.floorY-collisionRadius(ball);ball.vx=ball.vy=0;model.settledSlot=slot;if(ball.countsAsDrop&&!model.mainSettled){model.mainSettled=true;model.round++;model.ballsRemaining=Math.max(0,model.totalBalls-model.round);}model.pendingRewards++;
    const token=model.token;const reward=resolvePrize(model,ball,slot);refreshPrizeSlot(model,slot);reward.then(out=>{if(run===model&&model.token===token){const big=out.jackpot||out.type==='coin'&&out.amount>=1000;feedbackAt(model,ball.x,ball.y-30,big?'#ffe16a':out.type==='booster'?'#ffcf68':out.type==='card'?'#80dfff':'#b3dfff',big?'jackpot':'reward');if(big&&motionAllowed())pulseMachine('fanfare-jackpot',650);showLanding(out.title,out.message,out.detail||`${ball.pinHits||0} pin hits`,!!out.jackpot);}}).finally(()=>{model.pendingRewards=Math.max(0,model.pendingRewards-1);const idx=model.activeBalls.indexOf(ball);if(idx>=0)model.activeBalls.splice(idx,1);renderRun();renderBalls();renderEffects();maybeFinishTurn(model);});
  }
  function maybeFinishTurn(model){
    if(run!==model||!model.dropping||!model.mainSettled||model.pendingRewards>0||model.activeBalls.some(b=>!b.settled))return false;if(turnTimer)return false;
    const token=model.token;turnTimer=setTimeout(()=>{turnTimer=null;if(run!==model||model.token!==token||!model.dropping)return;hideLanding();model.settledSlot=null;model.dropping=false;prepareTurn(model);offerRunPerks(model);renderPerkOffer(model);renderBallSelector(model);if(model.round>=model.totalBalls&&!model.perkOffer?.length){model.finished=true;completeRun(model);return;}const button=el('ballDropBtn');if(button){button.disabled=!!model.perkOffer?.length;button.textContent=button.disabled?'CHOOSE PERK':'DROP BALL';}},850);return true;
  }
  function renderComboStatus(model=run){const status=el('ballDropComboStatus');if(status)status.textContent=`COMBOS: ${model?.turnCombos||0} THIS DROP · ${model?.totalCombos||0} THIS RUN${model?.runPerks?.length?` · ${model.runPerks.map(id=>RUN_PERKS[id]?.label).filter(Boolean).join(' + ')}`:''}`;}
  function renderChainMeter(model=run){
    const meter=el('ballDropChainMeter'),label=el('ballDropChainLabel'),fill=el('ballDropChainFill');
    if(!meter||!label||!fill)return;
    const c=chainStatus(model?.ball),text=`${c.tier.label.toUpperCase()} · ${c.points} pins · +${c.tier.coins} coins${c.next?` · Next ${c.next.points}`:' · MAX TIER'}`;
    if(label.textContent!==text)label.textContent=text;
    const max=CHAIN_TIERS.at(-1).points,value=String(Math.min(max,c.points));if(meter.getAttribute('aria-valuenow')!==value){meter.setAttribute('aria-valuenow',value);fill.style.width=`${Number(value)/max*100}%`;}
    if(meter.dataset.tier!==c.tier.label){meter.dataset.tier=c.tier.label;if(c.tier.coins&&model?.ball&&!model.ball.settled)feedbackAt(model,model.ball.x,model.ball.y,'#ffe16a','tier');}
  }
  function consumeMoveEvents(model,ball,rng=Math.random){
    const fresh=Math.max(0,(ball.comboCount||0)-(ball.reportedCombos||0));
    if(fresh){ball.reportedCombos=ball.comboCount;model.turnCombos=(model.turnCombos||0)+fresh;model.totalCombos=(model.totalCombos||0)+fresh;model.bestDropCombos=Math.max(model.bestDropCombos||0,model.turnCombos);renderComboStatus(model);feedbackAt(model,ball.x,ball.y,'#f5d97d','combo');}

    for(const message of ball.moveEvents||[])addEvent(model,message,'power');ball.moveEvents=[];
    if(!ball.splitRequested)return null;ball.splitRequested=false;
    if(model.splitUsed||ball.settled||ball.isRain||!ball.countsAsDrop)return null;model.splitUsed=true;
    const dir=ball.x<BOARD_CONFIG.width/2?1:-1;
    const child=createBall({x:clamp(ball.x+dir*28,RAIN_COLLISION_RADIUS,BOARD_CONFIG.width-RAIN_COLLISION_RADIUS),y:Math.max(RAIN_COLLISION_RADIUS,ball.y-30),r:RAIN_RADIUS,isRain:true,rng});
    child.vx=clamp(-ball.vx*.65+dir*160,-650,650);child.vy=Math.min(-100,ball.vy*.35);child.moveUsed={doubleTeam:true};
    applyMachineEventBall(model,child);model.activeBalls.push(child);addEvent(model,'DOUBLE TEAM · BONUS BALL','power');return child;
  }
  function animate(model,token){
    let last=typeof performance!=='undefined'?performance.now():Date.now();const frame=now=>{if(run!==model||token!==model.token||!model.dropping)return;let dt=Math.min(.032,(now-last)/1000);last=now;const steps=Math.max(2,Math.ceil(dt/PHYSICS_MAX_STEP));dt/=steps;
      for(let k=0;k<steps;k++){for(const ball of [...model.activeBalls]){if(ball.settled)continue;const slot=stepBall(ball,dt,now,model.pegField,BOARD_CONFIG.width,Math.random);if(ball.splitRequested||(ball.moveEvents||[]).length)consumeMoveEvents(model,ball,Math.random);checkPowerups(model,ball,Math.random);if(slot!==null)settleBall(model,ball,slot);}}
      renderBalls();renderEffects(now);renderChainMeter(model);if(model.dropping&&(model.activeBalls.length||model.pendingRewards)){raf=requestAnimationFrame(frame);}else{raf=null;maybeFinishTurn(model);}
    };raf=requestAnimationFrame(frame);
  }
  function dropBall(){const model=run;if(!model||model.dropping||model.finished||model.perkOffer?.length||model.round>=model.totalBalls)return false;model.dropping=true;renderBallSelector(model);resetFeedback();unlockAudio();hideLanding();triggerLaunchGlow();const button=el('ballDropBtn');if(button)button.disabled=true;const x=setAimX(model,model.aimX),main=createBall({x,y:96,r:BALL_RADIUS,isRain:false,type:model.selectedBallType,charge:0});applyRunPerks(model,main);applyMachineEventBall(model,main);model.activeBalls=[main];model.nudgeUsed=false;model.eventBonusUsed=false;createEventBonusBall(model,main);model.turnCombos=0;renderComboStatus(model);model.splitUsed=false;model.ball=main;renderChainMeter(model);feedbackAt(model,main.x,main.y,'#b3dfff','launch');model.mainSettled=false;renderLaunchControls(model);const token=++model.token;renderBalls();renderEffects();animate(model,token);return true;}

  function completeRun(model=run){
    if(!model||model.awarded||!model.finished)return false;model.awarded=true;const legacy=model.legacyMode,payout=legacy?payoutFor({ordinaryPoints:model.ordinaryPoints,jackpots:model.jackpots}):{totalCoins:Math.max(0,Math.round(model.coinRewards||0))};const s=root.state||globalThis.state;const previousBest=Number(s?.arcade?.bestBallDrop||0);if(s?.arcade){s.arcade.bestBallDrop=Math.max(previousBest,Number(model.score)||0);s.arcade.ballDropJackpots=Number(s.arcade.ballDropJackpots||0)+Number(model.jackpots||0);}root.save?.();const awarded=platform()?.awardRun?.({gameId:'ballDrop',label:'Poké Ball Drop',score:model.score,coins:payout.totalCoins,dailyEligible:false,dailyReward:null})||{coinsAwarded:payout.totalCoins,itemAwarded:null};root.save?.();
    const extras=[];if(model.cardWins)extras.push(`${model.cardWins} card${model.cardWins===1?'':'s'}`);if(model.boosterWins)extras.push(`${model.boosterWins} booster${model.boosterWins===1?'':'s'}`);if(model.jackpots)extras.push(`${model.jackpots} jackpot${model.jackpots===1?'':'s'}`);
    const review={title:'PRIZE MACHINE COMPLETE',mode:legacy?'Classic':'Prize Machine',difficulty:legacy?'Classic':'Standard',metricLabel:legacy?'SCORE':'COINS WON',metricValue:legacy?fmt(model.score):fmt(awarded.coinsAwarded),stats:[{label:'Balls Played',value:String(model.totalBalls||model.round||0)},{label:'Jackpots',value:String(model.jackpots||0)},{label:'Cards Won',value:String(model.cardWins||0)},{label:'Boosters Won',value:String(model.boosterWins||0)},{label:'Move Combos',value:String(model.totalCombos||0)},{label:'Best Drop Combo',value:String(model.bestDropCombos||0)},{label:'Best Pin Chain',value:String(model.bestChainPoints||0)},{label:'Total Balls Landed',value:String(model.landedBalls||0)},{label:'Physics Assists',value:String(model.watchdogAssists||0)},{label:'Forced Landings',value:String(model.forcedLandings||0)},{label:'Chain Bonus Coins',value:String(model.chainCoins||0)},{label:'Machine Event',value:MACHINE_EVENTS[model.machineEvent]?.label||'Standard'},{label:'Run Perks',value:(model.runPerks||[]).map(id=>RUN_PERKS[id]?.label).filter(Boolean).join(' + ')||'None'}],pbs:[{label:'Best Score',value:String(s?.arcade?.bestBallDrop||model.score||0),isNew:Number(model.score||0)>previousBest}],rewards:[{label:'Lucky Coins',value:String(awarded.coinsAwarded||0)},...(awarded.itemAwarded?[{label:'Bonus',value:platform()?.formatItemAward?.(awarded.itemAwarded)||''}]:[]),...((model.haul||[]).slice(0,4).map(row=>({label:String(row.title||'Prize'),value:String(row.subtitle||'Won')})))]};
    session()?.showResult?.('ballDrop',{title:'PRIZE MACHINE COMPLETE',metricLabel:legacy?'SCORE':'COINS WON',metricValue:legacy?`${fmt(model.score)} points${model.jackpots?` · ${model.jackpots} jackpot${model.jackpots===1?'':'s'}`:''}`:`${fmt(awarded.coinsAwarded)}${extras.length?` · ${extras.join(' · ')}`:''}`,coinsAwarded:awarded.coinsAwarded,itemAwarded:awarded.itemAwarded,details:model.haul||[],prizePackIds:(model.haul||[]).map(row=>row.prizePackId).filter(Boolean),cardReveals:model.cardReveals||[],bestText:'',review,onReplay:startRun,onBack:()=>root.LuckyDexArcadeWorld?.backFromGame?.(true)});return true;
  }
  function startRun(rng=Math.random){if(typeof rng!=='function')rng=Math.random;stop();session()?.hideResult?.();run=createRun();run.machineEvent=rollMachineEvent(rng);run.pegField=createPegField(rng);configureEventField(run,rng);renderMachineEvent(run);renderPerkOffer(run);renderMoveLegend(run);renderComboStatus(run);renderChainMeter(run);renderBallSelector(run);const button=el('ballDropBtn');if(button){button.disabled=false;button.textContent='DROP BALL';}hideLanding();renderEvents(run);prepareTurn(run,rng);renderAllLayers();return run;}
  function open(){if(typeof document!=='undefined'){['voltorbGame','clefairyGame','berryGame','fossilGame','dittoGame','quizGame','ballDropGame','unownGame','safariGame','berryPickerGame','tilePuzzleGame'].forEach(id=>{const n=el(id);if(n)n.hidden=id!=='ballDropGame';});document.body.classList.add('arcade-open','arcade-mode');}session()?.mount?.('ballDrop');startRun();return true;}
  function aimFromPointer(event){const model=run,surface=el('ballDropAimSurface');if(!model||!surface||model.dropping||model.finished||model.perkOffer?.length)return false;const rect=surface.getBoundingClientRect?.();if(!rect?.width)return false;const clientX=Number(event?.clientX);if(!Number.isFinite(clientX))return false;setAimX(model,(clientX-rect.left)*(BOARD_CONFIG.width/rect.width));renderBalls();return true;}
  function wire(){if(typeof document==='undefined')return;const button=el('ballDropBtn'),surface=el('ballDropAimSurface');if(button)button.onclick=dropBall;const sound=el('ballDropSound'),visual=el('ballDropVisuals');if(sound){sound.checked=soundEnabled;sound.onchange=()=>{soundEnabled=!!sound.checked;if(soundEnabled){unlockAudio();}else stopVoice();};}if(visual){visual.checked=visualEnabled;visual.onchange=()=>{visualEnabled=!!visual.checked;if(!visualEnabled){feedback=createFeedback();renderEffects();}};}const picker=el('ballDropBallType');if(picker)picker.onchange=()=>{if(!selectBallType(run,picker.value))renderBallSelector(run);};if(surface?.addEventListener){let aiming=false;surface.addEventListener('pointerdown',event=>{if(run?.dropping||run?.finished)return;aiming=true;surface.setPointerCapture?.(event.pointerId);aimFromPointer(event);});surface.addEventListener('pointermove',event=>{if(aiming)aimFromPointer(event);});const end=event=>{aiming=false;surface.releasePointerCapture?.(event.pointerId);};surface.addEventListener('pointerup',end);surface.addEventListener('pointercancel',end);}}

  const api={BALL_SPRITES,MACHINE_PALETTES,machinePalette,glowColor,_testFeedback:{createFeedback,burstFx,linkFx,sampleTrails,drawFeedback,limits:{particles:FX_LIMIT,trail:FX_TRAIL_LIMIT,links:FX_LINK_LIMIT}},CHAIN_TIERS,chainStatus,MACHINE_EVENTS,MACHINE_EVENT_CHANCE,rollMachineEvent,configureEventField,applyMachineEventBall,createEventBonusBall,RUN_PERKS,offerRunPerks,chooseRunPerk,applyRunPerks,BALL_TYPES,MAX_LAUNCH_SPEED,NUDGE_IMPULSE,setLaunchCharge,launchSpeed,nudgeBall,nudgeTarget,createBall,selectBallType,pickupContact,BOARD_CONFIG,SLOT_POINTS,PIN_BONUS,BALL_RADIUS,RAIN_RADIUS,BALL_COLLISION_RADIUS,RAIN_COLLISION_RADIUS,EDGE_PIN_INSET,PHYSICS_MAX_STEP,SPECIAL_PIN_TYPES,EXPANSION_MOVES,COMBOS,MAX_MOVE_PINS,POWERUP_TYPES,POWER_WEIGHTS,withRewardDeadline,fanfareKindForPrize,createRun,payoutDelta,applyLanding,generatePrizeBoard,rollMysteryReward,upgradePrize,createPegField,pegs:basePegField,powerupPocketCandidates,generatePowerups,createRainBalls,applyPowerup,checkPowerups,resolvePrize,consumeMoveEvents,_testSettleBall:settleBall,_testDrawPokeball:drawPokeball,addEvent,setAimX,hydratePrizeForSlot,refreshPrizeSlot,completeRun,startRun,dropBall,stop,open,draw,stepBall,prepareTurn,_testTriggerSpecial:triggerSpecial};
  root.LuckyDexBallDropV0180=api;root.LuckyDexBallDropV0271=api;root.LuckyDexBallDropV0272=api;root.LuckyDexBallDropV0274=api;root.LuckyDexBallDropV0275=api;root.LuckyDexBallDropV0276=api;root.LuckyDexBallDropV0277=api;root.LuckyDexBallDropV0278=api;root.LuckyDexBallDropV0279=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(typeof document!=='undefined')wire();
})(typeof window!=='undefined'?window:globalThis);
