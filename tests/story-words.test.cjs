'use strict';
// Beginners did not know that Dash crosses the water, or what baiting a swing is.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../game/campaign.js'),K=require('../game/controls.js');
const page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/\r/g,'');
const cut=(from,to)=>{const i=page.indexOf(from),j=page.indexOf(to,i+from.length);assert.ok(i>0&&j>i,from);return page.slice(i,j);};
const KEYS={atk:'Space',dash:'Shift',block:'E'};
function chapter(id,controlLabel=action=>KEYS[action]){
 const save=C.normalize({});for(const n of C.nodes)save.results[n.id]={spoons:[true,false,false],attempts:1,best:100,assisted:false};
 const said=[],c=C.create({storage:null});c.restore(save);
 const api={controlLabel,makeKnight:o=>({r:22,dead:false,falling:0,stun:0,inv:0,protect:0,dashT:0,swing:0,guard:1.5,guardLock:0,vx:0,vy:0,face:0,fx:{},...o}),redraw(){},hurt(){},steer:()=>({x:0,y:0}),
  showBanner(b,kind,key){said.push(b);g.banner={...b,kind,key};},clearBanner(){g.banner=null;}};
 const g={roundId:'w',ents:[api.makeKnight({id:0,human:1,hp:3})],flows:new Map()};c.begin(id,g,api);
 return {c,g,said,p:g.ents[0],line:()=>c.objective()};
}
test('chapter five says that Dash crosses the water, on the counter and beside the water, until it has',()=>{
 const h=chapter('bridge');assert.equal(h.line(),'Dash (Shift) over the water · 0/3 landings · 3 falls left');
 const signs=[],ctx=new Proxy({measureText:t=>({width:t.length*8}),fillText:t=>signs.push(String(t))},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:()=>true});
 h.c.draw(ctx);assert.ok(signs.includes('Dash (Shift) over the water'),signs.join('|'));
 h.c.run.gapDash=true;h.c.run.route=1;h.c.run.falls=2;assert.equal(h.line(),'1/3 landings · 1 fall left');
});
test('the boss fight names one plain move at each beat',()=>{
 const h=chapter('rind'),b=h.c.run.boss;assert.match(h.line(),/Shield up/);
 h.c.tick(2.5);assert.equal(b.step,'warn');assert.match(h.line(),/Dash \(Shift\) out of the cracks!$/);
 h.c.tick(b.timer+.01);assert.equal(b.step,'exhausted');assert.match(h.line(),/Swing \(Space\) at him!$/);
 for(const x of h.said)assert.doesNotMatch(x.title+x.sub,/bait/i);
});
test('every chapter opens with one short line that does not repeat its counter',()=>{
 for(const n of C.nodes){
  const h=chapter(n.id),first=h.said.at(-1);assert.equal(first.title,n.title);
  assert.ok(first.sub.length<=50,n.id+': '+first.sub);assert.ok(h.line().length<=80,n.id+': '+h.line());
  const words=s=>s.toLowerCase().replace(/[^a-z ]/g,'').trim();
  assert.ok(!words(h.line()).includes(words(first.sub)),n.id+' says it twice');
 }
});
test('touch keeps the plain word, because the button wears it',()=>{
 assert.equal(chapter('bridge',()=>'').line(),'Dash over the water · 0/3 landings · 3 falls left');
 const h=chapter('bridge');assert.equal(h.c.named('Swing, then Swing again. Dashboard.'),'Swing (Space), then Swing again. Dashboard.');
});
test('no Story text uses an em dash',()=>{
 for(const file of ['campaign.js','campaign-ui.js','story-scenes.js','bakery-opening.js'])
  assert.doesNotMatch(fs.readFileSync(path.join(__dirname,'../game',file),'utf8').replace(/^\s*\/\/.*$/gm,''),/\u2014/,file);
});
test('the page names the control on whatever the player last used',()=>{
 const c={CKControls:K,CONTROLS:K.fresh(),SEATS:null,classicDevices:new Map(),INPUT:'kbm'};
 vm.runInNewContext(cut('function storyKey','ADVENTURE=CKCampaignIntegration')+';this.key=storyKey;',c);
 const all=()=>['atk','dash','block'].map(a=>c.key(a));
 assert.deepEqual(all(),['Space','Shift','E']);
 c.INPUT='touch';assert.deepEqual(all(),['','','']);
 c.INPUT='pad';assert.deepEqual(all(),['atk','dash','block'].map(a=>K.label(c.CONTROLS.pads[0][a][0])));
 c.INPUT='kbm';c.CONTROLS.keyboard.solo.dash=['KeyQ'];assert.equal(c.key('dash'),'Q');
});
