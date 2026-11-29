'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js');
const Editor=require('../app/src/main/assets/tcg-classic-deck-editor.js')({LuckyDexClassicTCGDeckBuilder:B});
const inv=(sets,filter=()=>true)=>C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false&&filter(c)).map(c=>({gameplayId:c.id,quantity:4}));
const build=(rows,options)=>{const r=B.buildDeck(rows,options);assert.ok(r.ok,r.errors?.join('; '));assert.ok(C.validateDeck(r.cards).ok);return r;};
function validate(r){const p=r.selectionReport;assert.equal(p.kind,'final-deck-evidence');assert.equal(p.schema,1);assert.equal(p.entries.reduce((a,e)=>a+e.quantity,0),30);assert.deepEqual(p.energyTypes,r.energyTypes);assert.equal(new Set(p.entries.map(e=>e.cardId)).size,p.entries.length);for(const e of p.entries){assert.equal(e.quantity,r.cards.filter(id=>id===e.cardId).length);assert.ok(e.reasons.length);assert.ok(e.reasons.every(x=>x.relatedIds.every(id=>id!==e.cardId&&r.cards.includes(id))));}assert.ok(p.reviewIds.every(id=>r.cards.includes(id)));assert.ok(Editor.selectionReportMatches(p,r.cards));return p;}
const has=(p,id,role,related)=>p.entries.find(e=>e.cardId===id)?.reasons.some(r=>r.role===role&&(!related||r.relatedIds.includes(related)));
test('Wailord final evidence links the actual resource package and counts all 30 copies',()=>{
 const sets=['base1','sm9','swsh1','sm6','SNAPFOUNJA','sm4'],rows=inv(sets),opts={sets,focusCardId:'sm9-160',style:'competitive',randomSeed:17};const r=build(rows,opts),p=validate(r),pack=r.plan.resourceEngines[0];assert.ok(pack);assert.ok(has(p,pack.anchor,'anchor'));assert.ok(has(p,pack.accelerator,'energy-accelerator',pack.anchor));for(const id of pack.sources)assert.ok(has(p,id,'energy-supply',pack.accelerator));for(const id of pack.prerequisites)assert.ok(has(p,id,'engine-prerequisite',pack.accelerator));assert.deepEqual(p,build(rows,opts).selectionReport);
});
test('Meowstic has its actual named Trainer and evolution prerequisite explained',()=>{
 const sets=['sv8','base1','sv4','sv3pt5'];const rows=inv(sets,c=>c.kind!=='pokemon'||['sv8-78','sv8-84','sv8-85','sv8-79','sv8-80'].includes(c.id));const r=build(rows,{sets,focusCardId:'sv8-78',style:'competitive'}),p=validate(r);assert.ok(has(p,'sv8-166','named-dependency','sv8-85'));assert.ok(has(p,'sv8-84','evolution','sv8-85'));
});
test('attack donors and discard outlets are not described as independent attackers',()=>{
 const sets=['swsh12','swsh7','sm12','base1'],rows=inv(sets);const r=build(rows,{sets,focusCardId:'swsh12-136',theme:'attack-copy',style:'competitive'}),p=validate(r);assert.ok(r.plan.attackCopy.routes.length);for(const route of r.plan.attackCopy.routes)assert.ok(has(p,route.cardId,'attack-donor',r.plan.attackCopy.anchor));for(const id of r.plan.attackCopy.outlets)assert.ok(has(p,id,'copy-outlet'));
});
test('failed builds have no evidence and UI distinguishes edited or changed Energy plans',()=>{
 const sets=['base1','sm9','swsh1','sm6','SNAPFOUNJA'],rows=inv(sets),r=build(rows,{sets,focusCardId:'sm9-160'}),p=validate(r);assert.equal(B.buildDeck([],{sets}).selectionReport,undefined);assert.ok(!Editor.selectionReportMatches(p,r.cards.slice(1)));assert.match(Editor.selectionEvidenceHtml(p,['Fire']),/Current Energy Zone differs/);assert.match(Editor.selectionEvidenceHtml(p,p.energyTypes),/not a complete selection trace/);assert.doesNotMatch(Editor.selectionEvidenceHtml(p,p.energyTypes),/Current Energy Zone differs/);
});
test('manual draft matching quantity is distinguished from new selections',()=>{
 const sets=['sv8','base1'],rows=inv(sets);const r=build(rows,{sets,focusCardId:'sv8-78',cards:['sv8-78','base1-71']});const p=validate(r);assert.equal(p.entries.find(e=>e.cardId==='sv8-78').retainedQuantity,1);assert.ok(has(p,'sv8-78','retained'));
});
test('CPU generation returns the same final evidence; unknown entries and HTML text are explicit',()=>{
 const cpu=require('../app/src/main/assets/tcg-classic-opponents.js');const r=cpu.generate({seed:790,sets:['base1','sm9','swsh1'],type:'Water'});assert.ok(r.ok,r.error);validate(r);
 const e={...r.selectionReport,entries:[{cardId:'<bad>',name:'<script>',quantity:1,reasons:[{detail:'<img>',relatedIds:[]}]}],reviewIds:['<bad>']};const html=Editor.selectionEvidenceHtml(e,e.energyTypes);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>|<img>/);assert.match(html,/Review/);
});
