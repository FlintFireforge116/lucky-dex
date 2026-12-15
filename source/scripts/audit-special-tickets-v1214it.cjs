'use strict';
// Metadata-only audit; no network/art requests or profile mutation. Run from any cwd.
const path=require('node:path'),{context}=require('./audit-trading-economy.cjs');
const assets=path.join(__dirname,'../app/src/main/assets'),T=require(path.join(assets,'special-pack-tickets-v1214io.js'));
const seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
async function audit(){const c=context(),P=c.LuckyDexPackPolicy,A=c.LuckyDexCardAcquisition,R=c.LuckyDexCardRarity,report={tcg:{sets:0,rare:0,epic:0},tcgp:{sets:0,rare:0,epic:0},checkedPacks:0,checkedCards:0,noVerifiedPool:[],invalid:[]};
 function examine(set,source){const row=report[source];row.sets++;for(const kind of ['rare','epic']){if(!T.eligible(set,source,kind,P,A))continue;const pool=T.classifiedPool(set,source,R.classify,A);if(!pool.length){report.noVerifiedPool.push({source,id:set.id,name:set.name,kind});continue;}row[kind]++;for(const seed of [17,777,1214]){const cards=T.drawPlan(kind,set,source,P,A,R.classify,seeded(seed));report.checkedPacks++;report.checkedCards+=cards.length;if(!T.quality({set,source,cards},kind,P,A,R.classify))report.invalid.push({source,id:set.id,kind,seed});}}}
 for(const set of await c.LuckyDexCardArt.catalog()){if(set._lentalSet)continue;examine(await c.LuckyDexCardArt.prepareSet(set),'tcg');}
 const catalogue=require(path.join(assets,'tcgp/generated/catalogue.js'));for(const set of catalogue.sets){const cards=catalogue.prints.filter(p=>p.setId===set.id).map(p=>({id:p.id,number:p.number,name:p.name,rarity:p.rarity,source:'tcgp'}));examine({...set,cards,source:'tcgp'},'tcgp');}return report;
}
if(require.main===module)audit().then(r=>{console.log(JSON.stringify(r,null,2));if(r.invalid.length)process.exitCode=1;}).catch(e=>{console.error(e);process.exitCode=1;});module.exports={audit};
