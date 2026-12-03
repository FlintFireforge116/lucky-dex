#!/usr/bin/env python3
"""Guarded source-relative development patch, pinned to verified v0.69.879."""
import hashlib, json, re, subprocess, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]; repo=root.parent
old='0.69.879'; new='0.69.880'; base='d5362aab2e1cbe6a823b3e83ffa1bc3fa861f471'
originals={}
def read(p): return (root/p).read_text(encoding='utf-8')
def write(p,s): (root/p).write_text(s,encoding='utf-8')
def sha(p): return hashlib.sha256((root/p).read_bytes()).hexdigest()
def dump(o): return json.dumps(o,ensure_ascii=False,indent=2)+'\n'
def once(s,a,b):
    if s.count(a)!=1: raise ValueError('Expected exactly one source anchor: '+a[:150])
    return s.replace(a,b,1)
def block(s,start,end,replacement):
    if s.count(start)!=1: raise ValueError('Missing/ambiguous block: '+start)
    i=s.index(start); j=s.index(end,i+len(start)); return s[:i]+replacement+s[j:]
def run(*args,cwd=root): subprocess.run(args,cwd=cwd,check=True)
def main():
    head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=repo,text=True).strip()
    if head!=base: raise ValueError('Expected v0.69.879 '+base+'; found '+head)
    run('sh','scripts/prepare-release.sh')
    rawpath='data/classic/sv10-print-compact.json'; module='app/src/main/assets/tcg-classic-destined-rivals.js'
    contract='docs/SV10_CANONICAL_SOURCE.json'; manifest='scripts/packaged_release_manifest.json'
    rows=json.loads(read(rawpath)); att=json.loads(read(contract)); man=json.loads(read(manifest))
    assert len(rows)==114 and att['registeredPrintCount']==114 and att['compactSha256']==sha(rawpath) and man['release']==old
    extra=json.loads(read('scripts/sv10-stage7-rows.json')); assert len(extra)==14 and not set(x['id'] for x in rows)&set(x['id'] for x in extra)
    src=read(module); match=re.search(r'const RAW=(\[.*\]);\nconst SET',src,re.S); assert match and json.loads(match.group(1))==rows
    combined=rows+extra
    src=src[:match.start(1)]+json.dumps(combined,ensure_ascii=False,separators=(',',':'))+src[match.end(1):]
    src=once(src,'Destined Rivals stage 6:','Destined Rivals stage 7:')
    src=once(src,'const OVERRIDES={','''const OVERRIDES={
 'sv10-34':{'Buddy Blast':{type:'discardCountDamage',side:'self',filter:{kind:'trainer',name:"Ethan's Adventure"},amount:60,mode:'add'}},
 'sv10-42':{'Inferno Kick Flurry':{type:'sequence',effects:[{type:'discardEnergyCard',target:'self',amount:2},{type:'benchDamage',side:'opponent',amount:120}]}},
 'sv10-141':{'Roost':{type:'sequence',effects:[{type:'heal',target:'self',amount:50},{type:'lock',target:'self',action:'retreat',duration:'nextOwnTurn'}]}},
 'sv10-142':{'Sonic Double':{type:'multiTargetDamage',target:'opponentPokemon',count:2,amount:50,activeWeaknessResistance:true}},''')
    src=once(src,'const ABILITIES={','''const ABILITIES={
 'sv10-33':{'Bonded by the Journey':{type:'activated',oncePerTurn:true,effect:{type:'searchChosen',source:'deck',amount:1,filter:{kind:'trainer',name:"Ethan's Adventure"},optional:true}}},''')
    src=once(src,'const REPRINTS={','const REPRINTS={"sv10-190":"sv10-34","sv10-192":"sv10-42","sv10-221":"sv10-165","sv10-236":"sv10-165","sv10-226":"sv10-176",')
    src=once(src,'const TRAINERS={','''const TRAINERS={
 'sv10-165':{type:'searchChosen',source:'deck',amount:3,optional:true,filter:{anyOf:[{kind:'pokemon',nameContains:"Ethan's "},{kind:'energy',basicEnergy:true,subtype:'Fire'}]}},
 'sv10-176':{type:'searchChosen',source:'deck',amount:1,filter:{kind:'trainer'}},
 'sv10-178':{type:'searchChosen',source:'deck',amount:1,filter:{kind:'trainer',trainerType:'Supporter',nameContains:'Team Rocket'}},
 'sv10-181':{type:'searchChosen',source:'deck',amount:3,optional:true,filter:{kind:'trainer',trainerType:'Tool',nameContains:'Technical Machine'}},''')
    src=once(src,'trainer:c=>TRAINERS[c.id]','trainer:c=>TRAINERS[REPRINTS[c.id]||c.id]')
    fx='app/src/main/assets/tcgp-battle-effects.js'; effects=read(fx)
    # One seeded coin; choose a recipient before consuming the matching zone unit.
    effects=block(effects,"        if(r==='swsh11GlaciatedWorld'){","        if(r==='swsh11DarkSwitch'){",'''        if(r==='swsh11GlaciatedWorld'){
          const legal=()=>pokemonOn(ss).filter(p=>!p.gymEnergyLock&&!primevalLocked(ctx,p));
          if(!res){
            // C-ENERGY-TOP-DECK-2026-12: one coin; heads takes matching Zone Energy,
            // tails discards the physical top, even if it is an Energy card.
            const heads=coin(ctx);log({type:'coin',reason:'Glaciated World',heads,results:[heads]});
            if(!heads){applyEffect({type:'discardTop',side:'self',amount:1},fresh);break;}
            if(!ss.energySupply?.includes('Water')||!legal().length)break;
            ask({kind:'pokemon',includeActive:true,allowedUids:legal().map(p=>p.uid)},{energyType:'Water'});break;
          }
          const p=selected(ctx,ss);if(!legal().includes(p))break;
          if(neoSupplyTake({...ctx,basicEnergyDeckSearch:false},ss,'Water',1))attach(p,'Water');break;
        }
''')
    effects=once(effects,"if(!ctx.isAttack&&r==='swsh11GlaciatedWorld')return ss.deck.length||ss.energySupply?.length?[{}]:[];","if(!ctx.isAttack&&r==='swsh11GlaciatedWorld')return ss.deck.length||ss.energySupply?.includes('Water')&&pokemonOn(ss).some(p=>!p.gymEnergyLock&&!primevalLocked(ctx,p))?[{}]:[];")
    effects=block(effects,"      if(e.type==='sm7Rule'&&e.rule==='swsh11GeoCannon'){","      if(e.type==='sm7Rule'&&e.rule==='swsh11UpstreamSpirits'){",'''      if(e.type==='sm7Rule'&&e.rule==='swsh11GeoCannon'){
        const ss=own(ctx),heads=coin(ctx);ctx.state.log.push({type:'coin',side:ctx.side,reason:'Geo Cannon',results:[heads],heads:Number(heads)});
        if(heads){const type=ss.energySupply?.[0];if(type&&ctx.attacker&&!ctx.attacker.gymEnergyLock&&!primevalLocked(ctx,ctx.attacker)&&neoSupplyTake({...ctx,basicEnergyDeckSearch:false},ss,type,1)){damage+=100;pending.push({...e,energyType:type});}}
        else {const discarded=mill(ctx,ss,0,1);ctx.state.log.push({type:'discardDeck',side:ctx.side,count:discarded.length});}return;
      }
''')
    # Mixed Pokémon/Basic Energy search explicitly names the eligible Basic Energy;
    # keep generic arbitrary-card searches unable to query the Energy Zone.
    effects=once(effects,"(effect.filter?.basicEnergy===true||effect.filter?.kind==='energy'&&effect.filter?.specialEnergy!==true))return true;","(effect.filter?.basicEnergy===true||effect.filter?.kind==='energy'&&effect.filter?.specialEnergy!==true||effect.filter?.anyOf?.some(f=>f.kind==='energy'&&f.basicEnergy===true)))return true;")
    effects=once(effects,"typeof filter.name==='string'&&/ Energy$/.test(filter.name));","typeof filter.name==='string'&&/ Energy$/.test(filter.name)||filter.anyOf?.some(f=>f.kind==='energy'&&f.basicEnergy===true));")
    core='app/src/main/assets/tcgp-battle-core.js'; c=once(read(core),"potential=attack.effect.rule==='swsh11Lariat'||board.energySupply?.length||board.deck.some(r=>data.cardById(r.cardId)?.kind==='energy')","potential=attack.effect.rule==='swsh11Lariat'||board.energySupply?.length")
    ai='app/src/main/assets/tcgp-battle-ai.js'; a=once(read(ai),"const me=state.sides[side];const physical=me.deck.length?me.deck.filter(r=>data.cardById(r.cardId)?.kind==='energy').length/me.deck.length:0;\n        damage=50+100*(me.energySupply?.length?0.5+0.5*physical:physical);","const me=state.sides[side];\n        damage=50+(me.energySupply?.length?50:0);")
    # Replace the four obsolete Glaciated World/Geo Cannon outcome tests, not the
    # surrounding Lost Origin suite. New expectations are in the source fixture.
    lost='tests/v07560-lost-origin.test.cjs'; lt=read(lost); replacement=read('scripts/sv10-stage7-lost-origin-tests.txt').splitlines()
    labels=['Glaciated World samples Energy Zone','Glaciated World forced tails','Geo Cannon samples actual Zone Energy','Geo Cannon preserves real Special Energy']
    assert len(replacement)==len(labels)
    for label,newline in zip(labels,replacement):
        oldline=[line for line in lt.splitlines() if "test(side+' "+label in line]; assert len(oldline)==1,label
        lt=once(lt,oldline[0],newline)
    gradle='app/build.gradle'; html='app/src/main/assets/index.html'; boot='app/src/main/assets/app-v0167.js'
    g=once(read(gradle),"versionName '"+old+"'","versionName '"+new+"'"); g=once(g,'versionCode 7879','versionCode 7880')
    test='tests/v07880-destined-rivals-stage7.test.cjs'; assert 'auditDestinedRivalsStage7ForApk' not in g and 'snapTests.size() != 38' in g
    # Count check at preparation, before Gradle configuration can fail again.
    assert len(list((root/'tests').glob('snap99-*.test.cjs')))==38
    g+='''\n// Destined Rivals stage 7 and approved top-deck Energy adaptation.
tasks.register('auditDestinedRivalsStage7ForApk', Exec) {
    workingDir rootProject.projectDir
    commandLine 'node', '--test', 'tests/v07880-destined-rivals-stage7.test.cjs'
}
tasks.matching { it.name == 'preBuild' || (it.name.startsWith('merge') && it.name.endsWith('Assets')) }.configureEach {
    dependsOn tasks.named('auditDestinedRivalsStage7ForApk')
}
'''
    h=read(html); b=read(boot); assert old in h and old in b
    master='docs/LUCKYDEX_MASTER_RULES.txt'; m=read(master)
    marker='[LOCKED] 3 DEC 2026 — C-ENERGY-TOP-DECK-2026-12'
    assert marker not in m
    m+='\n\n'+marker+'\n'+read('docs/CLASSIC_TOP_DECK_ENERGY_RULE.txt')+'\n'
    prepare='scripts/prepare-sv10.sh'; ps=once(read(prepare),'tests/v07879-destined-rivals-stage6.test.cjs','tests/v07879-destined-rivals-stage6.test.cjs '+test)
    snap='scripts/prepare-snap99.sh'; ss=once(read(snap),'tests/v07879-destined-rivals-stage6.test.cjs','tests/v07879-destined-rivals-stage6.test.cjs '+test)
    changes={module:src,rawpath:dump(combined),fx:effects,core:c,ai:a,lost:lt,gradle:g,html:h.replace(old,new),boot:b.replace(old,new),master:m,prepare:ps,snap:ss}
    for p in (root/'scripts').glob('*_release_contract.json'):
        v=json.loads(p.read_text()); assert v['release']==old
        k=p.relative_to(root).as_posix(); changes[k]=once(read(k),'"'+old+'"','"'+new+'"')
    for p in [*changes,contract,manifest]: originals[p]=(root/p).read_bytes()
    for p,s in changes.items():write(p,s)
    att.update(registeredPrintCount=128,compactSha256=sha(rawpath),sourceTransferNote='Stages 1–7: selected prints from pinned canonical blob; 116 remaining prints unregistered.')
    write(contract,dump(att)); changes[contract]=read(contract)
    run('python3','-B','scripts/release_version.py');run('python3','-B','scripts/check-gradle-source.py');run('node','scripts/check-classic-effects.cjs',module)
    run('sh',snap)
    run('node','--test','--test-concurrency=2',lost)
    run('node','scripts/audit-classic-set.cjs','--set','sv10','--no-cpu','--strict-smoke','--no-write')
    run('node','scripts/audit-top-deck-energy-candidates.cjs')
    import release_manifest as rm
    names=set(man['files'])|set(changes)|{test,'docs/CLASSIC_TOP_DECK_ENERGY_RULE.txt','docs/SV10_STAGE7_REUSE.md','scripts/sv10-stage7-rows.json','scripts/sv10-stage7-lost-origin-tests.txt','scripts/apply-sv10-stage7.py','scripts/audit-top-deck-energy-candidates.cjs'}
    updated=rm.create(root,names,man['fullPrepare']);write(manifest,json.dumps(updated,indent=2,sort_keys=True)+'\n')
    run('sh','scripts/prepare-release.sh');print('Stage 7 prepared and verified; commit/push remain separate.')
if __name__=='__main__':
    try:main()
    except Exception as e:
        for p,v in originals.items():(root/p).write_bytes(v)
        sys.exit('Stage 7 stopped; changed baseline files restored; do not commit. '+str(e))
