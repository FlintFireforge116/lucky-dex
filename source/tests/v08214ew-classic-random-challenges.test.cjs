'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/';
const D=require(A+'tcg-classic-battle-data'),R=require(A+'tcg-classic-rulesets'),K=require(A+'tcg-classic-decks'),W=require(A+'tcg-classic-deck-workspace'),B=require(A+'tcg-classic-deck-builder'),S=require(A+'tcg-classic-set-picker'),factory=require(A+'tcg-classic-deck-editor');
const owned=D.CARDS.filter(c=>c.setId==='base1'&&c.deckEligible&&c.battleEnabled).map(c=>({gameplayId:c.id,quantity:4}));
const panel=(lists=[],numbers=[])=>({querySelectorAll:s=>s.includes(':checked')?lists.map(([k,v])=>({dataset:{ruleList:k},value:String(v)})):numbers.map(([k,v])=>({dataset:{ruleNumber:k},value:String(v)}))});
const inputs=panel([['pokemonGenerations',1],['allowedRarities','Common'],['allowedRarities','Uncommon'],['allowedEnergyTypes','Grass'],['pokemonTypes','Grass'],['pokemonTypes','Colorless']],[['maxTrainers',5],['maxSpecialEnergy',0],['minHP','']]);
const make=()=>factory({LuckyDexClassicTCGBattleData:D,LuckyDexClassicTCGDeckBuilder:B,LuckyDexClassicTCGRulesets:R});
function harness(initialState={},sandbox=true){const elements=new Map(),state=initialState,calls=[],timers=[];const sheet={scrollTop:0,getAttribute:()=>null,querySelector:()=>null,querySelectorAll:()=>[]};
 class E{constructor(){this.innerHTML='';this.textContent='';this.listeners={};this.dataset={};this.scrollTop=0;this.scrollLeft=0;}addEventListener(k,f){this.listeners[k]=f;}querySelector(s){if(s==='.tcgp-editor-sheet')return this.innerHTML.includes('tcgp-editor-sheet')?sheet:null;if(s.includes('filters')||s==='.tcgp-editor-deck-grid')return new E();return null;}setAttribute(){}}
 const get=id=>{if(!elements.has(id))elements.set(id,new E());return elements.get(id);};let next=null,saves=0;
 const root={document:{getElementById:get,activeElement:null},clearTimeout(){},setTimeout(f){timers.push(f);return timers.length;},crypto:{getRandomValues(a){a[0]=17;return a;}},LuckyDexClassicTCGBattleData:D,LuckyDexClassicTCGDecks:K,LuckyDexClassicTCGDeckWorkspace:W,LuckyDexClassicSetPicker:S,LuckyDexClassicTCGRulesets:R,LuckyDexClassicTCGDeckBuilder:{...B,async buildDeckAsync(rows,opts){calls.push(opts);return next||B.buildDeck(rows,opts);}}};
 K.ensureState(state).autoBuildOptions??={sets:["base1"],style:"competitive"};const ed=factory(root),host={container:new E(),state:()=>state,owned:()=>owned,save(){saves++;},art:()=>'',sandbox,deck:{name:'Test',cards:[],energyMode:'auto',energyTypes:[]}};
 ed.open(host);function click(action,id){const button={dataset:{classicDeck:action,id}};get('classicDeckWorkspace').listeners.click({target:{closest:s=>s==='[data-classic-deck]'?button:null},stopPropagation(){}});}
 async function flush(){while(timers.length)await timers.shift()();}
 return {ed,host,get,click,flush,calls,state,saves:()=>saves,controls:p=>{elements.set('classicAdvancedRules',p);},result:r=>next=r};}
