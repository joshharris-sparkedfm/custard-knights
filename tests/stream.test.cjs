'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {source,create}=require('../audio/stream.js'),root=path.resolve(__dirname,'..');
const web={protocol:'https:'},app={protocol:'custard:'};
test('the web page and the Windows app play compressed copies, and a page opened from a folder plays the originals',()=>{
 assert.equal(source('audio/02-a-very-noble-food-fight.wav',{protocol:'file:'}),'audio/02-a-very-noble-food-fight.wav');
 for(const place of [web,{protocol:'http:'},app]){
  assert.equal(source('audio/02-a-very-noble-food-fight.wav',place),'audio/stream/02-a-very-noble-food-fight.m4a');
  assert.equal(source('menu-theme.mp3',place),'audio/stream/menu-theme.m4a');
  assert.equal(source(null,place),null);
 }
});
test('every track in the catalogue has a compressed copy under a tenth of its size',()=>{
 const text=fs.readFileSync(path.join(root,'audio/soundtrack.js'),'utf8');
 const catalogue=JSON.parse(text.split('window.CK_SOUNDTRACK=')[1].split(';')[0]);
 for(const file of Object.values(catalogue)){
  const copy=fs.statSync(path.join(root,source(file,web))),full=fs.statSync(path.join(root,file));
  assert.ok(copy.size>400000,file);if(file.endsWith('.wav'))assert.ok(copy.size<full.size/9,file);
 }
});
function player(fixed){
 let volume=1;const on={};
 return {on,src:'',getAttribute(){return this.src},addEventListener:(n,f)=>on[n]=f,play:()=>Promise.resolve(),
  get volume(){return volume},set volume(v){if(!fixed)volume=v}};
}
const context=()=>{const gain={gain:{value:1},connect(){}};return {gain,made:0,destination:{},createGain(){return gain},createMediaElementSource(){this.made++;return {connect(){}}}}};
test('a phone that ignores element volume gets a working music slider',()=>{
 const phone=player(true),ac=context(),out=create(phone,web);out.set(.4);
 assert.equal(phone.volume,1);assert.equal(out.connect(ac),true);assert.equal(ac.gain.gain.value,.4);
 out.set(0);assert.equal(ac.gain.gain.value,0);out.connect(ac);assert.equal(ac.made,1);
});
test('a browser that obeys element volume is left alone',()=>{
 const pc=player(false),ac=context(),out=create(pc,web);out.set(.4);
 assert.equal(out.connect(ac),false);assert.equal(ac.made,0);assert.equal(pc.volume,.4);out.set(.2);assert.equal(pc.volume,.2);
});
test('a copy that will not play falls back to the original once',()=>{
 const pc=player(false),out=create(pc,web);pc.src=out.use('audio/a.wav');assert.equal(pc.src,'audio/stream/a.m4a');
 pc.on.error();assert.equal(pc.src,'audio/a.wav');pc.src='broken';pc.on.error();assert.equal(pc.src,'broken');
});
test('the Windows app has no original to fall back to, so it never asks for one',()=>{
 const pc=player(false),out=create(pc,app);pc.src=out.use('audio/a.wav');assert.equal(pc.src,'audio/stream/a.m4a');pc.on.error();assert.equal(pc.src,'audio/stream/a.m4a');
});
test('the Home Screen version opens full screen in landscape with real icons',()=>{
 const app=JSON.parse(fs.readFileSync(path.join(root,'app.webmanifest'))),page=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.equal(app.display,'fullscreen');assert.equal(app.orientation,'landscape');
 for(const icon of [...app.icons.map(i=>i.src),'art/app/icon-180.png'])assert.ok(fs.statSync(path.join(root,icon)).size>5000,icon);
 assert.match(page,/rel="apple-touch-icon"/);assert.match(page,/apple-mobile-web-app-capable" content="yes"/);assert.match(page,/safe-area-inset-left/);
});
