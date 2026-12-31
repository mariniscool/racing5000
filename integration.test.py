"""Run with python3 integration.test.py [chromium-based-browser].

Runs the modes in LEVELS, two at a time, each in a temporary browser profile,
without touching the player's records. SORA_JOBS sets another number
(tools/browsers.py).
Build the game first with python3 build.py.
"""
from pathlib import Path
import argparse
import json
import re
import subprocess
import tempfile
import sys
import shutil

ROOT = Path(__file__).resolve().parent
sys.path.append(str(ROOT/'tools'))
from browsers import Browsers
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('browser',nargs='?')
parser.add_argument('--query',action='append',help='run only this URL query (repeatable)')
parser.add_argument('--suite',action='append',help='run only this tests/*.js file by stem (repeatable)')
args=parser.parse_args()
browser = args.browser or next(
    (p for p in ('chromium','google-chrome','microsoft-edge') if shutil.which(p)), None)
if not browser:
    raise SystemExit('Pass the path to a Chromium-based browser.')
page=(ROOT/'Sora.html').read_text(encoding='utf-8')
assert '<script src=' not in page
# Each query starts with the graphics level an earlier visit saved, or none.
LEVELS={'?lang':None,'?kort&practice=2':0,'?practice=5':2,'?world=test':2,'?world=roads':1,'?world=sunrise':1,'?world=tokyo':2,'?world=sky':1,'?cup=sora':1,'?career':1}
# Every step of the career, with those before it done (tests/career.js). ?career has what a player of
# the version before it had stored (tests/saved.json).
STEPS=re.findall(r"\{id:'(\w+)',kind:",(ROOT/'story.js').read_text(encoding='utf-8'))
LEVELS.update({'?career='+step:1 for step in STEPS})
SAVED=json.loads((ROOT/'tests'/'saved.json').read_text(encoding='utf-8'))
# A ride that somebody sent as a link long ago, in a car and with parts this player never had
# (tests/challenge.js). When it breaks, every link that was ever sent has: ask the owner first.
LINK='?world=tokyo#ride=9oLuGN0IMT9rZvTZMgzkxqVeW1Z5Byw3xVCSiiUFjvoMuBDfgp3EBDRJreLPiEudyhiP4waeIpypk43OFmzst8k68N829PKliIf2lOBGGs7YRhcGhUY7DmFHyADy8A7gTO295RAubmbia3rFjufgsvl7cbFoeKa2ldm6jkCLBt4fMslE9ryqb6Mb1C3L3hiuJE5iz9gQ3A0sTOnjwizZBrsj9OtSug70MgzqEXDA18R1EFJ1Ajuf3KlF67zfe8z0pygEKj2j6sjO0BDj9RgeapdWsSp0RB0aRnHT66bc8PnTwOn1YGhTOlNKTF3Df8nDVQuybiog0F02'
LEVELS['?friend']=1
def kept(query):
    if query=='?career':
        return SAVED
    if query=='?world=sky':
        return {'sora-career':json.dumps({'done':STEPS})}
    step=query.partition('?career=')[2]
    return {'sora-career':json.dumps({'done':STEPS[:STEPS.index(step)]})} if step else {}
