"""Issue #11 hash-only audit. Never connects to a protected SQLite database.

Compares every file recorded in the Phase 10 protected baseline (user SQLite saves, 3D saves, earlier QA material)
with its current bytes, and adds this release's own start-of-work snapshot of the user databases in the repository
root. Writes docs/3d-world-expansion/qa/release/protection-result.json.
"""
from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'docs/3d-world-expansion/qa/release'


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest() if p.is_file() else None


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    base = json.loads((ROOT / 'docs/3d-world-expansion/qa/phase10/protected-before.json').read_text(encoding='utf8'))
    changed = [p for p, h in base.items() if digest(ROOT / p) != h]
    roots = {p.name: digest(p) for p in sorted(ROOT.glob('aidc*')) if p.is_file()}
    info = {'baseline': 'docs/3d-world-expansion/qa/phase10/protected-before.json', 'protected': len(base),
            'changed': changed, 'unchanged': not changed, 'rootDatabases': len(roots)}
    (OUT / 'protection-result.json').write_text(json.dumps(info, ensure_ascii=False, indent=2), encoding='utf8')
    print({k: v for k, v in info.items()})
    raise SystemExit(bool(changed))
