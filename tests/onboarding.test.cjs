'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const onboarding=require('../game/onboarding.js');
const storage=entries=>({getItem:k=>Object.hasOwn(entries,k)?entries[k]:null});
test('only a readable, entirely fresh profile receives automatic setup',()=>{
 assert.equal(onboarding.shouldOffer(storage({})),true);
 for(const key of ['ck-played','ck-cfg','ck-settings','ck-progress','ck-collection','ck-profile','ck-profile2','ck-profile4','ck-name','ck-taught','ck-hits','ck-campaign-v1',onboarding.KEY])assert.equal(onboarding.shouldOffer(storage({[key]:'malformed'})),false,key);
 assert.equal(onboarding.shouldOffer({getItem(){throw Error('blocked');}}),false);
});
test('movement requires both real displacement and deliberate movement',()=>{
 const a=onboarding.create(100,200);
 for(let i=0;i<100;i++){a.action('swing');a.action('guard');a.action('dash');a.action('fire');}
 assert.equal(a.state().stage,'move');
 a.move(155,200,{mx:0,my:0});assert.equal(a.state().stage,'move');
 a.move(154,200,{mx:1,my:0});assert.equal(a.state().stage,'move');
 a.move(155,200,{mx:1,my:0});assert.equal(a.state().stage,'swing');
});
test('observed actions must be performed in their contextual order',()=>{
 const a=onboarding.create(0,0);a.move(60,0,{mx:1});
 a.action('dash');a.action('guard');assert.equal(a.state().stage,'swing');
 a.action('swing');assert.equal(a.state().stage,'guard');
 a.action('swing');assert.equal(a.state().stage,'guard');
 a.action('guard');a.action('dash');assert.equal(a.state().stage,'ranged');
 a.action('swing');assert.equal(a.state().stage,'ranged','a stab out of the dash is not a shot');
});
test('the bow step ends on the very first shot, with no turn needed first',()=>{
 const a=onboarding.create(0,0);a.move(60,0,{mx:1});a.action('swing');a.action('guard');
 a.action('fire');assert.equal(a.state().stage,'dash','a shot before the bow lesson does not count');
 a.action('dash');a.action('fire');
 assert.equal(a.state().completed,true);
 a.action('fire');assert.equal(a.state().stage,'complete');
 assert.equal(Object.isFrozen(a.state()),true);
});
// The page has to pass that shot on, and must not hand over the bow while a
// dash would turn the same button into a stab.
test('the page hands over the bow after the dash and lets the arrow land before the result',()=>{
 const page=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').replace(/\r/g,'');
 const cut=(from,to)=>{const i=page.indexOf(from),j=page.indexOf(to,i);assert.ok(i>0&&j>i,from);return page.slice(i,j);};
 const nodes={},screens=[];
 const c={Math,Number,Object,Infinity,INPUT:'keys',CONTROLS:{keyboard:{solo:{}},pads:[{}]},CKControls:{names:()=>'Space'},paused:false,swordChargeHelp:()=>'',clearArenaInput(){},showTouch(){},showScreen:s=>screens.push(s),
  $:id=>nodes[id]??={classList:{toggle(){}}},giveWeapon:(e,kind)=>{e.wpn={kind,ammo:6};},solid:()=>false,tcol:x=>x,trow:y=>y,steer:()=>({x:1,y:0}),angDiff:(a,b)=>a-b,
  G:{practice:true,over:false,clock:0,floor:[{x:220,y:0}],ents:[{x:0,y:0,face:0,human:1,dashT:.1},{x:60,y:0}]}};
 c.practice={lesson:onboarding.create(-60,0),shown:null};
 require('node:vm').runInNewContext(cut('function practiceRender','function restorePractice'),c);
 const me=c.G.ents[0],frame=()=>c.practiceObserve(me,{mx:0,my:0});
 c.practiceObserve(me,{mx:1,my:0});for(const kind of ['swing','guard','dash'])c.practiceAction(kind);
 frame();assert.equal(me.wpn,undefined,'still dashing');
 me.dashT=0;me.dashAtkT=.2;frame();assert.equal(me.wpn,undefined,'a swing now would be a stab');
 me.dashAtkT=0;frame();assert.equal(me.wpn.kind,'bow');
 assert.equal(c.practicePartner(c.G.ents[1]).mx,1,'the partner makes room');
 c.practiceAction('fire');assert.deepEqual(screens,[]);assert.match(nodes.practicePrompt.textContent,/Good shot/);
 c.G.clock=1;frame();assert.deepEqual(screens,['practiceResult']);
});
test('retry creates a fresh lesson and cannot carry completed actions',()=>{
 const a=onboarding.create(0,0);a.move(60,0,{mx:1});a.action('swing');a.action('guard');a.action('dash');a.action('fire');
 const b=onboarding.create(200,300);assert.equal(b.state().stage,'move');assert.equal(b.state().completed,false);
});
