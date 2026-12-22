"""Headless browsers for the tests and tools/shots.py that leave a computer usable.

A headless browser draws the game on the processor, and a dozen at once froze a
gaming PC. So only two run at a time, at the lowest priority. SORA_JOBS=4 runs
four, for a cloud container; Windows never gets more than two, nor two scripts
at once. When a run fails, is stopped with Ctrl+C or is killed, its browsers
stop with it. Only kill -9 on Linux or macOS can leave some behind.

    python3 tools/browsers.py    checks that, with small Python processes instead of browsers
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import contextlib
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


def windows(name, *values):
    """Call a function of kernel32 with handles, numbers, text or bytes. Fails on 0: better no tests than tests that take over the computer."""
    import ctypes
    function = getattr(ctypes.WinDLL('kernel32', use_last_error=True), name)
    function.restype = ctypes.c_void_p if name.startswith('Create') else ctypes.c_int
    ctypes.set_last_error(0)
    result = function(*(ctypes.c_void_p(v) if isinstance(v, Handle) else v for v in values))
    if not result:
        raise ctypes.WinError(ctypes.get_last_error())
    return Handle(result), ctypes.get_last_error()


class Handle(int):
    """A Windows handle, which is as wide as a pointer."""


def job(process, name=None):
    """Put a process and all it starts in a Windows job: at idle priority, which Chrome's
    own processes can't raise, and ended when the job's last handle closes."""
    limits = job_limits()
    handle, error = windows('CreateJobObjectW', None, name)
    if error == 183:  # ERROR_ALREADY_EXISTS
        raise SystemExit('Another script is running browsers. Wait for it: one at a time keeps this computer usable.')
    try:
        windows('SetInformationJobObject', handle, 9, limits, len(limits))
        windows('AssignProcessToJobObject', handle, Handle(process))
    except OSError:
        windows('CloseHandle', handle)
        raise
    return handle


class Browsers(ThreadPoolExecutor):
    """`with Browsers() as pool`: work that runs browsers with pool.run(args, timeout), a few at a time.
    The first failure stops the rest."""

    def __init__(self):
        jobs = max(1, int(os.environ.get('SORA_JOBS') or 2))
        super().__init__(min(jobs, 2) if WINDOWS else jobs)
        self.running, self.lock, self.stopped, self.error = set(), threading.Lock(), False, None
        if WINDOWS:
            # This process itself (-1), by a name only one script can have. Windows
            # closes the job when the process ends, however it ends.
            job(-1, 'sora-browsers')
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
            browser = self.start(args)
            self.running.add(browser)
        try:
            out, err = browser.communicate(timeout=timeout)
        finally:
            with self.lock:
                self.kill(browser)
            browser.wait()
        return subprocess.CompletedProcess(args, browser.returncode, out, err)

    def start(self, args):
        browser = subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                   encoding='utf-8', errors='replace', start_new_session=not WINDOWS,
                                   creationflags=0x4 if WINDOWS else 0)  # CREATE_SUSPENDED
        if WINDOWS:
            # It runs only once it has a job of its own, so that job holds all it starts.
            import ctypes
            try:
                browser.job = job(browser._handle)
                if ctypes.WinDLL('ntdll').NtResumeProcess(ctypes.c_void_p(browser._handle)):
                    raise OSError('Windows could not start the browser')
            except BaseException:
                browser.kill()
                raise
        return browser

    def kill(self, browser):
        """End a browser and all it started, once. Call it with the lock held."""
        if browser not in self.running:
            return
        self.running.remove(browser)
        if WINDOWS:
            windows('CloseHandle', browser.job)  # The job's only handle, so Windows ends all in it.
        else:
            with contextlib.suppress(ProcessLookupError):
                os.killpg(browser.pid, signal.SIGKILL)

    def submit(self, function, *args, **options):
        def task():
            try:
                return function(*args, **options)
            except BaseException as error:
                self.stop(error)
                raise
        return super().submit(task)

    def stop(self, error=None):
        with self.lock:
            if self.stopped:
                return
            self.stopped, self.error = True, error
            for browser in list(self.running):
                self.kill(browser)
        self.shutdown(wait=False, cancel_futures=True)

    def __exit__(self, kind, *error):
        if kind:
            self.stop()
        super().__exit__(kind, *error)
        # What went wrong first, not what stopping the rest led to.
        if self.error:
            raise self.error


def check():
    """What a browser started has to stop when its script is killed or another
    one of its tasks fails, and can't raise its priority."""
    # Stands in for a page: keeps writing the priority it gets.
    page = """import ctypes, os, sys, time
for _ in range(600):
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
    script = """import os, sys, time
from browsers import Browsers
def fail():
    while not os.path.exists(sys.argv[2]):
        time.sleep(.1)
    raise ValueError('on purpose')
try:
    with Browsers() as pool:
        first = pool.submit(pool.run, sys.argv[3:], 60)
        if sys.argv[1] == 'failure':
            pool.submit(fail)
        first.result()
except ValueError:
    print('failed first', flush=True)
    time.sleep(60)"""
    for end in ('kill', 'failure'):
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as work:
            life, now = Path(work) / 'life', Path(work) / 'now'
            run = subprocess.Popen([sys.executable, '-c', script, end, str(now), sys.executable, '-c', browser, page, str(life)],
                                   cwd=Path(__file__).parent, env={**os.environ, 'SORA_JOBS': '2'},
                                   stdout=subprocess.PIPE, text=True)
            deadline = time.time() + 20
            while not (life.exists() and life.read_text()) and run.poll() is None and time.time() < deadline:
                time.sleep(.1)
            priority = life.read_text() if life.exists() else 'never started'
            # After a failure the script itself lives on, so only it can have stopped the browser.
            if end == 'kill':
                run.terminate()
                run.wait()
            else:
                now.touch()
            left, deadline = True, time.time() + 20
            while left and time.time() < deadline:
                # Windows can't delete a file while the page writes it.
                with contextlib.suppress(PermissionError):
                    life.unlink(missing_ok=True)
                time.sleep(1)
                left = life.exists()
            said = '' if left else run.stdout.readline().strip()
            alive = run.poll() is None
            run.kill()
            run.communicate()
            if priority != 'low' or left or alive != (end == 'failure') or said != ('failed first' if alive else ''):
                raise SystemExit(f'After a {end}: priority {priority}, browser {"left" if left else "gone"}, '
                                 f'script {"alive" if alive else "ended"}, said {said!r}')
    print('ok: lowest priority, and nothing left after a kill or a failure')


if __name__ == '__main__':
    check()
