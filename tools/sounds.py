"""Pack the recorded sounds into sounds.js: python3 tools/sounds.py <folder>

<folder> holds the recordings named in CLIPS, as downloaded from the pages
credited in README.md. Each clip is cut from its recording, levelled to the
same loudness and stored as mono MP3 in base64. An engine clip is first held
at one pitch, as a tape played at varying speed, so it loops cleanly and the
game knows its rpm. A looping clip ends on the point that best matches its
start and keeps `fade` seconds past its loop, which the game cross-fades into
the loop's start, plus a short margin either side for the MP3 decoder. A clip
that plays once has no fade; its `loop` is just its length.
Needs ffmpeg and numpy.
"""
import base64
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
MARGIN = .06
RATE = 32000
LOUDNESS = -20
MINI = '669622_5672786-hq.mp3'  # TheLittleCrow, Mini Cooper S 2019 contact recording, CC0; channel 1 is the engine block
SUPRA = '496171_1784475-hq.mp3'  # editboy23, import car revs on chassis dyno with turbo (a Toyota Supra, straight six), CC0
# The dyno's fans hiss above the engine and its microphone is thin below it.
REVS = 'highpass=f=35,lowpass=f=5000,lowpass=f=5000,bass=g=7:f=180'
# Waves and birds that come and go: what is soft in between is lifted.
EVEN = 'acompressor=threshold=0.01:ratio=3:attack=60:release=700:knee=6'
# name: (file, channel or None for a mono mix, start s, loop s, fade s, firing-frequency band (Hz) of an engine clip, ffmpeg filters)
CLIPS = {
    'engineIdle': (MINI, 1, .12, .8, .12, (24, 36), 'anull'),
    'engineLow': (SUPRA, None, 2.05, .5, .1, (98, 135), REVS),  # before it the dyno's hum is louder than the engine
    'engineMid': (SUPRA, None, 12.8, 4.5, .2, (150, 200), REVS),
    'engineUpper': (SUPRA, None, 19.9, 1.6, .2, (185, 265), REVS),
    'engineHigh': (SUPRA, None, 22.5, .9, .14, (255, 360), REVS),
    'engineTop': (SUPRA, None, 24.3, 1, .14, (350, 440), REVS),
    'skid': ('71739_995351-hq.mp3', None, 3.9, 5, .4, None, 'highpass=f=300,highpass=f=300'),
    'scrub': ('628044_3625175-hq.mp3', None, 8.8, 4, .15, None, 'highpass=f=350,highpass=f=350'),  # its low end is that car's own engine
    'puff': ('683096_6253486-hq.mp3', None, .5, 1.2, 0, None, 'highpass=f=40,highpass=f=40'),
    'rocket': ('146770_71257-hq.mp3', None, .1, 4, .15, None, 'highpass=f=30,highpass=f=30'),
    'bus': ('54909_71257-hq.mp3', None, 3, 4, .25, None, 'anull'),
    # What there is to hear beside the road (ambience.js).
    'waves': ('578524_5487341-hq.mp3', None, 94, 15, 2, None, 'highpass=f=60,' + EVEN),
    'falls': ('632107_11993891-hq.mp3', None, 69, 7, 1.2, None, 'highpass=f=60'),
    'rain': ('624645_12956617-hq.mp3', None, .2, 9, 1.2, None, 'highpass=f=60'),
    'birds': ('353311_199526-hq.mp3', None, 22, 14, 1.5, None, 'highpass=f=300,highpass=f=300,' + EVEN),
    'wind': ('402710_7791228-hq.mp3', None, 16, 10, 1.5, None, 'highpass=f=60'),
    'gale': ('84914_854782-hq.mp3', None, 22, 11, 1.5, None, 'highpass=f=60'),
    'cicadas': ('320113_3713344-hq.mp3', None, 23.5, 6, 1.2, None, 'highpass=f=1200'),
    'city': ('427841_4437257-hq.mp3', None, 81, 9, 1.5, None, 'highpass=f=60'),
    'crowd': ('784650_13161576-hq.mp3', None, 11, 11, 1.5, None, 'highpass=f=100'),
    'fireworks': ('367486_2254206-hq.mp3', None, 18, 10, 1, None, 'highpass=f=40'),
    'thunder': ('646912_10586310-hq.mp3', None, .9, 8.5, 0, None, 'highpass=f=35'),
    'gull': ('263786_1474204-hq.mp3', None, 0, .85, 0, None, 'highpass=f=400'),
    'bell': ('131348_1513948-hq.mp3', None, 0, 5, 0, None, 'highpass=f=100'),
    'horn': ('636075_3320549-hq.mp3', None, 0, 5.4, 0, None, 'highpass=f=50'),
    'whistle': ('71778_706955-hq.mp3', None, .3, 2.8, 0, None, 'highpass=f=100'),
    'cheer': ('221567_1282865-hq.mp3', None, 0, 7.8, 0, None, 'highpass=f=120'),
    'crash': ('592388_11537497-hq.mp3', None, 0, 2.1, 0, None, 'highpass=f=40'),
}


