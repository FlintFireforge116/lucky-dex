#!/usr/bin/env node
'use strict';
// Read-only inventory: executable descriptor signatures are evidence of coverage,
// not a certification of every printed effect. No builder eligibility changes.
const C=require('../app/src/main/assets/tcg-classic-battle-data.js');
const S=require('../app/src/main/assets/tcg-deck-synergy.js');
const ROUTES=['resourceRoutes','retreatPressure','defensiveRoutes','spreadRoutes','denialRoutes','exhaustionRoutes','copyRoutes','teamSupportRoutes','mobilityRoutes','knockoutRoutes','selectionRoutes','modifierRoutes','tradeoffRoutes','preservationRoutes'];
const stable=o=>Object.fromEntries(Object.entries(o).sort(([a],[b])=>a.localeCompare(b)));
function inspect(cards=C.CARDS){
 const ids=new Set(),rows=[],sets={},handlers=new Map(),totals={catalogue:cards.length,eligible:0,excluded:0,pokemon:0,trainer:0,energy:0,withRoutes:0,withOwnerContract:0,withTargetContract:0,withBoardChecks:0,withTeamSupport:0,withMobility:0,withKnockout:0,withSelection:0,withModifier:0,withTradeoff:0,withPreservation:0,trainerWithoutRoles:0,nontrivialWithoutRoutes:0};
 for(const c of cards){
  if(!c.id||ids.has(c.id))throw Error('Missing or duplicate print ID: '+c.id);ids.add(c.id);
  if(!c.battleEnabled||c.deckEligible===false){totals.excluded++;continue;}
  const m=S.metadata(c),set=sets[c.setId]??={eligible:0,pokemon:0,trainer:0,energy:0,withRoutes:0,trainerWithoutRoles:0,nontrivialWithoutRoutes:0};
  totals.eligible++;set.eligible++;totals[c.kind]++;set[c.kind]++;
  const routeCounts=Object.fromEntries(ROUTES.map(k=>[k,m[k].length]));
  const hasRoute=Object.values(routeCounts).some(Boolean),signatures=new Set();
  function walk(e){if(!e||typeof e!=='object')return;if(e.type)signatures.add(e.type+(e.rule?':'+e.rule:''));for(const child of [e.effect,e.heads,e.tails,...(Array.isArray(e.effects)?e.effects:[])])walk(child);}
  walk(c.effect);for(const a of c.attacks||[])walk(a.effect);for(const a of c.abilities||[])walk(a.effect);
  const nontrivial=[...signatures].some(x=>!['noop'].includes(x));
  const gaps=[];
  if(hasRoute){totals.withRoutes++;set.withRoutes++;}
  if(m.ownerRequirement)totals.withOwnerContract++;
  if(m.trainerTargetRequirement)totals.withTargetContract++;
  if(m.boardRequirement)totals.withBoardChecks++;
  if(m.teamSupportRoutes.length)totals.withTeamSupport++;
  if(m.mobilityRoutes.length)totals.withMobility++;
  if(m.knockoutRoutes.length)totals.withKnockout++;
  if(m.selectionRoutes.length)totals.withSelection++;
  if(m.modifierRoutes.length)totals.withModifier++;
  if(m.tradeoffRoutes.length)totals.withTradeoff++;
  if(m.preservationRoutes.length)totals.withPreservation++;
  if(c.kind==='trainer'&&!m.roles.length&&!m.inflicts.length&&!m.payoffs.length&&!hasRoute){totals.trainerWithoutRoles++;set.trainerWithoutRoles++;gaps.push('trainer-no-recognised-role');}
  if(nontrivial&&!hasRoute&&c.kind!=='energy'){totals.nontrivialWithoutRoutes++;set.nontrivialWithoutRoutes++;gaps.push('nontrivial-no-specialist-route');}
  for(const signature of signatures){const h=handlers.get(signature)||{prints:0,printsWithAnyRoute:0,reviewExamples:[]};h.prints++;if(hasRoute)h.printsWithAnyRoute++;else if(h.reviewExamples.length<3)h.reviewExamples.push(c.id);handlers.set(signature,h);}
  rows.push({id:c.id,set:c.setId,kind:c.kind,name:c.name,stage:c.stage||null,roles:m.roles,inflicts:m.inflicts,payoffs:m.payoffs,traits:m.traits,attackCosts:m.attackCosts,ownerRequirement:m.ownerRequirement,trainerTargetRequirement:m.trainerTargetRequirement,requiredPartnerNames:m.requiredPartnerNames,requiredTrainerNames:m.requiredTrainerNames,requiredRecipientTraits:m.requiredRecipientTraits,requiredZoneTypes:m.requiredZoneTypes,routeCounts,metadata:m,signatures:[...signatures].sort(),gaps});
 }
 return {summary:{schema:1,scope:'battle-enabled deck-eligible Classic prints; heuristic review queue, not semantic certification',totals,sets:stable(sets),handlers:stable(Object.fromEntries(handlers))},rows};
}
if(require.main===module){const a=inspect();process.stdout.write(JSON.stringify(process.argv.includes('--cards')?a:a.summary,null,2)+'\n');}
module.exports={inspect};
