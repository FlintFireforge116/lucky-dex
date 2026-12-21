'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const assets=path.resolve(__dirname,'../app/src/main/assets');

function editorHarness(kind,entry={}){
 const classic=kind==='classic';
 const prefix=classic?'classic':'tcgp';
 const factory=require(path.join(assets,classic?'tcg-classic-deck-editor.js':'tcgp-deck-editor.js'));
 const D=require(path.join(assets,classic?'tcg-classic-battle-data.js':'tcgp-battle-data.js'));
 const K=require(path.join(assets,classic?'tcg-classic-decks.js':'tcgp-battle-decks.js'));
 const W=require(path.join(assets,classic?'tcg-classic-deck-workspace.js':'tcgp-deck-workspace.js'));
 const state={};
 const id=classic?'base1-4':'A1-001';
 assert.ok(D.cardById(id),'Test card '+id+' exists');
 const saved={id:classic?'classic-1':'pocket-1',name:'My saved deck',cards:[id],energyMode:'manual',energyTypes:['Fire'],preferredPrints:{[id]:id}};
 const b=classic?K.ensureState(state):K.ensureBattleState(state);
 b.decks=[{...saved,cards:saved.cards.slice()}];b.activeDeckId=saved.id;
 const savedBefore=JSON.stringify(b.decks[0]);
 const elements=new Map();
 const sheet={scrollTop:0,getAttribute:()=>null,querySelector:sel=>sel.includes('close-sheet')?{focus(){}}:null,querySelectorAll:()=>[]};
 class FakeElement{
  constructor(){this.innerHTML='';this.scrollTop=0;this.scrollLeft=0;this.hidden=false;this.listeners={};this.dataset={};this.textContent='';this.attrs={};}
  addEventListener(type,callback){this.listeners[type]=callback;}
  setAttribute(k,v){this.attrs[k]=v;}
  querySelector(selector){
   if(selector==='.tcgp-editor-deck-grid')return new FakeElement();
   if(selector==='.tcgp-editor-sheet')return this.innerHTML.includes('tcgp-editor-sheet')?sheet:null;
   if(selector.includes('clear-filters')||selector.includes('filters'))return new FakeElement();
   if(selector.includes('close-sheet'))return {focus(){}};
   return null;
  }
 }
 const document={activeElement:null,getElementById(id){if(!elements.has(id))elements.set(id,new FakeElement());return elements.get(id);}};
 const storage=new Map();
 const root={document,clearTimeout,setTimeout,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}};
 root[classic?'LuckyDexClassicTCGBattleData':'LuckyDexTCGPBattleData']=D;
 if(classic){root.LuckyDexClassicTCGRulesets=require(path.join(assets,'tcg-classic-rulesets.js'));root.LuckyDexClassicExpansionFilters=require(path.join(assets,'tcg-classic-expansion-filters.js'));root.LuckyDexClassicTCGDecks=K;root.LuckyDexClassicTCGDeckWorkspace=W;root.LuckyDexClassicTCGDeckBuilder=require(path.join(assets,'tcg-classic-deck-builder.js'));root.LuckyDexClassicSetPicker=require(path.join(assets,'tcg-classic-set-picker.js'));}
 else{root.LuckyDexTCGPBattleDecks=K;root.LuckyDexTCGPDeckWorkspace=W;}
 if(entry.testTimer)root.setTimeout=entry.testTimer;
 if(entry.testOptimiser)root.LuckyDexDeckOptimizer=require(path.join(assets,"tcg-deck-optimizer.js"));
 const editor=factory(root);
 const container=new FakeElement();
 const host={container,sandbox:false,deck:saved,state:()=>state,owned:()=>[],art:()=>'',save:()=>{},rules:()=>''};
 editor.open({...host,...entry});
 const actionName=classic?'classicDeckWorkspace':'tcgpDeckWorkspace',attr=classic?'data-classic-deck':'data-deck';
 function act(action,id){const button={dataset:{id,[classic?'classicDeck':'deck']:action}};const event={target:{closest(selector){return selector===`[${attr}]`?button:null;}},stopPropagation(){}};elements.get(actionName).listeners.click(event);}
 return {editor,saved,b,state,savedBefore,act,elements,prefix,kind,attr,container,actionName,storage,reopen:options=>editor.open({...host,...options})};
}
for(const kind of ['classic','pocket']){
 test(`${kind}: review/browse navigation does not mutate the draft`,()=>{
  const h=editorHarness(kind),node=h.elements.get(h.actionName);
  assert.match(h.container.innerHTML,/data-editor-view="cards"/);
  assert.match(h.container.innerHTML,/Browse cards/);assert.match(h.container.innerHTML,/Review deck/);
  assert.match(h.container.innerHTML,/aria-valuenow="1"/);
  h.act('view-deck');assert.equal(node.attrs['data-editor-view'],'deck');assert.equal(h.editor.isDirty(),false);
  h.act('view-cards');assert.equal(node.attrs['data-editor-view'],'cards');assert.equal(h.editor.isDirty(),false);
  assert.equal(JSON.stringify(h.b.decks[0]),h.savedBefore);h.editor.close();
 });
 test(`${kind}: library and auto-build entry are separate, non-destructive paths`,()=>{
  let h=editorHarness(kind,{library:true});const modal=h.elements.get(kind==='classic'?'classicEditorModal':'tcgpEditorModal');
  assert.match(modal.innerHTML,/My decks/);assert.match(modal.innerHTML,/New deck/);assert.match(modal.innerHTML,/Auto build new/);assert.match(modal.innerHTML,/My saved deck/);
  assert.equal(h.editor.isDirty(),false);assert.equal(JSON.stringify(h.b.decks[0]),h.savedBefore);h.editor.close();
  h=editorHarness(kind,{configure:true});const sheet=h.elements.get(kind==='classic'?'classicEditorModal':'tcgpEditorModal');
  assert.match(sheet.innerHTML,/Auto build/);assert.match(sheet.innerHTML,/run-auto/);assert.equal(h.editor.isDirty(),false);assert.equal(JSON.stringify(h.b.decks[0]),h.savedBefore);h.editor.close();
 });
}
test('shared home exposes distinct edit, library and configuration entry actions for both formats',()=>{
 const ui=fs.readFileSync(path.join(assets,'tcgp-battle-ui.js'),'utf8');
 for(const [id,fn,arg] of [['classic-library','openClassicBuilder','library'],['classic-auto-config','openClassicBuilder','configure'],['pocket-library','openBuilder','library'],['pocket-auto-config','openBuilder','configure']]){
  assert.ok(ui.includes(`data-tcgp-action="${id}"`));assert.ok(ui.includes(`if(action==='${id}')return ${fn}('${arg}')`));
 }
 assert.match(ui,/library:prefill==='library',configure:prefill==='configure'/);
});

