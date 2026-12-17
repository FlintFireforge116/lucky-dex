/* SNAP99 offline catalogue. No acquisition, rewards, or save writes. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./snap99-final-prints'):root.LuckyDexSnap99FinalPrints);if(typeof module==='object'&&module.exports)module.exports=api;else root.LuckyDexSnap99Collection=api;})(typeof globalThis!=='undefined'?globalThis:this,function(prints){'use strict';
const SET=Object.freeze({id:prints.SET.id,name:prints.SET.name,source:'tcg',series:'Pokémon Snap',cardCount:Object.freeze({total:120,official:114}),boosterImage:prints.SET.boosterImage,collectionPreview:true});
const CARDS=Object.freeze(prints.CARDS.map(p=>Object.freeze({id:p.id,name:p.name,number:p.number,localId:p.number,rarity:p.rarity,kind:p.kind,area:p.area,image:p.image,imageLarge:p.image,setId:SET.id,setName:SET.name,setTotal:SET.cardCount.total,set:SET,source:'tcg',...(p.trainerType?{trainerType:p.trainerType}:{}),...(p.reprintOf?{reprintOf:p.reprintOf}:{})})).sort((a,b)=>Number(a.number)-Number(b.number)));
const byId=new Map(CARDS.map(c=>[c.id,c]));
function countFor(cards,id){const row=cards?.[id];if(!row||row.id!==id||row.source==='tcgp'||!byId.has(id))return 0;const n=Number(row.count);return Number.isSafeInteger(n)&&n>0?n:0;}
function snapshot(cards){const rows=CARDS.map(c=>({...c,count:countFor(cards,c.id)}));return {rows,unique:rows.filter(c=>c.count>0).length,main:rows.filter(c=>Number(c.number)<=114&&c.count>0).length,cosmic:rows.filter(c=>Number(c.number)>114&&c.count>0).length,copies:rows.reduce((n,c)=>n+c.count,0),total:CARDS.length};}
function filter(rows,{area='All areas',query='',ownership='all'}={}){const q=String(query).trim().toLocaleLowerCase();return rows.filter(c=>(area==='All areas'||area===c.area)&&(!q||c.name.toLocaleLowerCase().includes(q)||String(c.number).padStart(3,'0').includes(q))&&(ownership==='all'||(ownership==='owned'&&c.count>0)||(ownership==='missing'&&c.count===0)||(ownership==='duplicates'&&c.count>1)));}
// Only repair rows keyed by an exact stable ID. Never infer ownership from a name,
// collector number, artwork, battle deck, or mismatched key; preserve all quantities/history.
function reconcile(cards){let changed=0;for(const c of CARDS){const row=cards?.[c.id];if(!row||row.id!==c.id||row.source==='tcgp')continue;let dirty=false;for(const k of ['name','number','localId','rarity','image','imageLarge','setId','setName','setTotal','source']){if(row[k]!==c[k]){row[k]=c[k];dirty=true;}}if(row.set&&typeof row.set==='object'&&(row.set.id!==SET.id||row.set.name!==SET.name||row.set.cardCount?.total!==120)){row.set={...row.set,id:SET.id,name:SET.name,cardCount:{total:120,official:114}};dirty=true;}if(dirty)changed++;}return changed;}
// Shop product uses stable collection IDs; no remote manifest or native install required.
const PRODUCT=Object.freeze({...SET,collectionPreview:false,_snap99Set:true,_libraryKey:'SNAP99',_libraryCode:'SNAP99',_libraryNative:true,_librarySeries:'Pokémon Snap',_boosterArt:SET.boosterImage,cards:Object.freeze([])});
function shopSet(){return {...PRODUCT,cards:[]};}
function shopCards(){return CARDS.map(c=>({...c,set:{id:SET.id,name:SET.name,cardCount:{...SET.cardCount}},_libraryNative:true,_librarySetKey:'SNAP99',_libraryCanonicalId:c.id,_artIdentityVerified:true,_artSource:'luckydex-snap99-bundled'}));}
function hydrate(){return {...shopSet(),cards:shopCards(),_libraryInstalled:true};}
return Object.freeze({SET,CARDS,shopSet,hydrate,cardById:id=>byId.get(id)||null,snapshot,filter,reconcile});
});
