"""Make map-pictures.js: what the maps look like, for the choice of a map (maps.js).

    python3 tools/map-pictures.py [chromium-based-browser]

Draws each map at one place large, and each of its areas small, on HIGH. Run it again when
such a place or its light changes.
"""
import json
import shutil
import sys

import shots
from browsers import Browsers

# The metres of the large picture, and of one in each of its `sectors`, in their order.
PLACES = {'sunset': (4640, [450, 1590, 3510, 5720, 8570]),
          'tokyo': (290, [304, 1940, 4090, 5848, 8010]),
          'sunrise': (5250, [1060, 2420, 4698, 7650, 8820]),
          'sky': (1180, [40, 2060, 3060, 5350, 7040, 8900])}
TAKE = r"""<script>addEventListener('load',()=>{
const take=(s,w,h,q)=>{
 document.body.dataset.state=mode='drive';run.s=s;run.speed=52;run.time=run.s/60;
 draw();
 return texture(w,h,g=>{g.imageSmoothingQuality='high';g.drawImage(renderer.domElement,0,0,w,h)}).source.data.toDataURL('image/webp',q)
};
const [large,areas]=%s,made=[take(large,1120,630,.84),...areas.map(s=>take(s,256,144,.8))];
mode='ready';document.body.textContent=JSON.stringify(made)
})</script>"""


def take(browser, name):
    page = (shots.ROOT / 'index.html').read_text(encoding='utf-8')
    page = page.replace('<head>', '<head>' + shots.PRELUDE % (shots.ROOT.as_uri(), 2), 1)
    return shots.load(browser, page.replace('</body>', TAKE % json.dumps(PLACES[name]) + '</body>', 1), '?world=' + name)


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else next(
        (p for p in ('chromium', 'google-chrome', 'microsoft-edge') if shutil.which(p)), None)
    if not path:
        raise SystemExit('Pass the path to a Chromium-based browser.')
    with Browsers() as pool:
        made = list(pool.map(lambda name: take(lambda options: pool.run([path, *options], 600), name), PLACES))
    lines = ['// What the maps look like, the large picture first and then its areas, made by',
             '// tools/map-pictures.py. Don\'t edit by hand.',
             'const mapPictures={', *(f'{name}:{json.dumps(data)},' for name, data in zip(PLACES, made)), '};']
    file = shots.ROOT / 'map-pictures.js'
    file.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(file.name, file.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
