// Inspect all standard arena combinations in an isolated save. --finish advances real rounds at 60Hz.
const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'..'),OUT=path.resolve(process.argv[2]||path.join(ROOT,'build','court','probe'));
const CHROME=process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const packaged=process.argv.includes('--packaged');
const software=process.argv.includes('--software');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
const profile=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ck-soundtrack-browser-')),'chrome');
// Let a long soak use a verified copy while dist is rebuilt for the next candidate.
const frozenSoak=packaged&&(
 (process.argv.includes('--soak-build')&&process.env.CK_SOAK_ARCHIVE)||
 (process.argv.includes('--compare-build')&&process.env.CK_COMPARE_ARCHIVE)
);
if(process.argv.includes('--compare-build')&&!frozenSoak)throw Error('Set CK_COMPARE_ARCHIVE to a packaged baseline');
const archive=frozenSoak?path.resolve(frozenSoak):process.argv.includes('--extracted-embers')?path.join(ROOT,'build/Steam-chapel/extracted/Custard Knights-win32-x64/resources/app.asar'):process.argv.includes('--firelight')?path.join(ROOT,'build/Steam-chapel/Firelight/resources/app.asar'):process.argv.includes('--silverlight')?path.join(ROOT,'build/Steam-chapel/Silverlight/resources/app.asar'):process.argv.includes('--vespers')?path.join(ROOT,'build/chapel/vespers/app.asar'):process.argv.includes('--baseline-65')?path.join(ROOT,'build/chapel/beta65/app.asar'):process.argv.includes('--baseline-64')?path.join(ROOT,'build/Steam-highhall/extracted/Custard Knights-win32-x64/resources/app.asar'):process.argv.includes('--baseline-56')?path.join(ROOT,'build/hinge/baseline/app.asar'):process.argv.includes('--baseline-49')?path.join(ROOT,'build/crest/baseline/app.asar'):process.argv.includes('--baseline-43')?path.join(ROOT,'build/standard/baseline/app.asar'):process.argv.includes('--baseline-41')?path.join(ROOT,'build/saddle/baseline/app.asar'):process.argv.includes('--baseline-37')?path.join(ROOT,'build/beacon/baseline/app.asar'):path.join(ROOT,'dist/Custard Knights-win32-x64/resources/app.asar');
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
let diagnostics='';
const chrome=packaged?spawn(require('electron'),[path.join(__dirname,'soundtrack-electron.cjs'),'--qa-cinema','--qa-archive='+archive,'--qa-profile='+profile,...(software?['--disable-webgl']:[]),'--remote-debugging-port=0','--mute-audio'],{env,windowsHide:true}):spawn(CHROME,[...(software?['--disable-webgl']:[]),'--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1920,1080','--hide-scrollbars','--autoplay-policy=no-user-gesture-required','--mute-audio','about:blank'],{stdio:'ignore',windowsHide:true});
let ws;chrome.stderr?.on('data',d=>diagnostics+=d);process.on('exit',()=>chrome.kill());
(async()=>{
 let port;for(let i=0;i<60;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{const m=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(diagnostics);if(m){port=+m[1];break;}await sleep(250);}}
 if(!port)throw Error('Chrome debugger unavailable');
 let tab;
 for(let i=0;i<60&&!tab;i++){
  tab=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page');
  if(!tab)await sleep(100);
 }
 if(!tab)throw Error('No QA window appeared');
 ws=new WebSocket(tab.webSocketDebuggerUrl);let serial=0;const pending=new Map();
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>reject(Error(method+' timed out '+(params.expression||'').slice(0,90))),30000);timer.unref();pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});
 ws.onmessage=m=>{const d=JSON.parse(m.data),p=pending.get(d.id);if(p){clearTimeout(p.timer);pending.delete(d.id);d.error?p.reject(Error(JSON.stringify(d.error))):p.resolve(d.result);}};
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 const run=async(expression)=>{if(process.argv.includes('--trace-scenes'))console.log(expression.slice(0,60));const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,timeout:25000});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
 const errors=[];const processMessage=ws.onmessage;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);processMessage(e)};
 await send('Runtime.enable');
 if(process.argv.includes('--check-outfit-book')){
  await require('./check-outfit-book.cjs')({run,send,sleep,errors,OUT});ws.close();chrome.kill();return;
 }
 if(['joinery','silk','voices','pulse'].some(name=>process.argv.includes('--'+name+'-review'))){
  const gallery=['joinery','silk','voices','pulse'].find(name=>process.argv.includes('--'+name+'-review'));
  await send('Page.navigate',{url:require('node:url').pathToFileURL(path.join(ROOT,'build/Steam-'+gallery+'/index.html')).href});
  for(let i=0;i<70&&!await run("!!document.getElementById('phase')?.onchange");i++)await sleep(80);
  const count=await run(`(async()=>{
   let n=0;
   const check=async()=>{await shot.decode();if(!shot.naturalWidth)throw Error('Empty capture');n++};
   for(const b of document.querySelectorAll('button')){
    b.click();
    if(b.id==='art'){
     for(const p of phase.options){phase.value=p.value;phase.onchange();await check()}
    }else for(const v of mode.options)for(const i of map.options){
     mode.value=v.value;map.value=i.value;mode.onchange();await check();
    }
   }
   return n;
  })()`);
  console.log(count,errors);if(count!==(gallery==='pulse'?110:gallery==='voices'?105:99)||errors.length)throw Error('Gallery mismatch');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--chapel-review')){
  const reviewRoot=path.join(ROOT,'build/Steam-chapel',process.argv.includes('--portable')?'review-extracted/Custard Knights Review':'');
  await send('Page.navigate',{url:require('node:url').pathToFileURL(path.join(reviewRoot,'index.html')).href});
  // Other packaged trials can be decoding large sets at the same time.
  for(let tries=0;tries<100;tries++){
   if(await run("!!document.querySelector('#collection option')&&!!document.querySelector('nav select[aria-label=Scene] option')"))break;
   await sleep(100);
  }
  for(const [width,height] of [[1280,900],[390,844]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   const result=await run(`(async()=>{
    const get=id=>document.getElementById(id);
    const load=img=>new Promise((ok,fail)=>{
     if(img.complete&&img.naturalWidth)return ok();
     img.onload=ok;img.onerror=()=>fail(Error(img.src));
    });
    const seen=new Set(),choice=document.querySelector('nav select[aria-label=Scene]'),tabs=get('collection');
    let pairs=0;
    for(const tab of tabs.options){
     tabs.value=tab.value;tabs.onchange();
     for(const option of choice.options){
      choice.value=option.value;choice.onchange();
      const a=get('previous'),b=get('current');
      await Promise.all([a.decode(),b.decode()]);
      for(const x of [a,b])seen.add(x.src);
      if(a.naturalWidth!==b.naturalWidth||a.naturalHeight!==b.naturalHeight||Math.abs(a.width-b.width)>1||Math.abs(a.height-b.height)>1)throw Error('Size '+b.src);
      pairs++;
     }
    }
    get('forward').click();
    if(tabs.selectedIndex!==0||choice.selectedIndex!==0)throw Error('Next view did not wrap');
    get('back').click();
    if(tabs.selectedIndex!==tabs.length-1||choice.selectedIndex!==choice.length-1)throw Error('Previous view did not wrap');
    get('forward').click();
    get('split').value=36;get('split').dispatchEvent(new Event('input'));
    if(document.querySelector('figure').style.getPropertyValue('--divider')!=='36%')throw Error('Slider');
    get('new').click();
    if(get('split').value!=='0')throw Error('After');
    get('old').click();
    if(get('split').value!=='100')throw Error('Before');
    get('split').value=48;get('split').dispatchEvent(new Event('input'));
    await Promise.all([get('previous').decode(),get('current').decode()]);
    return {images:seen.size,pairs,overflow:document.documentElement.scrollWidth-innerWidth};
   })()`);
   console.log(width,result,errors);
   if(result.pairs<33||result.overflow>0||errors.length)throw Error('Review layout');
   await sleep(210);
   const shot=await send('Page.captureScreenshot',{format:'png'});
   fs.writeFileSync(path.join(OUT,'gallery-'+width+'.png'),Buffer.from(shot.data,'base64'));
  }
  if(await run('!!document.querySelector(\'a[href="Wardrobe.html"]\')')){
   await send('Page.navigate',{url:require('node:url').pathToFileURL(path.join(reviewRoot,'Wardrobe.html')).href});
   await sleep(350);
   for(const [width,height] of [[1280,900],[390,844]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    const result=await run(`(async()=>{
     const paths=new Set();
     for(const m of horse.options){
      horse.value=m.value;list();
      for(const option of angle.options)for(const house of $('#house').options){
       angle.value=option.value;$('#house').value=house.value;update();await img.decode();
       if(img.naturalWidth!==3200||img.naturalHeight!==2200)throw Error(img.src);
       paths.add(img.src);
      }
     }
     focusCell(686);$('figure').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));
     if(index!==687||!$('output').textContent.endsWith('448 / 448'))throw Error('Navigation');
     horse.value='pony';list();angle.value='2';update();await img.decode();focusCell(46);
     return {sheets:paths.size,overflow:document.documentElement.scrollWidth-innerWidth};
    })()`);
    console.log(width,result,errors);
    if(result.sheets!==30||result.overflow>0||errors.length)throw Error('Armour review');
    const shot=await send('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(path.join(OUT,'armour-'+width+'.png'),Buffer.from(shot.data,'base64'));
   }
  }
  await send('Page.navigate',{url:require('node:url').pathToFileURL(path.join(reviewRoot,'Oven-Watch.html')).href});
  await sleep(300);
  for(const [width,height] of [[1280,900],[390,844]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   const guide=await run(`(async()=>{
    await Promise.all(Array.from(document.images,i=>i.decode()));
    return {photos:document.images.length,overflow:document.documentElement.scrollWidth-innerWidth};
   })()`);
   console.log(width,guide,errors);
   if(guide.photos<9||guide.overflow>0||errors.length)throw Error('Oven guide');
  }
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--canter-review')){
  await send('Page.navigate',{url:require('node:url').pathToFileURL(path.join(ROOT,'build/Steam-canter/index.html')).href});
  await sleep(450);
  for(const [width,height] of [[1280,900],[390,844]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   const result=await run(`(async()=>{
    const get=id=>document.getElementById(id);
    const load=img=>new Promise((ok,fail)=>{
     if(img.complete&&img.naturalWidth)return ok();
     img.onload=ok;img.onerror=()=>fail(Error(img.src));
    });
    const seen=new Set();
    for(const mode of ['brawl','ctf','siege']){
     get(mode).click();
     for(const size of get('size').options){
      get('size').value=size.value;get('size').onchange();
      for(const id of ['current','previous']){
       const x=get(id);await load(x);seen.add(x.src);
       if(x.naturalWidth!==Number(size.value))throw Error('Size '+x.src);
      }
     }
    }
    get('split').value=36;get('split').dispatchEvent(new Event('input'));
    if(get('still').style.getPropertyValue('--divider')!=='36%')throw Error('Slider');
    get('size').value='1280';get('size').onchange();
    get('film').click();
    return {images:seen.size,overflow:document.documentElement.scrollWidth-innerWidth,duration:get('movie').duration};
   })()`);
   console.log(width,result,errors);
   if(result.images!==30||result.overflow>0||errors.length)throw Error('Review layout');
   await sleep(210);
   const shot=await send('Page.captureScreenshot',{format:'png'});
   fs.writeFileSync(path.join(OUT,'gallery-'+width+'.png'),Buffer.from(shot.data,'base64'));
  }
  ws.close();chrome.kill();return;
 }
 const lantern=process.argv.includes('--lantern-review'),rally=process.argv.includes('--rally-review'),tally=process.argv.includes('--tally-review'),tide=process.argv.includes('--tide-review'),raster=process.argv.includes('--raster-review'),roost=process.argv.includes('--roost-review'),fletching=process.argv.includes('--fletching-review'),causeway=process.argv.includes('--causeway-review'),hinge=process.argv.includes('--hinge-review'),haft=process.argv.includes('--haft-review'),signal=process.argv.includes('--signal-review'),tabard=process.argv.includes('--tabard-review'),bramble=process.argv.includes('--bramble-review'),sluice=process.argv.includes('--sluice-review');
 if(lantern||rally||tally||tide||raster||roost||fletching||causeway||hinge||haft||signal||tabard||bramble||sluice||process.argv.includes('--crest-review')||process.argv.includes('--loggia-review')){
  const loggia=process.argv.includes('--loggia-review');
  await send('Page.navigate',{url:require('node:url').pathToFileURL(path.join(ROOT,lantern?(process.argv.includes('--portable')?'build/Steam-highhall/Review/index.html':'build/Steam-highhall/index.html'):rally?'build/Steam-rally/index.html':tally?'build/Steam-tally/index.html':tide?'build/Steam-tide/index.html':raster?'build/Steam-raster/index.html':roost?'build/Steam-roost/index.html':fletching?'build/Steam-fletching/index.html':causeway?'build/Steam-causeway/index.html':hinge?'build/Steam-hinge/index.html':haft?'build/Steam-haft/index.html':signal?'build/Steam-signal/index.html':tabard?'build/Steam-tabard/index.html':bramble?'build/Steam-bramble/index.html':sluice?'build/Steam-sluice/index.html':loggia?'build/Steam-loggia/index.html':'build/Steam-crest/index.html')).href});
  for(let i=0;i<60&&!await run("!!document.getElementById('study')?.onchange");i++)await sleep(80);
  for(const width of [1280,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:940,deviceScaleFactor:1,mobile:false});
   const data=await run(`(async()=>{
    const urls=new Set();
    // Chromium can defer decode() in a hidden Electron window. Exercise actual
    // loading and drawing there, and additionally wait for decode in Chrome.
    const probe=document.createElement('canvas');probe.width=probe.height=8;
    const loadShot=async(shot=document.getElementById('shot'))=>{
     if(!shot.complete)await new Promise((done,fail)=>{
      const finish=()=>{shot.onload=shot.onerror=null;done()};
      shot.onload=finish;shot.onerror=()=>fail(Error(shot.src));
     });
     if(!shot.naturalWidth||shot.currentSrc!==shot.src)throw Error('Image did not load '+shot.src);
     if(!${packaged})await shot.decode();
     probe.getContext('2d').drawImage(shot,0,0,8,8);
    };
    for(const button of document.querySelectorAll('nav button')){
     button.click();
     for(const opt of study.options){
     study.value=opt.value;study.onchange();await loadShot();
     if(${lantern||rally||tally||tide||raster}&&button.id==='cross'){
      const other=document.querySelector('#gpu'),bar=document.querySelector('#split');
      await loadShot(other);
      if(other.hidden||other.src===shot.src)throw Error('Missing comparison');
      bar.value=33;bar.dispatchEvent(new Event('input'));
      if(large.style.getPropertyValue('--divider')!=='33%')throw Error('No slider response');
      bar.value=50;bar.dispatchEvent(new Event('input'));
     }
     if(!shot.naturalWidth||shot.src!==large.href||button.getAttribute('aria-pressed')!=='true')throw Error(shot.alt);
     urls.add(shot.src);
    }}
    document.querySelector('nav button').click();study.selectedIndex=0;study.onchange();await loadShot();
    if(${lantern}){
      document.getElementById('prev').click();
      if(study.selectedIndex!==study.options.length-1)throw Error('Previous did not wrap');
      document.getElementById('next').click();
      if(study.selectedIndex!==0)throw Error('Next did not wrap');
      await loadShot();
    }
    return [urls.size,document.documentElement.scrollWidth-innerWidth];
   })()`);
   console.log(width,data,errors);
   if(data[0]!==(lantern?87:21)||data[1]>0||errors.length)throw Error('Battle gallery regression');
   const shot=await send('Page.captureScreenshot',{format:'png'});
   fs.writeFileSync(path.join(OUT,'gallery-'+width+'.png'),Buffer.from(shot.data,'base64'));
  }
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--beacon-review')){
  await send('Page.navigate',{url:require('node:url').pathToFileURL(path.join(ROOT,'build/Steam-beacon/index.html')).href});
  for(let i=0;i<70&&!await run("!!document.getElementById('pair')?.onchange");i++)await sleep(80);
  for(const width of [1280,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:940,deviceScaleFactor:1,mobile:false});
   const checks=await run(`(async()=>{
    let n=0;
    const pair=document.getElementById('pair');
    for(let i=pair.options.length-1;i>=0;i--){
     pair.selectedIndex=i;pair.onchange();
     for(const x of document.querySelectorAll('img')){await x.decode();if(!x.naturalWidth)throw Error('missing picture');}
     for(const b of document.querySelectorAll('button')){
      b.click();if(document.getElementById('slider').value!==b.dataset.pos)throw Error('slider');n++;
     }
    }
    document.querySelector('[data-pos="50"]').click();
    return {width:innerWidth,n,extra:document.documentElement.scrollWidth-innerWidth};
   })()`);
   if(checks.n!==18||checks.extra||errors.length)throw Error(JSON.stringify({checks,errors}));
   console.log(checks);
   const shot=await send('Page.captureScreenshot',{format:'png'});
   fs.writeFileSync(path.join(OUT,'compare-'+width+'.png'),Buffer.from(shot.data,'base64'));
  }
  ws.close();chrome.kill();return;
 }
 const ember=process.argv.includes('--ember-review');
 if(ember||process.argv.includes('--mantle-review')){
  await send('Page.navigate',{url:require('node:url').pathToFileURL(path.join(ROOT,ember?'build/Steam-ember/index.html':'build/Steam-mantle/index.html')).href});
  for(let i=0;i<70&&!await run("!!document.querySelector('section button')?.onclick");i++)await sleep(80);
  const results=[];
  for(const width of [1280,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:820,deviceScaleFactor:1,mobile:false});
   const checks=await run(`(async()=>{
    let n=0;
    for(const b of document.querySelectorAll('section button')){
     b.click();const img=b.closest('section').querySelector('img');await img.decode();
     if(img.alt!==b.textContent||!img.naturalWidth)throw Error('Bad preview');n++;
    }
    return {n,width:innerWidth,extra:document.documentElement.scrollWidth-innerWidth,duration:document.querySelector('video').duration};
   })()`);
   console.log(checks);results.push(checks);
   if(checks.n!==(ember?69:26)||checks.duration!==(ember?41:30)||checks.extra>0)throw Error('Gallery mismatch');
   if(ember){
    const data=await run(`(async()=>{
     const mounts=document.getElementById("look-mount"),pose=document.getElementById('look-action');
     for(const m of mounts.options)for(const a of pose.options){
      mounts.value=m.value;pose.value=a.value;mounts.onchange();
      if(CKArmour.stats().renderer!=='webgl2')throw Error('missing 3D model');
     }
     mounts.value='foot';pose.value='idle';mounts.onchange();
     document.getElementById('swap').click();document.getElementById('swap').click();
     document.getElementById('bench').scrollIntoView({block:'center'});
     await new Promise(r=>setTimeout(r,100));
     return [CKArmour.stats(),document.querySelectorAll('video')[1].duration];
    })()`);
    console.log(data);if(data[1]!==30)throw Error('story preview');
    const shot=await send('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(path.join(OUT,'fit-'+width+'.png'),Buffer.from(shot.data,'base64'));
   }
  }
  fs.writeFileSync(path.join(OUT,'checks.json'),JSON.stringify({results,errors}));
  if(errors.length)throw Error('Gallery exception');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--coronet')){
  await send('Page.navigate',{url:require('node:url').pathToFileURL(path.join(ROOT,'build/Steam-coronet/index.html')).href});
  for(let i=0;i<60&&!await run("!!document.getElementById('sheetLink')?.href");i++)await sleep(100);
  const report=await run(`(async()=>{
   let pairs=0,sheets=0,menus=0;
   const pick=(id,o)=>{el(id).value=o.value;el(id).onchange()};
   for(const a of el('arena').options)for(const m of el('mode').options){
    pick('arena',a);pick('mode',m);await Promise.all([el('old').decode(),el('current').decode()]);pairs++;
   }
   for(const [id,img] of [['houses','show'],['muster','army']])for(const b of el(id).children){
    b.click();await el(img).decode();menus++;
   }
   el('sheet').loading='eager';
   for(const h of el('house').options)for(const r of el('mount').options){
    pick('house',h);pick('mount',r);
    for(const a of el('angle').options){pick('angle',a);await el('sheet').decode();sheets++}
   }
   return {pairs,sheets,menus,duration:document.querySelector('video').duration};
  })()`);
  console.log(report,errors);fs.writeFileSync(path.join(OUT,'gallery.json'),JSON.stringify({report,errors}));
  if(errors.length||report.pairs!==48||report.sheets!==30||report.duration!==41)throw Error('Incomplete review');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--lantern-gallery')){
  await send('Page.navigate',{url:require('node:url').pathToFileURL(path.join(ROOT,'build/Steam-lanterns/index.html')).href});
  for(let i=0;i<50&&!await run("!!document.getElementById('original')");i++)await sleep(100);
  const info=await run(`(async()=>{
   const test=async (id,pics)=>{
    for(const b of el(id).children){
     b.click();
     for(const pic of pics)await el(pic).decode();
    }
   };
   el('gear').loading='eager';
   await test('which',['old','current']);
   await test('stages',['arena']);
   let sheets=0;
   for(const h of el('houses').children)for(const r of el('rides').children){
    h.click();r.click();
    await test('angle',['gear']);sheets+=el('angle').childElementCount;
   }
   return {sheets,video:document.querySelector('video').duration};
  })()`);
  console.log(info,errors);
  if(info.sheets!==30||info.video!==42.5||errors.length)throw Error('Gallery failed');
  ws.close();chrome.kill();return;
 }
 if(software||process.argv.includes('--context-loss'))await send('Page.enable');
 if(software&&packaged)await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
  // Electron can ignore renderer launch flags. Explicitly simulate unavailable WebGL.
  const real=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   return type==='webgl2'||type==='webgl'?null:real.call(this,type,...args);
  };
 })()`});
 if(process.argv.includes('--context-loss'))await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
  const actual=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   const ctx=actual.call(this,type,...args);
   if(type==='webgl2'&&ctx)(window.qaContexts??=new Set()).add(ctx);
   return ctx;
  }
 })()`});
 if(process.argv.includes('--welcome')){
  if(!packaged)throw Error('Needs isolated desktop');
  await send('Page.navigate',{url:'custard://game/index.html'});
  const waitFor=async expr=>{for(let n=0;n<120;n++){await sleep(100);if(await run(expr))return;}throw Error('Not ready '+expr)};
  await waitFor('!!document.querySelector("#firstLaunch:not([hidden])")');
  await sleep(550);
  const rows=[];
  for(const [width,height] of [[1280,720],[640,360],[390,844],[1920,1080]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   await sleep(380);
   const data=await run(`(()=>{
    const c=document.querySelector('#firstLaunch .panel');
    const rect=document.getElementById('onboardingJump').getBoundingClientRect();
    return {overflow:c.scrollWidth-c.clientWidth,scroll:c.scrollHeight-c.clientHeight,y:rect.y,bottom:rect.bottom,focus:document.activeElement.id}
   })()`);
   console.log(width,data);rows.push({width,height,...data});
   fs.writeFileSync(path.join(OUT,'welcome-'+width+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  }
  await run(`(()=>{const m=document.getElementById('onboardingMusic');m.value=27;m.dispatchEvent(new Event('input'));document.getElementById('onboardingFlash').click();document.getElementById('onboardingJump').click()})()`);
  await waitFor('!!document.querySelector("#menu:not([hidden])")');
  await send('Page.reload',{ignoreCache:true});await sleep(700);
  await waitFor('!!document.querySelector("#menu:not([hidden])")&&typeof document.getElementById("tSettings").onclick==="function"');
  const result=await run(`(()=>{document.getElementById('tSettings').click();return {music:document.getElementById('sMusic').value,reduced:document.getElementById('cFlash').checked}})()`);
  fs.writeFileSync(path.join(OUT,'welcome.json'),JSON.stringify({rows,result,errors},null,2));
  if(!result.reduced||result.music!=='27'||errors.length)throw Error('Onboarding persistence '+JSON.stringify({result,errors}));
  ws.close();chrome.kill();return;
 }
 await send('Page.navigate',{url:packaged?'custard://game/index.html?qa=1':'file:///'+path.join(ROOT,'index.html').replace(/\\/g,'/')+'?qa=1'});
 for(let i=0;i<80;i++){await sleep(100);if(await run('!!window.CK'))break;}
 await run('CK.freeze(true);CK.sprLoadAll()');
 // Offscreen Electron can leave decode promises pending after a successful load.
 // Require every asset and force a draw before entering the graphics tests.
 const loaded=`(()=>{
  const a=CKTournamentArt,list=[a.vale,CKChapterArt.sheet,a.company,a.palfrey,a.inlays,a.lantern,a.kitchenReserve,a.stageReserve];
  if(!list.every(img=>img?.complete&&img.naturalWidth&&img.naturalHeight))return false;
  const ctx=document.createElement('canvas').getContext('2d');
  for(const img of list)ctx.drawImage(img,0,0,12,12);
  return true;
 })()`;
 for(let i=0;i<125&&!await run(loaded);i++)await sleep(100);
 if(!await run(loaded))throw Error('Missing graphics assets');
 const active=process.argv.includes('--active');
 const finished=[],finish=process.argv.includes('--finish');
 const snap=async name=>{
  if(packaged && name.startsWith('scene-')){
   const data=await run("cinemaFrame.toDataURL().split(',')[1]");
   fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(data,'base64'));return;
  }
  for(let i=0;i<3;i++){
   await sleep(130);
   const png=Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64');
   if(png.subarray(-8).toString('hex')!=='49454e44ae426082')continue;
   fs.writeFileSync(path.join(OUT,name+'.png'),png);return;
  }
  throw Error('Incomplete capture '+name);
 };
 const check=async(expr)=>{if(!await run(expr))throw Error(expr);console.log('PASS',expr.slice(0,55))};
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});


 if(process.argv.includes('--fuses')){
  for(const [name,flash,t] of [['fresh',true,.13],['urgent',true,.93],['steady',false,.93]]){
   await run(`(()=>{
    CK.presentationSettings({whole:true,shake:1,flash:${flash}});
    CK.begin({map:'roof',mode:'teams',humans:1});CK.freeze(true);CK.adv(220);
    const g=CK.G();g.bombs=[542,699].map((x,i)=>({x,y:462-29*i,z:0,t:1+${t},fl:1,fuse:1,lvl:i+1}));
    CK.draw();
   })()`);
   await snap(name);
  }
  if(errors.length)throw Error('Fuse regression');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--readability')){
  await require('./ribbon-review.cjs')({OUT,errors,send,run,snap,sleep});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--follow-check')){
  const rows=[];
  for(const [width,height] of [[1280,720],[1024,768],[1920,810]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   await sleep(150);
   for(const [label,mode,humans,whole,shake] of [['combat','ffa',1,false,1],['pie','kotp',1,false,1],['pair','teams',2,false,1],['whole','ffa',1,true,1],['steady','ffa',1,false,0]]){
    const report=await run(`(()=>{
     CK.presentationSettings({whole:${whole},shake:${shake}});
     const g=CK.begin({map:'frost',mode:'${mode}',humans:${humans},arenaSize:'roomier'});
     CK.freeze(true);
     const hero=g.ents.find(e=>e.human===1);
     CK.draw();
     const probes=[];
     for(let n=0;n<32;n++){
      hero.x=70+(n%16)*84;hero.y=n<=15?147:801;g.clock+=.1;
      CK.draw();
      const {worldFit,camera:f,W,H}=CK.arenaGeometry();
      const x=hero.x*f.scale+f.offX,y=hero.y*f.scale+f.offY;
      if(x<=0||y<=0||x>=innerWidth||y>=innerHeight)throw Error('Out of view '+JSON.stringify([x,y,n,worldFit,f,W,H,innerWidth,innerHeight,document.querySelector("#stage").getBoundingClientRect()]));
      probes.push([x,y]);
     }
     const {worldFit,camera}=CK.arenaGeometry();
     CK.draw();CK.draw();
     return {probes,worldFit,camera,stable:JSON.stringify(camera)===JSON.stringify(CK.arenaGeometry().camera)};
    })()`);
    const zoom=report.camera.scale/report.worldFit.scale;
    console.log(width,height,label,zoom,report.stable);
    rows.push({width,height,label,zoom,...report});
    if(!report.stable||Math.abs(zoom-(label==='combat'?1.29:label==='pie'?1.17:1))>.002)throw Error('Follow check '+label);
    await snap(label+'-'+width);
   }
  }
  fs.writeFileSync(path.join(OUT,'camera.json'),JSON.stringify({rows,errors},null,2));
  if(errors.length)throw Error(JSON.stringify(errors));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--bank-check')){
  await send('Emulation.setDeviceMetricsOverride',{width:960,height:600,deviceScaleFactor:1,mobile:false});
  const cases=[];
  for(const [map,over] of [['dungeon',false],['dungeon',true],['frost',false],['factory',false],['roof',false],['bog',false],['courtyard',false]]){
   await run("CK.begin({map:'"+map+"',mode:'ffa',humans:1});CK.freeze(true);CK.adv(246);CK.G().over="+over+";CK.draw();0");
   await sleep(135);
   const count=map==='dungeon'?180:18;
   const data=await run(`(()=>{
    const g=CK.G(),before=g.parts.length,clock=g.clock;
    for(let i=0;i<${count};i++)CK.draw();
    return {before,after:g.parts.length,clockDelta:g.clock-clock,tiles:g.grid.flat().filter(t=>t==='L').length};
   })()`);
   cases.push({map,over,count,...data});
   console.log(map,over,count,data);
  }
  fs.writeFileSync(path.join(OUT,'repaints.json'),JSON.stringify({cases,errors},null,2));
  if(errors.length||cases.some(c=>c.clockDelta!==0||c.before!==c.after)||!cases[0].tiles)throw Error('Rendering changed the frozen simulation');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--apron')){
  const rows=[];
  for(const [width,height] of [[1280,720],[1920,810],[1280,800],[1024,768],[390,844]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   await run("CK.presentationSettings({whole:true,shake:0});CK.begin({map:'factory',mode:'ffa',humans:1});CK.freeze(true);CK.adv(275)");
   await sleep(285);
   const row=await run(`(()=>{
    const g=CK.G(),canvas=document.getElementById('game'),c=canvas.getContext('2d');
    const {W,H,worldFit:f}=CK.arenaGeometry();
    const side=f.x>f.y,x=side?-f.x/f.scale*.5:W*.37,y=side?H*.37:-f.y/f.scale*.5;
    const sample=(a=x,b=y)=>Array.from(c.getImageData(Math.floor(a*f.scale+f.x),Math.floor(b*f.scale+f.y),1,1).data);
    CK.draw();const before=sample();
    const probe={kind:'probe',x,y,size:14,life:1,max:1,col:'#15ff00'};
    g.parts.push(probe,{...probe,x:W*.51,y:H*.48});
    CK.draw();const after=sample(),positive=sample(W*.51,H*.48);g.parts.splice(-2);
    return {w:innerWidth,h:innerHeight,margin:Math.max(f.x,f.y),side,before,after,positive};
   })()`);
   console.log(row);rows.push(row);
   // GPU compositing can dither the backdrop by one level after readback.
   if(row.positive[1]<200||row.positive[0]>120)throw Error('Probe invisible inside the world');
   if(row.margin>5&&row.before.some((v,k)=>Math.abs(v-row.after[k])>3))throw Error('Escaped debris');
   await snap('frame-'+width+'x'+height);
  }
  fs.writeFileSync(path.join(OUT,'margin.json'),JSON.stringify({rows,errors},null,2));
  if(errors.length)throw Error('Frame exceptions');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--crossing-study')){
  const data=[];
  for(const [width,height] of [[1280,720],[800,500],[480,320],[1920,1080]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   await run(`(()=>{CK.toMenu();const a=CK.adventure;for(const k of CKCampaign.nodes)a.campaign.save.results[k.id]={spoons:[true,false,false],attempts:1};a.launch('guard',false);CK.freeze(true);return true})()`);
   await sleep(300);
   for(let k=0;k<70&&!await run('CK.draw();CKChapterArt.framed()');k++)await sleep(65);
   if(!await run('CKChapterArt.framed()'))throw Error('Crossing field did not decode');
   for(const [shot,space,wind] of [['meet',430,0],['guard',91,.86],['clash',38,0],['apart',680,0]]){
    const info=await run(`(()=>{
     const g=CK.G(),r=CK.adventure.campaign.run,b=r.guard,p=r.player;
     const d=${space};
     Object.assign(p,{x:608-d/2,y:441,face:.04,blocking:${wind>0},protect:0});
     Object.assign(b,{x:608+d/2,y:445,face:Math.PI,blocking:${wind===0},protect:0,campaignTell:${wind>0},campaignWindup:${wind}});
     r.blocks=${shot==='clash'?2:0};if('${shot}'!=='meet')g.banner=null;
     CK.freeze(false);CK.adventure.ui.refresh();CK.freeze(true);
     for(let k=0;k<19;k++){g.clock+=.1;CK.draw()}
     const h=document.querySelector('#campaignHUD'),rect=h.getBoundingClientRect();
     return {text:h.textContent,box:[rect.x,rect.y,rect.width,rect.height],hidden:h.hidden,...CKArmour.stats()};
    })()`);
    if(info.hidden||info.cpuFault||!software&&info.renderer!=='webgl2')throw Error(JSON.stringify(info));
    data.push({shot,width,...info});await snap(shot+'-'+width);
   }
  }
  fs.writeFileSync(path.join(OUT,'crossing.json'),JSON.stringify({data,errors},null,2));
  if(errors.length)throw Error(JSON.stringify(errors));
  console.log(data.length,'crossing frames');ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--tell-study')){
  const row=[];
  for(const id of ['banquet','guard','rind']){
   await run(`(()=>{CK.toMenu();const a=CK.adventure;for(const k of CKCampaign.nodes)a.campaign.save.results[k.id]={spoons:[true,false,false],attempts:1};a.launch('${id}',false);CK.freeze(true);return CKChapterArt.ready('${id}').then(()=>true)})()`);
   await sleep(235);
   const marshal=id==='rind';
   for(const width of [1280,800]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:width===1280?720:500,deviceScaleFactor:1,mobile:false});
    await sleep(180);
    for(const [name,progress] of (marshal?[['approach',0],['gather',.34],['raised',.79],['drop',.97],['recover',1.18],['open',1.59],['sweep',.75]]:[['wait',0],['coil',.46],['block',.93],['hit',1.03],['stunned',1.18]])){
     const data=await run(`(()=>{
      const r=CK.adventure.campaign.run,g=CK.G(),b=r.boss||r.guard||g.ents[1],p=${progress},marshal=${marshal},sweep='${name}'==='sweep';
      Object.assign(r.player,{x:544,y:440,face:.04});
      Object.assign(b,{x:marshal?759:634,y:445,face:Math.PI,blocking:p===0,stun:p===1.18&&!marshal?.32:0,charge:0,swing:p===1.03?.121:0,swingKind:'light',swingDur:.22,campaignTell:!marshal&&p>0&&p<1,campaignWindup:p});
      if(!marshal&&!r.guard)Object.assign(g.ents[2],{x:574,y:521,face:-1.87,campaignTell:p>0&&p<1,campaignWindup:p*.63});
      if(marshal){
       r.phase=sweep?1:0;
       Object.assign(b,{phase:r.phase,step:p===0?'stalk':p>1?'exhausted':'warn',target:{x:547,y:435},warnMax:1.15,recoveryMax:2.8,timer:p<1?(1-p)*1.15:2.8-(p-1)});
      }
      g.banner=null;CK.adventure.ui.refresh();CK.draw();return CKArmour.stats();
     })()`);
     if(data.cpuFault||software&&!data.cpu?.casts||!software&&data.renderer!=='webgl2')throw Error(JSON.stringify(data));
     row.push([id,width,name,data.renderer]);
     await snap(id+'-'+width+'-'+name);
    }
   }
  }
  fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify({row,errors},null,2));
  if(errors.length)throw Error(errors.join(', '));console.log(row.length,'combat shots');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--bakers')){
  await require('./bakers.cjs')({send,run,snap,sleep,errors});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--stalls')){
  await run(`(()=>{CK.toMenu();const a=CK.adventure;for(const k of CKCampaign.nodes)a.campaign.save.results[k.id]={spoons:[true,false,false],attempts:1};a.launch('puddings',false);CK.freeze(true);return CKChapterArt.ready('bakery').then(()=>true)})()`);
  for(const width of [1280,800]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:width===1280?720:500,deviceScaleFactor:1,mobile:false});
   await sleep(170);
   for(let i=0;i<3;i++){
    const data=await run(`(()=>{
     const r=CK.adventure.campaign.run,s=r.stands;
     r.warnings=[];
     s.forEach((q,n)=>{const k=(n+${i})%3;q.hp=[0,4,2][k];q.barricade=k===1;
      if(k===2)for(const t of [.17,.9])r.warnings.push({x:q.x,y:q.y,t,max:1.4,actor:t<.2?1:2});});
     CK.adventure.ui.refresh();CK.draw();return CKArmour.stats();
    })()`);
    if(data.cpuFault||software&&!data.cpu?.casts||!software&&data.renderer!=='webgl2')throw Error(JSON.stringify(data));
    await snap('station-'+width+'-'+i);
   }
  }
  if(errors.length)throw Error(errors.join(', '));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--duel')||process.argv.includes('--sightline')){
  const set=process.argv.includes('--sightline')?(process.argv.includes('--steve')?'steve':'biscuit'):'guard';
  await run(`(()=>{CK.toMenu();const a=CK.adventure;for(const k of CKCampaign.nodes)a.campaign.save.results[k.id]={spoons:[true,false,false],attempts:1};a.launch('${set}',false);CK.freeze(true);return CKChapterArt.ready('${set}').then(()=>true)})()`);
  const frames=[];
  for(const [name,width,height,positions] of [
   ['opening',1280,720,[280,440,720,440]],['close',1280,720,[430,430,556,465]],
   ['separate',1280,720,[95,195,1150,722]],['small',800,500,[540,443,655,446]],
   ['reverse',1280,720,[792,428,600,440]],['whole',1280,720,[430,430,556,465]],['steady',1280,720,[430,430,556,465]]
  ]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   await sleep(100);
   const result=await run(`(()=>{
    CK.presentationSettings({whole:${name==='whole'},shake:${name==='steady'?0:1}});
    const r=CK.adventure.campaign.run,g=CK.G(),[a,b,c,d]=${JSON.stringify(positions)};
    Object.assign(r.player,{x:a,y:b});
    let target=r.guard||r.archer;
    if('${set}'==='steve'){
     r.g.grid[8][9]='.';r.eggOpened=.5;r.route='${name}'==='reverse'?1:0;
     r.player.fx.steve=8;target=r.gates[r.route];
     Object.assign(r.player,{face:'${name}'==='reverse'?Math.PI:0,walk:2.2,vx:220,chickSkin:'golden'});
    }else{
     Object.assign(target,{x:c,y:d});
     if(r.archer)Object.assign(r.archer,{nock:1,face:Math.atan2(b-d,a-c)});
    }
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
    let mat;
    proto.drawImage=function(img,...args){if(img.src?.endsWith('field-${set}.webp'))mat=this.getTransform();return draw.call(this,img,...args);};
    try{for(let k=0;k<${name==='opening'?1:22};k++){g.clock+=.08;CK.draw()}}finally{proto.drawImage=draw}
    const view=document.getElementById('game'),inside=(x,y)=>x*mat.a+mat.e>=0&&x*mat.a+mat.e<=view.width&&y*mat.d+mat.f>0&&y*mat.d+mat.f<=view.height;
    return {name:'${name}',scale:mat.a/Math.min(view.width/1280,view.height/800),inside:inside(a,b)&&inside(target.x,target.y),renderer:CKArmour.stats().renderer};
   })()`);
   console.log(result);frames.push(result);await snap(name);
  }
  fs.writeFileSync(path.join(OUT,'duel.json'),JSON.stringify({frames,errors},null,2));
  if(errors.length||frames.some(f=>!f.inside||f.renderer!=='webgl2')||frames[1].scale<(set==='guard'?1.6:1.34)||frames.slice(-2).some(f=>Math.abs(f.scale-1)>.001))throw Error('Duel framing');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--keycaps')){
  for(const [name,mode,count] of [['solo','ffa',1],['race','race',1],['seats','teams',2],['pad','flags',2]]){
   await run(`(()=>{
    CK.toMenu();CK.setSeats(null);CK.begin({mode:'${mode}',map:'courtyard',humans:${count}});
    if('${name}'==='pad')Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{index:0,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))}]});
    if(${count}===2)CK.setSeats([{dev:'kb1'},'${name}'==='pad'?{dev:'pad',idx:0}:{dev:'kb2'}]);
    document.getElementById('pauseBtn').hidden=false;
    CK.G().clock=.1;CK.draw();
   })()`);
   for(const [width,height] of [[1280,800],[800,500]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await sleep(200);await run('CK.draw();0');await snap(name+'-'+width);
   }
  }
  console.log(errors);if(errors.length)throw Error('HUD runtime errors');ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--draw-release')){
  const body=fs.readFileSync(path.join(__dirname,'draw-release.body.js'),'utf8');
  const {rows,line,image}=await run('('+body+')()');
  fs.writeFileSync(path.join(OUT,'draw.png'),Buffer.from(image,'base64'));
  const count=rows.length,jumps=rows.filter(r=>r.release.some(n=>n>.00001)).length;
  const worst=key=>[0,1,2,3,4].map(i=>Math.max(...rows.map(r=>r[key][i])));
  const result={count,jumps,release:worst('release'),next:worst('next')};
  console.log(JSON.stringify(result));
  fs.writeFileSync(path.join(OUT,'draw.json'),JSON.stringify({result,rows,errors}));
  if(errors.length||count!==1008||line!==6||(!process.argv.includes('--record-only')&&(jumps||result.next.some(n=>!Number.isFinite(n)||n>.00001))))throw Error('Heavy release regression');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--blade-visibility')){
  const body=fs.readFileSync(path.join(__dirname,'blade-visibility.body.js'),'utf8');
  await run("CK.toMenu(); CK.freeze(true);0");
  const {rows,small,sampleCount}=await run('('+body+')(true,'+process.argv.includes('--full-reach')+')'),sets=rows.flatMap(r=>r.results);
  if(sampleCount)fs.writeFileSync(path.join(OUT,'mounted-reference.png'),Buffer.from(small,'base64'));
  const counts={checks:sets.length,hidden:sets.filter(x=>!x.n).length,faint:sets.filter(x=>x.n<16).length,clipped:sets.filter(x=>x.touch).length};
  fs.writeFileSync(path.join(OUT,'weapons.json'),JSON.stringify({counts,rows,errors}));
  console.log(counts);
  if(errors.length||sets.length!==6048||sampleCount!==9||counts.hidden||counts.clipped)throw Error('Weapon audit incomplete or missing weapon');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--portrait-light')){
  await require('./portrait-light.cjs')({OUT,run,errors,software});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--cast-retry')){
  if(!packaged||!process.argv.includes('--context-loss'))throw Error('Use --packaged --context-loss');
  await require('./cast-retry.cjs')({OUT,run,errors});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--story-fault')){
  await require('./story-fault.cjs')({OUT,run,snap,errors});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--restore-stage')){
  if(!packaged||!process.argv.includes('--context-loss'))throw Error('Use --packaged --context-loss');
  await require('./restore-stage.cjs')({OUT,run,errors});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--inserts')){
  await require('./film-inserts.cjs')({OUT,run,errors,software});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--rehearsal')){
  await require('./rehearsal.cjs')({OUT,run,errors,software});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--theatre-sizes')){
  const records=[];
  await run("CK.toMenu();CK.freeze(true);for(const k of CKCampaign.nodes)CK.adventure.campaign.save.results[k.id]={spoons:[true,false,false],attempts:1};0");
  for(const [width,height] of [[1280,720],[1920,1080],[1280,800],[1024,576],[800,600],[960,540],[1366,768]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   await sleep(130);
   const rows=await run(`(()=>{
    const a=CK.adventure,records=[];
    for(const n of CKCampaign.nodes){
     a.ui.brief(n.id,false);
     const panel=document.querySelector('#campaignStory .campaign-panel');
     const bar=panel.querySelector('input[type=range]');
     for(const val of [1,Number(bar.max)*.68,Number(bar.max)]){
      bar.value=val;bar.dispatchEvent(new Event('input'));
      const film=panel.querySelector('canvas').getBoundingClientRect();
      const buttons=Array.from(panel.querySelectorAll('button')).filter(b=>b.offsetWidth);
      const off=buttons.some(b=>{const r=b.getBoundingClientRect();return r.x<0||r.right>innerWidth+1||r.bottom>innerHeight+1||r.y<0});
      records.push({id:n.id,val,width:innerWidth,height:innerHeight,film:Math.round(Math.min(film.height,film.width*.56)),off,overflow:Math.max(0,panel.scrollHeight-panel.clientHeight,panel.scrollWidth-panel.clientWidth)});
     }
    }
    a.ui.brief('steve',false);
    const bar=document.querySelector('#campaignStory input[type=range]');
    bar.value=10.6;bar.dispatchEvent(new Event('input'));
    return records;
   })()`);
   records.push(...rows);
   console.log(width,height,rows[0].film,Math.max(...rows.map(r=>r.overflow)),rows.filter(r=>r.off).length);
   await snap('theatre-'+width+'-'+height);
  }
  fs.writeFileSync(path.join(OUT,'sizes.json'),JSON.stringify({records,errors},null,2));
  if(errors.length||records.some(r=>r.off||r.overflow>1))throw Error('Theatre bounds');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--raster-audit')){
  const data=await run(`(()=>{
   CK.toMenu();CK.freeze(true);
   const people=Array.from({length:100},(_,i)=>CK.mkKnight({id:i+1,face:i*.319,house:['custardia','angel','rice'][i%3],color:['#ffc145','#f575ad','#26a9ca'][i%3],kit:{helm:['great','horned','crest','sallet'][i%4],metal:'steel',plume:'brush',visor:'closed'},regimentRole:['vanguard','ranger','support','engineer'][i%4],vx:131}));
   people.forEach((e,i)=>{if(i%4===1){e.wpn={kind:'bow'};e.nock=.75;}});
   const cv=document.createElement('canvas');cv.width=1500;cv.height=1500;const c=cv.getContext('2d');
   const rows=[];
   for(const n of [2,8,40,100]){
    const ms=[],actors=people.slice(0,n),startCPU=CKArmour.stats().cpu;
    for(let f=0;f<10;f++){
     for(const a of actors){
      a.walk=f*.19;
      if(${process.argv.includes('--active-raster')}){
       a.swing=.23-f*.014;
       a.waterDepth=a.id%3===1?1:0;
       a.meleeLight=a.id%3===2?.85:-.12;
       a.x=a.id*16;a.y=240;
      }
     }
     const start=performance.now();
     if(!CKArmour.prepare(actors,f/60,false,{beat:e=>({phase:'active',p:f*.1}),scene:'bog',world:{width:1600,height:600},mounted:e=>e.id%5===0?'pony':e.id%7===0?'steve':'',winner:()=>false}))throw Error(JSON.stringify(CKArmour.stats()));
     ms.push(+(performance.now()-start).toFixed(2));
    }
    ms.sort((a,b)=>a-b);
    const endCPU=CKArmour.stats().cpu;
    rows.push({n,median:ms[5],max:ms[9],...(endCPU?{
     casts:endCPU.casts-(startCPU?.casts||0),triangles:endCPU.triangles-(startCPU?.triangles||0)
    }:{})});
   }
   for(const [i,e] of people.entries()){
    c.save();c.translate(75+i%10*150,Math.floor(i/10)*150+114);
    if(!CKArmour.draw(c,e,20,false))throw Error('missing actor '+i);
    c.restore();
   }
   return {rows,stats:CKArmour.stats(),pixels:cv.toDataURL().split(',')[1]};
  })()`);
  fs.writeFileSync(path.join(OUT,'cast.png'),Buffer.from(data.pixels,'base64'));delete data.pixels;
  fs.writeFileSync(path.join(OUT,'measure.json'),JSON.stringify({data,errors},null,2));
  console.log(JSON.stringify(data.rows),JSON.stringify(data.stats));
  if(errors.length||data.stats.cpuFault||software&&!(data.stats.cpu?.casts>0))throw Error(JSON.stringify(errors));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--understudy')){
  await require('./understudy.cjs')({OUT,run,errors});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--prop-reserve')){
  const data=await run(`(()=>{
   CK.toMenu();CK.freeze(true);
   const a=document.createElement('canvas');a.width=1536;a.height=1024;
   const c=a.getContext('2d');
   ['coopBack','coopFront','yolkKey','dray','tray','bow_shaft'].forEach((scenery,i)=>{
    const o={scenery,storyPose:true,scale:100,x:i%3*512+256,y:Math.floor(i/3)*512+256,turn:scenery==='dray'?-.21:0};
    if(!CKArmour.stage(c,[o]))throw Error('reserve '+scenery);
   });
   return a.toDataURL().split(',')[1];
  })()`);
  fs.writeFileSync(path.join(OUT,'reserve.png'),Buffer.from(data,'base64'));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--threshold')){
  await require('./threshold.cjs')({OUT,run,errors});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--archery-reel')){
  await require('./archery-reel.cjs')({OUT,run,errors});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--fletcher')){
  await require('./fletcher.cjs')({OUT,run,errors});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--tabards')){
  await require('./tabards.cjs')({OUT,errors,run});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--companies')){
  await require('./companies.cjs')({OUT,errors,run,snap});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--soak-build')){
  await run('CK.toMenu();CK.freeze(false);0');
  const soak=process.argv.includes('--mixed')?require('./soak-tour.cjs'):require('./soak.cjs');
  await soak({evalJs:run,OUT,sleep,chromePid:chrome.pid,packaged,errors});
  if(errors.length)throw Error(JSON.stringify(errors));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--crowd-audit')||process.argv.includes('--wardrobe-audit')){
  await require('./ember-audit.cjs')({OUT,errors,run});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--saddle')){
  await run("CK.toMenu();CK.freeze(true);CK.begin({map:'courtyard',mode:'ffa',humans:1});CK.freeze(true);0");
  const body=fs.readFileSync(path.join(__dirname,'saddle.body.js'),'utf8'),data=[];
  for(const mount of ['pony','steve']){
   const {pixels,...row}=await run(body+'("'+mount+'")');
   fs.writeFileSync(path.join(OUT,mount+'.png'),Buffer.from(pixels,'base64'));
   console.log(JSON.stringify(row));data.push(row);
  }
  fs.writeFileSync(path.join(OUT,'contact.json'),JSON.stringify({data,errors},null,2));
  for(const r of data)if(r.boardGap[1]>.002||r.ground.some(x=>Math.abs(x)>.0001)||r.capacities.some(c=>c.size!==c.ready))throw Error('Contact or capacity '+JSON.stringify(r));
  if(errors.length)throw Error(JSON.stringify(errors));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--supper-film')){
  await send('Emulation.setDeviceMetricsOverride',{width:1536,height:864,deviceScaleFactor:1,mobile:false});
  await run('CK.toMenu();document.getElementById("tAdventure").click();0');
  await sleep(410);
  const rect=await run(`(async()=>{
   const a=CK.adventure;
   a.campaign.restore({results:Object.fromEntries(CKCampaign.nodes.map(n=>[n.id,{spoons:[true,false,false]}])),sharedBun:true,ovenMemory:'pip-kept'});
   a.ui.homecomingHook(()=>{},true,'spoon');
   document.querySelector('#campaignStory .campaign-story-actions button').click();
   const art=CKTournamentArt;
   await Promise.all([...art.return,...art.supper,art.nightShift,art.supperTable,art.place].map(p=>p.decode()));
   await document.fonts.ready;
   const seek=document.querySelector('#campaignStory input[type=range]');seek.step='any';
   const a1=document.querySelector('#campaignStory canvas').getBoundingClientRect();
   const r=document.querySelector('#campaignStory .campaign-captions').getBoundingClientRect();
   return {x:Math.floor(a1.left),y:Math.floor(a1.top),width:Math.round(a1.width/2)*2,height:Math.ceil((Math.max(a1.bottom,r.bottom)-a1.top)/2)*2,scale:1};
  })()`);
  console.log(rect);await sleep(350);
  const frames=[],fps=24;
  for(let i=0;i<35*fps;i++){
   const row=await run(`(()=>{
    const root=document.getElementById('campaignStory'),seek=root.querySelector('input');
    seek.value='${i/fps}';seek.dispatchEvent(new Event('input'));
    return {t:+root.querySelector('canvas').dataset.time,line:root.querySelector('.campaign-captions').textContent,cue:CK.musicState().cue,fault:CKArmour.stats().fault};
   })()`);
   if(row.fault||Math.abs(row.t-i/fps)>.001||!row.line)throw Error(JSON.stringify(row));
   const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:96});
   fs.writeFileSync(path.join(OUT,String(i).padStart(4,'0')+'.jpg'),Buffer.from(shot.data,'base64'));
   if(!frames.length||frames.at(-1).cue!==row.cue||frames.at(-1).line!==row.line){frames.push(row);console.log(i,row);}
  }
  fs.writeFileSync(path.join(OUT,'film.json'),JSON.stringify({frames,rect,fps,errors},null,2));
  if(errors.length)throw Error(JSON.stringify(errors));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--parcel')){
  const old=process.argv.includes('--baseline-65'),shots=[];
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  await run('CK.toMenu();document.getElementById("tAdventure").click();0');
  await sleep(420);
  for(const [vow,bun] of [['diversion',false],['spoon',true],['bridge',false],['tray',true],['direct',false]]){
   await run(`(()=>{
    const a=CK.adventure;
    a.campaign.restore({results:Object.fromEntries(CKCampaign.nodes.map(n=>[n.id,{spoons:[true,false,false]}])),sharedBun:${bun},ovenMemory:'pip-kept'});
    if('${vow}'==='diversion')a.ui.diversion(()=>{});
    else a.ui.homecomingHook(()=>{},true,'${vow}'==='direct'?undefined:'${vow}');
    document.querySelector('#campaignStory .campaign-story-actions button').click();
   })()`);
   await sleep(310);
   const beats=vow==='diversion'?[['son',9.25,9.25],['home',11.6,11.6]]:[['door',5.7,6.8],['parcel',8.45,9.5],['pip',10.3,12.7],['mabel',11.2,15.8],['choice',13.8,21.8],['vow',15.4,23.4],['supper',16.25,28.6],...old?[]:[['question',31.1,31.1],['offer',34.6,34.6]]];
   for(const [beat,before,after] of beats){
    const t=old?before:after;
    const row=await run(`(()=>{
     const root=document.querySelector('#campaignStory'),seek=root.querySelector('input[type=range]');
     seek.value='${t}';seek.dispatchEvent(new Event('input'));
     const cap=root.querySelector('.campaign-captions'),panel=root.querySelector('.campaign-panel');
     return {line:cap.textContent,cue:CK.musicState().cue,overflow:panel.scrollWidth-panel.clientWidth,renderer:CKArmour.stats().renderer,fault:CKArmour.stats().fault};
    })()`);
    if(!row.line||(row.fault&&!(software&&row.fault==='WebGL 2 unavailable'&&row.renderer==='fallback'))||row.overflow>1||!old&&((beat==='parcel'&&!row.line.includes('Bent'))||(beat==='supper'&&!row.line.includes('under the table'))))throw Error(JSON.stringify(row));
    if(!old&&row.cue!==(vow==='diversion'?'winch':t<8?'half-bun':t<24.5?'bakery':'credits'))throw Error('Score '+JSON.stringify(row));
    shots.push({vow,bun,beat,t,...row});await snap(vow+'-'+beat);
   }
  }
  fs.writeFileSync(path.join(OUT,'parcel.json'),JSON.stringify({shots,errors},null,2));
  if(errors.length)throw Error(JSON.stringify(errors));
  console.log(shots.length,'homecoming shots');ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--supper')){
  await run("CK.toMenu();document.getElementById('tAdventure').click();0");
  await sleep(475);
  for(const memory of ['alf-kept','alf-lost','pip-kept','pip-lost']){
   await run(`(()=>{
    const a=CK.adventure;
    a.campaign.restore({results:Object.fromEntries(CKCampaign.nodes.map(n=>[n.id,{spoons:[true,false,false]}])),ovenMemory:'${memory}'});
    a.ui.homecomingHook(()=>{},true,'spoon');
    document.querySelector('#campaignStory .campaign-story-actions button').click();
   })()`);
   await sleep(320);
   for(const t of [.6,2.15]){
    const data=await run(`(()=>{
     const seek=document.querySelector('#campaignStory input[type=range]');
     seek.value='${t}';seek.dispatchEvent(new Event('input'));
     return {text:document.querySelector('.campaign-captions').textContent,...CKArmour.stats()};
    })()`);
    console.log(memory,t,data);
    if(!data.text.toLowerCase().startsWith(memory.split('-')[0])||data.renderer!=='webgl2'||data.fault)throw Error('bad supper');
    await sleep(100);await snap(memory+'-'+t);
   }
  }
  if(errors.length)throw Error(JSON.stringify(errors));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--film-controls')){
  const results=[];
  await run("CK.toMenu();tAdventure.click();CK.adventure.campaign.restore({results:Object.fromEntries(CKCampaign.nodes.map(n=>[n.id,{spoons:[true,false,false]}]))});0");
  for(const [width,height] of [[1280,720],[800,500],[390,844],[1920,1080],[1024,576],[1280,800]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   for(const id of ['guard','rind']){
    await run("CK.adventure.open('"+id+"');CK.adventure.ui.brief('"+id+"');0");
    await sleep(270);
    await run("document.querySelector('#campaignStory .campaign-story-actions button').click();0");
    for(const state of ['paused','complete']){
     const entry=await run(`(()=>{
      const root=document.querySelector('#campaignStory'),panel=root.querySelector('.campaign-panel');
      const seek=root.querySelector('input[type=range]'),canvas=root.querySelector('canvas'),done='${state}'==='complete';
      seek.value=done?seek.max:'2.4';seek.dispatchEvent(new Event('input'));
      const rect=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(Math.round)};
      const actions=[...root.querySelectorAll('button')].filter(b=>b.offsetWidth&&!b.disabled).map(b=>[b.textContent,...rect(b)]);
      return {play:canvas.dataset.playback,actions,caption:rect(root.querySelector('.campaign-captions')),canvas:rect(canvas),overflow:panel.scrollWidth-panel.clientWidth,vertical:panel.scrollHeight-panel.clientHeight};
     })()`);
     if(entry.play!==state||!entry.actions.some(a=>a[0]===(state==='paused'?'Resume scene':'Start encounter')))throw Error(JSON.stringify(entry));
     results.push({id,width,height,state,...entry});
     if(state==='paused'||id==='guard')await snap(id+'-'+width+'-'+height+'-'+state);
    }
    await run("document.querySelector('#campaignStory .campaign-story-actions button:nth-child(2)').click();0");
    await sleep(115);
    if(!await run("document.querySelector('#campaignStory canvas').dataset.playback==='playing'"))throw Error('Replay failed');
   }
  }
  fs.writeFileSync(path.join(OUT,'controls.json'),JSON.stringify({results,errors},null,2));
  console.log(results.length,'samples. Offscreen or overflow',JSON.stringify(results.filter(r=>r.overflow>1||r.vertical>1||r.actions.some(([_,x,y,w,h])=>x<0||x+w>r.width+1||y+h>r.height+1)).map(r=>[r.id,r.width,r.overflow,r.vertical])));
  if(errors.length)throw Error(errors.join(' '));ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--booklet')){
  await run("CK.toMenu();document.getElementById('tAdventure').click();0");
  await sleep(630);await snap('opening');
  const chapters=await run("CKCampaign.nodes.map(n=>n.id)");
  await run("CK.adventure.campaign.restore({results:Object.fromEntries(CKCampaign.nodes.map(n=>[n.id,{spoons:[true,false,false],attempts:1}]))});0");
  for(const id of chapters){
   await run("CK.adventure.open('"+id+"');0");
   await sleep(395);await snap('page-'+id);
   if(id==='rind'||id==='guard'){
    await run("CK.adventure.ui.brief('"+id+"');0");await sleep(390);await snap('story-'+id);
   }
  }
  await run("CK.adventure.stop();CK.toMenu();tFactionBattle.click();CK.massBattle().qa.startPractice({mode:'brawl',teamSize:4});CK.massBattle().qa.captureMode(true);0");
  const keys=await run(`(()=>{
   const result={},qa=CK.massBattle().qa;
   const fake=Array.from({length:17},()=>({pressed:false}));
   Object.defineProperty(navigator,'getGamepads',{value:()=>[{connected:true,index:0,mapping:'standard',axes:[0,0,0,0],buttons:fake}]});
   for(const [button,expected] of [[0,'attack'],[7,'attack'],[1,'dash'],[4,'dash'],[2,'guard'],[5,'guard'],[6,'guard'],[3,'ability'],[13,'moveY'],[14,'moveX']]){
    fake[button].pressed=true;const cmd=qa.readInput();fake[button].pressed=false;qa.readInput();
    if(!cmd[expected])throw Error('Wrong action '+button);
    result[button]=expected;
   }
   return result;
  })()`);
  fs.writeFileSync(path.join(OUT,'review.json'),JSON.stringify({chapters,keys,errors},null,2));
  if(errors.length)throw Error(errors.join(', '));console.log(keys);
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--portraits')){
  await run("CK.toMenu();document.getElementById('tAdventure').click();0");
  const rows=[];
  for(const width of [1280,800,390]){
   const height=width===1280?720:width===800?600:844;
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   for(const id of ['banquet','puddings','guard','biscuit','bridge','stirling','steve','rind']){
    await run(`(()=>{
     const a=CK.adventure;
     for(const k of CKCampaign.nodes)a.campaign.save.results[k.id]={spoons:[true,false,false],attempts:1};
     a.ui.open('${id}');
    })()`);
    for(let i=0;i<40&&!await run("Array.from(document.querySelectorAll('#campaignMap .folio img')).every(i=>i.complete&&i.naturalWidth)");i++)await sleep(50);
    const row=await run(`(()=>{
     const map=document.getElementById('campaignMap'),p=map.querySelector('.campaign-panel');
     const b=p.querySelector('.folio-play'),plate=p.querySelector('.folio-scene img');
     if(!plate.naturalWidth)throw Error('Missing chapter image');
     const node=p.querySelector('.campaign-node[aria-pressed=true]');
     node.focus();node.scrollIntoView({block:'nearest'});
     const box=node.getBoundingClientRect(),focus=node===document.activeElement&&box.top>=0&&box.bottom<=innerHeight;
     p.scrollTop=0;b.focus({preventScroll:true});
     return {id:'${id}',img:plate.src.split('/').pop(),width:innerWidth,focus,h:b.offsetHeight,bottom:b.getBoundingClientRect().bottom,over:p.scrollWidth-p.clientWidth};
    })()`);
    console.log(JSON.stringify(row));rows.push(row);
    if(row.img!=='chapter-'+id+'.webp'||row.h>95||row.bottom>height+2||row.over>2||!row.focus)throw Error('Chapter layout '+JSON.stringify(row));
    if(width===1280||id==='guard'||id==='rind')await snap(id+'-'+width);
   }
  }
  fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify({rows,errors},null,2));
  if(errors.length)throw Error(errors.join(', '));ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--folio')){
  await run("CK.toMenu();document.getElementById('tAdventure').click();0");
  const layouts=[];
  for(const [width,height] of [[1280,720],[1920,1080],[1280,800],[960,640],[800,600],[390,844]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   await sleep(380);
   const l=await run(`(()=>{
    const box=document.querySelector('#campaignMap .panel'),primary=box.querySelector('.folio-play'),r=primary.getBoundingClientRect();
    return {w:innerWidth,h:innerHeight,extra:box.scrollWidth-box.clientWidth,overflow:box.scrollHeight-box.clientHeight,primary:r.bottom,focus:document.activeElement===primary,nodes:box.querySelectorAll('.campaign-node').length};
   })()`);
   layouts.push(l);console.log(l);await snap('chapter-'+width+'-'+height);
  }
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  await run("document.querySelector('#campaignMap .more-toggle').click();0");
  await sleep(150);await snap('details');
  await run("document.querySelector('#campaignMap .folio-play').click();0");await sleep(260);await snap('bakery');
  fs.writeFileSync(path.join(OUT,'layouts.json'),JSON.stringify({layouts,errors},null,2));
  if(errors.length||layouts.some(l=>l.primary>l.h||l.primary<=0||l.extra>2||l.nodes!==8))throw Error('Folio failed '+errors.join(','));
  ws.close();chrome.kill();return;
 }
 // The baked courts need no live standards once loaded. Exercise the campaign
 // standard explicitly so restoration includes a real mesh draw and readback.
 if(process.argv.includes('--context-loss'))await run(`(()=>{
  const sample=document.createElement('canvas');sample.width=210;sample.height=210;
  const c=sample.getContext('2d',{willReadFrequently:true});let frame=1;
  window.qaStandard=()=>{
   c.clearRect(0,0,210,210);
   CKGilded.model(c,'grass','standard',105,145,55);c.clearRect(0,0,210,210);
   CKGilded.standard(c,'grass',105,145,55,++frame);
   const pixels=c.getImageData(0,0,210,210).data;
   let visible=0;
   for(let p=3;p<pixels.length;p+=4)if(pixels[p]>128)visible++;
   if(visible<80)throw Error('Blank standard '+visible);
   return visible;
  };
  return qaStandard();
 })()`);
 if(process.argv.includes('--reset-series')){
  const rounds=[];
  await run("CK.begin({map:'courtyard',humans:1});CK.freeze(true);CK.draw();0");
  for(let i=0;i<6;i++){
   const row=await run(`(async()=>{
    const cast=${i%2===0},kind=cast?'cast':'scenery';
    const context=[...qaContexts].find(g=>(g.canvas.width===1536)===cast);
    const ext=context.getExtension('WEBGL_lose_context');
    const event=name=>new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error('timeout '+name)),3500);
     context.canvas.addEventListener(name,()=>{clearTimeout(timer);resolve()},{once:true});
    });
    const render=()=>{
     CK.begin({map:'courtyard',humans:1});CK.freeze(true);CK.adv(90);CK.draw();
     return {visible:qaStandard(),cast:CKArmour.stats().renderer,scenery:CKGilded.stats().renderer,contexts:qaContexts.size};
    };
    const before=render();
    const lost=event('webglcontextlost');ext.loseContext();await lost;
    const during=render();
    await new Promise(resolve=>setTimeout(resolve,180));
    const restored=event('webglcontextrestored');ext.restoreContext();await restored;
    const after=render();return {kind,before,during,after};
   })()`);
   console.log(i,JSON.stringify(row));rounds.push(row);
   if(row.after.contexts!==row.before.contexts||row.after.cast!=='webgl2'||row.after.scenery!=='webgl2'||row.during[row.kind]==='webgl2')throw Error('Recovery '+JSON.stringify(row));
  }
  await snap('after-six');
  fs.writeFileSync(path.join(OUT,'series.json'),JSON.stringify({rounds,errors},null,2));
  if(errors.length)throw Error(errors.join(' '));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--context-loss')){
  if(!packaged)throw Error('Use the packaged game to exercise context loss');
  const rig=process.argv.includes('--actor-loss');
  await run("CK.begin({map:'courtyard',humans:1});CK.freeze(true);CK.draw();window.qaGL=[...qaContexts].find(g=>(g.canvas.width===1536)==="+rig+");0");
  const states=[];
  for(const step of ['before','during','after']){
   if(step==='during')await run("window.ext=qaGL.getExtension('WEBGL_lose_context');ext.loseContext();0");
   if(step==='after')await run("ext.restoreContext();0");
   if(step!=='before')await check("new Promise(resolve=>{let n=0;const t=setInterval(()=>{if(qaGL.isContextLost()==="+(step==='during')+"){clearInterval(t);resolve(true)}else if(++n>80){clearInterval(t);resolve(false)}},50)})");
   for(const map of ['courtyard','factory','roof','bog','frost','dungeon']){
    await run("CK.begin({map:'"+map+"',mode:'ffa',humans:1});CK.freeze(true);CK.adv(140);CK.draw();0");
   }
   await snap(step);
   const stats=await run(rig?'CKArmour.stats()':'({visible:qaStandard(),...CKGilded.stats()})');states.push(stats);console.log(step,stats);
   if(stats.renderer!==(step==='during'?(rig?'fallback':'software'):'webgl2')||errors.length)throw Error(JSON.stringify({states,errors}));
  }
  if(states[2].draws<=states[0].draws)throw Error('WebGL output stopped');
  fs.writeFileSync(path.join(OUT,'context.json'),JSON.stringify({states,errors},null,2));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--pause-wake')){
  await require('./pause-wake.cjs')({run,send,errors,snap,sleep});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--keep-watch')){
  await require('./keep-watch.cjs')({run,send,errors,snap,sleep});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--watch-reward')){
  await require('./watch-reward.cjs')({OUT,run,send,errors,snap,sleep});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--return-watch')){
  await require('./return-watch.cjs')({OUT,run,send,errors,snap,sleep});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--kindling')){
  await require('./kindling.cjs')({OUT,errors,run,snap,software});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--bomb-return')){
  await require('./bomb-return.cjs')({run,snap,errors,software});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--riposte')){
  await require('./riposte.cjs')({run,snap,errors,software});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--guard-response')){
  await require('./guard-response.cjs')({run,snap,errors,software,send});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--shield-drive')){
  await require('./shield-drive.cjs')({OUT,errors,run,snap,software});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--egg-guard')){
  // A raider stands on each egg before the recruit reaches it.
  const legs=await run(`(()=>{
   CK.toMenu();CK.freeze(true);
   const A=CK.adventure,C=A.campaign,save=CKCampaign.normalize({});
   for(const n of CKCampaign.nodes)if(!['steve','rind'].includes(n.id))
    save.results[n.id]={spoons:[true,false,false],attempts:1,best:60,assisted:false};
   C.restore(save);A.launch('steve',false);
   const g=CK.G(),r=C.run,p=r.player,guard=g.ents[1],legs=[];
   function place(e,q){Object.assign(e,{x:q.x,y:q.y,vx:0,vy:0,stun:0,inv:1});}
   function step(){CK.freeze(false);CK.adv(1);CK.freeze(true);}
   place(p,{x:r.cage.x-54,y:r.cage.y});p.face=0;
   for(let i=0;i<3;i++){p.atkCd=p.swing=p.hitLock=0;CK.startSwing(p,'light');CK.doHit(p,.12);}
   for(const point of [r.cage,r.gates[1],r.cage]){
    const egg=g.pickups.find(e=>e.kind==='steve');
    if(!egg||egg.x!==point.x||egg.y!==point.y)throw Error('Egg missing at '+point.label);
    place(guard,egg);step();
    if(guard.fx.steve||!g.pickups.includes(egg))throw Error('Raider stole the egg');
    place(guard,{x:1020,y:240});place(p,egg);step();
    if(!p.fx.steve||g.pickups.includes(egg))throw Error('Recruit missed egg');
    legs.push([r.route,egg.x,egg.y]);
    if(!r.route)for(const q of r.gates.slice(0,2)){place(p,q);step();}
    if(r.route!==2)throw Error('Route reset');
    if(legs.length<3){
     place(p,{x:700,y:400});p.fx.steve=.001;
     for(let i=0;i<125&&!g.pickups.length;i++)step();
    }
   }
   return legs;
  })()`);
  console.log(JSON.stringify(legs));
  if(errors.length)throw Error(JSON.stringify(errors));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--armour-budget')){
  await require('./armour-budget.cjs')({OUT,run,snap,errors,sleep,software,send});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--landing')){
  await require('./landing.cjs')({OUT,run,snap,errors,sleep,send});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--plates')){
  await require('./plates.cjs')({OUT,run,snap,errors,sleep,send});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--scrum')){
  await require('./scrum.cjs')({OUT,errors,run,snap,sleep});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--cover')){
  await require('./cover.cjs')({OUT,errors,run,send,snap,sleep});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--siege-coop')){
  await require('./siege-coop.cjs')({OUT,errors,run,snap,software});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--workshop')){
  await require('./workshop.cjs')({OUT,errors,run});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--side-gates')){
  await require('./side-gates.cjs')({errors,run,snap,software});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--guard-gates')){
  await require('./guard-gates.cjs')({errors,run,snap,software});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--two-bakers')){
  await require('./two-bakers.cjs')({OUT,errors,run,send,snap,sleep});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--oven-tour')){
  await require('./oven-tour.cjs')({OUT,errors,run,snap});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--oven-watch')){
  await require('./oven-watch.cjs')({OUT,errors,send,run,snap,sleep,software});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--desserts')){
  for(const plume of ['feather','brush','mohawk','twin','flame']){
   const result=await run(`(()=>{
    const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
    const grid=CK.cosmeticGrid(),size=206;
    canvas.width=8*size;canvas.height=6*size;
    c.fillStyle='#1c111d';c.fillRect(0,0,canvas.width,canvas.height);
    for(let row=0;row<6;row++){
     const house=['custardia','rice','angel'][row>>1];
     for(let col=0;col<8;col+=4){
      const cast=grid.helm.slice(col,col+4).map((helm,i)=>CK.mkKnight({id:i,hero:1,house,color:'#a52838',face:1.49,kit:{helm,plume:'${plume}',visor:grid.visor[row%2],metal:'steel'}}));
      if(!CKArmour.prepare(cast,0,true,{mounted:()=>'',winner:()=>false}))throw Error('No live cast');
      cast.forEach((actor,i)=>{
       const x=(col+i)*size,y=row*size;c.save();c.beginPath();c.rect(x,y,size,size);c.clip();
       if((col+i+row)%2){c.fillStyle='#39222d';c.fillRect(x,y,size,size)}
       c.translate(x+size/2,y+256);
       if(!CKArmour.draw(c,actor,64,false))throw Error('Missing helmet');
       c.restore();
      });
     }
    }
    return {image:canvas.toDataURL('image/png').split(',')[1],stats:CKArmour.stats()};
   })()`);
   if(result.stats.renderer!==(software?'fallback':'webgl2')||result.stats.cpuFault)throw Error(JSON.stringify(result.stats));
   fs.writeFileSync(path.join(OUT,plume+'.png'),Buffer.from(result.image,'base64'));
   console.log(plume,48,result.stats.renderer);
  }
  if(errors.length)throw Error(errors.join(', '));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--house-portraits')){
  const sheet=await run(`(()=>{
   const cast=[
    ['custardia','great','flame','silver','#ce4137','star'],
    ['rice','kettle','brush','gold','#329da1','pie'],
    ['angel','horned','flame','dark','#c44178','skull']
   ].map(([house,helm,plume,metal,color,emblem],id)=>({id,house,color,emblem,hero:1,kit:{helm,plume,metal},blade:'steel',face:1.33}));
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
   canvas.width=3*200;canvas.height=200;
   if(!CKArmour.prepare(cast,0,true,{mounted:()=>'',winner:()=>false}))throw Error('No live renderer');
   cast.forEach((knight,i)=>{
    c.save();c.beginPath();c.rect(i*200,0,200,200);c.clip();c.translate(100+i*200,210);CKArmour.draw(c,knight,60,false);c.restore();
   });
   return canvas.toDataURL('image/webp',.97).split(',')[1];
  })()`);
  fs.writeFileSync(path.join(OUT,'house-portraits.webp'),Buffer.from(sheet,'base64'));
  if(errors.length)throw Error(errors.join(', '));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--buffers')){
  const result=await run(`(async()=>{
   const proto=HTMLCanvasElement.prototype,props={},tally={view:0,field:0,repeated:0},runs=[];
   for(const k of ['width','height']){
    const old=props[k]=Object.getOwnPropertyDescriptor(proto,k);
    Object.defineProperty(proto,k,{...old,set(v){
     if(v>=1000&&this[k]===v){
      if(this.isConnected)tally.view++;
      else if(this.width===3200&&this.height===1800)tally.field++;
      tally.repeated++;
     }
     old.set.call(this,v);
    }});
   }
   try{
    CK.toMenu();CK.freeze(true);
    for(let i=0;i<12;i++){
     tFactionBattle.click();const api=CK.massBattle(),mode=['siege','brawl','ctf'][i%3];
     api.qa.startPractice({mode,teamSize:50,role:'vanguard'});api.qa.captureMode(true);
     for(let j=0;j<3;j++){dispatchEvent(new Event('resize'));api.qa.captureStep(.1,{});await new Promise(requestAnimationFrame)}
     runs.push(api.qa.practiceState().players.length);api.close();
    }
   }finally{for(const k of Object.keys(props))Object.defineProperty(proto,k,props[k])}
   return {tally,runs};
  })()`);
  console.log(result,errors);fs.writeFileSync(path.join(OUT,'buffers.json'),JSON.stringify({packaged,result,errors},null,2));
  if(errors.length||result.runs.some(n=>n!==100)||!process.argv.includes('--baseline')&&(result.tally.view||result.tally.field))throw Error('Unexpected surface reset');
  ws.close();chrome.kill();return;
 }
 // Check the actual composite. A DOM-only test passes even when the centre
 // of the window shows the empty shell behind a cleared canvas.
 const fieldImage=async name=>{
  await snap(name);
  const source=fs.readFileSync(path.join(OUT,name+'.png')).toString('base64');
  return run(`(async()=>{
   const shot=await createImageBitmap(new Blob([Uint8Array.from(atob('${source}'),c=>c.charCodeAt(0))],{type:'image/png'}));
   const c=document.createElement('canvas');c.width=64;c.height=32;
   const ctx=c.getContext('2d');
   ctx.drawImage(shot,0,shot.height*.34,shot.width,shot.height*.25,0,0,64,32);shot.close();
   const pixels=ctx.getImageData(0,0,64,32).data;
   return new Set(new Uint32Array(pixels.buffer)).size;
  })()`);
 };
 if(process.argv.includes('--faction-edge')){
  await require('./faction-edge.cjs')({send,run,fieldImage,OUT,errors});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--handoff')){
  await require('./handoff.cjs')({send,run,snap,sleep,errors});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--faction-recovery')){
  await require('./faction-recovery.cjs')({send,run,snap,OUT,errors});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--transitions')){
  const results=[];
  for(let i=0;i<144;i++){
   const round=await run(`(async()=>{
    const n=${i},click=s=>document.querySelector(s).click();
    const map=['courtyard','factory','frost','roof','bog','dungeon'][n%6];
    const mode=['ffa','teams','lks','kotp','heist','race','flags','hotpie'][Math.floor(n/6)%8];
    CK.toMenu();CK.freeze(true);
    click('#tQuick');click('#quickRoute [data-house='+['custardia','rice','angel'][(n+Math.floor(n/48))%3]+']');
    click('#tCustom');
    for(const size of ['roomier','classic'])click('#setup [data-k=arenaSize] [data-v='+size+']');
    click('#setup [data-back]');click('#quickRoute [data-back]');
    CK.begin({mode,map,humans:1});CK.freeze(true);CK.adv(250);
    for(let f=0;f<4;f++){CK.adv(6);CK.draw();await new Promise(requestAnimationFrame)}
    const game=CK.G();
    if(game.mode!==mode||game.mapKey!==map||!game.ents.length)throw Error('Unexpected venue');
    CK.toMenu();CK.freeze(true);
    let front=null;
    if(n%6===5){
     front=['brawl','ctf','siege'][Math.floor(n/6)%3];
     click('#tFactionBattle');
     const battle=CK.massBattle();
     battle.qa.startPractice({mode:front,teamSize:50,role:'vanguard'});
     battle.qa.captureMode(true);
     for(let f=0;f<3;f++){battle.qa.captureStep(.25,{});await new Promise(requestAnimationFrame)}
     if(battle.qa.practiceState().players.length!==100)throw Error('Missing army');
     battle.close();
    }
    await new Promise(requestAnimationFrame);
    return {map,mode,front,home:!document.getElementById('menu').hidden,actors:CKArmour.stats(),renderer:CKGilded.stats()};
   })()`);
   const expected=software?
    round.renderer.renderer==='software'&&round.actors.renderer==='fallback'&&round.actors.fault==='WebGL 2 unavailable':
    round.renderer.renderer==='webgl2'&&round.actors.renderer==='webgl2'&&!round.actors.fault;
   if(!round.home||!expected||errors.length)throw Error(JSON.stringify({round,errors}));
   if(i%12===11||i===0){
    if(process.argv.includes('--measure-retained')){
     await send('HeapProfiler.collectGarbage');
     await run("new Promise(resolve=>requestAnimationFrame(()=>resolve(0)))");
     await send('HeapProfiler.collectGarbage');
    }
    round.heap=await send('Runtime.getHeapUsage');
    round.dom=await send('Memory.getDOMCounters');
    console.log(i+1,round.dom,round.heap.usedSize,round.actors.draws);
   }
   results.push(round);
   if(i%6===5)fs.writeFileSync(path.join(OUT,'transitions.json'),JSON.stringify({packaged,results,errors},null,2));
  }
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--switches')){
  const cycles=await run(`(async()=>{
   CK.toMenu(); CK.freeze(true);
   let resizes=0,pixels=0;
   const proto=HTMLCanvasElement.prototype,attr=Object.getOwnPropertyDescriptor(proto,'width');
   Object.defineProperty(proto,'width',{...attr,set(v){if(v>=2000){resizes++;pixels+=v*this.height}attr.set.call(this,v)}});
   const click=s=>document.querySelector(s).click();
   const start=performance.now(),frames=[];
   try{
    for(let i=0;i<4;i++){
     click('#tQuick');click('#tCustom');
     for(const size of ['roomier','classic']){
      const before=performance.now();
      click('#setup [data-k=arenaSize] [data-v='+size+']');
      frames.push(Math.round(performance.now()-before));
      await new Promise(requestAnimationFrame);
     }
     click('#setup [data-back]');click('#quickRoute [data-back]');
    }
    return {resizes,pixels,frames,totalMs:Math.round(performance.now()-start),home:!document.getElementById('menu').hidden};
   }finally{Object.defineProperty(proto,'width',attr)}
  })()`);
  fs.writeFileSync(path.join(OUT,'switches.json'),JSON.stringify({cycles,errors},null,2));
  console.log(cycles,errors);
  if(errors.length||!cycles.home||(!process.argv.includes('--baseline')&&cycles.resizes))throw Error('Arena resize regression');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--display')){
  await run('CK.toMenu();CK.freeze(false)');
  const route=async s=>{await run("document.querySelector("+JSON.stringify(s)+").click()");await sleep(240)};
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  await route('#tQuick');
  for(const house of ['custardia','rice','angel']){
   await route('#quickRoute [data-house='+house+']');
   await snap('pick-'+house);
  }
  await route('#tCustom');await snap('setup');
  await route('#setup [data-back]');await route('#quickRoute [data-back]');await route('#tFriends');
  await snap('party');await route('#friendsRoute [data-back]');
  const report=await run(`(async()=>{
   CK.begin({map:'courtyard',mode:'ffa',humans:1});CK.freeze(false);
   const c=document.querySelector('#game').getContext('2d'),real=c.drawImage;
   let calls=0,throws=0;
   c.drawImage=function(...args){if(++calls===1){throws++;throw new DOMException('QA display interruption','InvalidStateError')}return real.apply(this,args)};
   const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve));
   for(let i=0;i<8;i++)await wait();
   const resumed=CK.G().clock,continued=calls;
   c.drawImage=function(){throw new Error('QA persistent display failure')};
   for(let i=0;i<6;i++)await wait();
   c.drawImage=real;
   return {throws,resumed,continued,dialog:document.querySelectorAll('#displayFailure[open]').length,reason:JSON.parse(sessionStorage.getItem('ck-display-fault'))};
  })()`);
  console.log(report,errors);
  await snap('recovery');
  if(report.dialog!==1||!report.resumed||report.continued<2||errors.length)throw Error('Did not recover');
  fs.writeFileSync(path.join(OUT,'display.json'),JSON.stringify(report,null,2));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--front-switch')){
  const rows=[],samples=[];
  await run(`(()=>{
   CK.toMenu();CK.massBattle().open();
   const draw=CKFactionArt.field;window.plates=[];
   CKFactionArt.field=function(c,mode,...args){
    const ready=draw(c,mode,...args);
    plates.push({mode,ready:!!ready,source:CKFactionArt.landscape(mode)?.naturalWidth||CKFactionArt.available(mode)?.naturalWidth});
    return ready;
   };
  })()`);
  await sleep(380);
  const nav=await run(`(async()=>{
   const ui=CK.massBattle(),root=document.querySelector('.ck-battle-setup');
   const controls=root.querySelectorAll('.ck-battle-fields select');
   const pad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false}))};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
   const press=i=>{pad.buttons[i].pressed=true;ui.qa.readInput();pad.buttons[i].pressed=false;ui.qa.readInput()};
   const first=document.activeElement.textContent;
   press(5);const changed=controls[4].value;press(4);
   controls[5].value='angel';controls[5].dispatchEvent(new Event('change',{bubbles:true}));
   const rivalPiece=root.querySelector('[data-pick="rival"] [aria-checked="true"]');
   (rivalPiece||controls[5]).focus();press(15);
   const rival=controls[5].value,side=controls[4].value;
   const swapped=rivalPiece?rival==='custardia'&&side==='angel':rival==='rice';
   const notes=root.querySelector('.ck-front-notes');notes.querySelector('summary').focus();press(0);
   const opened=notes.open;press(1);
   const closed=!notes.open&&ui.active();
   delete navigator.getGamepads;
   return {first,changed,rival,side,swapped,opened,closed};
  })()`);
  console.log('PAD',nav);
  if(nav.first!=='Play with bots'||nav.changed!=='rice'||!nav.swapped||!nav.opened||!nav.closed)throw Error('Setup controls');
  for(let n=0;n<18;n++){
   const mode=['brawl','siege','ctf'][n%3];
   const row=await run(`(async()=>{
    const ui=CK.massBattle(),mode='${mode}',qa=ui.qa;
    plates.length=0;
    ui.open();qa.startPractice({mode,teamSize:[4,20,50][${n}%3]});qa.captureMode(true);
    qa.captureStep(.016,{});
    const first=plates[0],canvas=document.querySelector('.ck-battle-canvas');
    const playing=canvas.width;
    for(let i=0;i<90&&!CKFactionArt.landscape(mode);i++)await new Promise(r=>setTimeout(r,25));
    qa.captureStep(.12,{});
    const last=plates.at(-1);
    ui.close();
    return {first,last,mode,playing,closed:canvas.width,webgl:CKArmour.stats().renderer};
   })()`);
   console.log(n,row.mode,row.first?.source,row.last?.source,row.closed);
   if(!row.first?.ready||!row.last?.ready||row.first.mode!==mode||row.last.source!==3200||row.playing<800||row.closed!==1||row.webgl!=='webgl2')throw Error(JSON.stringify(row));
   rows.push(row);
   if(n%3===2){
    await send('HeapProfiler.collectGarbage');
    samples.push(await send('Runtime.getHeapUsage'));
   }
  }
  await run('CK.massBattle().open();0');await sleep(140);await snap('return');
  await run("document.querySelector('.ck-battle-friends').open=document.querySelector('.ck-battle-online').open=true;0");await sleep(400);await snap('expanded');
  console.log('JS heap',samples.map(s=>s.usedSize));
  fs.writeFileSync(path.join(OUT,'switches.json'),JSON.stringify({rows,samples,nav,errors},null,2));
  if(errors.length)throw Error(JSON.stringify(errors));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--after-whistle')){
  await require('./after-whistle.cjs')({send,run,snap,sleep,OUT,errors});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--stall-cards')){
  await require('./stall-cards.cjs')({OUT,run,errors,send,sleep,snap});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--cast-skills')){
  await require('./cast-skills.cjs')({OUT,run,errors,send,sleep,snap,software});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--muster-preview')){
  await require('./muster-preview.cjs')({OUT,run,errors,send,sleep,snap,software});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--crossbow-review')){
  await require('./crossbow-review.cjs')({OUT,run,errors});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--bomb-school')){
  await require('./bomb-school.cjs')({OUT,run,errors,send,sleep,snap});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--return-school')){
  await require('./return-school.cjs')({OUT,run,errors,send,sleep,snap});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--shield-play')){
  await require('./shield-play.cjs')({OUT,run,errors,send,sleep,snap});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--parry-input')){
  await require('./parry-input.cjs')({OUT,run,errors,send,sleep,snap});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--hall-poses')){
  await require('./honour-line.cjs')({OUT,run,errors,send,sleep,snap});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--house-presets')){
  await require('./house-presets.cjs')({OUT,run,errors,software,send,sleep,snap});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--kitchen-capes')){
  await require('./kitchen-capes.cjs')({OUT,run,errors,software,send,sleep,snap});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--flour-keys')){
  await require('./flour-keys.cjs')({run,OUT,errors,software});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--parley')){
  await require('./parley.cjs')({send,run,snap,sleep,OUT,errors,software});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--pennant-tour')){
  await require('./pennant-tour.cjs')({send,run,snap,sleep,OUT,errors});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--pennant-path')){
  await require('./pennant-path.cjs')({send,run,snap,sleep,OUT,errors});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--pennants')){
  const house=process.argv.includes('--custard-guard')?'custardia':process.argv.includes('--rice-guard')?'rice':'angel';
  const rival=house==='custardia'?'rice':'custardia';
  await run("CK.toMenu();document.getElementById('tFactionBattle').click();0");
  const rows=[];
  await run(`(()=>{
   const piece=document.querySelector('[data-pick=mode] [aria-checked=true]');
   piece.focus();
   piece.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',code:'ArrowRight',bubbles:true,cancelable:true}));
   if(document.activeElement.dataset.piece!=='siege'||document.activeElement.getAttribute('aria-checked')!=='true')throw Error('Arrow focus');
  })()`);
  for(const [m,role] of [['brawl','support'],['ctf','ranger'],['siege','engineer']]){
   const picked=await run(`(()=>{
    const root=document.querySelector('.ck-battle-setup');
    const choice=(group,piece)=>root.querySelector('[data-pick='+group+'] [data-piece="'+piece+'"]');
    for(const [group,id] of [['house','${house}'],['rival','${rival}'],['size','4'],['mode','${m}'],['role','${role}'],['bots','hard']]){
     const b=choice(group,id);b.click();
     if(b.getAttribute('aria-checked')!=='true'||b.tabIndex!==0)throw Error('bad choice '+group);
    }
    if(root.querySelectorAll('[aria-checked=true]').length!==6)throw Error('bad selection count');
    const btn=[...root.querySelectorAll('button')].find(n=>n.textContent==='Play with bots');btn.click();
    const state=CK.massBattle().qa.practiceState(),hero=state.players.find(p=>!p.bot);
    return {side:hero.team,role:hero.role,size:state.teamSize,mode:state.mode,difficulty:state.difficulty};
   })()`);
   if(picked.role!==role||picked.size!==4||picked.mode!==m||picked.difficulty!=='hard')throw Error(JSON.stringify(picked));
   await send('Input.dispatchKeyEvent',{type:'keyDown',code:'KeyD',key:'d',windowsVirtualKeyCode:68});
   await sleep(430);
   await send('Input.dispatchKeyEvent',{type:'keyUp',code:'KeyD',key:'d',windowsVirtualKeyCode:68});
   await run(`(()=>{const s=CK.massBattle().qa.practiceState();s.winner='${picked.side}';s.status='finished';s.finishReason='score';})()`);
   await sleep(910);await snap(m+'-won');
   if(process.argv.includes('--mastery')){
    const info=await run(`(()=>{
     const c=document.querySelector('.ck-triumph canvas'),card=document.querySelector('.ck-battle-modal .ck-battle-card');
     return {visible:!!c?.offsetWidth,drawn:c&&!!c.getContext('2d').getImageData(0,0,720,540).data.some(x=>x),overflow:card.scrollWidth-card.clientWidth};
    })()`);
    if(!info.visible||!info.drawn||info.overflow>1)throw Error('Salute '+JSON.stringify(info));
   }
   const result=await run(`(()=>{
    const root=document.querySelector('.ck-battle-modal'),first=document.activeElement;
    const earned=root.querySelectorAll('[data-earned=true]').length;
    const cue=CK.musicState().cue;
    if(first.textContent!=='Play again')throw Error('Replay focus');
    const panel=root.querySelector('details');panel.open=true;
    const table=root.querySelectorAll('tbody tr').length;
    first.click();const replay=CK.massBattle().qa.practiceState();
    return {earned,cue,table,replay:replay?.mode,role:replay?.players.find(p=>!p.bot).role};
   })()`);
   if(process.argv.includes('--mastery')){
    await sleep(220);
    await run(`(()=>{
     const qa=CK.massBattle().qa,s=qa.practiceState(),me=s.players.find(p=>!p.bot);
     qa.captureMode(true);
     Object.assign(me,{x:445,y:920,angle:0});
     qa.captureStep(.5,{});qa.captureStep(0,{});
     qa.captureMode(false);
    })()`);
    await sleep(180);await snap(m+'-keep');
   }
   rows.push({picked,result});console.log(picked,result);
   if(result.earned!==rows.length||result.cue!==(house==='angel'?'mills':house)||result.table!==8||result.replay!==m||result.role!==role)throw Error('Award or rematch');
   await run(`(()=>{const root=document.querySelector('.ck-battle');const btn=t=>[...root.querySelectorAll('button')].find(n=>n.textContent===t);btn('Menu').click();btn('Choose another battle').click()})()`);
  }
  await sleep(200);await snap('honours');
  fs.writeFileSync(path.join(OUT,'pennants.json'),JSON.stringify({rows,errors},null,2));
  if(errors.length)throw Error('Front errors');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--war-room')){
  await run("CK.toMenu();document.getElementById('tFactionBattle').click();0");
  const baseline=process.argv.includes('--old'),rows=[];
  const dims=async(mode,house,rival)=>{
   await sleep(220);
   return run(`(()=>{
    const sheet=document.querySelector('.ck-battle-sheet'),setup=sheet.parentElement,p=sheet.querySelector('canvas.ck-field-preview'),q=p.getBoundingClientRect(),style=getComputedStyle(p);
    const frame=p.getContext('2d').getImageData(0,0,p.width,p.height).data;
    const rect=k=>{const b=k.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(Math.round)};
    const top=Array.from(sheet.querySelectorAll('button')).find(n=>n.textContent==='Play with bots');
    return {size:[innerWidth,innerHeight],mode:'${mode}',house:'${house}',rival:'${rival}',source:p.getAttribute('aria-label'),background:style.backgroundColor,rect:rect(p),primary:rect(top),alpha:frame[4*Math.floor(p.width*p.height*.5+p.width*.5)+3],visible:!!p.offsetWidth,dimensions:[p.width,p.height],scroll:setup.scrollHeight-setup.clientHeight,overflow:setup.scrollWidth-setup.clientWidth,scrollTop:setup.scrollTop,complete:CKFactionArt.previews['${mode}']?.complete};
   })()`);
  };
  const pick=async(mode,house,rival)=>run(`(()=>{
   const fields=Array.from(document.querySelectorAll('.ck-battle-fields select'));
   for(const [index,value] of [[0,'${mode}'],[4,'${house}'],[5,'${rival}']]){
    fields[index].value=value;fields[index].dispatchEvent(new Event('change',{bubbles:true}));
   }
   return fields.map(e=>e.value);
  })()`);
  for(const [width,height,mode,house,rival] of [[1280,720,'ctf','custardia','rice'],[1920,1080,'brawl','angel','custardia'],[1024,640,'siege','rice','angel'],[800,600,'ctf','angel','rice'],[390,844,'brawl','custardia','angel'],[1280,720,'siege','custardia','rice']]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   if(rows.length)console.log(await pick(mode,house,rival));
   const result=await dims(mode,house,rival);rows.push(result);console.log(JSON.stringify(result));await snap(mode+'-'+width);
  }
  await run("(()=>{const n=document.querySelector('.ck-battle-online');n.open=n.parentElement.open=true;n.scrollIntoView({block:'end'});})()");
  await sleep(250);await snap('online');
  fs.writeFileSync(path.join(OUT,'room.json'),JSON.stringify({rows,errors},null,2));
  if(errors.length||!baseline&&rows.some(r=>!r.alpha||r.overflow>1||r.size[0]>=1000&&r.primary[1]+r.primary[3]>r.size[1]))throw Error('Setup layout '+errors);
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--front-service')){
  await require('./front-service.cjs')({OUT,errors,run,send,snap,sleep});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--tempo')){
  await require('./tempo.cjs')({OUT,errors,run,send,snap,sleep});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--third-cut')){
  await require('./third-cut.cjs')({OUT,errors,run,send,snap,sleep});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--guard-line')){
  await require('./guard-line.cjs')({OUT,errors,run,send,snap,sleep});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--guard-hold')){
  await require('./guard-hold.cjs')({OUT,errors,run,send,snap,sleep});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--field-controls')){
  await require('./field-controls.cjs')({OUT,errors,run,send,snap,sleep});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--front-hud')||process.argv.includes('--orders')){
  await run("CK.toMenu();document.getElementById('tFactionBattle').click();0");
  const rows=[];
  if(process.argv.includes('--orders')){
   const cases=['intercept','recover','escort','hold','retake','repair','restock'];
   const expected=['Stop their carrier','Touch your flag','Escort your carrier','Hold at your stand','Retake the centre','Bomb to repair','Ring the supper bell'];
   await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
   for(const [i,name] of cases.entries()){
    const result=await run(`(async()=>{
     const qa=CK.massBattle().qa,i=${i};
     qa.startPractice({mode:i>=4?'siege':'ctf',teamSize:20,role:i>=5?'engineer':'vanguard'});
     qa.captureMode(true);
     const s=qa.practiceState(),me=s.players.find(p=>!p.bot),ally=s.players.find(p=>p.team===me.team&&p.bot),enemy=s.players.find(p=>p.team!==me.team);
     const home=s.flags.find(f=>f.team===me.team),away=s.flags.find(f=>f.team!==me.team),keep=s.castles.find(k=>k.team===me.team);
     if(i===0||i===3)Object.assign(home,{x:enemy.x,y:enemy.y,carrier:enemy.id});
     if(i===1)Object.assign(home,{dropped:true,x:1600,y:900,returnTimer:7.6});
     if(i===2||i===3)away.carrier=i===2?ally.id:me.id;
     if(i===4)Object.assign(s.control,{owner:enemy.team,tick:6});
     if(i>=5){me.x=keep.x+160;me.y=keep.y+60;qa.captureStep(.3,{});Object.assign(keep,{hp:120,supplies:i===5?55:0});}
     for(let k=0;k<4;k++){await new Promise(requestAnimationFrame);qa.captureStep(0,{});}
     const read=sel=>document.querySelector('.ck-battle-objective '+sel).textContent;
     return {title:read('strong'),detail:read('span')};
    })()`);
    result.colours=await fieldImage(name);rows.push(result);console.log(name,result);
    if(result.title!==expected[i]||result.colours<80)throw Error('Objective cue failed '+name);
   }
   fs.writeFileSync(path.join(OUT,'orders.json'),JSON.stringify({rows,errors},null,2));
   if(errors.length)throw Error('Objective runtime error');
   ws.close();chrome.kill();return;
  }
  for(const width of [1280,1024,960,900,800,640,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:width<600?844:width<800?480:Math.round(width*.62),deviceScaleFactor:1,mobile:false});
   const row=await run(`(async()=>{
    const qa=CK.massBattle().qa;
    qa.startPractice({mode:'ctf',teamSize:4});qa.captureMode(true);
    const s=qa.practiceState(),me=s.players.find(p=>!p.bot),flag=s.flags.find(f=>f.team!==me.team);
    flag.carrier=me.id;me.hp=innerWidth<=800?14:56;me.stamina=23;me.abilityCooldown=7;
    dispatchEvent(new Event('resize'));await new Promise(requestAnimationFrame);
    qa.captureStep(0,{});
    const mutations=new MutationObserver(()=>{});
    const score=document.querySelector('.ck-battle-score');
    mutations.observe(score,{subtree:true,childList:true,attributes:true});
    for(let k=0;k<10;k++)qa.captureStep(0,{});
    const changes=mutations.takeRecords().length;mutations.disconnect();
    // Frozen practice disables the usual RAF. Present a live frame on two
    // successive swaps after resizing the emulated surface.
    for(let k=0;k<2;k++){await new Promise(requestAnimationFrame);qa.captureStep(0,{});}
    await new Promise(requestAnimationFrame);
    const bounds=['score','objective','tools','bottom'].map(id=>{
     const n=document.querySelector('.ck-battle-'+id),r=n.getBoundingClientRect();
     return {id,x:r.x,y:r.y,right:r.right,bottom:r.bottom,overflow:n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1};
    });
    const overlaps=bounds.filter((r,i)=>bounds.slice(0,i).some(o=>r.right>o.x&&r.x<o.right&&r.bottom>o.y&&r.y<o.bottom)).map(r=>r.id);
    if(bounds.at(-1).right>innerWidth-qa.aimState().mapWidth-22)overlaps.push('minimap');
    return {width:innerWidth,changes,bounds,overlaps,off:bounds.filter(r=>r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight||r.overflow).map(r=>r.id)};
   })()`);
   row.colours=await fieldImage('hud-'+width);
   row.backing=await run(`(()=>{
    const c=document.querySelector('.ck-battle-canvas'),ctx=c.getContext('2d');
    return [c.width,c.height,ctx.isContextLost(),getComputedStyle(c).display,...ctx.getImageData(c.width/2,c.height/2,1,1).data];
   })()`);
   console.log('backing',row.backing.join(' '));rows.push(row);console.log(width,row.changes,row.off,row.overlaps,row.colours);
  }
  fs.writeFileSync(path.join(OUT,'hud.json'),JSON.stringify({rows,errors},null,2));
  if(errors.length||rows.some(x=>x.colours<80||x.changes||x.overlaps.length||x.off.length))throw Error('HUD layout regression');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--canter-film')){
  await require('./canter-review.cjs')({OUT,run,errors});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--return-study')){
  const rows=[];
  await run("CK.toMenu();document.getElementById('tFactionBattle').click();0");
  for(const [mode,teamSize] of [['brawl',4],['ctf',20],['siege',50]]){
   await run(`CK.massBattle().qa.startPractice({mode:'${mode}',teamSize:${teamSize}});CK.massBattle().qa.captureMode(true);0`);
   await sleep(400);
   for(const [width,height] of [[1280,720],[960,540],[800,600],[640,360],[390,844]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await sleep(135);
    const check=await run(`(()=>{
     const qa=CK.massBattle().qa,p=qa.practiceState().players.find(p=>!p.bot);
     p.alive=false;p.hp=0;p.respawn=3.2;
     const painter=CKTournamentArt.knockout,seen=[];
     try{
      CKTournamentArt.knockout=(c,x,y,w,title,tip,progress)=>{seen.push({x,y,w,title,tip,progress});painter(c,x,y,w,title,tip,progress)};
      qa.captureStep(.25,{});
     }finally{CKTournamentArt.knockout=painter}
     const vitals=document.querySelector('.ck-battle-vitals');
     return {seen,dead:vitals.classList.contains('returning'),text:vitals.textContent};
    })()`);
    rows.push({mode,width,...check});
    await snap('down-'+mode+'-'+width);
    const r=check.seen[0];
    if(!process.argv.includes('--baseline-64')&&(!check.dead||check.seen.length!==1||!r.title.includes('Back in 3s')||r.x+r.w>width-(width<800?154:214)-16||r.y+56>height||Math.abs(r.progress-.41)>.01||/ health| guard|Respawn/.test(check.text)))throw Error('Knockout '+JSON.stringify(check));
    const back=await run(`(()=>{
     const qa=CK.massBattle().qa;for(let i=0;i<3;i++)qa.captureStep(1,{});
     const v=document.querySelector('.ck-battle-vitals');
     return !v.classList.contains('returning')&&v.textContent.includes('health')&&v.textContent.includes('guard');
    })()`);
    if(!back)throw Error('Did not restore vitals');
    if(width===1280||width===640)await snap('up-'+mode+'-'+width);
   }
  }
  fs.writeFileSync(path.join(OUT,'returns.json'),JSON.stringify({rows,errors},null,2));
  if(errors.length)throw Error(JSON.stringify(errors));
  console.log(rows.length,'knockouts and returns');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--front')){
  await run("CK.toMenu();document.getElementById('tFactionBattle').click();0");
  await sleep(350);await snap('front');
  const rows=[];
  for(const [mode,teamSize] of [['brawl',4],['ctf',20],['siege',50]]){
   const data=await run(`(()=>{
    const qa=CK.massBattle().qa;qa.startPractice({mode:'${mode}',teamSize:${teamSize}});qa.captureMode(true);
    const hero=qa.practiceState().players.find(p=>!p.bot),id=hero.humanId,x0=hero.x;
    for(let i=0;i<15;i++)qa.captureStep(.5,{[id]:{moveX:1,moveY:.03,aimX:1,aimY:0,attack:true}});
    const s=qa.practiceState();return {mode:s.mode,players:s.players.length,moved:hero.x-x0,x:hero.x,y:hero.y,score:document.querySelector('.ck-battle-score').textContent,finite:s.players.every(p=>Number.isFinite(p.x+p.y))};
   })()`);
   if(process.argv.includes('--orchard')){
    const check=await run(`(async()=>{
     const mode='${mode}',art=CKFactionArt;
     for(let i=0;i<100&&!art.landscape(mode);i++)await new Promise(r=>setTimeout(r,45));
     const sheet=art.landscape(mode);
     if(!sheet||sheet.naturalWidth!==3200||sheet.naturalHeight!==1800||art.previews[mode].naturalWidth!==800)throw Error('no field '+mode);
     const qa=CK.massBattle().qa;
     qa.captureStep(0,{});
     const c=document.createElement('canvas');c.width=1056;c.height=594;
     art.overview(c,mode,['custardia','angel']);
     return {source:sheet.src.split('/').at(-1),picture:c.toDataURL().split(',')[1]};
    })()`);
    fs.writeFileSync(path.join(OUT,mode+'-field.png'),Buffer.from(check.picture,'base64'));data.source=check.source;
    if(data.source!=='front-'+mode+'.webp')throw Error('Stale field '+mode);
   }
   console.log(data);rows.push(data);
   if(data.mode!==mode||data.players!==teamSize*2||!data.finite||!Number.isFinite(data.moved)||Math.abs(data.moved)<10)throw Error('Wrong formation');
   await snap(mode);
   if(process.argv.includes('--muster')){
    for(const phase of ['waiting','contested','taken']){
     const result=await run(`(()=>{
      const qa=CK.massBattle().qa,s=qa.practiceState(),p=s.players.find(p=>!p.bot),b=s.bell;
      if('${phase}'==='waiting'){
       for(const q of s.players){
        q.x=q.team==='custardia'?420:2780;q.vx=q.vy=0;q._ai=null;q.aiTimer=0;
       }
       Object.assign(p,{x:b.x-180,y:b.y+42,alive:true,hp:p.maxHp,attack:null,angle:0,stun:0});
       for(let i=0;i<4;i++)qa.captureStep(.12,{});
      }
      Object.assign(b,{owner:'${phase}'==='taken'?p.team:null,progress:'${phase}'==='waiting'?0:'${phase}'==='taken'?1:.42,contested:'${phase}'==='contested',left:11});
      if('${phase}'==='contested'){
       const rival=s.players.find(q=>q.team!==p.team);
       Object.assign(rival,{alive:true,hp:rival.maxHp,x:b.x+60,y:b.y+15});
       p.x=b.x-65;
      }
      qa.captureStep(0,{});
      return {x:p.x,y:p.y,owner:b.owner};
     })()`);
     if(phase==='taken'&&!result.owner)throw Error('Unclaimed');
     await snap(mode+'-'+phase);
    }
   }
  }
  fs.writeFileSync(path.join(OUT,'battles.json'),JSON.stringify({rows,errors},null,2));
  if(errors.length)throw Error(errors.join(', '));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--taps')){
  const runs=await run(`(()=>{
   const keyboard=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));
   const results=[];
   for(const mode of ['ffa','teams','lks','race','heist','flags','hotpie','kotp']){
    CK.toMenu();CK.begin({map:'courtyard',mode,humans:1});CK.freeze(false);
    const p=CK.G().ents.find(e=>e.human===1);
    keyboard('keydown','ShiftLeft');keyboard('keyup','ShiftLeft');
    CK.adv(1);
    const first=p.dashT;
    CK.adv(63);
    results.push({mode,first,dashes:CK.G().stats.dashes,second:p.dashT,held:CK.keys.ShiftLeft});
   }
   CK.toMenu();CK.freeze(true);return results;
  })()`);
  console.log(runs,errors);
  fs.writeFileSync(path.join(OUT,'taps.json'),JSON.stringify({runs,errors},null,2));
  if(runs.some(r=>!(r.first>0)||r.second>0||r.held)||errors.length)throw Error('Lost or repeated a short tap');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--hall-watch')){
  await run("CK.toMenu();CK.freeze(false);0");
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  await sleep(400);
  const stats={seconds:0,frames:0,missing:0,stalls:0,largestGap:0,errors};
  for(let period=0;period<24;period++){
   const row=await run(`(async()=>{
    const c=document.getElementById('heroCv'),p=c.getContext('2d'),start=performance.now();
    let prev=start,frames=0,missing=0,stalls=0,largestGap=0;
    while(performance.now()-start<5000){
     await new Promise(requestAnimationFrame);
     const now=performance.now(),gap=now-prev;prev=now;
     if(gap>250)stalls++;
     largestGap=Math.max(gap,largestGap);
     if([[.135,.444],[.493,.466],[.869,.444]].some(([x,y])=>p.getImageData(x*c.width,y*c.height,1,1).data[3]<240))missing++;
     frames++;
    }
    return {seconds:(performance.now()-start)/1000,frames,missing,stalls,largestGap};
   })()`);
   for(const key of ['seconds','frames','missing','stalls'])stats[key]+=row[key];
   stats.largestGap=Math.max(stats.largestGap,row.largestGap);
   fs.writeFileSync(path.join(OUT,'watch.json'),JSON.stringify(stats,null,2));
   if(period%8===7)await snap('hall-'+period);
  }
  console.log(stats);
  if(stats.missing||!stats.frames||errors.length)throw Error('Missing title hero');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--doorways')){
  await require('./doorways.cjs')({OUT,run,errors,send,sleep,snap});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--lineup')){
  await run("CK.toMenu(); CK.freeze(false)");
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  const result=[];
  for(const house of ['custardia','rice','angel']){
   await run(`document.querySelector('#tQuick').click();document.querySelector('[data-house-picker=quick] [data-house=${house}]').click();0`);
   await sleep(620);await snap('quick-'+house);
   await run("document.querySelector('#quickRoute [data-back]').click();0");
   await sleep(300);
   // Sample three helmet centres across successive paints, avoiding the translucent stage glow.
   const samples=await run(`(async()=>{
    const c=document.getElementById('heroCv'),p=c.getContext('2d'),samples=[];
    for(let i=0;i<40;i++){
     await new Promise(requestAnimationFrame);
     samples.push([[.135,.444],[.493,.466],[.869,.444]].map(([x,y])=>p.getImageData(x*c.width,y*c.height,1,1).data[3]));
    }return samples;
   })()`);
   result.push({house,samples});
   await snap('hall-'+house);
   await run("document.querySelector('#tFriends').click();0");
   await sleep(820);await snap('company-'+house);
   await run("document.querySelector('#friendsRoute [data-back]').click();0");
  }
  await run("document.querySelector('#tWardrobe').click();0");await sleep(620);await snap('wardrobe');
  for(const [k,v,name] of [['chick','hen','Your chicken'],['helm','great','Your knight']]){
   const label=await run(`document.querySelector('[data-w=${k}] [data-v=${v}]').click();document.getElementById('wardCv').getAttribute('aria-label')`);
   if(label!==name)throw Error('Wrong wardrobe preview '+label);
   await sleep(400);await snap('wardrobe-'+k);
  }
  fs.writeFileSync(path.join(OUT,'lineup.json'),JSON.stringify({result,errors},null,2));
  const empty=result.flatMap(r=>r.samples.flat()).filter(alpha=>alpha<240).length;
  console.log('missing helmet samples',empty,'errors',errors);
  if(empty||errors.length)throw Error('Hall presentation failed');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--bake-maps')){
  const keys=['courtyard','frost','factory','dungeon','roof','bog'];
  for(const [i,map] of keys.entries()){
   await run("CK.begin({map:'"+map+"',mode:'ffa',arenaSize:'classic',humans:1});CK.freeze(true);0");
   await sleep(220);
   const data=await run("(async()=>{const c=await CK.arenaPlate();return c.toDataURL().split(',')[1]})()");
   fs.writeFileSync(path.join(OUT,'tile'+i+'.png'),Buffer.from(data,'base64'));console.log(i,map,data.length);
  }
  console.log(errors);if(errors.length)throw Error('Map export failed');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--applause')||process.argv.includes('--cup-study')){
  await require('./curtain.cjs')({run,snap,send,sleep,errors,OUT});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--interval')){
  const rows=[];
  for(const [width,height] of [[1280,720],[640,360],[390,844],[1920,1080]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   for(const mode of ['ffa','teams']){
    await run(`CK.toMenu();CK.begin({mode:'${mode}',map:'courtyard',humans:1});CK.freeze(true);CK.adv(60);CK.draw();0`);
    if(mode==='ffa'){
     await run('CK.freeze(false);CK.setPause(true);CK.draw();0');await sleep(310);
     if(await run('document.getElementById("pause").hidden'))throw Error('No pause');
     await snap('pause-'+width);
     await run("document.getElementById('matchOptions').click();0");await sleep(170);
     await run("document.querySelector('#settings [data-back]').click();0");
     if(await run('document.getElementById("pause").hidden'))throw Error('Lost pause');
     await run('CK.setPause(false);CK.freeze(true);0');
    }
    const data=await run(`(()=>{
     const g=CK.G(),p=g.ents.find(e=>e.human===1);
     g.ents.forEach((e,i)=>{e.score=i;e.deaths=i%2;});
     if(g.mode==='ffa')p.score=16;else g.ents.find(e=>e.team!==p.team).score=48;
     CK.endMatch();CK.draw();
     return {mode:g.mode,win:g.winners.includes(p),hidden:document.getElementById('end').hidden};
    })()`);
    if(data.hidden||data.win!==(mode==='ffa'))throw Error('Result fixture '+JSON.stringify(data));
    await sleep(530);await snap(mode+'-'+width);rows.push({width,height,...data});
    await run("document.getElementById('againBtn').click();0");await sleep(120);
    if(!await run("!CK.G().over&&!CK.G().demo"))throw Error('Rematch failed');
   }
   console.log(width,rows.length);
  }
  fs.writeFileSync(path.join(OUT,'interval.json'),JSON.stringify({rows,errors},null,2));
  if(errors.length)throw Error('Interval');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--fitting-room')){
  await require('./gallery-room.cjs')({run,snap,send,sleep,errors,OUT});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--gallery-pads')){
  const report=[];
  for(const [width,height] of [[1280,720],[640,360],[390,844]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   const data=await run('('+fs.readFileSync(path.join(__dirname,'gallery-pad.body.js'),'utf8')+')()');
   console.log(width,data);report.push({width,height,data});
   await run("CK.toMenu();0");
  }
  fs.writeFileSync(path.join(OUT,'pad.json'),JSON.stringify({report,errors},null,2));
  if(errors.length)throw Error('Input errors');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--interiors')){
  const report=[];
  const routes={wardrobe:['tWardrobe'],settings:['tSettings'],controls:['tSettings','controlsOpen'],howto:['tHowto'],party:['tFriends','tParty'],online:['tFriends','tOnline'],setup:['tQuick','tCustom']};
  for(const [width,height] of [[1280,720],[844,390],[640,360],[390,844],[1920,1080]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   for(const [id,keys] of Object.entries(routes)){
    await run('CK.toMenu();CK.freeze(false);0');
    for(const key of keys)await run("document.getElementById('"+key+"').click();0");
    await sleep(390);
    const metrics=await run(`(()=>{
     const el=document.getElementById('${id}'),panel=el.querySelector('.panel')||el.firstElementChild;
     const buttons=[...el.querySelectorAll('button,input,select')].filter(b=>b.offsetWidth);
     return {hidden:el.hidden,n:buttons.length,outside:buttons.filter(b=>{const r=b.getBoundingClientRect();return r.left<-.5||r.right>innerWidth+.5}).map(b=>b.id||b.textContent.slice(0,24)),contentHeight:panel.scrollHeight,overflow:panel.scrollWidth-panel.clientWidth};
    })()`);
    if(!metrics||metrics.hidden||!metrics.n)throw Error('Missing '+id);
    await snap(id+'-'+width+'-'+height);
    report.push({width,height,id,...metrics});
    if(metrics.overflow>1||metrics.outside.length)console.log(width,id,metrics);
    if(id==='controls')await run('document.getElementById("controlsCancel").click();0');
   }
  }
  fs.writeFileSync(path.join(OUT,'interiors.json'),JSON.stringify({report,errors},null,2));
  console.log(report.length,errors);
  if(errors.length)throw Error('Interior errors');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--entry')){
  await run("CK.toMenu(); CK.freeze(false)");
  if(!packaged&&process.argv.includes('--desktop-layout'))await run("document.getElementById('tQuit').hidden=false");
  const layouts=[];
  for(const [width,height] of [[1280,720],[1280,800],[1920,1080],[844,390],[640,360],[1024,600],[390,844]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   await sleep(460);
   const info=await run(`(()=>{
    const data=[...document.querySelectorAll('#menu button')].filter(b=>b.offsetWidth).map(b=>{
     const {x,y,width,height}=b.getBoundingClientRect();
     return {id:b.id,x,y,width,height,over:b.scrollWidth>b.clientWidth+2};
    });
    return {w:innerWidth,h:innerHeight,data,scroll:document.querySelector('#menu').scrollHeight};
   })()`);
   const bad=info.data.filter(b=>b.y<-.5||b.x<-.5||b.y+b.height>height+1||b.x+b.width>width+1||b.over);
   console.log(width,height,info.data.length,'outside',bad.map(b=>b.id));
   layouts.push({...info,bad});await snap('menu-'+width+'-'+height);
   for(const key of ['tQuick','tFriends']){
    await run("document.getElementById('"+key+"').click()");
    await sleep(225);await snap(key+'-'+width+'-'+height);
    await run("document.querySelector('#"+(key==='tQuick'?'quickRoute':'friendsRoute')+" [data-back]').click()");
   }
  }
  fs.writeFileSync(path.join(OUT,'layouts.json'),JSON.stringify({layouts,errors},null,2));
  if(errors.length||layouts.some(l=>l.data.length<8||l.bad.length))throw Error('Missing or clipped routes');
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--voices')){
  for(const [label,elapsed] of [['impact',.105],['return',.66],['landing',1.34]]){
   const state=await run(`(()=>{
    CK.begin({map:'courtyard',mode:'ffa',humans:1});CK.freeze(true);
    const g=CK.G();g.clock=10;g.banner=null;
    for(let i=1;i<=3;i++){
     const e=g.ents[i];e.x=250+i*190;e.y=478;e.protect=0;e.inv=0;
     e.kit={...e.kit,helm:['great','horned','kettle','crest'][i],metal:['steel','gold','dark','steel'][i]};
     CK.ko(e,g.ents[0],'bonked');
    }
    const n=Math.round(${elapsed}*60);CK.adv(n);
    g.bubbles=g.ents.slice(4).map((e,i)=>({e,text:i===2?'Sorry!':'Boing!',t:1,max:2}));
    g.banner={title:'METEOR SHOWER',sub:'Custard is falling from the sky',kind:'hazard',col:'#ff8040',t:1.4,max:2.2};
    CK.draw();
    return {helm:g.parts.filter(p=>p.droppedHelm).map(p=>[p.kit.helm,p.z,CKArmour.has(p)]),engine:CKArmour.stats()};
   })()`);
   console.log(label,state);if(state.helm.length<3||state.helm.some(x=>!x[2])||errors.length)throw Error(JSON.stringify({state,errors}));await snap(label);
  }
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--cannon-study')){
  await require('./cannon-study.cjs')({run,snap,errors,software,OUT});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--catch-study')){
  await require('./catch-study.cjs')({run,snap,errors,software,OUT});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--throw-study')){
  await require('./throw-study.cjs')({run,snap,errors,software,OUT});ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--silk')){
  await require('./silk-review.cjs')({run,snap,errors,OUT});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--joinery')){
  for(const [phase,clock] of [['down',4.2],['warn',5.9],['up',6.45]]){
   const review=await run(`(async()=>{
    CK.begin({map:'dungeon',mode:'ffa',humans:1});CK.freeze(true);
    const g=CK.G(),e=g.ents.find(a=>a.human===1);
    g.clock=${clock};g.banner=null;
    Object.assign(e,{dead:true,lastKO:{by:'Bran',src:'sword'},respawn:1});
    g.pads.forEach((p,i)=>{p.item=['bow','crossbow','bombs','cannon'][i%4]});
    g.pickups=['speed','big','boss','steve','norr'].map((kind,i)=>({kind,tier:Math.min(i+1,4),x:440+100*i,y:288,t:1}));
    for(let i=0;i<g.crateHp.length;i+=2)if(g.crateHp[i])g.crateHp[i]=1;
    return [g.mapKey,g.pads.length,g.clock];
   })()`);
   console.log(phase,review);await sleep(220);await snap(phase);
  }
  if(errors.length)throw Error(JSON.stringify(errors));
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--visitor')){
  await require('./visitor-review.cjs')({OUT,run,errors,software});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--kitchen')){
  await require('./kitchen-review.cjs')({OUT,run,errors,software});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--crossing')){
  await require('./crossing-review.cjs')({OUT,run,errors});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--armour')){
  await require('./armour-review.cjs')({run,snap,errors,OUT});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--firelight-tour')){
  if(!packaged)throw Error('Only compare real packaged builds');
  await require('./firelight-tour.cjs')({run,send,OUT,errors,sleep});
  ws.close();chrome.kill();return;
 }
 if(process.argv.includes('--reel')){
  if(!packaged)throw Error('Use the packaged game for review footage');
  await require('./gilded-reel.cjs')({run,send,OUT,errors});
  ws.close();chrome.kill();return;
 }
 for(const mode of ['ffa','teams','lks','kotp','heist','race','flags','hotpie']){
  for(const map of ['courtyard','factory','frost','roof','bog','dungeon']){
   const data=await run(`CK.begin({map:'${map}',mode:'${mode}',humans:1});CK.freeze(true);CK.adv(275);[CK.G().mode,CK.G().mapKey,CK.G().map.theme,CK.G().ents.length]`);
   console.log(mode,map,...data);
   if(data[0]!==mode||data[1]!==map||!data[3]||errors.length)throw Error(JSON.stringify([data,errors]));
   if(!finish){await snap(mode+'-'+map);continue;}
   // Yield every ten simulation seconds. In active mode send the built-in AI's directions to the real player controls.
   let state;
   for(let chunk=0;chunk<45;chunk++){
    state=await run(`(()=>{const g=CK.G(),p=g.ents.find(e=>e.human===1);
     CK.freeze(false);
     try{
      for(let i=0;i<600&&!g.over;i++){
       if(${active}&&p&&!p.dead){
        const a=CK.botInput(p,1/60);
        Object.assign(CK.keys,{KeyW:a.my<-.28,KeyS:a.my>.28,KeyA:a.mx<-.28,KeyD:a.mx>.28,Space:a.atk,KeyE:a.block,ShiftLeft:a.dash});
       }
       CK.adv(1);
      }
     }finally{CK.freeze(true);if(${active})for(const k of ['KeyW','KeyS','KeyA','KeyD','Space','KeyE','ShiftLeft'])CK.keys[k]=false;}
     return {over:g.over,actor:p?.name,seconds:g.clock,finite:g.ents.every(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)),remaining:g.time}})()`);
    if(!state.finite||errors.length)throw Error(JSON.stringify({mode,map,state,errors}));
    if(state.over)break;
   }
   finished.push({mode,map,...state});
   fs.writeFileSync(path.join(OUT,'rounds.json'),JSON.stringify({packaged,active,finished,errors},null,2));
   if(!state.over)throw Error('Round did not finish '+mode+' '+map);
  }
 }
 const renderer=await run('({...CKGilded.stats(),actors:CKArmour.stats()})');
 fs.writeFileSync(path.join(OUT,'renderer.json'),JSON.stringify(renderer,null,2));
 console.log('Renderer',renderer);
 if(!renderer.bakes||software&&renderer.renderer!=='software'||process.argv.includes('--gpu')&&renderer.renderer!=='webgl2')throw Error('Unexpected renderer');
 console.log('Runtime errors',errors);if(errors.length)throw Error('runtime exceptions');
 ws.close();chrome.kill();
})().catch(error=>{console.error(error);if(ws)ws.close();chrome.kill();process.exitCode=1;});
