"""Windows release audit: fresh tracked source, first install, browser, debugpy, port collision, Job cleanup.

Run from the repository root with Python + debugpy installed. Uses an OS temporary checkout and Chrome profile.
Does not operate VS Code's UI or change the OS default browser. Leaves the temp evidence for inspection.
"""
import io
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[3]
HTTP = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def get(url):
    with HTTP.open(url, timeout=2) as response:
        return response.read()


def free(port):
    with socket.socket() as sock:
        return sock.connect_ex(('127.0.0.1', port)) != 0


def until(predicate, timeout=90):
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        try:
            result = predicate()
            if result:
                return result
        except (OSError, ValueError):
            pass
        time.sleep(.25)
    raise AssertionError('timed out')


def main():
    assert os.name == 'nt', 'Windows audit only'
    out = ROOT / 'docs/3d-world-expansion/qa/release/codex-independent'
    out.mkdir(parents=True, exist_ok=True)
    temp = Path(tempfile.mkdtemp(prefix='srs-launcher-audit-'))
    # git archive excludes all untracked saves, dependencies and previous local work.
    archive = subprocess.check_output(['git', 'archive', 'HEAD', '--', '*.py', 'aidc',
                                      'prototypes/3d-datacenter-001', '.vscode'], cwd=ROOT)
    with tarfile.open(fileobj=io.BytesIO(archive)) as tf:
        tf.extractall(temp, filter='data')
    assert not (temp / 'prototypes/3d-datacenter-001/node_modules').exists()
    # Reserve no existing service. Both instances must use our otherwise-free preferred ports.
    ports = (8865, 5265, 8875, 5275, 5689, 9289)
    assert all(free(p) for p in ports), 'audit port already occupied; never reuse or kill it'
    chrome = Path('C:/Program Files/Google/Chrome/Application/chrome.exe')
    assert chrome.is_file()
    # Exercise the launcher's real webbrowser.open call through a controlled browser handler.
    # Real Chrome opens the requested page with a throw-away profile; OS associations stay untouched.
    bootstrap = temp / 'browser-audit.py'
    bootstrap.write_text('''import json,os,runpy,subprocess,webbrowser
from pathlib import Path
root=Path(__file__).resolve().parent
def browser(url,*args,**kwargs):
    p=subprocess.Popen([os.environ['SRS_AUDIT_CHROME'],'--headless=new','--no-first-run',
        '--no-default-browser-check','--user-data-dir='+str(root/'chrome-profile'),
        '--remote-debugging-port=9289',url],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    (root/'browser.json').write_text(json.dumps({'pid':p.pid,'url':url}))
    return True
webbrowser.open=browser
runpy.run_path(str(root/'run_game.py'),run_name='__main__')
''', encoding='utf8')
    env = dict(os.environ, SRS3D_ENGINE_PORT='8865', SRS3D_VITE_PORT='5265',
               SRS_AUDIT_CHROME=str(chrome), PYTHONUTF8='1')
    procs, handles = [], []
    report = {'source': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
              'temporaryCheckout': str(temp), 'checks': [],
              'limits': ['VS Code F5 key and OS default browser association not exercised']}
    browser_pid = None
    try:
        def start(name, args):
            log = open(out / (name + '.log'), 'w', encoding='utf8')
            handles.append(log)
            p = subprocess.Popen(args, cwd=temp, env=env, stdout=log, stderr=subprocess.STDOUT)
            procs.append(p)
            return p

        first = start('launcher-first', [sys.executable, str(bootstrap)])
        until(lambda: json.loads(get('http://127.0.0.1:8865/api/health'))['ok'], 240)
        until(lambda: b'/src/world-main.js' in get('http://127.0.0.1:5265/'))
        until(lambda: (temp / 'browser.json').is_file())
        browser = json.loads((temp / 'browser.json').read_text())
        browser_pid = browser['pid']
        tabs = until(lambda: [t for t in json.loads(get('http://127.0.0.1:9289/json/list'))
                              if t.get('url') == browser['url']])
        assert tabs and first.poll() is None
        assert (temp / 'prototypes/3d-datacenter-001/node_modules/vite/bin/vite.js').is_file()
        report['checks'].append('fresh source: npm ci -> engine health -> 3D Vite page -> actual isolated Chrome tab')
        second = start('launcher-debugpy', [sys.executable, '-m', 'debugpy', '--listen', '127.0.0.1:5689',
                       '--configure-subProcess', 'False', str(temp / 'run_game.py'), '--no-browser'])
        until(lambda: json.loads(get('http://127.0.0.1:8875/api/health'))['ok'])
        until(lambda: b'/src/world-main.js' in get('http://127.0.0.1:5275/'))
        assert json.loads(get('http://127.0.0.1:8865/api/health'))['ok']
        report['checks'].append('debugpy subProcess:false: occupied preferred ports -> 8875/5275; first instance remains healthy')
        second.kill()
        second.wait(15)
        until(lambda: free(8875) and free(5275))
        assert json.loads(get('http://127.0.0.1:8865/api/health'))['ok']
        report['checks'].append('forced second launcher exit closes only its engine/Vite; first still serves')
        first.kill()
        first.wait(15)
        until(lambda: free(8865) and free(5265))
        assert json.loads(get('http://127.0.0.1:9289/json/list'))
        report['checks'].append('forced first launcher exit closes its engine/Vite; opened browser survives')
        first_log = (out / 'launcher-first.log').read_text(encoding='utf8')
        second_log = (out / 'launcher-debugpy.log').read_text(encoding='utf8')
        assert '패키지 설치 완료' in first_log
        assert '패키지를 설치합니다' not in second_log
        assert '경고:' not in first_log + second_log
        report['checks'].append('first run installs; second skips installation; no Job assignment warning')
        report['pass'] = True
    finally:
        for p in procs:
            if p.poll() is None:
                p.kill()
                p.wait(15)
        # Only the controlled audit browser PID and its children; never the user's browser.
        if browser_pid:
            subprocess.run(['taskkill', '/PID', str(browser_pid), '/T', '/F'], capture_output=True)
        for handle in handles:
            handle.close()
        (out / 'launcher.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf8')
        print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
