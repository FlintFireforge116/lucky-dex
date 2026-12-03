#!/usr/bin/env python3
"""Apply Stage 10 to the verified 882 build. Fail closed and restore edited files."""
import hashlib, json, re, subprocess, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]; repo=root.parent
old='0.69.882'; new='0.69.883'; base='1c0fd40194be119745c17f37f618105bbd28e0ba'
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
    if subprocess.run(['git','merge-base','--is-ancestor',base,head],cwd=repo).returncode: raise ValueError('Expected verified 882 build descended from '+base+'; found '+head)
    # Reject tracked changes to avoid absorbing unrelated work into a release.
    if subprocess.check_output(['git','status','--porcelain','--untracked-files=no'],cwd=repo,text=True).strip():
        raise ValueError('Tracked checkout must be clean before installation.')
    run('sh','scripts/prepare-release.sh')
    rawpath='data/classic/sv10-print-compact.json'; module='app/src/main/assets/tcg-classic-destined-rivals.js'
    contract='docs/SV10_CANONICAL_SOURCE.json'; manifest='scripts/packaged_release_manifest.json'
    rows=json.loads(read(rawpath)); att=json.loads(read(contract)); man=json.loads(read(manifest))
    assert len(rows)==157 and att['registeredPrintCount']==157 and att['compactSha256']==sha(rawpath) and man['release']==old
    extra=json.loads(read('scripts/sv10-stage10-rows.json')); assert len(extra)==21 and len({x['id'] for x in extra})==21 and not set(x['id'] for x in rows)&set(x['id'] for x in extra)
    src=read(module); match=re.search(r'const RAW=(\[.*\]);\nconst SET',src,re.S); assert match and json.loads(match.group(1))==rows
    combined=rows+extra
    src=src[:match.start(1)]+json.dumps(combined,ensure_ascii=False,separators=(',',':'))+src[match.end(1):]
    src=once(src,'Destined Rivals stage 9:','Destined Rivals stage 10:')
    src=once(src,'const OVERRIDES={','''const OVERRIDES={
 'sv10-20':{'Rocket Rush':{type:'fieldCountDamage',side:'self',filter:{kind:'pokemon',nameContains:"Team Rocket's "},amount:30,mode:'replace'}},
 'sv10-66':{'Avenging Billow':{type:'damageFromDamage',source:'self',amount:1,mode:'add'},'Dynamic Dive':{type:'sm7Rule',rule:'sv6Superpower',bonus:120,recoil:50}},
 'sv10-100':{'Harmonious Spirit Palm':{type:'bonusDamage',amount:120,condition:{type:'equalEnergyCount'}}},''')
    src=once(src,'const ABILITIES={','''const ABILITIES={
 'sv10-10':{'Flower Curtain':{type:'passive',effect:{type:'preventDamage',target:'self',duration:'whileInPlay',filter:{hasRuleBox:false},condition:{type:'selfOnBench'}}}},
 'sv10-20':{'Charging Up':{type:'activated',oncePerTurn:true,effect:{type:'sm7Rule',rule:'sv10ChargingUp'}}},
 'sv10-48':{'So Submerged':{type:'passive',benchOnly:true,effect:{type:'preventDamage',target:'self',duration:'whileInPlay',effects:true}}},
 'sv10-86':{'Stone Palace':{type:'passive',benchOnly:true,effect:{type:'modifier',stat:'damageReduction',scope:'team',duration:'whileInPlay',amount:30,filter:{nameContains:"Steven's "},nonStacking:true}}},
 'sv10-159':{'Greedy Order':{type:'triggered',event:'evolved',fromHandOnly:true,effect:{type:'searchChosen',source:'discard',amount:2,optional:true,filter:{kind:'trainer',name:"Arven's Sandwich"}}}},''')
    src=once(src,'const REPRINTS={','const REPRINTS={"sv10-185":"sv10-10","sv10-187":"sv10-20","sv10-205":"sv10-159","sv10-211":"sv10-66","sv10-224":"sv10-171","sv10-237":"sv10-171","sv10-227":"sv10-177",')
    src=once(src,'const TRAINERS={','''const TRAINERS={
 'sv10-164':{type:'sm7Rule',rule:'swsh1OrdinaryRod',stage:'energy',left:5,sv10Recycler:true},
 'sv10-166':{type:'modifier',stat:'damageReduction',scope:'both',duration:'whileInPlay',amount:30,filter:{nameContains:"Steven's "}},
 'sv10-168':{type:'sm7Rule',rule:'swsh1OrdinaryRod',stage:'pokemon',left:5,pokemonOnly:true},
 'sv10-171':{type:'sequence',effects:[{type:'drawToHandSize',size:5},{type:'drawToHandSize',size:8,optionalCondition:true,condition:{type:'sv10AllRocket'}}]},
 'sv10-173':{type:'stadiumAction',effect:{type:'draw',amount:2,condition:{type:'sv10RocketSupporter'}}},
 'sv10-175':{type:'coinFlip',heads:{type:'searchChosen',source:'deck',amount:1,filter:{kind:'pokemon',evolved:true,nameContains:"Team Rocket's "},optional:true},tails:{type:'searchChosen',source:'deck',amount:1,filter:{kind:'pokemon',stage:'Basic',nameContains:"Team Rocket's "},optional:true}},
 'sv10-177':{type:'searchChosen',source:'deck',amount:3,optional:true,filter:{kind:'pokemon',stage:'Basic',nameContains:"Team Rocket's "}},''')
    fx='app/src/main/assets/tcgp-battle-effects.js'; effects=read(fx)
    effects=once(effects,"const CONDITIONS=['snap99TrainerPlayed'","const CONDITIONS=['sv10AllRocket','sv10RocketSupporter','snap99TrainerPlayed'")
    effects=once(effects,"      case 'snap99TrainerPlayed':return",'''      case 'sv10AllRocket':return pokemonOn(own(ctx)).length>0&&pokemonOn(own(ctx)).every(p=>String(ctx.cardById(p.cardId)?.name||'').startsWith("Team Rocket's "));
      case 'sv10RocketSupporter':return Object.entries(own(ctx).sm10SupporterTurns||{}).some(([name,turn])=>name.includes('Team Rocket')&&turn===ctx.state.turnNumber);
      case 'snap99TrainerPlayed':return''')
    effects=once(effects,"case 'sm7Rule':need(['sv9InvitingWink'","case 'sm7Rule':need(['sv10ChargingUp','sv9InvitingWink'")
    effects=once(effects,"        if(r==='sv9InvitingWink'){",'''        if(r==='sv10ChargingUp'){
          if(!a||!pokemonOn(ss).includes(a)||a.gymEnergyLock||primevalLocked(ctx,a)||skip)break;
          const types=Object.keys(neoBasicIds).filter(t=>neoDiscardAvailable(ctx,ss,t)>0);
          if(res){const t=effect.types?.[act.choiceOption];if(types.includes(t))applyEffect({type:'attachEnergyFromDiscard',target:'self',energyType:t,amount:1},fresh);}
          else if(types.length)ask({kind:'option',options:types.map(t=>'Attach '+t+' Energy'),optional:true},{types});break;
        }
        if(r==='sv9InvitingWink'){''')
    effects=once(effects,"      if(!ctx.isAttack&&r==='sv7Crispin')",'''      if(!ctx.isAttack&&r==='sv10ChargingUp')return ctx.attacker&&!ctx.attacker.gymEnergyLock&&!primevalLocked(ctx,ctx.attacker)&&Object.keys(neoBasicIds).some(t=>neoDiscardAvailable(ctx,ss,t)>0)?[{}]:[];
      if(!ctx.isAttack&&r==='sv7Crispin')''')
    effects=once(effects,"if(e.type==='sm7Rule'&&e.rule==='sv6Superpower'){if(ctx.action?.effectSelection==='boost'){damage+=30;pending.push({type:'selfDamage',amount:30});}return;}","if(e.type==='sm7Rule'&&e.rule==='sv6Superpower'){if(ctx.action?.effectSelection==='boost'){damage+=Number(e.bonus??30);pending.push({type:'selfDamage',amount:Number(e.recoil??30)});}return;}")
    effects=once(effects,"if(ctx.isAttack&&r==='sv6Superpower')return [{effectSelection:'',choiceLabel:'50 damage — no recoil'},{effectSelection:'boost',choiceLabel:'80 damage — 30 recoil'}];","if(ctx.isAttack&&r==='sv6Superpower'){const base=Number(ctx.attack?.damage??50),bonus=Number(effect.bonus??30),recoil=Number(effect.recoil??30);return [{effectSelection:'',choiceLabel:base+' damage — no recoil'},{effectSelection:'boost',choiceLabel:(base+bonus)+' damage — '+recoil+' recoil'}];}")
    effects=once(effects,"            applyEffect({...effect,stage:'energy',left:2},fresh);break;","            if(effect.pokemonOnly){ctx.shuffle?.(ctx.state,ss.deck);break;}applyEffect({...effect,stage:'energy',left:2},fresh);break;")
    # Preserve the real physical Basic Energy print on the new Recycler path.
    effects=once(effects,"if(res&&!skip){const t=effect.types?.[act.choiceOption];if(t&&neoTakeDiscard(ctx,ss,t,1)){neoRecoveredToDeck(ctx,ss,t,1);left--;}}","if(res&&!skip){const t=effect.types?.[act.choiceOption];if(t&&(effect.sv10Recycler?neoDiscardedEnergyToDeck(ctx,ss,t,1):neoTakeDiscard(ctx,ss,t,1))){if(!effect.sv10Recycler)neoRecoveredToDeck(ctx,ss,t,1);left--;}}")
    effects=once(effects,"{stage,left,types});break;}\n          ctx.shuffle?.(ctx.state,ss.deck);break;\n        }\n        if(r==='swsh1MorePoison')","{stage,left,types,sv10Recycler:effect.sv10Recycler});break;}\n          ctx.shuffle?.(ctx.state,ss.deck);break;\n        }\n        if(r==='swsh1MorePoison')")
    effects=once(effects,"if(!ctx.isAttack&&r==='swsh1OrdinaryRod')return ss.discard.some(x=>{const c=ctx.cardById(x.cardId);return c?.kind==='pokemon'||c?.basicEnergy;})||Object.values(ss.energyDiscard||{}).some(n=>n>0)?[{}]:[];","if(!ctx.isAttack&&r==='swsh1OrdinaryRod')return ss.discard.some(x=>{const c=ctx.cardById(x.cardId);return effect.pokemonOnly?c?.kind==='pokemon':effect.stage==='energy'?c?.basicEnergy:c?.kind==='pokemon'||c?.basicEnergy;})||!effect.pokemonOnly&&Object.values(ss.energyDiscard||{}).some(n=>n>0)?[{}]:[];")
    # Flower Curtain is damage-only; So Submerged protects damage AND attack effects.
    effects=once(effects,"  function attackIsPrevented(state,side,slot,attacker,cardById){",'''  function attackIsPrevented(state,side,slot,attacker,cardById){
    if(state?.format==='classic'&&slot&&attacker&&state.sides[side]?.bench?.includes(slot)&&pokemonOn(state.sides[side==='player'?'opponent':'player']).includes(attacker)){
      if(slot.cardId==='sv10-48'&&!abilitiesSuppressed(state,side,slot,cardById))return {type:'preventDamage',reason:'So Submerged',effects:true};
      if(!swsh5RuleBox(cardById(slot.cardId))&&pokemonOn(state.sides[side]).some(p=>['sv10-10','sv10-185'].includes(p.cardId)&&!abilitiesSuppressed(state,side,p,cardById)))return {type:'preventDamage',reason:'Flower Curtain',effects:false};
    }''')
    effects=once(effects,"  function attackEffectsPrevented(state,side,slot,attacker,cardById){",'''  function attackEffectsPrevented(state,side,slot,attacker,cardById){
    if(state?.format==='classic'&&slot?.cardId==='sv10-48'&&attacker&&state.sides[side]?.bench?.includes(slot)&&pokemonOn(state.sides[side==='player'?'opponent':'player']).includes(attacker)&&!abilitiesSuppressed(state,side,slot,cardById))return true;''')
    gradle='app/build.gradle'; html='app/src/main/assets/index.html'; boot='app/src/main/assets/app-v0167.js'
    g=once(read(gradle),"versionName '"+old+"'","versionName '"+new+"'"); g=once(g,'versionCode 7882','versionCode 7883')
    test='tests/v07883-destined-rivals-stage10.test.cjs'; prev='tests/v07882-destined-rivals-stage9.test.cjs'
    assert 'auditDestinedRivalsStage10ForApk' not in g and 'snapTests.size() != 38' in g
    assert len(list((root/'tests').glob('snap99-*.test.cjs')))==38
    # Keep the existing gates and add a distinct targeted audit.
    g+='''\n// Destined Rivals stage 10: shared effects and alternate prints.
tasks.register('auditDestinedRivalsStage10ForApk', Exec) {
    workingDir rootProject.projectDir
    commandLine 'node', '--test', 'tests/v07883-destined-rivals-stage10.test.cjs'
}
tasks.matching { it.name == 'preBuild' || (it.name.startsWith('merge') && it.name.endsWith('Assets')) }.configureEach {
    dependsOn tasks.named('auditDestinedRivalsStage10ForApk')
}
'''
    h=read(html); b=read(boot); assert old in h and old in b
    prepare='scripts/prepare-sv10.sh'; ps=once(read(prepare),prev,prev+' '+test)
    snap='scripts/prepare-snap99.sh'; ss=once(read(snap),prev,prev+' '+test)
    changes={module:src,rawpath:dump(combined),fx:effects,gradle:g,html:h.replace(old,new),boot:b.replace(old,new),prepare:ps,snap:ss}
    for p in (root/'scripts').glob('*_release_contract.json'):
        v=json.loads(p.read_text()); assert v['release']==old
        k=p.relative_to(root).as_posix(); changes[k]=once(read(k),'"'+old+'"','"'+new+'"')
    for p in [*changes,contract,manifest]: originals[p]=(root/p).read_bytes()
    for p,s in changes.items():write(p,s)
    att.update(registeredPrintCount=178,compactSha256=sha(rawpath),sourceTransferNote='Stages 1–10: selected prints from pinned canonical blob; 66 remaining prints unregistered.')
    write(contract,dump(att)); changes[contract]=read(contract)
    run('python3','-B','scripts/release_version.py');run('python3','-B','scripts/check-gradle-source.py');run('node','scripts/check-classic-effects.cjs',module)
    # Fail fast on new outcomes, before the long existing suite.
    run('node','--test',test)
    run('sh',snap)
    run('node','--test','tests/v07815-expert-opening.test.cjs')
    run('node','scripts/audit-classic-set.cjs','--set','sv10','--no-cpu','--strict-smoke','--no-write')
    # Reproduce the precise catalogue regeneration sequence from failing CI in a disposable worktree.
    # The user's live source is never replaced by regenerated historical files.
    extra_paths={test,'docs/SV10_STAGE10_REUSE.md','scripts/sv10-stage10-rows.json','scripts/apply-sv10-stage10.py','scripts/check-sv10-stage10-regenerated.py','tests/v07815-expert-opening.test.cjs'}
    run('python3','-B','scripts/check-sv10-stage10-regenerated.py',*sorted(set(changes)|extra_paths))
    import release_manifest as rm
    names=set(man['files'])|set(changes)|extra_paths
    updated=rm.create(root,names,man['fullPrepare']);write(manifest,json.dumps(updated,indent=2,sort_keys=True)+'\n')
    run('sh','scripts/prepare-release.sh');print('Stage 10 prepared and verified; commit/push remain separate.')
if __name__=='__main__':
    try:main()
    except Exception as e:
        for p,v in originals.items():(root/p).write_bytes(v)
        sys.exit('Stage 10 stopped; changed baseline files restored; do not commit. '+str(e))
