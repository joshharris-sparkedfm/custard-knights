'use strict';
// Lets a slow tester play the real page. Time stops between commands, so a
// person or an agent can look at the screen, decide, and then press real keys.
//   node qa/playtester.cjs serve <port> <output folder> [--phone|--portrait]
//   node qa/playtester.cjs <port> "click 640 400; wait 800; hold KeyD 600; shot arena"
// Commands: wait ms | down CODE | up CODE | tap CODE | hold CODE ms | keys A+B ms
//   click x y | touch x y [ms] | drag x y x2 y2 ms | move x y | press "Button text"
//   With --dev only, one command per line: js EXPRESSION (opens the page with ?qa=1)
//   fight ms | film name frames everyMs | shot name | look | errors | reload | size w h
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os');
const {spawn,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const args=process.argv.slice(2);
if(args[0]!=='serve'){
 const req=http.request({host:'127.0.0.1',port:Number(args[0]),method:'POST',path:'/'},res=>{let s='';res.on('data',d=>s+=d);res.on('end',()=>console.log(s))});
 req.on('error',e=>{console.error('The tester is not running: '+e.message);process.exitCode=1});
 req.end(args.slice(1).join(' '));
}else serve(Number(args[1]),path.resolve(args[2]),args.slice(3)).catch(e=>{console.error(e);process.exit(1)});

// Installed before the page runs. One clock drives frames, timers and dates.
const clock=`(()=>{
 const now=performance.now.bind(performance),raf=requestAnimationFrame.bind(window),st=setTimeout.bind(window),D=Date.now.bind(Date);
 let lost=0,held=null,id=1;const q=new Map(),late=[];
 performance.now=()=>held===null?now()-lost:held;
 Date.now=()=>Math.round(D()-lost-(held===null?0:now()-lost-held));
 window.requestAnimationFrame=f=>{q.set(++id,f);return id};window.cancelAnimationFrame=i=>q.delete(i);
 window.setTimeout=(f,ms,...a)=>st(()=>held===null?(typeof f==='function'?f(...a):0):late.push(()=>f(...a)),ms);
 const pump=()=>{raf(pump);if(held!==null)return;const run=[...q.values()];q.clear();const t=performance.now();for(const f of run)try{f(t)}catch(e){st(()=>{throw e})}};raf(pump);
 window.__hold=()=>{if(held===null)held=now()-lost};
 window.__go=()=>{if(held!==null){lost=now()-held;held=null;for(const f of late.splice(0))f()}};
})()`;
const vk={Space:32,Enter:13,Escape:27,Tab:9,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40,ShiftLeft:16,ShiftRight:16,ControlLeft:17,Backspace:8};
const keyInfo=code=>/^Key/.test(code)?{code,key:code[3].toLowerCase(),windowsVirtualKeyCode:code.charCodeAt(3)}:
 /^Digit/.test(code)?{code,key:code[5],windowsVirtualKeyCode:code.charCodeAt(5)}:
 {code,key:code==='Space'?' ':code.replace(/Left$|Right$/,m=>code.startsWith('Arrow')?m:''),windowsVirtualKeyCode:vk[code]||0};

async function serve(port,out,flags){
 fs.mkdirSync(out,{recursive:true});
 const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.m4a':'audio/mp4','.wav':'audio/wav','.woff2':'font/woff2','.json':'application/json','.webmanifest':'application/manifest+json'};
 const web=http.createServer((q,r)=>{
  const file=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));
  if(!file.startsWith(root)||!fs.existsSync(file)||!fs.statSync(file).isFile()){r.writeHead(404);return r.end()}
  if(path.basename(file)==='index.html'){ // Only this served copy lets "fight" see who is nearby.
   const mark="if(new URLSearchParams(location.search).has('qa')){",page=fs.readFileSync(file,'utf8').replace(mark,()=>'window.__G=()=>G;'+mark);
   r.writeHead(200,{'Content-Type':'text/html'});return r.end(page);
  }
  r.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Content-Length':fs.statSync(file).size});fs.createReadStream(file).pipe(r);
 });
 await new Promise(r=>web.listen(0,'127.0.0.1',r));
 const phone=flags.includes('--phone')||flags.includes('--portrait');
 let size=flags.includes('--portrait')?[390,844]:phone?[844,390]:[1280,720];
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'ck-play-'));
 const chrome=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,860','--mute-audio','--no-first-run','--autoplay-policy=no-user-gesture-required','about:blank'],{stdio:'ignore'});
 process.on('exit',()=>{try{chrome.kill()}catch{}});
 let dev;for(let i=0;i<80&&!dev;i++){try{dev=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{await sleep(200)}}
 const tab=(await(await fetch(`http://127.0.0.1:${dev}/json`)).json()).find(t=>t.type==='page');
 const ws=new WebSocket(tab.webSocketDebuggerUrl),wait=new Map(),errors=[];let n=0;
 await new Promise(r=>ws.onopen=r);
 ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){const p=wait.get(d.id);wait.delete(d.id);d.error?p[1](Error(d.error.message)):p[0](d.result)}
  if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);
  if(d.method==='Runtime.consoleAPICalled'&&d.params.type==='error')errors.push(d.params.args.map(a=>a.value||a.description).join(' '));};
 const send=(method,params={})=>new Promise((a,b)=>{const id=++n;wait.set(id,[a,b]);ws.send(JSON.stringify({id,method,params}))});
 const js=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 const metrics=()=>send('Emulation.setDeviceMetricsOverride',{width:size[0],height:size[1],deviceScaleFactor:phone?2:1,mobile:phone});
 await send('Page.enable');await send('Runtime.enable');await metrics();
 if(phone){await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'});}
 await send('Page.addScriptToEvaluateOnNewDocument',{source:clock});
 await send('Page.navigate',{url:`http://127.0.0.1:${web.address().port}/index.html${flags.includes('--dev')?'?qa=1':''}`});await sleep(6000);
 const held=new Set();
 const key=async(type,code)=>{type==='keyDown'?held.add(code):held.delete(code);const k=keyInfo(code);await send('Input.dispatchKeyEvent',{type,...k,...(type==='keyDown'&&code==='Enter'?{text:'\r'}:{})})};
 const run=async ms=>{await js('__go()');await sleep(ms);await js('__hold()')};
 const click=async(x,y)=>{if(phone){await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await run(90);await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});return run(120)}
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await run(80);await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});await run(120)};
 const image=async(name,ext='png')=>{const s=await send('Page.captureScreenshot',{format:ext==='jpg'?'jpeg':'png',...(ext==='jpg'?{quality:80}:{})});const f=path.join(out,name+'.'+ext);fs.writeFileSync(f,Buffer.from(s.data,'base64'));return f};
 // Plain on-screen text and what can be pressed. No game internals.
 const look=()=>js(`(()=>{const seen=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);if(r.width<4||r.height<4||s.visibility==='hidden'||s.display==='none'||+s.opacity<.05||r.bottom<0||r.top>innerHeight)return null;const x=Math.max(1,Math.min(innerWidth-1,r.left+r.width/2)),y=Math.max(1,Math.min(innerHeight-1,r.top+r.height/2)),t=document.elementFromPoint(x,y);return t&&(e.contains(t)||t.contains(e))?[Math.round(x),Math.round(y)]:null};
  const buttons=[...document.querySelectorAll('button,a,input,select,[role=button],[tabindex]')].map(e=>{const p=seen(e);return p&&'  '+p.join(',')+'  '+(e.disabled?'(disabled) ':'')+(e.getAttribute('aria-label')||e.innerText||e.value||e.id||'').replace(/\\s+/g,' ').trim().slice(0,90)}).filter(Boolean);
  return 'ON SCREEN:\\n'+document.body.innerText.replace(/\\n\\s*\\n+/g,'\\n').slice(0,1800)+'\\nCAN PRESS (x,y):\\n'+buttons.join('\\n')})()`);
 // An ordinary player pressing the real keys: walks to the nearest rival,
 // swings on arrival, sometimes blocks. About 180 ms behind the action.
 const fight=async ms=>{const end=Date.now()+ms;const set=async want=>{for(const c of ['KeyW','KeyA','KeyS','KeyD','KeyE'])if(want.has(c)!==held.has(c))await key(want.has(c)?'keyDown':'keyUp',c)};
  await js('__go()');let note='';
  while(Date.now()<end){
   const s=await js(`(()=>{try{const G=__G();if(!G||G.over||G.demo)return null;const e=G.ents.find(x=>x.human===1);if(!e)return null;const foes=G.horde?[...(G.horde.boss?[G.horde.boss]:[]),...G.horde.hens]:G.ents.filter(o=>o!==e&&!o.dead&&!(o.falling>0)&&o.hp>0&&!(o.team&&o.team===e.team));let b=null,d=1e9;for(const o of foes){const k=Math.hypot(o.x-e.x,o.y-e.y);if(k<d){d=k;b=o}}return {x:b?b.x-e.x:0,y:b?b.y-e.y:0,d,has:!!b}}catch(x){return null}})()`);
   if(!s){note='The match is not running (it may have finished).';break}
   const want=new Set();if(s.has&&s.d>58){if(s.x>20)want.add('KeyD');if(s.x<-20)want.add('KeyA');if(s.y>20)want.add('KeyS');if(s.y<-20)want.add('KeyW')}
   if(s.has&&s.d<120&&Math.random()<.18)want.add('KeyE');await set(want);
   if(s.has&&s.d<92&&!want.has('KeyE')){await key('keyDown','KeyF');await sleep(60);await key('keyUp','KeyF')}
   await sleep(170);
  }
  await set(new Set());await js('__hold()');return note};
 const unquote=s=>s.replace(/^["']|["']$/g,'');
 async function command(line){
  const [verb,...a]=line.trim().split(/\s+/),num=a.map(Number);
  if(verb==='wait')return run(Math.min(num[0],30000));
  if(verb==='down')return key('keyDown',a[0]);if(verb==='up')return key('keyUp',a[0]);
  if(verb==='tap'){await key('keyDown',a[0]);await run(70);await key('keyUp',a[0]);return run(60)}
  if(verb==='hold'||verb==='keys'){const c=a[0].split('+');for(const k of c)await key('keyDown',k);await run(Math.min(num[1]||300,10000));for(const k of c)await key('keyUp',k);return run(30)}
  if(verb==='click')return click(num[0],num[1]);
  if(verb==='move')return send('Input.dispatchMouseEvent',{type:'mouseMoved',x:num[0],y:num[1]}).then(()=>{});
  if(verb==='touch'){await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:num[0],y:num[1]}]});await run(num[2]||100);await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});return run(60)}
  if(verb==='drag'){await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:num[0],y:num[1]}]});await run(40);await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:num[2],y:num[3]}]});await run(num[4]||600);await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});return run(40)}
  if(verb==='press'){const t=unquote(a.join(' '));const p=await js(`(()=>{const t=${JSON.stringify(t.toLowerCase())};const all=[...document.querySelectorAll('button,a,label,select,[role=button]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&!e.disabled&&getComputedStyle(e).visibility!=='hidden'});const name=e=>(e.getAttribute('aria-label')||e.innerText||'').replace(/\\s+/g,' ').trim().toLowerCase();const e=all.find(e=>name(e)===t)||all.find(e=>name(e).startsWith(t))||all.find(e=>name(e).includes(t));if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`);if(!p)return 'No visible button matches '+t;return click(...p)}
  if(verb==='fight')return fight(Math.min(num[0]||8000,60000));
  if(verb==='film'){const list=[];const k=Math.min(num[1]||8,16),every=num[2]||120;for(let i=0;i<k;i++){list.push(await image('_f'+String(i).padStart(2,'0'),'jpg'));await run(every)}
   const f=path.join(out,a[0]+'.jpg');execFileSync('ffmpeg',['-y','-loglevel','error','-i',path.join(out,'_f%02d.jpg'),'-vf',`scale=640:-1,tile=4x${Math.ceil(k/4)}`,'-frames:v','1',f]);list.forEach(x=>fs.unlinkSync(x));return 'film '+f}
  if(verb==='js'&&flags.includes('--dev')){const v=await js(line.trim().slice(3));return v===undefined?'':JSON.stringify(v)}
  if(verb==='shot')return 'shot '+await image(a[0]||'view');
  if(verb==='look')return look();
  if(verb==='errors')return errors.length?errors.splice(0).join('\n'):'No page errors.';
  if(verb==='reload'){await send('Page.reload');await sleep(6000);return 'Reloaded. Saves are kept.'}
  if(verb==='size'){size=[num[0],num[1]];await metrics();return run(300)}
  return 'Unknown command: '+verb;
 }
 let queue=Promise.resolve();
 http.createServer((q,r)=>{let body='';q.on('data',d=>body+=d);q.on('end',()=>{queue=queue.then(async()=>{const said=[];
  for(const line of body.split(flags.includes('--dev')?/\n/:/[;\n]/).filter(s=>s.trim()))try{if(line.trim()==='quit'){r.end('Closed.');chrome.kill();process.exit(0)}const v=await command(line);if(v)said.push(v)}catch(e){said.push('Failed: '+line.trim()+' → '+e.message)}
  r.end(said.join('\n')||'Done.')})})}).listen(port,'127.0.0.1',()=>console.log('Tester ready on '+port+', pictures in '+out));
}
