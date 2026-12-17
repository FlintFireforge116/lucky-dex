'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),B=require(A+'tcg-classic-deck-builder'),M=require(A+'snap99-collection'),core=require(A+'tcgp-battle-core');
const sn='SNAP99-143',fl='SNAP99-flute';
const owned=M.hydrate().cards.map(c=>({...c,count:4})),rows=C.projectOwnedCards(owned);
const noFlute=rows.filter(r=>r.gameplayId!==fl),row=(id,quantity=4)=>({gameplayId:id,quantity});
const build=(pool,style,opts={})=>B.buildDeck(pool,{sets:['SNAP99'],style,randomSeed:17,...opts});
for(const style of ['competitive','random']){
 test(style+' focused Snorlax reserves Flute copies',()=>{const d=build(rows,style,{focusCardId:sn});a.ok(d.ok,d.errors?.join(';'));a.ok(d.cards.includes(sn));a.ok(d.cards.filter(id=>id===fl).length>=2);a.ok(C.validateDeck(d.cards,{owned}).ok);});
 test(style+' missing cure rejects focused Snorlax',()=>{const d=build(noFlute,style,{focusCardId:sn});a.equal(d.ok,false);a.match(d.errors.join(';'),/sleep recovery/i);});
 test(style+' mixed-set Full Heal substitutes for Flute',()=>{const d=build([...noFlute,row('base1-82')],style,{sets:['SNAP99','base1'],focusCardId:sn});a.ok(d.ok,d.errors?.join(';'));a.ok(d.cards.includes(sn));a.ok(d.cards.includes('base1-82'));});
 test(style+' retained non-core Snorlax gets recovery',()=>{const d=build(rows,style,{types:['Water'],focusCardId:'SNAP99-130',cards:[sn]});a.ok(d.ok,d.errors?.join(';'));a.ok(d.cards.includes(sn));a.ok(d.cards.includes(fl));});
 test(style+' retained Snorlax without cure is not silently removed',()=>{const d=build(noFlute,style,{types:['Water'],focusCardId:'SNAP99-130',cards:[sn]});a.equal(d.ok,false);a.match(d.errors.join(';'),/sleep recovery/i);});
 test(style+' one owned Flute suffices without inventing copies',()=>{const d=build([...noFlute,row(fl,1)],style,{focusCardId:sn});a.ok(d.ok,d.errors?.join(';'));a.ok(d.cards.includes(sn));a.equal(d.cards.filter(id=>id===fl).length,1);});
 test(style+' unowned or out-of-set recovery does not qualify',()=>{const d=build([...noFlute,row('base1-82'),row(fl,0)],style,{focusCardId:sn});a.equal(d.ok,false);a.match(d.errors.join(';'),/sleep recovery/i);});
 test(style+' no cure in fresh unrestricted pool means no Snorlax',()=>{const d=build(noFlute,style,{types:['Colorless']});a.ok(d.ok,d.errors?.join(';'));a.ok(!d.cards.includes(sn));});
}
// Exercise actual Trainer effects while Snorlax is asleep. A mere healing
// effect or a card with opponent-only targeting must not count as a cure.
const cures=C.CARDS.filter(c=>B.sleepRecoveryRank(c)>0);
for(const card of cures)test('live recovery '+card.id+' '+card.name,()=>{
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:32,firstSide:'player',manualPlayerSetup:false});s.phase='battle';s.setupSide=null;s.activeSide='player';s.turnNumber=8;
 const us=s.sides.player,them=s.sides.opponent;us.turnCount=4;us.active=core.makePokemonSlot(sn,1,'sn');us.active.energy={Water:4};us.active.conditions={sleep:true};us.active.damage=20;us.bench=[];us.hand=[{cardId:card.id,uid:'cure'}];us.supporterUsed=false;them.active=core.makePokemonSlot('SNAP99-130',1,'foe');them.bench=[];
 a.ok(!core.legalActions(s,'player').some(x=>x.type==='attack'));const action=core.legalActions(s,'player').find(x=>x.type==='trainer'&&x.cardId===card.id);a.ok(action,'cure not playable');core.applyAction(s,'player',action);
 for(let i=0;i<20&&s.phase==='effectChoice';i++){const choice=core.legalActions(s,s.choiceSide).find(x=>x.type==='effectChoice'&&!x.choiceSkip);a.ok(choice);core.applyAction(s,s.choiceSide,choice);}
 a.ok(!us.active.conditions.sleep,'still asleep');a.ok(core.legalActions(s,'player').some(x=>x.type==='attack'),'attack still unavailable');
});
test('generic healing, one-way switching, delayed berries and opponent-only status effects are not direct cures',()=>{for(const id of ['SNAP99-food','base1-95','neo1-94','swsh1-168','neo4-104','SNAP99-sleeping-snorlax'])a.equal(B.sleepRecoveryRank(C.cardById(id)),0,id);});
test('manual deck validation remains unchanged',()=>{const d=build(rows,'competitive',{focusCardId:sn});a.ok(d.ok);const ids=d.cards.slice();for(let i=0;i<ids.length;i++)if(ids[i]===fl){const replacement=rows.find(r=>{const c=C.cardById(r.gameplayId);return c.kind==='trainer'&&c.trainerType==='Item'&&c.id!==fl&&!ids.includes(c.id)&&!B.sleepRecoveryRank(c);});a.ok(replacement);ids[i]=replacement.gameplayId;}a.ok(C.validateDeck(ids,{owned}).ok);a.ok(!ids.some(id=>B.sleepRecoveryRank(C.cardById(id))));const filled=build(rows,'competitive',{cards:ids,focusCardId:sn});a.equal(filled.ok,false);});
test('fresh automatic deck sweeps never return an unsupported Snorlax',()=>{for(const style of ['competitive','random'])for(const randomSeed of [1,2,3,4,5,6,7,8]){const d=build(rows,style,{types:['Colorless'],randomSeed});a.ok(d.ok,d.errors?.join(';'));if(d.cards.includes(sn))a.ok(d.cards.some(id=>B.sleepRecoveryRank(C.cardById(id))>0));}});
