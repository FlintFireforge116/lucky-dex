#!/usr/bin/env python3
"""Source-relative development installer, pinned to corrected 878. No push."""
import hashlib,json,re,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
repo=root.parent
old='0.69.878'; new='0.69.879'
base='fde62ca8c19383d19c3a6b2dd48906ede194ffaa'
def run(*args,cwd=root): subprocess.run(args,cwd=cwd,check=True)
def read(p): return (root/p).read_text(encoding='utf-8')
def write(p,s): (root/p).write_text(s,encoding='utf-8')
def dump(o): return json.dumps(o,ensure_ascii=False,indent=2)+'\n'
def once(s,a,b):
    if s.count(a)!=1: raise ValueError('Expected exactly one source anchor: '+a[:120])
    return s.replace(a,b,1)
def sha(p): return hashlib.sha256((root/p).read_bytes()).hexdigest()
originals={}
def main():
    head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=repo,text=True).strip()
    if head!=base: raise ValueError('Expected corrected v0.69.878 GitHub commit '+base+'; found '+head+'. Do not apply to a different baseline.')
    run('sh','scripts/prepare-release.sh')
    rawpath='data/classic/sv10-print-compact.json'; module='app/src/main/assets/tcg-classic-destined-rivals.js'
    rows=json.loads(read(rawpath)); assert len(rows)==104 and sha(rawpath)=='7d949bf5d6f034746f2dbbf71dda8c790f42f42550428a431df5fb7c0453667a'
    extra=json.loads(read('scripts/sv10-stage6-rows.json'))
    assert len(extra)==10 and not set(x['id'] for x in rows)&set(x['id'] for x in extra)
    src=read(module); match=re.search(r'const RAW=(\[.*\]);\nconst SET',src,re.S); assert match and json.loads(match.group(1))==rows
    combined=rows+extra
    src=src[:match.start(1)]+json.dumps(combined,ensure_ascii=False,separators=(',',':'))+src[match.end(1):]
    src=once(src,'Destined Rivals stage 5:','Destined Rivals stage 6:')
    src=once(src,'const OVERRIDES={','''const OVERRIDES={
 'sv10-12':{'Superb Scissors':{type:'damageRule',ignoreEffects:true}},
 'sv10-53':{'Aqua Split':{type:'multiTargetDamage',target:'opponentBench',amount:30,count:2}},
 'sv10-91':{'Drag Off':{type:'sm7Rule',rule:'sm9DragOff',amount:30}},''')
    src=once(src,'const ABILITIES={','''const ABILITIES={
 'sv10-12':{'Mysterious Rock Inn':{type:'passive',effect:{type:'preventDamage',target:'self',duration:'whileInPlay',attackerFilter:{nameContains:' ex'}}}},''')
    src=once(src,'const REPRINTS={','const REPRINTS={"sv10-186":"sv10-12",')
    src=once(src,'const CARDS=Object.freeze(RAW.map(c=>shared.makeCard(c,SET,{','''const TRAINERS={
 'sv10-167':{type:'handShuffle',side:'both',draw:4},
 'sv10-222':{type:'handShuffle',side:'both',draw:4},
 'sv10-244':{type:'stadiumAction',effect:{type:'searchChosen',source:'discard',amount:2,optional:true,filter:{kind:'energy',basicEnergy:true,subtype:'Lightning'}}}
};
const CARDS=Object.freeze(RAW.map(c=>shared.makeCard(c,SET,{trainer:c=>TRAINERS[c.id],''')
    # The existing global Tool suppression path uses an exact print-ID allowlist.
    fx='app/src/main/assets/tcgp-battle-effects.js'
    effects=once(read(fx),"['sm6-111','sv6-153'].includes(activeStadium(state)?.cardId)","['sm6-111','sv6-153','sv10-243'].includes(activeStadium(state)?.cardId)")
    gradle='app/build.gradle'; html='app/src/main/assets/index.html'; boot='app/src/main/assets/app-v0167.js'
    g=once(read(gradle),"versionName '"+old+"'","versionName '"+new+"'")
    g=once(g,'versionCode 7878','versionCode 7879')
    test='tests/v07879-destined-rivals-stage6.test.cjs'
    assert 'auditDestinedRivalsStage6ForApk' not in g and 'snapTests.size() != 38' in g
    g+='''\n// Destined Rivals stage 6: focused outcome and reprint regression gate.\ntasks.register('auditDestinedRivalsStage6ForApk', Exec) {\n    workingDir rootProject.projectDir\n    commandLine 'node', '--test', 'tests/v07879-destined-rivals-stage6.test.cjs'\n}\ntasks.matching { it.name == 'preBuild' || (it.name.startsWith('merge') && it.name.endsWith('Assets')) }.configureEach {\n    dependsOn tasks.named('auditDestinedRivalsStage6ForApk')\n}\n'''
    h=read(html); b=read(boot); assert old in h and old in b
    master='docs/LUCKYDEX_MASTER_RULES.txt'; m=read(master)
    marker='[LOCKED] 3 DEC 2026 — TOURNAMENT AND DECK DIVERSITY ROADMAP'
    assert marker not in m
    m=m+'\n\n'+marker+'\nSee docs/LUCKYDEX_TOURNAMENTS_AND_CHALLENGES.txt for the agreed long-term direction,\nDugtrio benchmark and proposed rulesets. Resume standard Classic integration first.\nDo not treat proposed tournament mechanics as implemented or locked rules.\n'
    prepare='scripts/prepare-sv10.sh'; ps=once(read(prepare),'tests/v07876-destined-rivals-stage5.test.cjs','tests/v07876-destined-rivals-stage5.test.cjs '+test)
    snap='scripts/prepare-snap99.sh'; ss=once(read(snap),'tests/v07876-destined-rivals-stage5.test.cjs','tests/v07876-destined-rivals-stage5.test.cjs '+test)
    contract='docs/SV10_CANONICAL_SOURCE.json'; att=json.loads(read(contract));assert att['registeredPrintCount']==104
    manifest='scripts/packaged_release_manifest.json'; man=json.loads(read(manifest)); assert man['release']==old
    changes={module:src,rawpath:dump(combined),fx:effects,gradle:g,html:h.replace(old,new),boot:b.replace(old,new),master:m,prepare:ps,snap:ss}
    for p in (root/'scripts').glob('*_release_contract.json'):
        v=json.loads(p.read_text()); assert v['release']==old
        # Preserve original formatting; modify only the release field.
        k=p.relative_to(root).as_posix();changes[k]=once(read(k),'"'+old+'"','"'+new+'"')
    for p in [*changes,contract,manifest]: originals[p]=(root/p).read_bytes()
    for p,s in changes.items():write(p,s)
    att.update(registeredPrintCount=114,compactSha256=sha(rawpath),sourceTransferNote='Stages 1–6: selected prints from pinned canonical blob; 130 remaining prints unregistered.')
    write(contract,dump(att));changes[contract]=read(contract)
    # Never reseal the release before actual targeted validation succeeds.
    run('python3','-B','scripts/release_version.py')
    run('python3','-B','scripts/check-gradle-source.py')
    run('node','scripts/check-classic-effects.cjs',module)
    run('node','--test','--test-concurrency=2',*[f'tests/v0787{2+i}-destined-rivals-stage{i+1}.test.cjs' for i in range(5)],test,'tests/v07786-board-compatibility.test.cjs','tests/release-metadata-consistency.test.cjs')
    run('node','scripts/audit-classic-set.cjs','--set','sv10','--no-cpu','--strict-smoke','--no-write')
    # Existing SNAP99 preflight is preserved; run it due to the shared suppression change.
    run('sh',snap)
    import release_manifest as rm
    names=set(man['files'])|set(changes)|{test,'docs/LUCKYDEX_TOURNAMENTS_AND_CHALLENGES.txt','docs/SV10_STAGE6_REUSE.md','scripts/sv10-stage6-rows.json','scripts/apply-sv10-stage6.py'}
    updated=rm.create(root,names,man['fullPrepare'])
    write(manifest,json.dumps(updated,indent=2,sort_keys=True)+'\n')
    run('sh','scripts/prepare-release.sh')
    print('Stage 6 prepared and verified; Git commit/push remain separate.')
if __name__=='__main__':
    try:main()
    except Exception as e:
        for path,content in originals.items(): (root/path).write_bytes(content)
        sys.exit('Stage 6 stopped; changed baseline files restored; do not commit. '+str(e))
