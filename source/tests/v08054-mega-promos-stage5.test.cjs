'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),O=require('../app/src/main/assets/tcg-classic-opponents'),B=require('../app/src/main/assets/tcg-classic-deck-builder');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless'].includes(t));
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
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);finish(s);}


const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const expected=[[55,"Treecko","Grass",70,1,"Pound","G",20],[56,"Torchic","Fire",60,1,"Peck","C",20],[57,"Mudkip","Water",70,1,"Mud-Slap","WW",40],[58,"Chespin","Grass",70,2,"Pin Missile","GC",0],[59,"Fennekin","Fire",70,1,"Scratch","RC",30],[60,"Froakie","Water",70,1,"Pound","CC",20],[61,"Sprigatito","Grass",70,1,"Leafage","GCC",40],[62,"Fuecoco","Fire",90,3,"Flamethrower","RRC",70],[63,"Quaxly","Water",70,1,"Wing Attack","WC",30]];
const id=n=>'mep-'+n;
const url=n=>`https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_${String(n).padStart(3,'0')}_R_EN.png`;
test('all nine starters have exact print identity, stats, ownership and mixed-only eligibility',()=>{
 assert.ok(data.coverage().megaPromos.enabled>=92);assert.ok(data.coverage().megaPromos.indexed>=92);
 for(const [n,name,type,hp,ret,move,cost,damage] of expected){const c=data.cardById(id(n));assert.deepEqual([c.name,c.types[0],c.hp,c.retreat,c.attacks[0].name,c.attacks[0].cost,c.attacks[0].damage],[name,type,hp,ret,move,cost,damage]);assert.equal(c.image,url(n));assert.equal(c.stage,'Basic');assert.ok(c.battleEnabled&&c.deckEligible&&B.allowedInSetPool(c,['mep','me1']));assert.deepEqual(fx.validateEffect(c.attacks[0].effect),[]);for(const row of [{id:id(n)},{id:'mebsp-'+String(n).padStart(3,'0')},{id:'library:mep:'+n},{_librarySetKey:'mebsp',localId:String(n).padStart(3,'0')}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,id(n));assert.deepEqual(O.expertPoolRows([{gameplayId:id(n),quantity:4}],true),[]);}
});
for(const side of ['player','opponent']){
 test(side+' nine starter attacks use printed cost and damage',()=>{for(const [n,name,type,hp,ret,move,cost,damage] of expected){const {s,us,them}=scene(side,id(n));them.active=slot('me1-100','neutral');const target=them.active;for(const ch of cost){const t=Object.keys(codes).find(t=>codes[t]===ch);us.active.energy[t]=(us.active.energy[t]||0)+1;}attack(s,side,0);if(n===58){const rolls=s.log.filter(e=>e.type==='coin').flatMap(e=>e.results||[e.heads]);assert.equal(rolls.length,4);assert.equal(target.damage,10*rolls.filter(Boolean).length);}else assert.equal(target.damage,damage,name);if(n===62)assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),2);}});
}
const source=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/card-art-library-v0165.js'),'utf8');
const oldRows=[["mebsp-054","054","Sobble","Promo","https://example.test/54.jpg"],["mebsp-064","064","Serperior","Promo","https://example.test/64.jpg"]];
function browser(rows=oldRows,installed=false){const window={};const Android={hasCardArtSet:()=>installed,getCardArtSetManifest:()=>JSON.stringify({cards:oldRows.map(([id,number,name,rarity,url])=>({id,number,name,rarity,url,file:number+'.jpg'}))}),lookupCardArt:()=>''};const context={window,Android,navigator:{onLine:true},localStorage:{getItem:()=>null},console,fetch:async()=>({ok:true,json:async()=>({schema:1,set_count:1,card_count:rows.length,sets:[{k:'mebsp',n:'Mega Evolution Promos',c:rows}]})})};window.Android=Android;vm.runInNewContext(source,context);return window.LuckyDexCardArt;}
test('stale remote catalogue merges nine new records with canonical IDs and exact art',async()=>{const lib=browser(),index=await lib.getIndex(),set=(await lib.catalog()).find(s=>s._libraryKey==='mebsp');assert.equal(index.sets.find(s=>s.k==='mebsp').c.length,36);assert.equal(set.cardCount.total,36);const hydrated=await lib.prepareSet(set);assert.equal(hydrated.cards.length,36);for(const [n,name] of expected){const c=hydrated.cards.find(c=>Number(c.number)===n);assert.equal(c.name,name);assert.equal(c.image,url(n));assert.equal(await lib.resolveLocal(c,hydrated),url(n));assert.equal(data.projectOwnedCards([{...c,quantity:1}])[0]?.gameplayId,id(n));}});
test('already updated remote catalogue does not duplicate rows',async()=>{const lib=browser([...oldRows,['mebsp-055','055','Treecko','Promo',url(55)]]);const idx=await lib.getIndex();assert.equal(idx.sets.find(s=>s.k==='mebsp').c.length,36);assert.equal(idx.sets[0].c.filter(r=>Number(r[1])===55).length,1);});
test('installed old pack retains its local art and exposes new exact remote art',async()=>{const lib=browser(oldRows,true),set=(await lib.catalog()).find(s=>s._libraryKey==='mebsp'),hydrated=await lib.prepareSet(set);assert.equal(hydrated.cards.length,36);assert.equal(hydrated.cards.find(c=>Number(c.number)===55).image,url(55));assert.ok(hydrated.cards.find(c=>Number(c.number)===54).image.endsWith('/054.jpg'));});
