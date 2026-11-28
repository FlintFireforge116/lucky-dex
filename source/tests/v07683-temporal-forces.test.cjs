 'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const sv=require('../app/src/main/assets/tcg-classic-temporal-forces'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),builder=require('../app/src/main/assets/tcg-classic-deck-builder'),opp=require('../app/src/main/assets/tcg-classic-opponents'),picker=require('../app/src/main/assets/tcg-classic-set-picker');
const source=require('../docs/SV5_CANONICAL_SOURCE.json'),raw=require('../data/classic/sv5-print-compact.json');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
test('Temporal Forces stage 1 canonical catalogue, exact metadata and artwork parity',()=>{
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(require.resolve('../data/classic/sv5-print-compact.json'))).digest('hex'),source.compactSha256);
 assert.equal(sv.CARDS.length,65);assert.equal(sv.coverage().total,218);assert.equal(sv.coverage().unregistered,153);assert.equal(sv.coverage().battleEnabled,65);assert.equal(sv.SET.complete,false);assert.equal(new Set(sv.CARDS.map(c=>c.id)).size,65);
 for(const p of raw){const c=sv.cardById(p.id);assert.equal(data.cardById(p.id),c);assert.deepEqual([c.name,c.number,c.rarity,c.kind,c.image,c.imageLarge],[p.name,p.number,p.rarity,p.kind,p.image,p.imageLarge]);assert.ok(c.deckEligible);if(p.kind==='trainer'){assert.equal(c.trainerType,p.trainerType);assert.ok(fx.supportsEffect(c.effect));continue;}assert.deepEqual([c.hp,c.types,c.evolvesFrom,c.retreat,c.weakness,c.resistance],[p.hp,p.types,p.evolvesFrom,p.retreat,p.weakness,p.resistance]);assert.deepEqual(c.attacks.map(a=>[a.name,a.cost,a.damageText||'',a.text]),p.attacks.map(a=>[a.name,a.cost.map(t=>codes[t]).join(''),a.damage,a.text]));for(const a of c.attacks){assert.ok(fx.supportsEffect(a.effect),c.id);assert.equal(a.effect.type==='noop',!a.text);}}
 for(const [a,b] of [[11,164],[32,167],[45,168],[55,169],[75,172],[86,174],[102,177],[116,179],[132,181]])assert.deepEqual(sv.cardById('sv5-'+a).attacks,sv.cardById('sv5-'+b).attacks);
});
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
function scene(side,id){const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:['Grass','Fire','Water','Lightning','Fighting','Psychic'],opponentEnergyTypes:['Grass','Fire','Water','Lightning','Fighting','Psychic']});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?id:'sv3pt5-6',1,who+'a');b.active.energy={Grass:4,Fire:4,Water:4,Lightning:4,Psychic:4,Fighting:4,Darkness:4,Metal:4};b.bench=[{...core.makePokemonSlot('sv3pt5-6',1,who+'b'),benchSlot:0}];}return {s,us:s.sides[side],them:s.sides[foe]};}
function attack(s,side,i=0){const a=core.legalActions(s,side).find(a=>a.type==='attack'&&a.attackIndex===i);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}


test('Temporal Forces registry, owned artwork, mixed generation and standalone gate',()=>{
 for(const ids of [builder.SET_IDS,opp.SETS]){assert.ok(ids.includes('sv5'));assert.match(picker.html({ids,selected:['sv5']}),/data-set-choice="sv5"/);}
 const owned=data.projectOwnedCards([{id:'library:sv5:001',quantity:2},{setId:'sv5',number:'1/162',quantity:1},{id:'sv5-164',quantity:4}]);assert.equal(owned.find(x=>x.gameplayId==='sv5-1').quantity,3);assert.ok(owned.some(x=>x.gameplayId==='sv5-164'));
 const rows=data.CARDS.filter(c=>['sv4pt5','sv5'].includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
 assert.equal(builder.buildDeck(rows,{sets:['sv5']}).ok,false);assert.equal(opp.generate({sets:['sv5'],type:'Water',seed:3}).ok,false);
 const result=builder.buildDeck(rows,{sets:['sv4pt5','sv5'],types:['Water'],focusCardId:'sv5-44',randomSeed:7});assert.ok(result.ok,result.error);assert.ok(result.cards.includes('sv5-44'));
 const generated=opp.generate({sets:['sv4pt5','sv5'],type:'Water',seed:3});assert.ok(generated.ok,generated.error);
});
for(const side of ['player','opponent']){
 test(side+' Rapidash recoil and Excadrill illustration recoil',()=>{for(const [id,amount] of [['sv5-27',30],['sv5-174',50]]){const {s,us}=scene(side,id);const own=us.active;attack(s,side,1);assert.equal(own.damage,amount);}});
 test(side+' Girafarig adds damage per opposing damage counter',()=>{const {s,them}=scene(side,'sv5-66');const target=them.active;target.damage=30;attack(s,side);assert.equal(target.damage,80);});
 test(side+' Solosis coin gate',()=>{for(const [seed,amount] of [[1,30],[0x80000000,0]]){const {s,them}=scene(side,'sv5-70');s.rngState=seed;const target=them.active;attack(s,side);assert.equal(target.damage,amount);}});
 test(side+' Cutiefly illustration healing',()=>{const {s,us}=scene(side,'sv5-172');const own=us.active;own.damage=20;attack(s,side);assert.equal(own.damage,10);});
 test(side+' Ponyta searches only Basic Energy',()=>{const {s,us}=scene(side,'sv5-26');us.hand=[];us.deck=[{uid:'basic',cardId:'base1-98'},{uid:'special',cardId:'sv4-266'},{uid:'poke',cardId:'sv5-2'}];attack(s,side);for(let i=0;i<5&&s.phase==='effectChoice';i++){const opts=core.legalActions(s,side);const a=opts.find(x=>!x.choiceSkip)||opts[0];assert.ok(a);core.applyAction(s,side,a);}assert.deepEqual(us.hand.map(x=>x.uid),['basic']);});
 test(side+' Keldeo draws two cards',()=>{const {s,us}=scene(side,'sv5-44');us.hand=[];us.deck=Array.from({length:4},(_,i)=>({uid:'draw'+i,cardId:'sv5-2'}));attack(s,side);assert.equal(us.hand.length,2);});
}
