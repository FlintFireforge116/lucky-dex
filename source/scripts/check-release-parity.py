#!/usr/bin/env python3
"""Check every expansion using the shared static Gradle/Termux parity audit.
Run on packaged source before pushing; no generated catalogue or network needed.
Legacy bespoke preflights use their own check functions and are not covered here.
"""
import importlib.util
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('expansion_readiness',ROOT/'scripts/audit-expansion-readiness.py')
audit=importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)

def main():
    checked=0
    failures=[]
    for path in sorted((ROOT/'scripts').glob('*_release_contract.json')):
        contract=json.loads(path.read_text())
        set_id=contract['set']
        preflight=ROOT/f'scripts/preflight-{set_id}-release.py'
        if not preflight.is_file() or 'audit-expansion-readiness.py' not in preflight.read_text():
            continue
        checked+=1
        failures.extend(f'{set_id}: {error}' for error in audit.release_check(set_id,ROOT,contract))
    if not checked:
        raise SystemExit('Release parity FAILED: no shared contracts located')
    if failures:
        raise SystemExit('Release parity FAILED:\n  '+'\n  '.join(failures))
    print(f'Release parity PASS: {checked} shared Gradle/Termux expansion contracts.')

if __name__=='__main__':
    main()