def firings(path):
    """Firings a turn of a four-stroke: half its cylinders."""
    return 2 if path.name == MINI else 3


def decode(path, channel, start, length, filters):
    # The filters come before the levelling, so what they remove doesn't count for loudness.
    mix = ['-ac', '1', '-af', filters] if channel is None else ['-af', f'pan=mono|c0=c{channel},{filters}']
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(max(0, start)), '-t', str(length), '-i', str(path), *mix,
                          '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def steady(x, band, span):
    """Track the firing frequency (the strongest peak in band) and resample so
    it holds still at its median over span (s). Return the signal, the map from
    input to output seconds and the frequency held."""
    n = int(max(.2, 6 / band[0]) * RATE)
    hop, size = RATE // 40, 16 * n
    freqs = np.fft.rfftfreq(size, 1 / RATE)
    lo, hi = np.searchsorted(freqs, band)
    times, peaks = [], []
    for i in range(0, len(x) - n, hop):
        level = np.log(np.abs(np.fft.rfft(x[i:i + n] * np.hanning(n), size)) + 1e-12)
        k = lo + int(np.argmax(level[lo:hi]))
        a, b, c = level[k - 1:k + 2]
        peaks.append((k + .5 * (a - c) / (a - 2 * b + c)) * RATE / size)
        times.append((i + n / 2) / RATE)
    peaks = np.median(np.lib.stride_tricks.sliding_window_view(np.pad(peaks, 2, mode='edge'), 5), axis=1)
    inside = peaks[(np.array(times) >= span[0]) & (np.array(times) <= span[1])]
    held = float(np.median(inside))
    print(f'  firing {inside.min():.1f}..{inside.max():.1f} Hz, held at {held:.1f}')
    # A sample played while the engine ran above `held` lasts longer once slowed to it.
    clock = np.cumsum(np.interp(np.arange(len(x)) / RATE, times, peaks) / held) / RATE
    out = np.interp(np.arange(int(clock[-1] * RATE)) / RATE, clock, x)
    return out, lambda t: float(np.interp(t, np.arange(len(x)) / RATE, clock)), held


def cleaned(x, cycle):
    """An engine recorded from across a room: each cycle (two turns) averaged with its
    neighbours, which keeps the engine and thins out the room, then driven a little
    for the bite that the distance took off."""
    x = (np.roll(x, cycle) + 2 * x + np.roll(x, -cycle)) / 4
    return np.tanh(1.6 * x / x.std()) + .25 * np.tanh(1.6 * x / x.std()) ** 2


