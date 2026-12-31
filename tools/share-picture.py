"""Make share.jpg: the picture that a chat shows with a link to the game (og:image in index.html).

    python3 tools/share-picture.py [chromium-based-browser]

A ride past the balloons of Sunset Pass, on HIGH, against the ghost of that same ride. Run it
again when the place, the coupé or the ghost changes. WhatsApp leaves out what is over 300 KB.
"""
from base64 import b64decode
import shutil
import sys

import shots
from browsers import Browsers

TAKE = r"""<script>addEventListener('load',async()=>{
let eye=null;const own=camera.updateProjectionMatrix.bind(camera);
camera.updateProjectionMatrix=()=>{if(eye)eye();own()};
const drive=to=>{
 reset();change('ready');toggle();let held=0;
 for(let i=0;i<30000&&mode==='drive'&&run.s<to;i++){
  const k=turn(run.s),cross=traffic.crossS();held=abs(k)>.1?held+.01:0;
  Object.assign(keys,{KeyW:true,KeyD:k>.1,KeyA:k<-.1,Space:held>0&&held<.75});
  if(cross>run.s&&cross-run.s<130){keys.KeyA=run.offset>-3;keys.KeyD=false}
  step(.01)
 }
};
muted=true;drive(total);if(mode!=='finish')throw Error('The ride ended in '+mode+' at '+run.s);
challenge.enter(challenge.link({tape:replay.tape,time:run.time},'BEAT ME'));if(!challenge.line)throw Error('No ghost');
challenge.line.look.paint=shop.paint.find(p=>p.id==='mint');await document.fonts.load('900 9px Pass');ghost.meet();
// The ghost just ahead, and paused there is no blur of speed at the edges.
drive(1028);run.offset=4;run.time+=.088;mode='pause';const {s}=run;
eye=()=>{camera.position.copy(at(s-7.2,.2,1.35));camera.lookAt(at(s+12,1,1.9));camera.fov=52};
draw();draw();
const picture=document.createElement('canvas');picture.width=1200;picture.height=630;const c=picture.getContext('2d');
c.imageSmoothingQuality='high';c.drawImage(renderer.domElement,0,0,1200,630);
// The name as the game writes it: three stripes and letters that lean 11 degrees.
const dark=c.createLinearGradient(0,0,620,250);dark.addColorStop(0,'#170c26d0');dark.addColorStop(1,'#170c2600');c.fillStyle=dark;c.fillRect(0,0,1200,630);
[[0,14,'#9a70ec'],[26,24,'#f0609a'],[62,38,'#ffa564']].forEach(([x,w,colour])=>{c.fillStyle=colour;c.setTransform(1,0,-.44,1,104+x,56);c.fillRect(0,0,w*.9,78)});
c.setTransform(1,0,0,1,0,0);c.fillStyle='#fff6e8';c.font='italic 900 104px Pass';c.fillText('SORA',182,134);c.font='italic 900 50px Pass';c.fillText('RACE A FRIEND',62,206);
const photo=picture.toDataURL('image/jpeg',.86);
mode='ready';document.body.textContent=JSON.stringify([photo])
})</script>"""


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else next(
        (p for p in ('chromium', 'google-chrome', 'microsoft-edge') if shutil.which(p)), None)
    if not path:
        raise SystemExit('Pass the path to a Chromium-based browser.')
    page = (shots.ROOT / 'index.html').read_text(encoding='utf-8')
    prelude = shots.PRELUDE.replace('innerWidth=1280;innerHeight=720', 'innerWidth=2400;innerHeight=1260')
    page = page.replace('<head>', '<head>' + prelude % (shots.ROOT.as_uri(), 2), 1)
    with Browsers() as pool:
        photo = shots.load(lambda options: pool.run([path, *options], 600), page.replace('</body>', TAKE + '</body>', 1), '?lang')[0]
    file = shots.ROOT / 'share.jpg'
    file.write_bytes(b64decode(photo.split(',')[1]))
    print(file.name, file.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
