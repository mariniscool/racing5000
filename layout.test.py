"""Run with python3 layout.test.py [chromium-based-browser].

Checks the HUD layout at phone, tablet and desktop sizes: no overlapping text
or buttons, the drift meter clear of the touch pedals, and touch targets of at
least 44 px on touch screens. Each size is an iframe of the built game, so the
viewport is exact; Chrome is told the screen is a touch screen for the touch
sizes. Build the game first with python3 build.py.
"""
from pathlib import Path
import tempfile
import subprocess
import sys
import shutil
import json

ROOT = Path(__file__).resolve().parent
browser = sys.argv[1] if len(sys.argv)>1 else next(
    (p for p in ('chromium','google-chrome','microsoft-edge') if shutil.which(p)), None)
if not browser:
    raise SystemExit('Pass the path to a Chromium-based browser.')
page=(ROOT/'Sora.html').read_text(encoding='utf-8')
TOUCH=[(320,568),(360,640),(390,844),(568,320),(640,360),(844,390),(1024,768)]
MOUSE=[(1280,720),(760,480),(640,360),(390,844)]
check = r"""
<script>
(()=>{
 const W=innerWidth,H=innerHeight,coarse=matchMedia('(pointer:coarse)').matches,problems=[];
 const shown=e=>e&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&e.getBoundingClientRect().width>0;
 // Text is measured by its glyph boxes, so wide centered containers don't count.
 function textRects(e){
  const rects=[],walk=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),range=document.createRange();
  for(let n;n=walk.nextNode();){
   if(!n.textContent.trim()||!shown(n.parentElement))continue;
   range.selectNodeContents(n);rects.push(...range.getClientRects())
  }
  for(const tile of e.querySelectorAll('.sectors span'))rects.push(tile.getBoundingClientRect());
  return rects
 }
 const box=e=>[e.getBoundingClientRect()];
 const hit=(a,b,gap)=>a.left<b.right+gap&&b.left<a.right+gap&&a.top<b.bottom+gap&&b.top<a.bottom+gap;
 function items(state){
  const list=[];
  const add=(name,e,measure=box,gap=0)=>{if(shown(e))list.push([name,measure(e).filter(r=>r.width&&r.height),gap])};
  add('brand',$('brand'),textRects);add('route',$('route'),textRects);
  for(const b of document.querySelectorAll('nav button'))add('#'+b.id,b);
  add('km',$('km').parentElement,e=>[...textRects($('km')),...textRects($('length'))]);
  add('track',$('track'));add('switch',$('switch'));add('practiceBtn',$('practiceBtn'));
  add('sectorLabel',$('sectorLabel'),textRects);
  add('clock',$('clock'),textRects);
  // The speed ring (r=91 of 100) sits inside the square dial box.
  add('dial',$('dial'),e=>{const r=e.getBoundingClientRect(),i=r.width*.045;return [new DOMRect(r.x+i,r.y+i,r.width-2*i,r.height-2*i)]});
  add('start',$('start'));add('restart',$('restart'));add('share',$('shareTime'));add('help',$('help'),textRects);
  add('fastRetry',$('fastRetry'));add('notice',$('notice'),textRects);
  add('hazard',$('hazard'));add('pedalHint',$('pedalHint'),textRects);add('firstLesson',$('firstLesson'));
  // The drift meter and its coach text keep 6 px from the pedals.
  add('drift',$('drift'),box,6);add('coach',$('coach'),textRects,6);
  for(const b of document.querySelectorAll('#touch button'))add('pedal '+b.textContent,b);
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const [a,ra,ga]=list[i],[b,rb,gb]=list[j];
   if(a==='drift'&&b==='coach')continue;
   const gap=(ga||gb)&&(a.startsWith('pedal')||b.startsWith('pedal'))?Math.max(ga,gb):0;
   if(ra.some(x=>rb.some(y=>hit(x,y,gap-.5))))problems.push(state+': '+a+' overlaps '+b)
  }
  for(const [name,rects] of list)for(const r of rects)
   if(r.left<-.5||r.top<-.5||r.right>W+.5||r.bottom>H+.5)problems.push(state+': '+name+' off screen');
  if(coarse)for(const e of document.querySelectorAll('button,a[href]')){
   if(!shown(e)||e.closest('dialog,#notice'))continue;
   const r=e.getBoundingClientRect();
   if(r.width<43.5||r.height<43.5)problems.push(state+': '+(e.id||e.textContent.trim())+' is '+Math.round(r.width)+'x'+Math.round(r.height))
  }
 }
 const settle=()=>document.getAnimations().forEach(a=>a.finish());
 muted=true;
 const lesson=$('firstLesson');if(lesson)lesson.hidden=false;
 reset();change('ready');draw();settle();items('ready');
 if(lesson)lesson.hidden=true;
 toggle();draw();items('start');
 run.time=1;run.feedback='STEER INTO THE BEND';run.feedbackTime=1;draw();
 $('drift').style.transition='none';
 $('hazard').hidden=false;$('hazard').textContent='← Crossing left · brake　120 m';
 items('drift');
 if(coarse&&!shown(document.querySelector('#touch button')))problems.push('touch pedals not shown');
 $('hazard').hidden=true;
 toggle();settle();items('pause');
 crashing=true;change('crash');items('crash');crashing=false;
 const drive=()=>{
  reset();toggle();let h=0;
  for(let i=0;i<26000&&mode==='drive';i++){
   const k=turn(run.s);keys.KeyD=k>.1;keys.KeyA=k<-.1;keys.KeyW=true;
   h=Math.abs(k)>.1?h+.01:0;keys.Space=h>0&&h<.75;step(.01)
  }
 };
 drive();drive();draw();settle();items('finish');
 if(coarse)for(const d of document.querySelectorAll('dialog')){
  d.showModal();
  for(const b of d.querySelectorAll('.close,#boardClose,.pair button')){
   const r=b.getBoundingClientRect();
   if(shown(b)&&(r.width<43.5||r.height<43.5))problems.push(d.id+': '+(b.id||b.textContent)+' is '+Math.round(r.width)+'x'+Math.round(r.height))
  }
  d.close()
 }
 console.log('SORA_LAYOUT '+JSON.stringify({size:W+'x'+H,coarse,mode,problems}))
})()
</script>
"""
def run(sizes, touch):
    with tempfile.TemporaryDirectory() as work:
        game=Path(work)/'game.html'
        game.write_text(page+check,encoding='utf-8')
        frames=''.join(f'<iframe sandbox="allow-scripts" width="{w}" height="{h}" style="border:0;display:block" '
                       f'data-src="{game.as_uri()}?kort"></iframe>' for w,h in sizes)
        host=Path(work)/'host.html'
        # Chrome can start a file iframe at 0x0 before the host's first layout.
        start='<script>for(const f of document.querySelectorAll("iframe")){f.getBoundingClientRect();f.src=f.dataset.src}</script>'
        host.write_text('<!doctype html><body style="margin:0">'+frames+start,encoding='utf-8')
        args=[browser,'--headless','--disable-background-networking','--no-first-run',
              '--enable-logging=stderr','--user-data-dir='+work+'/profile',
              '--use-angle=swiftshader','--enable-unsafe-swiftshader',
              '--window-size=1300,900','--screenshot='+work+'/check.png']
        if touch:
            args.append('--blink-settings=primaryPointerType=2,availablePointerTypes=2,'
                        'primaryHoverType=1,availableHoverTypes=1')
        result=subprocess.run(args+[host.as_uri()],capture_output=True,text=True,timeout=300)
        reports={}
        for line in result.stderr.splitlines():
            if 'SORA_LAYOUT ' in line:
                data=json.loads(line.split('SORA_LAYOUT ',1)[1].rsplit('}',1)[0]+'}')
                reports[data['size']]=data
        failed=False
        for w,h in sizes:
            data=reports.get(f'{w}x{h}')
            label=f'{w}x{h} {"touch" if touch else "mouse"}'
            if not data:
                raise SystemExit(label+' did not report\n'+result.stderr[-2000:])
            if data['coarse']!=touch or data['mode']!='finish':
                raise SystemExit(label+' did not get the expected pointer or finish: '+json.dumps(data))
            print(label,'ok' if not data['problems'] else 'FAILED')
            for problem in data['problems']:
                print('  '+problem);failed=True
        return failed
failed=run(TOUCH,True)
failed=run(MOUSE,False) or failed
if failed:
    raise SystemExit('Layout problems found')
