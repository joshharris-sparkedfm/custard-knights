'use strict';
// A phone draws the same picture from fewer calls. Each of these holds one saving in place,
// and checks that nothing goes missing when the picture really does change.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const at=(...p)=>path.join(__dirname,'..',...p),page=fs.readFileSync(at('index.html'),'utf8').replaceAll('\r','');
const fn=name=>{const i=page.indexOf('\nfunction '+name+'('),j=page.indexOf('\n}\n',i);a.ok(i>=0&&j>i,'missing '+name);return page.slice(i,j+3);};
// Just enough of a drawing matrix.
class Matrix{
 constructor(v=[1,0,0,1,0,0]){[this.a,this.b,this.c,this.d,this.e,this.f]=v;}
 multiply(m){return new Matrix([this.a*m.a+this.c*m.b,this.b*m.a+this.d*m.b,this.a*m.c+this.c*m.d,this.b*m.c+this.d*m.d,this.a*m.e+this.c*m.f+this.e,this.b*m.e+this.d*m.f+this.f]);}
 translateSelf(x,y){return Object.assign(this,this.multiply(new Matrix([1,0,0,1,x,y])));}
 scaleSelf(k){return Object.assign(this,this.multiply(new Matrix([k,0,0,k,0,0])));}
 inverse(){const n=this.a*this.d-this.b*this.c;return new Matrix([this.d/n,-this.b/n,-this.c/n,this.a/n,(this.c*this.f-this.d*this.e)/n,(this.b*this.e-this.a*this.f)/n]);}
}
function paper(name,log){
 const listeners={},canvas={name,width:0,height:0,listeners,addEventListener(k,f){listeners[k]=f;}},pen={globalAlpha:1,globalCompositeOperation:'source-over'};
 const c=new Proxy(pen,{get:(t,k)=>k==='canvas'?canvas:k==='getTransform'?()=>new Matrix(canvas.view):k in t?t[k]:(...v)=>{log.push({on:name,k,v,alpha:t.globalAlpha,ink:t.fillStyle});return /Gradient$/.test(k)?{addColorStop(){}}:k==='measureText'?{width:9}:undefined;},set:(t,k,v)=>{t[k]=v;return true;}});
 canvas.getContext=()=>c;return {c,canvas};
}

/* ---------- the scoreboard ---------- */
function board(){
 const log=[],made=[],document={fonts:{status:'loaded'},createElement(){const p=paper('kept'+made.length,log);made.push(p.canvas);return p.canvas;}};
 const root={document};root.globalThis=root;vm.runInNewContext(fs.readFileSync(at('game/match-ribbon.js'),'utf8'),root);
 const screen=paper('screen',log);screen.canvas.view=[1.2,0,0,1.2,10.5,4];
 const g={mode:'ffa',time:60,chaos:.1,map:{name:'Bog'},ents:[{human:1,name:'You',score:3},{human:0,name:'Sir Loin',score:2}]};
 const paint=()=>{log.length=0;root.CKMatchRibbon.paint(screen.c,g,{mine:e=>!!e.human,raceRank:()=>0,name:'Brawl'});return {words:log.filter(r=>r.k==='fillText').map(r=>r.v[0]),laid:log.filter(r=>r.on==='screen'&&r.k==='drawImage').length,meter:log.filter(r=>r.on==='screen'&&r.k==='fillRect').map(r=>r.v[2])};};
 return {g,paint,made,document,screen};
}
test('the scoreboard is written out once and laid down as a picture until something on it changes',()=>{
 const {g,paint,made,document,screen}=board(),first=paint();
 a.ok(first.words.includes('1:00')&&first.words.includes('2. Sir Loin'),first.words.join());a.equal(first.laid,1);
 for(let i=0;i<5;i++){g.chaos+=.01;g.time-=.1;const again=paint();if(i)a.deepEqual(again.words,[],'nothing new to write');a.equal(again.laid,1);a.ok(Math.abs(again.meter[0]-115*Math.min(1,g.chaos*3))<1e-9,'the chaos meter still creeps');}
 g.ents[1].score=9;a.ok(paint().words.includes('1. Sir Loin'),'a new leader shows at once');
 g.time=9;a.ok(paint().words.length>0,'the clock');a.equal(paint().words.length,0);
 document.fonts.status='loading';a.ok(paint().words.length>0,'a font that turns up late');
 screen.canvas.view=[1.4,0,0,1.4,10.5,4];a.ok(paint().words.length>0,'a new size');a.equal(paint().words.length,0);
 made[0].listeners.contextrestored();a.ok(paint().words.length>0,'a picture the browser threw away is painted again');
 a.equal(made.length,1,'one picture, however long the round');
});

