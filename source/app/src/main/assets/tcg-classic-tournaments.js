// Classic30 four-round cup state. UI, storage and battle-result adapter are separate.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./tcg-classic-battle-data.js'):root.LuckyDexClassicTCGBattleData,node?require('./tcg-classic-decks.js'):root.LuckyDexClassicTCGDecks,node?require('./tcg-classic-rulesets.js'):root.LuckyDexClassicTCGRulesets,node?require('./tcg-classic-opponents.js'):root.LuckyDexClassicTCGOpponents);
 if(node)module.exports=api;
 if(root)root.LuckyDexClassicTCGTournaments=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(D,K,R,O){
 'use strict';
 const TIERS=Object.freeze(['Beginner','Intermediate','Advanced','Expert']);
 const trusted=new WeakSet();
 const TEST_SAVE_KEY="tcgClassicTournamentTestLab";
 let cpuRows;
 function cpuInventory(){return cpuRows??=D.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:c.setId==='pl4'&&(/^AR[1-9]$/.test(String(c.number))||['94','95','96'].includes(String(c.number)))?30:4}));}
 function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
 function requireThat(ok,message){if(!ok)throw new Error(message);}
 function checkDeck(deck,rules,rows,difficulty){
  requireThat(Array.isArray(rows),'An explicit card inventory is required.');
  requireThat(deck&&Array.isArray(deck.cards)&&Array.isArray(deck.energyTypes),'A full deck and explicit Energy Zone are required.');
  const cards=deck.cards.map(id=>{requireThat(typeof id==='string'&&D.cardById(id),'Unknown card ID.');return D.cardById(id).id;});
  const energyTypes=deck.energyTypes.slice();
  const v=R.validate(cards,rules,energyTypes);
  requireThat(v.ok,v.errors.join(' '));
  requireThat(R.challengeWitness(rows,rules,{ok:true,cards,energyTypes}),'Deck ownership or Energy Zone validation failed.');
  const ready=K.readiness({cards,energyTypes,energyMode:'generated'},rows);
  requireThat(ready.ok,ready.errors.join(' '));
  if(difficulty)requireThat(O.deckMatchesDifficulty(cards,difficulty),'Deck violates '+difficulty+' eligibility.');
  return freeze({cards,energyTypes});
 }
 function header(input){
  requireThat(input?.schema===1,'Unsupported tournament schema.');
  requireThat(typeof input.id==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(input.id),'Tournament ID must be a unique 1–80 character token.');
  requireThat(typeof input.name==='string'&&input.name.trim().length>0&&input.name.trim().length<=80&&!/[\x00-\x1f\x7f]/.test(input.name),'Invalid tournament name.');
  requireThat(Number.isInteger(input.seed)&&input.seed>=0&&input.seed<=0xffffffff,'Invalid tournament seed.');
  const ruleset=R.normalize(input.ruleset);
  requireThat(ruleset.allowedSets?.length,'Tournament rules must lock an explicit expansion pool.');
  requireThat(O.TYPES.includes(input.opponentType),'Invalid opponent type.');
  return {schema:1,id:input.id,name:input.name.trim(),seed:input.seed,ruleset,opponentType:input.opponentType};
 }
 // The event log is the single source of progression. A restored save is replayed,
 // never trusted to supply its own round, winner, or active match pointer.
 function replay(id,events){
  requireThat(Array.isArray(events)&&events.length<=2048,'Invalid tournament event log.');
  let status='ready',wins=0,attempt=0,active=null;
  const history=[];
  for(const e of events){
   requireThat(e&&typeof e==='object'&&!Array.isArray(e),'Invalid tournament event.');
   if(e.kind==='begin'){
    requireThat(status==='ready','Cannot start another round.');
    const matchId=`${id}:r${wins+1}:a${++attempt}`;
    requireThat(e.matchId===matchId,'Invalid match ID in tournament history.');
    active=matchId;status='in-match';history.push({kind:'begin',matchId});
   }else if(e.kind==='result'||e.kind==='interrupt'){
    requireThat(status==='in-match'&&e.matchId===active,'Stale or unexpected match ID.');
    if(e.kind==='interrupt'){status='ready';history.push({kind:'interrupt',matchId:active});}
    else{
     requireThat(['player','opponent','draw'].includes(e.winner),'Invalid match winner.');
     history.push({kind:'result',matchId:active,winner:e.winner});
     if(e.winner==='player'){wins++;status=wins===TIERS.length?'champion':'ready';}
     else status=e.winner==='opponent'?'eliminated':'ready';
    }
    active=null;
   }else if(e.kind==='abandon'){
    requireThat(status==='ready'||status==='in-match','Tournament already finished.');
    status='abandoned';active=null;history.push({kind:'abandon'});
   }else throw Error('Unknown tournament event.');
  }
  return {status,wins,attempt,active,history};
 }
 function seal(base,events){
  const p=replay(base.id,events),state=freeze({...base,events:p.history});trusted.add(state);return state;
 }
 function create(input,generate=O.generate){
  let stage='entry';
  try{
   const h=header({...input,schema:1,opponentType:input?.opponentType??input?.player?.energyTypes?.[0]});
   const player=checkDeck(input.player,h.ruleset,input.ownedRows);
   const opponents=[];
   for(const [i,difficulty] of TIERS.entries()){
    stage=difficulty;
    const result=generate({difficulty,type:h.opponentType,sets:h.ruleset.allowedSets.slice(),ruleset:h.ruleset,seed:(h.seed+104729*i)>>>0});
    requireThat(result?.ok,result?.error||result?.errors?.join(' ')||'No legal opponent deck found.');
    opponents.push(freeze({difficulty,...checkDeck(result,h.ruleset,cpuInventory(),difficulty)}));
   }
   return {ok:true,state:seal({...h,player,opponents:freeze(opponents)},[])};
  }catch(e){return {ok:false,stage,errors:[e.message]};}
 }
 function restore(raw,ownedRows){
  const h=header(raw),player=checkDeck(raw.player,h.ruleset,ownedRows);
  requireThat(Array.isArray(raw.opponents)&&raw.opponents.length===TIERS.length,'Complete four-tier roster required.');
  const opponents=raw.opponents.map((deck,i)=>{
   const difficulty=TIERS[i];requireThat(deck?.difficulty===difficulty,'Incorrect opponent tier order.');
   return freeze({difficulty,...checkDeck(deck,h.ruleset,cpuInventory(),difficulty)});
  });
  return seal({...h,player,opponents:freeze(opponents)},raw.events);
 }
 function requireState(state){requireThat(trusted.has(state),'Restore and validate tournament state first.');}
 function view(state){
  requireState(state);const p=replay(state.id,state.events);
  return freeze({status:p.status,wins:p.wins,round:p.wins<TIERS.length?p.wins+1:null,difficulty:TIERS[p.wins]??null,activeMatchId:p.active});
 }
 function append(state,event){requireState(state);const {events,...base}=state;return seal(base,[...events,event]);}
 function startRound(state,ownedRows){
  requireState(state);const p=replay(state.id,state.events);requireThat(p.status==='ready','Tournament is not ready for a round.');
  checkDeck(state.player,state.ruleset,ownedRows);
  const matchId=`${state.id}:r${p.wins+1}:a${p.attempt+1}`,next=append(state,{kind:'begin',matchId});
  return {state:next,match:freeze({matchId,round:p.wins+1,difficulty:TIERS[p.wins],ruleset:state.ruleset,player:state.player,opponent:state.opponents[p.wins]})};
 }
 // Only a trusted future battle adapter should call recordResult with a terminal
 // engine outcome. The ID guards duplicate/stale callbacks, not save tampering.
 function recordResult(state,{matchId,winner}={}){return append(state,{kind:'result',matchId,winner});}
 function interrupt(state,matchId){return append(state,{kind:'interrupt',matchId});}
 function abandon(state){return append(state,{kind:'abandon'});}
 // Persist only the locked entry and event history, never a live battle or a ticket.
 function checkpoint(save,state){
  requireState(state);requireThat(save&&typeof save==='object'&&!Array.isArray(save),'Missing tournament save container.');
  const raw=JSON.parse(JSON.stringify(state));save[TEST_SAVE_KEY]={schema:1,tournament:raw};return save[TEST_SAVE_KEY];
 }
 function recover(save,ownedRows){
  const stored=save?.[TEST_SAVE_KEY];if(stored===undefined)return {ok:true,state:null,interrupted:false};
  try{
   requireThat(stored?.schema===1,'Unsupported tournament save schema.');
   let state=restore(stored.tournament,ownedRows);const p=view(state),interrupted=p.status==='in-match';
   if(interrupted)state=interrupt(state,p.activeMatchId);
   return {ok:true,state,interrupted};
  }catch(e){return {ok:false,state:null,interrupted:false,error:e.message};}
 }
 return Object.freeze({TIERS,create,restore,view,startRound,recordResult,interrupt,abandon,TEST_SAVE_KEY,checkpoint,recover});
});
