'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),D=require('../app/src/main/assets/tcg-classic-decks.js');
const ctx=(ids,types)=>S.context(ids.map(C.cardById),types),score=(id,ids,types)=>S.trainerScore(C.cardById(id),ctx(ids,types));
const sada='sv4-170',moon='sv4-124',lady='sm6-109',computer='base1-71';
test('Sada requires an actual compatible Ancient target, a supplier and a non-circular discard outlet',()=>{
 for(const c of C.CARDS.filter(c=>c.battleEnabled&&c.effect?.rule==='sv4Sada')){
  for(const ids of [[moon],[moon,lady],[moon,computer],[moon,lady,'base1-81'],['base1-4',lady,computer]])assert.equal(score(c.id,ids,['Darkness']),-Infinity,ids.join(','));
  assert.ok(Number.isFinite(score(c.id,[moon,lady,computer],['Darkness'])));
  assert.deepEqual(S.trainerResourcePlan(c,ctx([moon,lady,computer],['Darkness'])),{cardId:c.id,type:'Darkness',source:'discard',sources:[lady],outlets:[computer],physical:false});
 }
});
test('typed Trainers require a real recipient, relevant Energy demand and the correct resource origin',()=>{
 for(const [name,mon,type] of [['Melony','swsh1-49','Water'],['Dark Patch',moon,'Darkness'],['Aqua Patch','base1-2','Water'],['Metal Saucer','sv4-139','Metal'],['Welder','base1-4','Fire'],["Gardenia's Vigor",'base1-15','Grass']]){
  const c=C.CARDS.find(c=>c.name===name&&c.battleEnabled),target=C.cardById(mon);assert.ok(c&&target,name);
  const req=S.trainerResourceRequirement(c);assert.equal(score(c.id,[mon], [type]),-Infinity,name);
  assert.equal(score(c.id,[mon,lady,computer], ['Psychic']),-Infinity,name);
  assert.ok(Number.isFinite(score(c.id,[mon,lady,computer],[type])),`${name}: ${target.name}`);
  if(req.source==='discard')assert.equal(score(c.id,[mon,lady],[type]),-Infinity,name);
 }
 assert.equal(score('swsh6-146',['base1-2',lady,computer],['Water']),-Infinity,'Blastoise is not a Pokemon V');
});
const sets=['sv4','base1','bw4','sm6','swsh1'];
const rows=C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
const opts={sets,focusCardId:moon,types:['Darkness'],style:'competitive'};
function legal(inv,options=opts){const r=B.buildDeck(inv,options);assert.ok(r.ok,r.errors?.join(';'));assert.ok(D.validateDraft(r.cards,inv,{requireFull:true}).ok);return r;}
test('focused Roaring Moon discovers and reserves a cross-era Sada package',()=>{
 for(const style of ['competitive','random']){const r=legal(rows,{...opts,style,randomSeed:17});const p=r.plan.trainerResourceEngines.find(p=>C.cardById(p.cardId).name==="Professor Sada's Vitality");assert.ok(p,style);assert.equal(p.type,'Darkness');assert.ok(p.sources.length&&p.outlets.length);assert.ok([p.cardId,...p.sources,...p.outlets].every(id=>r.cards.includes(id)));}
});
test('missing discard supply or outlet removes Sada without losing the requested anchor',()=>{
 for(const pred of [c=>S.trainerEngineSupply(c,'Darkness'),c=>S.trainerEngineOutlet(c,'Darkness')]){
  const inv=rows.filter(r=>!pred(C.cardById(r.gameplayId)));const r=legal(inv);assert.ok(r.cards.includes(moon));assert.ok(!r.cards.some(id=>C.cardById(id).name==="Professor Sada's Vitality"));
 }
});
test('resource-dependent Trainer audit reports missing setup in manually supplied lists',()=>{
 const bad=S.report([moon,sada].map(C.cardById),['Darkness']);assert.ok(bad.dead.includes("Professor Sada's Vitality"));const good=S.report([moon,sada,lady,computer].map(C.cardById),['Darkness']);assert.ok(!good.dead.includes("Professor Sada's Vitality"));
});
const core=require('../app/src/main/assets/tcgp-battle-core.js');
const slot=(cardId,uid,energy={})=>({cardId,uid,stack:[cardId],damage:0,energy,specialEnergy:[],conditions:{},tool:null,extraTools:[],playedOnSideTurn:1});
for(const side of ['player','opponent'])test(side+' Energy Search -> Computer Search -> Sada actually powers Ancient attackers',()=>{
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:773,firstSide:'player',playerEnergyTypes:['Darkness'],opponentEnergyTypes:['Darkness']});s.phase='battle';s.activeSide=side;s.turnNumber=7;
 const us=s.sides[side],them=s.sides[side==='player'?'opponent':'player'];us.turnCount=4;us.active=slot(moon,'moon',{Darkness:2});us.bench=[{...slot('sv4-123','bonnet'),benchSlot:0}];us.hand=[{cardId:'swsh1-161',uid:'search1'},{cardId:'swsh1-161',uid:'search2'},{cardId:computer,uid:'computer'},{cardId:sada,uid:'sada'}];us.energySupply=Array(8).fill('Darkness');us.nextEnergyType='Darkness';us.discard=[];us.energyDiscard={};them.active=slot('base1-4','foe');them.bench=[];
 const action=(type,pred=()=>true)=>{const who=s.choiceSide||side;const a=core.legalActions(s,who).find(x=>x.type===type&&pred(x));assert.ok(a,`${type}: ${JSON.stringify(core.legalActions(s,who))}`);core.applyAction(s,who,a);};
 const resolve=(pickEnergy=false)=>{let n=0;while(s.phase==='effectChoice'&&n++<30){const who=s.choiceSide||side;const actions=core.legalActions(s,who);const chosen=pickEnergy?actions.find(a=>!a.choiceSkip&&Number.isInteger(a.choiceHandIndex)&&C.cardById(us.hand[a.choiceHandIndex]?.cardId)?.basicEnergy):null;const a=chosen||actions.find(a=>!a.choiceSkip);assert.ok(a);core.applyAction(s,who,a);}assert.notEqual(s.phase,'effectChoice');};
 action('trainer',a=>a.cardId==='swsh1-161');resolve();action('trainer',a=>a.cardId==='swsh1-161');resolve();assert.equal(us.hand.filter(r=>C.cardById(r.cardId)?.basicEnergy).length,2);
 action('trainer',a=>a.cardId===computer);resolve(true);assert.equal(us.discard.filter(r=>C.cardById(r.cardId)?.basicEnergy).length+Number(us.energyDiscard.Darkness||0),2);
 const before=us.hand.length;action('trainer',a=>a.cardId===sada);action('effectChoice',a=>a.choiceTarget==='active'&&a.effectEnergyType==='Darkness');action('effectChoice',a=>a.choiceBenchIndex===0&&a.effectEnergyType==='Darkness');
 assert.equal(us.active.energy.Darkness,3);assert.equal(us.bench[0].energy.Darkness,1);assert.equal(us.hand.length,before+2);assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===1));
});
