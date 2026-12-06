'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
// Offline stubs are replaced ONLY inside this isolated test process. The APK
// audit sets LUCKYDEX_REQUIRE_XY_PROMOS=1 and will never use these fixtures.
const requireReal=process.env.LUCKYDEX_REQUIRE_XY_PROMOS==='1';
const fixturePokemon=(id,name,type,mega=false)=>({id,setId:id.split('-')[0],number:id.split('-')[1],name,kind:'pokemon',stage:mega?'Stage 1':'Basic',hp:mega?220:170,types:[type],subtype:type,retreat:2,attacks:[{name:'Test',cost:[],damage:10,effect:{type:'noop'}}],abilities:[],battleFormat:'classic',battleEnabled:true,deckEligible:true,pokemonEX:true,megaEvolution:mega,evolvesFrom:mega?'Lucario-EX':null,prizeCards:2,tags:['pokemon-ex',...(mega?['mega-evolution']:[])],deckMeta:{roles:[],energyTypes:[],preferredEnergyTypes:[],preferredPartners:mega?['Lucario-EX']:[]}});
const dependencyModules=[
 [require('../app/src/main/assets/tcg-classic-furious-fists'),[fixturePokemon('xy3-54','Lucario-EX','Fighting'),fixturePokemon('xy3-55','M Lucario-EX','Fighting',true)]],
 [require('../app/src/main/assets/tcg-classic-phantom-forces'),[fixturePokemon('xy4-34','Gengar-EX','Psychic')]],
 [require('../app/src/main/assets/tcg-classic-primal-clash'),[fixturePokemon('xy5-29','Camerupt-EX','Fire'),fixturePokemon('xy5-91','Sharpedo-EX','Darkness')]]
];
const fixtureUsed=dependencyModules.some(([m])=>!m.CARDS.length);
if(!requireReal)for(const [m,rows] of dependencyModules)if(!m.CARDS.length){const cached=Object.values(require.cache).find(entry=>entry.exports===m);cached.exports={...m,CARDS:rows,cardById:id=>rows.find(c=>c.id===id)||null};}
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Fairy'].includes(t));
const ref=(cardId,uid)=>({cardId,uid});
const slot=(id,uid,benchSlot)=>({...core.makePokemonSlot(id,1,uid),...(benchSlot===undefined?{}:{benchSlot})});
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
function scene(side,id){
 const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:types,opponentEnergyTypes:types});
 s.phase='battle';s.activeSide=side;s.turnNumber=8;
 for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=slot(who===side?id:'sv10-104',who+'a');b.active.energy={};b.bench=[slot('sv10-104',who+'b',0),slot('sv10-104',who+'c',1)];b.hand=[];b.discard=[];b.energySupply=[];b.energyDiscard={};b.deck=Array.from({length:10},(_,i)=>ref('sv1-30',who+'d'+i));}
 return {s,us:s.sides[side],them:s.sides[foe]};
}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
function finish(s,choose){for(let i=0;i<30&&s.phase==='effectChoice';i++){const who=s.choiceSide;const choices=core.legalActions(s,who);const a=choose?.(choices)||choices.find(x=>x.type==='effectChoice'&&!x.choiceSkip)||choices.find(x=>x.type==='effectChoice'&&x.choiceSkip);assert.ok(a,JSON.stringify(choices));core.applyAction(s,who,a);}assert.notEqual(s.phase,'effectChoice');}
function attack(s,side,index,choose){act(s,side,a=>a.type==='attack'&&a.attackIndex===index);finish(s,choose);}
function flip(s,us,result){us.sm12WillTurn=s.turnNumber;us.sm12WillResult=result;}



