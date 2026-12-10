#!/usr/bin/env node
'use strict';
// Replay exact sampled deck lists with the same AI on both sides. No engine mutation/fallback.
const core=require('../app/src/main/assets/tcgp-battle-core.js');
const ai=require('../app/src/main/assets/tcgp-battle-ai.js');
const fs=require('node:fs');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js');
const styles=['competitive','random'],sides=['player','opponent'];
function pairDecks(snapshot){
 const groups=new Map();
 for(const row of snapshot.results){const c=row.case;if(c.mode!=='player'||!styles.includes(c.style))continue;
  const {id,style,...conditions}=c;const key=JSON.stringify(conditions);
  if(!groups.has(key))groups.set(key,{id:id.replace(`/${style}`,''),conditions});
  groups.get(key)[style]=row;
 }
 return [...groups.values()].map(p=>({...p,eligible:styles.every(s=>p[s]?.generated&&!p[s].issues?.length)}));
}
function deck(row){return row.selected.flatMap(c=>Array(c.quantity).fill(c.id)).sort();}
function fixtures(pair,seed){return sides.flatMap(competitiveSide=>sides.map(firstSide=>({id:`${pair.id}/${seed}/${competitiveSide}/${firstSide}`,competitiveSide,firstSide,seed})));}
function actingSide(state){return state.phase==='effectChoice'?state.choiceSide:state.phase==='promote'?state.promotionSide:state.phase==='setup'?state.setupSide:state.activeSide;}
function simulate(pair,fixture,{difficulty='Intermediate',maxActions=1200,maxTurnActions=100,engine=core,policy=ai}={}){
 const {competitiveSide,firstSide,seed}=fixture;const styleFor=side=>side===competitiveSide?'competitive':'random';
 const rows=Object.fromEntries(sides.map(side=>[side,pair[styleFor(side)]]));
 const metrics=Object.fromEntries(sides.map(side=>[side,{openingBoardSize:null,firstReadyOwnTurn:null,firstAttackOwnTurn:null,firstAnchorInPlayOwnTurn:null,firstAnchorAttackOwnTurn:null,attacks:0,basicDeploymentAttacks:0,trainerPlays:0,trainerPrintsPlayed:[],trainerPrintsNotPlayed:[],trainerPrintsSeenInHand:[],trainerPrintsSeenButNotPlayed:[],turns:0}]));
 let state,actions=0,turnActions=0,lastTurn=-1,status='error',error=null,actualFirstSide=null;
 try{
  state=engine.createBattle({format:'classic',playerDeck:deck(rows.player),opponentDeck:deck(rows.opponent),playerEnergyTypes:rows.player.energy,opponentEnergyTypes:rows.opponent.energy,firstSide,seed,manualPlayerSetup:false});actualFirstSide=state.firstSide;
  for(const side of sides){const b=state.sides[side];metrics[side].openingBoardSize=[b.active,...b.bench].filter(Boolean).length;if([b.active,...b.bench].some(p=>p?.cardId===rows[side].anchorId))metrics[side].firstAnchorInPlayOwnTurn=0;}
  while(state.phase!=='finished'){
   if(actions>=maxActions){status='action-cap';break;}
   if(lastTurn!==state.turnNumber){lastTurn=state.turnNumber;turnActions=0;}
   if(turnActions>=maxTurnActions){status='turn-action-cap';break;}
   for(const side of sides){const b=state.sides[side],m=metrics[side];if(m.firstAnchorInPlayOwnTurn===null&&[b.active,...b.bench].some(p=>p?.cardId===rows[side].anchorId))m.firstAnchorInPlayOwnTurn=b.turnCount;for(const ref of b.hand)if(C.cardById(ref.cardId)?.kind==='trainer'&&!m.trainerPrintsSeenInHand.includes(ref.cardId))m.trainerPrintsSeenInHand.push(ref.cardId);}
   const side=actingSide(state);if(!sides.includes(side))throw Error('Invalid acting side: '+side);
   const legal=engine.legalActions(state,side);const m=metrics[side],ownTurn=state.sides[side].turnCount;
   if(state.phase==='battle'&&m.firstReadyOwnTurn===null&&legal.some(a=>a.type==='attack'))m.firstReadyOwnTurn=ownTurn;
   const action=policy.chooseAction(state,side,difficulty,turnActions,legal);
   if(!action){status='no-ai-action';break;}
   // sameAction compares the engine's choice fields; applyAction also checks legality.
   if(!legal.some(a=>policy.sameAction(a,action)))throw Error('AI returned a non-legal action: '+JSON.stringify(action));
   engine.applyAction(state,side,action);actions++;turnActions++;

  }
  if(state.phase==='finished')status='finished';
 }catch(e){status='error';error=String(e.stack||e);}
 // Read the final committed log, not incremental deltas: coin rerolls can roll logs back.
 const ownTurns={player:0,opponent:0};
 for(const e of state?.log||[]){const m=metrics[e.side];if(!m)continue;
  if(e.type==='turn')ownTurns[e.side]++;
  if(e.type==='attack'){m.attacks++;const attack=C.cardById(e.cardId)?.attacks?.find(a=>a.name===e.attack);if(attack?.effect?.type==='benchFromDeck'&&attack.effect.filter?.kind==='pokemon'&&attack.effect.filter?.stage==='Basic')m.basicDeploymentAttacks++;if(m.firstAttackOwnTurn===null)m.firstAttackOwnTurn=ownTurns[e.side];if(e.cardId===rows[e.side].anchorId&&m.firstAnchorAttackOwnTurn===null)m.firstAnchorAttackOwnTurn=ownTurns[e.side];}
  if(e.type==='trainer'){m.trainerPlays++;if(!m.trainerPrintsPlayed.includes(e.cardId))m.trainerPrintsPlayed.push(e.cardId);}
 }
 for(const side of sides){const m=metrics[side],b=state?.sides?.[side];m.turns=b?.turnCount??0;m.prizesRemaining=b?.prizes?.length??null;if(b){if(m.firstAnchorInPlayOwnTurn===null&&[b.active,...b.bench].some(p=>p?.cardId===rows[side].anchorId))m.firstAnchorInPlayOwnTurn=b.turnCount;for(const ref of b.hand)if(C.cardById(ref.cardId)?.kind==='trainer'&&!m.trainerPrintsSeenInHand.includes(ref.cardId))m.trainerPrintsSeenInHand.push(ref.cardId);}m.trainerPrintsNotPlayed=rows[side].selected.filter(c=>C.cardById(c.id)?.kind==='trainer'&&!m.trainerPrintsPlayed.includes(c.id)).map(c=>c.id);m.trainerPrintsSeenButNotPlayed=m.trainerPrintsSeenInHand.filter(id=>!m.trainerPrintsPlayed.includes(id));}

 return {...fixture,pairId:pair.id,theme:pair.conditions.theme,difficulty,status,error,actualFirstSide,actualFirstStyle:actualFirstSide?styleFor(actualFirstSide):null,actions,turnNumber:state?.turnNumber??null,winner:status==='finished'?state.winner:null,winnerStyle:status==='finished'?(sides.includes(state.winner)?styleFor(state.winner):state.winner):null,reason:state?.reason??null,phase:state?.phase??null,metrics:Object.fromEntries(sides.map(s=>[styleFor(s),metrics[s]])),lastLogs:status==='finished'?undefined:state?.log.slice(-8)};
}
function summarize(games){const finished=games.filter(g=>g.status==='finished'),counts={};for(const g of games)counts[g.status]=(counts[g.status]||0)+1;const wins={competitive:0,random:0,draw:0};for(const g of finished)if(g.winnerStyle in wins)wins[g.winnerStyle]++;
 const metrics={};for(const style of styles){const boards=finished.map(g=>g.metrics[style].openingBoardSize).filter(Number.isFinite);metrics[style]={openingBoard:{observed:boards.length,withBackup:boards.filter(n=>n>=2).length,mean:boards.length?+(boards.reduce((a,b)=>a+b,0)/boards.length).toFixed(2):null}};for(const field of ['firstReadyOwnTurn','firstAttackOwnTurn','firstAnchorInPlayOwnTurn','firstAnchorAttackOwnTurn']){const values=finished.map(g=>g.metrics[style][field]).filter(v=>v!==null);metrics[style][field]={observed:values.length,denominator:finished.length,mean:values.length?+(values.reduce((a,b)=>a+b,0)/values.length).toFixed(2):null};}}
 const byTheme={};for(const g of games){const t=byTheme[g.theme]||={attempted:0,finished:0,competitive:0,random:0,draw:0};t.attempted++;if(g.status==='finished'){t.finished++;if(g.winnerStyle in wins)t[g.winnerStyle]++;}}
 return {attempted:games.length,finished:finished.length,statusCounts:counts,wins,byTheme,turnLimit:finished.filter(g=>g.reason==='turn-limit').length,actualFirstStyle:Object.fromEntries(styles.map(s=>[s,games.filter(g=>g.actualFirstStyle===s).length])),metrics};}
