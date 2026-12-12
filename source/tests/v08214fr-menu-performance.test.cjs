'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assets=path.join(__dirname,'../app/src/main/assets'),read=f=>fs.readFileSync(path.join(assets,f),'utf8');
const ach=require('../app/src/main/assets/achievements-v0341.js');
test('indexed set progress matches legacy source, aliases, deduplication and totals; mutations are visible next pass',()=>{
 const cards={a:{id:'a',source:'tcg',setId:'library:base1',setName:'Old Name',setTotal:9},b:{id:'b',source:'tcg',setId:'different',setName:'Base Set',setTotal:12},c:{id:'b',source:'tcg',setId:'base1',setName:'Base Set',setTotal:10},d:{id:'d',source:'tcgp',setId:'base1',setName:'Base Set',setTotal:200}};
 const desc={source:'tcg',id:'base1',name:'Base Set',total:5};
 assert.deepEqual(ach.setProgress(cards,desc),[2,12]);assert.deepEqual(ach.withSetProgressIndex(cards,()=>ach.setProgress(cards,desc)),[2,12]);
 cards.e={id:'e',source:'tcg',setId:'base1',setTotal:13};delete cards.b;delete cards.c;
 assert.deepEqual(ach.withSetProgressIndex(cards,()=>ach.setProgress(cards,desc)),[2,13]);
 assert.throws(()=>ach.withSetProgressIndex(cards,()=>{ach.setProgress(cards,desc);throw Error('test');}));delete cards.e;
 assert.deepEqual(ach.setProgress(cards,desc),[1,9]);assert.deepEqual(ach.withSetProgressIndex(undefined,()=>ach.setProgress(undefined,desc)),[0,5]);
});
test('a pass scans collection metadata once across 180 set achievements',()=>{
 let reads=0;const cards={};for(let i=0;i<1800;i++)cards[i]={id:String(i),source:'tcg',get setId(){reads++;return 's'+i%180;},setName:'Set '+i%180,setTotal:100};
 const defs=ach.buildSetAchievements(Array.from({length:180},(_,i)=>({id:'s'+i,name:'Set '+i,total:100})),[],()=>cards);
 const baseline=defs.map(a=>a.progress());assert.ok(reads>=1800*180);reads=0;
 const indexed=ach.withSetProgressIndex(cards,()=>defs.map(a=>a.progress()));assert.deepEqual(indexed,baseline);assert.equal(reads,1800);
});
test('navigation only tears down the page actually being left',()=>{
 const s=read('app-v0167.js'),start=s.indexOf('function navigate('),end=s.indexOf('\n/* Arcade result overlay */',start),calls=[];
 let active='collection';const classes=page=>({toggle(_,v){if(v)active=page;}});const pages=['adventure','arcade','trade','packs','collection','profile'].map(page=>({dataset:{page},classList:classes(page)}));
 const c={window:{LuckyDexAdventure:{leave:()=>calls.push('adventure')},LuckyDexArcadeWorld:{leave:()=>calls.push('arcade'),openWorld(){}},LuckyDexTrade:{leave:()=>calls.push('trade'),enter(){}}},document:{querySelector:()=>({dataset:{page:active}}),querySelectorAll:sel=>sel==='.page'?pages:[],body:{classList:{contains:()=>false}}},console,renderProfile(){},rebuildCollectionControls(){},renderTeamPanel(){},renderCollection(){}};
 vm.createContext(c);vm.runInContext(s.slice(start,end)+';this.nav=navigate',c);
 c.nav('profile');assert.deepEqual(calls,[]);c.nav('arcade');c.nav('collection');assert.deepEqual(calls,['arcade']);c.nav('trade');c.nav('profile');assert.deepEqual(calls,['arcade','trade']);
});
test('Arcade does not save an unchanged venue, but still saves a changed venue',()=>{
 let saves=0;const source=read('arcade-world.js'),start=source.indexOf('function selectVenue('),end=source.indexOf('\nconst gameCornerLocationForGame',start);
 const c={VENUES:[{id:'a'},{id:'b'}],selected:'a',window:{state:{arcade:{lastArcadeVenue:'a'}},save(){saves++;return true;}},console};vm.createContext(c);vm.runInContext(source.slice(start,end)+';this.select=selectVenue',c);
 assert.equal(c.select('a'),true);assert.equal(saves,0);assert.equal(c.select('b'),true);assert.equal(saves,1);assert.equal(c.window.state.arcade.lastArcadeVenue,'b');
 c.window.save=()=>{saves++;return false;};c.select('a');assert.equal(saves,2);c.window.save=()=>{saves++;return true;};c.select('a');assert.equal(saves,3);c.select('a');assert.equal(saves,3);
});
test('Adventure leave persists but does not re-enter home from a synchronous HUD refresh',()=>{
 const source=read('adventure/adventure-controller.js'),leave=source.match(/function leave\(\)\{[^\n]+/)[0],refresh=source.match(/function refresh\(\)\{[^\n]+/)[0];let saves=0,homes=0;
 const c={leaving:false,host:{},view:'home',document:{body:{classList:{remove(){}}},querySelector:()=>true},state:()=>({}),dispose(){},home(){homes++;},bridge:()=>({save(){saves++;c.refresh();}})};
 vm.createContext(c);vm.runInContext(leave+'\n'+refresh+'\nthis.leave=leave;this.refresh=refresh;',c);c.leave();assert.equal(saves,1);assert.equal(homes,0);c.refresh();assert.equal(homes,1);
});
