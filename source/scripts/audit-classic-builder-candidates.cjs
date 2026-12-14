#!/usr/bin/env node
'use strict';
// Record the actual comparison candidates, then compare two mixed-type
// alternatives against each other and against the same independently built
// Random opponent. This is developer evidence, not a live selection rule.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const A=path.resolve(__dirname,'../app/src/main/assets'),B=require(A+'/tcg-classic-deck-builder'),O=require(A+'/tcg-deck-optimizer'),C=require(A+'/tcg-classic-battle-data');
const L=require('./audit-classic-builder-league.cjs'),T=require('./audit-deck-battles.cjs');
const THEMES=[['Darkness','Fighting'],['Fairy'],['Water'],['Grass']],SEEDS=[127,251,389];
const sets=L.selectProfile('extended').sets,rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&sets.includes(c.setId)).map(c=>({gameplayId:c.id,quantity:4}));
const fingerprint=x=>JSON.stringify([[...x.cards].sort(),x.energy]);
function snapshot(c,types){return L.snapshot({ok:true,cards:c.cards,energyTypes:c.energy,focusCardId:c.anchor},rows,types,sets);}
function validateCandidates(r){
 if(r.candidates.length!==4||new Set(r.candidates.map(fingerprint)).size!==4||r.candidates.filter(c=>c.anchor===r.selected).length!==1)throw Error('Expected four distinct legal candidates and unambiguous selected anchor');
 for(const c of r.candidates){const snap=snapshot(c,r.types);if(snap.score!==c.score)throw Error('Candidate score drift '+c.anchor);}
 return r;
}
async function generate(types,seed){const candidates=[];const selected=await O.buildClassic({rows,options:{style:'competitive',types,sets,requireSelectedTypes:true},seed,compare:true,maxCandidates:4,fixedCandidates:true,build:(r,o)=>{const x=B.buildDeck(r,o);if(x.ok){const a=O.evaluate(x,'any','classic','competitive'),m=a.matchup;candidates.push({anchor:x.focusCardId,name:C.cardById(x.focusCardId)?.name,score:a.score,best:m.best,opening:m.opening,strategic:a.strategic,trainerSupport:m.trainerSupport,backup:m.reserve,cards:x.cards,energy:x.energyTypes,archetype:x.archetypeKey});}return x;}});
 if(!selected?.ok||!candidates.some(c=>c.anchor===selected.focusCardId&&fingerprint(c)===fingerprint({cards:selected.cards,energy:selected.energyTypes})))throw Error('Cannot identify selected candidate');
 return validateCandidates({types,seed,selected:selected.focusCardId,candidates});}
async function replay(r){const top=r.candidates.find(c=>c.anchor===r.selected),alt=r.candidates.find(c=>c.name==='Umbreon VMAX');if(!top||!alt||top===alt)throw Error('Historical comparison pair changed');const random=await O.buildClassic({rows,options:{style:'random',types:r.types,sets,requireSelectedTypes:true},seed:r.seed,compare:true,maxCandidates:4,fixedCandidates:true,build:(r,o)=>B.buildDeck(r,o)});const ref=L.snapshot(random,rows,r.types,sets),a=snapshot(top,r.types),b=snapshot(alt,r.types),games=[];
 for(const [label,x,y] of [['direct',b,a],['baseline',a,ref],['alternate',b,ref]]){const pair={id:r.seed+'/'+label,conditions:{theme:r.types.join('+')},competitive:x,random:y};const g=T.fixtures(pair,9109+r.seed).map(f=>T.simulate(pair,f,{difficulty:'Intermediate'}));const summary=L.summarize(g);if(!summary.complete)throw Error('Unresolved fixture '+pair.id);games.push({label,summary,games:g});}
 return {seed:r.seed,baseline:a,alternate:b,reference:ref,games};}
function hashes(){return Object.fromEntries(Object.entries({builder:'tcg-classic-deck-builder.js',optimizer:'tcg-deck-optimizer.js',engine:'tcgp-battle-core.js',policy:'tcgp-battle-ai.js'}).map(([k,f])=>[k,crypto.createHash('sha256').update(fs.readFileSync(path.join(A,f))).digest('hex')]));}
function summarize(candidates,replays){const results={cases:candidates.length,legalCandidates:candidates.reduce((n,r)=>n+r.candidates.length,0),battles:0,matchups:{}};for(const r of replays)for(const g of r.games){const m=results.matchups[g.label]||={wins:0,losses:0,draws:0,unresolved:0};const s=L.summarize(g.games);results.battles+=s.attempted;m.wins+=s.revised;m.losses+=s.reference;m.draws+=s.draw;m.unresolved+=s.unresolved;}return results;}
async function run(){const candidates=[],replays=[];for(const types of THEMES)for(const seed of SEEDS){const r=await generate(types,seed);candidates.push(r);console.error(types.join('+'),seed,r.selected);if(types[0]==='Darkness')replays.push(await replay(r));}return {schema:1,scope:'Four fixed comparison slots; 24-set owned pool; matched Intermediate AI with balanced seats/starts. Opening probe is approximate, not a win probability.',hashes:hashes(),settings:{sets,themes:THEMES,seeds:SEEDS,battleSeeds:SEEDS.map(s=>9109+s),difficulty:'Intermediate'},candidates,replays,summary:summarize(candidates,replays)};}
if(require.main===module){const args=process.argv.slice(2);if(args.length!==1||!args[0].startsWith('--out=')||!args[0].slice(6)||fs.existsSync(args[0].slice(6)))throw Error('Usage: --out=new-report.json');run().then(r=>fs.writeFileSync(args[0].slice(6),JSON.stringify(r,null,2)+'\n',{flag:'wx'})).catch(e=>{console.error(e);process.exitCode=1;});}
module.exports={run,generate,replay,validateCandidates,summarize,hashes,THEMES,SEEDS,sets};
