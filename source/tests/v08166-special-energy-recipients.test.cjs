'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),S=require(A+'tcg-deck-synergy'),B=require(A+'tcg-classic-deck-builder'),D=require(A+'tcg-classic-decks'),core=require(A+'tcgp-battle-core');
const c=C.cardById,base='base1-58';
const groups=[
 ['Rapid Strike',['swsh5-140','swsh5-182','swsh6-159'],'swsh5-9'],
 ['Single Strike',['swsh5-141','swsh5-183','swsh6-157'],'swsh5-23'],
 ['Fusion Strike',['swsh8-244'],'swsh8-13'],
 ['Team Rocket',['sv10-182','me2pt5-217'],'sv10-19'],
 ['Team Aqua',['ex4-86','dc1-33'],'ex4-1'],
 ['Team Magma',['ex4-87','dc1-34'],'ex4-7'],
 ['Dark/Rocket',['ex7-95'],'base5-1'],
 ['Light/Shining',['neo4-16'],'neo4-12'],
 ['non-ex evolution',['ex4-88','ex9-87','ex14-88','pop5-4','ex8-95','ex15-89','pop4-10'],'base1-6'],
 ['Stage 1/2',['ex8-93','ex15-87','pop5-8','ex10-98'],'ex2-94'],
 ['Stage 1/2/BREAK',['sm10-190','sm10-234'],'xy10-14'],
 ['evolved',['ecard2-145'],'base1-6']
];
function legal(energy,mon,side='player'){
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:166,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;const us=s.sides[side];us.turnCount=4;us.active=core.makePokemonSlot(mon,1,'recipient');us.hand=[{uid:'energy',cardId:energy}];us.handEnergyUsed=false;
 return core.legalActions(s,side).some(a=>a.type==='attachSpecial'&&a.target==='active');
}
for(const [label,ids,yes] of groups)test(`${label}: audited print recipient guard agrees with ordinary hand attachment`,()=>{
 for(const id of ids){assert.ok(S.specialEnergyRecipientRequirement(c(id)),id);for(const [mon,expected] of [[yes,true],[base,false]]){assert.equal(S.specialEnergyRecipientMet(c(id),[c(mon)]),expected,id+' '+mon);for(const side of ['player','opponent'])assert.equal(legal(id,mon,side),expected,id+' '+mon+' '+side);}
 assert.ok(S.report([c(base),c(id)],['Lightning']).dead.includes(c(id).name));assert.ok(!S.report([c(yes),c(id)],['Lightning']).dead.includes(c(id).name));}
});
test('ordinary unrestricted Energy and ex evolution exceptions are preserved',()=>{
 assert.ok(!S.specialEnergyRecipientRequirement(c('base1-96')));assert.ok(S.specialEnergyRecipientMet(c('base1-96'),[c(base)]));
 // Retro Energy's printed attachment is unrestricted; only its optional bonus requires evolution.
 assert.ok(!S.specialEnergyRecipientRequirement(c('ecard3-144')));assert.ok(S.specialEnergyRecipientMet(c('ecard3-144'),[c(base)]));
 for(const side of ['player','opponent']){assert.equal(legal('ecard3-144',base,side),true);assert.equal(legal('ecard3-144','ex2-94',side),true);}
 assert.ok(!S.report([c(base),c('ecard3-144')],['Lightning']).dead.includes('Retro Energy'));
 for(const id of groups[8][1]){assert.equal(S.specialEnergyRecipientMet(c(id),[c('ex2-94')]),false);assert.equal(legal(id,'ex2-94'),false);}
 assert.equal(S.specialEnergyRecipientMet(c('ecard2-145'),[c('ecard1-17')]),false);assert.equal(legal('ecard2-145','ecard1-17'),false);
});
test('Urn and Colress Machine need named physical Energy and a compatible recipient',()=>{
 for(const [id,mon,energy,other] of [['swsh5-139','swsh5-23','swsh5-141','swsh6-157'],['swsh6-229','swsh5-23','swsh5-183','swsh6-157'],['bw8-119','bw8-3','bw8-127','base1-96']]){
 const t=c(id),e=c(energy);assert.ok(e?.specialEnergy,energy);const score=ids=>S.trainerScore(t,S.context(ids.map(c),['Fire','Water','Darkness']));assert.equal(score([mon]),-Infinity);assert.equal(score([mon,other]),-Infinity);assert.equal(score([base,energy]),-Infinity);assert.ok(Number.isFinite(score([mon,energy])),id);}
});
test('targetless Energy and Urn are not generated, retained Energy remains legal and warned',()=>{
 const sets=['base1','swsh5','sv10'],rows=C.CARDS.filter(p=>sets.includes(p.setId)&&p.battleEnabled&&p.deckEligible!==false&&!p.basicEnergy&&(p.kind==='pokemon'?p.id===base:p.kind==='trainer'||['swsh5-140','swsh5-141','sv10-182'].includes(p.id))).map(p=>({gameplayId:p.id,quantity:4}));
 for(const style of ['random','competitive']){const opts={style,sets,focusCardId:base,types:['Lightning'],randomSeed:166,basicOnly:true};const r=B.buildDeck(rows,opts);assert.ok(r.ok,r.errors.join('; '));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.ok(!r.cards.some(id=>S.specialEnergyRecipientRequirement(c(id))||c(id).name==='Urn of Vitality'));const retained=B.buildDeck(rows,{...opts,cards:['swsh5-141','sv10-182','swsh5-139']});assert.ok(retained.ok,retained.errors.join('; '));assert.ok(D.validateDraft(retained.cards,rows,{requireFull:true}).ok);for(const id of ['swsh5-141','sv10-182','swsh5-139']){assert.ok(retained.cards.includes(id),id);assert.ok(retained.plan.dead.includes(c(id).name),id);}}
});
