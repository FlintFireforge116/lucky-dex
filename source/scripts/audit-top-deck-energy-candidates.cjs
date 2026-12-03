'use strict';
// Read-only catalogue sweep. Report both exact discard-top acceleration and
// adjacent reveal/inspect patterns for review; do not auto-rewrite cards.
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const exact=[],adjacent=[];
for(const c of data.CARDS){
 if(!c.battleEnabled)continue;
 for(const x of [...(c.attacks||[]),...(c.abilities||[]),...(c.kind==='trainer'?[c]:[])]){
  const text=String(x.text||'');
  if(!/\benergy\b/i.test(text)||!/\battach\b/i.test(text)||!/(?:top card|top \d+ cards|top [a-z]+ cards|cards? from the top)/i.test(text))continue;
  const row={id:c.id,name:c.name,effect:x.name||c.name,rule:x.effect?.rule||x.effect?.type||null,text};
  if(/discard (?:the )?top card of your deck/i.test(text)&&/if (?:that|the|it)/i.test(text))exact.push(row);else adjacent.push(row);
 }
}
console.log('Top-deck Energy candidate audit (read-only):');
for(const r of exact)console.log('DIRECT',JSON.stringify(r));
for(const r of adjacent)console.log('ADJACENT / REVIEW',JSON.stringify(r));
console.log(`${exact.length} direct and ${adjacent.length} adjacent enabled-print candidates; do not equate all adjacent effects.`);
