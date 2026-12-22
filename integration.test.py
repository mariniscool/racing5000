"""Run with python3 integration.test.py [chromium-based-browser].

Runs the four modes side by side, each in a temporary browser profile, without
touching the player's records.
Build the game first with python3 build.py.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import tempfile
import subprocess
import sys
import shutil

ROOT = Path(__file__).resolve().parent
browser = sys.argv[1] if len(sys.argv)>1 else next(
    (p for p in ('chromium','google-chrome','microsoft-edge') if shutil.which(p)), None)
if not browser:
    raise SystemExit('Pass the path to a Chromium-based browser.')
page=(ROOT/'Sora.html').read_text(encoding='utf-8')
assert '<script src=' not in page
# Each query starts with the graphics level an earlier visit saved, or none.
LEVELS={'?kort':None,'?lang':0,'?kort&practice=2':1,'?practice=5':2}
visit = r"""<script>
const soraSavedLevel=%s;
if(soraSavedLevel!==null)localStorage.setItem('sora-quality',soraSavedLevel);
</script>"""
prelude = r"""
<script>
// Area regression tests in tests/*.js call soraTest(name, fn). Each runs
// after the core session from a fresh ready state, in every query below.
const soraTests=[];
function soraTest(name,fn){soraTests.push([name,fn])}
// A fingerprint of the roadside from tests/world.js. Separate loads of the
// same route must agree; compared below.
let soraDetail=0;
// Bots keep clear of same-direction traffic: with a car under 70 m ahead they
// steer for the other lane until past it. The steering keys to hold, or null.
function soraDodge(){
 const c=traffic.flow().filter(c=>!c.bus&&c.s-run.s>-4&&c.s-run.s<70).sort((a,b)=>a.s-b.s)[0];
 if(!c)return null;
 const target=(c.move?c.to:c.offset)<3.2?4.7:1.65;
 return {KeyD:run.offset<target-.35,KeyA:run.offset>target+.35}
}
</script>
"""
area_tests=''
for test in sorted((ROOT/'tests').glob('*.js')):
    code=test.read_text(encoding='utf-8')
    assert '</script' not in code.lower(), test
    area_tests+='<script>\n'+code+'\n</script>\n'
checks = prelude + area_tests + r"""
<script>
function testSession(){
 let count=0;
 function check(ok,label){if(!ok)throw Error(label);count++}
 const sim=duration=>{for(let i=0;i<Math.round(duration*100)&&mode==='drive';i++)step(.01)};
 const drive=()=>{
  let h=0;
  for(let i=0;i<26000&&mode==='drive';i++){
   const k=turn(run.s),dodge=soraDodge();
   keys.KeyD=dodge?dodge.KeyD:k>.1;keys.KeyA=dodge?dodge.KeyA:k<-.1;keys.KeyW=true;
   // Brake for a walker until below 90 km/h, as the warning asks.
   if(traffic.crossS()!==null&&!traffic.calm()){keys.KeyS=true;keys.KeyW=false}else keys.KeyS=false;
   h=Math.abs(k)>.1?h+.01:0;
   keys.Space=h>0&&h<.75;
   step(.01)
  }
 };
 muted=true;
 check(run.s===practiceStart&&mode==='ready','bad initial state');
 $('start').click();sim(.35);
 check(run.time===0&&run.speed===0,'clock ran before gas');
 $('mute').dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true}));
 check(!pressed('Space'),'focused button started a drift');
 if(practice){
  const rankedBefore=localStorage.getItem(soraBoard.key(total));
  run.s=practiceEnd-1;run.speed=36;keys.KeyW=true;sim(.15);
  check(mode==='finish'&&localStorage.getItem(soraBoard.key(total))===rankedBefore,'practice ranking');
  reset();check(run.s===practiceStart,'practice reset');
 }else{
  check(!soraBoard.best(),'record carried over');
  keys.KeyW=true;sim(2);
  run.ready=run.drifting=run.handDown=true;run.charge=1;
  toggle();toggle();keys.KeyW=true;sim(.1);
  check(!run.boosts&&!run.ready,'pause granted a boost');
  reset();
  run.s=shortRide?400:338;run.speed=40;run.offset=-3.52;
  traffic.tick(run,.01);run.s+=211;keys.KeyW=true;step(.01);
  check(mode==='crash'&&crashReason==='car'&&!soraBoard.best(),'car collision');
  $('fastRetry').click();
  check(mode==='drive'&&run.s===0&&car.visible,'fast retry');
  run.s=crossings[0]-140;run.speed=45;
  for(let i=0;i<455;i++)traffic.tick(run,.01);
  run.s=crossings[0]-2;run.offset=traffic.crossX();keys.KeyW=true;step(.01);
  check(mode==='crash'&&crashReason==='walker'&&!soraBoard.best(),'crossing collision');
  toggle();drive();
  check(mode==='finish','ranked drive ended at '+run.s);
  const t=run.time;
  // The bot drives the same ride every time. Another time means the driving
  // changed: see RANKED_VERSION in AGENTS.md.
  const botTime=shortRide?48.62:197.47;
  check(abs(t-botTime)<.005,'bot time '+t.toFixed(2)+' instead of '+botTime);
  check(soraBoard.best()===t&&$('notice').querySelectorAll('.sectors span').length===sectorStarts.length,'result and splits');
  toggle();drive();
  check(mode==='finish'&&run.time===t,'ranked replay diverged');
  check($('notice').textContent.includes('matched'),'record comparison');
 }
 const time=run.time;
 for(const [name,fn] of soraTests){
  reset();change('ready');clearInput();muted=true;
  fn({check:(ok,label)=>check(ok,name+': '+label),sim});
 }
 check(!renderer.getContext().getError(),'WebGL');
 console.log('SORA_TEST_OK',count,total,practiceStart,time,soraDetail);
}
testSession()
</script>
"""
def session(query):
    # Chrome can still be writing its profile when it exits.
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as work:
        path=Path(work)/'test.html'
        saved='null' if LEVELS[query] is None else str(LEVELS[query])
        path.write_text(page.replace('<head>','<head>'+visit%saved,1)+checks,encoding='utf-8')
        args=[browser,'--headless','--disable-background-networking','--no-first-run',
              '--enable-logging=stderr','--user-data-dir='+work+'/profile',
              '--use-angle=swiftshader','--enable-unsafe-swiftshader',
              '--window-size=760,480','--screenshot='+work+'/check.png',
              path.as_uri()+query]
        run=subprocess.run(args,capture_output=True,text=True,timeout=600)
    output=[line for line in run.stderr.splitlines() if 'CONSOLE' in line and 'SORA_TEST_OK' in line]
    if run.returncode or not output:
        raise SystemExit(query+' failed\n'+run.stderr[-2000:])
    return output[0].split('SORA_TEST_OK')[1].split('"')[0].split()
details={}
with ThreadPoolExecutor(len(LEVELS)) as pool:
    for query,(count,total,start,time,detail) in zip(LEVELS,pool.map(session,LEVELS)):
        print(query,count,total,start,f'{float(time):.2f}')
        if details.setdefault(total,detail)!=detail:
            raise SystemExit(query+' has other roadside detail than an earlier load of the same route')
