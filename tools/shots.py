"""Compare what the game draws with an earlier version.

    python3 tools/shots.py                       this working tree against origin/main
    python3 tools/shots.py --base HEAD --same    fail if anything at all looks different
    python3 tools/shots.py --route "?world=azure" --level HIGH

Draws both versions at fixed places on LOW, MEDIUM and HIGH, compares every
pixel and counts the draw calls and triangles of the whole frame. Writes to
shots/ (ignored by git): before/ and after/ with every image, a sheet per route
and level (before, after, changed pixels in pink) and report.md for the pull
request. The images hold the 3D view, not the HUD on top of it.

Needs only Python, git and a Chromium-based browser. It loads the scripts
themselves, so no build is needed. Both versions are drawn on this computer in
software, so images from different computers can't be compared with each other,
and it says nothing about frame rate. Two browsers at a time; SORA_JOBS sets
another number (browsers.py).
"""
from base64 import b64decode
from pathlib import Path
import argparse
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile

from browsers import Browsers

ROOT = Path(__file__).resolve().parent.parent
LEVELS = ['LOW', 'MEDIUM', 'HIGH']
# Metres along the route. A route that isn't listed gets ten even places.
PLACES = {
    '?world=tokyo': [0, 250, 290, 316, 780, 1420, 1920, 2370, 2920, 3320, 3650, 4130, 4720, 5100, 5540, 5848, 6180, 6630, 7100, 7500, 7840, 8230, 8940, 9160],
    '?lang': [0, 420, 900, 1580, 1900, 2560, 3420, 3680, 3860, 4180, 4420, 4800, 5360, 5900, 6500, 7060, 7600, 7820, 8300, 8740],
    '?world=sunrise': [0, 110, 230, 330, 740, 1060, 1300, 1600, 1780, 1900, 2080, 2240, 2420, 2610, 2980, 3290, 3560, 3790, 4300, 4700, 4930, 5040, 5250, 5640, 5880, 6250, 6530, 6900, 7060, 7560, 7900, 8506, 8760, 8960],
    '?world=sky': [0, 90, 300, 640, 960, 1180, 1520, 1860, 2060, 2330, 2560, 2900, 3190, 3460, 3800, 4090, 4400, 4720, 4900, 5150, 5620, 6060, 6340, 6720, 7080, 7480, 7900, 8180, 8420, 8700, 8950],
}
# The car and its effects in action, on this route only.
MOMENTS = '?lang'
# The limits per frame on MEDIUM: draw calls and triangles.
BUDGET = (350, 800_000)

# Runs before the game: the same view, settings and dice on every load, and no
# work outside the shots.
PRELUDE = """<base href="%s/"><script>{
innerWidth=1280;innerHeight=720;devicePixelRatio=1;
const dice=seed=>()=>(seed=seed*16807%%2147483647)/2147483647;Math.random=dice(1);window.threeDice=dice(2);
requestAnimationFrame=requestIdleCallback=()=>0;
localStorage.setItem('sora-quality',%d);localStorage.setItem('sora-motion',1); // a setting of older versions
localStorage.setItem('sora-career','{"done":["sky"]}'); // every road is open
}</script>"""

SHOOT = r"""<script>addEventListener('load',()=>{ // when the textures are there
const shots=[],places=%s,moments=%s;
const shoot=name=>{
 // The first frame at a place can rebuild the car's reflections once. Count the
 // next one, with every pass of the frame and not only the last.
 draw();renderer.info.autoReset=false;renderer.info.reset();draw();
 const {calls,triangles}=renderer.info.render;
 if(renderer.getContext().getError())throw Error('WebGL error at '+name);
 return {name,calls,triangles,png:renderer.domElement.toDataURL().split(',')[1]}
};
const start=()=>{reset();change('ready');toggle()};
const drive=()=>{
 const k=turn(run.s);
 keys.KeyW=true;keys.KeyS=false;keys.KeyD=k>.1;keys.KeyA=k<-.1;
 // Past a walker on the left. They once stepped in front of a fast car: then brake.
 const cross=traffic.crossS();
 if(cross===null)return step(.01);
 if(traffic.calm)keys.KeyW=!(keys.KeyS=!traffic.calm());
 else if(cross>run.s&&cross-run.s<130){keys.KeyA=run.offset>-3;keys.KeyD=false}
 step(.01)
};
muted=true;
for(const s of places||Array.from({length:10},(_,i)=>Math.round(total*(i+.5)/10))){
 // The start as a player finds it; elsewhere the last 45 m at speed settle the
 // car, the camera and the traffic. Place and clock are exact, so a change to
 // the driving doesn't move the camera or the sky.
 if(s){
  start();run.s=s-45;run.speed=45;run.time=s/50;
  for(let i=0;i<2000&&run.s<s&&mode==='drive';i++)drive();
  if(run.s<s||mode!=='drive')throw Error('No clear drive to '+s+' m: '+mode+' at '+run.s);
  run.s=s;run.time=s/50+2
 }
 shots.push(shoot(String(s).padStart(5,'0')+' m'))
}
if(moments){
 const wanted=[
  ['drift',()=>run.drifting&&run.charge>.6],
  ['nitro',()=>run.boost>0&&nitroPull>.6],
  ['jump',()=>run.air&&run.airTime>.6],
  ['traffic',()=>traffic.flow().some(c=>!c.bus&&c.s-run.s>6&&c.s-run.s<16)],
  ['walker',()=>traffic.crossS()!==null&&traffic.crossS()-run.s<18],
  ['bus ride',()=>traffic.bus()?.ride>1]
 ],taken={};
 start();
 for(let i=0,held=0;i<26000&&mode==='drive';i++){
  held=abs(turn(run.s))>.1?held+.01:0;keys.Space=held>0&&held<.75;
  drive();
  for(const [name,now] of wanted)if(!taken[name]&&now())taken[name]=shoot(name)
 }
 const missed=wanted.filter(([name])=>!taken[name]);
 if(missed.length||mode!=='finish')throw Error('The drive ended in '+mode+' without '+missed.map(w=>w[0]));
 // In a fixed order: both versions are compared one by one.
 shots.push(...wanted.map(([name])=>taken[name]));
 outro=.6;shots.push(shoot('finish'));
 // Head-on into the first oncoming car.
 start();run.s=world.traffic.oncoming[0][0];run.speed=40;run.offset=-3.52;traffic.tick(run,.01);run.s+=211;drive();
 if(mode!=='crash')throw Error('No crash but '+mode);
 crashFX.advance(.4);shots.push(shoot('crash'))
}
// Losing focus pauses a drive, which needs the page this replaces.
reset();change('ready');
// Hidden: laying out megabytes of text costs gigabytes of memory.
document.body.hidden=true;document.body.textContent=JSON.stringify(shots)
})</script>"""

