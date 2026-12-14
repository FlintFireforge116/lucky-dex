#!/usr/bin/env node
'use strict';
const K=require('../app/src/main/assets/tcg-classic-decks'),O=require('../app/src/main/assets/tcg-classic-opponents'),A=require('./audit-deck-battles.cjs');
const rounds=[{name:'calibration',generation:573,battle:811},{name:'holdout',generation:1487,battle:2197}];
function run(){const results=[];for(const round of rounds)for(const [i,r] of K.STARTER_RECIPES.entries()){
 const starter=K.starterRecipe(r.id),cpu=O.generate({sets:['base1'],type:r.energy,difficulty:'Beginner',seed:round.generation+i});
 if(!cpu?.cards?.length)throw Error('Missing opponent: '+r.id);
 const row=(cards,energy)=>({selected:cards.map(id=>({id,quantity:1})),energy});
 const pair={id:r.id,conditions:{theme:r.energy},competitive:row(starter.cards,[r.energy]),random:row(cpu.cards,cpu.energyTypes)};
 for(const fixture of A.fixtures(pair,round.battle+i)){const g=A.simulate(pair,fixture,{difficulty:'Beginner'}),m=g.metrics.competitive;results.push({round:round.name,type:r.id,id:g.id,status:g.status,reason:g.reason,winner:g.winnerStyle,firstAttack:m.firstAttackOwnTurn,attacks:m.attacks,trainerPlays:m.trainerPlays,error:g.error});}
 }return results;}
if(require.main===module){const results=run();console.log(JSON.stringify(results,null,2));if(results.some(r=>r.status!=='finished'||r.reason==='turn-limit'))process.exitCode=1;}
module.exports={run};
