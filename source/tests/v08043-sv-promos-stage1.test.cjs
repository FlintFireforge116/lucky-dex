'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
const omitted=new Set(['id','setId','number','rarity','image','imageLarge','reprintOf']);
const mechanics=c=>Object.fromEntries(Object.entries(c).filter(([k])=>!omitted.has(k)));
const pairs={"5":"sv1-54","6":"sv1-76","7":"sv1-118","8":"sv1-142","13":"sv1-80","14":"sv1-124","19":"sv2-60","20":"sv2-105","21":"sv2-131","22":"sv2-159","23":"sv1-21","24":"sv1-31","26":"sv1-140","28":"sv1-81","29":"sv1-125","30":"sv2-61","31":"sv2-240","32":"sv2-242","33":"sv2-15","34":"sv2-37","36":"sv3-62","37":"sv3-80","39":"sv3-143","44":"sv3-26","49":"sv3pt5-145","50":"sv3pt5-65","51":"sv3pt5-143","52":"sv3pt5-150","53":"sv3pt5-151","55":"sv3pt5-115","56":"sv4pt5-54","57":"sv4-29","58":"sv4-56","59":"sv4-72","60":"sv4-134","61":"sv2-4","62":"sv3-97","64":"sv2-59","65":"sv4-86","66":"sv4-56","67":"sv4-124","68":"sv4-89","69":"sv1-97","70":"sv1-104","71":"sv2-141","72":"sv4pt5-53","73":"sv4pt5-66","75":"sv2-97","76":"sv2-12","77":"sv2-14","78":"sv2-15","79":"sv2-34","80":"sv2-36","81":"sv2-37","82":"sv2-50","83":"sv2-51","84":"sv2-52","88":"sv2-62","89":"sv5-41","90":"sv5-114","91":"sv5-119","92":"sv5-121","93":"sv3-46","98":"sv5-62","103":"sv3-134","104":"sv3-153","115":"sv6-15","116":"sv6-33","118":"sv6-131","119":"sv3-71","120":"sv3-106","123":"sv6-24","124":"sv2-185","125":"sv4-27","127":"sv5-50","128":"sv5-25","130":"sv3-150","131":"sv6pt5-12","133":"sv7-3","135":"sv7-61","136":"sv7-119","137":"sv4-30","138":"sv4-143","141":"sv7-115","142":"sv3-33","143":"sv3-79","144":"sv5-38","145":"sv5-123","146":"sv5-81","147":"sv5-99","151":"sv8-38","152":"sv8-56","153":"sv8-59","154":"sv8-93","159":"sv8-59","160":"sv2-169","161":"sv3pt5-6","163":"sv7-28","164":"sv7-32","165":"sv7-128"};
test('SVP exact reprints retain independent artwork, ownership and original mechanics',()=>{
 const cov=data.coverage().svPromos;assert.equal(cov.total,225);assert.ok(cov.enabled>=100);
 const cards=data.CARDS.filter(c=>c.setId==='svp');assert.equal(cards.length,cov.enabled);assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
 assert.equal(data.SETS.find(s=>s.id==='svp').cardCount,cards.length);
 for(const [n,original] of Object.entries(pairs)){
  const c=data.cardById('svp-'+n);assert.ok(c?.battleEnabled&&c.deckEligible,c?.id);assert.equal(c.reprintOf,original);assert.deepEqual(mechanics(c),mechanics(data.cardById(original)),c.id);
  assert.equal(c.image,'https://images.pokemontcg.io/svp/'+n+'.png');
  for(const row of [{id:c.id},{id:'library:svp:'+n.padStart(3,'0')},{setId:'svp',number:n.padStart(3,'0')},{_librarySetKey:'svp',localId:'SVP'+n.padStart(3,'0')}])assert.equal(data.projectOwnedCards([{...row,quantity:2}])[0]?.gameplayId,c.id);
  for(const x of [c,...(c.attacks||[]),...(c.abilities||[])])if(x.effect)assert.deepEqual(fx.validateEffect(x.effect),[],c.id+' '+x.name);
 }
});
test('SVP copies do not merge with expansion copies and share name limit',()=>{
 const rows=data.projectOwnedCards([{id:'svp-28',quantity:3},{id:'sv1-81',quantity:2}]);assert.equal(rows.length,2);assert.equal(rows.find(r=>r.gameplayId==='svp-28').quantity,3);
 const deck=['svp-28','svp-28','svp-28','sv1-81','sv1-81',...Array(25).fill('sv1-30')];assert.ok(data.validateDeck(deck).errors.some(e=>e.includes('Miraidon ex exceeds')));
});
test('SVP is visible in the set picker and mixed deck pool',()=>{assert.ok(builder.SET_IDS.includes('svp'));assert.ok(picker.rows.some(r=>r[0]==='svp'));assert.equal(builder.allowedInSetPool(data.cardById('svp-28'),['svp','sv1']),true);assert.equal(builder.allowedInSetPool(data.cardById('svp-28'),['sv1']),false);});
