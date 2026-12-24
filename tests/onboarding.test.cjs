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
 a.action('swing');assert.equal(a.state().stage,'big');
 a.action('swing');assert.equal(a.state().stage,'big','a light one is not a big one');
 a.action('big');assert.equal(a.state().stage,'guard');
 a.action('guard');a.action('dash');assert.equal(a.state().stage,'ranged');
 a.action('swing');assert.equal(a.state().stage,'ranged','a stab out of the dash is not a shot');
});
test('the bow step ends on the very first shot, with no turn needed first',()=>{
 const a=onboarding.create(0,0);a.move(60,0,{mx:1});a.action('swing');a.action('big');a.action('guard');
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
 c.practiceObserve(me,{mx:1,my:0});for(const kind of ['swing','big','guard','dash'])c.practiceAction(kind);
 frame();assert.equal(me.wpn,undefined,'still dashing');
 me.dashT=0;me.dashAtkT=.2;frame();assert.equal(me.wpn,undefined,'a swing now would be a stab');
 me.dashAtkT=0;frame();assert.equal(me.wpn.kind,'bow');
 assert.equal(c.practicePartner(c.G.ents[1]).mx,1,'the partner makes room');
 c.practiceAction('fire');assert.deepEqual(screens,[]);assert.match(nodes.practicePrompt.textContent,/Good shot/);
 c.G.clock=1;frame();assert.deepEqual(screens,['practiceResult']);
});
// Fire and "press this button" are the same key, so the last shot used to close the card and start the lesson again.
test('presses left over from the last shot never close the finish card or start the lesson again',()=>{
 const page=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').replace(/\r/g,'');
 const cut=(from,to)=>{const i=page.indexOf(from),j=page.indexOf(to,i);assert.ok(i>0&&j>i,from);return page.slice(i,j);};
 let now=0,click;const shown=[],focus=new Map(),back={},c={performance:{now:()=>now},addEventListener:(k,f)=>{click=f;},Math,menuFocus:focus,practice:null,
  restorePractice(){c.practice=null;return 'howto';},$:()=>({querySelector:()=>back}),clearArenaInput(){},newGame(){},showTouch(){},menuMusic(){},showScreen:id=>shown.push(id),aloneHere:()=>true};
 require('node:vm').runInNewContext(cut('let cardAt=0','function visibleScreen')+cut('function leavePractice','function retryPractice')+';this.calm=calmCard;this.busy=stillSwinging;this.leave=leavePractice;',c);
 const mash=(every,until)=>{let heard=null;for(;now<until;now+=every)if(!c.busy()){heard=now;break;}return heard;};
 assert.equal(c.busy(),false,'an ordinary menu listens at once');
 now=1000;c.calm();assert.equal(mash(130,9000)>=3500,true,'hammering is ignored for two and a half seconds');
 now=10000;c.calm();now=10300;assert.equal(c.busy(),true);now=10760;assert.equal(c.busy(),false,'one stray press, then a breath, and it listens');
 // A finger or a mouse on the card is a press too. A pad or a key arrives as a click the page makes itself.
 now=20000;c.calm();let stopped=0;const ev=isTrusted=>({isTrusted,preventDefault(){},stopImmediatePropagation(){stopped++;}});
 click(ev(true));click(ev(false));assert.equal(stopped,1);now=21000;click(ev(true));assert.equal(stopped,1);
 now=30000;focus.set('practiceResult',{});c.practice={lesson:{state:()=>({completed:true})}};c.leave();
 assert.deepEqual(shown,['howto']);assert.equal(focus.get('howto'),back,'the way out, not the start of the lesson');assert.equal(focus.has('practiceResult'),false);assert.equal(c.busy(),true);
 now=40000;focus.clear();c.practice={lesson:{state:()=>({completed:false})}};c.leave();assert.equal(focus.size,0,'leaving early keeps your place');assert.equal(c.busy(),false);
 // Every road from a fight to a card starts the same pause, and both ways of pressing obey it.
 assert.match(page,/function showScreen\(id\)\{ if\(id==='practiceResult'\)calmCard\(\);/);
 assert.match(page,/ finished:r=>\{calmCard\(\);/);assert.match(page,/ sceneStarted:\(\)=>\{calmCard\(\);/);
 assert.match(page,/if\(!ev\.repeat&&!stillSwinging\(\)\)menuActivate\(\)/);assert.match(page,/\(a\|\|back\|\|pause\|\|[^;]*&&stillSwinging\('pad'\+gp\.index\)\)return;[^]*else if\(a\|\|back\)\{ if\(a\) menuActivate\(\); else menuBack\(\); \}/);
});
test('retry creates a fresh lesson and cannot carry completed actions',()=>{
 const a=onboarding.create(0,0);a.move(60,0,{mx:1});a.action('swing');a.action('big');a.action('guard');a.action('dash');a.action('fire');
 const b=onboarding.create(200,300);assert.equal(b.state().stage,'move');assert.equal(b.state().completed,false);
});
test('swings left over from a match never start a rematch or throw a guest out of the room',()=>{
 const page=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').replace(/\r/g,'');
 const fn=name=>{const i=page.indexOf('\nfunction '+name+'(')+1,one=page.slice(i,page.indexOf('\n',i));return one.endsWith('}')?one:page.slice(i,page.indexOf('\n}\n',i)+2);};
 // The results and the end of a replay both start the pause a finished lesson has.
 assert.match(page,/menuFocus\.delete\('end'\);calmCard\(\);\$\('end'\)\.hidden=false;/);
 const node=id=>({id,hidden:false,classList:{remove(){}},focus(){c.document.activeElement=this;},scrollIntoView(){},hasAttribute:()=>false,closest:q=>q==='.podiumActions'&&id!=='showPlaces',contains:()=>false});
 const nodes={},c={Map,menuFocus:new Map(),calmed:0,calmCard(){c.calmed++;},queueMicrotask:f=>f(),document:{activeElement:null},NET:{role:null},bonkShow:{},
  $:id=>nodes[id]??=node(id),menuControls:()=>[c.$('showPlaces'),c.$('againBtn'),c.$('menuBtn')].filter(b=>!b.hidden)};
 require('node:vm').runInNewContext(fn('focusScreen')+'\n'+fn('stopBonk'),c);c.$('cupResults').hidden=true;
 c.stopBonk();assert.equal(c.calmed,1);assert.equal(c.document.activeElement.id,'againBtn','one press from a rematch, once you have stopped swinging');
 // The only big button a guest has is Leave, so it is never the one already picked.
 c.NET.role='client';c.$('againBtn').hidden=true;c.focusScreen(c.$('end'));assert.equal(c.document.activeElement.id,'showPlaces');
 c.bonkShow={};c.$('end').hidden=true;c.stopBonk();assert.equal(c.calmed,1,'a replay that is cut short by a new match pauses nothing');
});
test('on a shared sofa the hot pie tip says who has it',()=>{
 const page=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').replace(/\r/g,''),line=page.split('\n').find(l=>l.startsWith('function pieTip('));
 const said=[],say=(ents,e)=>{const c={G:{ents},isMine:e=>!!e.human,tip:(k,t)=>said.push([k,t])};require('node:vm').runInNewContext(line,c);c.pieTip(e);return said.at(-1)[1];};
 const a={name:'Player 1',human:1},b={name:'Player 4',human:2},bot={name:'Bun'};assert.match(say([a,bot],a),/^You have the hot pie\. Whack/);assert.match(say([a,b,bot],b),/^Player 4 has the hot pie\. Whack/);
 assert.equal(page.split('if(isMine(b)) pieTip(b)').length+page.split('if(isMine(e)) pieTip(e)').length,4);
});
