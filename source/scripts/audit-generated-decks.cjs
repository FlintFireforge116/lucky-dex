#!/usr/bin/env node
'use strict';
// Observational, deterministic composition audit. Review flags are not battle win rates.
const C=require('../app/src/main/assets/tcg-classic-battle-data.js');
const B=require('../app/src/main/assets/tcg-classic-deck-builder.js');
const D=require('../app/src/main/assets/tcg-classic-decks.js');
const O=require('../app/src/main/assets/tcg-classic-opponents.js');
const S=require('../app/src/main/assets/tcg-deck-synergy.js');
const FULL=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
const nameKey=c=>String(c.name).replace(/[’]/g,"'").replace(/^Boss's Orders \([^)]*\)$/,"Boss's Orders").replace(/\s*δ\s*$/u,'').trim();
const ordered=x=>[...x].sort();
const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
function cases(seeds=[17,93]){
 const out=[];
 for(const t of B.THEMES)for(const style of ['competitive','random'])for(const seed of seeds)out.push({id:`all/${t.id}/${style}/${seed}`,mode:'player',scope:'all',theme:t.id,style,seed});
 for(const [focusCardId,theme,types] of [['sm9-160','any',['Water']],['sv4-123','poison',['Darkness']],['sv8-80','spread',['Psychic']],['sv8-45','energy-denial',['Water']],['swsh12-136','attack-copy',[]],['sv6-2','healing',['Grass']],['base1-4','any',['Fire']]])for(const style of ['competitive','random'])out.push({id:`anchor/${focusCardId}/${style}`,mode:'player',scope:'all',focusCardId,theme,style,types,seed:17});
 for(const [theme,type] of [['any','Water'],['poison','Darkness'],['spread','Psychic'],['energy-denial','Water'],['mill','Fire'],['hand-disruption','Lightning']])out.push({id:`cpu/${theme}/${type}`,mode:'cpu',scope:'all',theme,type,style:'random',seed:93});
 for(const [scope,sets,types] of [['vintage',['base1','base2','base3','base5','gym1','gym2'],['Water']],['modern',['sv8'],['Psychic']]])for(const style of ['competitive','random'])out.push({id:`${scope}/${style}`,mode:'player',scope,sets,types,theme:'any',style,seed:17});
 return out;
}
function auditOne(spec,result,rows){
 const base={case:spec,generated:!!result?.ok,...(result?.generationRecovery?{generationRecovery:result.generationRecovery}:{})};
 if(!result?.ok)return {...base,errors:[...(result?.errors||[result?.error||'No successful build'])]};
 const cards=result.cards||[],energy=result.energyTypes||[],report=result.selectionReport,counts=new Map(),issues=[],flags=[];
 const add=(code,detail,cardId)=>issues.push({code,detail,...(cardId?{cardId}:{})});
 const flag=(code,detail,cardId)=>flags.push({code,detail,...(cardId?{cardId}:{})});
 for(const id of cards)counts.set(id,(counts.get(id)||0)+1);
 const selected=[...counts].map(([id,quantity])=>{const c=C.cardById(id);return {id,quantity,name:c?.name||id,key:c?nameKey(c):id,set:c?.setId||'unknown',kind:c?.kind||'unknown'};});
 const legal=D.validateDraft(cards,rows,{requireFull:true});for(const e of legal.errors)add('illegal-deck',e);
 if(spec.focusCardId&&!counts.has(spec.focusCardId))add('missing-featured-print','Requested exact featured print absent',spec.focusCardId);
 if(spec.sets)for(const c of selected)if(!B.allowedInSetPool(C.cardById(c.id),spec.sets))add('outside-set-pool','Outside selected pool',c.id);
 const analysis=D.analyzeDeck(cards,energy);
 if(!analysis.energyValid)add('invalid-energy-zone','Invalid configured Energy Zone');
 if(analysis.missingEnergyTypes.length)flag('energy-profile-mismatch',analysis.missingEnergyTypes.join(', '));
 const allCards=cards.map(C.cardById).filter(Boolean),anchor=C.cardById(report?.anchorId||result.focusCardId),ctx=S.context(allCards,energy,spec.theme,anchor);
 // Recheck final eligibility separately from reported role labels.
 for(const c of selected){const card=C.cardById(c.id);if(card?.kind==='trainer'&&!report?.entries?.find(e=>e.cardId===c.id)?.reasons?.some(r=>r.role==='evolution')&&S.trainerScore(card,ctx)===-Infinity)flag('trainer-final-score-rejected','Shared Trainer eligibility rejects this final deck',c.id);}
 if(!report||report.schema!==1||report.kind!=='final-deck-evidence'||!Array.isArray(report.entries)||!Array.isArray(report.reviewIds))add('missing-evidence','Missing or invalid final selection report');
 else {
  const seen=new Set();
  if(JSON.stringify(report.energyTypes)!==JSON.stringify(energy))add('evidence-energy-mismatch','Report Energy differs from deck');
  if(report.anchorId&&!counts.has(report.anchorId))add('evidence-anchor-missing','Reported anchor absent',report.anchorId);
  for(const entry of report.entries){
   if(seen.has(entry.cardId)||counts.get(entry.cardId)!==entry.quantity)add('evidence-count-mismatch','Duplicate or incorrect evidence quantity',entry.cardId);seen.add(entry.cardId);
   if(!Array.isArray(entry.reasons)||!entry.reasons.length){add('evidence-no-reason','No selection reason',entry.cardId);continue;}
   for(const r of entry.reasons){if(!r.role||!Array.isArray(r.relatedIds)){add('evidence-invalid-reason','Malformed reason',entry.cardId);continue;}
    for(const id of r.relatedIds)if(id===entry.cardId||!counts.has(id))add('evidence-broken-link',`Invalid related card ${id}`,entry.cardId);
    if(['unsupported','missing-dependency','unclassified','compatible-attacker'].includes(r.role))flag(r.role,r.detail,entry.cardId);
   }
  }
  for(const id of counts.keys())if(!seen.has(id))add('evidence-omitted-print','Selected print absent from report',id);
  const expected=ordered(new Set(flags.filter(f=>['unsupported','missing-dependency','unclassified','compatible-attacker'].includes(f.code)).map(f=>f.cardId)));
  if(JSON.stringify(expected)!==JSON.stringify(ordered(new Set(report.reviewIds))))add('evidence-review-mismatch','Review IDs differ from flagged reasons');
 }
 // Independently verify specialist package presence, including CPU results with no plan.
 if(spec.theme==='spread'){const p=S.spreadReport(allCards,energy);if(!p.routes.some(r=>r.role==='seed')||p.missing.length)flag('incomplete-theme','No complete spread seed/payoff graph');}
 if(spec.theme==='energy-denial'&&!S.denialReport(allCards,energy).routes.some(r=>!r.specialOnly&&!r.restricted))flag('incomplete-theme','No unrestricted denial route');
 if(['mill','hand-disruption'].includes(spec.theme)&&!S.exhaustionReport(allCards,energy,spec.theme).attackRoutes.length)flag('incomplete-theme','No usable disruption attack');
 if(spec.theme==='attack-copy'&&(!anchor||!S.copyReport(allCards,anchor,energy).routes.length))flag('incomplete-theme','No compatible copy donors');
 if(['sleep','poison','burn','paralysis'].includes(spec.theme)&&!S.statusPressureSource(allCards,spec.theme))flag('status-source-review','No source confirmed by the shared status-pressure helper');
 const profile={pokemon:sum(selected.filter(c=>c.kind==='pokemon'),c=>c.quantity),trainer:sum(selected.filter(c=>c.kind==='trainer'),c=>c.quantity),energy:sum(selected.filter(c=>c.kind==='energy'),c=>c.quantity),basicPokemon:sum(selected.filter(c=>C.cardById(c.id)?.kind==='pokemon'&&C.cardById(c.id)?.stage==='Basic'),c=>c.quantity)};
 return {...base,anchorId:report?.anchorId||result.focusCardId||null,energy,profile,opening:B.openingBoardProfile(allCards),setup:B.deckSetupProfile(allCards),issues,flags,selected,reviewSlots:sum(selected.filter(c=>flags.some(f=>f.cardId===c.id)),c=>c.quantity),fingerprint:JSON.stringify([ordered(cards),ordered(energy)]),nameFingerprint:JSON.stringify([ordered(cards.map(id=>nameKey(C.cardById(id)||{name:id}))),ordered(energy)])};
}
function aggregate(results){
 const good=results.filter(r=>r.generated),counts=new Map(),names=new Map(),review=new Map(),bySet=new Map(),groups=new Map();
 for(const r of results){const k=`${r.case.mode}/${r.case.style}/${r.case.theme}`;let g=groups.get(k);if(!g)groups.set(k,g={attempts:0,generated:0,reviewSlots:0,hardIssues:0,prints:new Set(),names:new Set(),anchors:new Set()});g.attempts++;if(!r.generated)continue;g.generated++;g.reviewSlots+=r.reviewSlots;g.hardIssues+=r.issues.length;g.prints.add(r.fingerprint);g.names.add(r.nameFingerprint);if(r.anchorId)g.anchors.add(r.anchorId);
  const local=new Map();for(const c of r.selected){let p=counts.get(c.id);if(!p)counts.set(c.id,p={...c,quantity:0,decks:0});p.decks++;p.quantity+=c.quantity;let n=local.get(c.key);if(!n)local.set(c.key,n={name:c.key,kind:c.kind,quantity:0});n.quantity+=c.quantity;let s=bySet.get(c.set);if(!s)bySet.set(c.set,s={set:c.set,slots:0,prints:new Set()});s.slots+=c.quantity;s.prints.add(c.id);}
  for(const n of local.values()){let p=names.get(n.name);if(!p)names.set(n.name,p={...n,quantity:0,decks:0});p.quantity+=n.quantity;p.decks++;}
  const seen=new Set();for(const f of r.flags){const k=JSON.stringify([f.code,f.cardId||null]);if(seen.has(k))continue;seen.add(k);const p=review.get(k)||{code:f.code,cardId:f.cardId||null,name:C.cardById(f.cardId)?.name||null,decks:0,exampleCase:r.case.id,detail:f.detail};p.decks++;review.set(k,p);}
 }
 const rank=xs=>[...xs].sort((a,b)=>b.decks-a.decks||(b.quantity||0)-(a.quantity||0)||String(a.id||a.name||a.code).localeCompare(String(b.id||b.name||b.code)));
 return {attempts:results.length,generated:good.length,failed:results.length-good.length,hardIssueDecks:good.filter(r=>r.issues.length).length,reviewDecks:good.filter(r=>r.flags.length).length,reviewSlots:sum(good,r=>r.reviewSlots),totalSlots:sum(good,r=>sum(r.selected,c=>c.quantity)),setup:{earlySlots:sum(good,r=>r.setup?.earlySlots||0),reliableEarlySlots:sum(good,r=>r.setup?.reliableEarlySlots||0),draw: +sum(good,r=>r.setup?.draw||0).toFixed(2),basic: +sum(good,r=>r.setup?.basic||0).toFixed(2),evolved: +sum(good,r=>r.setup?.evolved||0).toFixed(2)},uniquePrintDecks:new Set(good.map(r=>r.fingerprint)).size,uniqueNameDecks:new Set(good.map(r=>r.nameFingerprint)).size,uniquePrints:counts.size,uniqueNames:names.size,setsRepresented:bySet.size,groups:Object.fromEntries([...groups].map(([k,g])=>[k,{...g,prints:g.prints.size,names:g.names.size,anchors:g.anchors.size}])),topTrainersByName:rank([...names.values()].filter(n=>n.kind==='trainer')).slice(0,30),topEnergyByName:rank([...names.values()].filter(n=>n.kind==='energy')).slice(0,30),topPrints:rank(counts.values()).slice(0,30),reviewQueue:rank(review.values()),setCoverage:[...bySet.values()].map(s=>({...s,prints:s.prints.size})).sort((a,b)=>b.slots-a.slots||a.set.localeCompare(b.set))};
}
function run(specs,{progress=()=>{}}={}){const results=[];for(const spec of specs){const rows=spec.sets?FULL.filter(r=>B.allowedInSetPool(C.cardById(r.gameplayId),spec.sets)):FULL;let r;try{const opts={theme:spec.theme,style:spec.style,randomSeed:spec.seed,sets:spec.sets,types:spec.types,focusCardId:spec.focusCardId};r=spec.mode==='cpu'?O.generate({seed:spec.seed,theme:spec.theme,type:spec.type,sets:spec.sets}):B.buildDeck(rows,opts);const a=auditOne(spec,r,rows);results.push(a);progress(a);}catch(e){const a={case:spec,generated:false,exception:true,errors:[String(e.stack||e)]};results.push(a);progress(a);}}return {schema:1,scope:'Seeded Classic composition sampling; not semantic certification or battle simulation. Frequencies are observations, not balance targets. Name diversity is a coarse measure: different cards of the same name may have different mechanics.',inventoryPrints:FULL.length,summary:aggregate(results),results};}
if(require.main===module){const args=process.argv.slice(2),specs=cases(args.includes('--quick')?[17]:[17,93]);const only=args.find(x=>x.startsWith('--case='))?.slice(7);const selected=only?specs.filter(c=>c.id.startsWith(only)):specs;if(!selected.length)throw Error('No matching audit cases');const report=run(selected,{progress:r=>console.error(`${r.case.id}: ${r.generated?'built, '+r.flags.length+' review flags':'FAILED '+r.errors.join('; ')}`)});process.stdout.write(JSON.stringify(report,null,2)+'\n');if(report.summary.hardIssueDecks||report.results.some(r=>r.exception))process.exitCode=1;}
module.exports={cases,auditOne,aggregate,run};
