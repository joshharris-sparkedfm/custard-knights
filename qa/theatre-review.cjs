// Render the unmodified theatre at 15 fps with a separate review caption track.
const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const ROOT=path.resolve(process.env.CK_RUNTIME_ROOT||path.join(__dirname,'..')),CHROME=process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),browsers=[],passed=[];
const OUT=path.resolve(process.argv[2]||path.join(ROOT,'build/Steam-remodel'));
fs.mkdirSync(OUT,{recursive:true});
let encoder;
async function browser(name){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'ck-network-'));
 const child=spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,800','--autoplay-policy=no-user-gesture-required','--mute-audio','about:blank'],{stdio:'ignore'});
 const b={child,name};browsers.push(b);let port;
 for(let i=0;i<60;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]);break;}catch{await sleep(250);}}
 if(!port)throw Error(name+' Chrome failed');
 const tab=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page');
 const ws=new WebSocket(tab.webSocketDebuggerUrl);b.ws=ws;let id=0;const pending=new Map();
 const send=(method,params={})=>new Promise((resolve,reject)=>{const key=++id,timer=setTimeout(()=>{pending.delete(key);reject(Error(name+' '+method+' timeout'));},30000);pending.set(key,{resolve,reject,timer});ws.send(JSON.stringify({id:key,method,params}));});
 ws.onmessage=m=>{const d=JSON.parse(m.data),p=pending.get(d.id);if(p){clearTimeout(p.timer);pending.delete(d.id);d.error?p.reject(Error(JSON.stringify(d.error))):p.resolve(d.result);}};
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 b.send=send;b.run=async(expression)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,timeout:25000});if(r.exceptionDetails)throw Error(name+': '+JSON.stringify(r.exceptionDetails));return r.result.value;};
 b.wait=async(expr,label)=>{for(let i=0;i<100;i++){if(await b.run(expr))return;await sleep(200);}throw Error(name+': '+label);};
 await send('Page.navigate',{url:'file:///'+path.join(ROOT,'index.html').replace(/\\/g,'/')+'?qa=1'});
 await b.wait('!!window.CK','game load');await b.run(`document.getElementById('nameIn').value=${JSON.stringify(name)};CK.freeze(true);0`);return b;
}
(async()=>{const b=await browser('Animation review');await b.run('CK.sprLoadAll()');await b.run('CK.sprites('+(process.argv[3]!=='classic')+');0');
 {
  // file:// assigns separate origins to PNGs. Inline the unchanged local
  // bytes for canvas readback in the isolated visual inspection only.
  for(const film of ['theft','supper','halfway','return'])for(let page=0;page<3;page++){
   const data=fs.readFileSync(path.join(ROOT,'game',film+page+'.webp')).toString('base64');
   await b.run("CKTournamentArt."+film+"["+page+"].src='data:image/webp;base64,"+data+"';0");
  }
  for(const name of ['cast','seal','valley','props','court','company','lantern','inlays','palfrey']){
   const src=fs.readFileSync(path.join(ROOT,'game',['company','court','lantern','inlays','palfrey'].includes(name)?name+'.png':name==='props'?'story-props.png':name==='valley'?'custardia-valley.png':'bakery-'+name+'.png')).toString('base64');
   await b.run("CKTournamentArt."+name+".src='data:image/png;base64,"+src+"';0");
  }
  }
 const list=await b.run(`(async()=>{
 const art=CKTournamentArt,story=CKStoryScenes;
 await Promise.all([document.fonts.ready,...art.theft.concat(art.supper,art.halfway,art.return).map(p=>p.decode()),art.inlays.decode(),art.palfrey.decode(),art.lantern.decode(),art.company.decode(),art.court.decode(),art.props.decode(),art.seal.decode(),art.cast.decode(),art.valley.decode()]);
 const stage=document.createElement("canvas"),video=document.createElement("canvas");
 stage.width=video.width=1000;stage.height=560;video.height=664;
 const c=video.getContext("2d"),scenes=[];
 for(const [id,phases] of Object.entries(story.scenes))for(const [phase,def] of Object.entries(phases)){
  scenes.push({id,phase,duration:def.duration});
  story.render(stage,1,{id,phase,drawKnight:art.drawKnight,drawSteve:art.drawSteve});
 }
 await new Promise(r=>setTimeout(r,700));
 window.theatreFrame=(i,frame)=>{
 const {id,phase}=scenes[i],t=frame/16,q=story.captions(id,phase,t);
 if(!q||!story.render(stage,t,{id,phase,drawKnight:art.drawKnight,drawSteve:art.drawSteve}))throw Error('missing stage');
 c.drawImage(stage,0,0);c.fillStyle="#241935";c.fillRect(0,560,1000,104);
 c.fillStyle="#ffd35a";c.font='26px "Lilita One"';c.textAlign='left';c.fillText(q.speaker,34,600);
 c.fillStyle="#cdaadd";c.textAlign='right';c.font="800 16px Nunito";c.fillText(id.toUpperCase()+"  /  "+phase.toUpperCase(),966,598);
 c.fillStyle="#fff7e0";c.textAlign="left";c.font="800 24px Nunito";c.fillText(q.text,34,639,934);
 return video.toDataURL("image/jpeg",.91).split(",")[1];
 };
 return scenes;
 })()`);
 encoder=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','16','-i','pipe:0','-c:v','libx264','-threads','4','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',path.join(OUT,'theatre.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const done=new Promise((res,rej)=>{encoder.on('error',rej);encoder.on('exit',code=>code?rej(Error('ffmpeg '+code)):res())});
 let seconds=0;
 for(const [i,scene] of list.entries()){
  scene.start=seconds;seconds+=scene.duration;
  for(let f=0;f<scene.duration*16;f+=4){
   const images=await b.run('Array.from({length:4},(_,j)=>theatreFrame('+i+','+f+'+j))');
   for(const image of images)if(!encoder.stdin.write(Buffer.from(image,'base64')))await new Promise(r=>encoder.stdin.once('drain',r));
  }
  console.log(scene.id,scene.phase,scene.start,seconds);
 }
 encoder.stdin.end();await done;
 fs.writeFileSync(path.join(OUT,'theatre.json'),JSON.stringify(list,null,2));
})().catch(e=>{console.error(e);encoder?.kill();process.exitCode=1}).finally(()=>{for(const b of browsers){b.ws?.close();b.child.kill()}});
