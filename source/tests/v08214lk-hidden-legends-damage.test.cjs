'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A=path.resolve(__dirname,'../app/src/main/assets');
const ctx={console,performance,setTimeout,clearTimeout};vm.createContext(ctx);
for(const file of ['tcgp-battle-effects.js','tcg-classic-hidden-legends.js','tcgp-battle-data.js','tcgp-battle-core.js']){
 if(file==='tcgp-battle-data.js'){
   ctx.LuckyDexTCGPCatalogue={cards:[],prints:[]};
   ctx.LuckyDexClassicTCGBattleData={...ctx.LuckyDexClassicTCGHiddenLegends,validateDeck:()=>({ok:true})};
 }
 vm.runInContext(fs.readFileSync(path.join(A,file),'utf8'),ctx,{filename:file});
}
const C=ctx.LuckyDexTCGPBattleCore,D=ctx.LuckyDexClassicTCGHiddenLegends;
function scene(attacker,damage=0){
 const defender='ex5-62',s=C.createBattle({format:'classic',playerDeck:Array(30).fill(defender),opponentDeck:Array(30).fill(defender),playerEnergyTypes:['Grass'],opponentEnergyTypes:['Grass'],seed:42,firstSide:'opponent'});
 const p=s.sides.player,o=s.sides.opponent;
 s.phase='battle';s.turnNumber=6;s.activeSide='player';p.turnCount=o.turnCount=3;
 p.active=C.makePokemonSlot(attacker,1,'attacker');p.active.energy={Grass:4};p.active.damage=damage;
 o.active=C.makePokemonSlot(defender,1,'defender');o.active.energy={Grass:3};
 return {s,p,o};
}
function attack(s,index){const move=C.legalActions(s,'player').find(a=>a.type==='attack'&&a.attackIndex===index);assert.ok(move,'attack must be legal');C.applyAction(s,'player',move);}
test('Swalot Amnesia preview and actual attack deal 10, then choice locks only the selected opposing move',()=>{
 const {s,p,o}=scene('ex5-50');
 assert.equal(D.cardById(p.active.cardId).attacks[0].damage,10);
 assert.equal(C.attackDamagePreview(s,'player',0).damage,10);
 attack(s,0);
 assert.equal(o.active.damage,10);
 const choices=C.legalActions(s,'player').filter(a=>a.type==='effectChoice');
 assert.ok(choices.length>0,JSON.stringify(C.legalActions(s,'player')));
 C.applyAction(s,'player',choices[0]);
 assert.ok(o.active.locks?.some(l=>l.action==='attack'&&l.attackName===D.cardById(o.active.cardId).attacks[0].name));
 assert.equal(o.active.damage,10);
 assert.equal(s.activeSide,'opponent');
 assert.equal(C.attackAvailability(s,'opponent',0).usable,false);
 assert.equal(C.attackAvailability(s,'opponent',1).usable,true);
});
test('Exploud Thunderous Roar deals 30 and Confuses its defender',()=>{
 const {s,p,o}=scene('ex5-6');
 assert.equal(D.cardById(p.active.cardId).attacks[2].damage,30);
 assert.equal(C.attackDamagePreview(s,'player',2).damage,30);
 attack(s,2);
 assert.equal(o.active.damage,30);assert.ok(o.active.conditions.confusion);
});
test('genuinely damage-free Nuzleaf Upper Hand remains zero, and Swallow Up retains 50/80 HP comparison',()=>{
 const n=scene('ex5-45');assert.equal(C.attackDamagePreview(n.s,'player',0).damage,0);
 const a=scene('ex5-50',40);
 assert.equal(C.attackDamagePreview(a.s,'player',1).damage,50);
 a.o.active.damage=20;
 assert.equal(C.attackDamagePreview(a.s,'player',1).damage,80);
});
