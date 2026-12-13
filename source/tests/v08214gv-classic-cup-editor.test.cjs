'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',D=require(A+'tcg-classic-battle-data'),K=require(A+'tcg-classic-decks'),W=require(A+'tcg-classic-deck-workspace'),R=require(A+'tcg-classic-rulesets'),factory=require(A+'tcg-classic-deck-editor');
const legal=D.CARDS.filter(c=>c.setId==='base1'&&c.kind==='pokemon'&&c.battleEnabled&&c.deckEligible!==false);
const lightning=legal.filter(c=>c.types?.length===1&&c.types[0]==='Lightning');
const good=lightning[0],unowned=lightning[1],wrong=legal.find(c=>c.types?.includes('Fire')),trainer=D.CARDS.find(c=>c.setId==='base1'&&c.kind==='trainer'&&c.battleEnabled&&c.deckEligible!==false);
assert.ok(good&&unowned&&wrong&&trainer);
const rules=R.normalize({allowedSets:['base1'],pokemonTypes:['Lightning'],minPokemon:30,maxTrainers:0,maxSpecialEnergy:0});
function harness({cup=true,sandbox=false,cards=[],rule=rules}={}){
 const state={},els=new Map(),sheet={scrollTop:0,getAttribute:()=>null,querySelector:sel=>sel.includes('close-sheet')?{focus(){}}:null,querySelectorAll:()=>[]};
 class El{constructor(){this.innerHTML='';this.listeners={};this.attrs={};}addEventListener(k,fn){this.listeners[k]=fn;}setAttribute(k,v){this.attrs[k]=v;}querySelector(s){if(s==='.tcgp-editor-sheet')return this.innerHTML.includes('tcgp-editor-sheet')?sheet:null;if(s.includes('filters')||s==='.tcgp-editor-deck-grid')return new El();return null;}}
 const document={getElementById(id){if(!els.has(id))els.set(id,new El());return els.get(id);}};
 const root={document,clearTimeout,setTimeout,LuckyDexClassicTCGBattleData:D,LuckyDexClassicTCGDecks:K,LuckyDexClassicTCGDeckWorkspace:W,LuckyDexClassicTCGRulesets:R,LuckyDexClassicTCGDeckBuilder:require(A+'tcg-classic-deck-builder'),LuckyDexClassicSetPicker:require(A+'tcg-classic-set-picker')};
 const editor=factory(root),container=new El(),owned=[good,wrong,trainer,...(sandbox?[unowned]:[])].map(c=>({gameplayId:c.id,quantity:1}));
 editor.open({container,sandbox,deck:{name:'Cup',cards,energyMode:'manual',energyTypes:['Lightning']},state:()=>state,owned:()=>owned,art:()=>'',rules:()=>'',save(){},...(cup?{cupRules:rule}:{})});
 function click(action,id){const node={dataset:{classicDeck:action,id}};els.get('classicDeckWorkspace').listeners.click({target:{closest:s=>s==='[data-classic-deck]'?node:null},stopPropagation(){}});}
 function filter(key,value){const node={dataset:{classicFilter:key,value}};els.get('classicDeckWorkspace').listeners.click({target:{closest:s=>s==='[data-classic-filter]'?node:null},stopPropagation(){}});}
 const html=()=>els.get('classicDeckResults').innerHTML,deck=()=>els.get('classicMyDeck')?.innerHTML||container.innerHTML,msg=()=>els.get('classicEditorMessage').innerHTML;
 function search(value){els.get('classicDeckSearchInput').listeners.input({target:{value}});}
 return {click,filter,html,deck,msg,search,editor,container};
}
const has=(h,c)=>h.html().includes(`data-id="${c.id}"`);
test('owned Monotype Purist browser defaults to owned eligible cards only',()=>{const h=harness();assert.ok(has(h,good));for(const c of [unowned,wrong,trainer])assert.ok(!has(h,c),c.id);assert.match(h.html(),/CUP-COMPATIBLE CARDS/);h.click('clear-filters');assert.ok(has(h,good));assert.ok(!has(h,wrong));assert.ok(!has(h,unowned));h.search(wrong.name);assert.match(h.html(),/No matching Cup-compatible cards/);});
test('ownership filter may be relaxed without removing locked Cup rules; reason is visible',()=>{const h=harness();h.filter('owned','true');h.click('apply-filters');h.search(unowned.name);assert.ok(has(h,unowned));assert.match(h.html(),/No more owned copies available/);h.search(wrong.name);assert.ok(!has(h,wrong));h.click('clear-filters');assert.ok(!has(h,unowned));});
test('Test Lab exposes available legal cards without real collection lock',()=>{const h=harness({sandbox:true});assert.ok(has(h,good));assert.ok(has(h,unowned));assert.ok(!has(h,wrong));h.click('add',unowned.id);assert.match(h.deck(),/aria-valuenow="1"/);});
test('manual action guard rejects off-type and Trainer even if invoked directly',()=>{const h=harness();h.click('add',wrong.id);assert.match(h.msg(),/Printed Pokémon type not permitted/);assert.match(h.deck(),/aria-valuenow="0"/);h.click('add',trainer.id);assert.match(h.msg(),/Trainer slots forbidden/);h.click('add',good.id);assert.match(h.deck(),/aria-valuenow="1"/);h.click('add',good.id);assert.match(h.msg(),/No more owned copies/);h.click('remove',good.id);assert.match(h.deck(),/aria-valuenow="0"/);});
test('existing incompatible deck card is removable',()=>{const h=harness({cards:[wrong.id]});assert.match(h.deck(),/Printed Pokémon type not permitted/);h.click('remove',wrong.id);assert.match(h.deck(),/aria-valuenow="0"/);});
test('partial composition limits protect required slots',()=>{const h=harness({rule:R.normalize({allowedSets:['base1'],minPokemon:29,maxTrainers:1}),cards:[trainer.id]});h.click('add',trainer.id);assert.match(h.msg(),/composition limit/);assert.match(h.deck(),/aria-valuenow="1"/);});
test('normal editor keeps existing unrestricted catalogue and can add owned off-type cards',()=>{const h=harness({cup:false});assert.ok(has(h,good));assert.ok(has(h,wrong));h.click('add',wrong.id);assert.match(h.deck(),/aria-valuenow="1"/);});
