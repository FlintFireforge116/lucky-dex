'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const core=require('../app/src/main/assets/tcgp-battle-core.js');
const data=require('../app/src/main/assets/tcg-classic-battle-data.js');
const fx=require('../app/src/main/assets/tcgp-battle-effects.js');
const sm3=require('../app/src/main/assets/tcg-classic-burning-shadows.js');
const dummy={id:'sm3-stage4-dummy',kind:'pokemon',name:'Stage 4 dummy',stage:'Basic',hp:4000,types:['Colorless'],retreat:1,battleEnabled:true,attacks:[{name:'Test hit',cost:'C',damage:300,effect:{type:'noop'}}]};
const original=data.cardById;
function withDummy(fn){data.cardById=id=>id===dummy.id?dummy:original(id);try{return fn();}finally{data.cardById=original;}}
function slot(id,uid,energy={}){return {uid,cardId:id,stack:[id],damage:0,energy:{...energy},specialEnergy:[],conditions:{},locks:[],tool:null,extraTools:[],playedOnSideTurn:1};}
function setup(id='sm3-1',side='player'){
 const s=core.createBattle({format:'classic',playerDeck:data.CLASSIC30_LOANER_DECK,opponentDeck:data.CLASSIC30_LOANER_DECK,seed:19,firstSide:side,playerEnergyTypes:['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Fairy'],opponentEnergyTypes:['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Fairy']});
 s.phase='battle';s.activeSide=side;s.turnNumber=7;
 for(const [who,ss] of Object.entries(s.sides)){ss.turnCount=4;ss.hand=[];ss.deck=[{uid:who+'d1',cardId:'sm3-1'},{uid:who+'d2',cardId:'sm3-2'},{uid:who+'d3',cardId:'sm3-3'},{uid:who+'d4',cardId:'sm3-4'}];ss.discard=[];ss.bench=[];ss.energySupply=['Grass','Grass','Fire','Fire','Fire','Fire','Darkness'];ss.energyDiscard={Water:1,Darkness:2};ss.energyUsed=true;ss.handEnergyUsed=true;ss.supporterUsed=false;}
 s.sides[side].active=slot(id,side+'active',{Grass:4,Fire:4,Water:4,Lightning:4,Psychic:4,Fighting:4,Darkness:4,Fairy:4});
 s.sides[side].bench=[slot('sm3-1',side+'bench',{})];
 const other=side==='player'?'opponent':'player';s.sides[other].active=slot(dummy.id,other+'active',{Water:2});s.sides[other].bench=[slot(dummy.id,other+'bench',{})];
 return s;
}
function choose(s,side,pred){const opts=core.legalActions(s,side),found=opts.find(pred);assert.ok(found,'Missing action: '+side+' state '+s.phase+' '+JSON.stringify(s.pendingChoice)+' available '+JSON.stringify(opts.slice(0,8)));core.applyAction(s,side,found);return found;}
function resolve(s,picks=[]){for(let n=0;s.phase==='effectChoice'&&n<50;n++){const side=s.pendingChoice?.side||s.activeSide,fn=picks.shift()||(()=>true);choose(s,side,fn);}assert.notEqual(s.phase,'effectChoice','Stuck choice');}
const S=require('../app/src/main/assets/tcg-deck-synergy.js');
for(const id of ['sm3-128','sm4-121'])for(const owner of ['player','opponent'])test(`${id} ${owner}: real KO uses shared Baton choice and conserves three units`,()=>withDummy(()=>{
 const foe=owner==='player'?'opponent':'player',s=setup('sm3-1',foe),own=s.sides[owner];
 own.active=slot('sm3-1','victim',{Grass:4});own.active.tool={uid:'baton',cardId:id};own.bench=[slot('sm3-1','receiver',{})];
 s.sides[foe].active=slot(dummy.id,'hit',{Colorless:1});
 choose(s,foe,a=>a.type==='attack');assert.equal(s.pendingChoice?.effect?.rule,'wishfulBaton');
 resolve(s,[a=>a.choiceOption===3,a=>a.choiceTarget==='bench']);
 assert.equal([own.active,...own.bench].find(p=>p?.uid==='receiver').energy.Grass,3);
 assert.ok(own.discard.some(r=>r.uid==='baton'&&r.cardId===id));
 assert.equal(s.log.filter(l=>l.type==='sm3WishfulBaton').length,3);
}));
test('Baton reprints have identical metadata; older consumable Tools and Time Shard preserve distinct destinations',()=>{
 const route=id=>S.preservationRoutes(data.cardById(id))[0];
 assert.deepEqual(route('sm4-121'),route('sm3-128'));
 assert.deepEqual(route('sv1-174'),route('bw4-87'));
 assert.equal(route('neo4-93').discardTool,true);assert.equal(route('ex6-91').nonExRecipient,true);
 assert.deepEqual(route('ecard2-135'),{kind:'rescueEnergy',basic:2,destination:'hand',trigger:'opponentAttackDamage'});
 for(const id of ['sm4-121','sv1-174','neo4-93','ex6-91','ecard2-135']){
  assert.ok(!S.metadata(data.cardById(id)).roles.includes('energy'));
  assert.deepEqual(S.preservationRoutes({...data.cardById(id),battleFormat:'pocket'}),[]);
 }
});
test('consumable preservation receives less credit than persistent sharing and requires matching attack costs',()=>{
 const p=data.cardById('base1-58'),q=data.cardById('base2-11'),ctx=S.context([p,q],['Lightning']);
 const score=id=>S.trainerScore(data.cardById(id),ctx);
 assert.ok(score('sv1-174')>score('neo4-93'));
 const x={...p,id:'test-fire-only',attacks:[{cost:'R',damage:20}]},y={...p,id:'test-water-only',attacks:[{cost:'W',damage:20}]};
 const mixed=S.context([x,y],['Fire','Water']),matched=S.context([x,x],['Fire','Water']);
 assert.ok(S.trainerScore(data.cardById('sm4-121'),matched)>S.trainerScore(data.cardById('sm4-121'),mixed));
});