# Compares pairs of images and lays them out as one sheet.
COMPARE = r"""<!doctype html><body>%s<script>onload=()=>{
const names=%s,images=[...document.images],w=640,h=360,top=22;
const canvas=(x,y)=>Object.assign(document.createElement('canvas'),{width:x,height:y}).getContext('2d',{willReadFrequently:true});
const sheet=canvas(3*w,names.length*(h+top));
sheet.fillStyle='#111';sheet.fillRect(0,0,3*w,names.length*(h+top));sheet.font='15px Arial';
const changed=names.map((name,i)=>{
 const pair=[images[2*i],images[2*i+1]],y=i*(h+top),{width:W,height:H}=pair[1],c=canvas(W,H);
 if(pair[0].width!==W||pair[0].height!==H)throw Error('Other image size at '+name);
 const [a,b]=pair.map(image=>{c.clearRect(0,0,W,H);c.drawImage(image,0,0);return c.getImageData(0,0,W,H)});
 let count=0;
 for(let p=0;p<b.data.length;p+=4){
  const same=a.data[p]===b.data[p]&&a.data[p+1]===b.data[p+1]&&a.data[p+2]===b.data[p+2];
  const grey=(b.data[p]+b.data[p+1]+b.data[p+2])/9;
  b.data.set(same?[grey,grey,grey]:[255,60,170],p);count+=!same
 }
 c.putImageData(b,0,0);
 [...pair,c.canvas].forEach((image,x)=>sheet.drawImage(image,x*w,y+top,w,h));
 sheet.fillStyle='#fff';
 [name+' before','after',count+' pixels changed'].forEach((text,x)=>sheet.fillText(text,x*w+6,y+16));
 return count/(W*H)
});
document.body.textContent=JSON.stringify({changed,sheet:sheet.canvas.toDataURL('image/jpeg',.88).split(',')[1]})
}</script>"""


def load(browser, html, query=''):
    """Open a page in a fresh profile and return the JSON it leaves in its body."""
    # Chrome can still be writing its profile when it exits.
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as work:
        page = Path(work) / 'page.html'
        page.write_text(html, encoding='utf-8')
        run = browser(
            ['--headless', '--disable-background-networking', '--no-first-run',
             '--enable-logging=stderr', '--user-data-dir=' + work + '/profile',
             '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--force-color-profile=srgb',
             '--dump-dom', page.as_uri() + query])
        body = re.search(r'<body[^>]*>([\[{].*[\]}])\s*</body>', run.stdout, re.S)
        # A script that breaks halfway can still leave a page that draws.
        if not body or '"Uncaught ' in run.stderr:
            errors = [line for line in run.stderr.splitlines() if ':CONSOLE:' in line and 'GL Driver Message' not in line]
            raise SystemExit(f'{query} failed\n' + ('\n'.join(errors) or run.stderr[-2000:]))
        return json.loads(body[1])


