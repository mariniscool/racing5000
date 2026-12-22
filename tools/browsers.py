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
    windows('SetInformationJobObject', handle, 9, limits, len(limits))
    windows('AssignProcessToJobObject', handle, Handle(process))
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
            browser = subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                       encoding='utf-8', errors='replace', start_new_session=not WINDOWS)
            if WINDOWS:
                browser.job = job(browser._handle)
            self.running.add(browser)
        try:
            out, err = browser.communicate(timeout=timeout)
        finally:
            with self.lock:
                self.running.discard(browser)
                self.kill(browser)
                if WINDOWS:
                    windows('CloseHandle', browser.job)
            browser.wait()
        return subprocess.CompletedProcess(args, browser.returncode, out, err)

    def kill(self, browser):
        if WINDOWS:
            windows('TerminateJobObject', browser.job, 1)
        else:
            try:
                os.killpg(browser.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass

    def submit(self, *args, **options):
        future = super().submit(*args, **options)
        future.add_done_callback(lambda done: None if done.cancelled() or not done.exception() else self.stop(done.exception()))
        return future

    def stop(self, error=None):
        with self.lock:
            if self.stopped:
                return
            self.stopped, self.error = True, error
            for browser in self.running:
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
    script = """import sys, time
from browsers import Browsers
def fail():
    time.sleep(2)
    raise ValueError('on purpose')
try:
    with Browsers() as pool:
        first = pool.submit(pool.run, sys.argv[2:], 60)
        if sys.argv[1] == 'failure':
            pool.submit(fail)
        first.result()
except ValueError:
    print('failed first', flush=True)
    time.sleep(60)"""
    for end in ('kill', 'failure'):
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as work:
            life = Path(work) / 'life'
            run = subprocess.Popen([sys.executable, '-c', script, end, sys.executable, '-c', browser, page, str(life)],
                                   cwd=Path(__file__).parent, stdout=subprocess.PIPE, text=True)
            deadline = time.time() + 20
            while not (life.exists() and life.read_text()) and run.poll() is None and time.time() < deadline:
                time.sleep(.1)
            priority = life.read_text() if life.exists() else 'never started'
            # After a failure the script itself lives on, so only it can have stopped the browser.
            if end == 'kill':
                run.terminate()
                run.wait()
            else:
                time.sleep(3)
            life.unlink(missing_ok=True)
            time.sleep(1)
            left, alive = life.exists(), run.poll() is None
            run.kill()
            said = run.communicate()[0].strip()
            if priority != 'low' or left or alive != (end == 'failure') or said != ('failed first' if alive else ''):
                raise SystemExit(f'After a {end}: priority {priority}, browser {"left" if left else "gone"}, '
                                 f'script {"alive" if alive else "ended"}, said {said!r}')
    print('ok: lowest priority, and nothing left after a kill or a failure')


if __name__ == '__main__':
    check()
