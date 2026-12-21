const t=require('node:test'),a=require('node:assert/strict');
const D=require('../app/src/main/assets/tcgp-battle-data.js'),W=require('../app/src/main/assets/tcgp-deck-workspace.js');
const owned=D.CARDS.filter(c=>c.battleEnabled).map(c=>({gameplayId:c.id,quantity:2}));
const rows=W.catalogue(owned),scope={pokemon:['A1'],trainer:['A2']};
t('browse applies independent canonical scopes before pagination',()=>{const expected=rows.filter(r=>r.card.battleEnabled&&r.quantity>0&&((r.card.kind==='pokemon'&&r.card.setId==='A1')||(r.card.kind==='trainer'&&r.card.setId==='A2')));const r=W.query(rows,{filters:{owned:true,enabled:true},expansionFilters:scope,pageSize:10});a.equal(r.total,expected.length);a.ok(r.total>10);a.ok(r.rows.every(x=>expected.includes(x)));});
t('empty scopes hide their categories and loaner',()=>{a.equal(W.query(rows,{expansionFilters:{pokemon:[],trainer:[]}}).total,0);a.equal(W.edit([],'BASIC-POKE-BALL',1,owned,scope).ok,false);});
t('excluded existing card cannot be increased but can be removed or saved',()=>{const draft=['A1-083'];const blocked={pokemon:['A2']};a.equal(W.edit(draft,draft[0],1,owned,blocked).ok,false);a.deepEqual(W.edit(draft,draft[0],-1,owned,blocked).cards,[]);a.deepEqual(draft,['A1-083']);a.ok(W.saveDraft({}, {name:'Existing',cards:draft},owned).ok);});
t('allowed additions and unrestricted defaults preserve old behaviour',()=>{a.ok(W.edit([],'A1-083',1,owned,scope).ok);a.deepEqual(W.query(rows,{pageSize:10}),W.query(rows,{pageSize:10,expansionFilters:{}}));});
