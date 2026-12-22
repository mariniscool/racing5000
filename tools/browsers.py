"""Headless browsers for the tests and tools/shots.py that leave a computer usable.

A headless browser draws the game on the processor, and a dozen at once froze a
gaming PC. So only two run at a time, at the lowest priority. On a machine
nobody is using, SORA_JOBS=4 runs four. However a run ends (done, failed,
Ctrl+C or killed), its browsers stop with it. Only kill -9 on Linux or macOS
can leave some behind.

    python3 tools/browsers.py    checks that, with small Python processes instead of browsers
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import os
import signal
import struct
import subprocess
import sys
import tempfile
import threading
import time

WINDOWS = os.name == 'nt'


def job_limits():
    """JOBOBJECT_EXTENDED_LIMIT_INFORMATION for 64-bit Windows: KILL_ON_JOB_CLOSE and PRIORITY_CLASS, idle."""
    return struct.pack('@qqINNINII6Q4N', 0, 0, 0x2000 | 0x20, 0, 0, 0, 0, 0x40, 0, *[0] * 10)


def join_job():
    """Put this process and all it starts in a Windows job: at idle priority,
    which Chrome's own processes can't raise, and ended when this one ends."""
    import ctypes
    from ctypes import wintypes
    kernel = ctypes.WinDLL('kernel32', use_last_error=True)
    limits = job_limits()

    def call(name, result, types, *values):
        function = getattr(kernel, name)
        function.restype, function.argtypes = result, types
        value = function(*values)
        # Better no tests than tests that take over the computer.
        if not value:
            raise ctypes.WinError(ctypes.get_last_error())
        return value
    # Never closed: Windows closes it when this process ends, however it ends.
    job = call('CreateJobObjectW', wintypes.HANDLE, [wintypes.LPVOID, wintypes.LPCWSTR], None, None)
    call('SetInformationJobObject', wintypes.BOOL,
         [wintypes.HANDLE, ctypes.c_int, wintypes.LPVOID, wintypes.DWORD], job, 9, limits, len(limits))
    call('AssignProcessToJobObject', wintypes.BOOL, [wintypes.HANDLE, wintypes.HANDLE],
         job, wintypes.HANDLE(-1))


class Browsers(ThreadPoolExecutor):
    """`with Browsers() as pool`: work that runs browsers with pool.run(args, timeout), a few at a time."""

    def __init__(self):
        super().__init__(max(1, int(os.environ.get('SORA_JOBS') or 2)))
        self.running, self.lock, self.stopped = set(), threading.Lock(), False
        if WINDOWS:
            join_job()
            # Python for Windows doesn't notice Ctrl+C while it waits for a thread.
            signal.signal(signal.SIGINT, signal.SIG_DFL)
        else:
            os.nice(19)
            for number in (signal.SIGTERM, signal.SIGHUP):
                signal.signal(number, lambda number, frame: sys.exit(128 + number))

    def run(self, args, timeout):
        """subprocess.run for a browser, with the processes it starts itself."""
        with self.lock:
            if self.stopped:
                raise RuntimeError('Stopped')
            browser = subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                       encoding='utf-8', errors='replace', start_new_session=not WINDOWS)
            self.running.add(browser)
        try:
            out, err = browser.communicate(timeout=timeout)
        finally:
            self.kill(browser)
            browser.wait()
            self.running.discard(browser)
        return subprocess.CompletedProcess(args, browser.returncode, out, err)

    def kill(self, browser):
        if WINDOWS:
            browser.kill()
        else:
            try:
                os.killpg(browser.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass

    def __exit__(self, kind, *error):
        if kind:
            self.shutdown(wait=False, cancel_futures=True)
            with self.lock:
                self.stopped = True
                for browser in list(self.running):
                    self.kill(browser)
        return super().__exit__(kind, *error)


def check():
    """A killed run has to take along what its browser started, all at the lowest priority."""
    # Stands in for a page: tries to raise its priority and keeps writing what it got.
    page = """import ctypes, os, sys, time
while True:
    if os.name == 'nt':
        kernel, me = ctypes.windll.kernel32, ctypes.c_void_p(-1)
        kernel.SetPriorityClass(me, 0x8000)
        low = kernel.GetPriorityClass(me) == 0x40
    else:
        low = os.nice(0) == 19
    with open(sys.argv[1], 'w') as file:
        file.write('low' if low else 'too high')
    time.sleep(.1)"""
    browser = 'import subprocess, sys; subprocess.run([sys.executable, "-c", *sys.argv[1:]])'
    script = """import sys
from browsers import Browsers
with Browsers() as pool:
    pool.submit(pool.run, sys.argv[1:], 60).result()"""
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as work:
        life = Path(work) / 'life'
        run = subprocess.Popen([sys.executable, '-c', script, sys.executable, '-c', browser, page, str(life)],
                               cwd=Path(__file__).parent)
        deadline = time.time() + 20
        while not (life.exists() and life.read_text()) and run.poll() is None and time.time() < deadline:
            time.sleep(.1)
        priority = life.read_text() if life.exists() else 'never started'
        run.terminate()
        run.wait()
        time.sleep(1)
        life.unlink(missing_ok=True)
        time.sleep(1)
        if priority != 'low' or life.exists():
            raise SystemExit(f'Priority: {priority}. ' + ('Still running after the kill' if life.exists() else 'Stopped'))
    print('ok: lowest priority, and nothing left after a kill')


if __name__ == '__main__':
    check()
