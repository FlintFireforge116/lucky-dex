/* Explicit special-pack entitlements and ticket-only collation. Natural events are unchanged. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LuckyDexSpecialPackTickets=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const types=Object.freeze({rare:Object.freeze({field:'rareTickets',mode:'rare-ticket',label:'Rare Ticket',event:'All Rare or higher'}),epic:Object.freeze({field:'epicTickets',mode:'epic-ticket',label:'Epic Ticket',event:'God Pack'})});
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
 // A guaranteed Rare Ticket is an all-Rare-or-better pack, not the
 // natural Lucky Pack's single-slot uplift. Epic retains the high-tier God
 // Pack profile, but must never silently degrade to a low-rarity pack.
 const rareClasses=new Set(['rare','double-rare','ultra','illustration','special-illustration','historic-chase','secret']);
 function classifiedPool(set,source,classify,acquisition){
  if(typeof classify!=='function')return [];
  const seen=new Set(),rows=[];
  for(const card of set?.cards||[]){
   const id=String(card?.id||'');if(!id||seen.has(id)||source==='tcg'&&acquisition?.boosterEligible?.(card,set)===false)continue;
   const meta=classify({...card,source},set);if(!rareClasses.has(meta?.rarityClass)||!Number.isFinite(meta.tier)||meta.tier<2)continue;
   seen.add(id);rows.push({card,tier:meta.tier});
  }
  return rows;
 }
 function snapProduct(set,source){return source==='tcg'&&set?._snap99Set===true&&set.id==='SNAP99';}
 function epicFloor(rows){const max=Math.max(0,...rows.map(r=>r.tier));return max>=5?4:max>=4?3:max>=3?2:2;}
 function drawPlan(kind,set,source,policy,acquisition,classify,random=Math.random){
  const size=policy?.packSizeFor?.(set,source),rows=classifiedPool(set,source,classify,acquisition);
  if(!types[kind]||!Number.isSafeInteger(size)||size<1||!rows.length)return [];
  const max=Math.max(...rows.map(r=>r.tier)),pool=kind==='epic'&&!snapProduct(set,source)?rows.filter(r=>r.tier>=epicFloor(rows)):rows;
  const base=pool.filter(r=>r.tier===2),hits=pool.filter(r=>r.tier>2),ceiling=pool.filter(r=>r.tier===max),used=new Set(),out=[];
  function take(preferred){
   // First use a distinct print in the desired pool. If that pool is
   // exhausted use another distinct eligible print before allowing repeats.
   let options=preferred.filter(r=>!used.has(r.card.id));
   if(!options.length)options=pool.filter(r=>!used.has(r.card.id));
   if(!options.length)options=preferred.length?preferred:pool;
   const i=Math.floor(Math.max(0,Math.min(.999999999,Number(random())||0))*options.length),r=options[i];
   used.add(r.card.id);out.push(r.card);
  }
  if(snapProduct(set,source)){
   const hitsNeeded=kind==='epic'?2:1;
   if(size!==10||base.length<size-hitsNeeded||ceiling.length<hitsNeeded||max<=2)return [];
   for(let i=0;i<hitsNeeded;i++)take(ceiling);
   for(let i=hitsNeeded;i<size;i++)take(base);
 }else if(kind==='rare'){
   // Most slots draw standard Rares when available; one slot guarantees a
   // higher rarity if the set has one. Keep vintage all-Rare sets eligible.
   for(let i=0;i<size-1;i++)take(base.length?base:pool);
   // Guarantee the higher rarity even if the only hit has already appeared.
   if(hits.length&&!out.some(c=>hits.some(r=>r.card.id===c.id)))take(hits);else take(base.length?base:pool);
  }else{
   // The best rarity is guaranteed twice when the catalogue has a chase
   // tier, once otherwise. Preserve distinct ceiling prints when possible.
   const guaranteed=max>=5?Math.min(2,size):1;
   for(let i=0;i<guaranteed;i++)take(ceiling);
   const tiers=[...new Set(pool.map(r=>r.tier))].sort((a,b)=>b-a);
   for(let i=guaranteed;i<size;i++)take(pool.filter(r=>r.tier===tiers[(i-guaranteed+1)%tiers.length]));
  }
  return out;
 }
 function quality(pack,kind,policy,acquisition,classify){
  const rows=classifiedPool(pack?.set,pack?.source,classify,acquisition),size=policy?.packSizeFor?.(pack?.set,pack?.source);
  if(!types[kind]||!Number.isSafeInteger(size)||size<1||!rows.length||!Array.isArray(pack?.cards)||pack.cards.length!==size)return false;
  const byId=new Map(rows.map(r=>[String(r.card.id),r])),floor=kind==='epic'&&!snapProduct(pack.set,pack.source)?epicFloor(rows):2,max=Math.max(...rows.map(r=>r.tier));
  const tiers=[];
  for(const card of pack.cards){const row=byId.get(String(card?.id||'')),meta=classify({...card,source:pack.source},pack.set);
   if(!row||!rareClasses.has(meta?.rarityClass)||meta.tier!==row.tier||meta.tier<floor)return false;tiers.push(meta.tier);}
  if(snapProduct(pack.set,pack.source)){const hits=kind==='epic'?2:1;return size===10&&max>2&&new Set(pack.cards.map(c=>String(c.id))).size===size&&tiers.filter(t=>t===max).length===hits&&tiers.filter(t=>t===2).length===size-hits;}
  // An exhausted small catalogue may repeat rare prints, but never use
  // commons to fill the pack. Larger pools must use distinct identities.
  const eligibleCount=rows.filter(r=>r.tier>=floor).length;
  if(new Set(pack.cards.map(c=>String(c.id))).size<Math.min(size,eligibleCount))return false;
  if(kind==='epic')return tiers.filter(t=>t===max).length>=Math.min(size,max>=5?2:1,rows.filter(r=>r.tier===max).length);
  return max<=2||tiers.some(t=>t>2);
 }
 function matches(pack,policy,acquisition,classify){const e=pack?.entitlement,kind=kindFor(e?.mode);return !!kind&&!pack.batch&&Number(pack.packCount||1)===1&&String(pack.set?.id)===e.setId&&pack.source===e.source&&eligible(pack.set,pack.source,kind,policy,acquisition)&&!!pack.godPack===(kind==='epic')&&!!pack.luckyPack===(kind==='rare')&&quality(pack,kind,policy,acquisition,classify);}

 function spend(profile,kind){const n=count(profile,kind);if(!n)return false;profile[types[kind].field]=n-1;return true;}
 function snapshot(state){return JSON.parse(JSON.stringify(state));}
 function restore(state,prior){for(const k of Object.keys(state))if(!Object.hasOwn(prior,k))delete state[k];Object.assign(state,prior);}
 function claim(state,id,save,addXp){const m=milestones.find(row=>row.id===id);if(!m||!state?.profile||!Array.isArray(state.profile.achievementClaims)||state.profile.achievementClaims.includes(id)||!(Number(state.stats?.[m.stat]||0)>=m.target&&Number.isFinite(Number(state.stats?.[m.stat]||0))))return false;const prior=snapshot(state);try{const n=count(state.profile,m.kind);if(n>=Number.MAX_SAFE_INTEGER)return false;state.profile[types[m.kind].field]=n+1;state.profile.achievementClaims.push(id);addXp?.(100);if(save()!==true)throw Error('save');return true;}catch(_){restore(state,prior);return false;}}
 return Object.freeze({types,milestones,kindFor,count,eligible,entitlement,flags,classifiedPool,drawPlan,quality,matches,spend,snapshot,restore,claim});
});
