"""Read-only hashes for all pre-existing saves and QA, including untracked evidence."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'docs/3d-world-expansion/qa/visual-polish'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest() if path.is_file() else None


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    baseline = OUT / 'protected-before.json'
    if sys.argv[-1] == 'before':
        if baseline.exists():
            raise SystemExit('Existing baseline is read-only')
        paths = set(ROOT.rglob('aidc*.db*')) | set(ROOT.rglob('*.journey.json'))
        paths |= {p for p in (ROOT / 'docs').rglob('*') if p.is_file() and 'qa' in p.parts}
        raw = subprocess.check_output(['git', 'ls-files', '--others', '--exclude-standard', '-z'], cwd=ROOT)
        paths |= {ROOT / p.decode('utf8') for p in raw.split(b'\0') if p}
        paths = {p for p in paths if OUT not in p.parents and '.git' not in p.parts}
        data = {p.relative_to(ROOT).as_posix(): digest(p) for p in sorted(paths) if p.is_file()}
        baseline.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf8')
        print({'protected': len(data)})
    else:
        data = json.loads(baseline.read_text(encoding='utf8'))
        changed = [p for p, h in data.items() if digest(ROOT / p) != h]
        result = {'protected': len(data), 'changed': changed, 'unchanged': not changed}
        (OUT / 'protection-result.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf8')
        print(result)
        raise SystemExit(bool(changed))
