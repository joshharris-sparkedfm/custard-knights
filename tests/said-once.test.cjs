'use strict';
// Things the Horde says once.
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
const TURN='Here comes the wind. Swing at the weathercock to turn it.',WIND='Hold on to your hats! Wind on the way.';
test('the first wind says a swing turns the weathercock, long enough to read, and never again',()=>{
 const K=room('hightea',{start:true});K.hear(6.2);a.deepEqual(K.said,[TURN]);a.ok(K.s.show>4);a.ok(K.s.loud>4,'no hen lesson talks over it');
 K.hear(13);a.deepEqual(K.said,[TURN,WIND]);
 const L=room('hightea',{start:true,wave:3});L.hear(6.2);a.deepEqual(L.said,[WIND],'nor in the next match');
});
