'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
const opponent=require('../app/src/main/assets/tcg-classic-opponents');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Psychic'].includes(t));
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



const id=n=>'swshp-SWSH'+String(n).padStart(3,'0');
const ai=require('../app/src/main/assets/tcgp-battle-ai');
const groups=[{start:139,type:'Lightning',hp:300},{start:163,type:'Metal',hp:320}];
const unionActions=(s,side)=>core.legalActions(s,side).filter(a=>a.type==='vUnionBench');
const refs=(start)=>Array.from({length:4},(_,i)=>ref(id(start+i),'piece-'+(start+i)));
test('eight unique V-UNION prints use complete four-piece metadata and three prizes',()=>{
 assert.ok(data.coverage().swshPromos.enabled>=288);
 for(const g of groups)for(const r of refs(g.start)){const c=data.cardById(r.cardId);assert.equal(c.stage,'V-UNION');assert.ok(c.pokemonV&&c.pokemonVUnion&&c.battleEnabled&&c.deckEligible);assert.equal(data.prizeValue(c),3);assert.equal(c.hp,g.hp);assert.equal(c.attacks.length,4);assert.equal(c.vUnionParts.length,4);for(const a of c.attacks)assert.deepEqual(fx.validateEffect(a.effect),[]);}
});
test('a legal manual deck accepts four distinct pieces, not duplicate pieces',()=>{const ids=refs(139).map(r=>r.cardId),deck30=[...deck.slice(4),...ids];assert.ok(data.validateDeck(deck30).ok,JSON.stringify(data.validateDeck(deck30)));assert.ok(!data.validateDeck([...deck.slice(4),ids[0],ids[0],ids[2],ids[3]]).ok);});
for(const side of ['player','opponent'])for(const g of groups){
 test(`${side} ${g.start}: requires four distinct pieces in own discard and one free Bench, not hand`,()=>{
  const {s,us,them}=scene(side,'sv10-104'),parts=refs(g.start);us.hand=parts.slice();assert.equal(unionActions(s,side).length,0);assert.ok(!core.legalActions(s,side).some(a=>a.type==='bench'&&parts.some(r=>r.cardId===a.cardId)));
  us.discard=parts.slice(0,3);them.discard=[parts[3]];assert.equal(unionActions(s,side).length,0);us.discard.push({...parts[0],uid:'duplicate'});assert.equal(unionActions(s,side).length,0);us.discard.pop();us.discard.push(parts[3]);them.discard=[];us.hand=[];
  us.bench.push(slot('sv10-104','third',2));assert.equal(unionActions(s,side).length,0);us.bench.pop();
  const before=us.discard.map(r=>r.uid);act(s,side,a=>a.type==='vUnionBench');const assembled=us.bench.find(p=>p.cardId===id(g.start));assert.ok(assembled);assert.equal(assembled.benchSlot,2);assert.equal(assembled.stack.length,1);assert.deepEqual(assembled.vUnionParts.map(r=>r.uid),before);assert.equal(us.discard.length,0);assert.equal(core.maxHp(s,side,assembled),g.hp);assert.ok(us.vUnionUsed.includes(data.cardById(assembled.cardId).vUnionGroup));
  us.bench=us.bench.filter(p=>p!==assembled);us.discard=parts;assert.equal(unionActions(s,side).length,0);
 });
 test(`${side} ${g.start}: Union Gain attaches only discarded matching Energy, maximum two`,()=>{const {s,us}=scene(side,id(g.start));us.active.energy={[g.type]:1};us.energyDiscard={[g.type]:3,Water:2};attack(s,side,0);assert.equal(us.active.energy[g.type],3);assert.equal(us.energyDiscard[g.type],1);assert.equal(us.energyDiscard.Water,2);});
 test(`${side} ${g.start}: assembled knockout recovers all four original piece UIDs and awards three prizes`,()=>{
  const {s,us,them}=scene(side,'sv10-104');us.discard=refs(g.start);act(s,side,a=>a.type==='vUnionBench');const a=us.bench.pop();us.bench.push({...us.active,benchSlot:2});us.active=a;a.benchSlot=null;a.damage=g.hp-10;
  const enemy=side==='player'?'opponent':'player';s.activeSide=enemy;them.active=slot('swshp-SWSH071','enemy');them.active.energy={Fire:2};const prizesBefore=them.prizes.length;attack(s,enemy,1);while(s.phase==='effectChoice')finish(s);assert.ok(![us.active,...us.bench].some(p=>p?.uid===a.uid));assert.deepEqual(us.discard.filter(r=>r.cardId.startsWith('swshp-SWSH')).map(r=>r.uid).sort(),refs(g.start).map(r=>r.uid).sort());assert.equal(prizesBefore-them.prizes.length,3);
 });
}
test('CPU chooses legal V-UNION assembly',()=>{const {s,us}=scene('opponent','sv10-104');us.discard=refs(139);const a=ai.chooseAction(s,'opponent','Expert',0);assert.equal(a.type,'vUnionBench');});
test('Pikachu Disconnect locks Items but not Supporters',()=>{const {s,us,them}=scene('player',id(139));us.active.energy={Lightning:3};them.active=slot('sv10-104','enemy');attack(s,'player',2);assert.equal(fx.isActionLocked(s,'opponent','Item',data.cardById),true);assert.equal(fx.isActionLocked(s,'opponent','Supporter',data.cardById),false);});
test('Zacian Master Blade discards exactly three Energy',()=>{const {s,us}=scene('player',id(163));us.active.energy={Metal:5};attack(s,'player',3);assert.equal(us.active.energy.Metal,2);assert.equal(us.energyDiscard.Metal,3);});
for(const side of ['player','opponent']){
 test(`${side}: Scoop Up returns all four pieces as physical cards, no second assembly`,()=>{const {s,us}=scene(side,'sv10-104');us.discard=refs(139);act(s,side,a=>a.type==='vUnionBench');us.hand=[ref('base1-78','scoop')];act(s,side,a=>a.type==='trainer'&&a.cardId==='base1-78'&&a.target==='bench'&&a.benchIndex===2);finish(s);assert.deepEqual(us.hand.filter(r=>r.cardId.startsWith('swshp-SWSH')).map(r=>r.uid).sort(),refs(139).map(r=>r.uid).sort());assert.ok(!us.bench.some(p=>p.cardId===id(139)));us.discard.push(...us.hand.splice(0));assert.equal(unionActions(s,side).length,0);});
 test(`${side}: Zacian's Crowned Sword debuffs only the original defending Pokémon`,()=>{const {s,us,them}=scene(side,id(163));us.active.energy={Metal:3};them.active=slot('swshp-SWSH005','defender');them.bench=[slot('swshp-SWSH005','different',0)];attack(s,side,1);const enemy=side==='player'?'opponent':'player';assert.equal(fx.modifierAmount(s,enemy,them.active,'attackDamage',data.cardById),-150);assert.equal(fx.modifierAmount(s,enemy,them.bench[0],'attackDamage',data.cardById),0);});
}
