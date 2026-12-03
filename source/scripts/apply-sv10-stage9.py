#!/usr/bin/env python3
"""Apply Stage 9 to the verified 881 build. Fail closed and restore edited files."""
import hashlib, json, re, subprocess, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]; repo=root.parent
old='0.69.881'; new='0.69.882'; base='89cf324739cc42efd1c12bcbd5f426d870409f57'
originals={}
def read(p): return (root/p).read_text(encoding='utf-8')
def write(p,s): (root/p).write_text(s,encoding='utf-8')
def sha(p): return hashlib.sha256((root/p).read_bytes()).hexdigest()
def dump(o): return json.dumps(o,ensure_ascii=False,indent=2)+'\n'
def once(s,a,b):
    if s.count(a)!=1: raise ValueError('Expected one source anchor: '+a[:140])
    return s.replace(a,b,1)
def run(*args,cwd=root): subprocess.run(args,cwd=cwd,check=True)
def main():
    head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=repo,text=True).strip()
    if head!=base: raise ValueError('Expected verified 881 build '+base+'; found '+head)
    # Reject tracked changes to avoid absorbing unrelated work into a release.
    if subprocess.check_output(['git','status','--porcelain','--untracked-files=no'],cwd=repo,text=True).strip():
        raise ValueError('Tracked checkout must be clean before installation.')
    run('sh','scripts/prepare-release.sh')
    rawpath='data/classic/sv10-print-compact.json'; module='app/src/main/assets/tcg-classic-destined-rivals.js'
    contract='docs/SV10_CANONICAL_SOURCE.json'; manifest='scripts/packaged_release_manifest.json'
    rows=json.loads(read(rawpath)); att=json.loads(read(contract)); man=json.loads(read(manifest))
    assert len(rows)==136 and att['registeredPrintCount']==136 and att['compactSha256']==sha(rawpath) and man['release']==old
    extra=json.loads(read('scripts/sv10-stage9-rows.json')); assert len(extra)==21 and len({x['id'] for x in extra})==21 and not set(x['id'] for x in rows)&set(x['id'] for x in extra)
    src=read(module); match=re.search(r'const RAW=(\[.*\]);\nconst SET',src,re.S); assert match and json.loads(match.group(1))==rows
    combined=rows+extra
    src=src[:match.start(1)]+json.dumps(combined,ensure_ascii=False,separators=(',',':'))+src[match.end(1):]
    src=once(src,'Destined Rivals stage 8:','Destined Rivals stage 9:')
    src=once(src,'const OVERRIDES={','''const OVERRIDES={
 'sv10-9':{'Trimming Mower':{type:'discardStadium'},'Gadget Show':{type:'toolCountDamage',amount:30,mode:'replace'}},
 'sv10-25':{'Upside-Down Draw':{type:'draw',amount:3,fromBottom:true},'Psychic':{type:'energyDamage',source:'opponent',amount:90,mode:'add'}},
 'sv10-43':{'Singe':{type:'status',target:'opponentActive',status:'burn'},'Gadget Show':{type:'toolCountDamage',amount:30,mode:'replace'}},
 'sv10-49':{'Splashing Panic':{type:'topDeckCountDamage',side:'self',count:7,discardAll:true,filter:{kind:'pokemon',nameContains:"Misty's "},amount:70,mode:'replace'}},
 'sv10-61':{'Manual Wash':{type:'heal',target:'selfAll',amount:10},'Gadget Show':{type:'toolCountDamage',amount:30,mode:'replace'}},
 'sv10-77':{'Astonish':{type:'shuffleRandomHandCard',side:'opponent',reveal:true},'Gadget Show':{type:'toolCountDamage',amount:30,mode:'replace'}},
 'sv10-92':{'Impact Blow':{type:'lock',target:'self',action:'attack',duration:'nextOwnTurn'}},
 'sv10-106':{'Super Sandstorm':{type:'sequence',effects:[{type:'benchDamage',side:'self',all:true,filter:{damaged:true},amount:40},{type:'benchDamage',side:'opponent',all:true,filter:{damaged:true},amount:40}]}},
 'sv10-124':{'Gooped Up':{type:'sequence',effects:[{type:'status',target:'opponentActive',status:'confusion'},{type:'lock',target:'opponentActive',action:'retreat',duration:'opponentTurn'}]},'Hazardous Venom':{type:'statusCountDamage',source:'opponent',amount:100,mode:'replace'}},
 'sv10-126':{'Explode Together Now':{type:'sequence',effects:['self','opponent'].map(side=>({type:'fieldCountDamage',side,filter:{kind:'pokemon',nameContains:['Koffing','Weezing']},amount:40,mode:'add'}))}},
 'sv10-129':{'Raging Curse':{type:'sequence',effects:[{type:'damageFromDamage',source:'self',all:true,benchOnly:true,filter:{nameContains:"Cynthia's "},amount:1,mode:'replace'},{type:'damageRule',ignoreWeakness:true}]}},
 'sv10-148':{'Reckless Abandon':{type:'coinFlip',heads:{type:'coinFlip',heads:{type:'noop'},tails:{type:'noop'}},tails:{type:'coinFlip',heads:{type:'noop'},tails:{type:'selfDamage',amount:90}}}},
 'sv10-154':{'R Command':{type:'discardCountDamage',side:'self',filter:{kind:'trainer',trainerType:'Supporter',nameContains:'Team Rocket'},amount:20,mode:'replace'}},
 'sv10-155':{'R Command':{type:'discardCountDamage',side:'self',filter:{kind:'trainer',trainerType:'Supporter',nameContains:'Team Rocket'},amount:20,mode:'replace'}},''')
    src=once(src,'const ABILITIES={','''const ABILITIES={
 'sv10-92':{'Lose Cool':{type:'passive',effect:{type:'modifier',stat:'attackDamageActiveOnly',scope:'self',duration:'whileInPlay',amount:120,condition:{type:'selfDamageAtLeast',amount:20}}}},
 'sv10-155':{'Reconstitute':{type:'activated',oncePerTurn:true,effect:{type:'sequence',effects:[{type:'discardChosenHand',side:'self',amount:2,required:true},{type:'draw',amount:1}]}}},''')
    src=once(src,'const REPRINTS={','const REPRINTS={"sv10-197":"sv10-77","sv10-199":"sv10-126","sv10-202":"sv10-148",')
    src=once(src,'const TRAINERS={','''const TRAINERS={
 'sv10-161':{type:'sequence',effects:[{type:'heal',target:'selfActive',amount:30},{type:'heal',target:'selfActive',amount:70,optionalCondition:true,condition:{type:'activeMatches',filter:{nameContains:"Arven's "}}}]},
 'sv10-162':{type:'modifier',stat:'maxHp',scope:'self',duration:'whileInPlay',amount:70,filter:{nameContains:"Cynthia's "}},
 'sv10-169':{type:'stadiumAction',effect:{type:'searchChosen',source:'deck',amount:1,filter:{kind:'pokemon',nameContains:"Marnie's "},optional:true}},
 'sv10-179':{type:'coinFlip',heads:{type:'chooseTarget',target:'opponentPokemon',forceChoose:true,effect:{type:'placeDamageCounters',target:'opponentPokemon',amount:20}},tails:{type:'placeDamageCounters',target:'self',amount:20}},''')
    gradle='app/build.gradle'; html='app/src/main/assets/index.html'; boot='app/src/main/assets/app-v0167.js'
    g=once(read(gradle),"versionName '"+old+"'","versionName '"+new+"'"); g=once(g,'versionCode 7881','versionCode 7882')
    test='tests/v07882-destined-rivals-stage9.test.cjs'; prev='tests/v07881-destined-rivals-stage8.test.cjs'
    assert 'auditDestinedRivalsStage9ForApk' not in g and 'snapTests.size() != 38' in g
    assert len(list((root/'tests').glob('snap99-*.test.cjs')))==38
    # Keep the existing gates and add a distinct targeted audit.
    g+='''\n// Destined Rivals stage 9: shared effects and alternate prints.
tasks.register('auditDestinedRivalsStage9ForApk', Exec) {
    workingDir rootProject.projectDir
    commandLine 'node', '--test', 'tests/v07882-destined-rivals-stage9.test.cjs'
}
tasks.matching { it.name == 'preBuild' || (it.name.startsWith('merge') && it.name.endsWith('Assets')) }.configureEach {
    dependsOn tasks.named('auditDestinedRivalsStage9ForApk')
}
'''
    h=read(html); b=read(boot); assert old in h and old in b
    prepare='scripts/prepare-sv10.sh'; ps=once(read(prepare),prev,prev+' '+test)
    snap='scripts/prepare-snap99.sh'; ss=once(read(snap),prev,prev+' '+test)
    changes={module:src,rawpath:dump(combined),gradle:g,html:h.replace(old,new),boot:b.replace(old,new),prepare:ps,snap:ss}
    for p in (root/'scripts').glob('*_release_contract.json'):
        v=json.loads(p.read_text()); assert v['release']==old
        k=p.relative_to(root).as_posix(); changes[k]=once(read(k),'"'+old+'"','"'+new+'"')
    for p in [*changes,contract,manifest]: originals[p]=(root/p).read_bytes()
    for p,s in changes.items():write(p,s)
    att.update(registeredPrintCount=157,compactSha256=sha(rawpath),sourceTransferNote='Stages 1–9: selected prints from pinned canonical blob; 87 remaining prints unregistered.')
    write(contract,dump(att)); changes[contract]=read(contract)
    run('python3','-B','scripts/release_version.py');run('python3','-B','scripts/check-gradle-source.py');run('node','scripts/check-classic-effects.cjs',module)
    # Fail fast on new outcomes, before the long existing suite.
    run('node','--test',test)
    run('sh',snap)
    run('node','--test','tests/v07815-expert-opening.test.cjs')
    run('node','scripts/audit-classic-set.cjs','--set','sv10','--no-cpu','--strict-smoke','--no-write')
    # Reproduce the precise catalogue regeneration sequence from failing CI in a disposable worktree.
    # The user's live source is never replaced by regenerated historical files.
    extra_paths={test,'docs/SV10_STAGE9_REUSE.md','scripts/sv10-stage9-rows.json','scripts/apply-sv10-stage9.py','scripts/check-sv10-stage9-regenerated.py','tests/v07815-expert-opening.test.cjs'}
    run('python3','-B','scripts/check-sv10-stage9-regenerated.py',*sorted(set(changes)|extra_paths))
    import release_manifest as rm
    names=set(man['files'])|set(changes)|extra_paths
    updated=rm.create(root,names,man['fullPrepare']);write(manifest,json.dumps(updated,indent=2,sort_keys=True)+'\n')
    run('sh','scripts/prepare-release.sh');print('Stage 9 prepared and verified; commit/push remain separate.')
if __name__=='__main__':
    try:main()
    except Exception as e:
        for p,v in originals.items():(root/p).write_bytes(v)
        sys.exit('Stage 9 stopped; changed baseline files restored; do not commit. '+str(e))
