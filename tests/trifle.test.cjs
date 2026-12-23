'use strict';
// Custard, toppings and chaos events are paint. These hold them to the floor plan,
// the calm settings and the knights they sit on.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const at=(...p)=>path.join(__dirname,'..',...p),page=fs.readFileSync(at('index.html'),'utf8').replaceAll('\r',''),code=fs.readFileSync(at('game','trifle.js'),'utf8');
const line=start=>{const l=page.split('\n').find(l=>l.startsWith(start));a.ok(l,'missing '+start);return l;};
const block=start=>{const i=page.indexOf('\n'+start)+1;a.ok(i,'missing '+start);return page.slice(i,page.indexOf('\n}\n',i)+2);};

// A canvas that writes down what it is asked to do.
function paper(){
 const log=[],stack=[],soft=()=>({addColorStop(){}});
 const c={log,globalAlpha:1,globalCompositeOperation:'source-over'};
 for(const k of ['clearRect','fillRect','drawImage','beginPath','ellipse','arc','moveTo','lineTo','quadraticCurveTo','fill','stroke','translate','scale','rotate','transform','clip','setTransform','closePath','rect'])
  c[k]=(...v)=>log.push([k,+c.globalAlpha.toFixed(4),c.globalCompositeOperation,...v.map(x=>typeof x==='number'?+x.toFixed(4):typeof x==='string'?x:x&&x.tag||'?')]);
 c.save=()=>stack.push([c.globalAlpha,c.globalCompositeOperation]);c.restore=()=>[c.globalAlpha,c.globalCompositeOperation]=stack.pop();
 c.createRadialGradient=c.createLinearGradient=soft;return c;
}
function kitchen(loaded=true){
 let n=0;
 class Image{constructor(){this.tag='sheet';this.naturalWidth=loaded?1024:0;this.naturalHeight=loaded?2192:0;}}
 const w={Image,document:{createElement:()=>{const ink=paper();return {tag:'soft'+n++,getContext:()=>ink};}}};w.window=w;
 vm.createContext(w);
 // Drawing must not spend the random numbers a match is played with.
 vm.runInContext("Math.random=()=>{throw Error('drawing used Math.random')}",w);vm.runInContext(code,w);return w.CKTrifle;
}
const T=40,OY=80;
const plan=rows=>({at:(q,r)=>rows[r]?.[q]??'#',size:{cols:rows[0].length,rows:rows.length,T,OY}});

