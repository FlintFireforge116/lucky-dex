#!/usr/bin/env python3
"""Replay the CI catalogue generators in a temporary source copy, then run the
unchanged Expert opening regression. No Android SDK or Gradle needed. The
original working tree and packaged release manifest are never modified."""
from pathlib import Path
import argparse
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
# Recorded task order from GitHub Actions run 47711959620, job 146279490792.
ORDER = ('BW8 Arceus BW7 BW9 BW10 BW11 BW1 BW2 BW3 BW4 BW5 BW6 '
         'XY1 XY2 XY3 XY4 XY5 XY6 XY7 XY8 XY9 XY10 XY11 XY12 '
         'SM1 SM2 SM3 SM4 SM5 SM6 SM7 SM75 SM8 SM9 DET1 SM10 SM11 SM115 SMA SM12 '
         'SWSH1 SWSH2 SWSH3 SWSH4 SWSH45 SWSH45SV SWSH5 SWSH6 SWSH7 CEL25 CEL25C '
         'COL1 HGSS1 HGSS2 HGSS3 HGSS4 Platinum RisingRivals SWSH8 SWSH9 SWSH10 '
         'SWSH11 SWSH12 SWSH12PT5 SWSH35 SupremeVictors').split()
TASKS = ['generate' + n + 'ForApk' for n in ORDER] + ['prepareLegendsAwakenedForApk', 'prepareStormfrontForApk']

def commands(root):
    gradle = (root / 'app/build.gradle').read_text()
    found = {}
    for name, body in re.findall(r"tasks.register\('((?:generate\w+ForApk)|prepareLegendsAwakenedForApk|prepareStormfrontForApk)'\s*,\s*Exec\)\s*\{([^}]+)\}", gradle):
        m = re.search(r"commandLine\s+(?:\(System.getenv\('LUCKYDEX_PYTHON'\)\s*\?:\s*'python3'\)|'sh'),\s*'([^']+)'", body)
        if not m:
            raise RuntimeError('Unsupported generator command: ' + name)
        found[name] = ['sh' if name.startswith('prepare') else os.environ.get('LUCKYDEX_PYTHON', sys.executable), m.group(1)]
    if set(found) != set(TASKS) or len(TASKS) != len(found):
        raise RuntimeError('Gradle generator list changed; reconcile replay order before relying on this check.')
    return [(name, found[name]) for name in TASKS]

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--continue-on-error', action='store_true', help='diagnostic only; a partial replay can never pass')
    args = p.parse_args()
    steps = commands(ROOT)
    with tempfile.TemporaryDirectory(prefix='luckydex-expert-') as d:
        # Some build scripts read the root artwork index and other sibling data.
        # Preserve the source directory layout, without copying git history.
        parent = ROOT.parent
        copy = Path(d) / 'repo'
        shutil.copytree(parent, copy, ignore=shutil.ignore_patterns('.git', '.gradle', 'build', 'node_modules', '__pycache__', '.snap99-ai-backups', '.snap99-test-backups'))
        work = copy / ROOT.name
        failures = []
        for i, (name, cmd) in enumerate(steps, 1):
            print(f'[{i}/{len(steps)}] {name}', flush=True)
            r = subprocess.run(cmd, cwd=work)
            if r.returncode:
                failures.append(name)
                if not args.continue_on_error:
                    print('INCOMPLETE replay: ' + name, file=sys.stderr)
                    return 1
        print('Running exact Expert opening regression on replayed catalogue', flush=True)
        r = subprocess.run(['node', '--test', 'tests/v07815-expert-opening.test.cjs'], cwd=work)
        if failures:
            print('INCOMPLETE replay: ' + ', '.join(failures), file=sys.stderr)
            return 1
        if r.returncode:
            return r.returncode
        print('Complete generator replay and Expert opening regression PASS. Android compilation not run.')
        return 0

if __name__ == '__main__':
    raise SystemExit(main())
