"""서버실 생존기 3D — 한 번에 실행하기.

VS Code에서 이 파일을 열고 [Run Python File](▷)을 누르거나, F5(Run and Debug의 기본 설정)를 누르면
Python 게임 엔진과 3D 화면(Vite 개발 서버)을 함께 시작하고 브라우저를 엽니다.
터미널에서는 `python run_game.py` 로 실행합니다. 끝낼 때는 같은 터미널에서 Ctrl+C.

- 이 런처가 시작한 두 프로세스(엔진·Vite)만 정리합니다. 다른 프로그램·브라우저·서버는 건드리지 않습니다.
- 기본 포트(5173·8765)를 다른 프로그램이 쓰고 있으면 비어 있는 다음 포트를 사용합니다.
- 처음 실행하면 3D 화면에 필요한 Node 패키지를 `npm ci`로 설치합니다(인터넷 필요, `--no-install`로 끌 수 있음).
- 저장은 prototypes/3d-datacenter-001/saves/ 에만 만듭니다. PowerShell 실행 정책을 바꾸지 않습니다.

옵션: --no-browser (브라우저를 열지 않음), --no-install (자동 설치 안 함), --check (환경만 점검하고 종료)
"""
from __future__ import annotations

import argparse
import atexit
import os
import shutil
import signal
import socket
import subprocess
import sys
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
GAME = ROOT / 'prototypes' / '3d-datacenter-001'
VITE = GAME / 'node_modules' / 'vite' / 'bin' / 'vite.js'
WINDOWS = os.name == 'nt'
# Vite 7 (package.json engines): Node.js ^20.19.0 || >=22.12.0


for _stream in (sys.stdout, sys.stderr):
    # A real console already shows Korean correctly; a redirected stream (pipe, log file) gets UTF-8.
    if _stream is not None and not _stream.isatty() and hasattr(_stream, 'reconfigure'):
        _stream.reconfigure(encoding='utf-8', errors='replace')


def say(text=''):
    print(f'[서버실 생존기] {text}' if text else '', flush=True)


def fail(text, hint=''):
    say(f'실행할 수 없습니다: {text}')
    for line in hint.splitlines():
        say(f'  {line}')
    sys.exit(1)


# ---------- environment checks ----------
def check_python():
    if sys.version_info < (3, 10):
        fail(f'Python 3.10 이상이 필요합니다 (지금: {sys.version.split()[0]}).',
             'VS Code 오른쪽 아래(또는 Ctrl+Shift+P → "Python: Select Interpreter")에서 3.10 이상을 고르세요.')


def node_supported(version):
    """Vite 7 engines: ^20.19.0 || >=22.12.0 (21.x is not supported)."""
    try:
        major, minor = (int(x) for x in version.lstrip('v').split('.')[:2])
    except ValueError:
        return False
    return (major == 20 and minor >= 19) or (major == 22 and minor >= 12) or major >= 23


def find_node():
    node = shutil.which('node')
    if not node:
        fail('Node.js를 찾지 못했습니다.',
             'https://nodejs.org 에서 LTS 버전을 설치한 뒤 VS Code를 다시 시작하세요.\n'
             '(설치 후에는 새 터미널에서 `node --version`이 보여야 합니다.)')
    out = subprocess.run([node, '--version'], capture_output=True, text=True).stdout.strip()
    if not node_supported(out):
        fail(f'Node.js 20.19 이상(또는 22.12 이상)이 필요합니다 (지금: {out or "알 수 없음"}).', 'https://nodejs.org 에서 LTS 버전을 설치하세요.')
    return node, out


def find_npm():
    # Windows: npm.cmd를 직접 실행합니다(npm.ps1을 쓰지 않으므로 PowerShell 실행 정책과 무관).
    npm = shutil.which('npm.cmd' if WINDOWS else 'npm')
    if not npm:
        fail('npm을 찾지 못했습니다.', 'Node.js 설치에 npm이 포함되어 있습니다. Node.js LTS를 다시 설치하세요.')
    return npm


def deps_ready():
    lock = GAME / 'package-lock.json'
    marker = GAME / 'node_modules' / '.package-lock.json'
    if not VITE.exists() or not (GAME / 'node_modules' / 'three').exists():
        return False
    # npm이 기록한 설치 목록이 package-lock.json보다 오래되었으면 의존성이 바뀐 것입니다.
    return marker.exists() and marker.stat().st_mtime >= lock.stat().st_mtime - 1


