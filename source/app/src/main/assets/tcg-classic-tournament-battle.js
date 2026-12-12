// Bridge locked tournament snapshots to the real Classic battle core.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./tcg-classic-tournaments.js'):root.LuckyDexClassicTCGTournaments,node?require('./tcgp-battle-core.js'):root.LuckyDexTCGPBattleCore);
 if(node)module.exports=api;else root.LuckyDexClassicTournamentBattle=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(T,C){
 'use strict';
 const tickets=new WeakSet(),closed=new WeakSet();
 function check(ok,msg){if(!ok)throw Error(msg);}
 function seedFor(state,matchId){let seed=state.seed>>>0;for(const ch of matchId)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;return seed;}
 function begin(state,ownedRows){
  const {state:next,match}=T.startRound(state,ownedRows);
  // No normal random opponent generation or birthday overrides; both decks and zones come from the cup.
  const battle=C.createBattle({format:'classic',playerDeck:match.player.cards,opponentDeck:match.opponent.cards,playerEnergyTypes:match.player.energyTypes,opponentEnergyTypes:match.opponent.energyTypes,seed:seedFor(state,match.matchId),openingCoinToss:true,manualPlayerSetup:true,playerBirthdayVirtual:true,opponentBirthdayVirtual:true});
  const ticket=Object.freeze({state:next,match,battle});tickets.add(ticket);return ticket;
 }
 function guard(state,ticket,battle){
  check(tickets.has(ticket)&&!closed.has(ticket),'Unknown or already closed tournament battle.');
  check(state===ticket.state&&T.view(state).activeMatchId===ticket.match.matchId,'Stale tournament state.');
  check(battle===ticket.battle&&battle.format==='classic','Unexpected battle instance.');
 }
 function complete(state,ticket,battle){
  guard(state,ticket,battle);
  check(battle.phase==='finished'&&['player','opponent','draw'].includes(battle.winner),'Tournament battle is not finished.');
  const finish=battle.log?.findLast?.(e=>e.type==='finish')??[...(battle.log||[])].reverse().find(e=>e.type==='finish');
  check(finish&&finish.winner===battle.winner&&finish.reason===battle.reason&&finish.turnNumber===battle.turnNumber,'Missing matching terminal engine event.');
  const next=T.recordResult(state,{matchId:ticket.match.matchId,winner:battle.winner});closed.add(ticket);return next;
 }
 function leave(state,ticket,battle){
  guard(state,ticket,battle);
  if(battle.phase==='finished')return complete(state,ticket,battle);
  const next=T.interrupt(state,ticket.match.matchId);closed.add(ticket);return next;
 }
 return Object.freeze({begin,complete,leave});
});
