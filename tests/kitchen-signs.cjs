'use strict';
// The three Horde kitchens without a page: the rules, the watch and real letter widths, for tests of what is where on the floor.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),root=process.env.CK_SIM_ROOT||path.join(__dirname,'..');
// Lilita One, in hundredths of its size, measured in Chrome. Anything else counts as a wide letter.
const LILITA={' ':19,'’':31,'·':31,'.':23,',':31,'+':60,'-':53,'!':29,0:64,1:41,2:53,3:53,4:60,5:52,6:58,7:50,8:57,9:57,A:66,B:59,C:56,D:62,E:49,F:47,G:62,H:64,I:43,J:46,K:62,L:44,M:91,N:65,O:70,P:57,Q:71,R:59,S:53,T:50,U:63,V:66,W:95,X:68,Y:62,Z:56,
 a:52,b:52,c:42,d:57,e:49,f:38,g:52,h:50,i:27,j:27,k:53,l:27,m:79,n:55,o:51,p:56,q:51,r:40,s:45,t:37,u:54,v:52,w:75,x:56,y:54,z:45};
const wide=(text,size)=>[...String(text)].reduce((n,c)=>n+(LILITA[c]??90),0)/100*size;
// A pen that knows how wide its letters are and remembers what it wrote.
function pen(){
 const said=[],c=new Proxy({font:'10px x',said},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}});
 c.measureText=t=>({width:wide(t,parseFloat(String(c.font).match(/[\d.]+(?=px)/)?.[0]||10))});
 c.fillText=(t,x,y)=>said.push({text:t,x,y,size:parseFloat(String(c.font).match(/[\d.]+(?=px)/)[0])});
 return c;
}
function kitchens(extra={}){
 const ctx={CKHorde:require(path.join(root,'game/horde.js')),Image:class{},console,...extra};vm.createContext(ctx);
 for(const f of ['kitchens','kitchen-tricks','boss-acts','oven-watch'])vm.runInContext(fs.readFileSync(path.join(root,'game',f+'.js'),'utf8'),ctx);
 return ctx;
}
// One kitchen at one moment between waves. hp is how whole the defences are: 0 is bare plots.
function moment(ctx,id,{wave=1,hp=0,wood=20,at=[584,360],cards=false}={}){
 const H=ctx.CKHorde,g={ents:Array.from({length:4},(_,i)=>({id:i,human:i?0:1,x:0,y:0,hitSet:[]})),grid:[],clock:9};
 ctx.CKWatch.reset(g,136,id==='bakehouse'?undefined:id);const s=g.horde;H.menu(s,136);s.wave=wave;s.wood=wood;
 if(!cards)s.picks[wave]='wood';for(const p of s.sites)p.hp=Math.ceil(p.max*hp);
 [g.ents[0].x,g.ents[0].y]=at;
 return g;
}
module.exports={wide,pen,kitchens,moment};
