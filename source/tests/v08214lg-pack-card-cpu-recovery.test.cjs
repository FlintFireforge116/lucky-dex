'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A=path.resolve(__dirname,'../app/src/main/assets'),read=n=>fs.readFileSync(path.join(A,n),'utf8');
const flow=read('pack-flow-v0165.js'),app=read('app-v0167.js'),ui=read('tcgp-battle-ui.js'),html=read('index.html');
function packHarness(){
 const p={id:'legacy',count:1,gameplayId:'id-p',kind:'pokemon'},q={id:'trainer',count:1,gameplayId:'id-t',kind:'trainer'};
 const pull={id:'old',_ownedStorageIdV1214hz:'legacy'},trainer={id:'trainer'},pack={source:'tcg',committed:true,cards:[pull,trainer]},calls=[];
 const button={hidden:true,onclick:null},dialog={open:true,addEventListener(){},close(){this.open=false;}};
 const ctx={state:{cards:{legacy:p,trainer:q}},preparedPack:pack,document:{querySelector:()=>({dataset:{page:'packs'}}),getElementById:id=>id==='cardBuildAroundBtn'?button:id==='cardDialog'?dialog:null},escapeHtml:String,showToast:m=>calls.push(m),closePackOpening:()=>{calls.push('close');ctx.preparedPack=null;},navigate:()=>{},LuckyDexClassicTCGBattleData:{projectOwnedCards:rows=>rows.map(r=>({gameplayId:r.gameplayId,card:{name:r.id,kind:r.kind,battleEnabled:true},battleEnabled:true,quantity:r.count}))},LuckyDexTCGPBattleUI:{canOpenPulledClassicDraft:()=>true,openPulledClassicDraft:(id,choices)=>{calls.push(id);return true;}}};ctx.window=ctx;
 vm.runInNewContext(flow.slice(flow.indexOf('function packDeckChoicesV1214hz'),flow.indexOf('function renderPocketTenPackSummary')),ctx);
 return {ctx,pack,pull,trainer,button,calls,dialog};
}
test('single and batch results have no duplicate deck selector and use the exact tapped card',()=>{
 for(const fn of ['function renderPocketTenPackSummary','function renderPackSummary']){
  const body=flow.slice(flow.indexOf(fn),flow.indexOf('\n}',flow.indexOf(fn)));
  a.doesNotMatch(body,/packDeckMarkupV1214hz|wirePackDeckV1214hz/);
  a.match(body,/openPackSummaryCardV1214lg\(pack,/);
 }
 a.match(html,/id="cardBuildAroundBtn"[^>]*hidden/);a.match(app,/wirePackCardDeckV1214lg\(card,options\.pullPack\)/);
});
test('card dialog action builds only the selected valid owned Pokémon, not a duplicate summary list',()=>{
 const h=packHarness();a.equal(typeof h.ctx.wirePackCardDeckV1214lg,'function');h.ctx.wirePackCardDeckV1214lg(h.pull,h.pack);
 a.equal(h.button.hidden,false);h.button.onclick();a.deepEqual(h.calls,['close','id-p']);
});
test('Trainer, uncommitted, debug, stale pack and lost ownership cannot build; stale handler cleared',()=>{
 const h=packHarness(),wire=(card,pack)=>h.ctx.wirePackCardDeckV1214lg(card,pack);
 a.equal(typeof h.ctx.wirePackCardDeckV1214lg,'function');wire(h.pull,h.pack);a.equal(h.button.hidden,false);
 for(const [c,p] of [[h.trainer,h.pack],[h.pull,{...h.pack}],[h.pull,null]]){wire(c,p);a.equal(h.button.hidden,true);a.equal(h.button.onclick,null);}
 wire(h.pull,h.pack);delete h.ctx.state.cards.legacy;h.button.onclick();a.ok(!h.calls.includes('close'));a.ok(!h.calls.includes('id-p'));
});
function cpuHarness({worker=false,failRender=false,failCallback=false}={}){
 const battle={phase:'battle',format:'classic',activeSide:'opponent',turnNumber:6,log:[]};let renders=0,actions=0,callback=null,serial=0,timers=new Map(),events=[],errors=[];
 const ctx={currentBattle:battle,currentChallenge:{difficulty:'Expert'},screen:'battle',cpuPending:false,cpuActions:0,cpuTimer:null,battlePresentationBusy:false,battleOverlay:null,battlePrizePresentationHeld:false,plannerSession:worker?{chooseAsync:()=>new Promise(()=>{})}:null,plannerWorker:worker?{search(){},close(){events.push('worker closed');}}:null,sandboxMode:false,currentClassic:true,shadowSession:null,root:{LuckyDexTCGPBattlePlanning:{mapLiveRoot:()=>null}},core:{legalActions:()=>[{type:'attach'},{type:'endTurn'}]},ai:{chooseAction:()=>({type:'attach'})},
  setTimeout:(fn,delay)=>{timers.set(++serial,{fn,delay});return serial;},clearTimeout:id=>timers.delete(id),Date,console:{warn:(...args)=>errors.push(args),error:(...args)=>errors.push(args)},classicLiveTier:()=> 'Expert',renderBattle:()=>{renders++;if(failRender&&renders===2)throw Error('render after applied action');},setBattleEvent:m=>events.push(m),capturePresentationAnchors:()=>null,applyLiveBattleAction:()=>{actions++;battle.log.push({type:'attach'});},saveBattleAction(){},recordTournamentTerminal(){},eventForAction:()=> 'Attached',shouldHoldPrizePresentation:()=>false,releasePrizePresentation:()=>{if(failCallback)throw Error('release callback');},openEvaluationFromLogs:()=>false,finishBattlePresentation(){},finishBattle(){},toast:m=>events.push(m),el:()=>null};
 vm.runInNewContext(ui.slice(ui.indexOf('function cpuActionDwellMs'),ui.indexOf('\n  function open(){',ui.indexOf('function cpuActionDwellMs'))),ctx);
 ctx.playBattlePresentation=(_a,_s,_anchors,_logs,done)=>{callback=done;};
 function timer(){const pair=[...timers].sort((a,b)=>a[1].delay-b[1].delay)[0];a.ok(pair);timers.delete(pair[0]);return pair[1].fn();}
 return {ctx,battle,events,errors,actions:()=>actions,callback:()=>callback(),timer,timers};
}
test('post-action render failure releases CPU pending without replaying the committed action',async()=>{
 const h=cpuHarness({failRender:true});h.ctx.maybeCpu();await h.timer();a.equal(h.actions(),1);a.equal(h.ctx.cpuPending,false);a.ok(h.events.some(m=>/Resume CPU/i.test(m)));a.equal(h.timers.size,0);
});
test('asynchronous presentation continuation failure releases CPU pending, no duplicate action',async()=>{
 const h=cpuHarness({failCallback:true});h.ctx.maybeCpu();await h.timer();h.callback();a.equal(h.actions(),1);a.equal(h.ctx.cpuPending,false);a.ok(h.events.some(m=>/Resume CPU/i.test(m)));
});
test('worker session promise that never settles is bounded and falls back to an actual legal action',async()=>{
 const h=cpuHarness({worker:true});h.ctx.maybeCpu();const running=h.timer();await Promise.resolve();a.ok(h.timers.size>0,'outer deadline must exist even for a broken worker promise');h.timer();await running;a.equal(h.actions(),1);a.ok(h.events.includes('worker closed'));
});
test('normal callback queues exactly one next action; delayed callback after leaving cannot touch new match',async()=>{
 const h=cpuHarness();h.ctx.maybeCpu();await h.timer();h.callback();const pending=[...h.timers.keys()];h.callback();a.deepEqual([...h.timers.keys()],pending);h.ctx.currentBattle={...h.battle};h.ctx.screen='home';h.callback();a.deepEqual([...h.timers.keys()],pending);a.equal(h.actions(),1);
});
// Exercise the real engine and Expert policy with the visible screenshot
// position. Unseen hand/deck contents are representative, not reconstructed.
// Only the SNAP99 registry is installed in this isolated VM; the 30-card
// setup is merely a seed for the explicit board fixture.
test('Vileplume versus Magnemite, Speed Pikachu, Ball Chansey and Reflecting Pool: Expert completes a legal turn',()=>{
 const ctx={console,performance,setTimeout,clearTimeout};vm.createContext(ctx);
 for(const file of ['tcg-classic-snap99.js','tcgp-battle-effects.js','tcgp-battle-data.js','tcgp-battle-core.js','tcgp-battle-planning.js','tcgp-battle-ai.js']){
   if(file==='tcgp-battle-data.js'){
     ctx.LuckyDexTCGPCatalogue={cards:[],prints:[]};
     ctx.LuckyDexClassicTCGBattleData={...ctx.LuckyDexClassicTCGSnap99,validateDeck:()=>({ok:true})};
   }
   vm.runInContext(read(file),ctx,{filename:file});
 }
 const C=ctx.LuckyDexTCGPBattleCore,AI=ctx.LuckyDexTCGPBattleAI;
 const ids=['SNAP99-mystery-vileplume','SNAP99-mystery-magnemite','SNAP99-delta-4','SNAP99-ball-chansey','SNAP99-delta-5','SNAP99-mystery-porygon','SNAP99-shadow-haunter'];
 const s=C.createBattle({format:'classic',playerDeck:Array(30).fill(ids[0]),opponentDeck:Array(30).fill(ids[1]),playerEnergyTypes:['Darkness'],opponentEnergyTypes:['Metal'],seed:42,firstSide:'opponent'});
 const slot=(id,uid,i)=>({...C.makePokemonSlot(id,1,uid),benchSlot:i}),ref=(cardId,uid)=>({cardId,uid}),p=s.sides.player,o=s.sides.opponent;
 s.phase='battle';s.activeSide='opponent';s.turnNumber=6;
 p.active=slot(ids[0],'vile',null);p.active.damage=20;p.active.energy={Darkness:3};p.bench=ids.slice(4).map((id,i)=>slot(id,'pb'+i,i));
 o.active=slot(ids[1],'mag',null);o.bench=ids.slice(2,4).map((id,i)=>slot(id,'ob'+i,i));o.energyUsed=false;o.energyAvailable=true;o.energyType='Metal';o.turnCount=p.turnCount=3;
 s.stadium={...ref('SNAP99-reflecting-pool','stadium'),ownerSide:'player'};
 p.hand=Array.from({length:5},(_,i)=>ref(ids[5],'ph'+i));
 o.hand=Array.from({length:6},(_,i)=>ref(ids[1],'oh'+i));
 o.deck=Array.from({length:14},(_,i)=>ref(ids[1],'od'+i));p.deck=Array.from({length:15},(_,i)=>ref(ids[0],'pd'+i));p.prizes=p.prizes.slice(1);p.prizesTaken=1;
 for(let i=0;i<15&&s.phase==='battle'&&s.activeSide==='opponent';i++){
   const legal=C.legalActions(s,'opponent'),chosen=AI.chooseAction(s,'opponent','Expert',i);
   a.ok(chosen&&legal.some(x=>AI.sameAction(x,chosen)));C.applyAction(s,'opponent',chosen);
 }
 a.equal(s.phase,'battle');a.equal(s.activeSide,'player');a.equal(s.turnNumber,7);
 a.ok(!s.sides.opponent.active.conditions?.poison,'Sonic Barrier still prevents Thick Smog');
});
