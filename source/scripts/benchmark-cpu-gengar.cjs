#!/usr/bin/env node
'use strict';
// Real deadlines, matched decks, and four seat/start permutations. Optional
// single fixture for quicker diagnostics; partial selections are not a rating.
const B=require('./audit-cpu-tactics.cjs');
const cards=Object.entries({'base3-33':4,'base3-6':4,'base3-5':4,'base1-91':4,'base1-88':3,'base1-95':4,'base1-93':3,'base1-84':2,'base1-94':2}).flatMap(([id,n])=>Array(n).fill(id));
const args=process.argv.slice(2),trace=args.includes('--trace'),fixtures=args.filter(a=>a!=='--trace');if(fixtures.length>1||args.filter(a=>a==='--trace').length>1||fixtures.some(a=>!/^--fixture=[0-3]$/.test(a)))throw Error('Usage: benchmark-cpu-gengar.cjs [--fixture=0..3] [--trace]');
const tasks=B.tasks({cards,energy:['Psychic'],name:'gengar-spread',seed:120,lower:'Beginner',higher:'Expert'}),selected=fixtures.length?[tasks[Number(fixtures[0].at(-1))]]:tasks;
const games=[];for(const t of selected){const g=B.play(t,{coverage:true,trace,diagnoseObservations:true,profile:'full',maxActions:400});games.push(g);console.error(g.id,g.status,g.winnerTier,g.turnNumber);}
console.log(JSON.stringify({schema:1,scope:'Matched Fossil Gengar Classic30 decks, real wall deadlines, one seed; action-capped games are unresolved. Not a calibrated win rate.',cards,seed:120,expectedFixtures:4,selectedFixtures:selected.length,games,summary:B.summarize(games)},null,2));if(games.some(g=>g.status!=='finished'))process.exitCode=1;