def install(npm):
    say('3D 화면에 필요한 패키지를 설치합니다 (처음 한 번, 1~3분 · 인터넷 필요)…')
    say(f'  실행: npm ci  (폴더: {GAME.relative_to(ROOT)})')
    r = subprocess.run([npm, 'ci', '--no-audit', '--no-fund'], cwd=GAME)
    if r.returncode != 0 or not VITE.exists():
        fail('패키지 설치에 실패했습니다.',
             '인터넷 연결을 확인하고 다시 실행하세요. 직접 설치하려면 터미널에서:\n'
             f'  cd "{GAME}"\n  npm{".cmd" if WINDOWS else ""} ci')
    say('패키지 설치 완료.')


# ---------- ports ----------
def port_free(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE if WINDOWS else socket.SO_REUSEADDR, 1)
        try:
            s.bind(('127.0.0.1', port))
        except OSError:
            return False
    return True


def pick_port(preferred, avoid=()):
    for port in [preferred, *range(preferred + 10, preferred + 200, 10)]:
        if port not in avoid and port_free(port):
            return port
    fail(f'{preferred} 근처에서 비어 있는 포트를 찾지 못했습니다.', '다른 실행 중인 서버를 직접 종료한 뒤 다시 실행하세요.')


# ---------- child processes: only ours, and they die with the launcher ----------
class Children:
    def __init__(self):
        self.procs = []
        self.job = None
        if WINDOWS:
            self.job = self._windows_job()

    @staticmethod
    def _windows_job():
        """A Job Object with KILL_ON_JOB_CLOSE: if VS Code stops the launcher abruptly, Windows ends the
        engine and Vite that this launcher started — and nothing else."""
        try:
            import ctypes
            from ctypes import wintypes
            k32 = ctypes.WinDLL('kernel32', use_last_error=True)
            k32.CreateJobObjectW.restype = wintypes.HANDLE
            job = k32.CreateJobObjectW(None, None)
            if not job:
                return None

            class BASIC(ctypes.Structure):
                _fields_ = [('PerProcessUserTimeLimit', ctypes.c_int64), ('PerJobUserTimeLimit', ctypes.c_int64),
                            ('LimitFlags', wintypes.DWORD), ('MinimumWorkingSetSize', ctypes.c_size_t),
                            ('MaximumWorkingSetSize', ctypes.c_size_t), ('ActiveProcessLimit', wintypes.DWORD),
                            ('Affinity', ctypes.c_size_t), ('PriorityClass', wintypes.DWORD), ('SchedulingClass', wintypes.DWORD)]

            class IO(ctypes.Structure):
                _fields_ = [(n, ctypes.c_uint64) for n in ('r', 'w', 'o', 'rt', 'wt', 'ot')]

            class EXTENDED(ctypes.Structure):
                _fields_ = [('Basic', BASIC), ('Io', IO), ('ProcessMemoryLimit', ctypes.c_size_t),
                            ('JobMemoryLimit', ctypes.c_size_t), ('PeakProcessMemoryUsed', ctypes.c_size_t),
                            ('PeakJobMemoryUsed', ctypes.c_size_t)]
            info = EXTENDED()
            info.Basic.LimitFlags = 0x2000   # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
            if not k32.SetInformationJobObject(wintypes.HANDLE(job), 9, ctypes.byref(info), ctypes.sizeof(info)):
                return None
            return (k32, job)
        except Exception:
            return None

    def start(self, name, args, **kw):
        if not self.job:
            p = subprocess.Popen(args, **kw)
            self.procs.append((name, p))
            return p
        # Start suspended, join the job, then resume: anything the child starts later (e.g. Vite's esbuild) is born
        # inside the job too. Only these children join it — never the launcher itself, so a browser it opens stays free.
        import ctypes
        from ctypes import wintypes
        k32, job = self.job
        kw['creationflags'] = kw.get('creationflags', 0) | 0x00000004   # CREATE_SUSPENDED
        p = subprocess.Popen(args, **kw)
        handle = wintypes.HANDLE(int(p._handle))
        joined = bool(k32.AssignProcessToJobObject(wintypes.HANDLE(job), handle))
        ctypes.WinDLL('ntdll').NtResumeProcess(handle)
        if not joined:
            say(f'경고: {name} 프로세스를 정리 그룹(Job Object)에 넣지 못했습니다. 실행기를 강제로 닫으면 '
                f'이 프로세스가 남을 수 있습니다 (PID {p.pid}). 평소처럼 Ctrl+C로 끝내면 정리됩니다.')
        self.procs.append((name, p))
        return p

    def exited(self):
        return next(((n, p.returncode) for n, p in self.procs if p.poll() is not None), None)

    def stop(self):
        for _, p in self.procs:
            if p.poll() is None:
                p.terminate()
        deadline = time.time() + 5
        for _, p in self.procs:
            try:
                p.wait(max(0.1, deadline - time.time()))
            except subprocess.TimeoutExpired:
                p.kill()


