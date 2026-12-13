// Bridge locked tournament snapshots to the real Classic battle core.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./tcg-classic-tournaments.js'):root.LuckyDexClassicTCGTournaments,node?require('./tcgp-battle-core.js'):root.LuckyDexTCGPBattleCore);
 if(node)module.exports=api;else root.LuckyDexClassicTournamentBattle=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(T,C){
 'use strict';
 const tickets=new WeakSet(),closed=new WeakSet(),journals=new WeakMap();
 function check(ok,msg){if(!ok)throw Error(msg);}
 function seedFor(state,matchId){let seed=state.seed>>>0;for(const ch of matchId)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;return seed;}
 function makeTicket(state,match){
  const battle=C.createBattle({format:'classic',playerDeck:match.player.cards,opponentDeck:match.opponent.cards,playerEnergyTypes:match.player.energyTypes,opponentEnergyTypes:match.opponent.energyTypes,seed:seedFor(state,match.matchId),openingCoinToss:true,manualPlayerSetup:true,playerBirthdayVirtual:true,opponentBirthdayVirtual:true});
  const ticket=Object.freeze({state,match,battle});tickets.add(ticket);journals.set(ticket,{schema:1,matchId:match.matchId,actions:[]});return ticket;
 }
 const copy=x=>JSON.parse(JSON.stringify(x));
 function begin(state,ownedRows){const {state:next,match}=T.startRound(state,ownedRows);return makeTicket(next,match);}
 function stamp(b){return [b.rngState,b.turnNumber,b.phase,b.activeSide,b.log.length,b.winner];}
 function apply(ticket,side,action){guard(ticket.state,ticket,ticket.battle);const saved=copy(action);C.applyAction(ticket.battle,side,action);journals.get(ticket).actions.push({side,action:saved,after:stamp(ticket.battle)});return ticket.battle;}
 function cpuActionCount(ticket){const actions=journals.get(ticket)?.actions||[];let count=0;for(let i=actions.length-1;i>=0;i--){const e=actions[i];if(e.side!=='opponent'||e.after[1]!==ticket.battle.turnNumber||e.action.type==='endTurn')break;count++;}return count;}
 function serializeJournal(ticket){check(tickets.has(ticket),'Unknown tournament battle.');return JSON.stringify(journals.get(ticket));}
 function journal(ticket){return JSON.parse(serializeJournal(ticket));}
 function resume(state,ownedRows,saved,onStart){
  const match=T.activeRound(state,ownedRows);check(saved?.schema===1&&saved.matchId===match.matchId&&Array.isArray(saved.actions),'Missing or mismatched battle checkpoint.');
  const ticket=makeTicket(state,match);let tracker;
  try{tracker=onStart?.(ticket.battle);for(const entry of saved.actions){check(entry&&['player','opponent'].includes(entry.side)&&entry.action&&Array.isArray(entry.after),'Invalid saved battle action.');apply(ticket,entry.side,entry.action);check(JSON.stringify(stamp(ticket.battle))===JSON.stringify(entry.after),'Battle checkpoint no longer matches engine outcomes.');}return ticket;}
  catch(error){tracker?.stop?.();closed.add(ticket);throw Error('Cannot resume saved battle: '+error.message);}
 }
 // Separate autosave is a prefix extension of the main save, never a different match.
 function latestJournal(base,extra){
  check(base?.schema===1&&typeof base.matchId==='string'&&Array.isArray(base.actions),'Invalid base battle checkpoint.');
  if(!extra||extra.matchId!==base.matchId)return base;
  check(extra.schema===1&&Array.isArray(extra.actions),'Invalid battle autosave.');
  const shorter=base.actions.length<=extra.actions.length?base:extra,longer=shorter===base?extra:base;
  check(shorter.actions.every((entry,i)=>JSON.stringify(entry)===JSON.stringify(longer.actions[i])),'Conflicting battle checkpoints; saved data preserved.');return longer;
 }
 function storageKey(scope){return 'luckyDexCupActionsV1:'+scope;}
 function pause(state,ticket,battle){guard(state,ticket,battle);check(battle.phase!=='finished','Complete the finished battle instead.');closed.add(ticket);return state;}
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
 return Object.freeze({begin,complete,leave,pause,apply,journal,serializeJournal,cpuActionCount,resume,latestJournal,storageKey});
});
