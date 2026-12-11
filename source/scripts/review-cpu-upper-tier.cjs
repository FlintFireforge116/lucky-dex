#!/usr/bin/env node
'use strict';
// Offline only. Combine disjoint checkpoints of the same calibrated cohort.
// Trace statistics are descriptive opportunities, not proof of a bad move.
const fs=require('node:fs'),R=require('./benchmark-cpu-calibrated-preview.cjs'),B=require('./audit-cpu-tactics.cjs');
const sides=['player','opponent'];
const inc=(m,k)=>{m[k]=(m[k]||0)+1;};
const row=()=>({games:0,decisions:0,terminalChoices:0,attacks:0,passesWithAttack:0,passesByPath:{},terminalWithEvolution:0,terminalWithPsychicEmbrace:0,terminalWithLowDeck:0,attachmentActions:0,attachmentTargets:{},evolutions:0,psychicEmbraceLegalDecisions:0,terminalWithoutObservedAttachment:0,opening:{turns:0,attacks:0,passes:0,firstAttackTurns:{},noAttackGames:0,delayedExamples:[]},depths:{},paths:{},passExamples:[]});
const finished=g=>g.status==='finished'&&g.reason!=='turn-limit'&&['competitive','random','draw'].includes(g.winnerStyle);
function inspect(g,out){
 if(!Array.isArray(g.trace)||g.trace.length!==g.actions||!sides.includes(g.competitiveSide)||!g.coverage)throw Error('Missing or invalid decision trace: '+g.id);
 for(const side of sides){const label=side===g.competitiveSide?'higher':'lower',r=out[label],trace=g.trace.filter(t=>t.side===side),c=g.coverage[label];
  if(!c||trace.length!==c.decisions||trace.filter(t=>t.phase==='battle').length!==c.battleDecisions)throw Error('Trace/coverage mismatch: '+g.id);
  r.games++;const seenAttach=new Set(),ownTurns=new Set(),openingPasses=[];let firstAttack=null;
  for(const t of trace){if(t.phase!=='battle')continue;
   if(!Number.isSafeInteger(t.turn)||t.turn<1||typeof t.action!=='string'||typeof t.kind!=='string'||!['legalAttacks','legalEvolutions','legalPsychicEmbrace'].every(k=>Number.isSafeInteger(t[k])&&t[k]>=0)||!Number.isSafeInteger(t.board?.[side]?.deckCount)||t.board[side].deckCount<0)throw Error('Invalid public trace row: '+g.id);
   ownTurns.add(t.turn);r.decisions++;inc(r.paths,t.kind);if(t.kind==='planned'&&Number.isSafeInteger(t.depth))inc(r.depths,t.depth);
   if(t.legalPsychicEmbrace>0)r.psychicEmbraceLegalDecisions++;
   if(['attach','attachSpecial'].includes(t.action)){r.attachmentActions++;seenAttach.add(t.turn);inc(r.attachmentTargets,['active','bench'].includes(t.selection?.target)?t.selection.target:'other');}
   if(t.action==='evolve')r.evolutions++;
   if(t.action!=='attack'&&t.action!=='endTurn')continue;
   r.terminalChoices++;if(ownTurns.size<=3){r.opening.turns++;if(t.action==='attack')r.opening.attacks++;else r.opening.passes++;}if(firstAttack===null){if(t.action==='attack')firstAttack=ownTurns.size;else if(ownTurns.size<=3)openingPasses.push({turn:t.turn,kind:t.kind,legalAttacks:t.legalAttacks,active:t.board[side].active?.cardId??null});}if(!seenAttach.has(t.turn))r.terminalWithoutObservedAttachment++;
   if(t.legalEvolutions>0)r.terminalWithEvolution++;
   if(t.legalPsychicEmbrace>0)r.terminalWithPsychicEmbrace++;
   if(t.board[side].deckCount<=1)r.terminalWithLowDeck++;
   if(t.action==='attack')r.attacks++;
   else if(t.legalAttacks>0){r.passesWithAttack++;inc(r.passesByPath,t.kind);r.passExamples.push({id:g.id,turn:t.turn,side,kind:t.kind,depth:t.depth,active:t.board[side].active?.cardId??null,opponentActive:t.board[side==='player'?'opponent':'player']?.active?.cardId??null});}
  }
  if(firstAttack===null)r.opening.noAttackGames++;else inc(r.opening.firstAttackTurns,firstAttack);if(firstAttack===null||firstAttack>3)r.opening.delayedExamples.push({id:g.id,side,firstAttackTurn:firstAttack,openingPasses});
 }
 if(g.trace.some(t=>!sides.includes(t.side)))throw Error('Unknown trace side: '+g.id);
}
function review(checkpoints,settings={}){
 if(!Array.isArray(checkpoints)||!checkpoints.length)throw Error('At least one checkpoint required');
 const groups=R.matrix({...settings,pairs:['Advanced:Expert']}),expected=new Map(groups.flatMap(g=>g.tasks.map(t=>[t.fixture.id,t.fixture]))),ids=new Set(),games=[];
 let provenance;
 for(const c of checkpoints){const i=c?.identity;if(i?.schema!==1||typeof i.source!=='string'||!i.source||!i.runtime||!Number.isSafeInteger(i.maxActions)||i.maxActions<1||i.maxActions>1200||!Array.isArray(i.fixtures)||!i.fixtures.length||!Array.isArray(c.games))throw Error('Invalid checkpoint identity');
  const p={source:i.source,runtime:i.runtime,maxActions:i.maxActions};if(provenance&&JSON.stringify(p)!==JSON.stringify(provenance))throw Error('Incompatible checkpoint source/runtime/action cap');provenance=p;
  const local=new Set(i.fixtures);if(local.size!==i.fixtures.length||i.fixtures.some(id=>!expected.has(id)||ids.has(id)))throw Error('Unexpected or overlapping checkpoint fixture');for(const id of local)ids.add(id);
  if(c.games.some(g=>!local.has(g.id)||g.maxActions!==i.maxActions||g.competitiveSide!==expected.get(g.id).competitiveSide||g.firstSide!==expected.get(g.id).firstSide||g.seed!==expected.get(g.id).seed))throw Error('Checkpoint game not in declared fixture set or fixture metadata/action cap differs');games.push(...c.games);
 }
 const calibrated=R.report(groups,games),done=games.filter(finished),stats={higher:row(),lower:row()},byDeck={};
 for(const group of groups)byDeck[group.name]??={higher:row(),lower:row(),outcomes:{expertWins:0,advancedWins:0,draws:0}};
 const deckById=new Map(groups.flatMap(g=>g.tasks.map(t=>[t.fixture.id,g.name])));
 for(const g of done){inspect(g,stats);const deck=byDeck[deckById.get(g.id)];inspect(g,deck);deck.outcomes[g.winnerStyle==='competitive'?'expertWins':g.winnerStyle==='random'?'advancedWins':'draws']++;}
 return {schema:1,scope:'Calibrated Advanced vs Expert only. Completed game traces; incomplete fixtures are not strength evidence. Terminal choices are attack/endTurn selections, not inferred end states. Attachments count observed normal attachment actions, not acceleration or an unused legal opportunity. Available evolution/Embrace/attack and low deck counts are diagnostic flags, not mistakes. Opening tracks first three observed battle turns per side; attacks include non-damaging attacks. Host timing is not device latency.',provenance,complete:calibrated.complete,pair:calibrated.pairs.find(p=>p.pair==='Advanced:Expert'),planner:B.summarize(done).planner,resources:stats,byDeck,fixtures:games.map(g=>({id:g.id,status:g.status,reason:g.reason,winnerTier:g.winnerTier,winnerStyle:g.winnerStyle,turnNumber:g.turnNumber,actions:g.actions,planner:g.planner,coverage:g.coverage,observationFailures:g.observationFailures}))};
}
if(require.main===module){const args=process.argv.slice(2);if(!args.length||args.some(a=>a.startsWith('--')))throw Error('Usage: node scripts/review-cpu-upper-tier.cjs checkpoint1.json [checkpoint2.json ...]');console.log(JSON.stringify(review(args.map(f=>JSON.parse(fs.readFileSync(f,'utf8')))),null,2));}
module.exports={review,inspect};
