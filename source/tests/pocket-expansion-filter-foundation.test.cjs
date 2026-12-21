const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../app/src/main/assets/tcgp-battle-data'),K=require('../app/src/main/assets/tcgp-battle-decks');
const rows=D.CARDS.filter(c=>c.battleEnabled&&!c.loaner&&((c.kind==='pokemon'&&c.setId==='A1')||(c.kind==='trainer'&&c.setId==='A2'))).map(c=>({gameplayId:c.id,quantity:2}));
const filters={pokemon:['A1'],trainer:['A2']};
test('default and independent canonical scopes',()=>{assert.ok(D.CARDS.every(K.compileExpansionFilters()));const f=K.compileExpansionFilters({pokemon:['A1']});assert.ok(f(D.cardById('BASIC-POKE-BALL')));assert.ok(!f({kind:'pokemon',setId:'A2'}));});
test('empty scopes and invalid input',()=>{assert.equal(K.compileExpansionFilters({trainer:[]})(D.cardById('BASIC-POKE-BALL')),false);assert.throws(()=>K.compileExpansionFilters({pokemon:'A1'}),TypeError);});
for(const style of ['competitive','random'])test(style+' mixed expansion construction excludes loaner',()=>{const r=K.buildQuickDeck(rows,{style,types:['Grass'],expansionFilters:filters});assert.ok(r.ok,r.errors.join(' '));assert.equal(r.cards.length,20);assert.ok(r.cards.every(id=>K.compileExpansionFilters(filters)(D.cardById(id))));assert.ok(K.validateDeck(r.cards,rows).ok);});
test('excluded focus fails',()=>assert.equal(K.buildQuickDeck(rows,{cardId:'A1-001',expansionFilters:{pokemon:[]}}).ok,false));
test('excluded existing loaner fails without changing draft',()=>{const cards=['BASIC-POKE-BALL'];assert.equal(K.buildQuickDeck(rows,{mode:'existing',cards,types:['Grass'],expansionFilters:filters}).ok,false);assert.deepEqual(cards,['BASIC-POKE-BALL']);});
