'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const D=require('../app/src/main/assets/tcg-classic-battle-data'),O=require('../app/src/main/assets/tcg-classic-opponents'),B=require('../app/src/main/assets/tcg-classic-deck-builder'),fx=require('../app/src/main/assets/tcgp-battle-effects');
const pairs={"172":["sv6pt5-22","https://pkmncards.com/wp-content/uploads/svbsp_en_172_std.jpg"],"177":["sv6-141","https://pkmncards.com/wp-content/uploads/svbsp_en_177_std.jpg"],"196":["sv3-125","https://pkmncards.com/wp-content/uploads/svbsp_en_196_std.jpg"],"200":["sv7-113","https://pkmncards.com/wp-content/uploads/svbsp_en_200_std.jpg"],"203":["sv10-82","https://pkmncards.com/wp-content/uploads/svbsp_en_203_std.jpg"],"204":["sv10-104","https://pkmncards.com/wp-content/uploads/svbsp_en_204_std.jpg"],"205":["sv10-81","https://pkmncards.com/wp-content/uploads/svbsp_en_205_std.jpg"],"206":["sv10-137","https://pkmncards.com/wp-content/uploads/svbsp_en_206_std.jpg"],"207":["sv10-143","https://pkmncards.com/wp-content/uploads/svbsp_en_207_std.jpg"],"208":["zsv10pt5-12","https://pkmncards.com/wp-content/uploads/svbsp_en_208_std.jpg"],"209":["zsv10pt5-33","https://pkmncards.com/wp-content/uploads/SVP_209_R_EN.png"],"210":["rsv10pt5-78","https://pkmncards.com/wp-content/uploads/SVP_210_R_EN.png"],"211":["rsv10pt5-43","https://pkmncards.com/wp-content/uploads/SVP_211_R_EN.png"],"212":["zsv10pt5-39","https://pkmncards.com/wp-content/uploads/SVP_212_R_EN.png"],"216":["sv10-81","https://pkmncards.com/wp-content/uploads/svbsp_en_216_std.jpg"],"217":["sv10-119","https://pkmncards.com/wp-content/uploads/svbsp_en_217_std.jpg"],"218":["sv10-150","https://pkmncards.com/wp-content/uploads/svbsp_en_218_std.jpg"],"219":["sv8pt5-96","https://pkmncards.com/wp-content/uploads/svbsp_en_219_std.jpg"],"220":["sv8pt5-96","https://pkmncards.com/wp-content/uploads/svbsp_en_220_std.jpg"],"221":["sv8pt5-122","https://pkmncards.com/wp-content/uploads/svbsp_en_221_std.jpg"],"222":["sv8pt5-122","https://pkmncards.com/wp-content/uploads/svbsp_en_222_std.jpg"],"223":["sv8pt5-122","https://pkmncards.com/wp-content/uploads/svbsp_en_223_std.jpg"],"224":["svp-150","https://pkmncards.com/wp-content/uploads/svbsp_en_224_std.jpg"]};
const omitted=new Set(['id','setId','number','rarity','image','imageLarge','reprintOf']);
const mechanics=c=>Object.fromEntries(Object.entries(c).filter(([k])=>!omitted.has(k)));
for(const [n,[original,image]] of Object.entries(pairs))test('SVP '+n+' exact mechanics, distinct print and ownership mapping',()=>{
 const id='svp-'+n,c=D.cardById(id);assert.ok(c?.battleEnabled&&c.deckEligible);assert.equal(c.reprintOf,original);assert.equal(c.image,image);assert.equal(c.imageLarge,image);assert.deepEqual(mechanics(c),mechanics(D.cardById(original)));
 for(const row of [{id},{id:'library:svp:'+n},{id:'svbsp-'+n},{_libraryCanonicalId:'svbsp-'+n},{_librarySetKey:'svbsp',localId:n}])assert.equal(D.projectOwnedCards([{...row,quantity:2}])[0]?.gameplayId,id,JSON.stringify(row));
 for(const e of [c.effect,...(c.attacks||[]).map(x=>x.effect),...(c.abilities||[]).map(x=>x.effect)].filter(Boolean))assert.deepEqual(fx.validateEffect(e),[]);
 assert.ok(B.allowedInSetPool(c,['svp','sv1']));
});
test('expanded promo count and stable unrestricted Expert pool',()=>{const c=D.coverage().svPromos;assert.equal(c.total,225);assert.ok(c.enabled>=206);const s=D.SETS.find(s=>s.id==='svp');assert.equal(s.cardCount,c.enabled);assert.equal(s.complete,c.enabled===c.total);const rows=Object.keys(pairs).map(n=>({gameplayId:'svp-'+n,quantity:4}));assert.deepEqual(O.expertPoolRows(rows,true),[]);assert.equal(O.expertPoolRows(rows,false),rows);});