const roll=(overrides={})=>R.rollChallenge(owned,{sets:['base1'],seed:17,count:3,options:{types:['Grass'],style:'random'},build:(rows,opts)=>B.buildDeck(rows,opts),...overrides});
test('seeded rolls are reproducible, exactly 2–4 categories beyond expansion scope, valid and owned',async()=>{
 for(const count of [2,3,4]){const a=await roll({count}),b=await roll({count});assert.equal(a.ok,true,JSON.stringify(a));assert.deepEqual(a,b);assert.equal(Object.keys(a.ruleset).length,count+2);assert.deepEqual(a.ruleset.allowedSets,['base1']);assert.ok(a.attempts<=R.MAX_CHALLENGE_ATTEMPTS);assert.ok(R.validate(a.witness.cards,a.ruleset,a.witness.energyTypes).ok);assert.ok(W.readiness({cards:a.witness.cards,energyTypes:a.witness.energyTypes,energyMode:'generated'},owned).ok);}
});
test('impossible inventories and invalid requests fail closed without a build',async()=>{
 let calls=0;const r=await R.rollChallenge([],{sets:['base1'],seed:17,count:3,build:()=>{calls++;}});assert.equal(r.ok,false);assert.equal(calls,0);await assert.rejects(roll({count:5}));await assert.rejects(roll({sets:[]}));await assert.rejects(roll({seed:-1}));
});
test('bounded retries reject invalid proposals and never relax rule count or expansion scope',async()=>{
 const calls=[];const r=await roll({build:(_rows,opts)=>{calls.push(opts);return {ok:true,cards:[],energyTypes:['Grass']};}});assert.equal(r.ok,false);assert.equal(r.attempts,R.MAX_CHALLENGE_ATTEMPTS);assert.ok(calls.length>0&&calls.length<=R.MAX_CHALLENGE_ATTEMPTS);for(const o of calls){assert.equal(Object.keys(o.ruleset).length,5);assert.deepEqual(o.sets,['base1']);assert.deepEqual(o.types,['Grass']);}
});
test('witness validation rejects unavailable copies, empty or invalid Energy and prohibited cards',async()=>{
 const r=await roll({count:2});assert.ok(r.ok);const w={ok:true,...r.witness};assert.ok(R.challengeWitness(owned,r.ruleset,w));assert.equal(R.challengeWitness([],r.ruleset,w),null);assert.equal(R.challengeWitness(owned,r.ruleset,{...w,energyTypes:[]}),null);assert.equal(R.challengeWitness(owned,r.ruleset,{...w,energyTypes:['Grass','Grass']}),null);assert.equal(R.challengeWitness(owned,{...r.ruleset,bannedCardIds:[w.cards[0]]},w),null);
});
test('cancellation after a completed build never returns a usable witness',async()=>{
 let cancelled=false;const r=await roll({isCancelled:()=>cancelled,build:(rows,opts)=>{const r=B.buildDeck(rows,opts);cancelled=true;return r;}});assert.equal(r.cancelled,true);assert.equal(r.witness,undefined);
});
test('editor roll preview does not change draft or saved settings; explicit use loads legal sample',async()=>{
 const h=harness();h.click('presets');assert.match(h.get('classicEditorModal').innerHTML,/Roll random challenge/);const before=h.get('classicMyDeck').innerHTML;const state=JSON.stringify(h.state);h.click('challenge-open');h.click('challenge-roll','3');await h.flush();assert.match(h.get('classicEditorModal').innerHTML,/Legal example deck found/);assert.equal(h.get('classicMyDeck').innerHTML,before);assert.equal(JSON.stringify(h.state),state);h.click('challenge-use');assert.notEqual(h.get('classicMyDeck').innerHTML,before);assert.match(h.get('classicMyDeck').innerHTML,/30/);assert.match(h.get('classicEditorMessage').innerHTML,/Random challenge deck loaded/);
});
test('filters-only apply leaves draft untouched and can be saved as a preset',async()=>{
 const h=harness();const before=h.get('classicMyDeck').innerHTML;h.click('challenge-open');h.click('challenge-roll','2');await h.flush();assert.match(h.get('classicEditorModal').innerHTML,/Legal example deck found/);h.click('challenge-apply');assert.equal(h.get('classicMyDeck').innerHTML,before);h.click('presets');h.click('preset-new');h.get('classicPresetName').value='Rolled';h.click('preset-save');const p=h.state.tcgClassicBattle.rulePresets[0];assert.equal(Object.keys(p.ruleset).length,4);assert.deepEqual(p.ruleset.allowedSets,['base1']);
});
test('closing during a roll prevents stale results and leaves settings and draft unchanged',async()=>{
 const h=harness();const before=h.get('classicMyDeck').innerHTML,state=JSON.stringify(h.state);h.click('challenge-open');h.click('challenge-roll','3');h.click('close-sheet');await h.flush();assert.equal(h.calls.length,0);assert.equal(h.get('classicEditorModal').innerHTML,'');assert.equal(h.get('classicMyDeck').innerHTML,before);assert.equal(JSON.stringify(h.state),state);
});
