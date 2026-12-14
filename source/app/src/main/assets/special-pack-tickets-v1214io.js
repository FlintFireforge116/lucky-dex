/* Explicit special-pack entitlements. Natural event odds and collation are unchanged. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LuckyDexSpecialPackTickets=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const types=Object.freeze({rare:Object.freeze({field:'rareTickets',mode:'rare-ticket',label:'Rare Ticket',event:'Rare / Lucky Pack'}),epic:Object.freeze({field:'epicTickets',mode:'epic-ticket',label:'Epic Ticket',event:'God Pack'})});
 const milestones=Object.freeze([
  Object.freeze({id:'special_ticket_packs250',name:'Booster Veteran',desc:'Open 250 boosters.',stat:'packs',target:250,kind:'rare',category:'collection'}),
  Object.freeze({id:'special_ticket_packs1000',name:'Booster Legend',desc:'Open 1,000 boosters.',stat:'packs',target:1000,kind:'epic',category:'collection'}),
  Object.freeze({id:'special_ticket_arcade100k',name:'Arcade Veteran',desc:'Earn 100,000 Lucky Coins from Arcade games.',stat:'arcadeCoins',target:100000,kind:'rare',category:'arcade'}),
  Object.freeze({id:'special_ticket_arcade500k',name:'Arcade Legend',desc:'Earn 500,000 Lucky Coins from Arcade games.',stat:'arcadeCoins',target:500000,kind:'epic',category:'arcade'})
 ]);
 function kindFor(mode){return Object.keys(types).find(k=>types[k].mode===mode)||null;}
 function count(profile,kind){const f=types[kind]?.field,v=profile?.[f];return typeof v==='number'&&Number.isSafeInteger(v)&&v>0?v:0;}
 function eligible(set,source,kind,policy,acquisition){
  if(!types[kind]||!set?.id||!['tcg','tcgp'].includes(source)||set._lentalSet)return false;
  if(acquisition?.boosterProductEligible?.(set,source)!==true)return false;
  const p=policy?.resolve?.(set,source);if(!p||p.productKind!=='booster'||p.purchasable!==true)return false;
  if(kind==='rare'&&source==='tcg'&&(['special-flexible','celebration-all-holo'].includes(p.rateFamily)||!p.slots?.some(s=>s.rareOrHigher)))return false;
  return true;
 }
 function entitlement(profile,kind,set,source,policy,acquisition){if(!count(profile,kind)||!eligible(set,source,kind,policy,acquisition))return null;return {mode:types[kind].mode,cost:0,label:types[kind].label,setId:String(set.id),source};}
 function flags(kind,set,rollGod,rollLucky){if(kind==='epic')return {godPack:true,luckyPack:false};if(kind==='rare')return {godPack:false,luckyPack:true};if(set?._lentalSet)return {godPack:false,luckyPack:false};const godPack=rollGod()===true;return {godPack,luckyPack:!godPack&&rollLucky()<1/500};}
 function matches(pack,policy,acquisition){const e=pack?.entitlement,kind=kindFor(e?.mode);return !!kind&&!pack.batch&&Number(pack.packCount||1)===1&&String(pack.set?.id)===e.setId&&pack.source===e.source&&eligible(pack.set,pack.source,kind,policy,acquisition)&&!!pack.godPack===(kind==='epic')&&!!pack.luckyPack===(kind==='rare')&&Array.isArray(pack.cards)&&pack.cards.length>0;}
 function spend(profile,kind){const n=count(profile,kind);if(!n)return false;profile[types[kind].field]=n-1;return true;}
 function snapshot(state){return JSON.parse(JSON.stringify(state));}
 function restore(state,prior){for(const k of Object.keys(state))if(!Object.hasOwn(prior,k))delete state[k];Object.assign(state,prior);}
 function claim(state,id,save,addXp){const m=milestones.find(row=>row.id===id);if(!m||!state?.profile||!Array.isArray(state.profile.achievementClaims)||state.profile.achievementClaims.includes(id)||!(Number(state.stats?.[m.stat]||0)>=m.target&&Number.isFinite(Number(state.stats?.[m.stat]||0))))return false;const prior=snapshot(state);try{const n=count(state.profile,m.kind);if(n>=Number.MAX_SAFE_INTEGER)return false;state.profile[types[m.kind].field]=n+1;state.profile.achievementClaims.push(id);addXp?.(100);if(save()!==true)throw Error('save');return true;}catch(_){restore(state,prior);return false;}}
 return Object.freeze({types,milestones,kindFor,count,eligible,entitlement,flags,matches,spend,snapshot,restore,claim});
});