# The last round of a cup that three wins have as good as decided. Only the tests whose
# name starts with "cup" run there: the others know the road by its own light.
CUP='{"on":{"sora":{"number":7,"results":[[2,3,4,5,6,1],[3,2,5,4,6,1],[4,5,2,3,6,1]]}},"best":{},"count":7}'
visit = r"""<script>
const soraSavedLevel=%s;
if(soraSavedLevel!==null)localStorage.setItem('sora-quality',soraSavedLevel);
if(location.search==='?cup=sora')localStorage.setItem('sora-cups',%s);
const soraStore=%s,soraKept=location.search==='?career'?soraStore:null;
for(const [k,v] of Object.entries(soraStore))localStorage.setItem(k,v);
// A setting that is gone (tests/gameloop.js), and times of earlier and later
// versions (tests/leaderboard.js).
localStorage.setItem('sora-motion','0');
for(const k of ['top10-2600','v2-11000','ranked-v3-11000','ranked-v7-2600-sectors','ranked-v8-other','ranked-v9-later'])localStorage.setItem('sora-'+k,'[{"time":1}]');
</script>"""
prelude = r"""
<script>
// Area regression tests in tests/*.js call soraTest(name, fn). Each runs
// after the core session from a fresh ready state, in every query below.
const soraTests=[];let soraEnabled=true;
function soraTest(name,fn){if(soraEnabled)soraTests.push([name,fn])}
// Tests of Sunset Pass's own places check sunset first; the rest runs in every world.
const sunset=world.id==='sunset';
const [,cityIn,valley,finalCity]=sunset?sectorStarts:[];
// A fingerprint of the roadside from tests/world.js. Separate loads of the
// same world must agree; compared below.
let soraDetail=0;
// Bots never brake: they steer round a walker left (-1) or right (1), or else on
// the side that was nearer `ahead` seconds before they meet, and stick to it. The
// steering keys to hold, or null.
let soraWay=0;
function soraPassWalker(ahead=2.5,way=0){
 const cross=traffic.crossS(),gap=cross-run.s;
 if(cross===null||gap<-3||gap>ahead*run.speed){soraWay=0;return null}
 // Where the walker is by then, and the room the rails leave.
 const x=traffic.crossX()+traffic.direction()*WALK*max(0,gap)/max(run.speed,1);
 soraWay=way||soraWay||[-1,1].filter(w=>w*x+2.3<4.9+out(cross,w)).sort((a,b)=>abs(x+2.5*a-run.offset)-abs(x+2.5*b-run.offset))[0];
 const to=x+2.5*soraWay,soon=run.offset+.3*run.lateral;
 if(soraWay<0?soon<to:soon>to)return null;
 return {KeyD:soon<to,KeyA:soon>to}
}
// They keep clear of same-direction traffic too: with a car 1.5 s ahead they
// steer for the other lane until past it.
function soraDodge(){
 const walker=soraPassWalker();if(walker)return walker;
 const c=traffic.flow().filter(c=>!c.bus&&c.s-run.s>-4&&c.s-run.s<max(70,1.5*run.speed)).sort((a,b)=>a.s-b.s)[0];
 if(!c)return null;
 const wide=spread(run.s),target=((c.move?c.to:c.place)<3.2?4.7:1.65)*wide;
 return {KeyD:run.offset<target-.35,KeyA:run.offset>target+.35}
}
// A bot's keys for one step: gas all the way, a key toward the bend unless the car is
// well inside it, and round what is ahead. It holds Space where steering alone won't do,
// until the bend opens: that never earns nitro. nitro: it drifts through every bend, lets
// go when that pays and only holds on where the car is still too fast.
let soraDrift=0;
function soraKeys({nitro=false,dodge=soraDodge()}={}){
 const k=turn(run.s),side=Math.sign(k),pace=s=>bendPace(turn(min(s,total)),run.car,roadAt(min(s,total)).tilt);
 const sharp=run.through<.5&&run.speed>.95*min(pace(run.s),pace(run.s+.2*run.speed));
 if(abs(k)<.08)soraDrift=0;
 if(soraDrift===1&&(run.ready&&abs(k)<.62*abs(run.peak)||run.hold>1.25||run.spoiled))soraDrift=2;
 else if(nitro&&!soraDrift&&!run.boost&&abs(k)>.12&&run.speed>22)soraDrift=1;
 else if(soraDrift===2&&!run.drifting&&sharp)soraDrift=3;
 const slides=nitro?soraDrift%2===1:sharp||run.drifting&&abs(k)>.12;
 const into=abs(k)>.1&&run.offset*side<half(run.s)-(slides?4:3);
 Object.assign(keys,{KeyW:true,KeyS:false,Space:slides,KeyD:dodge?dodge.KeyD:into&&k>0,KeyA:dodge?dodge.KeyA:into&&k<0})
}
</script>
"""
if args.query:
    if set(args.query)-LEVELS.keys():
        parser.error('unknown query, choose from '+', '.join(LEVELS))
    LEVELS={q:LEVELS[q] for q in args.query}
