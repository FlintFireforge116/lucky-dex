/* Reward-only special pack tickets. No spending, no wager games, no idle payouts. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.LuckyDexArcadeSpecialTickets=api;})(typeof window!=='undefined'?window:globalThis,function(root){
 'use strict';
 const games=Object.freeze(['sushiGoRound','delibirdDelivery','eggEmergency','streamingStampede','pokemonSeek','picross']);
 const odds=Object.freeze({rare:1/1000,epic:1/10000});
 const fields=Object.freeze({rare:'rareTickets',epic:'epicTickets'}),labels=Object.freeze({rare:'Rare Ticket',epic:'Epic Ticket'});
 const attempted=new WeakSet();
 function random(){if(root.crypto?.getRandomValues){const a=new Uint32Array(2);root.crypto.getRandomValues(a);return (a[0]*2097152+(a[1]>>>11))/9007199254740992;}return Math.random();}
 function roll(value){if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)return null;return value<odds.epic?'epic':value<odds.epic+odds.rare?'rare':null;}
 function award({state,gameId,run,coins,save,rng=random}={}){
  if(!state?.profile||!games.includes(gameId)||!run||typeof run!=='object'||!Number.isFinite(coins)||coins<=0||typeof save!=='function'||attempted.has(run))return null;
  // Every eligible live run has one roll, including losses of the roll and failed saves.
  attempted.add(run);let kind;try{kind=roll(rng());}catch(_){return null;}if(!kind)return null;
  const p=state.profile,field=fields[kind],had=Object.prototype.hasOwnProperty.call(p,field),prior=p[field],n=Number.isSafeInteger(prior)&&prior>=0?prior:0;
  if(n>=Number.MAX_SAFE_INTEGER)return null;p[field]=n+1;
  try{if(save()!==true)throw Error('save');}catch(_){if(had)p[field]=prior;else delete p[field];return null;}
  return Object.freeze({kind,label:labels[kind]});
 }
 function reveal(ticket){if(!ticket||!Object.hasOwn(labels,ticket.kind))return null;return {kicker:'EXCEPTIONAL ARCADE PRIZE',name:labels[ticket.kind],visual:'🎟',meta:ticket.kind==='epic'?'GUARANTEED GOD PACK':'GUARANTEED RARE / LUCKY PACK'};}
 return Object.freeze({games,odds,roll,award,reveal});
});