function run(snapshot,{seed=795,generationSeed=17,difficulty='Intermediate',prefix='all/',limit=Infinity,progress=()=>{},...bounds}={}){
 const candidates=pairDecks(snapshot).filter(p=>p.id.startsWith(prefix)&&p.conditions.seed===generationSeed).slice(0,limit),games=[];
 for(const pair of candidates)if(pair.eligible)for(const f of fixtures(pair,seed)){const g=simulate(pair,f,{difficulty,...bounds});games.push(g);progress(g);}
 return {schema:1,scope:'Matched snapshot decks; both sides use identical CPU difficulty. Four seat/starting-side combinations per pair. Seeded engine randomness, canonical sorted decks. Readiness is first observed legal attack, not energy alone; anchor metrics use exact print and own turn (0 if present immediately after automatic setup and first-turn initialization). Opening board size is observed after automatic setup and first-turn initialization, including special setup effects. Observed board/hand snapshots may include provisional reroll states; final log counts use committed events. Trainer prints not played are not necessarily drawn or useless; seen in hand only means observed between actions. Finished-only timing summaries exclude unresolved games. Engine turn-limit outcomes are separately counted.',settings:{seed,generationSeed,difficulty,prefix,maxActions:bounds.maxActions??1200,maxTurnActions:bounds.maxTurnActions??100},pairs:candidates.map(p=>({id:p.id,eligible:p.eligible,anchors:Object.fromEntries(styles.map(s=>[s,p[s]?.anchorId??null]))})),summary:summarize(games),games};
}
if(require.main===module){const args=process.argv.slice(2);const get=(key,fallback)=>args.find(a=>a.startsWith(`--${key}=`))?.split('=').slice(1).join('=')??fallback;const snapshot=JSON.parse(fs.readFileSync(get('snapshot',require.resolve('../docs/CLASSIC_GENERATED_DECK_AUDIT.json')),'utf8'));const report=run(snapshot,{seed:Number(get('seed',795)),generationSeed:Number(get('generation-seed',17)),difficulty:get('difficulty','Intermediate'),prefix:get('prefix','all/'),limit:Number(get('limit',Infinity)),maxActions:Number(get('max-actions',1200)),maxTurnActions:Number(get('max-turn-actions',100)),progress:g=>console.error(`${g.id}: ${g.status} ${g.winnerStyle||''} (${g.actions} actions, turn ${g.turnNumber})`)});console.log(JSON.stringify(report,null,2));if(report.games.some(g=>g.status==='error')||!report.games.length)process.exitCode=1;}
module.exports={pairDecks,fixtures,simulate,summarize,run};
