"""Run with python3 layout.test.py [chromium-based-browser].

Checks the HUD layout at desktop sizes: no overlapping text or buttons, and
nothing off screen. A phone only shows the ride of a friend, so that is what is
checked there. Each size is an iframe of the built game, so the viewport is
exact. Build the game first with python3 build.py.
"""
from pathlib import Path
import tempfile
import sys
import shutil
import json

ROOT = Path(__file__).resolve().parent
sys.path.append(str(ROOT/'tools'))
from browsers import Browsers
browser = sys.argv[1] if len(sys.argv)>1 else next(
    (p for p in ('chromium','google-chrome','microsoft-edge') if shutil.which(p)), None)
if not browser:
    raise SystemExit('Pass the path to a Chromium-based browser.')
page=(ROOT/'Sora.html').read_text(encoding='utf-8')
SIZES=[(1280,720),(1024,768),(760,480)]
PHONE=[(390,664),(750,340)]
check = r"""
<script>
// The loading screen goes with the page's load event (play.js).
addEventListener('load',()=>{
 const W=innerWidth,H=innerHeight,problems=[];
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
 // A leaning button is as wide as halfway up it: beside one that leans as much its corners fit.
 const box=e=>{
  const r=e.getBoundingClientRect(),lean=Math.abs(new DOMMatrix(getComputedStyle(e).transform).c)*r.height/2;
  return [new DOMRect(r.x+lean,r.y,r.width-2*lean,r.height)]
 };
 const hit=(a,b,gap)=>a.left<b.right+gap&&b.left<a.right+gap&&a.top<b.bottom+gap&&b.top<a.bottom+gap;
 function items(state){
  const list=[];
  const add=(name,e,measure=box)=>{if(shown(e))list.push([name,measure(e).filter(r=>r.width&&r.height)])};
  add('brand',$('brand'),textRects);add('route',$('route'),textRects);
  for(const b of document.querySelectorAll('nav button'))add('#'+b.id,b);
  add('km',$('km').parentElement,e=>[...textRects($('km')),...textRects($('length'))]);
  add('track',$('track'));add('switch',$('switch'));add('practiceBtn',$('practiceBtn'));add('trialBtn',$('trialBtn'));add('raceBtn',$('raceBtn'));add('chaseBtn',$('chaseBtn'));add('driftBtn',$('driftBtn'));add('cupBtn',$('cupBtn'));add('friendsBtn',$('friendsBtn'));add('secretBtn',$('secretBtn'));add('garageBtn',$('garageBtn'));
  add('sectorLabel',$('sectorLabel'),textRects);
  add('clock',$('clock'),textRects);add('count',$('count'),textRects);
  add('dial',$('dial'));
  add('start',$('start'));add('restart',$('restart'));add('share',$('shareTime'));add('peek',$('peek'));add('help',$('help'),textRects);
  add('fastRetry',$('fastRetry'));add('notice',$('notice'),textRects);
  add('pedalHint',$('pedalHint'),textRects);
  add('drift',$('drift'));add('coach',$('coach'),textRects);
  add('mirror',$('mirror'));add('bust',$('bust'),e=>[...box(e),...textRects(e)]);add('heat',$('heat'));
  add('chaseNote',$('chaseNote'),textRects);add('held',$('held'),textRects);
  add('driftNote',$('driftNote'),textRects);add('chain',$('chain'),e=>[...textRects(e),...box($('chainTimes')),...box($('chainLeft').parentElement)]);
  compare(state,list);
  // Nothing lies over a button and takes its click, also not what can't be seen.
  for(const e of document.querySelectorAll('nav button,#modes>*,#menu>*,#fastRetry')){
   if(!shown(e))continue;
   const r=e.getBoundingClientRect(),over=[.15,.5,.85].map(x=>document.elementFromPoint(r.x+x*r.width,r.y+r.height/2)).find(top=>!e.contains(top));
   if(over)problems.push(state+': '+(over.id||over.localName)+' takes the click of '+(e.id||e.textContent))
  }
 }
 function compare(state,list){
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const [a,ra]=list[i],[b,rb]=list[j];
   if(a==='drift'&&b==='coach')continue;
   if(ra.some(x=>rb.some(y=>hit(x,y,-.5))))problems.push(state+': '+a+' overlaps '+b)
  }
  for(const [name,rects] of list)for(const r of rects)
   if(r.left<-.5||r.top<-.5||r.right>W+.5||r.bottom>H+.5)problems.push(state+': '+name+' off screen');
 }
 // The windows: nothing in them wider than the slab they stand on, and all to be reached.
 function windowItems(){
  for(const w of document.querySelectorAll('.window')){
   w.showModal();settle();const list=[],room=w.clientWidth-parseFloat(getComputedStyle(w).paddingRight);
   for(const e of w.querySelectorAll('button,a,h2,p,li,label,input,summary,small,em,th,td')){if(shown(e)&&!e.contains(w.querySelector('.close')))for(const r of textRects(e))if(r.right>room+12)problems.push(w.id+': '+e.textContent+' runs off the slab')}
   for(const e of w.querySelectorAll('.close,h2'))list.push([w.id+' '+e.localName,textRects(e)]);
   compare('window',list);w.close()
  }
 }
 // The garage on every shelf, with a car of the player's own and one that isn't.
 function garageItems(id){
  for(const page of ['cars','paint','rims','neon','parts']){
   showroom.turnTo(page);const list=[];
   const add=(name,e,measure=box)=>{if(shown(e))list.push([name,measure(e).filter(r=>r.width&&r.height)])};
   for(const part of ['State','Name','About','Bars','Money','Hint'])add(part,$('garage'+part),textRects);
   for(const part of ['Close','Tabs','Tuning','Try','Go'])add(part,$('garage'+part));
   [...$('garageShelf').children].forEach((e,i)=>add('shelf '+i,e));
   compare('garage '+id+' '+page,list)
  }
 }
 // The choice of a map: every card whole, and nothing of it over something else.
 function mapItems(){
  $('switch').click();settle();const list=[],add=(name,e,measure=box)=>{if(shown(e))list.push([name,measure(e).filter(r=>r.width&&r.height)])};
  add('title',$('mapsTitle'),textRects);add('close',$('mapsClose'));
  document.querySelectorAll('#maps :is(.view,h3,p,figure>div,figcaption)').forEach((e,i)=>add(e.localName+' '+i+' '+e.textContent,e,/H3|P|FIGCAPTION/.test(e.tagName)?textRects:box));
  compare('maps',list);
  for(const e of document.querySelectorAll('#maps .map')){
   const r=e.getBoundingClientRect(),v=e.querySelector('.view').getBoundingClientRect();
   if(e.scrollHeight>e.clientHeight+1||[...textRects(e)].some(t=>t.right>r.right+1)||v.height<.4*H)problems.push('maps: '+e.querySelector('h3').textContent+' does not fit')
  }
  $('mapsClose').click()
 }
 // A page of the cups: its head and foot, and what stands between them.
 function cupItems(state){
  const list=[],add=(name,e,measure=box)=>{if(shown(e))list.push([name,measure(e).filter(r=>r.width&&r.height)])};
  for(const part of ['State','Title','Hint'])if(cup.page!=='podium'||part==='Hint')add(part,$('cup'+part),textRects);
  for(const part of ['Close','Garage','Go'])add(part,$('cup'+part));
  document.querySelectorAll('#cup :is(section>header img,h3,header small,section>p,.pair button,.round b,.round span,li,aside>small,aside .round,.trophy)').forEach((e,i)=>add(e.localName+' '+i+' '+e.textContent,e,/H3|SMALL|P|SPAN|B/.test(e.tagName)?textRects:box));
  add('prize',$('cupPrize'),textRects);
  // The text on the picture of the next round lies on it.
  compare(state,list.filter(([name])=>!/^div /.test(name)));
  for(const [name,rects] of list)if(/^(section|h3|p|button)/.test(name))for(const e of rects)if(e.right>W-8)problems.push(state+': '+name+' is cut off');
  for(const e of document.querySelectorAll('#cup :is(.round,.cups section)'))if(e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1)problems.push(state+': '+e.textContent+' does not fit')
 }
 // The bar of a replay or of photo mode: all of it on the screen, beside each other and to be clicked.
 function reelItems(state){
  settle();const root=document.querySelector('.reel:not([hidden])'),knobs=[...root.querySelectorAll('button,input')];
  compare(state,[...knobs.map(e=>[e.id||e.textContent,box(e)]),...[...root.querySelectorAll('b,#photoHelp span')].map(e=>[e.id||e.textContent,textRects(e)])]);
  for(const e of knobs){const r=e.getBoundingClientRect(),over=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!e.contains(over))problems.push(state+': '+(over?.id||over?.localName)+' takes the click of '+(e.id||e.textContent))}
 }
 // The boost streak on the dial loops forever. Only transitions have to settle.
 const settle=()=>document.getAnimations().forEach(a=>{if(Number.isFinite(a.effect.getComputedTiming().endTime))a.finish()});
 muted=true;
 if(world.round){
  draw();settle();items('round ready');cup.show('menu');cupItems('cups with one on');$('cupClose').click();
  toggle();for(let i=0;i<400;i++)step(.01);draw();items('round');
  run.s=practiceEnd-1;run.speed=50;step(.05);draw();settle();items('round finish');
  const finished=mode;
  $('start').click();settle();cupItems('standings');$('cupGo').click();cupItems('prize-giving');$('cupGo').click();cupItems('cups');
  console.log('SORA_LAYOUT '+JSON.stringify({size:W+'x'+H,mode:finished,problems}));return
 }
 const drive=()=>{
  reset();toggle();let h=0;
  for(let i=0;i<26000&&mode==='drive';i++){
   const k=turn(run.s);keys.KeyD=k>.1;keys.KeyA=k<-.1;keys.KeyW=true;
   // Past a walker on the left.
   const gap=traffic.crossS()-run.s;if(traffic.crossS()!==null&&gap>0&&gap<130){keys.KeyA=run.offset>-3;keys.KeyD=false}
   h=Math.abs(k)>.1?h+.01:0;keys.Space=h>0&&h<.75;step(.01)
  }
 };
 // The page of a friend's link, with the longest name there is.
 const dare=()=>challenge.link({tape:replay.tape,time:run.time},'WWWWWWWWWWWWWW'),meet=(link,state)=>{challenge.enter(link);reset();change('ready');draw();settle();items(state)};
 if(handheld){
  drive();const finished=mode,link=dare();
  meet(link.slice(0,-9),'broken link');meet(link,'challenge');if(shown($('start')))problems.push('a phone has no keys to start with');
  $('peek').click();reelItems('replay');
  console.log('SORA_LAYOUT '+JSON.stringify({size:W+'x'+H,mode:finished,problems}));return
 }
 reset();change('ready');draw();settle();items('ready');
 // The drift lesson before the first ride.
 const lesson=$('driftFirst');$('start').click();settle();
 compare('lesson',[...lesson.querySelectorAll('h2,li,.go')].map(e=>[e.localName+' '+e.textContent,e.matches('.go')?box(e):textRects(e)]));
 lesson.close();reset();change('ready');
 windowItems();mapItems();
 toggle();draw();items('start');
 run.time=1;run.feedback='STEER INTO THE BEND';run.feedbackTime=1;draw();
 $('drift').style.transition='none';
 items('drift');
 run.feedbackTime=0;run.airTime=1.4;landedAt=run.time;draw();items('air');
 toggle();settle();items('pause');
 $('shoot').click();reelItems('photo mode');$('photoClose').click();
 let barred=false;
 crashing=true;change('crash');items('crash');crashing=false;
 drive();drive();draw();settle();items('finish');
 const finished=mode;
 $('watch').click();reelItems('replay');$('replayClose').click();
 // Against a friend, and a link that doesn't work.
 const way=[...$('switch').childNodes],link=dare();
 meet(link,'challenge');toggle();run.s=300;run.time=12;draw();settle();items('against a friend');
 run.s=practiceEnd-1;run.speed=50;step(.05);draw();settle();items('challenge finish');
 meet(link.slice(0,-9),'broken link');challenge.enter('');$('switch').replaceChildren(...way);
 race.choose(3);reset();change('ready');draw();settle();items('race ready');
 toggle();step(.01);draw();items('race countdown');
 for(let i=0;i<400;i++)step(.01);
 // Between two others, so that both gaps show.
 run.s=rivals.field[2].d.s+4;draw();items('race');
 run.s=practiceEnd-1;run.speed=50;step(.05);draw();settle();items('race finish');
 chase.choose(3);reset();change('ready');draw();settle();items('chase ready');
 toggle();keys.KeyW=true;for(let i=0;i<900;i++)step(.01);
 // Standing still fills the bar under the mirror, until the arrest.
 keys.KeyW=false;for(let i=0;i<6000&&!police.held;i++){run.speed=min(run.speed,3);step(.01);if(police.caught>.5&&!barred){barred=true;draw();settle();items('chase')}}
 draw();settle();items('chase held');
 while(mode==='drive')step(.01);draw();settle();items('chase busted');
 chase.choose(3);reset();toggle();keys.KeyW=true;run.s=practiceEnd-1;run.speed=50;step(.05);draw();settle();items('chase escaped');
 driftRun.choose(1);reset();change('ready');draw();settle();items('drift ready');
 toggle();keys.KeyW=true;for(let i=0;i<500;i++)step(.01);
 // A long chain, with a note over the road.
 Object.assign(run,{drifting:true,slip:.6});for(let i=0;i<2000;i++)judge.step(Object.assign(run,{impact:0,drifting:true,slip:.6}),.01,run.s-9);
 run.feedbackTime=0;driftRun.tick(Object.assign(run,{boosts:run.boosts+1,grade:'PERFECT'}),.01,run.s);$('chain').style.transition='none';draw();settle();items('drift run');
 run.s=practiceEnd-1;run.speed=50;step(.05);draw();settle();items('drift finish');driftRun.choose(0);reset();change('ready');
 $('garageBtn').click();
 for(const id of ['coupe','hyper']){showroom.choose(id);settle();garageItems(id)}
 $('garage').close();
 console.log('SORA_LAYOUT '+JSON.stringify({size:W+'x'+H,mode:finished,problems}))
})
</script>
"""
# The last round of a cup. Frames without an origin keep nothing, so it is put there first.
CUP="if(location.search==='?cup=sora'){const {number}=cups.start('sora');for(let i=0;i<cups.ROUNDS-1;i++)cups.record('sora',number,i,[2,3,4,5,6,1])}\n"
hook='const routeParams='
assert page.count(hook)==1
page=page.replace(hook,CUP+hook)
def run(sizes,query,*more):
    with tempfile.TemporaryDirectory() as work, Browsers() as pool:
        game=Path(work)/'game.html'
        game.write_text(page+check,encoding='utf-8')
        frames=''.join(f'<iframe sandbox="allow-scripts" width="{w}" height="{h}" style="border:0;display:block" '
                       f'data-src="{game.as_uri()}{query}"></iframe>' for w,h in sizes)
        host=Path(work)/'host.html'
        # Chrome can start a file iframe at 0x0 before the host's first layout.
        start='<script>for(const f of document.querySelectorAll("iframe")){f.getBoundingClientRect();f.src=f.dataset.src}</script>'
        host.write_text('<!doctype html><body style="margin:0">'+frames+start,encoding='utf-8')
        args=[browser,'--headless','--disable-background-networking','--no-first-run',
              '--enable-logging=stderr','--user-data-dir='+work+'/profile',
              '--use-angle=swiftshader','--enable-unsafe-swiftshader',
              '--window-size=1300,900','--screenshot='+work+'/check.png']
        result=pool.run(args+[*more,host.as_uri()],300)
        reports={}
        for line in result.stderr.splitlines():
            if 'SORA_LAYOUT ' in line:
                data=json.loads(line.split('SORA_LAYOUT ',1)[1].rsplit('}',1)[0]+'}')
                reports[data['size']]=data
        failed=False
        for w,h in sizes:
            data=reports.get(f'{w}x{h}')
            label=f'{w}x{h} {query}'
            if not data:
                raise SystemExit(label+' did not report\n'+result.stderr[-2000:])
            if data['mode']!='finish':
                raise SystemExit(label+' did not finish: '+json.dumps(data))
            print(label,'ok' if not data['problems'] else 'FAILED')
            for problem in data['problems']:
                print('  '+problem);failed=True
        return failed
if any([*[run(SIZES,query) for query in ('?kort','?world=tokyo','?cup=sora')],run(PHONE,'?kort','--user-agent=Mobile')]):
    raise SystemExit('Layout problems found')
