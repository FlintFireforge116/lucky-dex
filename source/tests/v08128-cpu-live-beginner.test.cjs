'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),classic=require(A+'tcg-classic-battle-data'),p=require(A+'tcgp-battle-planning'),ai=require(A+'tcgp-battle-ai');
const d=classic.CLASSIC30_LOANER_DECK,copy=x=>JSON.parse(JSON.stringify(x));
function fresh(){const s=core.createBattle({format:'classic',playerDeck:d,opponentDeck:d,seed:120,firstSide:'opponent'});p.trackBattle(s);return s;}
function session(){return p.createBeginnerSession(d,42);}
const legal=s=>core.legalActions(s,'opponent');
test('live Beginner recommends an actual menu entry and applies only that action',()=>{const s=fresh(),h=session(),menu=legal(s),before=copy(s),a=h.choose(s,menu,0);assert.equal(a,menu.find(x=>x.type==='attach'&&x.target==='active'));assert.deepEqual(s,before);assert.equal(h.summary().selected,1);core.applyAction(s,'opponent',a);assert.notDeepEqual(s,before);assert.ok(s.sides.opponent.active.energy.Fighting>0);});
test('actual AI invokes experimental policy inside safety wrapper; no replacement of mandatory actions',()=>{const s=fresh(),h=session(),a=ai.chooseAction(s,'opponent','Beginner',0,h.choose);assert.equal(h.summary().selected,1);assert.ok(legal(s).some(x=>ai.sameAction(a,x)));core.applyAction(s,'opponent',a);let n=0;const b=s.sides.opponent;s.phase='effectChoice';s.choiceSide='opponent';s.pendingChoice={side:'opponent',originSide:'opponent',sourceUid:b.active.uid,kind:'energySource',effect:{type:'discardEnergyCard'}};const chosen=ai.chooseAction(s,'opponent','Beginner',1,()=>{n++;throw Error('must not call');});assert.equal(n,0);assert.ok(chosen&&!chosen.choiceSkip);});
test('unique exact mapping rejects synthetic UIDs, duplicate, missing or extra fields',()=>{const a={type:'attach',target:'bench',benchIndex:1},b={...a,benchIndex:0};assert.equal(p.mapLiveRoot({...a},[a,b]),a);assert.equal(p.mapLiveRoot(a,[a,{...a}]),null);assert.equal(p.mapLiveRoot(a,[b]),null);assert.equal(p.mapLiveRoot({...a,sourceUid:'obs-opponent'},[a]),null);assert.equal(p.mapLiveRoot({type:'ability'},[{type:'ability'}]),null);assert.equal(p.mapLiveRoot({type:'attack',attackIndex:1},[{type:'attack',attackIndex:1,choiceOption:2}]),null);});
test('unsupported modifiers and missing tracker decline; actual AI falls back to legacy Beginner',()=>{const s=fresh(),h=session();s.sides.opponent.active.unclassifiedTestModifier=1;const t=copy(s),expected=ai.chooseAction(t,'opponent','Beginner',0);const chosen=ai.chooseAction(s,'opponent','Beginner',0,h.choose);assert.deepEqual(chosen,expected);assert.equal(h.summary().fallback,1);assert.equal(h.summary().selected,0);const noTracker=copy(fresh()),i=session();assert.equal(i.choose(noTracker,legal(noTracker),0),null);assert.equal(i.summary().fallback,1);});
test('foreign or thrown experimental action falls back to legacy legal action',()=>{for(const policy of [()=>({type:'endTurn'}),()=>{throw Error('test');}]){const s=fresh(),t=copy(s);assert.deepEqual(ai.chooseAction(s,'opponent','Beginner',0,policy),ai.chooseAction(t,'opponent','Beginner',0));}});
test('higher difficulties and shared loop recovery never invoke experimental policy',()=>{let calls=0;const policy=(s,m)=>{calls++;return m.find(a=>a.type==='attach');};for(const difficulty of ['Intermediate','Advanced','Expert'])ai.chooseAction(fresh(),'opponent',difficulty,0,policy);assert.equal(calls,0);const s=fresh();for(let i=0;i<3;i++)ai.chooseAction(s,'opponent','Beginner',i,policy);assert.equal(calls,2);});
test('bounded attempts, fresh observations after actions and no cross-battle reuse',()=>{const s=fresh(),h=session(),menu=legal(s);h.choose(s,menu,0);h.choose(s,menu,0);assert.equal(h.summary().attempted,1);for(let i=1;i<6;i++)h.choose(s,menu,i);assert.equal(h.summary().attempted,4);assert.ok(h.summary().expanded<=256);assert.equal(h.choose(fresh(),menu,7),null);s.turnNumber++;h.choose(s,menu,0);assert.equal(h.summary().attempted,5);});
test('hidden identities and real RNG cannot affect live recommendation',()=>{const a=fresh(),b=fresh(),ha=session(),hb=session(),ma=legal(a),mb=legal(b),trap=x=>new Proxy(x,{get(t,k){if(k==='uid'||k==='cardId')throw Error('private');return Reflect.get(t,k);}});for(const q of Object.values(b.sides)){q.deck=q.deck.reverse().map(trap);q.prizes=q.prizes.reverse().map(trap);}b.sides.player.hand=b.sides.player.hand.reverse().map(trap);Object.defineProperty(b,'rngState',{get(){throw Error('rng');}});assert.deepEqual(ha.choose(a,ma,0),hb.choose(b,mb,0));assert.equal(ha.summary().selected,1);assert.equal(hb.summary().selected,1);});
test('UI overrides are confined to Classic Test Lab and mutually exclusive with shadow mode',()=>{
 const ui=fs.readFileSync(require.resolve(A+'tcgp-battle-ui'),'utf8'),U=require(A+'tcgp-battle-ui')._test;
 assert.match(ui,/let plannerTier=null,plannerSession=null/);
 for(const tier of ['Beginner','Intermediate','Advanced','Expert'])for(const profile of ['standard','calibrated']){
  assert.equal(U.selectedTacticalProfile(false,tier,profile),null);
  assert.equal(U.selectedTacticalProfile(true,tier,profile),profile);
 }
 for(const tier of [null,'Off','invalid'])for(const profile of ['standard','calibrated'])assert.equal(U.selectedTacticalProfile(true,tier,profile),null);
 assert.match(ui,/const matchPolicy=classicMatchPolicy\(preferences.difficulty,sandboxMode,plannerTier,plannerProfile,shadowEnabled\);/);assert.match(ui,/initializeClassicPlanner\(root\?\.LuckyDexTCGPBattlePlanning,opponentCards,matchPolicy\)/);
 // Tournament tickets require guarded Classic entry; owned play additionally requires a verified preview or current saved state.
 // The ordinary preview must still require both sandboxMode and currentClassic.
 assert.match(ui,/function startTournamentRound\(state\)\{\s*if\(battleFormat!=='classic'\|\|!\['home','result'\]\.includes\(screen\)\)throw Error/);
 assert.match(ui,/if\(!sandboxMode&&state!==tournamentState&&state!==cupPreview\?\.state\)throw Error/);
 assert.match(ui,/const resuming=tournaments\.view\(state\)\.status==='in-match'/);
 assert.match(ui,/const ticket=resuming\?tournamentBridge\.resume\(state,classicOwnedRows\(\),saved,[^]*?\):tournamentBridge\.begin\(state,classicOwnedRows\(\)\);[^]*?tournamentTicket=ticket;tournamentState=ticket\.state;currentBattle=ticket\.battle;/);
 assert.match(ui,/function leaveTournamentBattle\(\)\{[^]*?if\(!persistTournamentProgress\(tournamentState,false,tournamentBridge\.journal\(tournamentTicket\)\)\)return false;\s*tournamentBridge\.pause\(tournamentState,tournamentTicket,currentBattle\);[^]*?tournamentTicket=null;return true;\s*\}/);
 assert.match(ui,/shadowSession=null;plannerSession=null;\s*try\{if\(!resuming\)root\.LuckyDexTCGPBattlePlanning\?\.trackBattle\(currentBattle,'opponent'\);/);assert.match(ui,/initializeClassicPlanner\(root.LuckyDexTCGPBattlePlanning,opponentCards,\{tier,profile:'calibrated'\}\)/);
 assert.match(ui,/const tacticalTier=currentBattle.format==='classic'\?classicLiveTier\(currentBattle\):/);
 assert.match(ui,/const experimental=currentBattle.format==='classic'&&plannerSession;/);
 assert.match(ui,/tacticalDifficulty:matchPolicy.tier,tacticalProfile:matchPolicy.profile/);
 assert.match(ui,/experimental&&!plannerSession.chooseAsync\?plannerSession.choose:undefined/);
 assert.match(ui,/classic-planner-tier'&&sandboxMode&&battleFormat==='classic'&&screen==='home'/);
 assert.match(ui,/classic-shadow-toggle'&&sandboxMode&&battleFormat==='classic'&&screen==='home'/);
 assert.match(ui,/plannerTier=btn.dataset.id===\x27Auto\x27\?null:btn.dataset.id;shadowEnabled=false/);
 assert.match(ui,/if\(shadowEnabled\)plannerTier=null/);
 assert.match(ui,/if\(plannerSession\)\{shadowSession=null;/);
 assert.equal((ui.match(/sandboxMode=false;plannerProfile='standard';plannerTier=null;plannerSession=null;shadowEnabled=false;shadowSession=null/g)||[]).length,2);
});