/* ---------- the cast ---------- */
function cast(){
 const listeners={},sent={},draws=[],calls=[],log=[],made=[];
 const gl=new Proxy({NO_ERROR:0,isContextLost:()=>false,createProgram:()=>({}),getShaderParameter:()=>true,getProgramParameter:()=>true,createBuffer:()=>({}),getError:()=>0,getUniformLocation:(p,name)=>name,
  uniform1f(k,v){calls.push(k);sent[k]=v;},uniform2f(k,...v){calls.push(k);sent[k]=v.join();},uniform3f(k,...v){calls.push(k);sent[k]=v.join();},
  drawElements(){draws.push({...sent});}},{get:(o,k)=>o[k]??(()=>{})});
 const surface={addEventListener(k,f){listeners[k]=f;},getContext:()=>gl},part=['AAAAAAAAAAAAAAAA','AAAAAAAA'];
 const window={CKArmourKit:{parts:{visitor:part,body:part,blade_spoon:part}}};let n=0;
 vm.runInNewContext(fs.readFileSync(at('game/armour.js'),'utf8'),{window,document:{createElement(){if(!n++)return surface;const p=paper('sheet'+made.length,log);made.push(p.canvas);return p.canvas;}},atob,Date,console:{warn(){}},Matrix});
 return {rig:window.CKArmour,listeners,draws,calls,log,made,surface};
}
const guest=(id,x={})=>({id,human:1,visitor:true,x:200+id*20,y:300,r:22,color:'#efac23',face:0,turn:0,reach:0,crouch:0,walk:0,look:0,fx:{},...x});
const stage={world:{width:1280,height:720},mounted:()=>'',winner:()=>false,local:()=>false};
test('a crowd that shares its settings sends them to the graphics card once',()=>{
 const {rig,draws,calls,listeners}=cast(),crowd=Array.from({length:8},(_,i)=>guest(i));
 const go=()=>{calls.length=draws.length=0;a.ok(rig.prepare(crowd,1,false,stage));return draws.map(d=>JSON.stringify(d));};
 const first=go(),names=new Set(calls);a.equal(first.length,8);a.ok(names.has('team')&&names.has('pitch')&&names.has('field'));
 const again=go();a.deepEqual(again,first,'every guest is drawn with the same settings as before');
 a.ok(calls.filter(k=>k!=='pool').length<=8,calls.length+' settings sent for a crowd that has not changed');
 // What is left out must be what has not changed.
 crowd[3].color='#123456';crowd[5].waterDepth=.5;go();
 a.deepEqual(draws.map(d=>d.team===[0x12/255,0x34/255,0x56/255].join()),[0,0,0,1,0,0,0,0].map(Boolean));a.deepEqual(draws.map(d=>d.waterDepth),[0,0,0,0,0,.5,0,0]);
 // A new device knows nothing.
 listeners.webglcontextlost({preventDefault(){}});listeners.webglcontextrestored();go();a.deepEqual([...new Set(calls)].sort(),[...names].sort());
});
test('covered players share one cutting sheet, painted once a frame',()=>{
 const {rig,log,made,surface}=cast(),people=[0,1,2].map(id=>guest(id,{visitor:false,color:'#00ff0'+id})),rival=guest(9,{visitor:false,x:220,y:310}),screen=paper('screen',log);
 a.ok(rig.prepare([...people,rival],1,false,{...stage,local:e=>e!==rival}));log.length=0;
 rig.beginFight(screen.c,people);for(const e of [...people,rival]){screen.canvas.view=[1,0,0,1,e.x,e.y];a.ok(rig.draw(screen.c,e,22,false));}
 rig.endFight();
 a.equal(rig.stats().reveals,3);a.equal(made.length,1,'one sheet');a.equal(log.filter(r=>r.on==='sheet0'&&r.k==='clearRect').length,1,'wiped once');
 const shown=log.filter(r=>r.on==='screen'&&r.k==='drawImage'&&r.v[0]===made[0]);a.deepEqual(shown.map(r=>r.alpha),[.96,.91,.96,.91,.96,.91],'outline, then the piece that shows through');
 const last=log.findLastIndex(r=>r.on==='sheet0');a.ok(log.indexOf(shown[0])>last,'nothing is painted on the sheet once it has been shown');
 const box=shown.map(r=>r.v.slice(1,5));for(const [i,p] of box.entries())for(const q of box.slice(0,i))a.ok(p[0]+p[2]<=q[0]||q[0]+q[2]<=p[0]||p[1]+p[3]<=q[1]||q[1]+q[3]<=p[1],'two pieces share a place');
 for(const [x,y,w,h] of box)a.ok(x+w<=made[0].width&&y+h<=made[0].height);
 a.deepEqual(log.filter(r=>r.on==='sheet0'&&r.k==='fillRect').map(r=>r.ink).filter(i=>typeof i==='string'),people.map(p=>p.color),'each in their own colour');
 a.equal(log.filter(r=>r.on==='sheet0'&&r.k==='clip').length,6,'and nobody spills over the edge');a.ok(log.some(r=>r.on==='sheet0'&&r.v[0]===surface));
});
test('turning a joint about its own point gives the very same numbers as the long way round',()=>{
 const src=fs.readFileSync(at('game/armour.js'),'utf8').replaceAll('\r',''),cut=n=>{const i=src.indexOf('\nfunction '+n+'(');return src.slice(i,src.indexOf('\n}\n',i)+3);};
 const {pose,times,pivot}=new Function('const {sin,cos}=Math;'+cut('pose')+cut('times')+cut('pivot')+'return {pose,times,pivot}')();let s=7;const r=()=>(s=s*16807%2147483647)/2147483647*4-2;
 a.ok((cut('pivot').match(/times\(/g)||[]).length===1,'one sum, not two');
 for(let i=0;i<400;i++){const parent=times(pose(r(),r(),r(),r(),r(),r(),1+r()*.2),pose(r(),r(),r())),v=[r(),r(),r(),r(),r(),r()];
  a.deepEqual([...pivot(parent,...v)],[...times(times(parent,pose(...v)),pose(-v[0],-v[1],-v[2]))]);}
});

test('every coat, tone and shape of feather keeps a place of its own on the sheet',()=>{
 const log=[],made=[],root={document:{createElement(){const p=paper('page'+made.length,log);made.push(p.canvas);return p.canvas;}}};root.window=root.globalThis=root;vm.runInNewContext(fs.readFileSync(at('game/flock-fx.js'),'utf8'),root);
 const parts=[];for(const coat of ['hen','rooster','knight','queen','nobody'])for(const tone of [0,1,2])for(const shape of [0,1,2,3])parts.push({kind:'feather',coat,tone,shape,x:9,y:9,z:0,life:1,size:1,rot:0,sway:0,flip:1,rest:0});
 const screen=paper('screen',log);screen.canvas.view=[1,0,0,1,0,0];const lay=()=>{log.length=0;root.CKFlockFx.paint(screen.c,parts,false);return log.filter(r=>r.on==='screen'&&r.k==='drawImage').map(r=>r.v[1]+','+r.v[2]);};
 const places=lay();a.equal(places.length,parts.length);a.deepEqual(lay(),places,'and stays there');
 const at0=(coat,tone,shape)=>places[parts.findIndex(p=>p.coat===coat&&p.tone===tone&&p.shape===shape)];
 a.equal(new Set(places).size,(2+3+2+2)*4,'one place each for nine pairs of colours in four shapes');a.equal(at0('hen',2,1),at0('hen',0,1),'a tone the coat has not got goes round again');a.equal(at0('nobody',1,3),at0('hen',1,3),'an unknown bird sheds like a hen');
});

/* ---------- once a frame, for nothing ---------- */
test('asking whether a controller is missing writes nothing on the page while the answer stays the same',()=>{
 let writes=0;const el=(hidden,parentNode)=>({get hidden(){return hidden;},set hidden(v){writes++;hidden=v;},parentNode,contains:()=>false}),home={},els={deviceRecovery:el(true,home),resumeBtn:el(false,home)};
 let missing=[];const known={G:{demo:false,over:false},$:id=>els[id],missingDevices:()=>missing,lostSeats:()=>missing,seatHome:()=>true,deferSeatPrompt:()=>true,visibleScreen:()=>null,document:{activeElement:null},recoveryHome:home,NET:{role:null},recoveryArmed:new Set()};
 const c=vm.createContext({...known,seatAsk:'',seatThen:null,recoveryPicked:-1,recoverySignature:''});vm.runInContext(fn('renderDeviceRecovery'),c);
 for(let i=0;i<60;i++)c.renderDeviceRecovery();a.equal(writes,0,writes+' writes in a second');
 missing=[{seat:1,st:{idx:0}}];c.renderDeviceRecovery();a.equal(els.resumeBtn.hidden,true,'Resume goes when it would be refused');a.equal(writes,1);
 missing=[];c.renderDeviceRecovery();a.equal(els.resumeBtn.hidden,false);
});
test('a borrowed key list can be changed without changing the settings',()=>{
 const controls=require('../game/controls.js'),s=controls.fresh(),was=JSON.stringify(s);
 for(const name of Object.keys(s.keyboard))for(const shared of [false,true]){const p=controls.keyboard(s,name,shared);a.deepEqual(Object.keys(p),Object.keys(s.keyboard[name]));p.atk.push('KeyZ');p.up.length=0;}
 a.equal(JSON.stringify(s),was);a.equal(controls.keyboard(s,'kb1',true).atk.length,1);a.ok(controls.keyboard(s,'kb1').atk.length>=1);
 s.keyboard.kb1.atk=['KeyZ','KeyX'];a.deepEqual(controls.keyboard(s,'kb1',true).atk,['KeyZ','KeyX'],'keys somebody chose are all kept');
});