def shoot(browser, tree, route, level):
    page = (tree / 'index.html').read_text(encoding='utf-8')
    page = page.replace('<head>', '<head>' + PRELUDE % (tree.as_uri(), LEVELS.index(level)), 1)
    # Three throws dice to number its objects. With dice of its own, one object more doesn't change all smoke.
    three = (tree / 'three.min.js').read_text(encoding='utf-8').replace('Math.random()', 'threeDice()')
    page = page.replace('<script src="three.min.js"></script>', f'<script>{three}</script>', 1)
    script = SHOOT % (json.dumps(PLACES.get(route)), json.dumps(route == MOMENTS))
    return load(browser, page.replace('</body>', script + '</body>', 1), route)


def compare(browser, before, after):
    images = ''.join(f'<img src="data:image/png;base64,{s["png"]}">'
                     for pair in zip(before, after) for s in pair)
    return load(browser, COMPARE % (images, json.dumps([s['name'] for s in after])))


def git(*args):
    run = subprocess.run(['git', '-C', str(ROOT), *args], capture_output=True)
    if run.returncode:
        raise SystemExit(run.stderr.decode(errors='replace'))
    return run.stdout


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--base', default='origin/main',
                        help='compare with the commit where this branch left BASE (default: %(default)s)')
    parser.add_argument('--same', action='store_true', help='fail if a pixel, draw call or triangle differs')
    parser.add_argument('--route', action='append', help='query of a route, repeatable (default: the ones listed)')
    parser.add_argument('--level', action='append', choices=LEVELS, help='repeatable (default: all three)')
    parser.add_argument('--browser', default=next(
        (p for p in ('chromium', 'google-chrome', 'microsoft-edge') if shutil.which(p)), None))
    args = parser.parse_args()
    if not args.browser:
        raise SystemExit('Pass the path to a Chromium-based browser with --browser.')
    base = git('merge-base', 'HEAD', args.base).decode().strip()
    jobs = [(route, level) for route in args.route or PLACES for level in args.level or LEVELS]
    out = ROOT / 'shots'
    with tempfile.TemporaryDirectory() as work, Browsers() as pool:
        shutil.rmtree(out, ignore_errors=True)
        for side in ('before', 'after'):
            (out / side).mkdir(parents=True, exist_ok=True)
        browser = lambda options: pool.run([args.browser, *options], 900)
        with tarfile.open(fileobj=io.BytesIO(git('archive', base))) as archive:
            archive.extractall(work, filter='data')
        drawn = {(side, *job): pool.submit(shoot, browser, tree, *job)
                 for job in jobs for side, tree in (('before', Path(work).resolve()), ('after', ROOT))}
        compared = {job: pool.submit(lambda job: compare(
            browser, drawn[('before', *job)].result(), drawn[('after', *job)].result()), job) for job in jobs}
        results = [(job, drawn[('before', *job)].result(), drawn[('after', *job)].result(), compared[job].result())
                   for job in jobs]

    summary = ['| Route | Level | Changed images | Most changed | Draw calls, highest | Triangles, highest |',
               '|---|---|---|---|---|---|']
    detail = ['| Route | Level | Place | Changed pixels | Draw calls | Triangles |', '|---|---|---|---|---|---|']
    differs, over = False, []
    arrow = lambda a, b: f'{b:,}' if a == b else f'{a:,} -> {b:,}'
    # A change too small for the rounding still has to show.
    percent = lambda x: '0' if not x else f'{100 * x:.2f}%' if x >= .0001 else '<0.01%'
    for (route, level), before, after, result in results:
        slug = re.sub(r'\W+', '-', route).strip('-')
        (out / f'{slug}-{level}.jpg').write_bytes(b64decode(result['sheet']))
        for a, b, changed in zip(before, after, result['changed']):
            for side, shot in (('before', a), ('after', b)):
                name = f'{slug}-{level}-{shot["name"].replace(" ", "-")}.png'
                (out / side / name).write_bytes(b64decode(shot['png']))
            differs |= changed > 0 or (a['calls'], a['triangles']) != (b['calls'], b['triangles'])
            detail.append(f'| {route} | {level} | {b["name"]} | {percent(changed)} | '
                          f'{arrow(a["calls"], b["calls"])} | {arrow(a["triangles"], b["triangles"])} |')
        peak = [[max(s[key] for s in shots) for shots in (before, after)] for key in ('calls', 'triangles')]
        if level == 'MEDIUM' and (peak[0][1] > BUDGET[0] or peak[1][1] > BUDGET[1]):
            over.append(route)
        summary.append(f'| {route} | {level} | {sum(c > 0 for c in result["changed"])} of {len(after)} | '
                       f'{percent(max(result["changed"]))} | {arrow(*peak[0])} | {arrow(*peak[1])} |')
    note = f'Compared with `{base[:7]}`.'
    if over:
        note += f' Over the MEDIUM budget of {BUDGET[0]} draw calls and {BUDGET[1]:,} triangles: {", ".join(over)}.'
    report = '\n'.join([note, '', *summary, '', '<details><summary>Every place</summary>', '', *detail, '', '</details>', ''])
    (out / 'report.md').write_text(report, encoding='utf-8')
    print('\n'.join([note, '', *summary, '', f'Images and report.md are in {out}']))
    if args.same and differs:
        raise SystemExit('Not the same as before')


if __name__ == '__main__':
    main()
