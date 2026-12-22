'use strict';
// Runs the real page in Mobile Safari inside Apple's iPhone simulator (Mac only)
// and reports what loads, what Safari lacks, how a tap plays and how it looks.
//   sudo safaridriver --enable && node qa/iphone-check.cjs build/iphone
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {spawn,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'build/iphone'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.m4a':'audio/mp4','.wav':'audio/wav','.woff2':'font/woff2','.json':'application/json','.webmanifest':'application/manifest+json'};
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 let sent=0;
 const web=http.createServer((q,r)=>{
  const file=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));
  if(!file.startsWith(root)||!fs.existsSync(file)||!fs.statSync(file).isFile()){r.writeHead(404);return r.end()}
  const size=fs.statSync(file).size,type=types[path.extname(file)]||'application/octet-stream',m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');
  // Safari refuses media from a server that ignores byte ranges.
  const from=m?+m[1]:0,to=m&&m[2]?Math.min(+m[2],size-1):size-1;sent+=to-from+1;
  r.writeHead(m?206:200,{'Content-Type':type,'Accept-Ranges':'bytes','Content-Length':to-from+1,...(m?{'Content-Range':`bytes ${from}-${to}/${size}`}:{})});
  fs.createReadStream(file,{start:from,end:to}).pipe(r);
 });
 await new Promise(r=>web.listen(0,'127.0.0.1',r));
 const list=JSON.parse(execFileSync('xcrun',['simctl','list','devices','available','-j'],{encoding:'utf8'})).devices;
 const phones=Object.entries(list).filter(([k])=>/iOS/.test(k)).flatMap(([k,v])=>v.filter(d=>/^iPhone/.test(d.name)).map(d=>({...d,os:k.replace(/.*iOS-/,'').replace('-','.')})));
 const phone=phones.filter(d=>/iPhone \d+$/.test(d.name)).at(-1)||phones.at(-1);
 console.log('Simulator: '+phone.name+' · iOS '+phone.os);
 execFileSync('xcrun',['simctl','boot',phone.udid]);execFileSync('xcrun',['simctl','bootstatus',phone.udid,'-b'],{stdio:'ignore',timeout:400000});
 const driver=spawn('safaridriver',['-p','4455'],{stdio:'inherit'});await sleep(3000);
 const call=async(method,url,body)=>{const r=await fetch('http://127.0.0.1:4455'+url,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(240000)});const j=await r.json();if(j.value?.error)throw Error(url+' '+j.value.error+': '+j.value.message);return j.value};
 const report={device:phone.name,ios:phone.os,steps:[]};let s;
 const save=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,1));
 try{
  const session=await call('POST','/session',{capabilities:{alwaysMatch:{browserName:'safari',platformName:'iOS','safari:useSimulator':true,'safari:deviceUDID':phone.udid}}});
  s='/session/'+session.sessionId;report.browser=session.capabilities.browserVersion;
  await call('POST',s+'/timeouts',{script:120000,pageLoad:180000});
  const js=(script,...args)=>call('POST',s+'/execute/sync',{script,args});
  const wait=(script,...args)=>call('POST',s+'/execute/async',{script,args});
  const shot=async name=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(await call('GET',s+'/screenshot'),'base64'));
  const whole=name=>{try{execFileSync('xcrun',['simctl','io',phone.udid,'screenshot',path.join(out,name+'-device.png')],{stdio:'ignore'})}catch{}};
  const turn=async o=>{try{await call('POST',s+'/orientation',{orientation:o});await sleep(2500);return true}catch(e){report.steps.push('Could not turn the simulator: '+e.message.slice(0,140));return false}};
  const t0=Date.now();
  await call('POST',s+'/url',{url:`http://127.0.0.1:${web.address().port}/index.html?qa=1`});
  report.loadMs=Date.now()-t0;report.loadedMB=+(sent/1048576).toFixed(1);
  await js(`window.__errors=[];addEventListener('error',e=>__errors.push(String(e.message)+' '+(e.filename||'')+':'+e.lineno));addEventListener('unhandledrejection',e=>__errors.push('Promise: '+e.reason))`);
  await sleep(3000);await shot('1-portrait');whole('1-portrait');
  report.landscape=await turn('LANDSCAPE');await shot('2-hall');whole('2-hall');
  report.supports=await js(`const c=document.createElement('canvas'),x=c.getContext('2d'),a=new Audio();a.volume=.3;return {
   game:!!window.CK,version:navigator.userAgent.match(/Version\\/([\\d.]+)/)?.[1],view:[innerWidth,innerHeight,devicePixelRatio],
   canvasFilter:'filter' in x,roundRect:!!x.roundRect,webgl2:!!document.createElement('canvas').getContext('webgl2'),
   musicVolumeObeys:Math.abs(a.volume-.3)<.01,fullscreen:!!document.documentElement.requestFullscreen,homeScreen:'standalone' in navigator,
   wav:a.canPlayType('audio/wav'),aac:a.canPlayType('audio/mp4; codecs="mp4a.40.2"'),coarse:matchMedia('(pointer:coarse)').matches,gamepads:!!navigator.getGamepads}`);
  save();
  report.sprites=await wait(`const d=arguments[arguments.length-1];CK.sprLoadAll().then(()=>d(CK.spritesReady()),e=>d(String(e)))`);
  for(const [map,mode] of [['courtyard','ffa'],['frost','flags'],['dungeon','hotpie']]){
   await js(`CK.freeze(false);CK.begin({map:arguments[0],mode:arguments[1],humans:1})`,map,mode);await sleep(3500);
   const rate=await wait(`const d=arguments[arguments.length-1],t=[];let last=performance.now();const f=n=>{t.push(n-last);last=n;if(t.length<240)requestAnimationFrame(f);else{t.sort((a,b)=>a-b);d({middle:+t[120].toFixed(1),slowest5pc:+t[228].toFixed(1),fps:Math.round(1000/(t.reduce((a,b)=>a+b)/t.length))})}};requestAnimationFrame(f)`);
   report.steps.push({map,mode,rate,renderer:await js(`try{return CK.armourStats?.()||null}catch(e){return String(e)}`)});
   await shot('3-'+map);if(map==='courtyard')whole('3-courtyard');save();
  }
  // A real thumb on the real buttons.
  await js(`CK.begin({map:'courtyard',mode:'ffa',humans:1});return 1`);await sleep(3000);
  const before=await js(`const e=CK.G().ents.find(e=>e.human);return [e.x,e.y]`);
  const spots=await js(`return ['joy','bSwing','bDash','bBlock'].map(i=>{const e=document.getElementById(i);if(!e)return [i,null];const r=e.getBoundingClientRect();return [i,Math.round(r.left+r.width/2),Math.round(r.top+r.height/2),Math.round(r.width),Math.round(r.height)]})`);
  report.touchButtons=spots;const joy=spots[0];
  if(joy[1]){
   await call('POST',s+'/actions',{actions:[{type:'pointer',id:'thumb',parameters:{pointerType:'touch'},actions:[{type:'pointerMove',duration:0,x:joy[1],y:joy[2]},{type:'pointerDown',button:0},{type:'pointerMove',duration:200,x:joy[1]+40,y:joy[2]+10},{type:'pause',duration:900},{type:'pointerUp',button:0}]}]});
   const after=await js(`const e=CK.G().ents.find(e=>e.human);return [e.x,e.y]`);
   report.thumbMovedKnight=Math.round(Math.hypot(after[0]-before[0],after[1]-before[1]));
  }
  report.errors=await js('return window.__errors');
 }catch(e){report.failed=e.message;console.error(e);process.exitCode=1}
 finally{save();console.log(JSON.stringify(report,null,1));try{if(s)await call('DELETE',s)}catch{}driver.kill();web.close();setTimeout(()=>process.exit(),1500)}
})();
