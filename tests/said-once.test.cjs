'use strict';
// Things the Horde says once: that a swing turns the weathercock, and what the dots on a dish card are. And the ham, which always answers.
const {test}=require('node:test'),a=require('node:assert/strict'),path=require('node:path');
process.env.CK_ROOT??=process.env.CK_SIM_ROOT||path.join(__dirname,'..');
const {kitchen}=require('./pantry-kit.cjs');
function room(id,{wave=2,cards=false,start=false}={}){
 const K=kitchen({wave,build:true,helpers:3});K.W.reset(K.G,7,id==='bakehouse'?undefined:id);K.G.ents.splice(1);const s=K.s=K.G.horde;K.H.menu(s,7);s.wave=wave;s.time=28;if(!cards)s.picks[wave]='wood';s.show=0;
 if(start){a.ok(K.H.start(s));s.boss=null;s.pending=1;s.spawnIn=1e9;}
 // Everything said, in order, as people see it.
 K.said=[];K.hear=secs=>K.run(secs,()=>{if(s.show>0&&s.message!==K.said.at(-1))K.said.push(s.message)}).said;
 for(const [i,e] of K.people.entries())K.at(200+i*30,640,e);return K;
}
const TURN='Here comes the wind. Swing at the weathercock to turn it.',WIND='Hold on to your hats! Wind on the way.',DOTS='Dots are levels. Pick the same dish again and it gets better.';
test('the first wind says a swing turns the weathercock, long enough to read, and never again',()=>{
 const K=room('hightea',{start:true});K.hear(6.2);a.deepEqual(K.said,[TURN]);a.ok(K.s.show>4);a.ok(K.s.loud>4,'no hen lesson talks over it');
 K.hear(13);a.deepEqual(K.said,[TURN,WIND]);
 const L=room('hightea',{start:true,wave:3});L.hear(6.2);a.deepEqual(L.said,[WIND],'nor in the next match');
});
test('the dots are explained once, while dotted cards are out and Mabel has finished talking',()=>{
 const none=room('bakehouse',{cards:false});none.hear(3);a.ok(!none.said.includes(DOTS),'no cards, no dots');
 const K=room('bakehouse',{cards:true});a.ok(K.H.recipes(K.s).some(r=>K.P.byId[r.id].max>1));Object.assign(K.s,{message:'Mabel has the menu out.',show:2});
 K.hear(1.8);a.deepEqual(K.said,['Mabel has the menu out.']);K.hear(1);a.deepEqual(K.said,['Mabel has the menu out.',DOTS]);K.hear(7);a.equal(K.said.length,2);
 const L=room('bakehouse',{cards:true});L.hear(5);a.ok(!L.said.includes(DOTS));
});
test('between waves the ham wobbles, says something and rolls home, and the next wave starts with it on its hook',()=>{
 const K=room('shoulder'),s=K.s,[x,y]=K.W.K(s).ham.at,words=[],far=()=>Math.hypot(s.ham.x-x,s.ham.y-y);
 for(let i=0;i<5;i++){K.at(x-50,y);K.me.face=0;K.G.floaters=[];K.swing();K.run(.6);words.push(...K.G.floaters.map(f=>f.text));a.ok(s.ham,'it noticed');}
 a.equal(words.length,5,words+'');a.equal(new Set(words).size,4);for(const w of words)a.ok(w.length<24,w);
 const page=require('node:fs').readFileSync(path.join(process.env.CK_ROOT,'index.html'),'utf8'),size=page.match(/ctx\.font=\(f\.big\?'900 ':'800 '\)\+(Math\.max\([^\n]*?\))\+'px '\+NUN/)[1];
 const px=(horde,scale)=>new Function('f','G','scale','bigText','return '+size)({big:true},{horde},scale,()=>1);
 a.equal(px({},1),18);a.equal(px(null,.4675),18);a.ok(px({},.4675)*.4675>=10.9,'big enough to read on a phone');
 let most=0;K.at(x-50,y);K.me.face=0;K.hand({atk:true});K.run(.05);K.hand({atk:false});K.run(.4,()=>{most=Math.max(most,far())});a.ok(most>20&&most<70,'it moves '+most);K.run(1.5);a.ok(far()<1,'and rolls home');
 a.equal(s.whacks,undefined,'it does not count as a whack');a.equal(s.hens.length,0);
 a.ok(K.H.start(s));K.run(.1);a.deepEqual([s.ham.x,s.ham.y,s.ham.vx,s.ham.poke],[x,y,0,undefined]);
 const cards=room('shoulder',{cards:true});cards.at(x-50,y);cards.me.face=0;cards.swing();a.equal(cards.s.ham,undefined,'it is put away while the cards are out');
});
