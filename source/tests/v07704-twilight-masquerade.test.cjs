 'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const sv=require('../app/src/main/assets/tcg-classic-twilight-masquerade'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),builder=require('../app/src/main/assets/tcg-classic-deck-builder'),opp=require('../app/src/main/assets/tcg-classic-opponents'),picker=require('../app/src/main/assets/tcg-classic-set-picker');
const source=require('../docs/SV6_CANONICAL_SOURCE.json'),raw=require('../data/classic/sv6-print-compact.json');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
test('SV6 canonical metadata, exact artwork, attack costs and support',()=>{
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(require.resolve('../data/classic/sv6-print-compact.json'))).digest('hex'),source.compactSha256);
 assert.equal(sv.CARDS.length,226);assert.equal(sv.coverage().total,226);assert.equal(sv.coverage().unregistered,0);assert.equal(sv.coverage().battleEnabled,226);assert.equal(sv.SET.complete,true);assert.equal(new Set(sv.CARDS.map(c=>c.id)).size,226);
 for(const p of raw){const c=sv.cardById(p.id);assert.equal(data.cardById(p.id),c);assert.deepEqual([c.name,c.number,c.rarity,c.kind,c.image,c.imageLarge,c.hp,c.types,c.evolvesFrom,c.retreat,c.weakness,c.weaknessValue,c.resistance,c.resistanceValue],[p.name,p.number,p.rarity,p.kind,p.image,p.imageLarge,p.hp,p.types,p.evolvesFrom,p.retreat,p.weakness,p.weaknessValue,p.resistance,p.resistanceValue]);assert.ok(c.deckEligible);for(let i=0;i<(p.attacks||[]).length;i++){const a=c.attacks[i],b=p.attacks[i];assert.equal(a.name,b.name);assert.equal(a.cost,b.cost.map(t=>codes[t]).join(''));assert.equal(a.text,b.text);assert.equal(a.damage,b.damage.includes('×')?0:Number(b.damage.match(/\d+/)?.[0]||0));assert.ok(fx.supportsEffect(a.effect));}}
 for(const [a,b] of [[71,177],[121,184]])assert.deepEqual(sv.cardById('sv6-'+a).attacks,sv.cardById('sv6-'+b).attacks);
});
test('SV6 registry, owned artwork, mixed generation and standalone availability',()=>{
 for(const ids of [builder.SET_IDS,opp.SETS]){assert.ok(ids.includes('sv6'));assert.match(picker.html({ids,selected:['sv6']}),/data-set-choice="sv6"/);}
 const owned=data.projectOwnedCards([{id:'library:sv6:001',quantity:2},{setId:'sv6',number:'1/167',quantity:1},{id:'sv6-177',quantity:4}]);assert.equal(owned.find(x=>x.gameplayId==='sv6-1').quantity,3);assert.ok(owned.some(x=>x.gameplayId==='sv6-177'));
 const rows=data.CARDS.filter(c=>['sv5','sv6'].includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
 assert.ok(builder.buildDeck(rows,{sets:['sv6'],types:['Grass'],randomSeed:7}).ok);assert.ok(opp.generate({sets:['sv6'],type:'Water',seed:3}).ok);
 const result=builder.buildDeck(rows,{sets:['sv5','sv6'],types:['Grass'],focusCardId:'sv6-1',randomSeed:7});assert.ok(result.ok,result.error);assert.ok(result.cards.includes('sv6-1'));
 const generated=opp.generate({sets:['sv5','sv6'],type:'Grass',seed:3});assert.ok(generated.ok,generated.error);
});
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
function scene(side,id){const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:['Grass','Fire','Water','Lightning','Fighting','Psychic'],opponentEnergyTypes:['Grass','Fire','Water','Lightning','Fighting','Psychic']});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?id:'sv3pt5-6',1,who+'a');b.active.energy={Grass:4,Fire:4,Water:4,Lightning:4,Psychic:4,Fighting:4,Darkness:4,Metal:4};b.bench=[{...core.makePokemonSlot('sv3pt5-6',1,who+'b'),benchSlot:0}];}return {s,us:s.sides[side],them:s.sides[foe]};}
function attack(s,side,i=0){const a=core.legalActions(s,side).find(a=>a.type==='attack'&&a.attackIndex===i);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}


for(const side of ['player','opponent']){
 test(side+' Phantump heals itself by 20',()=>{const {s,us}=scene(side,'sv6-12');const own=us.active;own.damage=30;attack(s,side);assert.equal(own.damage,10);});
 test(side+' Darmanitan recoil is 70',()=>{const {s,us}=scene(side,'sv6-35');const own=us.active;attack(s,side,1);assert.equal(own.damage,70);});
 test(side+' Heliolisk alternate art recoil',()=>{for(const id of ['sv6-71','sv6-177']){const {s,us}=scene(side,id);const own=us.active;attack(s,side);assert.equal(own.damage,20);}});
 test(side+' Ducklett draws exactly two',()=>{const {s,us}=scene(side,'sv6-139');us.hand=[];us.deck=Array.from({length:4},(_,i)=>({uid:'draw'+i,cardId:'sv6-1'}));attack(s,side);assert.equal(us.hand.length,2);});
 test(side+' Venipede applies poison',()=>{const {s,them}=scene(side,'sv6-115');const p=them.active;attack(s,side);assert.ok(p.conditions.poison);});
}
