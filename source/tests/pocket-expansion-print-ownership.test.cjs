const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../app/src/main/assets/tcgp-battle-data'),K=require('../app/src/main/assets/tcgp-battle-decks');
const owned=(id,count=1,extra={})=>({id,count,source:'tcgp',...extra});
test('actual promo Pikachu prints aggregate under canonical gameplay identity',()=>{
 const rows=D.projectOwnedCards([owned('P-A-009'),owned('P-A-015',2)]);
 assert.equal(rows.length,1);assert.equal(rows[0].gameplayId,'A1-094');assert.equal(rows[0].quantity,3);assert.equal(rows[0].variants.length,2);
 assert.ok(K.compileExpansionFilters({pokemon:['A1']})(rows[0].card));assert.ok(!K.compileExpansionFilters({pokemon:['P-A']})(rows[0].card));
});
test('opaque legacy print resolves by set and number, not name',()=>{
 const rows=D.projectOwnedCards([owned('opaque',2,{setId:'P-A',localId:'009'}),owned('unknown',5,{name:'Pikachu'})]);
 assert.equal(rows.length,1);assert.equal(rows[0].gameplayId,'A1-094');assert.equal(rows[0].quantity,2);
});
test('same name does not merge distinct gameplay cards',()=>{
 const other=D.CARDS.find(c=>c.name==='Pikachu'&&c.id!=='A1-094'&&c.setId!=='A1');assert.ok(other);
 const rows=D.projectOwnedCards([owned('P-A-009'),owned(other.id)]);assert.equal(rows.length,2);
 assert.equal(rows.filter(r=>K.compileExpansionFilters({pokemon:['A1']})(r.card)).length,1);
});
test('projected alternate prints do not bypass two-copy rule',()=>{
 const rows=D.projectOwnedCards([owned('P-A-009',2),owned('P-A-015',2)]);
 const result=K.validateDeck(['A1-094','A1-094','A1-094'],rows);assert.equal(result.ok,false);assert.ok(result.errors.some(e=>/2 copies|two copies|copy limit/i.test(e)),result.errors.join('; '));
});
test('non-Pocket collection rows do not contribute ownership',()=>{
 assert.deepEqual(D.projectOwnedCards([owned('P-A-009',4,{source:'tcg'})]),[]);
});
