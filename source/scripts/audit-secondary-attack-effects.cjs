'use strict';
// Diagnostic only: missing root-effect choices in a deliberately empty neutral
// Classic board. This is not an attack legality oracle: printed requirements,
// actual energy payment, alternate attacks, prevention and resolution need their
// own tests. Preserve exact IDs for human review instead of auto-relaxing gates.
const A='../app/src/main/assets/',d=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core'),fx=require(A+'tcgp-battle-effects');
const s=core.createBattle({format:'classic',playerDeck:d.CLASSIC30_LOANER_DECK,opponentDeck:d.CLASSIC30_LOANER_DECK,seed:31,firstSide:'player',playerEnergyTypes:['Metal'],opponentEnergyTypes:['Metal']});
s.phase='battle';s.activeSide='player';s.turnNumber=8;
for(const w of ['player','opponent']){const b=s.sides[w];b.turnCount=4;b.hand=[];b.deck=[];b.discard=[];b.energyDiscard={};b.active=core.makePokemonSlot('sv1-81',1,w+'a');b.bench=[];}
let total=0,errs=[],blocked=[];
for(const c of d.CARDS.filter(c=>c.battleEnabled&&c.kind==='pokemon'))for(const a of c.attacks||[]){
  if(!(Number(a.damage)>0)||!a.effect)continue;total++;
  const p=s.sides.player.active=core.makePokemonSlot(c.id,1,'pa');p.energy={};
  for(const [t,k] of Object.entries(d.ENERGY_CODE)){const n=String(a.cost||'').split(k).length-1;if(n)p.energy[t]=n;}
  try{const ctx={...core.effectContext(s,'player'),isAttack:true,attack:a};if(!fx.choicesForEffect(a.effect,ctx).length)blocked.push({id:c.id,name:c.name,attack:a.name,damage:a.damage,cost:a.cost,effect:a.effect,text:a.text});}
  catch(e){errs.push([c.id,a.name,e.message]);}
}
console.log(JSON.stringify({total,blocked,errs},null,2));
if(errs.length)process.exitCode=1;
