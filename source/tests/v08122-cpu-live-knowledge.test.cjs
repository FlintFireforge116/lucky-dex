'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),data=require(A+'tcg-classic-battle-data'),planning=require(A+'tcgp-battle-planning');
const SIDES=['player','opponent'],C='base1-60',D='base1-43',E='base1-4',T='base1-95';
const ref=(cardId,uid)=>({cardId,uid}),cp=x=>JSON.parse(JSON.stringify(x));
function scene(side,attacker='sm10-119'){
 const s=core.createBattle({format:'classic',playerDeck:data.CLASSIC30_LOANER_DECK,opponentDeck:data.CLASSIC30_LOANER_DECK,seed:123,firstSide:side,playerEnergyTypes:['Darkness'],opponentEnergyTypes:['Darkness']});
 const foe=side==='opponent'?'player':'opponent';s.turnNumber=8;
 for(const w of SIDES){const b=s.sides[w];b.turnCount=4;b.active=core.makePokemonSlot(w===side?attacker:C,1,w+'active');b.bench=[{...core.makePokemonSlot(C,1,w+'bench'),benchSlot:0}];b.hand=[];b.deck=Array.from({length:8},(_,i)=>ref(C,w+'deck'+i));b.discard=[];b.energyAvailable=false;b.energyUsed=true;b.energyDiscard={};b.energySupply=Array(10).fill('Darkness');}
 const us=s.sides[side],them=s.sides[foe];us.active.energy={Darkness:3,Colorless:2};them.hand=[ref(C,'c1'),ref(C,'c2'),ref(D,'d1'),ref(T,'t1')];
 return {s,side,foe,us,them};
}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));return core.applyAction(s,side,a);}
function reveal(x){act(x.s,x.side,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(x.s.pendingChoice?.special,'sm10HypnoticHand');}
function skip(x){act(x.s,x.side,a=>a.type==='effectChoice'&&a.choiceSkip);}
for(const side of SIDES){
 test(side+' actual Hypnotic Reign grants knowledge only on execution, not legal previews; duplicate play and hidden draw retain certainty',()=>{
  const x=scene(side),h=planning.trackBattle(x.s,side),k=()=>h.snapshot().sides[x.foe];assert.deepEqual(k().knownHand,{});core.legalActions(x.s,side);assert.deepEqual(k().knownHand,{});
  reveal(x);assert.deepEqual(k().knownHand,{[C]:2,[D]:1,[T]:1});skip(x);assert.equal(x.s.activeSide,x.foe);assert.equal(k().handCount,5);assert.deepEqual(k().knownHand,{[C]:2,[D]:1,[T]:1});
  act(x.s,x.foe,a=>a.type==='bench'&&a.cardId===C);assert.deepEqual(k().knownHand,{[C]:1,[D]:1,[T]:1});assert.equal(k().handCount,4);
  act(x.s,x.foe,a=>a.type==='endTurn');assert.deepEqual(k().knownHand,{[C]:1,[D]:1,[T]:1});assert.equal(x.s.activeSide,side);
 });
 test(side+' revealed Pokémon actually discarded by Hypnotic Reign is removed from remembered hand',()=>{const x=scene(side),h=planning.trackBattle(x.s,side);reveal(x);act(x.s,side,a=>a.type==='effectChoice'&&!a.choiceSkip&&a.choiceHandIndex===0);assert.equal(x.s.pendingChoice?.special,'sm10HypnoticAttack');assert.deepEqual(h.snapshot().sides[x.foe].knownHand,{[C]:1,[D]:1,[T]:1});assert.equal(h.snapshot().sides[x.foe].handCount,3);});
 test(side+' Haughty Order reveal is forgotten immediately after real shuffle',()=>{const x=scene(side,'sv10-150'),h=planning.trackBattle(x.s,side);act(x.s,side,a=>a.type==='attack'&&a.attackIndex===0);const k=h.snapshot();assert.deepEqual(k.sides[x.foe].topDeck,[]);assert.ok(k.recent.some(e=>e.kind==='revealTop'&&e.audience===side));assert.ok(k.recent.some(e=>e.kind==='shuffle'));assert.equal(k.sides[x.foe].deckCount,8);});
}
test('private reveal is not forwarded to another viewer (even provenance)',()=>{const x=scene('player'),h=planning.trackBattle(x.s,'opponent');reveal(x);const k=h.snapshot();assert.deepEqual(k.sides.opponent.knownHand,{});assert.ok(!k.recent.some(e=>e.kind==='revealHand'));});
test('unclassified Trainer action invalidates previous knowledge even with a non-deck effect',()=>{const x=scene('opponent'),h=planning.trackBattle(x.s);reveal(x);skip(x);act(x.s,x.foe,a=>a.type==='trainer'&&a.cardId===T);const k=h.snapshot().sides[x.foe];assert.deepEqual(k.knownHand,{});assert.deepEqual(k.topDeck,[]);assert.equal(k.handCount,x.s.sides[x.foe].hand.length);});
test('illegal action and detached trackers do not grant knowledge or affect resolution',()=>{const x=scene('opponent'),h=planning.trackBattle(x.s);assert.throws(()=>core.applyAction(x.s,x.side,{type:'madeUp'}),/Illegal/);assert.deepEqual(h.snapshot().sides.player.knownHand,{});h.stop();assert.throws(()=>h.snapshot(),/stopped/);const n=planning.trackBattle(x.s);assert.throws(()=>planning.trackBattle(x.s),/already tracked/);reveal(x);assert.equal(n.snapshot().sides.player.knownHand[C],2);});
test('tracked and untracked real resolution produce identical state and RNG; clone has no observer',()=>{const x=scene('opponent'),copy=cp(x.s),h=planning.trackBattle(x.s);act(copy,x.side,a=>a.type==='attack'&&a.attackIndex===0);assert.deepEqual(h.snapshot().sides.player.knownHand,{});reveal(x);assert.deepEqual(x.s,copy);skip(x);act(copy,x.side,a=>a.type==='effectChoice'&&a.choiceSkip);assert.deepEqual(x.s,copy);});
test('observer callback never receives raw references, UIDs, logs, hidden draw identity or other-viewer reveal',()=>{const x=scene('player'),packets=[];core.watchKnowledge(x.s,'opponent',p=>packets.push(p));reveal(x);skip(x);assert.ok(packets.length===2);assert.ok(packets.flatMap(p=>p.events).some(e=>e.kind==='draw'&&!('cards' in e)));assert.ok(!JSON.stringify(packets).includes('deck0'));assert.ok(!packets.flatMap(p=>p.events).some(e=>e.kind==='revealHand'));});
test('opponent hidden draws differing only in identity have identical observed knowledge',()=>{const a=scene('opponent'),b=scene('opponent');b.them.deck[0]=ref(D,'unknown-other');const h=planning.trackBattle(a.s),i=planning.trackBattle(b.s);for(const x of [a,b]){reveal(x);skip(x);}assert.deepEqual(h.snapshot(),i.snapshot());});
test('observer exception does not block gameplay and subsequent actions',()=>{const x=scene('opponent');let n=0;core.watchKnowledge(x.s,'opponent',()=>{n++;throw Error('observer unavailable');});reveal(x);skip(x);assert.equal(n,1);assert.equal(x.s.activeSide,x.foe);});
test('actual Bother-Bot same-size hidden hand replacement invalidates knowledge',()=>{
 const x=scene('opponent');x.us.hand=[ref('sv10-172','bother')];x.them.prizes=[ref('sv10-39','hidden-prize')];const h=planning.trackBattle(x.s);
 reveal(x);skip(x);act(x.s,x.foe,a=>a.type==='endTurn');const before=x.them.hand.length;assert.ok(h.snapshot().sides.player.knownHand[C]);
 act(x.s,x.side,a=>a.type==='trainer'&&a.cardId==='sv10-172');for(let i=0;i<8&&x.s.phase==='effectChoice';i++)act(x.s,x.s.choiceSide,a=>a.type==='effectChoice'&&!a.choiceSkip&&!/Keep both/.test(a.choiceLabel||''));
 assert.equal(x.them.hand.length,before);assert.ok(x.them.hand.some(r=>r.uid==='hidden-prize'));assert.deepEqual(h.snapshot().sides.player.knownHand,{});
});
test('tracking starts from counts only in setup; new battle never inherits knowledge',()=>{const x=scene('opponent'),h=planning.trackBattle(x.s);reveal(x);assert.ok(h.snapshot().sides.player.knownHand[C]);const y=scene('opponent');y.s.phase='setup';const other=planning.trackBattle(y.s);assert.deepEqual(other.snapshot().sides.player.knownHand,{});assert.throws(()=>other.observe(),/ordinary Classic/);assert.throws(()=>planning.trackedObservation(y.s,'player'),/no matching/);});
test('live observation API accepts clean tracked decision without hidden identities',()=>{const x=scene('opponent');const h=planning.trackBattle(x.s);const o=planning.trackedObservation(x.s);assert.deepEqual(o.knowledge,h.snapshot());assert.ok(!('hand' in o.sides.player));assert.ok(!('rngState' in o));});
