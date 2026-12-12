'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const A='../app/src/main/assets/',U=require(A+'tcgp-battle-ui')._test,C=require(A+'tcgp-battle-core'),D=require(A+'tcg-classic-battle-data'),P=require(A+'tcgp-battle-decks');
const guide=U.battleTurnGuide;
function fixture(format='classic'){
 const deck=format==='classic'?D.CLASSIC30_LOANER_DECK:P.LOANER_PLAYER_DECK;
 const s=C.createBattle({format,playerDeck:deck,opponentDeck:deck,seed:12,firstSide:'player'});
 s.phase='battle';s.activeSide='player';s.turnNumber=5;s.sides.player.turnCount=3;return s;
}
test('normal-turn advice comes only from the actual menu, including ready Energy and distinct Bench attack guidance',()=>{
 const s=fixture(),copy=JSON.stringify(s);
 assert.match(guide(s,[{type:'attach'},{type:'attack'}]).hint,/Energy ready · Tap Active to attack/);
 assert.match(guide(s,[{type:'attack',sourceUid:'bench'}]).hint,/Tap Pokémon to attack/);
 assert.match(guide(s,[{type:'trainer',handIndex:0}]).hint,/playable hand card/);
 assert.equal(guide(s,[{type:'endTurn'}]).hint,'End turn when ready');
 assert.equal(guide(s,[],{busy:true}).hint,'Resolving the last move…');assert.equal(JSON.stringify(s),copy);
});
test('CPU status distinguishes paused, pending and presentation; mandatory choice phases retain their own UI',()=>{
 const s=fixture();s.activeSide='opponent';assert.equal(guide(s,[]).title,'CPU PAUSED');assert.match(guide(s,[]).hint,/Resume CPU/);assert.equal(guide(s,[],{pending:true}).title,'CPU TURN');assert.match(guide(s,[],{pending:true}).hint,/choosing/);assert.equal(guide(s,[],{busy:true}).title,'CPU TURN');
 for(const phase of ['setup','effectChoice','promote','finished']){s.phase=phase;assert.equal(guide(s,[]),null);}
});
test('event text is escaped and the regular guide returns when no event is present',()=>{
 const g={title:'YOUR TURN',tone:'player',hint:'Tap Active to attack'};
 assert.match(U.liveTurnHintHtml(g,'<card>','opponent','',''),/tcgp-live-turn-hint tcgp-live-action-event is-cpu/);
 assert.match(U.liveTurnHintHtml(g,'<card>','opponent','',''),/&lt;card&gt;/);
 assert.doesNotMatch(U.liveTurnHintHtml(g,'<card>','opponent','',''),/<card>/);
 assert.match(U.liveTurnHintHtml(g,'',null,'',''),/Tap Active to attack/);
 assert.equal(U.liveTurnHintHtml(null,'',null,'',''),'');
});
test('real Classic and Pocket menus retain their exact End Turn action index; HP label remains numeric with maximum metadata',()=>{
 for(const format of ['classic','pocket']){
  const s=fixture(format),actions=C.legalActions(s,'player');U.setCurrentBattleForTests(s,actions);
  const html=U.liveMidControlsHtml('YOUR TURN','');assert.match(html,/YOUR TURN/);const i=actions.findIndex(a=>a.type==='endTurn');assert.ok(i>=0);assert.match(html,new RegExp('data-action-index="'+i+'">END TURN'));
  const slot=s.sides.player.active;assert.ok(slot);const info=U.hpInfo(slot,'player');const card=U.liveCardHtml(slot,{side:'player',zone:'active',showActions:false});assert.match(card,new RegExp('data-max-hp="'+info.hp+'"'));assert.match(card,new RegExp('aria-label="'+info.left+' of '+info.hp+' HP"'));
 }
});
test('attack sheet retains legal action index and an explanation for a blocked attack',()=>{
 const s=fixture();s.sides.player.active=C.makePokemonSlot('base1-58',0);s.sides.player.active.energy={Lightning:4};let actions=C.legalActions(s,'player');U.setCurrentBattleForTests(s,actions);U.setBattleOverlayForTests('pokemon-actions');U.setPokemonActionSpecForTests({side:'player',zone:'active',index:0});let html=U.livePokemonActionsOverlayHtml();assert.match(html,/\d+ \/ \d+ HP/);assert.match(html,/Ready ·/);assert.ok(actions.some((a,i)=>a.type==='attack'&&html.includes('data-action-index="'+i+'"')));
 s.sides.player.active.energy={};actions=C.legalActions(s,'player');U.setCurrentBattleForTests(s,actions);html=U.livePokemonActionsOverlayHtml();assert.match(html,/Unavailable ·/);assert.match(html,/data-tcgp-action="explain-unavailable"/);U.setBattleOverlayForTests(null);
});
