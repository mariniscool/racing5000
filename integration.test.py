"""Run with python3 integration.test.py [chromium-based-browser].

Runs in a temporary browser profile without touching the player's records.
Build the game first with python3 build.py.
"""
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
prelude = r"""
<script>
// Area regression tests in tests/*.js call soraTest(name, fn). Each runs
// after the core session from a fresh ready state, in every query below.
const soraTests=[];
function soraTest(name,fn){soraTests.push([name,fn])}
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
   const k=turn(run.s);
   keys.KeyD=k>.1;keys.KeyA=k<-.1;keys.KeyW=true;
   h=Math.abs(k)>.1?h+.01:0;
   keys.Space=h>0&&h<.75;
   step(.01)
  }
 };
 muted=true;
 check(run.s===practiceStart&&mode==='ready','bad initial state');
 $('start').click();sim(.35);
 check(run.time===0&&run.speed===0,'clock ran before gas');
 const left=document.querySelector('[data-key="ArrowLeft"]');
 const drift=document.querySelector('[data-key="Space"]');
 for(const [button,pointerId] of [[left,1],[drift,2]]){
  button.setPointerCapture=()=>{};
  button.onpointerdown({pointerId,preventDefault(){}});
  delete button.setPointerCapture;
 }
 check(pressed('ArrowLeft')&&pressed('Space')&&pressed('ArrowUp'),'two thumb throttle');
 drift.onpointercancel({pointerId:2});
 check(pressed('ArrowLeft')&&!pressed('Space')&&!pressed('ArrowUp'),'pedal release');
 left.onpointerup({pointerId:1});
 check(!pressed('ArrowLeft'),'steering release');
 $('mute').dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true}));
 check(!pressed('Space'),'focused button started a drift');
 if(practice){
  const rankedBefore=localStorage.getItem('sora-ranked-v3-'+total);
  run.s=practiceEnd-1;run.speed=36;keys.KeyW=true;sim(.15);
  check(mode==='finish'&&localStorage.getItem('sora-ranked-v3-'+total)===rankedBefore,'practice ranking');
  reset();check(run.s===practiceStart,'practice reset');
 }else{
  check(!soraBoard.best(),'record carried over');
  keys.KeyW=true;sim(2);
  run.ready=run.drifting=run.handDown=true;run.charge=1;
  toggle();toggle();keys.KeyW=true;sim(.1);
  check(!run.boosts&&!run.ready,'pause granted a boost');
  reset();
  run.s=shortRide?170:338;run.speed=40;run.offset=-3.52;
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
  check(soraBoard.best()===t&&$('notice').querySelectorAll('.sectors span').length===4,'result and splits');
  toggle();drive();
  check(mode==='finish'&&run.time===t,'ranked replay diverged');
  check($('notice').textContent.includes('geëvenaard'),'record comparison');
 }
 const time=run.time;
 for(const [name,fn] of soraTests){
  reset();change('ready');clearInput();muted=true;
  fn({check:(ok,label)=>check(ok,name+': '+label),sim});
 }
 check(!renderer.getContext().getError(),'WebGL');
 console.log('SORA_TEST_OK',count,total,practiceStart,time);
}
testSession()
</script>
"""
with tempfile.TemporaryDirectory() as work:
    path=Path(work)/'test.html'
    path.write_text(page+checks,encoding='utf-8')
    for query in ('?kort','?lang','?kort&practice=2','?practice=4'):
        args=[browser,'--headless','--disable-background-networking','--no-first-run',
              '--enable-logging=stderr','--user-data-dir='+work+'/profile',
              '--use-angle=swiftshader','--enable-unsafe-swiftshader',
              '--window-size=760,480','--screenshot='+work+'/check.png',
              path.as_uri()+query]
        run=subprocess.run(args,capture_output=True,text=True,timeout=120)
        output=[line for line in run.stderr.splitlines() if 'CONSOLE' in line]
        if run.returncode or not any('SORA_TEST_OK' in line for line in output):
            raise SystemExit(query+' failed\n'+run.stderr[-2000:])
        print(query,next(line.split('SORA_TEST_OK')[1][:40] for line in output if 'SORA_TEST_OK' in line))
