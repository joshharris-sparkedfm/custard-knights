'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),path=require('node:path');
const F=require('../game/finds.js'),P=require('../game/progression.js');
const kd=(byId,victimId,src='sword',o={})=>({t:0,byId,victimId,self:byId===victimId,src,sky:false,...o});
const me=o=>({id:0,name:'Sam',score:0,chick:false,finished:0,work:0,hens:0,deaths:0,...o});
const arena=(id,o={})=>({id,kind:'arena',mode:'ffa',mine:[me()],others:7,deeds:[],...o}),watch=(id,w,o={})=>({id,kind:'horde',mine:[me(o)],deeds:[],watch:{completed:0,near:false,wood:0,...w}});
const names=r=>r.stickers.map(s=>s.id);
test('one new sticker a round, a second only when it is rare, and the rarest first',()=>{
 const deeds=[kd(1,0,'pit'),kd(0,0,'sword',{self:true}),kd(1,0,'lava'),kd(1,0,'meteor'),kd(1,0,'bees',{sky:true})],r=F.round(null,arena('a',{deeds}));
 a.deepEqual(names(r),['went-overdone','went-rain']);
 const next=F.round(r.state,arena('b',{deeds}));a.deepEqual(names(next),['went-stung'],'one ordinary one at a time');
 a.deepEqual(names(F.round(next.state,arena('c',{deeds}))),['went-floor'],'the rest are not lost');
});
test('the same round never counts twice, and nothing is ever taken away',()=>{
 let r=F.round(null,arena('a',{deeds:[kd(1,0,'pit')]}));const again=F.round(r.state,arena('a',{deeds:[kd(1,0,'lava')]}));
 a.equal(again.applied,false);a.deepEqual(again.state,r.state);
 let s=r.state,had=0;for(let i=0;i<200;i++){s=F.round(s,arena('q'+i)).state;const n=Object.keys(s.got).length;a.ok(n>=had);had=n}
});
test('each arena rule fires for the right thing and stays quiet for the wrong one',()=>{
 const quiet=F.round(null,arena('z',{mode:'none',deeds:[kd(1,2),kd(2,1)]}));a.deepEqual(names(quiet),[]);
 const yes={'went-floor':{deeds:[kd(1,0,'pit')]},'went-pecked':{deeds:[kd(1,0,'peck')]},'went-usual':{deeds:[1,1,1,1].map((b,t)=>kd(b,0,'sword',{t}))},
  'did-step':{deeds:[kd(0,1,'pit')]},'did-bogof':{deeds:[kd(0,1,'bomb',{t:5}),kd(0,2,'bomb',{t:5.1})]},'did-everyone':{deeds:[1,2,3,4,5,6,7].map(v=>kd(0,v,'bow',{t:v}))},
  'did-back':{deeds:[kd(3,0,'sword',{t:10}),kd(0,3,'sword',{t:14})]},'did-finally':{deeds:[kd(0,1)]},'house-seat':{mode:'kotp',mine:[me({score:15})]},
  'house-poultry':{mode:'lks',mine:[me({chick:true})]},'house-eyebrows':{mode:'hotpie',mine:[me({outlasted:4})]},'house-technically':{mode:'race',mine:[me({laps:1})]},'house-crumbs':{mode:'heist',mine:[me({score:0,side:1})]}};
 for(const [id,o] of Object.entries(yes)){const f={...arena('x'),...o};a.ok(F.RULES[id](f,f.mine[0],F.normalize()),id)}
 a.ok(!F.RULES['did-back'](arena('x',{deeds:[kd(3,0,'sword',{t:10}),kd(0,3,'sword',{t:15})]}),me()),'too late for revenge');
 a.ok(!F.RULES['did-bogof'](arena('x',{deeds:[kd(0,1,'bomb',{t:5}),kd(0,2,'bomb',{t:5.3})]}),me()),'two swings are not one');
 a.ok(!F.RULES['house-crumbs'](arena('x',{mode:'heist'}),me({score:0,side:0})),'no pie came home');
 a.ok(!F.RULES['house-eyebrows'](arena('x',{mode:'hotpie'}),me({outlasted:3})),'three of seven is not half');
 a.ok(!F.RULES['did-everyone'](arena('x',{others:1,deeds:[kd(0,1)]}),me()),'one rival is not everybody');
});
test('the Horde page counts waves, jobs, and hens across watches',()=>{
 let r=F.round(null,watch('a',{completed:15},{hens:80,work:10}));a.equal(r.stickers.length,1);
 a.equal(r.state.hens,80);r=F.round(r.state,watch('b',{completed:5},{hens:80}));a.equal(r.state.hens,160);
 let s=r.state;for(let i=0;i<9;i++)s=F.round(s,watch('c'+i,{completed:15},{work:10,hens:0})).state;
 for(const id of ['oven-pilot','oven-peck','oven-coop','oven-mother','oven-diy','oven-pillow'])a.ok(s.got[id],id);a.ok(!s.got['oven-duvet']);a.equal(s.got['oven-pillow'].n,1);
});
test('prizes come at three and six stickers, once, and are kept for good',()=>{
 let s=F.normalize({got:{'went-floor':{n:1},'went-wall':{n:1}}});
 const r=F.round(s,arena('a',{deeds:[kd(1,0,'lava')]}));a.deepEqual(r.looks.map(l=>l.name),['Beetroot']);a.equal(F.owns(r.state,'tuft','#8E2A5B'),true);
 a.deepEqual(F.round(r.state,arena('b',{deeds:[kd(1,0,'lava')]})).looks,[]);
 a.equal(F.owns(F.normalize(),'tuft','#8E2A5B'),false);a.equal(F.owns(F.normalize(),'color','#FFD23F'),null,'not ours to judge');
});
test('the shelf starts after the old track and an old purse gets its share at once',()=>{
 a.equal(F.next(449),null);a.deepEqual([F.next(450).name,F.next(450).left],['The Very Small Bow',60]);
 const r=F.catchUp(null,null,1000);a.equal(r.looks.length,F.SHELF.filter(x=>x[1]<=1000).length);a.deepEqual(r.state.found,[0,r.looks.length]);const more=F.catchUp(r.state,null,5000);a.deepEqual([more.stickers.length,more.looks.length],[0,F.SHELF.length-r.looks.length],'coins that came another way still count');a.equal(F.catchUp(more.state,null,5000).applied,false,'only once');
 a.equal(F.next(1170),null);a.equal(F.buns(1169),0);a.equal(F.buns(1370),2);
});
const save=(id,spoons,attempts=1,o={})=>({results:{[id]:{spoons,attempts}},...o});
test('Story pays for what is new and never twice',()=>{
 let r=F.story(null,{id:'1',chapter:'banquet',won:true},save('banquet',[true,true,false]));a.equal(r.coins,30);a.deepEqual(names(r),['story-back']);
 a.equal(F.story(r.state,{id:'1',chapter:'banquet',won:true},save('banquet',[true,true,true])).coins,0);
 r=F.story(r.state,{id:'2',chapter:'banquet',won:true},save('banquet',[true,true,true],3));a.equal(r.coins,15);a.deepEqual(names(r),['story-third']);
 a.equal(F.story(r.state,{id:'3',chapter:'banquet',won:false},save('banquet',[true,true,true],4)).coins,3);
});
test('an old Story save is remembered quietly and is not paid again',()=>{
 const old=save('banquet',[true,true,true],4,{bran:'staged'}),r=F.catchUp(null,old,0);a.deepEqual(names(r).sort(),['story-acting','story-back','story-third']);
 a.equal(F.story(r.state,{id:'n',chapter:'banquet',won:true},old).coins,10);
});
test('Story coins go through the old purse, are not a match, and pay once',()=>{
 const one=F.tip(P,null,'s1',25);a.equal(one.progress.earned,25);a.equal(one.progress.matches,0);a.deepEqual(one.got,[['cape','stripes']]);
 a.equal(F.tip(P,one.progress,'s1',25).applied,false);
});
test('damaged saves are cleaned, and two saves join without losing anything',()=>{
 for(const bad of [null,3,'x',[],{got:{'went-floor':{n:-1},excalibur:{n:9}},kept:['x',null],seen:7,story:{'<b>':[1]}}]){const s=F.normalize(bad);a.deepEqual(s.got,{});a.deepEqual(s.kept,[]);a.deepEqual(F.normalize(s),s)}
 const m=F.merge({got:{'went-floor':{n:2,by:'Sam'}},hens:10,kept:['teapot']},{got:{'went-floor':{n:1},'did-step':{n:1}},hens:90,kept:['bow']});
 a.equal(m.got['went-floor'].n,2);a.ok(m.got['did-step']);a.equal(m.hens,90);a.deepEqual(m.kept,['teapot','bow']);
});
test('what is nearest is really nearest, and every locked look says how',()=>{
 const s=F.normalize({got:{'went-floor':{n:1},'went-wall':{n:1}},hens:140}),n=F.nearest(s,480);
 a.equal(n[0].say,'Enough for a Pillow: 140 of 150 hens');a.ok(n.some(x=>x.say==='30 more coins: The Very Small Bow'));a.ok(n.some(x=>x.say==='1 more sticker on How You Went: Beetroot'));
 for(const [kind,value] of Object.values(F.LOOKS))a.ok(F.how(kind,value,0).length>8);
});
test('words: no two names alike, short jokes, no long dashes',()=>{
 const all=[...F.STICKERS.map(s=>s.name),...Object.values(F.LOOKS).map(l=>l[2])];a.equal(new Set(all.map(x=>x.toLowerCase())).size,all.length);
 for(const s of F.STICKERS){a.ok(s.joke.length<=70&&s.nudge.length<=50,s.name);a.doesNotMatch(s.name+s.nudge+s.joke+s.earn,/[\u2013\u2014]/)}
});
test('from no coins to every coin, all eighteen old prizes and all twelve new ones arrive once each, in any order of play',()=>{
 // Challenges early, late, in the middle, and after the last old step, with Story paying through the same purse.
 const feats=[{won:true,mode:'race'},{won:true,mode:'lks'},{parries:10,lava:5},{ringouts:3},{won:true,mode:'ffa'}];
 for(let seed=1;seed<=60;seed++){
  let n=seed*7919;const rnd=k=>(n=n*16807%2147483647)%k,todo=feats.map(f=>[seed%4===1?0:seed%4===2?500:seed%4===3?rnd(600):1400,f]);
  let p=P.normalize(null),s=F.normalize(null);const old=[],shelf=[];let waited=0;
  for(let i=0;p.earned<1500;i++){
   const due=todo.findIndex(([at])=>p.earned>=at),feat=due<0?{}:todo.splice(due,1)[0][1];
   if(rnd(4)){
    const r=P.apply(p,'r'+i,[{id:0,mode:'ffa',won:false,coins:3+rnd(23),...feat}]);p=r.progress;old.push(...r.got.map(g=>g.join(':')));
    const f=F.round(s,{id:'r'+i,kind:'arena',mode:'x',mine:[me()],others:7,deeds:[]},p.earned);s=f.state;shelf.push(...f.looks.map(l=>l.id));
   }else{
    const r=F.story(s,{id:'s'+i,chapter:'banquet',won:true},{results:{}},p.earned),paid=F.tip(P,p,'s'+i,r.coins);
    s=r.state;p=paid.progress;old.push(...paid.got.map(g=>g.join(':')));shelf.push(...r.looks.map(l=>l.id));
   }
   for(const [id,at] of F.SHELF)a.equal(s.kept.includes(id),p.earned>=at,id+' at '+p.earned+' coins');
   // Between them, the two lists always have a next thing to show, until the very end.
   const track=P.next(p),step=F.next(p.earned,!track);a.ok(track||step||p.earned>=1170,'nothing next at '+p.earned);waited+=!track&&p.earned<450;
  }
  // Some old prizes are bought by coins without being announced twice, so count what the wardrobe would open.
  const have=new Set([...p.unlocked,...P.track.slice(0,Math.floor(p.earned/25))]);a.equal(have.size,18);
  a.equal(new Set(old).size,old.length,'an old prize twice');a.equal(old.length,18,'an old prize lost');
  a.deepEqual(shelf,F.SHELF.map(x=>x[0]),'the shelf in order, once each');
  if(seed%4===1)a.ok(waited,'early challenges really do empty the old list before 450');
 }
});
test('when the old list runs out early, the shelf is next, and its bar only ever fills',()=>{
 a.equal(F.next(340),null);let last=-1;
 for(let c=300;c<510;c+=10){const n=F.next(c,true);a.equal(n.name,'The Very Small Bow');a.equal(n.left,510-c);a.ok(n.now/n.need>last&&n.now<n.need);last=n.now/n.need}
 a.ok(F.next(40,true).now>=0);a.ok(F.nearest(F.normalize(),480,3,true).some(x=>/Very Small Bow/.test(x.say)));
});
test('coins that came another way still buy the shelf',()=>{
 const s=F.catchUp(null,null,0).state,r=F.claim(s,640);a.deepEqual(r.looks.map(l=>l.name),['The Very Small Bow','Marmalade','Oatmeal']);a.deepEqual(r.stickers,[]);
 a.equal(F.claim(r.state,640).applied,false);
});
test('a backup brought home later still counts its Story, and pays for none of it again',()=>{
 const s=F.catchUp(null,null,0).state,old=save('banquet',[true,true,true],4),r=F.catchUp(s,old,0,true);
 a.ok(r.state.got['story-back']);a.equal(r.state.found[0],r.stickers.length);a.equal(F.story(r.state,{id:'n',chapter:'banquet',won:true},old).coins,10);
 a.deepEqual(F.looked(r.state).found,[0,0]);
});
test('two tabs of the same game keep both sets of stickers',()=>{
 const box={};const store={getItem:k=>box[k]??null,setItem:(k,v)=>{box[k]=v}};
 const one=F.round(null,arena('a',{deeds:[kd(1,0,'pit')]})).state,two=F.round(null,arena('b',{deeds:[kd(1,0,'bees')]})).state;
 F.keep(store,one);const r=F.keep(store,two);a.equal(r.saved,true);a.ok(r.state.got['went-floor']&&r.state.got['went-stung']);
 a.deepEqual(Object.keys(F.read(store).got).sort(),['went-floor','went-stung']);
 a.deepEqual(F.keep(store,F.looked(r.state)).state.fresh,[],'and a page that has been read stays read');
 const full={getItem:()=>null,setItem(){throw Error('full')}},f=F.keep(full,one);a.equal(f.saved,false);a.ok(f.state.got['went-floor'],'full storage loses nothing you can see');
});
