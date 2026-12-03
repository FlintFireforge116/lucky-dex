'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-destined-rivals');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../scripts/sv10-stage7-rows.json');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
const ref=(cardId,uid)=>({cardId,uid});
const slot=(id,uid,benchSlot)=>({...core.makePokemonSlot(id,1,uid),...(benchSlot===undefined?{}:{benchSlot})});
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless'].includes(t));
function scene(side,id){
 const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:types,opponentEnergyTypes:types});
 s.phase='battle';s.activeSide=side;s.turnNumber=8;
 for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=slot(who===side?id:'sv8-133',who+'a');b.active.energy=Object.fromEntries(types.map(t=>[t,4]));b.bench=[slot('sv10-104',who+'b',0),slot('sv10-104',who+'c',1)];b.hand=[];b.discard=[];b.energySupply=[];b.energyDiscard={};}
 return {s,us:s.sides[side],them:s.sides[foe]};
}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
function finish(s){for(let i=0;i<30&&s.phase==='effectChoice';i++){const who=s.choiceSide;const choices=core.legalActions(s,who);const a=choices.find(x=>x.type==='effectChoice'&&!x.choiceSkip)||choices.find(x=>x.type==='effectChoice'&&x.choiceSkip);assert.ok(a,JSON.stringify(choices));core.applyAction(s,who,a);}assert.notEqual(s.phase,'effectChoice');}
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);}
test('stage 7 adds fourteen exact print identities with supported effects',()=>{
 assert.equal(pre.coverage().total,244);assert.ok(pre.coverage().battleEnabled>=128);assert.deepEqual(pre.coverage().disabled,[]);
 for(const p of rows){const c=pre.cardById(p.id);assert.ok(c?.battleEnabled,p.id);assert.equal(data.cardById(p.id),c);assert.equal(c.name,p.name);assert.equal(c.image,p.image);assert.equal(c.rarity,p.rarity);
 if(p.kind==='trainer'){assert.equal(c.text,p.rules[0]);assert.ok(fx.supportsEffect(c.effect));}else{assert.equal(c.hp,p.hp);assert.equal(c.evolvesFrom,p.evolvesFrom);for(const [i,a] of p.attacks.entries()){assert.equal(c.attacks[i].text,a.text);assert.equal(c.attacks[i].cost,a.cost.map(t=>codes[t]).join(''));assert.ok(fx.supportsEffect(c.attacks[i].effect));}for(const [i,a] of p.abilities.entries()){assert.equal(c.abilities[i].text,a.text);assert.ok(fx.supportsEffect(c.abilities[i].effect));}}}
 for(const [a,b] of [[190,34],[192,42],[221,165],[236,165],[226,176]]){const x=pre.cardById('sv10-'+a),y=pre.cardById('sv10-'+b);assert.notEqual(x.image,y.image);assert.deepEqual(x.attacks,y.attacks);assert.deepEqual(x.abilities,y.abilities);assert.deepEqual(x.effect,y.effect);}
});
for(const side of ['player','opponent']){
 test(side+' Quilava finds the named Supporter and cannot repeat the Ability',()=>{const {s,us}=scene(side,'sv10-33');us.deck=[ref('sv10-226','wrong'),ref('sv10-236','adventure'),ref('sv10-32','pokemon')];act(s,side,a=>a.type==='ability');finish(s);assert.deepEqual(us.hand.map(r=>r.uid),['adventure']);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Typhlosion counts only Ethan Adventure prints in discard',()=>{for(const id of ['sv10-34','sv10-190']){const {s,us,them}=scene(side,id);us.discard=[ref('sv10-165','first'),ref('sv10-236','second'),ref('sv10-176','wrong'),ref('sv10-32','pokemon')];const d=them.active;act(s,side,a=>a.type==='attack'&&a.attackIndex===0);finish(s);assert.equal(d.damage,160);}});
 test(side+' Blaziken pays two attached Energy and damages exactly one opposing Bench',()=>{const {s,us,them}=scene(side,'sv10-192');const a=us.active,d=them.active,b=them.bench.slice();a.energy={Fire:4};act(s,side,x=>x.type==='attack'&&x.attackIndex===1);finish(s);assert.equal(a.energy.Fire||0,2);assert.equal(d.damage,120);assert.deepEqual(b.map(x=>x.damage).sort((x,y)=>x-y),[0,120]);assert.deepEqual(us.bench.map(x=>x.damage),[0,0]);});
 test(side+' Skarmory heals fifty and retains the next-own-turn retreat lock',()=>{const {s,us,them}=scene(side,'sv10-141');const a=us.active,turn=s.turnNumber;a.damage=70;act(s,side,x=>x.type==='attack'&&x.attackIndex===0);finish(s);assert.equal(a.damage,20);assert.ok(a.locks.some(x=>x.action==='retreat'&&x.expiresTurn===turn+2));assert.equal(them.active.damage,0);});
 test(side+' Steven Skarmory hits exactly two distinct opposing targets',()=>{const {s,us,them}=scene(side,'sv10-142');const targets=[them.active,...them.bench];act(s,side,x=>x.type==='attack'&&x.attackIndex===1);finish(s);assert.deepEqual(targets.map(x=>x.damage).sort((x,y)=>x-y),[0,50,50]);assert.deepEqual(us.bench.map(x=>x.damage),[0,0]);});
 test(side+' Ethan Adventure accepts named Pokemon and physical Basic Fire only',()=>{const {s,us}=scene(side,'sv10-33');us.deck=[ref('sv10-32','ethan1'),ref('sv10-34','ethan2'),ref('base1-98','fire'),ref('base1-99','grass'),ref('sv10-90','wrong')];play(s,side,us,'sv10-221');finish(s);assert.deepEqual(us.hand.map(r=>r.uid).sort(),['ethan1','ethan2','fire']);assert.deepEqual(us.deck.map(r=>r.uid).sort(),['grass','wrong']);});
 test(side+' Ethan Adventure can choose one finite Zone Fire on a successful search coin',()=>{const {s,us}=scene(side,'sv10-33');us.deck=[ref('sv10-90','wrong')];us.energySupply=['Psychic','Fire'];us.sm12WillTurn=s.turnNumber;us.sm12WillResult=true;play(s,side,us,'sv10-165');finish(s);assert.equal(us.hand.length,1);assert.ok(data.cardById(us.hand[0].cardId).basicEnergy);assert.equal(data.cardById(us.hand[0].cardId).subtype,'Fire');assert.deepEqual(us.energySupply,['Psychic']);assert.deepEqual(us.deck.map(r=>r.uid),['wrong']);assert.ok(s.log.some(x=>x.reason==='Hybrid Basic Energy deck search'&&x.heads));});
 test(side+' Petrel searches Trainers but not Pokemon or Energy',()=>{const {s,us}=scene(side,'sv10-33');us.deck=[ref('sv10-178','valid'),ref('sv10-90','wrong'),ref('base1-98','energy')];play(s,side,us,'sv10-226');finish(s);assert.deepEqual(us.hand.map(r=>r.uid),['valid']);});
 test(side+' Transceiver finds Rocket Supporter, not another Item or unrelated Supporter',()=>{const {s,us}=scene(side,'sv10-33');us.deck=[ref('sv10-226','valid'),ref('sv10-178','wrongItem'),ref('sv10-165','wrongSupporter'),ref('sv10-90','wrongPokemon')];play(s,side,us,'sv10-178');finish(s);assert.deepEqual(us.hand.map(r=>r.uid),['valid']);});
 test(side+' TM Machine finds Technical Machine Tools only',()=>{const {s,us}=scene(side,'sv10-33');us.deck=[ref('sv8-188','tm'),ref('sv4-159','wrongTool'),ref('sv10-178','wrongItem')];play(s,side,us,'sv10-181');finish(s);assert.deepEqual(us.hand.map(r=>r.uid),['tm']);});
}
