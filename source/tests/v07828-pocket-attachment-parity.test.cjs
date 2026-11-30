'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcgp-battle-data.js'),core=require('../app/src/main/assets/tcgp-battle-core.js'),ai=require('../app/src/main/assets/tcgp-battle-ai.js');
function fixture(side='player'){
 const s=core.createBattle({playerDeck:data.BEGINNER_IVYSAUR_DECK,opponentDeck:data.BEGINNER_IVYSAUR_DECK,seed:828,firstSide:side});
 assert.equal(s.format,'pocket');s.phase='battle';s.activeSide=side;s.turnNumber=8;
 const p=s.sides[side],f=s.sides[side==='player'?'opponent':'player'];p.turnCount=4;p.active=core.makePokemonSlot('A1-129',1,'a');p.bench=[core.makePokemonSlot('A1-001',1,'b')];p.active.energy={Psychic:2,Water:1};p.bench[0].energy={Grass:1};p.hand=[];p.deck=[];p.energyType='Psychic';p.energyAvailable=true;p.energyUsed=false;f.active=core.makePokemonSlot('A1-003',1,'f');f.bench=[];f.hand=[];return s;
}
for(const side of ['player','opponent'])test(`${side}: all Pocket tactical levels can complete Psydrive despite Psychic Sphere already being ready`,()=>{
 for(const level of ai.DIFFICULTIES){const s=fixture(side),p=s.sides[side];assert.equal(core.attackAvailability(s,side,0).usable,true);assert.equal(core.attackAvailability(s,side,1).usable,false);const a=ai.chooseAction(s,side,level,0);assert.equal(a.type,'attach',level);assert.equal(a.target,'active',level);assert.ok(core.legalActions(s,side).some(x=>ai.sameAction(x,a)));core.applyAction(s,side,a);assert.equal(core.attackAvailability(s,side,1).usable,true);assert.equal(p.active.energy.Psychic,3);assert.equal(p.bench[0].energy.Grass,1);assert.ok(!core.legalActions(s,side).some(x=>x.type==='attach'));}
});
test('Pocket charges a reserve when the active attacker is already fully funded',()=>{
 const s=fixture(),p=s.sides.player;p.active.energy={Psychic:3,Water:1};const a=ai.chooseAction(s,'player','Expert',0);assert.equal(a.type,'attach');assert.equal(a.target,'bench');core.applyAction(s,'player',a);assert.equal(p.bench[0].energy.Psychic,1);
});
test('Pocket evolution planning uses exact visible parent names and not hidden cards',()=>{
 const s=fixture(),p=s.sides.player;p.active=core.makePokemonSlot('A1-033',1,'a');p.active.energy={Fire:1};p.energyType='Fire';p.bench=[];const a={type:'attach',target:'active'},score=()=>ai._test.attachScore(a,s,'player');const initial=score();p.deck=[{cardId:'A1-034',uid:'hidden'}];assert.equal(score(),initial);p.hand=[{cardId:'A1-034',uid:'visible'}];assert.ok(score()>initial);p.hand=[{cardId:'A1-002',uid:'unrelated'}];assert.equal(score(),initial);
});
test('Pocket named costs cannot be advanced by the wrong Energy type',()=>{
 const s=fixture(),p=s.sides.player;p.active=core.makePokemonSlot('A1-104',1,'a');p.active.energy={Lightning:1};p.energyType='Fire';const a={type:'attach',target:'active'},wrong=ai._test.attachScore(a,s,'player');p.energyType='Lightning';assert.ok(ai._test.attachScore(a,s,'player')>wrong+20);
});