test('classic category scope filters browse but preserves excluded draft',()=>{
 const h=editorHarness('classic',{expansionFilters:{pokemon:[],trainer:[],energy:[]}});
 assert.match(h.container.innerHTML,/aria-valuenow="1"/);
 assert.doesNotMatch(h.elements.get('classicDeckResults').innerHTML,/aria-label="Inspect (?![^"]*Energy)/);
 assert.match(h.container.innerHTML,/Expansion excluded by category filter/);
 assert.match(h.container.innerHTML,/aria-label="Remove Charizard"(?! disabled)/);
 assert.equal(h.editor.isDirty(),false);assert.equal(JSON.stringify(h.b.decks[0]),h.savedBefore);h.editor.close();
});

test('classic expansion tabs and reset persist without editing saved deck',()=>{
 const h=editorHarness('classic',{configure:true,expansionFilters:{pokemon:[]}});
 h.act('build-expansions');const modal=h.elements.get('classicEditorModal');
 assert.match(modal.innerHTML,/All categories/);assert.match(modal.innerHTML,/Special Energy/);
 h.act('expansion-category','pokemon');assert.match(modal.innerHTML,/Use all globally allowed expansions/);
 h.act('expansion-unrestricted');assert.deepEqual(h.state.tcgClassicBattle.autoBuildOptions.expansionFilters,{});
 assert.equal(h.editor.isDirty(),false);assert.equal(JSON.stringify(h.b.decks[0]),h.savedBefore);h.editor.close();
});

 test('Pocket expansion controls persist independently and retain the draft across reopening',()=>{
 const h=editorHarness('pocket');const key='luckydex.pocket.expansionFilters.v1';
 h.act('expansions');h.act('expansion-none');h.act('expansion-category','trainer');h.act('expansion-toggle','A2');
 const prefs=JSON.parse(h.storage.get(key));assert.deepEqual(prefs.pokemon,[]);assert.ok(!prefs.trainer.includes('A2'));
 assert.equal(h.editor.isDirty(),false);assert.match(h.elements.get('tcgpMyDeck').innerHTML,/aria-valuenow="1"/);
 h.editor.close();h.reopen({});h.act('expansions');
 assert.match(h.elements.get('tcgpEditorModal').innerHTML,/data-id="A1" aria-pressed="false"/);
 h.act('expansion-all');assert.equal(JSON.parse(h.storage.get(key)).pokemon,null);assert.equal(JSON.stringify(h.b.decks[0]),h.savedBefore);h.editor.close();
 });
 test('Pocket sandbox and explicit host preferences cannot overwrite ordinary preferences',()=>{
 const h=editorHarness('pocket');const key='luckydex.pocket.expansionFilters.v1';h.act('expansions');h.act('expansion-none');const before=h.storage.get(key);
 h.editor.close();h.reopen({sandbox:true});h.act('expansions');h.act('expansion-all');assert.equal(JSON.parse(h.storage.get(key+'.sandbox')).pokemon,null);assert.equal(h.storage.get(key),before);
 h.editor.close();h.reopen({expansionFilters:{pokemon:['A1']}});h.act('expansions');h.act('expansion-all');assert.equal(h.storage.get(key),before);assert.equal(h.editor.isDirty(),false);h.editor.close();
 });

 test('Classic normal → Cup → normal restores category preferences on the same editor',()=>{
 const h=editorHarness('classic',{expansionFilters:{pokemon:[]}});
 h.act('build-expansions');h.act('expansion-category','trainer');h.act('expansion-unrestricted');
 const before=JSON.stringify(h.state.tcgClassicBattle.autoBuildOptions);
 assert.deepEqual(JSON.parse(before).expansionFilters,{pokemon:[]});
 h.editor.requestLeave(()=>h.editor.close());
 h.reopen({cupRules:{allowedSets:['base1','base2']}});h.act('build-expansions');h.act('expansion-category','pokemon');
 const modal=h.elements.get('classicEditorModal');assert.match(modal.innerHTML,/data-set-choice="base1"[^>]*aria-pressed="true"/);assert.doesNotMatch(modal.innerHTML,/data-set-choice="base3"/);
 const selector={querySelectorAll:()=>[],querySelector:()=>null};const node={dataset:{setBulk:'none'}};
 h.elements.get(h.actionName).listeners.click({target:{closest:s=>s==='.tcg-set-selector'?selector:s==='[data-set-bulk]'?node:null},stopPropagation(){}});
 assert.equal(JSON.stringify(h.state.tcgClassicBattle.autoBuildOptions),before);
 h.editor.requestLeave(()=>h.editor.close());h.reopen({});h.act('build-expansions');h.act('expansion-category','pokemon');
 assert.match(modal.innerHTML,/data-set-choice="base1"[^>]*aria-pressed="false"/);assert.equal(JSON.stringify(h.b.decks[0]),h.savedBefore);h.editor.close();
 });
 test('battle hub routes Classic Cup editors through restricted host and closes editors on home transition',()=>{
 const ui=fs.readFileSync(path.join(assets,'tcgp-battle-ui.js'),'utf8');
 assert.match(ui,/openClassicBuilder\(null,\{deck,cupRules:preview.state.ruleset/);
 assert.match(ui,/openClassicBuilder\(null,\{deck,cupRules:ruleset/);
 assert.match(ui,/if\(screen==='classic-builder'\)return requestLeave\(\(\)=>renderHome\(true\)\)/);
 assert.match(ui,/function setBattleLive\(on\).*LuckyDexTCGPDeckEditor\?\.close\(\);root.LuckyDexClassicTCGDeckEditor\?\.close\(\)/);
 assert.match(ui,/function openClassicBuilder\(prefill,options=\{\}\)/);
 });

for(const kind of ['classic','pocket']){
 test(`${kind}: construction actions forward category scopes and preserve saved deck on failure`,async()=>{
  const classic=kind==='classic',B=require(path.join(assets,classic?'tcg-classic-deck-builder.js':'tcgp-battle-decks.js'));
  const original=B.buildDeckAsync, calls=[],queue=[];
  const scopes={pokemon:[],trainer:[]};
  B.buildDeckAsync=async(rows,opts)=>{calls.push(JSON.parse(JSON.stringify(opts)));return {ok:false,errors:['Test restriction failure']};};
  let h;
  try{
   h=editorHarness(kind,{expansionFilters:scopes,testTimer:fn=>{queue.push(fn);return 1;}});
   for(const [action,id,style] of [['run-auto',undefined,'competitive'],['run-auto',undefined,'random'],['focus-card',h.saved.cards[0],null],['repair',undefined,null]]){
    if(style)h.act('auto-style',style);
    h.act(action,id);assert.equal(queue.length,1);await queue.shift()();
    const opts=calls.at(-1);assert.deepEqual(opts.expansionFilters.pokemon,[]);assert.deepEqual(opts.expansionFilters.trainer,[]);
    if(style)assert.equal(opts.style,style);
    if(action==='focus-card')assert.equal(opts[classic?'focusCardId':'cardId'],id);
    if(action==='repair')assert.deepEqual(opts.cards,h.saved.cards);
    assert.equal(h.editor.isDirty(),false);assert.equal(JSON.stringify(h.b.decks[0]),h.savedBefore);
   }
   assert.equal(calls.length,4);
  }finally{if(h)h.editor.close();B.buildDeckAsync=original;}
 });
}

for(const kind of ['classic','pocket']){
 test(`${kind}: real mixed expansion construction through editor`,async()=>{
  const classic=kind==='classic',D=require(path.join(assets,classic?'tcg-classic-battle-data.js':'tcgp-battle-data.js'));
  const pokemon=classic?'base1':'A1',trainer=classic?'sv1':'A2';
  const scopes={pokemon:[pokemon],trainer:[trainer],...(classic?{energy:[]}:{})};
  const rows=D.CARDS.filter(c=>c.battleEnabled&&!c.loaner&&[pokemon,trainer].includes(c.setId)).map(c=>({gameplayId:c.id,quantity:classic?4:2}));
  const B=require(path.join(assets,classic?"tcg-classic-deck-builder.js":"tcgp-battle-decks.js"));
  const original=B.buildDeckAsync, results=[];
  B.buildDeckAsync=async(...args)=>{const r=await original(...args);if(r?.ok)results.push(r);return r;};
  const queue=[],h=editorHarness(kind,{owned:()=>rows,expansionFilters:scopes,testTimer:fn=>{queue.push(fn);return 1;},testOptimiser:true});
  try{
   h.act('auto-any-type');h.act('auto-type',classic?'Lightning':'Grass');
   h.act('auto-style','competitive');h.act('run-auto');assert.equal(queue.length,1);await queue.shift()();
   assert.equal(h.editor.isDirty(),true);assert.equal(JSON.stringify(h.b.decks[0]),h.savedBefore);
   const html=h.elements.get(classic?'classicMyDeck':'tcgpMyDeck')?.innerHTML||h.container.innerHTML;
   assert.match(html,new RegExp('aria-valuenow="'+(classic?30:20)+'"'));
     assert.ok(results.length>0);
   for(const r of results){assert.equal(r.cards.length,classic?30:20);assert.ok(r.cards.every(id=>{const c=D.cardById(id);return c.kind==='pokemon'?c.setId===pokemon:c.kind==='trainer'?c.setId===trainer:false;}));}
  }finally{h.editor.close();B.buildDeckAsync=original;}
 });
}

for(const kind of ['classic','pocket']){
 test(`${kind}: changing expansion scope rejects an in-flight successful result`,async()=>{
  const classic=kind==='classic',B=require(path.join(assets,classic?'tcg-classic-deck-builder.js':'tcgp-battle-decks.js'));
  const original=B.buildDeckAsync,queue=[];let resolve,control,h;
  B.buildDeckAsync=(rows,opts,c)=>{control=c;return new Promise(r=>{resolve=r;});};
  try{
   h=editorHarness(kind,{testTimer:fn=>{queue.push(fn);return 1;}});
   h.act('run-auto');assert.equal(queue.length,1);const pending=queue.shift()();assert.equal(typeof resolve,'function');
   assert.equal(control.isCancelled(),false);
   if(classic){h.act('build-expansions');h.act('expansion-category','pokemon');h.act('expansion-unrestricted');}
   else{h.act('expansions');h.act('expansion-none');}
   assert.equal(control.isCancelled(),true);
   resolve({ok:true,cards:Array(classic?30:20).fill(h.saved.cards[0]),energyTypes:['Fire']});await pending;
   assert.equal(h.editor.isDirty(),false);assert.equal(JSON.stringify(h.b.decks[0]),h.savedBefore);
   assert.match(h.container.innerHTML,/aria-valuenow="1"/);
  }finally{if(h)h.editor.close();B.buildDeckAsync=original;}
 });
}

for(const kind of ['classic','pocket']){
 test(`${kind}: optimiser compares real restricted candidates and preserves category scopes`,async()=>{
  const classic=kind==='classic',D=require(path.join(assets,classic?'tcg-classic-battle-data.js':'tcgp-battle-data.js'));
  const pokemon=classic?'base1':'A1',trainer=classic?'sv1':'A2';
  const scopes={pokemon:[pokemon],trainer:[trainer],...(classic?{energy:[]}:{})};
  const rows=D.CARDS.filter(c=>c.battleEnabled&&!c.loaner&&[pokemon,trainer].includes(c.setId)).map(c=>({gameplayId:c.id,quantity:classic?4:2}));
  const B=require(path.join(assets,classic?'tcg-classic-deck-builder.js':'tcgp-battle-decks.js'));
  const O=require(path.join(assets,'tcg-deck-optimizer.js'));
  const original=B.buildDeckAsync,results=[],calls=[];
  const result=await O.optimise({format:kind,rows,options:{style:classic?'competitive':'random',types:[classic?'Lightning':'Grass'],expansionFilters:scopes},seed:42,maxCandidates:4,fixedCandidates:true,build:async(r,o)=>{calls.push(o);const v=await original(r,o);if(v.ok)results.push(v);return v;}});
  assert.equal(calls.length,4);for(const o of calls)assert.deepEqual(o.expansionFilters,scopes);
  assert.ok(result?.ok,JSON.stringify(result?.errors));assert.ok(results.length>=2);assert.ok(result.optimisation.candidates>=2);
  for(const v of [...results,result]){assert.equal(v.cards.length,classic?30:20);assert.ok(v.cards.every(id=>{const c=D.cardById(id);return c.kind==='pokemon'?c.setId===pokemon:c.kind==='trainer'?c.setId===trainer:false;}));}
 });
}
