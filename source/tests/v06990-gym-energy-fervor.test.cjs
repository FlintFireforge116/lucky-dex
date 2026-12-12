'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const assets=path.resolve(__dirname,'../app/src/main/assets');
const data=require(path.join(assets,'tcg-classic-battle-data.js'));
const core=require(path.join(assets,'tcgp-battle-core.js'));
const classicDecks=require(path.join(assets,'tcg-classic-decks.js'));
const ui=require(path.join(assets,'tcgp-battle-ui.js'));

function battle(){
 const s=core.createBattle({format:'classic',playerDeck:classicDecks.LOANER_DECK,opponentDeck:classicDecks.LOANER_DECK,seed:6990,playerEnergyTypes:['Fire'],opponentEnergyTypes:['Psychic']});
 s.phase='battle';s.activeSide='player';s.turnNumber=4;s.sides.player.turnCount=3;
 s.sides.player.active=core.makePokemonSlot('base1-28',2,'my-growlithe');
 return s;
}

test('All Gym Challenge Basic Energy cards have the right typed identity',()=>{
 const names={127:'Fighting',128:'Fire',129:'Grass',130:'Lightning',131:'Psychic',132:'Water'};
 for(const [number,type] of Object.entries(names)){
  const card=data.cardById(`gym2-${number}`);
  assert.equal(card.basicEnergy,true);
  assert.equal(card.subtype,type,card.id);
  assert.deepEqual(card.types,[type],card.id);
  assert.equal(card.deckEligible,false,'Classic Energy comes from the Energy Zone, not the deck');
 }
});

test('Fervor explains its separate Energy Zone adaptation while retaining printed rules',()=>{
 const card=data.cardById('gym2-124');
 assert.match(card.text,/Reveal the top three cards/);
 const rules=ui.cardRulesHtml(card);
 assert.match(rules,/Reveal the top three cards/);
 assert.match(rules,/Classic 30 adaptation:/);
 assert.match(rules,/Flip 3 coins/);
 assert.match(rules,/For each heads, add 1 Fire Energy/);
 assert.match(rules,/For each tails, discard the top card/);
 assert.match(rules,/without using your normal Energy Zone attachment/);
 assert.doesNotMatch(ui.cardRulesHtml(data.cardById('gym2-126')),/Classic 30 adaptation:/);
});

// Pick deterministic xorshift seeds for each of the eight possible sequences.
function seeds(){
 const out=new Map();
 for(let seed=1;out.size<8&&seed<100000;seed++){
  let x=seed,flips=[];for(let i=0;i<3;i++){x^=x<<13;x^=x>>>17;x^=x<<5;flips.push((x>>>0)/4294967296<0.5);}
  const key=flips.map(Number).join('');if(!out.has(key))out.set(key,seed);
 }
 assert.equal(out.size,8);return out;
}
function play(side,seed,supply=['Fire','Water','Fire','Fire'],deckCount=4){
 const s=battle(),ss=s.sides[side];s.activeSide=side;ss.turnCount=3;
 ss.active=core.makePokemonSlot('base1-28',2,'fervor-growlithe-'+side);
 ss.deck=Array.from({length:deckCount},(_,i)=>({uid:'deck'+(i+1),cardId:'base1-44'}));
 ss.hand=[{uid:'fervor',cardId:'gym2-124'}];ss.discard=[];ss.energySupply=[...supply];ss.nextEnergyType=supply[0]||null;ss.energyUsed=true;s.rngState=seed;s.log=[];
 const action=core.legalActions(s,side).find(a=>a.type==='trainer'&&a.cardId==='gym2-124');assert.ok(action,'Fervor is playable');
 core.applyAction(s,side,action);return {s,ss};
}
for(const side of ['player','opponent'])for(const [key,seed] of seeds())test(`Fervor ${side} ${key}: each heads gains Fire and each tails mills one`,()=>{
 const {s,ss}=play(side,seed),heads=key.split('1').length-1,tails=3-heads;
 const coins=s.log.filter(e=>e.type==='coin');assert.equal(coins.length,1);assert.deepEqual(coins[0].results,key.split('').map(x=>x==='1'));
 const generated=ss.hand.filter(r=>r.cardId==='gym2-128');assert.equal(generated.length,heads);assert.ok(generated.every(r=>r.zoneGenerated));assert.equal(new Set(generated.map(r=>r.uid)).size,heads);
 assert.deepEqual(ss.discard.filter(r=>r.uid.startsWith('deck')).map(r=>r.uid),Array.from({length:tails},(_,i)=>'deck'+(i+1)));
 assert.equal(ss.deck.length,4-tails);assert.equal(ss.energySupply.filter(t=>t==='Fire').length,3-heads);assert.equal(ss.energySupply.filter(t=>t==='Water').length,1);assert.equal(ss.nextEnergyType,ss.energySupply[0]);assert.equal(ss.energyUsed,true);
 for(let i=0;i<heads;i++){
  // The separate hand-Energy allowance is still once per turn.
  if(i){assert.equal(core.legalActions(s,side).some(a=>a.type==='attachSpecial'&&a.cardId==='gym2-128'),false);ss.handEnergyUsed=false;s.turnNumber++;}
  const action=core.legalActions(s,side).find(a=>a.type==='attachSpecial'&&a.cardId==='gym2-128'&&a.target==='active');assert.ok(action,'generated Energy can attach after the regular attachment');core.applyAction(s,side,action);
 }
 assert.equal(ss.active.energy.Fire||0,heads);assert.equal(ss.active.energy.Colorless||0,0);assert.equal(ss.hand.filter(r=>r.cardId==='gym2-128').length,0);
 if(heads){const html=ui._test.liveAttachedEnergyHtml({energyPool:ss.active.energy,specialEnergy:ss.active.specialEnergy});assert.match(html,/data-energy="Fire"/);assert.doesNotMatch(html,/data-energy="Colorless"/);}
});
test('Fervor cannot create unavailable Fire Energy or discard nonexistent cards',()=>{
 const mixed=play('player',seeds().get('110'),['Water','Fire'],0);assert.equal(mixed.ss.hand.filter(r=>r.cardId==='gym2-128').length,1);assert.deepEqual(mixed.ss.energySupply,['Water']);assert.equal(mixed.ss.deck.length,0);assert.equal(mixed.s.log.find(e=>e.type==='gymChallengeEffect').discarded,0);
 const tails=play('opponent',seeds().get('000'),[],1);assert.equal(tails.ss.deck.length,0);assert.equal(tails.ss.discard.filter(r=>r.uid.startsWith('deck')).length,1);assert.equal(tails.s.log.find(e=>e.type==='gymChallengeEffect').discarded,1);
 const noFire=play('player',seeds().get('111'),['Water'],4);assert.equal(noFire.ss.hand.filter(r=>r.cardId==='gym2-128').length,0);assert.equal(noFire.ss.deck.length,4);assert.deepEqual(noFire.ss.energySupply,['Water']);
});
