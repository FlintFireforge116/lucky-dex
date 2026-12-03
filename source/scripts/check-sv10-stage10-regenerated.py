#!/usr/bin/env python3
"""Run the CI catalogue regeneration sequence and full tactics gate in an isolated worktree."""
import re, shutil, subprocess, sys, tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; REPO=ROOT.parent
SETS='arceus bw8 bw7 bw9 bw10 bw11 bw1 bw2 bw3 bw4 bw5 bw6 xy1 xy2 xy3 xy4 xy5 xy6 xy7 xy8 xy9 xy10 xy11 xy12 sm1 sm2 sm3 sm4 sm5 sm6 sm7 sm75 sm8 sm9 det1 sm10 sm11 sm115 sma sm12 swsh1 swsh2 swsh3 swsh4 swsh45 swsh45sv swsh5 swsh6 swsh7 cel25 cel25c col1'.split()
def run(args,cwd): subprocess.run(args,cwd=cwd,check=True)
with tempfile.TemporaryDirectory(prefix='luckydex-stage10-') as tmp:
    checkout=Path(tmp)/'repro'; run(['git','worktree','add','--detach',str(checkout),'HEAD'],REPO)
    try:
        target=checkout/'source'
        for name in sys.argv[1:]:
            src=(ROOT/name).resolve(); assert src.is_relative_to(ROOT) and src.is_file(), name
            dst=target/name; dst.parent.mkdir(parents=True,exist_ok=True); shutil.copy2(src,dst)
        for name in SETS:
            print('Regenerating',name,flush=True)
            run([sys.executable,'-B',f'scripts/build-{name}.py'],target)
        s=(target/'app/build.gradle').read_text(encoding='utf-8')
        block=s.split("tasks.register('auditClassicTacticsForApk', Exec) {",1)[1].split('\n}',1)[0]
        tests=re.findall(r"'(tests/[^']+\.cjs)'",block); assert tests
        run(['node','--test',*tests],target)
        run(['node','--test','tests/v07881-destined-rivals-stage8.test.cjs','tests/v07882-destined-rivals-stage9.test.cjs','tests/v07883-destined-rivals-stage10.test.cjs'],target)
        print('Regenerated catalogue tactics and Stage 8–10 tests passed.',flush=True)
    finally:
        run(['git','worktree','remove','--force',str(checkout)],REPO)
