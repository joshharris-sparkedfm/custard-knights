'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{EventEmitter}=require('node:events');
const {place,wantsFull,read,write,remember}=require('../desktop/window-place.cjs');
const screen=(id,x,y,width,height)=>({id,bounds:{x,y,width,height},workArea:{x,y,width,height:height-40}});
const one=screen(1,0,0,2560,1440),two=screen(2,2560,-200,1920,1080),left=screen(3,-1920,0,1920,1080);
const inside=(w,s)=>w.x>=s.workArea.x&&w.y>=s.workArea.y&&w.x+w.width<=s.workArea.x+s.workArea.width&&w.y+w.height<=s.workArea.y+s.workArea.height;
test('the first launch opens in the middle of the main screen',()=>{
 for(const nothing of [null,undefined,{},{x:'a',y:1,width:1,height:1},{x:NaN,y:0,width:900,height:700},{x:0,y:0,width:-5,height:700}])
  assert.deepEqual(place(nothing,[two,one],one),{x:640,y:300,width:1280,height:800,maximized:false,fullscreen:false});
});
test('the window comes back where it was, on whichever screen that was',()=>{
 for(const [box,id] of [[{x:300,y:200,width:1500,height:900},1],[{x:2700,y:-100,width:1000,height:700},2]]){
  const w=place({...box,screen:id,maximized:true,fullscreen:false},[one,two],one);assert.deepEqual(w,{...box,maximized:true,fullscreen:false});
 }
 assert.deepEqual(place({x:-1800,y:50,width:1000,height:700,screen:3,fullscreen:true},[one,left],one),{x:-1800,y:50,width:1000,height:700,maximized:false,fullscreen:true});
});
test('a screen that has been unplugged gives the window back to the main one, whole',()=>{
 const w=place({x:2700,y:-100,width:1700,height:900,screen:2,fullscreen:true},[one],one);assert.ok(inside(w,one));assert.equal(w.width,1700);assert.equal(w.fullscreen,true);
});
test('a screen that shrank, moved or changed its number never leaves the window out of reach',()=>{
 const small=screen(1,0,0,1280,800);let n=0;
 for(const s of [small,one,screen(9,2560,0,1920,1080)])for(let x=-6000;x<=6000;x+=370)for(const y of [-3000,-50,0,700,4000])for(const width of [200,1280,5000]){
  const w=place({x,y,width,height:900,screen:1},[s],s);assert.ok(inside(w,s),JSON.stringify([w,s.workArea]));assert.ok(w.width>=800&&w.height>=600);n++;
 }
 assert.ok(n>1000);const w=place({x:3000,y:100,width:1000,height:700,screen:77},[one,two],one);assert.equal(w.x,3000,'a new number for the same screen is no reason to move');
});
test('a Deck or Big Picture starts full screen, a desktop does not',()=>{
 assert.equal(wantsFull({}),false);assert.equal(wantsFull({SteamDeck:'0'}),false);assert.equal(wantsFull({SteamDeck:'1'}),true);assert.equal(wantsFull({SteamTenfoot:'1'}),true);
});
function kit(t,o={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ck-window-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const file=path.join(dir,'window.json'),win=new EventEmitter();Object.assign(win,{full:!!o.forced,max:false,box:{x:10,y:20,width:1300,height:810},isDestroyed:()=>false,isFullScreen(){return this.full},isMaximized(){return !this.full&&this.max},getNormalBounds(){return {...this.box}},getBounds(){return {...this.box}},setFullScreen(v){this.full=v;this.emit(v?'enter-full-screen':'leave-full-screen')}});
 return {file,win,r:remember({win,file,screen:{getDisplayMatching:()=>({id:4})},delay:5,...o})};
}
test('size, place, screen and full screen are remembered, and maximised survives full screen',t=>{
 const k=kit(t);k.win.max=true;k.win.emit('maximize');k.r.keep();assert.deepEqual(read(k.file),{x:10,y:20,width:1300,height:810,screen:4,maximized:true,fullscreen:false});
 assert.equal(k.r.choose(true),true);k.win.emit('close');assert.deepEqual(read(k.file),{x:10,y:20,width:1300,height:810,screen:4,maximized:true,fullscreen:true});
});
test('full screen that a Deck asked for is not taken as the choice for this PC until the player changes it',t=>{
 const k=kit(t,{forced:true,saved:{fullscreen:false}});k.r.keep();assert.equal(read(k.file).fullscreen,false);
 k.r.choose(false);k.r.choose(true);k.r.keep();assert.equal(read(k.file).fullscreen,true);
});
test('dragging writes the file once, when it stops, and a damaged file is simply forgotten',async t=>{
 const k=kit(t);for(let i=0;i<50;i++){k.win.box.x=i;k.win.emit('move');}assert.equal(fs.existsSync(k.file),false);
 await new Promise(r=>setTimeout(r,60));assert.equal(read(k.file).x,49);
 for(const bad of ['','{','[]','null','7'])
 {fs.writeFileSync(k.file,bad);assert.equal(read(k.file),null,bad);}
 assert.equal(write(path.join(k.file,'not','a','folder'),{}),false);
});
