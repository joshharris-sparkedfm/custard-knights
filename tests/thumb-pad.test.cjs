'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {vector,create}=require('../game/thumb-pad.js'),root=path.resolve(__dirname,'..');
test('a resting thumb stays still and a full push reaches full speed in every direction',()=>{
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,still=vector(Math.cos(a)*5,Math.sin(a)*5),full=vector(Math.cos(a)*300,Math.sin(a)*300),half=vector(Math.cos(a)*26,Math.sin(a)*26);
  assert.equal(Math.hypot(still.x,still.y),0);assert.ok(Math.abs(Math.hypot(full.x,full.y)-1)<1e-9);assert.ok(Math.hypot(full.px,full.py)<=48.001);
  const speed=Math.hypot(half.x,half.y);assert.ok(speed>.3&&speed<.7);assert.ok(Math.abs(Math.atan2(full.y,full.x)-Math.atan2(Math.sin(a),Math.cos(a)))<1e-9);
 }
 assert.deepEqual(vector(0,0),{x:0,y:0,px:0,py:0});
});
function page(){
 const make=()=>{const on={},cls=new Set();return {on,cls,style:{},kids:[],hidden:false,append(...n){this.kids.push(...n)},setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:800,height:400}),
  classList:{add:c=>cls.add(c),remove:c=>cls.delete(c),toggle:(c,v)=>v?cls.add(c):cls.delete(c)},addEventListener(t,f){(on[t]??=[]).push(f)},fire(t,e={}){for(const f of on[t]||[])f({preventDefault(){},pointerId:1,...e})}}};
 const host=make(),taps=[],pad=create({createElement:make},host,{buttons:{atk:'Swing',dash:'Dash'},onTap:k=>taps.push(k)}),layer=host.kids[0];
 return {host,taps,pad,layer,zone:layer.kids[0],swing:layer.kids[2],dash:layer.kids[3]};
}
test('two thumbs work together and lifting one never lets go of the other',()=>{
 const p=page();p.host.fire('pointerdown',{pointerType:'touch'});assert.ok(p.pad.active);p.pad.show(true);assert.equal(p.layer.hidden,false);
 p.zone.fire('pointerdown',{pointerId:7,clientX:120,clientY:300});p.zone.fire('pointermove',{pointerId:7,clientX:220,clientY:300});
 p.swing.fire('pointerdown',{pointerId:9});assert.equal(p.pad.move().x,1);assert.ok(p.pad.down('atk'));assert.deepEqual(p.taps,['atk']);
 p.swing.fire('pointerup',{pointerId:9});assert.ok(!p.pad.down('atk'));assert.equal(p.pad.move().x,1);
 p.zone.fire('pointermove',{pointerId:4,clientX:0,clientY:0});assert.equal(p.pad.move().x,1,'a stray finger is ignored');
 p.zone.fire('pointerup',{pointerId:7});assert.equal(p.pad.move().x,0);
});
test('opening a menu lets go of everything, and a mouse never brings the buttons up',()=>{
 const p=page();p.host.fire('pointerdown',{pointerType:'mouse'});p.pad.show(true);assert.ok(!p.pad.active&&p.layer.hidden);
 p.pad.wake(true);p.pad.show(true);p.zone.fire('pointerdown',{pointerId:2,clientX:10,clientY:10});p.zone.fire('pointermove',{pointerId:2,clientX:90,clientY:10});p.dash.fire('pointerdown',{pointerId:3});
 p.pad.show(false);assert.equal(p.pad.move().x,0);assert.ok(!p.pad.down('dash'));assert.ok(p.layer.hidden);
});
test('the arena hides its touch buttons behind every menu and keeps a thumb-sized Pause',()=>{
 const css=fs.readFileSync(path.join(root,'game/thumb-pad.css'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.match(css,/#stage:has\(\.overlay:not\(\[hidden\]\)\) #touch,/);
 assert.match(css,/#pauseBtn\{height:44px/);
 for(const id of ['pause','settings','end','controls','howto'])assert.match(html,new RegExp('class="overlay[^"]*"[^>]*id="'+id+'"|id="'+id+'"[^>]*class="overlay'));
 assert.ok(html.indexOf('thumb-pad.js')<html.indexOf('mass-battle-ui.js'));
});
