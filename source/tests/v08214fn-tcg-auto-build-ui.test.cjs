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
 const root={document,clearTimeout,setTimeout};
 root[classic?'LuckyDexClassicTCGBattleData':'LuckyDexTCGPBattleData']=D;
 if(classic){root.LuckyDexClassicTCGDecks=K;root.LuckyDexClassicTCGDeckWorkspace=W;root.LuckyDexClassicTCGDeckBuilder=require(path.join(assets,'tcg-classic-deck-builder.js'));root.LuckyDexClassicSetPicker=require(path.join(assets,'tcg-classic-set-picker.js'));root.LuckyDexClassicTCGRulesets=require(path.join(assets,'tcg-classic-rulesets.js'));}
 else{root.LuckyDexTCGPBattleDecks=K;root.LuckyDexTCGPDeckWorkspace=W;}
 const editor=factory(root);
 const container=new FakeElement();
 const host={container,sandbox:false,deck:saved,state:()=>state,owned:()=>[],art:()=>'',save:()=>{},rules:()=>''};
 editor.open({...host,...entry});
 const actionName=classic?'classicDeckWorkspace':'tcgpDeckWorkspace',attr=classic?'data-classic-deck':'data-deck';
 function act(action,id){const button={dataset:{[classic?'classicDeck':'deck']:action,id}};const event={target:{closest(selector){return selector===`[${attr}]`?button:null;}},stopPropagation(){}};elements.get(actionName).listeners.click(event);}
 return {editor,saved,b,savedBefore,act,elements,prefix,kind,attr,container,actionName};
}
for(const kind of ['classic','pocket']){
 test(`${kind}: quick builder shows simple choices and routes to optional settings without changing the draft`,()=>{
  const h=editorHarness(kind,{configure:true});const modal=h.elements.get(kind==='classic'?'classicEditorModal':'tcgpEditorModal');
  const html=()=>modal.innerHTML;
  assert.match(html(),/Generate competitive deck/);assert.match(html(),/data-.*?="build-strategy"/);assert.doesNotMatch(html(),/data-.*?="auto-theme"/);assert.doesNotMatch(html(),/data-set-selector/);
  h.act('auto-style','random');h.act('auto-type','Fire');assert.match(html(),/Generate random deck/);assert.match(html(),/Fire · Select/);
  h.act('build-strategy');assert.match(html(),/aria-label="Strategy and rarity"/);assert.doesNotMatch(html(),/run-auto/);h.act('auto-basic-only');assert.match(html(),/aria-label="Strategy and rarity"/);assert.match(html(),/Basic Pokémon only/);
  h.act('auto');assert.match(html(),/Basic only/);assert.match(html(),/Fire · Select/);assert.match(html(),/Generate random deck/);
  h.act('build-optimise');h.act('auto-playtest');assert.match(html(),/aria-label="Deck optimisation"/);h.act('auto');assert.match(html(),/Compare \+ 4 CPU games/);
  h.act('auto-any-type');assert.match(html(),/Any type · Select/);assert.equal(h.editor.isDirty(),false);assert.equal(JSON.stringify(h.b.decks[0]),h.savedBefore);h.editor.close();
 });
}
test('Classic: expansions and strict filters remain reachable from quick setup',()=>{
 const h=editorHarness('classic',{configure:true}),modal=h.elements.get('classicEditorModal');
 assert.match(modal.innerHTML,/Allowed expansions/);assert.match(modal.innerHTML,/Advanced filters/);assert.match(modal.innerHTML,/Challenge presets/);h.act('build-expansions');assert.match(modal.innerHTML,/aria-label="Allowed expansions"/);assert.match(modal.innerHTML,/data-set-search/);assert.doesNotMatch(modal.innerHTML,/run-auto/);h.act('auto');assert.match(modal.innerHTML,/Generate competitive deck/);assert.equal(h.editor.isDirty(),false);h.editor.close();
});
