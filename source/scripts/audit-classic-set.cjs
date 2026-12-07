#!/usr/bin/env node
'use strict';
/**
 * LuckyDex Classic expansion preflight. Run from Termux:
 *   cd ~/lucky-dex/source && node scripts/audit-classic-set.cjs --set dp2
 *   node scripts/audit-classic-set.cjs --set dp2 --smoke
 *   node scripts/audit-classic-set.cjs --all --no-cpu
 * The default set comes from source/data/classic-card-audit-contract.json.
 *
 * Distinguishes definite catalog/schema errors from printed-rule/UI decisions
 * which cannot be proven by catalog inspection or permissive attack smokes.
 */
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const CONTRACT=require('../data/classic-card-audit-contract.json');
const CPU_DIFFICULTIES=['Beginner','Intermediate','Advanced','Expert'];
const DEFAULT_TYPES=['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal'];
const ENERGY_CODES={G:'Grass',R:'Fire',W:'Water',L:'Lightning',P:'Psychic',F:'Fighting',D:'Darkness',M:'Metal',Y:'Fairy',C:'Colorless'};
const RE_PLAUSIBLE_PURE_DAMAGE=/^\s*(?:(?:this )?attack (?:does|is)|deal(?:s)? )?\d+\s*damage\.?\s*$/i;
const PLACEHOLDER=/special effect|not yet battle.enabled|battle use requires outcome verification|printed power or body remains gated|effect not implemented|under implementation review|battle entry gated|awaiting battle timing|todo\b|tbd\b/i;
const EFFECT_CHILDREN=['effect','heads','tails','then','else','onHeads','onTails','success','failure','before','after','trueEffect','falseEffect'];
const PATTERNS=Object.fromEntries(Object.entries(CONTRACT.riskPatterns).map(([k,v])=>[k,new RegExp(v,'i')]));
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const unique=x=>[...new Set(x)];
function walkEffects(v,callback,seen=new Set()){
 if(!v||typeof v!=='object'||seen.has(v))return;
 seen.add(v);
 if(Array.isArray(v)){v.forEach(x=>walkEffects(x,callback,seen));return;}
 if(typeof v.type==='string')callback(v);
 for(const [key,child] of Object.entries(v)){
  if(key==='filter'||key==='condition'||key==='sourceFilter'||key==='opponentFilter'||key==='damageRule')continue;
  if(EFFECT_CHILDREN.includes(key)||['effects','options','steps','branches','children'].includes(key))walkEffects(child,callback,seen);
 }
}
function parseCli(argv){
 const args={set:CONTRACT.defaultSetId||'dp2',all:false,cpu:true,cpuDifficulty:'Intermediate',smoke:false,strictSmoke:false,write:true,out:null,help:false};
 for(let i=0;i<argv.length;i++){
  const a=argv[i];
  if(a==='--set'){if(!argv[i+1])throw Error('--set needs a set id');args.set=argv[++i].toLowerCase();}
  else if(a==='--all')args.all=true;
  else if(a==='--difficulty'){const d=argv[++i];if(!CPU_DIFFICULTIES.includes(d))throw Error('--difficulty requires Beginner, Intermediate, Advanced or Expert');args.cpuDifficulty=d;}
  else if(a==='--cpu')args.cpu=true;
  else if(a==='--no-cpu')args.cpu=false;
  else if(a==='--smoke')args.smoke=true;
  else if(a==='--strict-smoke'){args.smoke=true;args.strictSmoke=true;}
  else if(a==='--no-smoke')args.smoke=false;
  else if(a==='--out'){if(!argv[i+1])throw Error('--out needs a path');args.out=argv[++i];}
  else if(a==='--no-write')args.write=false;
  else if(a==='--help'||a==='-h')args.help=true;
  else throw Error('Unknown flag: '+a);
 }
 if(args.all&&args.smoke)throw Error('Use --smoke with one --set (avoids thousands of unchecked fake-board scenarios)');
 if(args.all&&args.out)throw Error('Use --all without --out so each set gets an independent report path');
 return args;
}
function evidenceIndex(dir){
 const files=fs.existsSync(dir)?fs.readdirSync(dir).filter(x=>/\.test\.cjs$/.test(x)):[];
 const result=[];
 for(const filename of files){
  const content=fs.readFileSync(path.join(dir,filename),'utf8');
  result.push({file:filename,content});
 }
 return result;
}
function gatherRisks(card){
 const text=[card.text,...(card.attacks||[]).map(a=>a.text),...(card.abilities||[]).map(a=>a.text)].filter(Boolean).join(' ');
 return Object.entries(PATTERNS).filter(([,rx])=>rx.test(text)).map(([name])=>name);
}
function findUnimplementedEffect(effect){
 const reasons=[];
 walkEffects(effect,node=>{if(node.type==='unsupported'||node.type==='partial')reasons.push(node.type);});
 return reasons;
}
function auditSet(setId, context){
 const {data,fx,opponents,core,testIndex=[],smoke=false,cpu=true,cpuDifficulty='Intermediate',engineText=''}=context;
 const cards=data.CARDS.filter(c=>String(c.setId||'').toLowerCase()===setId.toLowerCase());
 if(!cards.length)throw Error(`Unknown or empty Classic set "${setId}"`);
 const findings=[];
 const emit=(severity,rule,id,message)=>findings.push({severity,rule,cardId:id,message});
 const knownCards=data.CARDS;
 const knownNames=new Set(knownCards.map(c=>String(c.name||'').toLowerCase()));
 const setDef=context.setDefs?.[setId];
 const seen=new Set(),perCard=[];
 const counts={pokemon:0,trainer:0,energy:0,attacks:0,abilities:0,enabled:0,gated:0};
 const isFullSet=cards.every(c=>c.battleEnabled||(c.kind==='energy'&&c.basicEnergy&&c.deckEligible===false));
 // A set may distinguish its numbered release count from extra/secret
 // collector prints. Accept either documented total, but not an unrelated
 // count; older expansions use different conventions for these fields.
 const declaredSizes=[setDef?.cardCount,setDef?.printedTotal].map(Number).filter(n=>Number.isFinite(n)&&n>0);
 if(declaredSizes.length&&!declaredSizes.includes(cards.length))
  emit('error','C-AUDIT-001',null,`Registry has ${cards.length} prints; declared ${setDef.cardCount}${Number(setDef.printedTotal)>0&&Number(setDef.printedTotal)!==Number(setDef.cardCount)?' (alternate collector total '+setDef.printedTotal+')':''}.`);
 for(const c of cards){
  if(seen.has(c.id))emit('error','C-AUDIT-001',c.id,'Duplicate collector print ID.');
  seen.add(c.id);
  counts[c.kind]=(counts[c.kind]||0)+1;
  if(c.battleEnabled)counts.enabled++;else counts.gated++;
  const thisCard=[];
  const issue=(severity,rule,message)=>{emit(severity,rule,c.id,message);thisCard.push({severity,rule,message});};
  if(!c.id||!c.name)issue('error','C-AUDIT-001','Missing card identity.');
  if(!c.setId||String(c.setId).toLowerCase()!==setId.toLowerCase())issue('error','C-AUDIT-001','Set ID does not match requested set.');
  if(data.cardById(c.id)!==c)issue('error','C-AUDIT-001','Main battle registry cannot resolve this exact card object.');
  if(c.battleEnabled&&c.support?.status==='PARTIAL')issue('error','C-AUDIT-001','Enabled card is still marked PARTIAL.');
  if(!c.battleEnabled&&c.support?.status==='FULL'&&!(c.kind==='energy'&&c.basicEnergy&&c.deckEligible===false))issue('error','C-AUDIT-001','Gated card is marked FULL.');
  if(c.battleEnabled&&c.support&&Array.isArray(c.support.reasons)&&c.support.reasons.length)issue('warning','C-AUDIT-001','Enabled card retains unaddressed support reasons.');
  if(c.battleEnabled&&c.deckEligible===false&&c.kind==='pokemon'&&!c.labDummy)issue('warning','C-AUDIT-001','Enabled Pokémon is excluded from deck building; verify intentional.');
  const abilityList=[...(c.abilities||[]),...(c.ability?[c.ability]:[])];
  const effects=[];
  if(c.kind==='pokemon'){
   counts.attacks+=(c.attacks||[]).length;counts.abilities+=abilityList.length;
   if(!['Basic','Stage 1','Stage 2','Level-Up','Baby','Restored','BREAK','VSTAR','VMAX','LEGEND','V-UNION'].includes(c.stage))issue('warning','C-AUDIT-003',`Unexpected Pokémon stage: ${c.stage}`);
   if(!Number.isFinite(Number(c.hp))||Number(c.hp)<=0)issue('error','C-AUDIT-003','Pokémon HP is missing or invalid.');
   if(!Array.isArray(c.types)||!c.types.length)issue('warning','C-AUDIT-003','Pokémon has no attack/identity type.');
   if(!['Basic','Baby','LEGEND','V-UNION'].includes(c.stage)&&!c.evolvesFrom&&!c.levelUpFrom)issue('warning','C-AUDIT-003','Evolution is missing evolvesFrom/levelUpFrom.');
   if(c.evolvesFrom&&!knownNames.has(String(c.evolvesFrom).toLowerCase())&&!((c.id==='dp3-33'||c.id==='dp5-42')&&['Burmy Plant Cloak','Burmy Sandy Cloak','Burmy Trash Cloak'].every(n=>knownNames.has(n.toLowerCase()))))issue('warning','C-AUDIT-003',`Evolution parent "${c.evolvesFrom}" is absent by exact name from the full catalog; verify alternate spelling or Fossil support.`);
   if(c.stage==='Level-Up'&&!c.levelUpFrom&&!c.evolvesFrom)issue('warning','C-AUDIT-003','Level-Up Pokémon has no prerequisite identity.');
   if(c.battleEnabled&&!Array.isArray(c.attacks))issue('error','C-AUDIT-002','Enabled Pokémon has no attacks array.');
   for(const [i,a] of (c.attacks||[]).entries()){
    if(!a.name)issue('error','C-AUDIT-002',`Attack ${i+1} has no name.`);
    if(a.cost===undefined||a.cost===null)issue('warning','C-AUDIT-003',`Attack ${a.name||i} has no Energy cost field.`);
    if(typeof a.cost==='string')for(const code of a.cost)if(!ENERGY_CODES[code])issue('warning','C-AUDIT-003',`Attack ${a.name} has unknown Energy cost code ${code}.`);
    if(c.battleEnabled&&PLACEHOLDER.test(String(a.text||'')))issue('error','C-AUDIT-002',`Attack ${a.name} still has placeholder printed text.`);
    if(c.battleEnabled&&!a.effect)issue('error','C-AUDIT-002',`Attack ${a.name} has no effect object.`);
    effects.push({label:`attack ${a.name||i}`,value:a.effect,printed:a.text,attack:a});
   }
   for(const [i,a] of abilityList.entries()){
    if(!a.name)issue('warning','C-AUDIT-002',`Ability ${i+1} is unnamed.`);
    if(c.battleEnabled&&PLACEHOLDER.test(String(a.text||'')))issue('error','C-AUDIT-002',`Ability ${a.name||i} still has a gated placeholder.`);
    if(c.battleEnabled&&!a.effect)issue('error','C-AUDIT-002',`Ability ${a.name||i} is missing an effect object.`);
    effects.push({label:`ability ${a.name||i}`,value:a.effect,printed:a.text,ability:true});
   }
   if(c.battleEnabled&&!isObj(c.deckMeta))issue('warning','C-AUDIT-003','No deckMeta object: autobuilder synergy/energy cues cannot be inspected.');
   if(c.battleEnabled&&isObj(c.deckMeta)){
    for(const field of ['roles','synergy','energyTypes','preferredPartners'])if(c.deckMeta[field]!==undefined&&!Array.isArray(c.deckMeta[field]))issue('warning','C-AUDIT-003',`deckMeta.${field} should be an array.`);
    for(const type of c.deckMeta.energyTypes||[])if(!DEFAULT_TYPES.includes(type)&&!['Colorless','Fairy'].includes(type))issue('warning','C-AUDIT-003',`Unknown deckMeta Energy type: ${type}.`);
    const required=unique((c.attacks||[]).filter(a=>typeof a.cost==='string').flatMap(a=>[...a.cost].map(code=>ENERGY_CODES[code]).filter(t=>t&&t!=='Colorless')));
    if(required.length&&Array.isArray(c.deckMeta.energyTypes)&&!required.some(type=>c.deckMeta.energyTypes.includes(type)))issue('warning','C-AUDIT-003',`Printed attack costs ${required.join('/')} have no overlap with deckMeta.energyTypes; check autobuilder resource plan.`);
   }
  }else if(c.kind==='trainer'||c.kind==='energy'){
   // Technical Machines have an actual printed attack, even though the
   // physical print is a Trainer. Count it as part of the move inventory.
   counts.attacks+=(c.attacks||[]).length;
   effects.push({label:'card effect',value:c.effect,printed:c.text});
   if(c.battleEnabled&&c.kind==='trainer'&&PLACEHOLDER.test(String(c.text||'')))issue('error','C-AUDIT-002','Trainer still has placeholder printed text.');
  }else issue('warning','C-AUDIT-001',`Unexpected card kind: ${c.kind}.`);
  const nodes=[],rules=[];
  for(const e of effects){
   if(c.battleEnabled&&e.value!==undefined){
    const schema=fx.validateEffect(e.value);
    for(const msg of schema)issue('error','C-AUDIT-002',`${e.label}: ${msg}`);
    for(const reason of findUnimplementedEffect(e.value))issue('error','C-AUDIT-002',`${e.label}: explicit incomplete effect ${reason}.`);
   }
   walkEffects(e.value,node=>{
    nodes.push(node.type);
    if(['neoRule','lentalRule','gymRule'].includes(node.type)&&node.rule){rules.push(node.rule);
      // The shared engine frequently dispatches on the suffix after set/card prefix.
      // This is a *review* if no literal appears, not a proof of missing support.
      const tail=node.rule.split(':').at(-1);
      const number=node.rule.split(':')[1];
      const variants=[node.rule,`'${number}:${tail}'`,`"${number}:${tail}"`,`rule==='${tail}'`,`rule==="${tail}"`];
      if(engineText&&!variants.some(v=>engineText.includes(v))&&!engineText.includes(`'${setId}-${number}'`))issue('review','C-AUDIT-002',`${e.label}: custom rule ${node.rule} has no obvious source literal; inspect dispatcher.`);
    }
   });
   if(c.battleEnabled&&e.value?.type==='noop'){
    const printed=String(e.printed||'').trim();
    if(e.ability&&printed)issue('review','C-AUDIT-002',`${e.label}: no-op effect; verify separately implemented passive/continuous rule.`);
    else if(e.attack&&printed&&!RE_PLAUSIBLE_PURE_DAMAGE.test(printed)&&/(?:\b(?:may|flip|damage|draw|discard|attach|shuffle|search|poison|sleep|switch|heal|return|choose|look)\b)/i.test(printed))issue('review','C-AUDIT-002',`${e.label}: no-op effect despite conditional printed text; verify custom attack resolver.`);
    else if(c.kind==='trainer')issue('review','C-AUDIT-002',`${e.label}: no-op Trainer/Stadium effect; verify shared continuous rule.`);
   }
  }
  const risks=gatherRisks(c);
  const idPattern=new RegExp(`\\b${String(c.id).replace(/[^a-zA-Z0-9-]/g,'')}(?![0-9])`);
  const evidence=testIndex.filter(file=>idPattern.test(file.content)).map(file=>file.file);
  perCard.push({id:c.id,name:c.name,kind:c.kind,battleEnabled:!!c.battleEnabled,attackCount:(c.attacks||[]).length,abilityCount:abilityList.length,riskTags:risks,effectTypes:unique(nodes),customRules:unique(rules),testFilesMentioningId:evidence,findings:thisCard});
 }
 const duplicateIds=knownCards.reduce((acc,c)=>{acc.set(c.id,(acc.get(c.id)||0)+1);return acc;},new Map());
 for(const id of seen)if(duplicateIds.get(id)!==1)emit('error','C-AUDIT-001',id,'Globally ambiguous card ID (more than one registry entry).');
 let cpuResult=null;
 if(cpu){
  cpuResult={difficulty:cpuDifficulty,attempted:0,valid:0,skipped:[],failures:[]};
  for(const type of DEFAULT_TYPES)for(const seed of [3,17]){
   cpuResult.attempted++;
   try{
    const build=opponents.generate({sets:[setId],type,seed,difficulty:cpuDifficulty});
    const problems=!build?.ok?[String(build?.error||build?.reason||'builder did not return a deck')]:[];
    if(build?.ok){if(build.deckDifficulty!==cpuDifficulty)problems.push(`Expected ${cpuDifficulty}, got ${build.deckDifficulty}`);if(build.cards?.length!==30)problems.push(`Expected 30 cards, got ${build.cards?.length}`);const validation=data.validateDeck(build.cards);if(validation?.errors?.length)problems.push(...validation.errors.map(String));}
    if(problems.length){
      const supported=cards.some(c=>c.kind==='pokemon'&&c.battleEnabled&&c.deckEligible!==false&&(c.types||[]).includes(type));
      if(!build?.ok&&!supported)cpuResult.skipped.push({type,seed,reason:'No '+type+' Pokémon in this set'});
      else cpuResult.failures.push({type,seed,problems});
    }else cpuResult.valid++;
   }catch(error){cpuResult.failures.push({type,seed,problems:[String(error.message||error)]});}
  }
  for(const f of cpuResult.failures)emit(isFullSet?'error':'review','C-AUDIT-005',null,`CPU ${cpuDifficulty} ${f.type} seed ${f.seed}: ${f.problems.join('; ')}`);
 }
 let smokeResult=null;
 if(smoke&&core)smokeResult=runSmokes(cards,{data,core,opponents});
 if(smokeResult)for(const f of smokeResult.failures)emit('review','C-AUDIT-007',f.cardId,`${f.action}: ${f.reason}`);
 const summary={setId,setName:setDef?.name||null,total:cards.length,declared:declaredSizes.includes(cards.length)?cards.length:(setDef?.cardCount??null),counts,risks:Object.fromEntries(Object.keys(PATTERNS).map(k=>[k,perCard.filter(c=>c.riskTags.includes(k)).length])),withStaticTestMentions:perCard.filter(c=>c.testFilesMentioningId.length).length,errors:findings.filter(f=>f.severity==='error').length,warnings:findings.filter(f=>f.severity==='warning').length,reviewFlags:findings.filter(f=>f.severity==='review').length};
 return {schemaVersion:1,contract:CONTRACT.sourceOfTruth,scope:'Static preflight + optional synthetic execution, not printed correctness or Android certification',summary,findings,cardLedger:perCard,cpu:cpuResult,smoke:smokeResult};
}
function runSmokes(cards,{data,core,opponents}){
 // In a staged expansion, there may be too few enabled Basics to form a
 // self-contained 30-card loaner. Use an audited complete set to construct
 // the disposable board instead of silently skipping every new attack.
 let sample=opponents.generate({sets:[cards.every(c=>c.battleEnabled)?cards[0].setId:'dp2'],type:'Grass',seed:23});
 if(!sample?.ok)sample=opponents.generate({sets:['dp2'],type:'Grass',seed:23});
 if(!sample?.ok)return {attempted:0,executed:0,skipped:0,skippedDetails:[],failures:[{cardId:null,action:'setup',reason:'Could not build a legal loaner deck'}]};
 const baseTypes=cards.some(c=>(c.attacks||[]).some(a=>String(a.cost||'').includes('Y')))?[...DEFAULT_TYPES.filter(t=>t!=='Metal'),'Fairy']:DEFAULT_TYPES;
 const result={attempted:0,executed:0,skipped:0,skippedDetails:[],failures:[]};
 function scene(id,side){
  const s=core.createBattle({format:'classic',playerDeck:sample.cards,opponentDeck:sample.cards,seed:42,firstSide:side,playerEnergyTypes:baseTypes,opponentEnergyTypes:baseTypes});
  s.phase='battle';s.activeSide=side;s.turnNumber=10;
  for(const key of ['player','opponent']){
   const sb=s.sides[key];sb.turnCount=8;sb.bench=[];sb.hand=[];
   const p=core.makePokemonSlot(key===side?id:'dp1-17',3,key+'-active');
   p.energy={Grass:12,Fire:12,Water:12,Lightning:12,Psychic:12,Fighting:12,Darkness:12,Metal:12,Colorless:12,...(baseTypes.includes('Fairy')?{Fairy:12}:{})};sb.active=p;
   const b=core.makePokemonSlot('dp1-94',3,key+'-bench');b.benchSlot=0;b.energy={Water:2};sb.bench=[b];
  }
  return s;
 }
 for(const card of cards.filter(c=>c.battleEnabled&&(c.kind==='pokemon'||c.kind==='trainer'))){
  for(const side of ['player','opponent'])for(let ix=0;ix<(card.kind==='pokemon'?(card.attacks||[]).length:1);ix++){
   result.attempted++;
   const actionName=card.kind==='trainer'?'trainer':`attack ${card.attacks[ix]?.name||ix}`;
   try{
    const s=scene(card.kind==='pokemon'?card.id:'dp1-17',side);
    // Later SV promo reprints need the same synthetic prerequisites as their expansion source.
    const sourceCard=card.reprintOf?data.cardById(card.reprintOf):null;
    const fixtureCard=sourceCard&&(card.setId==='me2pt5'||card.setId==='mep'||/^tot202[234]$/.test(card.setId)||(card.setId==='svp'&&['sv10','zsv10pt5','rsv10pt5'].includes(sourceCard.setId)))?sourceCard:card;
    if(fixtureCard.kind==='trainer'){
      s.sides[side].hand=[{cardId:card.id,uid:'auditor-trainer'}];
      if(card.id==='base5-76')s.sides[side].hand.push({cardId:'base5-50',uid:'audit-imposter-payment'});
      if(['base5-16','base5-72'].includes(card.id))s.sides[side==='player'?'opponent':'player'].hand.push({cardId:'base5-73',uid:'audit-sneak-trainer'});
      if(card.id==='base5-77'){s.sides[side].discard.push({cardId:'base5-50',uid:'audit-garbage-pokemon'});s.sides[side].energyDiscard={Fire:2};}
      // Ultra Ball requires two other cards as payment, plus a searchable Pokémon.
      if(card.id==='me55-128'){const own=s.sides[side];own.hand.push({cardId:'me55-23',uid:'audit-me55-ball-pay1'},{cardId:'me55-24',uid:'audit-me55-ball-pay2'});own.deck.unshift({cardId:'me55-53',uid:'audit-me55-ball-target'});}
      // Healing Items are legal only when there is a damaged recipient.
      if(card.setId==='me3'){const own=s.sides[side];if(card.name==='Energy Swatter'){s.sides[side==='player'?'opponent':'player'].hand.push({cardId:'base1-98',uid:'audit-swatter-energy'});}if(card.name==='Lumiose Galette'){own.active.damage=20;}if(card.name==="Rosa's Encouragement"){own.active=core.makePokemonSlot('me3-6',3,'audit-rosa');own.energyDiscard={Grass:2};const foe=s.sides[side==='player'?'opponent':'player'];foe.prizes.pop();}if(card.name==='Jacinthe'){own.active=core.makePokemonSlot('me3-34',3,'audit-jacinthe');own.active.damage=60;}if(card.name==='Energy Recycler')own.energyDiscard={Fire:2};if(card.name==='Sacred Ash')own.discard.push({cardId:'me3-1',uid:'audit-sacred-ash-me3'});if(card.name==='Wondrous Patch'){own.bench[0]=({...core.makePokemonSlot('me3-30',3,'audit-wondrous-me3'),benchSlot:0});own.energyDiscard={Psychic:2};}if(card.name==='Tarragon')own.discard.push({cardId:'me3-37',uid:'audit-tarragon'});}
      if(card.setId==='me4'){const own=s.sides[side],foe=s.sides[side==='player'?'opponent':'player'];if(card.name==='Transformation Tome'){own.hand.push({cardId:'me4-83',uid:'audit-second-tome'});own.discard.push({cardId:'me4-5',uid:'audit-replace'});own.active=core.makePokemonSlot('me4-1',3,'audit-tome-active');}if(card.name==='Ange Floette')s.stadium={cardId:'me4-80',uid:'audit-prism',ownerSide:side};if(card.name==='Philippe'){own.active=core.makePokemonSlot('me4-59',3,'audit-philippe');own.energyDiscard={Metal:2};}if(card.name==='Special Red Card'){foe.prizes=foe.prizes.slice(0,3);foe.hand.push({cardId:'me4-1',uid:'audit-red-hand'});}if(card.name==='Energy Retrieval')own.energyDiscard={Water:2};if(card.name==='Jumbo Ice Cream'){own.active.damage=90;own.active.energy={Water:3};}if(card.name==='Tool Scrapper')foe.active.tool={cardId:'sv4-164',uid:'audit-me4-tool'};}
      if(fixtureCard.name==='Anthea & Concordia'){const own=s.sides[side];own.active=core.makePokemonSlot('me2pt5-155',3,'audit-n-active');own.benchLimit=8;own.bench=['me2pt5-33','me2pt5-137','me2pt5-51','sv9-105','me2pt5-154','sv8-57'].map((id,i)=>({...core.makePokemonSlot(id,3,'audit-n-'+i),benchSlot:i}));s.stadium={cardId:'sv7-131',uid:'audit-area-zero',ownerSide:side};}
      if(fixtureCard.name==='Canari'){s.sides[side].hand.push({cardId:'me2pt5-1',uid:'audit-canari-payment'});s.sides[side].deck.unshift({cardId:'me2pt5-55',uid:'audit-canari-target'});}
      if(fixtureCard.effect?.type==='heal'||(fixtureCard.setId==='sm35'&&fixtureCard.name==='Pokémon Breeder'))s.sides[side].active.damage=20;
      if(card.setId==='clv'){const own=s.sides[side];if(['clv-20','clv-30'].includes(card.id))own.hand.push({cardId:'clv-1',uid:'audit-clv-pay1'},{cardId:'clv-2',uid:'audit-clv-pay2'});if(card.id==='clv-25'){own.active=core.makePokemonSlot('clv-1',3,'audit-clv-basic');own.hand.push({cardId:'clv-3',uid:'audit-clv-evo'});}if(card.id==='clv-23')own.active.damage=20;if(card.id==='clv-28')own.discard.push({cardId:'clv-1',uid:'audit-clv-rod'});if(card.id==='clv-31')own.discard.push({cardId:'clv-18',uid:'audit-clv-seeker'});}
      if(card.setId==='clc'){const own=s.sides[side];if(['clc-20','clc-30'].includes(card.id))own.hand.push({cardId:'clc-1',uid:'audit-clc-pay1'},{cardId:'clc-2',uid:'audit-clc-pay2'});if(card.id==='clc-24'){own.active=core.makePokemonSlot('clc-1',3,'audit-clc-basic');own.hand.push({cardId:'clc-3',uid:'audit-clc-evo'});}if(card.id==='clc-27')own.discard.push({cardId:'clc-1',uid:'audit-clc-rod'});if(card.id==='clc-31')own.discard.push({cardId:'clc-18',uid:'audit-clc-seeker'});}
      if(card.setId==='clb'){const own=s.sides[side];if(['clb-20','clb-30'].includes(card.id))own.hand.push({cardId:'clb-1',uid:'audit-clb-pay1'},{cardId:'clb-2',uid:'audit-clb-pay2'});if(card.id==='clb-26'){own.active=core.makePokemonSlot('clb-1',3,'audit-clb-basic');own.hand.push({cardId:'clb-3',uid:'audit-clb-evo'});}if(card.id==='clb-28')own.discard.push({cardId:'clb-1',uid:'audit-clb-rod'});if(card.id==='clb-22')own.energyDiscard={Water:4};if(card.id==='clb-31')own.discard.push({cardId:'clb-18',uid:'audit-clb-seeker'});}
      if(card.id==='pop8-10'){const own=s.sides[side];own.bench[0]={...core.makePokemonSlot('pop8-12',3,'audit-pop8-chimchar'),benchSlot:0};own.hand.push({cardId:'dp1-56',uid:'audit-pop8-monferno'});}
      if(card.id==='np-26'){s.sides[side].active.damage=30;s.sides[side==='player'?'opponent':'player'].active.damage=20;}
      if(['np-27','np-36'].includes(card.id)){for(const who of ['player','opponent'])s.sides[who].active.tool={cardId:'sv4-164',uid:'audit-np-tidal-'+who};}
      // The autobuilder intentionally excludes orphan Fossils. Supply a
      // real recoverable Fossil in this disposable synthetic scene instead
      // of assuming a random loaner deck happens to contain one.
      if(fixtureCard.effect?.rule==='dp2:111:fossilExcavator'){
        const fossil=cards.find(c=>c.effect?.type==='playFossil'&&/Fossil/i.test(c.name||''))||data.cardById('dp5-89');
        if(fossil)s.sides[side].discard.push({cardId:fossil.id,uid:'auditor-fossil-target'});
      }
    }
    // Both reprinted search Items require an actual discard payment.
    if(fixtureCard.setId==='sv8pt5'&&['Earthen Vessel','Techno Radar'].includes(fixtureCard.name)){const own=s.sides[side];own.hand.push({cardId:'sv8pt5-1',uid:'audit-search-payment'});if(fixtureCard.name==='Techno Radar')own.deck.unshift({cardId:'sv8pt5-31',uid:'audit-future-target'});}
    if(fixtureCard.setId==='sv8pt5'&&fixtureCard.kind==='trainer'){
      const own=s.sides[side],enemy=s.sides[side==='player'?'opponent':'player'];
      const setSlot=(p,id)=>{p.cardId=id;p.stack=[id];};
      if(fixtureCard.name==='Briar')enemy.prizes=enemy.prizes.slice(0,2);
      if(fixtureCard.name==='Max Rod'){own.discard.push({cardId:'sv8pt5-1',uid:'audit-rod-pokemon'});own.energyDiscard={Water:2};}
      if(fixtureCard.name==='Treasure Tracker')own.deck.unshift({cardId:'sv8pt5-95',uid:'audit-treasure-tool'});
      if(fixtureCard.name==='Roto-Stick')own.deck.unshift({cardId:'sv8pt5-96',uid:'audit-roto-supporter'});
      if(fixtureCard.name==='Glass Trumpet'){setSlot(own.active,'sv7-128');setSlot(own.bench[0],'sv7-113');own.energyDiscard={Water:2};}
      if(fixtureCard.name==="Ogre's Mask"){setSlot(own.bench[0],'sv8pt5-12');own.discard.push({cardId:'sv8pt5-17',uid:'audit-ogre-mask'});}
      if(fixtureCard.name==="Professor Sada's Vitality"){setSlot(own.bench[0],'sv8pt5-65');own.energyDiscard={Psychic:1};}
      if(fixtureCard.name==='Atticus')enemy.active.conditions.poison=true;
      if(fixtureCard.name==='Giacomo')enemy.active.specialEnergy=[{cardId:'sv2-190',uid:'audit-giacomo-special'}];
      if(fixtureCard.name==='Mela'){own.lastKnockoutTurn=s.turnNumber-1;own.energyDiscard={Fire:1};}
      if(fixtureCard.name==='Ortega')enemy.hand.push({cardId:'sv3-1',uid:'audit-ortega-hand'});
    }
    if(card.id==='sm35-58')s.sides[side].active.damage=40;
    if(card.setId==='sm35'&&['sm35-68','sm35-68a'].includes(card.id)){s.sides[side].hand.push({cardId:'sm35-1',uid:'audit-sl-payment1'},{cardId:'sm35-4',uid:'audit-sl-payment2'});}
    if(card.setId==='pgo'){const own=s.sides[side],foe=s.sides[side==='player'?'opponent':'player'];if(card.id==='pgo-20'&&ix===1)foe.prizes=foe.prizes.slice(0,1);if(['pgo-58','pgo-77'].includes(card.id))own.prizes=own.prizes.slice(0,3);if(card.id==='pgo-33'&&ix===0)foe.bench[0]=Object.assign(core.makePokemonSlot('pgo-49',3,'audit-pgo-v'),{benchSlot:0});if(card.id==='pgo-18')own.hand.push({cardId:'base1-102',uid:'audit-pgo-water'});if(card.id==='pgo-69'){own.active=core.makePokemonSlot('pgo-61',3,'audit-pgo-candy');own.hand.push({cardId:'pgo-63',uid:'audit-pgo-stage2'});}if(card.id==='pgo-39'){own.bench[0]=core.makePokemonSlot('pgo-34',3,'audit-pgo-lunatone');own.bench[0].benchSlot=0;own.energyDiscard={Psychic:2};}if(card.id==='pgo-19')own.discard.push({cardId:'pgo-69',uid:'audit-pgo-item'});if(['pgo-51','pgo-52'].includes(card.id))own.bench[0].damage=40;if(card.id==='pgo-54')foe.hand.push({cardId:'pgo-1',uid:'audit-pgo-whiny'});}
    if(card.setId==='g1'){const own=s.sides[side],foe=s.sides[side==='player'?'opponent':'player'];if(card.id==='g1-64')own.hand.push({cardId:'g1-6',uid:'g1-maintenance1'},{cardId:'g1-8',uid:'g1-maintenance2'});if(card.id==='g1-68')own.active.damage=70;if(['g1-RC27','g1-62'].includes(card.id)){own.active=core.makePokemonSlot('g1-26',3,'g1-wally-pika');own.deck.unshift({cardId:'g1-27',uid:'g1-wally-raichu'});}if(card.id==='g1-65')own.discard.push({cardId:'g1-6',uid:'g1-revive-paras'});if(card.id==='g1-70')own.discard.push({cardId:'g1-6',uid:'g1-revitalizer-paras'},{cardId:'g1-8',uid:'g1-revitalizer-tangela'});if(card.id==='g1-59')own.energySupply=['Lightning','Lightning','Lightning','Lightning'];if(card.id==='g1-RC25')own.deck.unshift({cardId:'me6-86',uid:'g1-warble-target'});if(card.id==='g1-11'&&ix===0)own.energyDiscard={Fire:1};}
    if(card.setId==='me6'){const own=s.sides[side],foe=s.sides[side==='player'?'opponent':'player'];if(card.name==='Mega Golurk ex')own.hand=Array.from({length:8},(_,i)=>({cardId:'me6-1',uid:'golurk-audit-'+i}));if(card.name==='Electivire'&&ix===1)own.active.energy={Lightning:2,Fire:2};if(card.name==='Kecleon')own.hand.push({cardId:'me6-1',uid:'audit-kecleon-grass'},{cardId:'me6-29',uid:'audit-kecleon-water'});if(card.name==='Adventure Lantern')own.deck.unshift({cardId:'base1-98',uid:'audit-lantern-fire'},{cardId:'base1-100',uid:'audit-lantern-lightning'});if(card.name==='Tasty Rice Ball')own.active.damage=70;if(card.name==='Grisham'){own.active.damage=30;foe.active.damage=30;}if(card.name==='Surskit'&&ix===0)own.deck.unshift({cardId:'me6-2',uid:'audit-me6-surskit1'},{cardId:'me6-2',uid:'audit-me6-surskit2'});if(card.name==='Meowscarada ex')foe.bench[0].damage=20;if(card.name==='Sandshrew'){const evo=data.CARDS.find(c=>c.battleEnabled&&c.name==='Sandslash'&&c.evolvesFrom==='Sandshrew');if(evo)own.deck.unshift({cardId:evo.id,uid:'audit-me6-evolution'});}}
    if(card.id==='me4-9'&&ix===0)s.sides[side].bench[0].damage=40;
    if(fixtureCard.id==='sv8-59'){const own=s.sides[side];own.energyDiscard.Lightning=3;}
    if(['sv8-190','sv8pt5-143'].includes(fixtureCard.id)){const own=s.sides[side];own.hand.push({cardId:'sv8-45',uid:'audit-tyme-pokemon'});}
    if(fixtureCard.id==='sv8-96'&&ix===0){const own=s.sides[side];own.bench[0].cardId='sv8-116';own.bench[0].stack=['sv8-116'];own.bench[0].damage=30;}
    if(fixtureCard.id==='sv8-67'&&ix===1){s.sides[side].active.energy={Lightning:2,Colorless:1};}
    if(fixtureCard.setId==='sv8'&&fixtureCard.name==='Slaking ex'){const enemy=s.sides[side==='player'?'opponent':'player'];enemy.active=core.makePokemonSlot('sv8-42',3,'audit-ex');}
    if(fixtureCard.setId==='sv8'&&['Call Bell','Chill Teaser Toy'].includes(fixtureCard.name)){s.firstSide=side==='player'?'opponent':'player';s.sides[side].turnCount=1;s.turnNumber=2;if(fixtureCard.name==='Call Bell')s.sides[side].deck.unshift({cardId:'sv8-173',uid:'audit-supporter'});}
    // Type-specific healing must have a damaged, matching target.
    if(fixtureCard.setId==='sv8'&&["Clemont's Quick Wit",'Dragon Elixir'].includes(fixtureCard.name)){
      const own=s.sides[side],id=fixtureCard.name==='Dragon Elixir'?'sv8-136':'sv8-58';
      own.active.cardId=id;own.active.stack=[id];own.active.damage=20;
    }
    // Bellowing Thunder has an unbounded optional discard loop; use a legal finite payment fixture.
    if(fixtureCard.attacks?.[ix]?.effect?.rule==='sv5BellowingThunder')s.sides[side].active.energy={Lightning:2,Fighting:2};
    // Scramble Switch can move arbitrarily many Energy; use a finite realistic fixture.
    if(fixtureCard.name==='Scramble Switch')s.sides[side].active.energy={Fire:2,Water:1};
    // Lost Origin smoke fixtures supply the actual prerequisites instead of
    // interpreting an unavailable action on a blank board as missing support.
    if(fixtureCard.setId==='swsh11'){
      const own=s.sides[side],enemy=s.sides[side==='player'?'opponent':'player'];
      own.active.energy={Grass:3,Fire:3,Water:3,Lightning:3,Psychic:3,Fighting:3,Darkness:3,Metal:3,Colorless:3};
      own.lostZone=Array.from({length:10},(_,i)=>({cardId:'swsh11-1',uid:'audit-lost-'+i}));
      if(fixtureCard.kind==='trainer'){
        own.active.damage=30;
        own.active.cardId='swsh11-86';
        own.active.stack=['swsh11-86'];
        own.bench[0].cardId=fixtureCard.name==='Dark Patch'?'swsh11-114':'swsh11-92';
        own.bench[0].stack=[own.bench[0].cardId];
        own.discard.push({cardId:'swsh11-1',uid:'audit-discard-basic'});
        own.energyDiscard={Darkness:2};
        own.energySupply=['Darkness','Psychic','Fighting'];
        own.hand.push({cardId:'swsh11-1',uid:'audit-payment'});
        enemy.active.tool={cardId:'swsh11-165',uid:'audit-tool'};
      }
    }
    // Silver Tempest prerequisites: previous-turn attack chains, Radiant target,
    // and a real Serena discard/gust choice. These are disposable smoke boards.
    if(fixtureCard.setId==='swsh12'){
      const own=s.sides[side],enemy=s.sides[side==='player'?'opponent':'player'];
      own.active.energy={Grass:3,Fire:3,Water:3,Lightning:3,Psychic:3,Fighting:3,Darkness:3,Metal:3,Colorless:3};
      if(fixtureCard.id==='swsh12-85'||fixtureCard.id==='swsh12-116'){
        own.lastAttackTurn=s.turnNumber-2;
        own.lastAttackName=fixtureCard.id==='swsh12-85'?'Toge Dash':'Dede-Short';
        own.lastAttackCardId=fixtureCard.id==='swsh12-85'?'swsh12-127':'swsh12-85';
      }
      if(fixtureCard.id==='swsh12-133'){
        enemy.bench[0].cardId='swsh12-59';enemy.bench[0].stack=['swsh12-59'];
      }
      if(fixtureCard.name==='Serena'){
        own.hand.push({cardId:'swsh12-1',uid:'audit-serena-payment'});
        enemy.bench[0].cardId='swsh12-138';enemy.bench[0].stack=['swsh12-138'];
      }
    }
    // Crown Zenith: satisfy printed Trainer prerequisites using physical refs.
    if(fixtureCard.setId==='swsh12pt5'&&fixtureCard.kind==='trainer'){
      const own=s.sides[side],enemy=s.sides[side==='player'?'opponent':'player'];
      const hand=id=>own.hand.push({cardId:id,uid:'cz-hand-'+own.hand.length});
      const bench=id=>{own.bench[0].cardId=id;own.bench[0].stack=[id];};
      if(fixtureCard.id==='swsh12pt5-124')hand('neo1-111');
      if(fixtureCard.id==='swsh12pt5-135'){hand('swsh12pt5-1');enemy.active.tool={cardId:'swsh9-134',uid:'cz-tool'};}
      if(fixtureCard.id==='swsh12pt5-136')own.discard.push({cardId:'neo1-111',uid:'cz-water'});
      if(fixtureCard.id==='swsh12pt5-140'){own.lastKnockoutTurn=s.turnNumber-1;own.energyDiscard={Water:1};}
      if(fixtureCard.id==='swsh12pt5-141'){bench('swsh1-11');hand('swsh1-14');}
      if(fixtureCard.id==='swsh12pt5-146'){hand('swsh12pt5-1');hand('swsh12pt5-2');}
      if(fixtureCard.id==='swsh12pt5-147'){bench('swsh8-124');own.deck.unshift({cardId:'swsh8-244',uid:'cz-fusion'});}
      if(fixtureCard.id==='swsh12pt5-151')bench('swsh12pt5-18');
    }
    if(fixtureCard.setId==='sv2'&&fixtureCard.kind==='trainer'){
      const own=s.sides[side],enemy=s.sides[side==='player'?'opponent':'player'];
      if(fixtureCard.name==='Fighting Au Lait'){enemy.prizes=enemy.prizes.slice(0,2);own.active.damage=60;}
      if(fixtureCard.name==='Super Rod')own.discard.push({cardId:'sv2-1',uid:'audit-rod-recovery'});
      if(fixtureCard.name==='Dendra')own.hand.push({cardId:'sv2-1',uid:'audit-dendra-payment'});
      if(fixtureCard.name==='Giacomo')enemy.active.specialEnergy=[{cardId:'sv2-190',uid:'audit-giacomo-special'}];
      if(fixtureCard.name==='Saguaro')own.active.damage=60;
      if(fixtureCard.name==='Superior Energy Retrieval'){own.hand.push({cardId:'sv2-1',uid:'audit-superior-pay1'},{cardId:'sv2-4',uid:'audit-superior-pay2'});own.discard.push({cardId:'base1-102',uid:'audit-superior-water'});}
    }
    if(fixtureCard.id==='sv6-159'){const own=s.sides[side];own.bench[0].cardId='sv6-25';own.bench[0].stack=['sv6-25'];own.discard.push({cardId:'sv6-40',uid:'audit-ogre-mask'});}
    if(fixtureCard.id==='sv6-163')s.sides[side].hand.push(...[1,2,3].map(i=>({cardId:'sv6-1',uid:'audit-box-pay'+i})));
    if(card.id==='swshp-SWSH273'&&ix===0){s.firstSide=side==='player'?'opponent':'player';s.turnNumber=2;s.sides[side].turnCount=1;s.sides[s.firstSide].turnCount=1;}
    if(card.id==='swshp-SWSH129'&&ix===0)s.sides[side==='player'?'opponent':'player'].bench[0].damage=10;
    if(fixtureCard.id==='sv6-10'&&ix===0){s.firstSide=side==='player'?'opponent':'player';s.turnNumber=2;s.sides[side].turnCount=1;}
    if(fixtureCard.setId==='sv6'&&fixtureCard.name==='Lucian')s.sides[side==='player'?'opponent':'player'].hand.push({cardId:'sv6-1',uid:'audit-lucian-hand'});
    if(fixtureCard.setId==='sv6'&&fixtureCard.name==='Love Ball')s.sides[side].deck.unshift({cardId:'dp1-17',uid:'audit-love-ball-match'});
    if(fixtureCard.setId==='sv6'&&fixtureCard.name==='Perrin')s.sides[side].hand.push({cardId:'sv6-1',uid:'audit-perrin-pay'});
    if(fixtureCard.id==='sv6pt5-5')s.sides[side].hand.push({cardId:'base1-99',uid:'audit-power-shot'});
    if(fixtureCard.id==='sv6pt5-29')s.sides[side].sm10SupporterTurns={"Janine's Secret Art":s.turnNumber};
    if(fixtureCard.id==='sv6pt5-34')s.sides[side].sm10SupporterTurns={"Xerosic's Machinations":s.turnNumber};
    if(fixtureCard.setId==='sv6pt5'&&fixtureCard.name==="Janine's Secret Art"){const own=s.sides[side];own.active.cardId='sv6pt5-31';own.active.stack=['sv6pt5-31'];own.deck.unshift({cardId:'dp1-129',uid:'audit-janine-energy'});}
    if(fixtureCard.setId==='sv6pt5'&&fixtureCard.name==="Xerosic's Machinations")for(let i=0;i<6;i++)s.sides[side==='player'?'opponent':'player'].hand.push({cardId:'sv6pt5-1',uid:'audit-xerosic-'+i});
    if(fixtureCard.setId==='sv6pt5'&&fixtureCard.name==="Colress's Tenacity"){s.sides[side].deck.unshift({cardId:'sv6-149',uid:'audit-colress-stadium'},{cardId:'base1-98',uid:'audit-colress-energy'});}
    if(fixtureCard.id==='sv6pt5-25')s.sides[side].hand.push({cardId:'base1-97',uid:'audit-ursaluna-energy'});
    if(fixtureCard.setId==='sv6pt5'&&fixtureCard.name==='Pecharunt ex'){const own=s.sides[side];own.bench[0].cardId='sv6pt5-31';own.bench[0].stack=['sv6pt5-31'];s.sides[side==='player'?'opponent':'player'].prizesTaken=2;}
    if(fixtureCard.setId==='sv6pt5'&&fixtureCard.name==='Fezandipiti ex')s.sides[side].lastKnockoutTurn=s.turnNumber-1;
    if(fixtureCard.setId==='sv6pt5'&&fixtureCard.name==='Okidogi ex')s.sides[side].deck.unshift({cardId:'dp1-129',uid:'audit-okidogi-energy'});
    if(fixtureCard.id==='sv6pt5-61')s.sides[side].discard.push({cardId:'sv6pt5-1',uid:'audit-night-target'});
    if(fixtureCard.id==='sv6pt5-62')s.sides[side].active.damage=40;
    if(fixtureCard.id==='sv6pt5-72')s.sides[side].bench[0].damage=30;
    if(fixtureCard.id==='sv6-95')s.sides[side].bench[0].damage=30;
    if(fixtureCard.id==='sv6-72')s.sides[side].energyDiscard={Lightning:2};
    // Hassel and Unfair Stamp require a prior opponent-turn knockout.
    if(fixtureCard.setId==='sv6'&&['Hassel','Unfair Stamp'].includes(fixtureCard.name))s.sides[side].lastKnockoutTurn=s.turnNumber-1;
    if(fixtureCard.setId==='sv5'&&fixtureCard.name==='Salvatore'){const own=s.sides[side];own.active.cardId='sv5-3';own.active.stack=['sv5-3'];own.deck.unshift({cardId:'sv5-4',uid:'audit-salvatore-evolution'});}
    if(fixtureCard.setId==='sv4'&&fixtureCard.name==='Counter Catcher'){const foe=s.sides[side==='player'?'opponent':'player'];foe.prizes=foe.prizes.slice(0,Math.max(0,s.sides[side].prizes.length-1));}
    if(['sv4','sv6pt5'].includes(fixtureCard.setId)&&fixtureCard.name==='Earthen Vessel'){const own=s.sides[side];own.hand.push({cardId:'sv4-1',uid:'audit-vessel-pay'});own.deck.unshift({cardId:'base1-98',uid:'audit-vessel-energy'});}
    if(fixtureCard.id==='sv4-180'){const own=s.sides[side];own.hand.push({cardId:'sv4-1',uid:'audit-radar-pay'});own.deck.unshift({cardId:'sv4-70',uid:'audit-radar-future'});}
    if(fixtureCard.setId==='sv4'&&fixtureCard.name==='Mela'){const own=s.sides[side];own.lastKnockoutTurn=s.turnNumber-1;own.energyDiscard={Fire:1};}
    if(fixtureCard.setId==='sv4'&&fixtureCard.name==='Tulip'){s.sides[side].energyDiscard={Psychic:2};s.sides[side].discard.push({cardId:'sv4-72',uid:'audit-tulip-psychic'});}
    if(fixtureCard.setId==='sv4'&&fixtureCard.effect?.rule==='sv4Sada'){const own=s.sides[side];own.bench[0].cardId='sv4-86';own.bench[0].stack=['sv4-86'];own.energyDiscard={Psychic:1};}
    if(fixtureCard.id==='sv5-77'&&ix===0){const own=s.sides[side];own.bench[0].cardId='sv5-96';own.bench[0].stack=['sv5-96'];own.bench[0].damage=100;}
    if(fixtureCard.id==='sv5-13'&&ix===0){const enemy=s.sides[side==='player'?'opponent':'player'];enemy.bench[0].cardId='sv3pt5-6';enemy.bench[0].stack=['sv3pt5-6'];}
    if(fixtureCard.id==='sv7-24'&&ix===0){const enemy=s.sides[side==='player'?'opponent':'player'];enemy.hand.push({cardId:'sv7-2',uid:'audit-scorching-target'});}
    if(fixtureCard.setId==='sv7'&&fixtureCard.name==='Briar'){const foe=s.sides[side==='player'?'opponent':'player'];foe.prizes=foe.prizes.slice(0,2);}
    if(fixtureCard.id==='sv7-135'){const own=s.sides[side];own.active.cardId='sv7-128';own.active.stack=['sv7-128'];own.bench[0].cardId='sv7-113';own.bench[0].stack=['sv7-113'];own.energyDiscard={Water:2};}
    if(fixtureCard.setId==='sv7'&&fixtureCard.name==='Kofu')s.sides[side].hand.push({cardId:'sv7-2',uid:'audit-kofu-1'},{cardId:'sv7-4',uid:'audit-kofu-2'});
    if(fixtureCard.setId==='sv5'&&fixtureCard.name==="Morty's Conviction")s.sides[side].hand.push({cardId:'sv5-1',uid:'audit-morty-payment'});
    // Scream is legal only on the second player's opening turn.
    if(fixtureCard.setId==='sv6'&&fixtureCard.attacks?.[ix]?.name==='Scream'){s.firstSide=side==='player'?'opponent':'player';s.turnNumber=2;s.sides[side].turnCount=1;s.sides[s.firstSide].turnCount=1;}
    if(fixtureCard.setId==='sv6'&&fixtureCard.attacks?.[ix]?.name==='Piercing Gaze')s.sides[side==='player'?'opponent':'player'].hand.push({cardId:'sv6-1',uid:'audit-piercing-hand'});
    if(fixtureCard.setId==='sv5'&&fixtureCard.name=="Bianca's Devotion"){const own=s.sides[side];own.active.damage=data.cardById(own.active.cardId).hp-20;}
    if(fixtureCard.setId==='sv5'&&fixtureCard.name==='Eri'){const enemy=s.sides[side==='player'?'opponent':'player'];enemy.hand.push({cardId:'sv5-153',uid:'audit-eri-item'});}
    if(fixtureCard.setId==='sv5'&&fixtureCard.name==='Boxed Order'){s.sides[side].deck.unshift({cardId:'sv5-153',uid:'audit-boxed-item'});}
    if(fixtureCard.setId==='sv5'&&fixtureCard.name==='Lickitung'&&ix===0){const enemy=s.sides[side==='player'?'opponent':'player'];enemy.hand.push({cardId:'sv5-1',uid:'audit-tongue-basic'});}
    if(fixtureCard.setId==='sv5'&&fixtureCard.name==='Hand Trimmer'){const own=s.sides[side],enemy=s.sides[side==='player'?'opponent':'player'];for(let i=0;i<7;i++){own.hand.push({cardId:'sv5-1',uid:'audit-trim-own-'+i});enemy.hand.push({cardId:'sv5-2',uid:'audit-trim-foe-'+i});}}
    if(fixtureCard.setId==='sv5'&&fixtureCard.name==='Reuniclus'&&ix===0)s.sides[side].deck.unshift({cardId:'sv5-4',uid:'audit-summon-evolution'});
    if(fixtureCard.setId==='sv5'&&fixtureCard.name==='Sableye'&&ix===1)s.sides[side==='player'?'opponent':'player'].bench[0].damage=20;
    if(fixtureCard.setId==='sv5'&&fixtureCard.name==='Reboot Pod'){const own=s.sides[side];own.bench[0].cardId='sv5-61';own.bench[0].stack=['sv5-61'];own.energyDiscard={Lightning:1};}
    if(fixtureCard.setId==='sv5'&&fixtureCard.name==='Shiftry'&&ix===0){const enemy=s.sides[side==='player'?'opponent':'player'];enemy.benchLimit=5;for(let i=1;i<4;i++)enemy.bench.push({...core.makePokemonSlot('sv5-2',1,'audit-tornado-'+i),benchSlot:i});}
    if(fixtureCard.setId==='sv5'&&fixtureCard.name==='Raging Bolt ex'&&ix===1)s.sides[side].active.energy={Lightning:2,Fighting:2};
    if(fixtureCard.id==='sv4-74'&&ix===1)s.sides[side].active.energy={Psychic:3};
    // Erika requires an opposing hand card; supply a real eligible Basic for all artwork variants.
    if(fixtureCard.setId==='sv3pt5'&&fixtureCard.effect?.rule==='sv151Erika')s.sides[side==='player'?'opponent':'player'].hand.push({cardId:'sv3pt5-1',uid:'audit-erika-basic'});
    // Night Cyclone moves every attached unit; use a realistic paid attack fixture
    // rather than the default 108-energy stress board and 35-choice cap.
    if(fixtureCard.name==='Ortega'&&fixtureCard.setId==='sv3')s.sides[side==='player'?'opponent':'player'].hand.push({cardId:'sv3-1',uid:'audit-ortega-hand'});
    if(fixtureCard.id==='sv3-189'){const board=s.sides[side];board.lastKnockoutTurn=s.turnNumber-1;board.deck.unshift({cardId:'base1-98',uid:'audit-letter-energy'});}
    if(fixtureCard.id==='sv3-136'&&ix===1)s.sides[side].active.energy={Darkness:2,Colorless:1,Fire:1};
    if(fixtureCard.id==='rsv10pt5-85')s.sides[side==='player'?'opponent':'player'].active.tool={cardId:'zsv10pt5-79',uid:'audit-tool-scrapper'};
    if(fixtureCard.id==='rsv10pt5-172'){const own=s.sides[side];own.benchLimit=5;for(let i=own.bench.length;i<5;i++)own.bench.push({...core.makePokemonSlot('rsv10pt5-1',1,'audit-white-vforce-'+i),benchSlot:i});}
    if(fixtureCard.setId==='zsv10pt5'&&fixtureCard.kind==='pokemon'){
      const own=s.sides[side],enemy=s.sides[side==='player'?'opponent':'player'],name=fixtureCard.attacks?.[ix]?.name;
      if(name==='Cellular Evolution'||name==='Cellular Ascension'){own.bench[0].cardId='zsv10pt5-37';own.bench[0].stack=['zsv10pt5-37'];own.deck.unshift({cardId:'zsv10pt5-38',uid:'audit-bolt-evo'},{cardId:'zsv10pt5-39',uid:'audit-bolt-evo2'});}
      if(name==='V-Force'){own.benchLimit=5;for(let i=own.bench.length;i<5;i++)own.bench.push({...core.makePokemonSlot('zsv10pt5-1',1,'audit-vforce-'+i),benchSlot:i});}
      if(name==='Piercing Drill')enemy.bench[0].damage=10;
      if(name==='Abundant Harvest')own.energyDiscard={Fighting:1};
      if(fixtureCard.name==='Volcarona')own.hand.push({cardId:'base1-98',uid:'audit-torrid-fire'});
      if(name==='Dream Calling')own.deck.unshift({cardId:'zsv10pt5-82',uid:'audit-bolt-fennel'});
    }
    // Destined Rivals recovery/healing Items need a real eligible recipient.
    if(fixtureCard.setId==='sv10'&&fixtureCard.kind==='pokemon'){
      const own=s.sides[side],enemy=s.sides[side==='player'?'opponent':'player'],name=fixtureCard.attacks?.[ix]?.name;
      if(['Petal Blade Dance','Hydra Breath'].includes(name))for(let i=0;i<(name==='Hydra Breath'?6:2);i++)own.hand.push({cardId:'base1-99',uid:'audit-sv10-grass-'+i});
      if(name==='Thunder Raid'){enemy.bench[0].cardId='sv10-119';enemy.bench[0].stack=['sv10-119'];}
      if(name==='Dark Awakening'){own.bench[0].cardId='sv10-114';own.bench[0].stack=['sv10-114'];own.deck.unshift({cardId:'sv10-115',uid:'audit-sv10-evo'},{cardId:'sv10-116',uid:'audit-sv10-evo2'});}
      if(name==='Erasure Ball'){own.benchLimit=5;own.bench=[0,1,2].map(i=>({...core.makePokemonSlot('sv10-125',1,'audit-rocket-'+i),benchSlot:i,energy:{Darkness:1}}));}
      if(name==='Evil Incineration')own.active.specialEnergy=[{cardId:'sv10-182',uid:'audit-rocket-energy',provides:{Psychic:1,Darkness:1}}];
      if(name==='Rocket Mirror'){own.bench[0].cardId='sv10-125';own.bench[0].stack=['sv10-125'];own.bench[0].damage=20;}
      if(name==='Gemstone Mimicry'){enemy.active.cardId='sv6-130';enemy.active.stack=['sv6-130'];}
      if(name==='Hacking'){own.hand.push({cardId:'sv10-59',uid:'audit-hacking-pay'});enemy.hand.push({cardId:'sv10-59',uid:'audit-hacking-target'});}
    }
    if(fixtureCard.setId==='me2'){const own=s.sides[side];if(fixtureCard.name==='Blowtorch'){own.hand.push({cardId:'base1-98',uid:'audit-blowtorch-pay'});s.sides[side==='player'?'opponent':'player'].active.tool={cardId:'me1-166',uid:'audit-blowtorch-tool'};}if(fixtureCard.name==='Ceruledge')for(let i=0;i<4;i++)own.hand.push({cardId:'base1-98',uid:'audit-me2-fire-'+i});if(fixtureCard.name==='Meloetta'&&ix===0){own.bench[0].cardId='me2-39';own.bench[0].stack=['me2-39'];own.bench[0].damage=50;}if(fixtureCard.name==='Wondrous Patch'){own.bench[0].cardId='me2-39';own.bench[0].stack=['me2-39'];own.energyDiscard={Psychic:1};}}
    if(fixtureCard.setId==='me1'&&fixtureCard.kind==='trainer'){
      const own=s.sides[side];
      if(fixtureCard.name==='Pokémon Center Lady')own.active.damage=60;
      if(fixtureCard.name==='Strange Timepiece'){own.active=core.makePokemonSlot('me1-56',3,'audit-timepiece');own.active.stack=['me1-54','me1-55','me1-56'];}
      if(fixtureCard.name==="Wally's Compassion"){own.active=core.makePokemonSlot('me1-100',3,'audit-wally');own.active.damage=60;own.active.energy={Fire:1};}
      if(fixtureCard.name==="Acerola's Mischief")s.sides[side==='player'?'opponent':'player'].prizes=s.sides[side==='player'?'opponent':'player'].prizes.slice(0,2);
      if(fixtureCard.name==='Ultra Ball'){own.hand.push({cardId:'me1-1',uid:'audit-ultra-pay1'},{cardId:'me1-8',uid:'audit-ultra-pay2'});own.deck.unshift({cardId:'me1-22',uid:'audit-ultra-target'});}
      if(fixtureCard.name==='Rare Candy'){own.active=core.makePokemonSlot('me1-82',3,'audit-candy-basic');own.hand.push({cardId:'me1-84',uid:'audit-candy-evo'});}
    }
    if(fixtureCard.setId==='sv10'&&fixtureCard.kind==='trainer'){
      const own=s.sides[side];
      if(fixtureCard.name==="Team Rocket's Archer"){own.lastKnockoutTurn=s.turnNumber-1;own.lastKnockedOutCardIds=['sv10-125'];}
      if(fixtureCard.name==="Team Rocket's Giovanni"){own.active.cardId='sv10-125';own.active.stack=['sv10-125'];own.bench[0].cardId='sv10-123';own.bench[0].stack=['sv10-123'];}
      if(fixtureCard.id==='sv10-161')own.active.damage=30;
      if(fixtureCard.id==='sv10-172'){const enemy=s.sides[side==='player'?'opponent':'player'];enemy.hand.push({cardId:'sv10-2',uid:'audit-bother-hand'});enemy.prizes=[{cardId:'sv10-39',uid:'audit-bother-prize'}];}
      if(fixtureCard.id==='sv10-164')own.energyDiscard={Fire:2};
      if(fixtureCard.id==='sv10-168')own.discard.push({cardId:'sv10-19',uid:'audit-sacred-ash'});
    }
    if(fixtureCard.setId==='sv9'&&fixtureCard.name==="Iris's Fighting Spirit")s.sides[side].hand.push({cardId:'sv9-1',uid:'audit-iris-payment'});
    if(fixtureCard.setId==='sv9'&&fixtureCard.name==="N's Zoroark ex"){const own=s.sides[side];own.bench[0].cardId='sv9-97';own.bench[0].stack=['sv9-97'];own.hand.push({cardId:'sv9-1',uid:'audit-trade-payment'});}
    if(fixtureCard.setId==='sv9'&&fixtureCard.name==='Ruffian'){const enemy=s.sides[side==='player'?'opponent':'player'];enemy.active.tool={cardId:'sv9-148',uid:'audit-ruffian-tool'};enemy.active.specialEnergy=[{cardId:'sv9-159',uid:'audit-ruffian-energy',provides:{Colorless:1}}];}
    if(fixtureCard.id==='sv9-153'){const own=s.sides[side];own.bench[0].cardId='sv9-116';own.bench[0].stack=['sv9-116'];own.energyDiscard={Fire:1};}
    if(fixtureCard.id==='sv9-150')s.sides[side].energyDiscard={Lightning:2};
    if(fixtureCard.id==='sv9-158'){const own=s.sides[side];own.active.damage=30;own.active.energy={Fire:1};}
    if(fixtureCard.setId==='sv8pt5'&&fixtureCard.name==='Glaceon ex'&&ix===1)s.sides[side==='player'?'opponent':'player'].active.damage=60;
    if(fixtureCard.id==='sv8pt5-81'&&ix===1){const own=s.sides[side];own.lastAttackUid=own.active.uid;own.lastAttackName='Rollout';own.lastAttackTurn=s.turnNumber-2;own.lastAttackCardId=fixtureCard.id;}
    if(fixtureCard.id==='sv2-73'&&ix===1){const own=s.sides[side];own.lastAttackUid=own.active.uid;own.lastAttackName='Stun Needle';own.lastAttackTurn=s.turnNumber-2;own.lastAttackCardId=fixtureCard.id;}
    if(['sv1','sv4pt5'].includes(fixtureCard.setId)&&fixtureCard.kind==='trainer'){
      const own=s.sides[side],enemy=s.sides[side==='player'?'opponent':'player'];
      if(fixtureCard.name==='Picnic Basket'){own.active.damage=30;enemy.active.damage=20;}
      if(fixtureCard.name==='Atticus')enemy.active.conditions.poison=true;
      if(fixtureCard.name==='Clive')enemy.hand.push({cardId:'sv4pt5-82',uid:'audit-clive-supporter'});
      if(fixtureCard.name==='Rare Candy'){own.bench[0].cardId='sv1-13';own.bench[0].stack=['sv1-13'];own.hand.push({cardId:'sv1-15',uid:'sv-candy-stage2'});}
      if(fixtureCard.name==='Ultra Ball'){own.hand.push({cardId:'sv1-13',uid:'sv-ultra-1'},{cardId:'sv1-14',uid:'sv-ultra-2'});}
    }
    if(fixtureCard.setId==='swsh12pt5gg'){
      const own=s.sides[side],enemy=s.sides[side==='player'?'opponent':'player'];
      const hand=id=>own.hand.push({cardId:id,uid:'gg-hand-'+own.hand.length});
      if(fixtureCard.number==='GG01'){s.firstSide=side==='player'?'opponent':'player';own.turnCount=1;}
      if(fixtureCard.number==='GG57'){hand('swsh12pt5-159');hand('swsh12pt5-159');}
      if(fixtureCard.number==='GG58'){own.active.cardId='swsh12pt5gg-GG23';own.active.stack=[own.active.cardId];own.active.damage=20;}
      if(fixtureCard.number==='GG64'){own.active.cardId='swsh12pt5gg-GG38';own.active.stack=[own.active.cardId];own.energyDiscard={Water:2};own.discard.push({cardId:'neo1-111',uid:'gg-water'});}
      if(fixtureCard.number==='GG65'){own.lastKnockoutTurn=s.turnNumber-1;own.energyDiscard={Water:1};}
      if(fixtureCard.number==='GG66')enemy.prizes=enemy.prizes.slice(0,3);
      if(fixtureCard.number==='GG69')own.lostZone=Array.from({length:10},(_,i)=>({cardId:'swsh11-1',uid:'gg-lost-'+i}));
    }
    if(card.setId==='me5'){const own=s.sides[side],foe=s.sides[side==='player'?'opponent':'player'];if(card.name==='Mandibuzz')foe.active.specialEnergy=[{cardId:'me4-84',uid:'audit-me5-special',provides:{Water:1}}];if(card.name==='Rust Syndicate Grunt')own.lastKnockoutTurn=s.turnNumber-1;if(card.name==='Gwynn')own.hand.push({cardId:'me5-13',uid:'audit-gwynn-payment'});if(card.name==='Jett')foe.bench[0]={...core.makePokemonSlot('me5-27',3,'audit-jett-mega'),benchSlot:0};}
    if(card.setId==='base4'){
      const own=s.sides[side],enemy=s.sides[side==='player'?'opponent':'player'];
      if(card.id==='base4-43'&&ix===1)enemy.active.conditions.sleep=true;
      if(['base4-101','base4-103','base4-112'].includes(card.id))own.hand.push({cardId:'base4-87',uid:'audit-base4-pay1'},{cardId:'base4-87',uid:'audit-base4-pay2'});
      if(card.id==='base4-103')own.discard.push({cardId:'base4-118',uid:'audit-base4-bill'});
      if(card.id==='base4-105'){own.bench[0]={...core.makePokemonSlot('base4-69',3,'audit-base4-charmander'),benchSlot:0};own.hand.push({cardId:'base4-4',uid:'audit-base4-charizard'});}
      if(card.id==='base4-117')own.active.damage=40;
    }
    if(card.id==='mcd24-6'&&ix===0){const own=s.sides[side];own.bench[0]={...core.makePokemonSlot('swsh12-87',3,'audit-mcd-dreepy'),benchSlot:0};}
    if(card.setId==='swshp'&&card.attacks?.[ix]?.name==='Zen Shot'){const foe=s.sides[side==='player'?'opponent':'player'];foe.bench[0]={...core.makePokemonSlot('swsh7-28',3,'audit-zen-v'),benchSlot:0};}
    if(card.id==='mcd24-9'&&ix===0)s.sides[side==='player'?'opponent':'player'].bench[0].damage=10;
    if(card.id==='mcd18-9'&&ix===0)s.sides[side].deck.unshift(...['sm1-94','sm1-95','sm1-96'].map((cardId,i)=>({cardId,uid:'audit-mcd-dratini-'+i})));
    if(card.setId==='smp'){const own=s.sides[side],foe=s.sides[side==='player'?'opponent':'player'];if(["Moon's Eclipse-GX","Sun's Eclipse-GX"].includes(card.attacks?.[ix]?.name))foe.prizes=foe.prizes.slice(0,own.prizes.length-1);if(card.attacks?.[ix]?.name==='Sky-Scorching Light-GX'){own.prizes=own.prizes.slice(0,3);foe.prizes=foe.prizes.slice(0,3);}}
    if(card.setId==='smp'&&card.attacks?.[ix]?.name==='Dusk Shot'){const foe=s.sides[side==='player'?'opponent':'player'];foe.bench[0]={...core.makePokemonSlot('smp-SM16',3,'audit-dusk-gx'),benchSlot:0};}
    if(['smp-SM75','smp-SM91'].includes(card.id)&&ix===0)s.sides[side].energyDiscard={Water:1};
    if(card.id==='smp-SM16'&&ix===1)s.sides[side].deck.unshift({cardId:'base1-102',uid:'audit-smp-sol-burst-energy'});
    if(card.id==='smp-SM37'&&ix===1)s.sides[side].discard.push(...['sm1-9','sm1-10','sm1-11'].map((cardId,i)=>({cardId,uid:'audit-smp-hollow-hunt-'+i})));
    if(card.setId==='me55c'){
      const own=s.sides[side];
      if(card.id==='me55c-18')own.hand.push({cardId:'me55c-58',uid:'audit-misty-pay-1'},{cardId:'me55c-58',uid:'audit-misty-pay-2'});
      if(card.id==='me55c-89'&&ix===1)own.deck.unshift({cardId:'base1-102',uid:'audit-sol-burst-energy'});
      if(card.id==='me55c-106m')own.active.energy.Fairy=3;
    }
    if(card.effect?.openingOnly==='firstTicket'){
      s.phase='setup';s.setupSide='player';s.openingToss={stage:'choose'};
      const action=core.legalActions(s,'player').find(a=>a.type===(side==='player'?'setupTicket':'setupFlip'));
      if(!action)throw Error('First Ticket opening action unavailable');core.applyAction(s,'player',action);
      if(s.openingToss.stage!=='result'||s.firstSide!==side||!s.sides[side].discard.some(r=>r.cardId===card.id)||s.openingToss.heads!==null)throw Error('First Ticket opening resolution failed');
      result.executed++;continue;
    }
    if(card.effect?.setupOnly){s.phase='setup';s.setupSide=side;s.sides[side].active=null;const setup=core.legalActions(s,side).find(a=>a.type==='setupActive'&&a.cardId===card.id);if(!setup)throw Error('Setup-only card unavailable');core.applyAction(s,side,setup);if(s.sides[side].active?.cardId!==card.id)throw Error('Setup-only placement failed');result.executed++;continue;}
    if(card.setId==='dc1'){
      const own=s.sides[side],foe=s.sides[side==='player'?'opponent':'player'];
      if(['dc1-6','dc1-15'].includes(card.id)){const id=card.id==='dc1-6'?'dc1-7':'dc1-12';for(const board of [own,foe])board.bench=[0,1].map(i=>({...core.makePokemonSlot(id,3,board===own?'dc1-own-'+i:'dc1-foe-'+i),benchSlot:i}));}
      if(card.id==='dc1-25'){own.active=core.makePokemonSlot('dc1-7',3,'audit-aqua-active');own.energyDiscard={Water:1};}
      if(card.id==='dc1-29')own.discard.push({cardId:'dc1-12',uid:'audit-magma-discard'});
      if(card.id==='dc1-22')own.deck.unshift({cardId:'dc1-12',uid:'audit-magma-basic'});
      if(['dc1-26','dc1-30'].includes(card.id))own.hand.push({cardId:card.id==='dc1-26'?'dc1-7':'dc1-12',uid:'audit-grunt-pay'});
      if(['dc1-27','dc1-31'].includes(card.id))own.deck.unshift({cardId:card.id==='dc1-27'?'dc1-7':'dc1-12',uid:'audit-ball-basic'},{cardId:'base1-102',uid:'audit-ball-energy'});
    }
    if(/^swsh(?:10|11|12)tg$/.test(card.setId)){
      const own=s.sides[side];
      if(card.name==='Melony'){own.active=core.makePokemonSlot('swsh10tg-TG13',3,'audit-melony-v');own.energyDiscard={Water:2};}
      if(card.name==='Nessa'){own.discard.push({cardId:'swsh12tg-TG02',uid:'audit-nessa-water'});own.energyDiscard={Water:2};}
      if(card.name==='Raihan'){own.lastKnockoutTurn=s.turnNumber-1;own.energyDiscard={Water:2};}
      if(card.name==='Sordward & Shielbert')own.discard.push({cardId:'swsh12tg-TG23',uid:'audit-sordward-trainer'});
    }
    // Repeated Strike permits any number of discards; use a finite realistic
    // fixture rather than exhausting the chooser cap on 108 synthetic Energy.
    if(card.attacks?.[ix]?.effect?.rule==='swsh6RepeatedStrike'){
      s.sides[side].active.energy={Grass:2,Colorless:1};
      s.sides[side].bench[0].energy={Water:2};
    }
    if(card.id==='base5-47'&&ix===1)s.sides[side].deck.unshift({cardId:'base1-6',uid:'audit-rapid-evolution'});
    const actions=core.legalActions(s,side);
    const action=actions.find(a=>card.kind==='trainer'?a.type==='trainer'&&a.cardId===card.id:a.type==='attack'&&a.attackIndex===ix&&(!a.attackCardId||a.attackCardId===card.id));
    if(!action){result.skipped++;result.skippedDetails.push({cardId:card.id,side,action:actionName});continue;}
    core.applyAction(s,side,action);
    let n=0;
    while(s.phase==='effectChoice'&&n++<35){
      const choices=core.legalActions(s,s.choiceSide).filter(a=>a.type==='effectChoice');
      if(!choices.length)break;
      const rule=String(s.pendingChoice?.effect?.rule||'');
      const stage=s.pendingChoice?.effect?.stage;
      // A synthetic smoke chooser must finish multi-stage Energy transfers;
      // choosing the first 'Move another' option forever is not a game defect.
      const finishingEnergy=String(s.pendingChoice?.effect?.type||'')==='redistributeEnergy'&&
        s.pendingChoice?.effect?.phase==='continue';
      const choice=finishingEnergy?(choices.find(a=>Number(a.choiceOption)===1)||choices.at(-1)):
        stage==='foeRock'?(choices.find(a=>Number(a.choiceOption)===1)||choices.at(-1)):
        ((rule==='dp2:7:leafTornado'&&n>1)||(rule==='dp3:27:batonPass'&&stage==='move'&&n>2))?(choices.find(a=>a.choiceSkip)||choices[0]):
        (choices.find(a=>!a.choiceSkip)||choices[0]);
      core.applyAction(s,s.choiceSide,choice);
    }
    if(s.phase==='effectChoice')result.failures.push({cardId:card.id,action:actionName,reason:'Unresolved effectChoice after synthetic scenario (may lack required setup)'});
    else result.executed++;
   }catch(e){result.failures.push({cardId:card.id,action:actionName,reason:String(e.stack||e).split('\n')[0]});}
  }
 }
 return result;
}
function toMarkdown(report){
 const s=report.summary;
 const rows=[`# LuckyDex Classic audit — ${s.setId}${s.setName?' / '+s.setName:''}`,'',
 `**Status:** ${s.errors?'BLOCKED by '+s.errors+' definite checks':'No definite catalog/schema failures'}; ${s.warnings} warnings; ${s.reviewFlags} follow-up flags.`,
 '',`**Coverage:** ${s.counts.enabled}/${s.total} enabled, ${s.counts.gated} gated. ${s.counts.attacks} attacks, ${s.counts.abilities} named abilities; ${s.withStaticTestMentions}/${s.total} IDs mentioned in test files (mentions are not proof).`,
 '',`**Source contract:** \`${report.contract}\`.`,
 '', '## Mechanical risk inventory', '', '| Category | Cards needing scenarios |','|---|---:|',
 ...Object.entries(s.risks).map(([k,v])=>`| ${k} | ${v} |`),
 '', '## Generated CPU decks','',report.cpu?`${report.cpu.valid}/${report.cpu.attempted} legal 30-card decks (${report.cpu.difficulty}); ${(report.cpu.skipped||[]).length} explicitly unsupported type/seed combinations, ${report.cpu.failures.length} failures.`:'Not requested.',
 '', '## Synthetic battle action checks','',report.smoke?`${report.smoke.executed}/${report.smoke.attempted} actions executed; ${report.smoke.skipped} skipped (not necessarily defects); ${report.smoke.failures.length} scenario exceptions/unresolved choices.`:'Not requested (run with --smoke).',
 '', '## Definite failures and warnings',''];
 const high=report.findings.filter(f=>f.severity!=='review');
 if(!high.length)rows.push('None identified by these checks.');
 for(const f of high)rows.push(`- **${f.severity.toUpperCase()}** ${f.cardId||'SET'} [${f.rule}] ${f.message}`);
 rows.push('','## Needs manual rule / UI review','');
 const flagged=report.cardLedger.filter(c=>c.riskTags.length||c.findings.some(f=>f.severity==='review'));
 rows.push(`Risk tags are prompts for scenario tests, not automatic implementation failures. ${flagged.length} cards flagged.`,'');
 for(const c of flagged){
  const extra=c.findings.filter(f=>f.severity==='review').map(f=>f.message);
  rows.push(`- **${c.id} ${c.name}** — ${c.riskTags.join(', ')||'source review'}${extra.length?'; '+extra.join('; '):''}`);
 }
 rows.push('','## Card ledger','', '| Print | Status | Attacks | Powers | Risks | Test-file mentions |','|---|---|---:|---:|---|---:|');
 for(const c of report.cardLedger)rows.push(`| ${c.id} ${c.name.replace(/\|/g,'/')} | ${c.battleEnabled?'enabled':'gated'} | ${c.attackCount} | ${c.abilityCount} | ${c.riskTags.join(', ')} | ${c.testFilesMentioningId.length} |`);
 rows.push('','## Boundaries','',
 '- A valid effect object or a passing synthetic attack does **not** prove that printed damage, targets, optionality, Energy sources, or KO timing are correct.',
 '- An ID appearing in a test file is only static evidence; a human must verify the test checks outcomes on both sides.',
 '- The auditor does not execute Android UI, animation, coin-display or real-device tests.',
 '- Resolve high-risk flags with source-card verification and focused deterministic battle tests before claiming complete certification.','');
 return rows.join('\n')+'\n';
}
function runCli(argv){
 const args=parseCli(argv);
 if(args.help){process.stdout.write('Usage: node scripts/audit-classic-set.cjs [--set dp2 | --all] [--smoke | --strict-smoke] [--no-cpu] [--difficulty Beginner|Intermediate|Advanced|Expert] [--out path] [--no-write]\n');return 0;}
 const data=require('../app/src/main/assets/tcg-classic-battle-data');
 const fx=require('../app/src/main/assets/tcgp-battle-effects');
 const opp=require('../app/src/main/assets/tcg-classic-opponents');
 const core=args.smoke?require('../app/src/main/assets/tcgp-battle-core'):null;
 const engineText=['tcgp-battle-effects.js','tcgp-battle-core.js'].map(p=>fs.readFileSync(path.join(ROOT,'app/src/main/assets',p),'utf8')).join('\n');
 const testIndex=evidenceIndex(path.join(ROOT,'tests'));
 const ids=args.all?unique(data.CARDS.map(c=>c.setId)).filter(Boolean):[args.set];
 const setDefs={};
 for(const id of ids){
  const c=data.CARDS.find(x=>x.setId===id);if(!c)continue;
  const files=fs.readdirSync(path.join(ROOT,'app/src/main/assets')).filter(f=>f.startsWith('tcg-classic-')&&f.endsWith('.js'));
  // Set declarations are optional for legacy catalogues; do not invent expected totals.
  for(const f of files){if(setDefs[id])break;try{const mod=require(path.join(ROOT,'app/src/main/assets',f));if(mod.SET?.id===id){setDefs[id]=mod.SET;break;}}catch{ /* Optional legacy assets may not load in Node. */ }}
 }
 const reports=[];
 for(const id of ids){
  const report=auditSet(id,{data,fx,opponents:opp,core,testIndex,engineText,setDefs,cpu:args.cpu,cpuDifficulty:args.cpuDifficulty,smoke:args.smoke});
  reports.push(report);
  if(args.write){
   const prefix=args.out?path.resolve(args.out):path.join(ROOT,'generated',`classic-audit-${id}`);
   fs.mkdirSync(path.dirname(prefix),{recursive:true});
   fs.writeFileSync(prefix+'.json',JSON.stringify(report,null,2)+'\n');
   fs.writeFileSync(prefix+'.md',toMarkdown(report));
  }
  const s=report.summary;
  // CI uses --no-write: include the actual failing fixture in its console log.
  for(const finding of report.findings.filter(f=>f.severity==='error'))console.error(`${id} [${finding.rule}] ${finding.cardId||'SET'}: ${finding.message}`);
  process.stdout.write(`${id}: ${s.counts.enabled}/${s.total} enabled | ${s.errors} errors | ${s.warnings} warnings | ${s.reviewFlags} review | ${s.withStaticTestMentions} IDs in tests${report.cpu?` | CPU ${report.cpu.valid}/${report.cpu.attempted} (${report.cpu.difficulty})`:''}${report.smoke?` | smokes ${report.smoke.executed}/${report.smoke.attempted} (${report.smoke.skipped} skipped)` : ''}\n`);
 }
 return reports.some(r=>r.summary.errors>0||(args.strictSmoke&&(r.smoke?.failures.length||r.smoke?.skipped||r.smoke?.executed!==r.smoke?.attempted||!r.smoke?.attempted||r.cpu?.failures.length)))?1:0;
}
if(require.main===module){try{process.exitCode=runCli(process.argv.slice(2));}catch(e){console.error('Classic auditor: '+(e.stack||e));process.exitCode=2;}}
module.exports={auditSet,toMarkdown,walkEffects,gatherRisks,parseCli,runCli,runSmokes};
