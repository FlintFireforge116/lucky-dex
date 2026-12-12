'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const p='../app/src/main/assets/',core=require(p+'tcgp-battle-core'),data=require(p+'tcgp-battle-data'),classic=require(p+'tcg-classic-battle-data'),ui=require(p+'tcgp-battle-ui');
function scene(){
 const s=core.createBattle({format:'classic',playerDeck:classic.CLASSIC30_LOANER_DECK,opponentDeck:classic.CLASSIC30_LOANER_DECK,firstSide:'player',seed:1,playerEnergyTypes:['Grass'],opponentEnergyTypes:['Grass']});
 s.phase='battle';s.activeSide='player';s.turnNumber=5;const p=s.sides.player;p.turnCount=3;p.active=core.makePokemonSlot('sv1-7',1,'tropius');p.active.energy={Grass:2};p.bench=[{...core.makePokemonSlot('sv1-1',1,'first'),benchSlot:0,damage:20},{...core.makePokemonSlot('sv1-2',1,'second'),benchSlot:2,damage:50}];s.sides.opponent.active=core.makePokemonSlot('sv1-1',1,'foe');return s;
}
function actions(s){return core.legalActions(s,'player').filter(a=>a.type==='attack'&&a.attackIndex===0);}
function overlay(s,a){ui._test.setCurrentBattleForTests(s,a);ui._test.setBattleOverlayForTests('context-actions',a.map((_,i)=>i));return ui._test.liveContextActionsOverlayHtml();}
test('Fresh-Picked Fruit selects real friendly Bench slots, and heals only the tapped Pokémon',()=>{
 const s=scene(),a=actions(s);assert.deepEqual(a.map(x=>x.benchIndex),[0,2]);const html=overlay(s,a);
 assert.match(html,/Tap the Pokémon you want to target on the board/);assert.doesNotMatch(html,/tcgp-live-context-card/);
 for(const [idx,slot] of s.sides.player.bench.entries()){assert.deepEqual(ui._test.contextualBoardActions(a,'player','bench',slot.benchSlot),[idx]);assert.match(ui._test.pokemonInteractionAttrs('player','bench',slot.benchSlot,slot),/choose-board-card/);}
 assert.deepEqual(ui._test.contextualBoardActions(a,'player','bench',1),[]);assert.deepEqual(ui._test.contextualBoardActions(a,'opponent','active',0),[]);
 core.applyAction(s,'player',a[1]);assert.equal(s.sides.player.bench[0].damage,20);assert.equal(s.sides.player.bench[1].damage,0);
});
test('Ability source is not mistaken for its effect target; missing slots cannot be selected',()=>{
 const s=scene(),a={type:'ability',target:'active',effectTarget:'bench',effectBenchIndex:2};assert.deepEqual(ui._test.boardTargetForAction(s,a),{side:'player',zone:'bench',index:2});assert.equal(ui._test.boardTargetForAction(s,{type:'ability',target:'active'}),null);assert.equal(ui._test.boardTargetForAction(s,{type:'attack',target:'bench',benchIndex:1}),null);
});
test('Multiple actions with different meanings stay in chooser; actual target artwork and position are displayed',()=>{
 const s=scene(),a=actions(s);a[1]={...a[1],effectEnergyType:'Grass'};const html=overlay(s,a);
 assert.match(html,/Choose a play/);assert.match(html,/Target: Pineco · Your Bench 1/);assert.match(html,/Target: Heracross · Your Bench 3/);
 assert.match(html,/sv1\/1\.png/);assert.match(html,/sv1\/2\.png/);assert.doesNotMatch(html,/sv1\/7\.png/);assert.deepEqual(ui._test.contextualBoardActions(a,'player','bench',0),[]);
});
test('Same-name cards are distinct physical targets, not matched by artwork or name',()=>{
 const s=scene();s.sides.player.bench[1].cardId=s.sides.player.bench[0].cardId;const a=actions(s);assert.match(overlay(s,a),/Tap the Pokémon/);assert.deepEqual(ui._test.contextualBoardActions(a,'player','bench',2),[1]);
});
test('Every print shows the adapted condition and retains the exact printed wording separately',()=>{
 for(const id of ['238','239','261','262','276','277']){const c=data.cardById('swsh8-'+id),girl=c.name==='Schoolgirl',html=ui.cardRulesHtml(c);assert.match(html,/LuckyDex five-Prize rule/);assert.ok(html.includes(girl?'1, 3, or 5 Prize cards remaining':'2 or 4 Prize cards remaining'));assert.ok(c.printedText.includes(girl?'2, 4, or 6':'1, 3, or 5'));assert.deepEqual(c.effect.effects.slice(1).map(e=>e.condition.amount),girl?[1,3,5]:[2,4]);}
});
