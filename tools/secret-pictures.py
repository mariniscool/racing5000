"""Make secret-pictures.js: what the secret places (secrets.js) look like, for the list of them.

    python3 tools/secret-pictures.py [chromium-based-browser]

Draws each place once, on HIGH. Run it again when a place changes.
"""
from pathlib import Path
import json
import shutil
import sys

import shots
from browsers import Browsers

# The road of a place, and how many metres into its hall the picture is taken.
PLACES = {'crystal': ('sunset', 105), 'station': ('sunset', 75), 'ice': ('sunset', 27),
          'mushrooms': ('sunrise', 45), 'tomb': ('sunrise', 105), 'sea': ('sunrise', 105),
          'platform': ('tokyo', 45), 'pond': ('tokyo', 70), 'parking': ('tokyo', 44),
          'stars': ('sky', 12), 'wishes': ('sky', 40), 'garden': ('sky', 74)}
TAKE = r"""<script>addEventListener('load',()=>{
secrets.build();const p=secrets.places.find(p=>p.id===%s);take(p);
document.body.dataset.state=mode='drive';run.s=p.start+%d;run.speed=52;run.time=5;run.offset=1;run.follow=.73;
draw();
const small=texture(400,225,g=>{g.imageSmoothingQuality='high';g.drawImage(renderer.domElement,0,0,400,225)}).source.data.toDataURL('image/webp',.82);
mode='ready';document.body.textContent=JSON.stringify([small])
})</script>"""


def take(browser, name):
    road, metres = PLACES[name]
    page = (shots.ROOT / 'index.html').read_text(encoding='utf-8')
    page = page.replace('<head>', '<head>' + shots.PRELUDE.replace('1280','640').replace('720','360') % (shots.ROOT.as_uri(), 2), 1)
    return shots.load(browser, page.replace('</body>', TAKE % (json.dumps(name), metres) + '</body>', 1), '?world=' + road)[0]


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else next(
        (p for p in ('chromium', 'google-chrome', 'microsoft-edge') if shutil.which(p)), None)
    if not path:
        raise SystemExit('Pass the path to a Chromium-based browser.')
    with Browsers() as pool:
        made = list(pool.map(lambda name: take(lambda options: pool.run([path, *options], 600), name), PLACES))
    lines = ['// What the secret places look like, made by tools/secret-pictures.py. Don\'t edit by hand.',
             'const secretPictures={', *(f"{name}:'{data}'," for name, data in zip(PLACES, made)), '};']
    file = shots.ROOT / 'secret-pictures.js'
    file.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(file.name, file.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
