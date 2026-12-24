"""Make cup-pictures.js: what the rounds of the cups (cups.js) look like, for their cards.

    python3 tools/cup-pictures.py [chromium-based-browser]

Draws each road in each light at one place, on HIGH. Run it again when such a place or
light changes.
"""
from pathlib import Path
import json
import shutil
import sys

import shots
from browsers import Browsers

# The name of a picture, as `picture` in cups.js, and the metres where it is taken.
PLACES = {'sunrise': 5250, 'sunrise-evening': 1780, 'sunrise-dawn': 110,
          'sunset': 900, 'sunset-day': 3860, 'sunset-rain': 5900,
          # Its letters show, so they have to be turned as in a mirrored round.
          'sunset-rain-mirrored': 5900}
LIGHT = "<script>{const {about,...look}=cups.looks[%s][%s];Object.assign(worlds[%s],look,{mirrored:%s})}</script>"
TAKE = r"""<script>{
document.body.dataset.state=mode='drive';run.s=%d;run.speed=52;run.time=run.s/60;
for(let i=0;i<3;i++)draw();
const small=texture(480,270,g=>{g.imageSmoothingQuality='high';g.drawImage(renderer.domElement,0,0,480,270)}).source.data.toDataURL('image/webp',.82);
mode='ready';document.body.textContent=JSON.stringify([small])
}</script>"""


def take(browser, name):
    road, look, mirrored = (name.split('-') + ['', ''])[:3]
    page = (shots.ROOT / 'index.html').read_text(encoding='utf-8')
    page = page.replace('<head>', '<head>' + shots.PRELUDE % (shots.ROOT.as_uri(), 2), 1)
    if look:
        loads = '<script src="cups.js"></script>'
        page = page.replace(loads, loads + LIGHT % tuple(map(json.dumps, (road, look, road, bool(mirrored)))), 1)
    return shots.load(browser, page.replace('</body>', TAKE % PLACES[name] + '</body>', 1), '?world=' + road)[0]


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else next(
        (p for p in ('chromium', 'google-chrome', 'microsoft-edge') if shutil.which(p)), None)
    if not path:
        raise SystemExit('Pass the path to a Chromium-based browser.')
    with Browsers() as pool:
        made = list(pool.map(lambda name: take(lambda options: pool.run([path, *options], 600), name), PLACES))
    lines = ['// What the rounds of the cups look like, made by tools/cup-pictures.py. Don\'t edit by hand.',
             'const cupPictures={', *(f"'{name}':'{data}'," for name, data in zip(PLACES, made)), '};']
    file = shots.ROOT / 'cup-pictures.js'
    file.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(file.name, file.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
