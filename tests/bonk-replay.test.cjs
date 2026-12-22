'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),B=require('../game/bonk-replay.js');
const ko=(o={})=>({t:10,by:'Ann',victim:'Bob',byHuman:true,victimHuman:false,src:'sword',power:300,left:90,...o});
function play(kos,length=30){
 const r=B.create();let i=0;
 for(let t=0;t<length;t+=1/60){while(i<kos.length&&kos[i].t<=t){r.ko(kos[i++])}if(r.due(t)){r.frame({cl:t,e:[]});r.effect('dust',[t],t)}}
 return r.finish(length);
}
test('the silliest bonk wins, not the first or the last',()=>{
 const best=play([ko({t:5}),ko({t:12,src:'chickens',by:null,byHuman:false,victimHuman:true}),ko({t:25})]);
 assert.equal(best.verdict.title,'Stampede');assert.equal(best.t,12);
});
test('the clip runs from before the bonk to after it, with its own sounds',()=>{
 const best=play([ko({t:12,self:true,by:null})]);
 assert.ok(Math.abs(best.start-10.5)<.05&&Math.abs(best.end-13.25)<.05);assert.ok(best.frames.length>70&&best.frames.length<110);
 assert.ok(best.effects.every(e=>e.t>=best.start-.01&&e.t<=best.end+.01));
});
test('a bonk on the final whistle is still shown',()=>{
 const best=play([ko({t:29.7,left:.3})]);assert.equal(best.verdict.title,'At the Death');assert.ok(best.end>=29.9);
});
test('two at once beats one, and three beats two',()=>{
 const one=B.judge(ko()),first=ko({t:9.4}),two=B.judge(ko(),[first]),three=B.judge(ko(),[ko({t:9}),first]);
 assert.ok(two.score>one.score&&three.score>two.score);assert.match(three.line,/3 at once/);
 assert.notEqual(B.judge(ko(),[ko({t:5})]).title,'Two for the Price of One','an old knockout is not a pair');
});
test('a player always beats the same bonk between two bots',()=>{
 assert.ok(B.judge(ko()).score>B.judge(ko({byHuman:false})).score);
});
test('no knockouts means no replay, and a restart forgets the last match',()=>{
 assert.equal(play([]),null);
 const r=B.create();for(let t=20;t<22;t+=B.GAP)r.frame({cl:t,e:[]});r.ko(ko({t:21.9}));for(let t=0;t<3;t+=B.GAP)r.frame({cl:t,e:[]});assert.equal(r.finish(3),null);
});
test('the replay is slowest at the moment of impact and never stops',()=>{
 for(let t=-1.5;t<=1.25;t+=.01){const p=B.pace(t,0);assert.ok(p>=.24&&p<=1);}
 assert.ok(B.pace(0,0)<=.25&&B.pace(-1.4,0)>.9);
 let wall=0;for(let t=-1.5;t<1.25;t+=1/60*B.pace(t,0))wall+=1/60;assert.ok(wall>3&&wall<6.5,'takes '+wall.toFixed(1)+'s');
});
test('memory stays small through a long match',()=>{
 const r=B.create();for(let t=0;t<600;t+=B.GAP)r.frame({cl:t,e:[]});r.ko(ko({t:599}));for(let t=600;t<602;t+=B.GAP)r.frame({cl:t,e:[]});
 assert.ok(r.best.frames.length<120);
});
test('a person at the table beats a bot blowing itself up',()=>{
 const own=B.judge({t:9,by:null,victim:'Sir Loin',self:true,src:'bombs',power:1000,sky:true,left:90,byHp:3}),you=B.judge({t:9,by:'You',victim:'Sir Loin',byHuman:true,src:'heavy',power:950,left:90,byHp:3});
 assert.ok(you.score>own.score,you.score+' v '+own.score);
});
test('a title shown lately gives way to the next best one',()=>{
 const k={t:9,by:'You',victim:'Sir Loin',byHuman:true,src:'bombs',power:1000,sky:true,left:90,byHp:3},first=B.judge(k),next=B.judge(k,[],[first.title]);
 assert.notEqual(next.title,first.title);const worn=B.judge(k,[],['Went Off','Mind How You Go','Proper Bonk']);assert.ok(worn.score<first.score);assert.ok(worn.title);
});
test('the caption goes to the corner the knights are not in',()=>{
 const stage={w:1280,h:720},card={w:420,h:110},at=(x,y,w=120,h=170)=>({x,y,w,h}),pick=(...b)=>B.caption(b,card,stage);
 assert.equal(pick(at(900,430)),'','bottom left is home');assert.equal(pick(at(140,430)),'right');
 assert.equal(pick(at(140,430),at(900,430)),'high','both corners taken');assert.equal(pick(at(140,430),at(900,430),at(140,60),at(140,90)),'high right');
 assert.equal(pick(),'','nobody in shot');
 // Somebody who has left the picture has no say in it.
 assert.equal(pick(at(140,430),at(900,430),...Array(6).fill(at(140,-900))),pick(at(140,430),at(900,430)));
 assert.equal(pick(...Array(3).fill(at(100,430)),at(900,430),...Array(40).fill(at(-600,430))),'high');
 // Any single spot a knight can stand in is left clear.
 for(let x=0;x<1160;x+=80)for(let y=80;y<550;y+=60){
  const k=at(x,y),side=pick(k),cx=side.includes('right')?1280-51-420:51,cy=side.includes('high')?108:720*(side.includes('right')?.81:.85)-110;
  const over=Math.max(0,Math.min(cx+420,x+120)-Math.max(cx,x))*Math.max(0,Math.min(cy+110,y+170)-Math.max(cy,y));
  assert.ok(over<120*170*.15,x+','+y+' '+side);
 }
});
test('the page chooses the corner once and the hit does not wipe it',()=>{
 const fs=require('node:fs'),path=require('node:path'),page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replaceAll('\r',''),css=fs.readFileSync(path.join(__dirname,'../game/bonk.css'),'utf8');
 const frame=page.slice(page.indexOf('function frameBonk('),page.indexOf('\n}\n',page.indexOf('function frameBonk(')));
 assert.match(frame,/if\(b\.side===undefined\)\{b\.side=captionBonk\(b\)/);assert.equal(page.split('captionBonk(b)').length,3,'one definition and one call');
 assert.doesNotMatch(page,/\$\('bonk'\)\.className='hit'/);assert.match(page,/\$\('bonk'\)\.classList\.add\('hit'\)/);
 for(const side of ['right','high'])assert.match(css,new RegExp('#bonk\\.'+side+' #bonkCard\\{'));
});
// The page's own look ahead, run on a real knockout: a phone held sideways, a
// knight standing left of centre and a friend cartwheeling off to the right.
test('the page keeps the caption off both knights and off their names',()=>{
 const fs=require('node:fs'),path=require('node:path'),S=require('../game/send-off.js'),page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replaceAll('\r','');
 const cut=n=>page.slice(page.indexOf('function '+n+'('),page.indexOf('\n}',page.indexOf('function '+n+'('))+2);
 const look=(stW,stH,card,me,him,kind='tumble',flash=true,shake=true)=>{
  let seen;const spy={...B,caption:(...a)=>{seen=a;return B.caption(...a)}},W=1280,H=800;
  const run=new Function('CKBonk','CKSendOff','$','SET','quietScenery','clamp','T','OY','W','H','fitS','stW','stH',cut('captionBonk')+cut('aimBonk')+cut('lensBonk')+';return captionBonk')(spy,S,()=>({offsetWidth:card[0],offsetHeight:card[1]}),{shake,flash},{matches:false},(v,a,b)=>Math.max(a,Math.min(b,v)),40,80,W,H,Math.min(stW/W,stH/H),stW,stH);
  const frame=cl=>({cl,e:[me,him]}),clip={byId:1,victimId:2,start:2,t:3.5,end:4.8,frames:[frame(2),frame(3.5),frame(4.8)],effects:[{name:'sendOff',t:3.5,args:[...him,700,0,2,kind]}]};
  return {side:run({clip,scene:{ents:[{id:1},{id:2}]}}),boxes:seen[0]};
 };
 // Every length of name, from Earl Grey to Sir Cumference.
 for(const wide of [286,323,341,371])assert.equal(look(812,374,[wide,73],[600,440],[660,440]).side,'right',wide+' wide');
 const {boxes}=look(812,374,[341,73],[600,440],[660,440]),k=boxes[0].w/62;
 assert.ok(boxes[0].h>=130*k,'the name and hearts are part of the knight');
 // A knight over the horizon is drawn up there, though the camera stays behind.
 assert.ok(look(812,374,[341,73],[600,440],[660,440],'sky').boxes.some(b=>b.y+b.h<0));
 // Slow motion is watched for longest, so it is looked at most.
 assert.ok(boxes.length>2*(4.8-3.5)/.1*1.4,'sampled by time on screen: '+boxes.length);
 // With or without motion, no knight is ever more than a quarter hidden.
 for(const [flash,shake] of [[true,true],[false,true],[true,false],[false,false]])for(const wide of [286,341,371])for(const [me,him] of [[[600,440],[660,440]],[[230,690],[290,690]],[[1000,690],[940,690]],[[200,200],[260,200]]]){
  const {side,boxes}=look(812,374,[wide,73],me,him,'tumble',flash,shake),x=side.includes('right')?812*.96-wide:812*.04,y=side.includes('high')?374*.15:374*(side.includes('right')?.81:.85)-73;
  for(const b of boxes){const hid=Math.max(0,Math.min(x+wide,b.x+b.w)-Math.max(x,b.x))*Math.max(0,Math.min(y+73,b.y+b.h)-Math.max(y,b.y))/(b.w*b.h);assert.ok(hid<.25,[flash,shake,wide,me,side||'home',hid.toFixed(2)].join(' '));}
 }
 assert.equal(look(1280,720,[420,110],[230,690],[290,690]).side,'right','bottom left on a desktop');
});
