"""Make drift-picture.js: the photo of a drift behind the lesson before the first ride.

    python3 tools/drift-picture.py [chromium-based-browser]

Drives into a bend of Light City on HIGH and takes it from beside the car. Run it again
when the place or the coupé changes.
"""
import shutil
import sys

import shots
from browsers import Browsers

TAKE = r"""<script>addEventListener('load',()=>{
let eye=null;const own=camera.updateProjectionMatrix.bind(camera);
camera.updateProjectionMatrix=()=>{if(eye)eye();own()};
muted=true;reset();change('ready');toggle();run.s=5760;run.speed=58;keys.KeyW=true;
for(let i=0;!(run.ready&&run.hold>.8);i++){
 if(i>2000||mode!=='drive')throw Error('No drift: '+mode+' at '+run.s);
 const k=turn(run.s),into=abs(k)>.1&&run.offset*Math.sign(k)<half(run.s)-4;
 keys.Space=abs(k)>.12;keys.KeyD=into&&k>0;keys.KeyA=into&&k<0;step(.01);if(run.drifting&&i%3===0)draw()
}
// Paused there is no blur of speed at the edges.
const s=run.s,l=run.offset,side=Math.sign(turn(s));mode='pause';
eye=()=>{camera.position.copy(at(s-6.2,l+side*1.3,1.1));camera.lookAt(at(s+3,l+side*2.6,1.15));camera.fov=60};
draw();draw();
const photo=renderer.domElement.toDataURL('image/webp',.82);
mode='ready';document.body.textContent=JSON.stringify([photo])
})</script>"""


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else next(
        (p for p in ('chromium', 'google-chrome', 'microsoft-edge') if shutil.which(p)), None)
    if not path:
        raise SystemExit('Pass the path to a Chromium-based browser.')
    page = (shots.ROOT / 'index.html').read_text(encoding='utf-8')
    prelude = shots.PRELUDE.replace('innerWidth=1280;innerHeight=720', 'innerWidth=1600;innerHeight=900')
    page = page.replace('<head>', '<head>' + prelude % (shots.ROOT.as_uri(), 2), 1)
    with Browsers() as pool:
        photo = shots.load(lambda options: pool.run([path, *options], 600), page.replace('</body>', TAKE + '</body>', 1), '?lang')[0]
    file = shots.ROOT / 'drift-picture.js'
    file.write_text("// A drift through Light City, made by tools/drift-picture.py. Don't edit by hand.\n"
                    f"const driftPicture='{photo}';\n", encoding='utf-8')
    print(file.name, file.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