test('the baked sheet is the size the drawing expects, and stays small',()=>{
 const b=fs.readFileSync(at('game','trifle.webp')),dot=b.indexOf('VP8X');a.ok(dot>0);
 const three=o=>1+b.readUIntLE(o,3),size=[three(dot+12),three(dot+15)];
 a.deepEqual(size,code.match(/naturalWidth===(\d+)&&sheet\.naturalHeight===(\d+)/).slice(1).map(Number));
 a.ok(b.length<260000,'trifle.webp is '+b.length+' bytes');
});
test('the flood leaves every wall, pit, spike, belt and pad bare',()=>{
 const K=kitchen(),rows=['############','#..o..^....#','#..oo...>>.#','#.h....p...#','#...x....j.#','############'],{at:tile,size}=plan(rows);
 const box={G:{grid:rows,holes:[{c:6,r:4}]},ROWS:rows.length,COLS:rows[0].length,SOLID:new Set('#hxw')};vm.createContext(box);
 vm.runInContext(line('const floodable=').replace('const ','var '),box);
 const wet=box.floodable;a.equal(wet(1,1),true);
 for(const t of ['#','o','^','>','h','p','x','j'])rows.forEach((row,r)=>[...row].forEach((v,q)=>v===t&&a.equal(wet(q,r),false,t)));
 a.equal(wet(6,4),false,'a cracked tile is still a warning');a.equal(tile(1,1),'.');
 const c=paper();a.equal(K.pour(c,wet,size),true);
 const last=c.log.findLastIndex(v=>v[0]==='drawImage'&&v[6]>100);
 for(let r=0;r<rows.length;r++)for(let q=0;q<rows[0].length;q++){
  const cleared=c.log.findIndex(v=>v[0]==='clearRect'&&v[3]===q*T&&v[4]===OY+r*T&&v[5]===T&&v[6]===T);
  a.equal(cleared>last,!wet(q,r),q+','+r);
 }
 for(const v of c.log.slice(last+1))if(v[0]==='drawImage')a.ok(wet(Math.floor(v[8]/T),Math.floor((v[9]-OY)/T)),'a rim is lying on something solid');
});
test('custard has rims on open sides only, and no drawn lines',()=>{
 const K=kitchen(),{at:tile,size}=plan(['.....','.mm..','.mmm.','.....']),ok=(q,r)=>tile(q,r)==='m',kind=(q,r,u,v)=>K.rim(ok,q,r,u,v)?.[2]??null;
 a.equal(kind(1,1,-1,-1),'corner');a.equal(kind(1,1,1,-1),'end');a.equal(kind(1,1,-1,1),'side');a.equal(kind(1,1,1,1),null);
 a.equal(kind(2,1,1,1),'side');a.equal(kind(2,2,1,-1),'inner');a.equal(kind(3,2,1,1),'corner');
 for(let r=0;r<4;r++)for(let q=0;q<5;q++)if(ok(q,r))for(const u of [-1,1])for(const v of [-1,1]){
  const e=K.rim(ok,q,r,u,v);if(!e)continue;const [x,y]=e;
  a.ok(x>=0&&x<=280&&y>=1152&&y<=1432||x>=784&&x<=904&&y>=624&&y<=744,e+' is off the rim sheet');
 }
 const c=paper();K.pour(c,ok,size);a.deepEqual([...new Set(c.log.map(v=>v[0]))].sort(),['clearRect','drawImage']);
 a.doesNotMatch(block('function buildCustardLayer(){'),/stroke|lineTo/);
});
test('the Custard Bog pours custard on its slow tiles and nowhere else',()=>{
 const K=kitchen(),q=JSON.parse(page.split('\n').find(l=>l.includes('Custard Bog')&&l.includes('q:[')).match(/q:(\[.*?\])/)[1]);
 a.deepEqual(q,['S....mm.S......','.....mm...hhh..','.....mmm.......','..p...mmm..x...','..hh....mmo....','.........mo..p.','....x.....W....','......^........'],'the floor plan is not ours to change');
 const box={COLS:32,ROWS:18};vm.createContext(box);vm.runInContext(block('function buildGrid('),box);
 const grid=vm.runInContext('buildGrid',box)(q),tile=(c,r)=>grid[r]?.[c]??'#',pools=K.bogPools(tile,32,18);
 a.equal(pools.length,4);
 const wet=new Set();for(const [left,top] of pools)for(let r=0;r<6;r++)for(let c=0;c<5;c++)if(tile(left+c,top+r)==='m'){const k=c+left+','+(r+top);a.ok(!wet.has(k));wet.add(k);}
 a.equal(wet.size,grid.flat().filter(t=>t==='m').length);
 const c=paper();a.equal(K.drawBog(c,tile,{cols:32,rows:18,T,OY}),true);a.equal(c.log.filter(v=>v[0]==='drawImage').length,4);
 a.equal(K.bogPools((x,y)=>x===6&&y===1?'.':tile(x,y),32,18),null,'a different plan is poured tile by tile');
 for(const l of page.split('\n').filter(l=>/CKTrifle\.(drawBog|bogPools)/.test(l)))a.match(l,/'bog'&&!G\.campaign/);
});
const events=[['disco'],['jelly'],['mirror'],[null,'gust'],[null,'slowmo']];
const scene=(ev,may,t,still)=>{
 const freeze=o=>{for(const v of Object.values(o))if(v&&typeof v==='object')freeze(v);return Object.freeze(o);};
 return freeze({ev:ev?{kind:ev,t:5,max:9}:null,mayhem:may?{kind:may,t:3,max:7,dx:1,dy:0}:null,t,still,W:1280,H:800,OY,T,ents:[{x:640,y:440,dead:false}],view:{x:100,y:120,w:1000,h:560,top:40}});
};
const show=(K,...v)=>{const c=paper(),s=scene(...v);K.under(c,s);K.over(c,s);return c.log;};
test('every chaos event changes the picture, and holds still for calm settings',()=>{
 const K=kitchen();show(K,'disco',null,1,false);
 for(const [ev,may] of events){
  a.ok(show(K,ev,may,3,false).length>3,(ev||may)+' draws nothing');
  a.deepEqual(show(K,ev,may,3,true),show(K,ev,may,9.7,true),(ev||may)+' moves with flashing or shaking off');
  if(may!=='slowmo')a.notDeepEqual(show(K,ev,may,3,false),show(K,ev,may,9.7,false),(ev||may)+' is stuck');
 }
 const c=t=>{const p=paper();K.jelly(p,'k',()=>{},100,200,62,8,t,3,1);return p.log;};
 a.deepEqual(c(0).find(v=>v[0]==='transform').slice(3).map(v=>v+0||0),[1,0,0,1,0,0],'crates and hedges wobble with shaking off');
 a.notDeepEqual(c(2),c(2.2));
 const swarm=t=>{const p=paper();K.bees(p,0,0,t,true);return p.log.filter(v=>v[0]==='drawImage').map(v=>v[4]);};
 a.equal(new Set([...swarm(1),...swarm(1.03),...swarm(1.06)]).size,1,'wings beat with flashing off');
 a.match(page,/stillNow=\(\)=>!SET\.flash\|\|!SET\.shake\|\|quietScenery\.matches/);
});
test('the gale blows the way it pushes, and a phone sees as much of it',()=>{
 const K=kitchen(),spots=(dx,dy,t,w=1280)=>{
  const s={...scene(null,'gust',t,false)},c=paper();s.mayhem={...s.mayhem,dx,dy};s.view={x:0,y:OY,w,h:720,top:40};K.over(c,s);
  return c.log.filter(v=>v[0]==='ellipse').map(v=>[v[3],v[4]]);
 };
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const a1=spots(dx,dy,3),b1=spots(dx,dy,3.001),went=a1.filter(([x,y])=>b1.some(([u,v])=>{const along=(u-x)*dx+(v-y)*dy,off=Math.abs((u-x)*dy)+Math.abs((v-y)*dx);return along>.3&&along<.8&&off<.01;}));
  a.ok(went.length>=a1.length-2&&a1.length>20,`wind ${dx},${dy} carries ${went.length} of ${a1.length}`);
 }
 a.ok(spots(1,0,3,640).length>spots(1,0,3).length*.7,'half the hall should hold most of the leaves');
});
test('the slow motion trail copies a knight once, and only when it moves',()=>{
 const K=kitchen(),run=(vx,ok)=>{let n=0;const c=paper();K.trail(c,{x:300,y:300,vx,vy:0},22,()=>{n++;return ok;});return [n,c.log.filter(v=>v[0]==='drawImage').length];};
 a.deepEqual(run(10,true),[0,0]);a.deepEqual(run(200,true),[1,4]);a.deepEqual(run(200,false),[1,1],'no copy, no ghosts of the last knight');
});
test('the flood hands its memory back when it drains',()=>{
 const l=page.split('\n').find(l=>l.includes('custCv.width>W'));a.ok(l,'nothing shrinks the flood canvas');
 const box={W:1280,H:800,custCv:{width:2560,height:1600},custBuilt:4,custKey:'x'};vm.createContext(box);
 vm.runInContext(l.trim().replace(/^else /,''),box);a.deepEqual([box.custCv.width,box.custCv.height,box.custKey],[1280,800,'']);
});
test('no event hides the knights',()=>{
 const K=kitchen();
 for(const [ev,may] of events){
  const c=paper();K.over(c,scene(ev,may,3,false));
  for(const v of c.log)if(v[0]==='drawImage'&&v.length===8&&v[6]>=900)a.ok(v[1]<=.45,(ev||may)+' lays '+v[1]+' over the cast');
  a.ok(!c.log.some(v=>v[0]==='fillRect'&&v[5]>200),(ev||may)+' covers the cast in flat colour');
 }
 const draw=block('function draw(){'),order=['CKTrifle.under(ctx,party)','slowTrail(e)','CKArmour.beginFight(','drawKnight(e);drawInCustard(e)','CKTrifle.over(ctx,party)'].map(s=>draw.indexOf(s));
 a.deepEqual(order,[...order].sort((x,y)=>x-y));a.ok(order[0]>0);
});
test('a custard splat lands once, even when a guest is sent it again and again',()=>{
 const K=kitchen();a.equal(K.landing(10,20,5),0);a.ok(Math.abs(K.landing(10.2,20.1,5.2)-.2)<1e-9);a.equal(K.landing(300,20,5.2),0);a.equal(K.landing(10,20,1),0,'a new round starts afresh');
 const size=age=>{const c=paper();K.puddle(c,0,0,30,2,age);return Math.abs(c.log.find(v=>v[0]==='scale')[3]);};
 a.ok(size(0)>0&&size(0)<size(9)*.5);a.ok(size(.2)>size(9));a.equal(size(1),size(9));
});
test('the boss crown sits on the pudding, clear of the visor and the plume',()=>{
 for(const live of [true,false])for(const plume of ['none','feather','flame']){
  const e={x:500,y:400,r:22,face:0,walk:0,fx:{},kit:{helm:'great',plume}};let base=null,down=0;
  const box={ctx:{save(){},restore(){},rotate(){},translate(x,y){down=y;}},SPR:null,G:{clock:1},CKArmour:{has:()=>live,brow:()=>({x:0,y:-1.572,lean:0})},CKTrifle:{crown:(c,x,y,w)=>{base=down+y+w*.85;return true;}},liveCast:()=>live,useSprites:()=>true,isChicken:()=>false,isBoss:()=>true,onHorse:()=>false,stillNow:()=>true,sizeMul:()=>1.6,brawlScale:()=>1.235,sprTop:r=>-r*2.28};
  vm.createContext(box);vm.runInContext(line('const headTop=').replace('const headTop','var headTop')+'\n'+block('const headBare=e=>{').replace('const headBare','var headBare')+'\n'+block('function onBrow(e,r,paint){')+'\n'+block('function drawCrown(e,r){'),box);
  const r=22*1.6;box.drawCrown(e,r);a.ok(base/r<-1.2&&base/r>-2.05,(live?'live ':'baked ')+plume+' wears it at '+(base/r).toFixed(2)+' radii');
 }
 a.ok(!/drawCrown\([^)]*sprTop/.test(page));
});
test('a splat keeps its size however many more land',()=>{
 const K=kitchen(),spots=Array.from({length:130},(_,i)=>[i*30%1200,100+Math.floor(i/40)*60]);
 for(const [x,y] of spots)K.landing(x,y,20);
 for(const t of [20.5,21,24])for(const [x,y] of spots)a.ok(K.landing(x,y,t)>=t-20-1e-9,'the puddle at '+x+','+y+' landed again');
 K.landing(5,5,40);a.equal(K.landing(...spots[0],40),0,'dry ones are forgotten');
});
test('a small splat has a dark rim and a wet highlight, always lit from the same side',()=>{
 const made=[],w={Image:class{constructor(){this.tag='sheet';this.naturalWidth=1024;this.naturalHeight=2192;}},document:{createElement:()=>{const ink=paper(),c={tag:'soft'+made.length,ink,getContext:()=>ink};made.push(c);return c;}}};w.window=w;vm.createContext(w);
 const inks=[];vm.runInContext(code,w);const K=w.CKTrifle;
 for(let seed=0;seed<40;seed++){const c=paper();K.puddle(c,0,0,30,seed);const d=c.log.filter(v=>v[0]==='drawImage');a.equal(d.length,1);a.match(d[0][3],/^soft/);inks.push(d[0][3]);}
 a.ok(new Set(inks).size>5&&made.length<=10,'five shapes, two ways round, kept');
 for(const m of made){
  const log=m.ink.log,copies=log.filter(v=>v[0]==='drawImage').length,over=log.findLastIndex(v=>v[0]==='drawImage'),lit=log.slice(over).filter(v=>v[0]==='translate'),flips=log.slice(over).filter(v=>v[0]==='scale'&&v[3]<0);
  a.ok(copies>=10&&log.some(v=>v[0]==='fillRect'&&v[2]==='source-in'),'no rim');a.ok(lit.length>=2&&!flips.length,'no highlight, or it was turned over with the splat');
  a.ok(log.slice(over).filter(v=>v[0]==='fillRect').every(v=>v[2]==='source-atop'),'the gloss leaks on to the floor');
 }
});
test('a banana skin carries a dark edge, so it shows on custard',()=>{
 const made=[],w={Image:class{constructor(){this.tag='sheet';this.naturalWidth=1024;this.naturalHeight=2192;}},document:{createElement:()=>{const ink=paper(),c={tag:'skin',ink,getContext:()=>ink};made.push(c);return c;}}};w.window=w;vm.createContext(w);vm.runInContext(code,w);
 const c=paper();a.equal(w.CKTrifle.peel(c,100,100,1),true);w.CKTrifle.peel(c,300,100,1);a.equal(made.length,1,'drawn once and kept');
 const at=c.log.filter(v=>v[0]==='drawImage');a.equal(at.length,2);a.equal(at[0][3],'skin');a.ok(at[0][6]>=46,'the edge adds to the skin');
 const log=made[0].ink.log,fill=log.findIndex(v=>v[0]==='fillRect'&&v[2]==='source-in');a.ok(fill>=12,'no outline');
 a.equal(log.slice(fill).filter(v=>v[0]==='drawImage').length,1,'the skin goes on top of its edge');
 const [r,g,b]=code.match(/source-in';c\.fillStyle='#(\w\w)(\w\w)(\w\w)';c\.fillRect\(0,0,152,112\)/).slice(1).map(h=>parseInt(h,16));a.ok(.3*r+.59*g+.11*b<45,'the edge is not dark');
});
test('a gale that may not move still points the way it shoves, in a phone sized view as well',()=>{
 const K=kitchen(),arrows=(dx,dy,still,view)=>{const s={...scene(null,'gust',3,still),...(view?{view}:{})},c=paper();s.mayhem={...s.mayhem,dx,dy};K.under(c,s);
  return c.log.map((v,i)=>[v,c.log[i-1]]).filter(([v])=>v[0]==='drawImage'&&v[6]===92).map(([v,turn])=>[turn[0],turn[3],v[1]]);};
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])for(const [view,few] of [[null,12],[{x:300,y:200,w:480,h:300,top:40},4]]){
  const all=arrows(dx,dy,true,view);a.ok(all.length>=few,all.length+' arrows for '+dx+','+dy);
  for(const [op,turn,alpha] of all){a.equal(op,'rotate');a.ok(Math.abs(turn-Math.atan2(dy,dx))<1e-3);a.ok(alpha>.7,'too faint to read');}
 }
 a.equal(arrows(1,0,false).length,0,'a gale that moves needs no arrows');
});
test('the mirror ball thins out over a prize, and more than it does over a knight',()=>{
 const K=kitchen(),ball=(ents,loot)=>{const c=paper();K.over(c,{...scene('disco',null,3,true),ents,loot});return c.log.findLast(v=>v[0]==='drawImage'&&v[3]==='sheet')[1];};
 const spot={x:640,y:200};a.equal(ball([],[]),1);const knight=ball([spot],[]),prize=ball([],[spot]);
 a.ok(knight<=.5);a.ok(prize<=.25&&prize<knight);a.equal(ball([],[{x:300,y:200}]),1);
});
test('mirror, slow motion and jelly colour the frame as well as the arena, with no seam',()=>{
 const K=kitchen(),screen={x:-320,y:-20,w:1920,h:900};
 for(const [ev,may] of [['mirror'],[null,'slowmo'],['jelly']]){
  const s={...scene(ev,may,3,false),screen},inside=paper(),outside=paper();K.under(inside,s);K.over(inside,s);K.surround(outside,s);
  const big=c=>c.log.filter(v=>v[0]==='drawImage'&&v[6]===1920||v[0]==='fillRect'&&v[5]===1920).map(v=>v.join());
  a.ok(big(outside).length>=2,'the frame keeps its own colour in '+(ev||may));a.deepEqual(big(inside).sort(),big(outside).sort(),(ev||may)+' differs across the edge');
  const cut=outside.log.findIndex(v=>v[0]==='clip');a.equal(outside.log[cut][3],'evenodd');a.deepEqual(outside.log.slice(0,cut).filter(v=>v[0]==='rect').map(v=>v.slice(3)),[[-320,-20,1920,900],[0,0,1280,800]]);
  const none=paper();K.surround(none,{...s,screen:{x:10,y:10,w:900,h:600}});a.equal(none.log.length,0,'nothing to do when the arena fills the screen');
 }
 const calm=paper();K.surround(calm,{...scene(null,null,3,false),screen});a.equal(calm.log.length,0);
});
test('the game still plays if the sheet never arrives',()=>{
 const K=kitchen(false),c=paper();
 a.equal(K.puddle(c,0,0,30,1),false);a.equal(K.pour(c,()=>true,{cols:2,rows:2,T,OY}),false);a.equal(K.pourCell(c,()=>true,0,0,T,OY),false);
 a.equal(K.crown(c,0,0,30),false);a.equal(K.belt(c,20,0,1,true),false);a.equal(K.peel(c,0,0,1),false);a.equal(K.bees(c,0,0,1),false);a.equal(c.log.length,0);
 for(const [ev,may] of events)a.ok(show(K,ev,may,2,false).every(v=>!v.includes('sheet')));
});