def best_loop(x, start, loop, fade):
    """The loop length within 30 ms of `loop` whose end best continues into its start."""
    head = x[start:start + max(fade, RATE // 100)]
    def match(n):
        tail = x[start + n:start + n + len(head)]
        return np.dot(head, tail) / np.sqrt(np.dot(head, head) * np.dot(tail, tail) + 1e-12)
    return max(range(loop - RATE * 3 // 100, loop + RATE * 3 // 100), key=match)


def clip(path, channel, start, loop, fade, band, filters):
    """Return the clip's MP3 bytes and its fields for sounds.js."""
    pad = .4 if band else MARGIN
    x = decode(path, channel, start - pad, loop + fade + 2 * pad, filters)
    first = min(pad, start)
    to_out = lambda t: t
    fields = {}
    if band:
        x, to_out, held = steady(x, band, (first, first + loop + fade))
        fields['rpm'] = round(60 * held / firings(path))
        if channel is None:
            x = cleaned(x, round(2 * firings(path) / held * RATE))
    a = round(to_out(first) * RATE)
    n = round((to_out(first + loop) - to_out(first)) * RATE)
    f = round((to_out(first + loop + fade) - to_out(first + loop)) * RATE)
    if fade:
        n = best_loop(x, a, n, f)
    body = x[a:a + n + f]
    x = x * 10 ** ((LOUDNESS - 10 * np.log10(np.mean(body ** 2))) / 20)
    # A bang is far louder than its average: as loud as fits, then.
    x = x * min(1, .89 / np.abs(x).max())
    m = round(MARGIN * RATE)
    cut = x[max(0, a - m):a + n + f + m]
    print(f'{path.name} {start}s: loop {n / RATE:.3f}s, peak {20 * np.log10(np.abs(cut).max()):.1f} dBFS', fields)
    mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-',
                          '-af', 'highpass=f=20', '-c:a', 'libmp3lame', '-b:a', '64k' if fade >= 1 else '96k', '-f', 'mp3', '-'],
                         input=cut.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return mp3, {'from': round(min(a, m) / RATE, 4), 'loop': round(n / RATE, 4), 'fade': round(f / RATE, 4), **fields}


def check(name, mp3, fields, band, turn):
    """Decode the clip again, loop it as recording() does and check the seam
    and, for an engine, that the pitch holds."""
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'mp3', '-i', '-', '-f', 'f32le', '-'], input=mp3,
                                     capture_output=True, check=True).stdout, np.float32).astype(float)
    a, n, f = (round(fields[k] * RATE) for k in ('from', 'loop', 'fade'))
    y = x[a:a + n].copy()
    up = np.arange(f) / max(f, 1)
    up, down = (np.sqrt(up), np.sqrt(1 - up)) if fields['fade'] >= 1 else (up, 1 - up)
    y[:f] = x[a:a + f] * up + x[a + n:a + n + f] * down
    loop = np.tile(y, 3)
    step = np.abs(np.diff(loop))
    assert not f or step[n - 1] < np.percentile(step, 99.9), f'{name}: click at the seam'
    if band:
        held = steady(loop, band, (0, len(loop) / RATE))[2]
        assert abs(held * 60 / turn / fields['rpm'] - 1) < .01, f'{name}: pitch moved'


def main():
    folder = Path(sys.argv[1])
    lines = ['// Recorded sounds, generated by tools/sounds.py from the recordings credited',
             '// in README.md. Don\'t edit by hand. A looping clip holds its loop plus',
             '// `fade` seconds, which recording() cross-fades into the loop\'s start; an',
             '// engine clip also holds the rpm it was recorded at. A clip without fade plays once.',
             'const recordings={']
    for name, (file, *rest) in CLIPS.items():
        mp3, fields = clip(folder / file, *rest)
        check(name, mp3, fields, rest[-2], firings(folder / file))
        meta = ','.join(f'{k}:{v}' for k, v in fields.items())
        lines.append(f" {name}:{{{meta},mp3:'{base64.b64encode(mp3).decode()}'}},")
    lines.append('};')
    lines.append(r"""// Decode a clip; a loop gets its last `fade` seconds cross-faded into its start.
function recording(a,r,ready){
 const text=atob(r.mp3),bytes=new Uint8Array(text.length);for(let i=0;i<bytes.length;i++)bytes[i]=text.charCodeAt(i);
 a.decodeAudioData(bytes.buffer).then(b=>{
  const rate=b.sampleRate,n=Math.round(r.loop*rate),f=Math.round(r.fade*rate),from=Math.round(r.from*rate);
  const out=a.createBuffer(1,n,rate),x=b.getChannelData(0),y=out.getChannelData(0);
  y.set(x.subarray(from,from+n));
  // Noise, as of rain or wind, dips halfway unless its power adds up to one.
  const power=r.fade>=1?.5:1;
  for(let i=0;i<f;i++)y[i]=x[from+i]*(i/f)**power+x[from+n+i]*(1-i/f)**power;
  ready(out)
 },()=>{})
}""")
    (ROOT / 'sounds.js').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print('sounds.js:', (ROOT / 'sounds.js').stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
