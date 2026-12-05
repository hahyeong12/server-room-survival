"""Hash existing saves, QA and untracked files without rewriting earlier evidence."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'docs/3d-world-expansion/qa/art-direction'
BASE = OUT / 'protected-before.json'


def digest(p):
    try:
        return hashlib.sha256(p.read_bytes()).hexdigest() if p.is_file() else None
    except PermissionError:
        if p.name.endswith('.db.lock'):
            stat = p.stat()
            return {'locked': True, 'size': stat.st_size, 'mtime_ns': stat.st_mtime_ns,
                    'note': 'OS save lease; metadata only, no lock bypass'}
        print('Cannot hash: ' + str(p), file=sys.stderr)
        raise


if __name__ == '__main__':
    if sys.argv[-1] == 'before':
        OUT.mkdir(parents=True, exist_ok=True)
        if BASE.exists():
            raise SystemExit('Existing baseline is read-only')
        paths = set(ROOT.rglob('aidc*.db*')) | set(ROOT.rglob('*.journey.json'))
        paths |= {p for p in (ROOT / 'docs').rglob('*') if p.is_file() and 'qa' in p.parts}
        raw = subprocess.check_output(['git', 'ls-files', '--others', '--exclude-standard', '-z'], cwd=ROOT)
        paths |= {ROOT / p.decode('utf8') for p in raw.split(b'\0') if p}
        # Engine and learning rules must also stay byte-identical.
        for name in ['aidc', 'tests', 'prototypes/3d-datacenter-001/engine']:
            paths |= set((ROOT / name).rglob('*.py'))
        paths |= {ROOT / name for name in ['game.py', 'session.py', 'database.py']}
        paths = {p for p in paths if OUT not in p.parents and '.git' not in p.parts
                 and p != Path(__file__).resolve() and p.is_file()}
        data = {p.relative_to(ROOT).as_posix(): digest(p) for p in sorted(paths)}
        BASE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf8')
        print({'protected': len(data)})
    else:
        data = json.loads(BASE.read_text(encoding='utf8'))
        changed = [p for p, h in data.items() if digest(ROOT / p) != h]
        result = {'protected': len(data), 'changed': changed, 'unchanged': not changed}
        print(json.dumps(result, ensure_ascii=False))
        raise SystemExit(bool(changed))
