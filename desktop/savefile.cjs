'use strict';
// A second home for the player's progress, beside the browser store: one small
// file that can be read, copied and checked, and older copies behind it.
//
// Three rules. A good save is only ever replaced by renaming a finished, checked
// file over it. Anything that did not grow out of the save it replaces is put
// aside, never thrown away. An empty store never replaces a save with progress.
const fsReal=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const FORMAT=1,COPIES=5,ASIDE=6,MINUTE=60000;
// How much older each copy must be than the one in front before it is let go.
// Six quick saves can then never push out every copy from before a bad one.
const GAP=[0,0,10*MINUTE,60*MINUTE,24*60*MINUTE,7*24*60*MINUTE];
// This screen, this keyboard and the private play report stay where they are.
const HERE=/^ck(-settings|-cfg|-controls|\.product-events|\.shell)/;
const ours=key=>/^ck[-.]/.test(key)&&!HERE.test(key);
const pick=all=>Object.fromEntries(Object.entries(all&&typeof all==='object'?all:{}).filter(([k,v])=>ours(k)&&typeof v==='string').sort(([a],[b])=>a<b?-1:1));
const sum=row=>crypto.createHash('sha256').update(JSON.stringify([row.format,row.game,row.seq,row.savedAt,row.data])).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

// How far the player has come. Every part of it only goes up in play, so a
// smaller number means something has been lost.
function worth(data){
 const part=key=>{try{return JSON.parse(data[key])||{}}catch{return {}}};
 const n=v=>Number.isFinite(v)&&v>0?v:0,len=v=>Array.isArray(v)?v.length:0,all=(v,f)=>v&&typeof v==='object'?Object.values(v).reduce((a,x)=>a+f(x),0):0;
 const p=part('ck-progress'),c=part('ck-collection'),s=part('ck-campaign-v1'),l=part('ck-ledger-1'),f=part('ck.front.honours.1'),o=part('ck-oven-records-1'),b=part('ck-cookbook-1'),k=part('ck-oven-records-2'),d=part('ck-finds-1'),marks=o=>['best','hot','extra'].reduce((a,heat)=>a+all(o?.[heat],r=>n(r?.wave)),0);
 return n(p.earned)+n(p.matches)+n(p.wins)+len(p.unlocked)+n(c.completed)+len(c.owned)+
  all(s.results,r=>1+(Array.isArray(r?.spoons)?r.spoons.filter(Boolean).length:0))+n(l.rounds)+n(f.xp)+n(f.games)+n(f.wins)+len(f.seals)+
  n(o.watches)+n(o.nights)+marks(o)+all(k,marks)+all(b.used,n)+all(b.made,n)+all(d.got,g=>n(g?.n))+n(d.hens)+len(d.kept)+n(Number(data['ck-played']));
}

function pause(ms){
 try{Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms);}
 catch{const end=Date.now()+ms;while(Date.now()<end);}
}
// Virus checkers and copying programs hold a file open for a moment.
const BUSY=new Set(['EBUSY','EPERM','EACCES','EMFILE','ENFILE']);
function patient(work,tries){
 for(let i=1;;i++)try{return work();}catch(error){if(i>=tries||!BUSY.has(error.code))throw error;pause(15*i);}
}

