#!/usr/bin/env python3
"""Apply Stage 8 to the verified post-880 build. Fail closed and restore edited files."""
import hashlib, json, re, subprocess, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]; repo=root.parent
old='0.69.880'; new='0.69.881'; base='202285053647815e3f8daf0153696cc94a5a2ddd'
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
    if head!=base: raise ValueError('Expected verified 880 fix '+base+'; found '+head)
    # Reject tracked changes to avoid absorbing unrelated work into a release.
    if subprocess.check_output(['git','status','--porcelain','--untracked-files=no'],cwd=repo,text=True).strip():
        raise ValueError('Tracked checkout must be clean before installation.')
    run('sh','scripts/prepare-release.sh')
    rawpath='data/classic/sv10-print-compact.json'; module='app/src/main/assets/tcg-classic-destined-rivals.js'
    contract='docs/SV10_CANONICAL_SOURCE.json'; manifest='scripts/packaged_release_manifest.json'
    rows=json.loads(read(rawpath)); att=json.loads(read(contract)); man=json.loads(read(manifest))
    assert len(rows)==128 and att['registeredPrintCount']==128 and att['compactSha256']==sha(rawpath) and man['release']==old
    extra=json.loads(read('scripts/sv10-stage8-rows.json')); assert len(extra)==8 and len({x['id'] for x in extra})==8 and not set(x['id'] for x in rows)&set(x['id'] for x in extra)
    src=read(module); match=re.search(r'const RAW=(\[.*\]);\nconst SET',src,re.S); assert match and json.loads(match.group(1))==rows
    combined=rows+extra
    src=src[:match.start(1)]+json.dumps(combined,ensure_ascii=False,separators=(',',':'))+src[match.end(1):]
    src=once(src,'Destined Rivals stage 7:','Destined Rivals stage 8:')
    src=once(src,'const OVERRIDES={', '''const OVERRIDES={
 'sv10-60':{'Frozen Wood':{type:'sequence',effects:[{type:'bonusDamage',amount:120,condition:{type:'sm9ExtraEnergy',cost:'GG'}}]}},
 'sv10-69':{'Dual Bolt':{type:'multiTargetDamage',target:'opponentPokemon',count:2,amount:50,activeWeaknessResistance:true},'High-Voltage Press':{type:'bonusDamage',amount:100,condition:{type:'sm9ExtraEnergy',cost:'LLCCC'}}},
 'sv10-101':{'Regi Charge':{type:'chooseOption',options:[{label:'Recover up to 2 Fighting Energy',effect:{type:'attachEnergyFromDiscard',target:'self',energyType:'Fighting',amount:2}},{label:'Recover 1 Fighting Energy',effect:{type:'attachEnergyFromDiscard',target:'self',energyType:'Fighting',amount:1}},{label:'Do not recover Energy',effect:{type:'noop'}}]},'Giant Rock':{type:'bonusDamage',amount:140,condition:{type:'opponentMatches',filter:{stage:'Stage 2'}}}},
 'sv10-116':{'Love Impact':{type:'bonusDamage',amount:120,condition:{type:'pokemonPresent',side:'self',zone:'bench',filter:{nameContains:'Nidoking'}}}},''')
    src=once(src,'const REPRINTS={','const REPRINTS={"sv10-212":"sv10-69","sv10-214":"sv10-101","sv10-220":"sv10-163",')
    src=once(src,'const TRAINERS={', '''const TRAINERS={
 'sv10-163':{type:'sequence',effects:[{type:'draw',amount:2},{type:'draw',amount:2,optionalCondition:true,condition:{type:'opponentPrizesAtMost',amount:3}}]},''')
    gradle='app/build.gradle'; html='app/src/main/assets/index.html'; boot='app/src/main/assets/app-v0167.js'
    g=once(read(gradle),"versionName '"+old+"'","versionName '"+new+"'"); g=once(g,'versionCode 7880','versionCode 7881')
    test='tests/v07881-destined-rivals-stage8.test.cjs'; prev='tests/v07880-destined-rivals-stage7.test.cjs'
    assert 'auditDestinedRivalsStage8ForApk' not in g and 'snapTests.size() != 38' in g
    assert len(list((root/'tests').glob('snap99-*.test.cjs')))==38
    # Keep the existing gates and add a distinct targeted audit.
    g+='''\n// Destined Rivals stage 8: typed bonuses, two-target damage and discard recovery.
tasks.register('auditDestinedRivalsStage8ForApk', Exec) {
    workingDir rootProject.projectDir
    commandLine 'node', '--test', 'tests/v07881-destined-rivals-stage8.test.cjs'
}
tasks.matching { it.name == 'preBuild' || (it.name.startsWith('merge') && it.name.endsWith('Assets')) }.configureEach {
    dependsOn tasks.named('auditDestinedRivalsStage8ForApk')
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
    att.update(registeredPrintCount=136,compactSha256=sha(rawpath),sourceTransferNote='Stages 1–8: selected prints from pinned canonical blob; 108 remaining prints unregistered.')
    write(contract,dump(att)); changes[contract]=read(contract)
    run('python3','-B','scripts/release_version.py');run('python3','-B','scripts/check-gradle-source.py');run('node','scripts/check-classic-effects.cjs',module)
    run('node','--test',test)
    run('sh',snap)
    run('node','--test','tests/v07815-expert-opening.test.cjs')
    run('node','scripts/audit-classic-set.cjs','--set','sv10','--no-cpu','--strict-smoke','--no-write')
    # Reproduce the precise catalogue regeneration sequence from failing CI in a disposable worktree.
    # The user's live source is never replaced by regenerated historical files.
    extra_paths={test,'docs/SV10_STAGE8_REUSE.md','scripts/sv10-stage8-rows.json','scripts/apply-sv10-stage8.py','scripts/check-sv10-stage8-regenerated.py','tests/v07815-expert-opening.test.cjs'}
    run('python3','-B','scripts/check-sv10-stage8-regenerated.py',*sorted(set(changes)|extra_paths))
    import release_manifest as rm
    names=set(man['files'])|set(changes)|extra_paths
    updated=rm.create(root,names,man['fullPrepare']);write(manifest,json.dumps(updated,indent=2,sort_keys=True)+'\n')
    run('sh','scripts/prepare-release.sh');print('Stage 8 prepared and verified; commit/push remain separate.')
if __name__=='__main__':
    try:main()
    except Exception as e:
        for p,v in originals.items():(root/p).write_bytes(v)
        sys.exit('Stage 8 stopped; changed baseline files restored; do not commit. '+str(e))
