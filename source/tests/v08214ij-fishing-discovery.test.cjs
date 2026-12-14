'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/arcade-fishing-core.js'),S=require('../app/src/main/assets/adventure/adventure-species.js').byId;
const make=(id,rod='old')=>C.createCatch({species:S[id],rolls:{size:.5},rod});
const fresh=()=>({profile:{coins:0},arcade:{}});
test('first species discovery gives finite rarity-based coins, not extra tokens',()=>{
 for(const [rarity,expected] of Object.entries({common:120,uncommon:180,rare:250,'very-rare':400,legendary:600})){
  const sp=Object.values(S).find(s=>C.rarityFor(s)===rarity);assert.ok(sp,rarity);const item=make(sp.id),s=fresh(),base=C.catchPayout(item),p=C.settleCatch(s,item);
  assert.equal(p.discoveryCoins,expected);assert.equal(p.luckyCoins,base.luckyCoins+expected);assert.equal(p.fishingTokens,base.fishingTokens);assert.equal(s.profile.coins,p.luckyCoins);assert.equal(s.stats.arcadeCoins,p.luckyCoins);assert.equal(s.arcade.fishing.fishingTokens,base.fishingTokens);
  const reloaded=JSON.parse(JSON.stringify(s)),repeat=C.settleCatch(reloaded,item);assert.equal(repeat.discoveryCoins,0);assert.equal(repeat.luckyCoins,base.luckyCoins);assert.equal(reloaded.profile.coins,p.luckyCoins+base.luckyCoins);assert.equal(reloaded.arcade.fishing.book.pokemon[item.speciesId].count,2);
 }
});
test('legacy book and area-only records never pay a retroactive discovery bonus',()=>{const item=make(129);for(const old of [{book:{pokemon:{129:{count:5}}}},{progression:{areaCaught:{pond:[129]}}}]){const s={profile:{coins:45},arcade:{fishing:old}};assert.equal(C.discoveryBonus(s,item),0);assert.equal(C.settleCatch(s,item).discoveryCoins,0);assert.equal(s.profile.coins,45+C.catchPayout(item).luckyCoins);}});
test('same species in another spot or jumbo form is not a new discovery',()=>{const s=fresh(),item=make(129);assert.equal(C.settleCatch(s,item).discoveryCoins,120);const jumbo=C.createCatch({species:S[129],forceJumbo:true,rolls:{size:.5}});assert.equal(C.settleCatch(s,jumbo).discoveryCoins,0);assert.equal(C.settleCatch(s,make(147,'super')).discoveryCoins,250);});
test('junk and treasure keep every existing base payout',()=>{for(const item of [...C.JUNK.map(j=>({kind:'junk',...j})),...C.TREASURE.map(t=>({kind:'treasure',...t}))]){const s=fresh(),base=C.catchPayout(item);assert.deepEqual(C.settleCatch(s,item),{...base,discoveryCoins:0});assert.equal(s.profile.coins,base.luckyCoins);assert.equal(s.arcade.fishing.fishingTokens,base.fishingTokens);}});
test('old IF recurring-catch audit and token economy remain unchanged',()=>{const before=require('../docs/ARCADE_REMAINING_1214if.json').fishing;assert.deepEqual(require('../scripts/audit-remaining-arcade-economy.cjs').fishingAudit(),before);});
