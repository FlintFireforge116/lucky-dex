'use strict';
const assert=require('node:assert/strict'),A=require('./audit-pocket-tiers.cjs'),R=require('../docs/POCKET_TIER_REFINEMENT_AUDIT.json');
const i=Number(process.argv[2]);assert.ok(R.scenarios[i],'Use a scenario index 0 through 3.');const s=R.scenarios[i];const games=A.fixtures(s.scenario).filter(f=>f.lower==='Advanced'&&f.higher==='Expert').map(f=>A.simulate(f,s.decks));console.log(JSON.stringify({scenario:s.scenario,games,summary:A.summarize(games)},null,2));