const data=D,core=require('../app/src/main/assets/tcgp-battle-core');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless'].includes(t));
const ref=(cardId,uid)=>({cardId,uid});
const slot=(id,uid,benchSlot)=>({...core.makePokemonSlot(id,1,uid),...(benchSlot===undefined?{}:{benchSlot})});
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
function scene(side,id){
 const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:types,opponentEnergyTypes:types});
 s.phase='battle';s.activeSide=side;s.turnNumber=8;
 for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=slot(who===side?id:'sv10-104',who+'a');b.active.energy={};b.bench=[slot('sv10-104',who+'b',0),slot('sv10-104',who+'c',1)];b.hand=[];b.discard=[];b.energySupply=[];b.energyDiscard={};b.deck=Array.from({length:10},(_,i)=>ref('sv1-30',who+'d'+i));}
 return {s,us:s.sides[side],them:s.sides[foe]};
}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
function finish(s,choose){for(let i=0;i<30&&s.phase==='effectChoice';i++){const who=s.choiceSide;const choices=core.legalActions(s,who);const a=choose?.(choices)||choices.find(x=>x.type==='effectChoice'&&!x.choiceSkip)||choices.find(x=>x.type==='effectChoice'&&x.choiceSkip);assert.ok(a,JSON.stringify(choices));core.applyAction(s,who,a);}assert.notEqual(s.phase,'effectChoice');}
function attack(s,side,index,choose){act(s,side,a=>a.type==='attack'&&a.attackIndex===index);finish(s,choose);}
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);finish(s);}
function neutral(them){them.active=slot('sv10-119',them.active.uid);return them.active;}
const rocketEnergy=uid=>({cardId:'sv10-182',uid,provides:{Psychic:1,Darkness:1}});
const set=(board,id)=>board.active=slot(id,board.active.uid);

for(const side of ['player','opponent']){
 test(side+' Power Saver requires four Rocket Pokémon including Active and Erasure Ball pays physical cards on Bench',()=>{
  const {s,us,them}=scene(side,'svp-205');us.active.energy={Psychic:3};us.bench=[slot('sv10-125','rocket1',0),slot('sv10-123','rocket2',1),slot('sv10-1','other',2)];assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'));
  us.bench[2]=slot('sv10-70','rocket3',2);us.bench[0].energy={Darkness:1};us.bench[1].specialEnergy=[rocketEnergy('pay')];const d=set(them,'sv10-31');attack(s,side,0);assert.equal(d.damage,280);assert.equal(us.bench[0].energy.Darkness,0);assert.equal(us.bench[1].specialEnergy.length,0);assert.ok(us.discard.some(r=>r.uid==='pay'));assert.equal(us.active.energy.Psychic,3);
 });
 test(side+' Erasure Ball can keep all bench Energy',()=>{const {s,us,them}=scene(side,'svp-216');us.active.energy={Psychic:3};us.bench=[slot('sv10-125','r1',0),slot('sv10-123','r2',1),slot('sv10-70','r3',2)];us.bench[0].energy={Darkness:1};const d=set(them,'sv10-31');attack(s,side,0,cs=>cs.find(a=>a.choiceSkip));assert.equal(d.damage,160);assert.equal(us.bench[0].energy.Darkness,1);});

}
for(const side of ['player','opponent']){
 test(side+' Haughty Order reveals only ten, copies without paying printed cost, shuffles without losing cards',()=>{const {s,us,them}=scene(side,'svp-218');us.active.energy={Colorless:2};them.active=slot('sv10-145','durable');them.deck=[ref('sv10-136','first'),...Array.from({length:9},(_,i)=>ref('sv10-176','item'+i)),ref('sv10-145','hidden')];const before=them.deck.map(r=>r.uid).sort();act(s,side,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(s.phase,'effectChoice');assert.ok(!core.legalActions(s,side).some(a=>a.choiceCardId==='sv10-145'));finish(s,choices=>choices.find(a=>a.choiceCardId==='sv10-136'));assert.equal(them.active.damage,180);assert.ok(them.bench.some(p=>p.damage===30));assert.deepEqual([...them.deck,...them.hand].map(r=>r.uid).sort(),before);});
 test(side+' Haughty Order may decline copying',()=>{const {s,us,them}=scene(side,'svp-218');us.active.energy={Colorless:2};const target=them.active;attack(s,side,0,cs=>cs.find(a=>a.choiceSkip));assert.equal(target.damage,0);});

}

for(const side of ['player','opponent']){
 test(side+' Gothitelle resets opposing hand once and equal hands boost damage',()=>{const {s,us,them}=scene(side,'svp-211');us.active.energy={Psychic:2};them.active=slot('sv10-81','target');them.hand=Array.from({length:5},(_,i)=>ref('rsv10pt5-1','foehand'+i));us.hand=Array.from({length:3},(_,i)=>ref('rsv10pt5-1','ownhand'+i));act(s,side,a=>a.type==='ability');finish(s);assert.equal(them.hand.length,3);assert.equal(us.hand.length,3);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));attack(s,side,0);assert.equal(them.active.damage,180);});
}