function store(dir,{game='',log=()=>{},fs=fsReal,now=Date.now,tries=4}={}){
 const file=path.join(dir,'progress.json'),fresh=file+'.new',spare=file+'.spare',copy=i=>`${file}.${i}`;
 const all=()=>{try{return fs.readdirSync(dir).filter(f=>f.startsWith('progress.'));}catch{return [];}};
 const status={notice:null,savedAt:null,from:null,error:null};
 let hold=false;

 function read(at){
  let text;
  try{text=patient(()=>fs.readFileSync(at,'utf8'),tries);}
  catch(error){return {state:error.code==='ENOENT'?'missing':'locked',error};}
  try{
   const row=JSON.parse(text);
   if(Number.isInteger(row?.format)&&row.format>FORMAT)return {state:'newer',row,text};
   if(row?.format===FORMAT&&Number.isSafeInteger(row.seq)&&row.data&&typeof row.data==='object'&&row.sum===sum(row))return {state:'good',row,text};
  }catch{}
  return {state:'damaged',text};
 }
 function write(at,text){
  const fd=patient(()=>fs.openSync(at,'w'),tries);
  try{fs.writeFileSync(fd,text);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
  if(fs.readFileSync(at,'utf8')!==text)throw Error('The disk did not keep what was written');
 }
 const rename=(a,b)=>patient(()=>fs.renameSync(a,b),tries);
 const remove=at=>{try{fs.unlinkSync(at);}catch{}};
 // Only files of the same kind make room for each other, oldest first, and the
 // one with the most progress always stays.
 function spot(kind){
  const old=all().filter(f=>f.startsWith(`progress.${kind}-`)).sort(),score=f=>{const r=read(path.join(dir,f));return r.row?worth(r.row.data||{}):0;};
  if(old.length>=ASIDE){const best=old.reduce((a,f)=>score(f)>=score(a)?f:a);for(const f of old.filter(f=>f!==best).slice(0,old.length-ASIDE+1))remove(path.join(dir,f));}
  const stamp=new Date(now()).toISOString().replace(/[:.]/g,'-');let at;
  for(let i=0;;i++){at=path.join(dir,`progress.${kind}-${stamp}-${i}.json`);if(!fs.existsSync(at))return at;}
 }
 function aside(kind,text){const at=spot(kind);write(at,text);log('save file','Put aside '+path.basename(at));}
 // A damaged file moves as it is, so whatever can be read from it later still can be.
 function park(at){const to=spot('damaged');rename(at,to);log('save file',path.basename(at)+' is damaged and is now '+path.basename(to));}
 const text=(seq,data,savedAt=new Date(now()).toISOString())=>{const row={format:FORMAT,game,seq,savedAt,data};return JSON.stringify({...row,sum:sum(row)});};

 // Everything readable, best first. A finished .new was cut off just before its
 // rename, and it holds the latest progress.
 function survey(){
  const main=read(file),rest=[fresh,...Array.from({length:COPIES},(_,i)=>copy(i+1))].map(at=>({at,...read(at)}));
  const good=[{at:file,...main},...rest].filter(r=>r.state==='good').sort((a,b)=>b.row.seq-a.row.seq);
  return {main,good,damaged:[main,...rest.slice(1)].some(r=>r.state==='damaged')};
 }

 // Called once as the page starts, before the game reads anything. seen is the
 // number of the last save this browser store took part in.
 function begin({seen=0,data={}}={}){
  data=pick(data);status.notice=null;status.from=null;status.error=null;hold=false;
  const {main,good,damaged}=survey(),best=good[0],empty=!Object.keys(data).length;
  if(main.state==='newer'){hold=true;status.notice='newer';return {restore:null,seq:seen};}
  if(!best){
   if(damaged&&worth(data)===0)status.notice='damaged';
   if(main.state==='locked'){status.notice='locked';status.error=String(main.error?.code||'');}
   return {restore:null,seq:seen};
  }
  status.savedAt=best.row.savedAt;
  const behind=!same(data,best.row.data)&&(empty||worth(data)===0&&worth(best.row.data)>0||
   seen<best.row.seq&&worth(data)<=worth(best.row.data));
  if(!behind)return {restore:null,seq:seen};
  // The browser store lost something, or never had it. Keep what it did have.
  if(!empty)try{aside('store',text(seen,data));}catch(error){log('save file',error);status.error=String(error.code||error.message);return {restore:null,seq:seen};}
  status.from=path.basename(best.at);
  if(best.at!==file&&best.at!==fresh)status.notice='older';
  log('save file',`Progress was filled from ${status.from}, saved ${best.row.savedAt}`);
  return {restore:best.row.data,seq:best.row.seq};
 }

 // seen is the save the page grew from, seq the number it offers for this one.
 function save({seen=0,seq=seen+1,data}={}){
  if(hold)return {ok:false,why:'newer'};
  data=pick(data);
  try{
   fs.mkdirSync(dir,{recursive:true});
   const old=read(file),had=old.state==='good'?old.row:null;
   if(old.state==='newer'){hold=true;status.notice='newer';return {ok:false,why:'newer'};}
   if(old.state==='locked')throw old.error;
   if(had&&same(had.data,data))return {ok:true,same:true,seq:Math.max(had.seq,seen)};
   if(!had&&old.state==='missing'&&!Object.keys(data).length)return {ok:true,same:true,seq:seen};
   if(had&&worth(data)===0&&worth(had.data)>0){log('save file','An empty store was not allowed to replace a save with progress');return {ok:false,why:'empty'};}
   if(!Number.isSafeInteger(seq)||seq<1)seq=1;
   if(had&&seq<=had.seq)seq=had.seq+1;
   const next=text(seq,data);
   write(fresh,next);
   let back=false;
   if(old.state==='damaged')park(file);
   else if(had){
    if(had.seq>seen||worth(data)<worth(had.data)||had.game!==game)aside('kept',old.text);
    try{write(spare,old.text);back=true;}catch(error){remove(spare);log('save file copies',error);}
   }
   rename(fresh,file);
   if(back)shift();
   status.savedAt=JSON.parse(next).savedAt;status.error=null;if(status.notice==='locked'||status.notice==='stuck')status.notice=null;
   return {ok:true,seq};
  }catch(error){
   // Whatever went wrong, progress.json and its copies are as they were.
   if(error.code==='ENOSPC')remove(fresh);
   if(status.error!==String(error.code||error.message))log('save file',error);
   status.error=String(error.code||error.message);status.notice='stuck';
   return {ok:false,why:status.error};
  }
 }
 // The save that was just replaced becomes copy 1. Older ones move along only
 // when they have earned it. The new save is already in place by now.
 function shift(){
  try{
   const at=Array.from({length:COPIES+1},(_,i)=>i?read(copy(i)):null);
   for(let i=1;i<=COPIES;i++){
    if(at[i].state==='damaged')park(copy(i));
    else if(at[i].state==='newer')aside('kept',at[i].text);
    else continue;
    at[i]={state:'missing'};
   }
   for(let i=COPIES;i>1;i--){
    const from=at[i-1],to=at[i];if(from.state!=='good'||to.state==='locked')continue;
    if(to.state==='good'&&Math.abs(Date.parse(from.row.savedAt)-Date.parse(to.row.savedAt))<GAP[i])continue;
    rename(copy(i-1),copy(i));at[i]=from;at[i-1]={state:'missing'};
   }
   rename(spare,copy(1));
  }catch(error){remove(spare);log('save file copies',error);}
 }
 // The player asked for a clean slate. Nothing of theirs is left behind.
 function wipe(){
  for(let i=0;i<6;i++){
   for(const f of all())remove(path.join(dir,f));
   if(!all().length)break;pause(40);
  }
  const left=all();if(left.length)log('save file','Could not delete '+left.join(', '));
  hold=false;Object.assign(status,{notice:left.length?'stuck':null,savedAt:null,from:null,error:left.length?'delete':null});
  return !left.length;
 }
 return {dir,file,begin,save,wipe,status:()=>({...status}),survey};
}
module.exports={store,pick,worth,HERE,FORMAT,COPIES};