files=sorted((ROOT/'tests').glob('*.js'))
if args.suite and set(args.suite)-{p.stem for p in files}:
    parser.error('unknown suite, choose from '+', '.join(p.stem for p in files))
area_tests=''
for test in files:
    code=test.read_text(encoding='utf-8')
    assert '</script' not in code.lower(), test
    # Load shared helpers even for a focused run.
    enabled='true' if not args.suite or test.stem in args.suite else 'false'
    code='soraEnabled='+enabled+';\n'+code
    area_tests+='<script>\n'+code+'\n</script>\n'
checks = prelude + area_tests + r"""
<script>
async function testSession(){
 let count=0;
 function check(ok,label){if(!ok)throw Error(label);count++}
 const sim=duration=>{for(let i=0;i<Math.round(duration*100)&&mode==='drive';i++)step(.01)};
 const drive=()=>{
  for(let i=0;i<26000&&mode==='drive';i++){soraKeys({nitro:true});step(.01)}
 };
 muted=true;
 // The pages of the career run their own tests, as those of a cup and the one with a friend's link.
 const only=world.episode||routeParams.has('career')?'career':world.round?'cup':challenge.on?'friend':'';
 if(scenes.playing)scenes.skip();
 check((world.round||world.episode||run.s===practiceStart)&&mode==='ready','bad initial state');
 if(only!=='career'&&only!=='friend'){
 // The drift lesson comes before the first ride and stays for 6 seconds.
 const lesson=$('driftFirst'),closeLesson=lesson.querySelector('.go'),wait=window.setTimeout,waits=[];
 window.setTimeout=(f,t)=>waits.push([f,t]);
 try{
  $('start').click();
  for(let i=0;i<6;i++){
   closeLesson.click();
   check(lesson.open&&closeLesson.disabled&&mode==='ready'&&!lesson.dispatchEvent(new Event('cancel',{cancelable:true}))&&!localStorage.getItem('sora-drift-lesson'),'lesson closes after '+i+' s');
   check(waits.length===1&&waits[0][1]===1000,'lesson does not count');waits.pop()[0]()
  }
 }finally{window.setTimeout=wait}
 check(!closeLesson.disabled&&document.activeElement===closeLesson&&!waits.length,'lesson does not let go');
 closeLesson.click();
 check(!lesson.open&&mode==='drive','no ride after the lesson');sim(.35);
 check(run.time===0&&run.speed===0,'clock ran before gas');
 $('mute').dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true}));
 check(!pressed('Space'),'focused button started a drift');
 if(world.round){
  reset();
 }else if(practice){
  const ranked=()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('sora-ranked-')).sort()),rankedBefore=ranked();
  run.s=practiceEnd-1;run.speed=36;keys.KeyW=true;sim(.15);
  check(mode==='finish'&&ranked()===rankedBefore,'practice ranking');
  reset();check(run.s===practiceStart,'practice reset');
 }else{
  check(!soraBoard.best(),'record carried over');
  keys.KeyW=true;sim(2);
  run.ready=run.drifting=run.handDown=true;run.charge=1;
  toggle();toggle();keys.KeyW=true;sim(.1);
  check(!run.boosts&&!run.ready,'pause granted a boost');
  reset();
  const oncoming=world.traffic.oncoming[0]?.[0];
  if(oncoming){
   run.s=oncoming;run.speed=40;run.offset=-3.52;
   traffic.tick(run,.01);run.s+=211;keys.KeyW=true;step(.01);
   check(mode==='crash'&&crashReason==='car'&&!soraBoard.best(),'car collision');
   $('fastRetry').click();
   check(mode==='drive'&&run.s===0&&car.visible,'fast retry')
  }
  if(crossings.length){
   run.s=crossings[0]-140;run.speed=45;traffic.reset(run.s-10);
   for(let i=0;i<455;i++)traffic.tick(run,.01);
   run.s=crossings[0]-2;run.offset=traffic.crossX();keys.KeyW=true;step(.01);
   check(mode==='crash'&&crashReason==='walker'&&!soraBoard.best(),'crossing collision')
  }
  if(mode!=='drive')toggle();
  drive();
  check(mode==='finish','ranked drive ended at '+run.s);
  const t=run.time;
  // The bot drives the same ride every time. Another time means the driving
  // changed: see RANKED_VERSION in AGENTS.md.
  const botTime={sunset:120.37,test:9.08,roads:41.8,sunrise:120.82,tokyo:121.06,sky:123.64}[world.id];
  check(abs(t-botTime)<.005,'bot time '+t.toFixed(2)+' instead of '+botTime);
  check(soraBoard.best()===Math.round(t*100)/100&&$('notice').querySelectorAll('.sectors span').length===sectorStarts.length,'result and splits');
  toggle();drive();
  check(mode==='finish'&&run.time===t,'ranked replay diverged');
  check($('notice').textContent.includes('matched'),'record comparison');
 }
 }
 const time=run.time;
 for(const [name,fn] of soraTests){
  if(!name.startsWith(only))continue;
  if(!soraKept)reset(),change('ready');clearInput();held={};muted=true;
  console.log('SORA_CASE',name);
  await fn({check:(ok,label)=>check(ok,name+': '+label),sim});
 }
 check(!renderer.getContext().getError(),'WebGL');
 console.log('SORA_TEST_OK',count,only||world.id,practiceStart,time,soraDetail);
}
// The textures come with the page's load event (materials.js).
addEventListener('load',testSession)
</script>
"""
def session(pool,query):
    # Chrome can still be writing its profile when it exits.
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as work:
        path=Path(work)/'test.html'
        saved='null' if LEVELS[query] is None else str(LEVELS[query])
        path.write_text(page.replace('<head>','<head>'+visit%(saved,repr(CUP),json.dumps(kept(query)).replace('</','<\\/')),1)+checks,encoding='utf-8')
        args=[browser,'--headless','--disable-background-networking','--no-first-run',
              '--enable-logging=stderr','--user-data-dir='+work+'/profile',
              '--use-angle=swiftshader','--enable-unsafe-swiftshader',
              '--window-size=760,480','--screenshot='+work+'/check.png',
              path.as_uri()+(LINK if query=='?friend' else query)]
        try:
            run=pool.run(args,1800)
        except subprocess.TimeoutExpired as e:
            log=(e.stderr or b'').decode(errors='replace')
            cases=[line for line in log.splitlines() if 'SORA_CASE' in line]
            raise SystemExit(query+' timed out after 1800 s at '+(cases[-1] if cases else 'startup or core drive')) from e
    output=[line for line in run.stderr.splitlines() if 'CONSOLE' in line and 'SORA_TEST_OK' in line]
    if run.returncode or not output:
        raise SystemExit(query+' failed\n'+run.stderr[-2000:])
    return output[0].split('SORA_TEST_OK')[1].split('"')[0].split()
details={}
with Browsers() as pool:
    for query,(count,world,start,time,detail) in zip(LEVELS,pool.map(lambda query:session(pool,query),LEVELS)):
        print(query,count,world,start,f'{float(time):.2f}',flush=True)
        if details.setdefault(world,detail)!=detail:
            raise SystemExit(query+' has other roadside detail than an earlier load of the same world')