NO_PROXY = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def wait_http(url, children, timeout=90):
    end = time.time() + timeout
    while time.time() < end:
        gone = children.exited()
        if gone:
            fail(f'{gone[0]} 프로세스가 시작 중에 종료되었습니다 (코드 {gone[1]}).', '위쪽 터미널의 오류 메시지를 확인하세요.')
        try:
            # Loopback only: never through a system/corporate proxy (127.0.0.1 is not always in the bypass list).
            with NO_PROXY.open(url, timeout=2) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.4)
    return False


def main(argv=None):
    ap = argparse.ArgumentParser(description='서버실 생존기 3D 실행기')
    ap.add_argument('--no-browser', action='store_true', help='브라우저를 열지 않습니다')
    ap.add_argument('--no-install', action='store_true', help='Node 패키지를 자동 설치하지 않습니다')
    ap.add_argument('--check', action='store_true', help='환경만 점검하고 종료합니다')
    opts = ap.parse_args(argv)

    say('서버실 생존기 3D를 준비합니다.')
    check_python()
    if not GAME.is_dir():
        fail(f'게임 폴더를 찾지 못했습니다: {GAME}', '저장소 전체를 내려받았는지 확인하세요.')
    node, node_version = find_node()
    npm = find_npm()
    say(f'Python {sys.version.split()[0]} · Node.js {node_version} · 프로젝트 {ROOT}')
    ready = deps_ready()
    if opts.check:
        say('패키지: ' + ('설치됨' if ready else '설치 필요 (실행하면 자동 설치)'))
        return 0
    if not ready:
        if opts.no_install:
            fail('3D 화면 패키지가 설치되어 있지 않습니다.', f'cd "{GAME}"\nnpm{".cmd" if WINDOWS else ""} ci')
        install(npm)

    engine_port = pick_port(int(os.environ.get('SRS3D_ENGINE_PORT', 8765)))
    vite_port = pick_port(int(os.environ.get('SRS3D_VITE_PORT', 5173)), avoid=(engine_port,))
    if (engine_port, vite_port) != (8765, 5173):
        say(f'기본 포트를 다른 프로그램이 사용 중이라 엔진 {engine_port} · 화면 {vite_port} 포트를 씁니다 (다른 프로그램은 그대로 둡니다).')
    env = dict(os.environ, SRS3D_ENGINE_PORT=str(engine_port), PYTHONIOENCODING='utf-8', PYTHONUTF8='1')
    if vite_port != 5173 and 'SRS3D_VITE_CACHE' not in os.environ:
        # Another dev server (e.g. the player's own `npm run play`) may own the default dependency cache.
        env['SRS3D_VITE_CACHE'] = f'node_modules/.vite-{vite_port}'
    children = Children()
    atexit.register(children.stop)
    if not WINDOWS:
        signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))

    say('Python 게임 엔진 시작…')
    children.start('엔진', [sys.executable, '-m', 'engine.server', '--port', str(engine_port)], cwd=GAME, env=env)
    say('3D 화면(Vite) 시작…')
    children.start('3D 화면', [node, str(VITE), '--host', '127.0.0.1', '--port', str(vite_port), '--strictPort'], cwd=GAME, env=env)

    url = f'http://127.0.0.1:{vite_port}/'
    if not wait_http(f'http://127.0.0.1:{engine_port}/api/health', children):
        fail('게임 엔진이 90초 안에 준비되지 않았습니다.', '위쪽 터미널의 오류 메시지를 확인하세요.')
    if not wait_http(url, children):
        fail('3D 화면이 90초 안에 준비되지 않았습니다.', '위쪽 터미널의 오류 메시지를 확인하세요.')
    say('')
    say(f'준비 완료 → {url}')
    say('브라우저가 열리지 않으면 위 주소를 Chrome 또는 Edge에 붙여 넣으세요. 끝내려면 이 터미널에서 Ctrl+C.')
    if not opts.no_browser:
        webbrowser.open(url)
    try:
        while True:
            gone = children.exited()
            if gone:
                say(f'{gone[0]} 프로세스가 종료되었습니다 (코드 {gone[1]}). 남은 프로세스를 정리합니다.')
                return 1
            time.sleep(0.5)
    except KeyboardInterrupt:
        say('종료합니다. 이 실행기가 시작한 엔진과 3D 화면만 정리합니다.')
        return 0
    finally:
        children.stop()


if __name__ == '__main__':
    sys.exit(main())
