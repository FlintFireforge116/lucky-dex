'use strict';
// Offline audit: use the bundled physical index and real Pocket print metadata.
// No requests to artwork hosts, no profile writes, no artificial pack odds.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),assets=path.join(root,'app/src/main/assets');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const files=['booster-art-v0260.js','pack-policy-v0343.js','card-acquisition-v0246.js','card-rarity-v0253.js','delta-reign-card-art-v069154.js','card-art-library-v0165.js','tcgp-source-v0160.js','dust-card-redemption-v1214im.js'];
const salvage=[1,2,3,6,12,24,50];
function context(){const c={console,navigator:{onLine:true},fetch:async()=>({ok:true,json:async()=>read(path.join(root,'../card-art-index.json'))})};c.window=c;vm.createContext(c);for(const f of files)vm.runInContext(fs.readFileSync(path.join(assets,f),'utf8'),c);return c;}
async function audit(){const c=context(),D=c.LuckyDexDustRedemption,A=c.LuckyDexCardAcquisition,R=c.LuckyDexCardRarity;
 const out={physical:{sets:0,prints:0,eligible:0,prices:{},excluded:0},pocket:{sets:0,prints:0,eligible:0,prices:{},excluded:0,missingArtworkMetadata:0,metadataPrints:0,c1Eligible:0},unsafe:[],minimumPriceToSalvageRatio:null};let minimum=Infinity;
 function scan(set,source,summary){summary.sets++;for(const card of set.cards){summary.prints++;const q=D.quote(card,set,source,A,R);if(!q){summary.excluded++;continue;}summary.eligible++;if(source==='tcgp'&&set.id==='C1')summary.c1Eligible++;const v=salvage[R.tier(card)];summary.prices[q.price]=(summary.prices[q.price]||0)+1;if(!v||q.price<=v)out.unsafe.push({id:card.id,source,price:q.price,salvage:v});if(v)minimum=Math.min(minimum,q.price/v);}}
 for(const set of await c.LuckyDexCardArt.catalog()){if(set._lentalSet)continue;scan(await c.LuckyDexCardArt.prepareSet(set),'tcg',out.physical);}
 // The gameplay catalogue has exact print identities, but not images. Join with checked-in source imports by ID; do not invent URLs.
 const cat=require(path.join(assets,'tcgp/generated/catalogue.js')),dir=path.join(root,'data/tcgp/import');const images=new Map();
 for(const f of ['pocketdecks-v4-cards.json','current-pocket-prints.json'])for(const row of read(path.join(dir,f)))if(row.id&&/^https?:\/\//.test(row.image||''))images.set(row.id.toLowerCase(),row.image);
 for(const row of read(path.join(dir,'tcgdex-pocket-cards.json')))if(row.id&&/^https?:\/\//.test(row.image||''))images.set(row.id.toLowerCase(),row.image);
 for(const set of cat.sets){const rows=cat.prints.filter(p=>p.setId===set.id);out.pocket.metadataPrints+=rows.length;const cards=rows.map(p=>{const image=images.get(p.id.toLowerCase())||images.get(String(p.sourcePrintId||'').toLowerCase())||'';if(!image)out.pocket.missingArtworkMetadata++;return {id:p.id,number:p.number,name:p.name,rarity:p.rarity,image};});scan(c.LuckyDexPocket.setFromIndexRow({...set,cards}), 'tcgp',out.pocket);}
 out.minimumPriceToSalvageRatio=Number.isFinite(minimum)?minimum:null;return out;
}
if(require.main===module)audit().then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={audit,context};