const id=n=>'xyp-XY'+String(n);
const names=['Gengar','Camerupt','Sharpedo','Lucario'];
const parent=species=>data.CARDS.find(c=>c.name===species+'-EX'&&c.stage==='Basic'&&c.pokemonEX&&c.battleEnabled&&c.deckEligible!==false);
const lucarioMega=()=>data.CARDS.find(c=>c.name==='M Lucario-EX'&&c.megaEvolution&&c.battleEnabled&&c.deckEligible!==false);
const neutral=t=>{t.weaknessOverride='None';t.resistanceOverride='None';return t;};
const selectedAttack=(s,side,selection)=>{act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&a.effectSelection===selection);finish(s);};
const printNumbers=[166,198,'198a',199,200,'200a',201,211];
test('actual generated dependencies are mandatory in the APK audit, all 216 prints present with separate identities',()=>{
 if(requireReal)assert.equal(fixtureUsed,false,'historical catalogue generation required');
 for(const species of names)assert.ok(parent(species),species+' base EX unavailable');
 assert.ok(lucarioMega(),'M Lucario-EX unavailable');
 assert.deepEqual(data.coverage().xyPromos,{total:216,enabled:216});
 const set=data.SETS.find(c=>c.id==='xyp');assert.equal(set.complete,true);assert.equal(set.mixedOnly,true);
 const cards=printNumbers.map(n=>data.cardById(id(n)));assert.equal(new Set(cards.map(c=>c.id)).size,8);assert.equal(new Set(cards.map(c=>c.image)).size,8);
 for(const c of cards){assert.ok(c.battleEnabled&&c.deckEligible&&c.image);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:1}])[0]?.gameplayId,c.id);for(const a of c.attacks||[])assert.deepEqual(fx.validateEffect(a.effect),[]);if(c.kind==='trainer')assert.deepEqual(fx.validateEffect(c.effect),[]);}
 for(const [a,b] of [[198,'198a'],[200,'200a']]){assert.equal(data.cardById(id(b)).reprintOf,id(a));assert.deepEqual(data.cardById(id(a)).attacks,data.cardById(id(b)).attacks);}
 for(const [n,species,cost,hp] of [[166,'Gengar','PPPC',210],[198,'Camerupt','RRCC',230],[200,'Sharpedo','DDC',210]]){const c=data.cardById(id(n));assert.equal(c.evolvesFrom,species+'-EX');assert.equal(c.prizeCards,2);assert.equal(c.megaEvolution,true);assert.equal(c.hp,hp);assert.equal(c.attacks[0].cost,cost);}
});
for(const side of ['player','opponent']){
 test(side+' Hollow Geist deals 120 and inflicts both conditions',()=>{const {s,us,them}=scene(side,id(166));us.active.energy={Psychic:4};const target=neutral(them.active);attack(s,side,0);assert.ok(target.conditions.poison);assert.ok(target.conditions.confusion);assert.equal(s.log.find(x=>x.type==='attack'&&x.attack==='Hollow Geist').damage,120);});
 test(side+' Magma Eruption is optional and counts real basic and special Energy in both decks only',()=>{for(const n of [198,'198a'])for(const boost of [false,true]){const {s,us,them}=scene(side,id(n));us.active.energy={Fire:4};us.energySupply=['Fire','Fire','Fire'];them.energySupply=['Water','Water','Water'];us.deck.splice(0,3,ref('xy12-92','basic'),ref('xy12-90','special'),ref('sv1-30','pokemon'));them.deck.splice(0,3,ref('xy12-96','foeEnergy'),ref('sv1-188','trainer'),ref('sv1-33','foePokemon'));const t=neutral(them.active);selectedAttack(s,side,boost?'boost':'keep');assert.equal(t.damage,boost?240:120);assert.equal(us.discard.length,boost?3:0);assert.equal(them.discard.length,boost?3:0);assert.equal(us.energySupply.length,3);}});
 test(side+' Magma Eruption respects opposing deck discard protection',()=>{const {s,us,them}=scene(side,id(198));us.active.energy={Fire:4};us.deck[0]=ref('xy12-90','ourEnergy');them.deck[0]=ref('xy12-90','theirEnergy');them.active.tool=ref('sv3-191','patrolCap');neutral(them.active);selectedAttack(s,side,'boost');assert.equal(s.log.find(x=>x.type==='attack'&&x.attack==='Magma Eruption').damage,160);assert.equal(them.discard.length,0);assert.equal(us.discard.length,3);});
 test(side+' Torpedo Dive uses each Bench retreat cost, not the Active cost',()=>{for(const n of [200,'200a']){const {s,us,them}=scene(side,id(n));us.active.energy={Darkness:3};them.bench=[slot('sv10-104','free',0),slot('sv1-30','two',1),slot('ex12-84','three',2)];const t=neutral(them.active);attack(s,side,0);assert.equal(t.damage,120);assert.deepEqual(them.bench.map(p=>p.damage),[0,20,30]);}});
 test(side+' Torpedo Dive respects Float Stone and Bench protection',()=>{for(const protectedBench of [false,true]){const {s,us,them}=scene(side,id(200));us.active.energy={Darkness:3};them.bench=[slot('sv1-30','two',0),slot('ex12-84','three',1)];them.bench[0].tool=ref('bw9-99','float');if(protectedBench)s.stadium=ref('SNAPFLORIO-112','benchProtect');neutral(them.active);attack(s,side,0);assert.deepEqual(them.bench.map(p=>p.damage),protectedBench?[0,0]:[0,30]);}});
 test(side+' original EX parents evolve into the final Megas with the normal end-turn rule and correct Links',()=>{
  for(const [species,n,link] of [['Gengar',166,null],['Camerupt',198,199],['Camerupt','198a',199],['Sharpedo',200,201],['Sharpedo','200a',201],['Lucario',null,211]])for(const linked of [false,true]){if(linked&&!link)continue;const base=parent(species),mega=n?id(n):lucarioMega().id;const {s,us}=scene(side,base.id);us.active.enteredTurn=1;us.active.playedTurn=1;us.hand=[ref(mega,'mega')];if(linked){us.active.tool=ref(id(link),'link');assert.ok(fx.spiritLinkEvolution(data.cardById(id(link)),data.cardById(mega)));}act(s,side,a=>a.type==='evolve'&&a.cardId===mega);finish(s);assert.equal(us.active.cardId,mega);assert.equal(s.activeSide===side,linked);}
 });
 test(side+' unrelated Spirit Link cannot prevent a Mega turn ending',()=>{const {s,us}=scene(side,parent('Camerupt').id);us.active.enteredTurn=1;us.active.playedTurn=1;us.active.tool=ref(id(201),'wrong');us.hand=[ref(id(198),'mega')];act(s,side,a=>a.type==='evolve');finish(s);assert.notEqual(s.activeSide,side);});
}
