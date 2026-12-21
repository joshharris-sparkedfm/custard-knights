// Actual renderer contact sheets and combat presentation acceptance.
// Usage: node qa/cosmetics-review.cjs shard workerCount [batchLimit]
const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const ROOT=path.resolve(process.env.CK_RUNTIME_ROOT||path.join(__dirname,'..')),CHROME=process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),browsers=[],passed=[];
const OUT=path.join(ROOT,'build/gilded/cosmetics');fs.mkdirSync(OUT,{recursive:true});
// Serve the artwork and canvas at one origin so pixel reads stay enabled.
const server=require('node:http').createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost').pathname;
 const file=path.resolve(ROOT,'.'+url);
 if(!file.startsWith(ROOT+path.sep)||!/^\/(?:index\.html|menu-theme\.mp3|(?:sprites|vendor|game|audio|art\/keyart)\/[\w./-]+)$/.test(url))return res.writeHead(404).end();
 const types={'.js':'text/javascript','.html':'text/html','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg','.css':'text/css'};
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
});
async function browser(name){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'ck-network-'));
 const child=spawn(CHROME,['--headless=new','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,800','--autoplay-policy=no-user-gesture-required','--mute-audio','about:blank'],{stdio:'ignore'});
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
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/index.html?qa=1'});
 await b.wait('!!window.CK','game load');await b.run(`document.getElementById('nameIn').value=${JSON.stringify(name)};CK.freeze(true);0`);return b;
}
(async()=>{
 const b=await browser('Cosmetics'),shard=Number(process.argv[2]||0),workers=Number(process.argv[3]||1);
 await b.wait("CK.portraitReady()","portrait");
 await b.run("CK.sprLoadAll()");
 if(!await b.run("CK.sprLoadVisors()"))throw Error("open visor");
 const setup=await b.run(`(async()=>{
 const cfg=CK.cosmeticGrid(),canvas=document.createElement('canvas'),size=112,N=16;
 canvas.width=canvas.height=N*size;
 const x=canvas.getContext('2d',{willReadFrequently:true});
 const menu=document.getElementById('heroCv');
 const menuCtx=menu.getContext('2d');
 const modes=new Set();
 let maxJump=0,previous;
 for(let f=0;f<300;f++){
  const frames=CK.portraitFrame(f/30);
  modes.add(frames.map(q=>q.an+q.di+q.mir).join('|'));
  const sample=menuCtx.getImageData(270,260,340,415).data;
  let n=0;
  for(let j=3;j<sample.length;j+=32)n+=sample[j]>245;
  if(n<1500)throw Error('Empty portrait '+f);
  if(previous)maxJump=Math.max(maxJump,Math.abs(n-previous)/previous);
  previous=n;
 }
 if(modes.size!==1||maxJump>.08)throw Error('Unstable menu '+JSON.stringify([...modes])+' '+maxJump);
 const sheets=window.CK_SPRITES;
 CK.begin({humans:0});CK.sprites(true);CK.G().clock=.82;CK.G().ev=null;
 const keys=['emblem','blade','cape','pose','plume','metal','color','visor','helm'];
 const count=keys.reduce((v,k)=>v*cfg[k].length,1);
 const draw=(kit,face,idx,chick=false)=>{
  const player=CK.mkKnight({id:42,kit,color:kit.color,face,cape:kit.cape,emblem:kit.emblem,blade:kit.blade,pose:kit.pose,collectionPreview:true,chick,chickSkin:kit.chick});
  CK.withCtx(x,()=>{x.save();x.translate(idx%N*size+56,Math.floor(idx/N)*size+65);x.scale(.67,.67);CK.drawKnight(player);x.restore()});
 };
 const inspect=(num,keep)=>{
  const data=x.getImageData(0,0,canvas.width,canvas.height).data;
  let low=1e6,high=0,bad=[],hash=0;
  for(let j=0;j<num;j++){
   const offset=(Math.floor(j/N)*canvas.width+(j%N))*size;
   let n=0,edge=0;
   for(let row=0;row<size;row++){
    let k=(offset+row*canvas.width)*4;
    for(let col=0;col<size;col++,k+=4)if(data[k+3]>110){
     n++;if(!row||!col||row===size-1||col===size-1)edge++;
     hash=(Math.imul(hash,31)+data[k]+257*data[k+1]+65537*data[k+2])|0;
    }
   }
   low=Math.min(low,n);high=Math.max(high,n);if(n<145||edge)bad.push([j,n,edge]);
  }
  return {num,low,high,hash,bad,png:(keep||bad.length)?canvas.toDataURL().split(',')[1]:null};
 };
 window.inspectKits=(from,keep)=>{
  x.clearRect(0,0,canvas.width,canvas.height);
  const n=Math.min(count-from,N*N);
  for(let i=0;i<n;i++){
   let v=from+i,k={};for(const key of keys){k[key]=cfg[key][v%cfg[key].length];v=Math.floor(v/cfg[key].length)}
   const angle=[Math.PI/2,.78,-.78,-Math.PI/2,2.37,-2.37,0,Math.PI][((i+from)%8+Math.floor((from+i)/8))%8];
   draw(k,angle,i);
  }
  return inspect(n,keep);
 };
 window.inspectFlock=()=>{
  x.clearRect(0,0,canvas.width,canvas.height);let j=0;
  for(const chick of cfg.chick)for(const color of cfg.color)draw({chick,color},.6,j++,true);
  return inspect(j,true);
 };
 return {cfg,count,keys,N,size,maxJump,modes:[...modes]};
 })()`);
 const batch=setup.N**2,total=Math.ceil(setup.count/batch);
 const write=(file,o)=>fs.writeFileSync(path.join(OUT,file),JSON.stringify(o,null,2));
 console.log(setup.count,setup.maxJump,setup.modes);
 if(!shard){write('grid.json',setup);const f=await b.run("inspectFlock()");fs.writeFileSync(path.join(OUT,'flock.png'),Buffer.from(f.png,'base64'));console.log('flock',f.num,f.bad.length);if(f.bad.length||f.num!==setup.cfg.chick.length*setup.cfg.color.length)throw Error('Flock failed');}
 const log=path.join(OUT,'worker-'+shard+'.jsonl');fs.writeFileSync(log,'');
 for(let i=shard;i<total&&i<Number(process.argv[4]||Infinity);i+=workers){
  const {png,...r}=await b.run('inspectKits('+(i*batch)+','+(i%192===0)+')');
  if(png)fs.writeFileSync(path.join(OUT,'sheet-'+i+'.png'),Buffer.from(png,'base64'));
  fs.appendFileSync(log,JSON.stringify({i,...r})+'\n');
  if(i%192===shard)console.log(i,r.low,r.high,r.bad.length,Date.now());
 }
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.close();server.closeAllConnections();for(const b of browsers){b.ws?.close();b.child.kill()}});
