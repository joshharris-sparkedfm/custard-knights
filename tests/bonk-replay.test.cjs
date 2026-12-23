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
 const stage={w:1280,h:720},body=(x,y,worth=1)=>({x,y,w:120,h:170,worth}),rows={'':[51,540],right:[809,520],high:[51,100],'high right':[809,100]};
 const spots=Object.entries(rows).map(([name,[x,y]])=>({name,rows:[{x,y,w:420,h:110}]})),pick=(...b)=>B.caption(b,spots,stage);
 assert.equal(pick(),'','nobody in shot');assert.equal(pick(body(900,430)),'','bottom left is home');assert.equal(pick(body(140,430)),'right');
 assert.equal(pick(body(140,430),body(900,430)),'high','both lower corners taken');assert.equal(pick(body(140,430),body(900,430),body(140,90)),'high right');
 // Somebody who has left the picture has no say in it.
 assert.equal(pick(body(140,430),...Array(40).fill(body(-600,430))),'right');
 assert.equal(pick(body(140,-40)),'','what the black bar already hides cannot be hidden again');
 // The one who won is worth more than a loser halfway to the horizon.
 assert.equal(pick(body(140,430),body(900,430,.1),body(140,90),body(900,90)),'right');
 // Any single spot a knight can stand in is left clear.
 for(let x=0;x<1160;x+=80)for(let y=80;y<550;y+=60){
  const [cx,cy]=rows[pick(body(x,y))],over=Math.max(0,Math.min(cx+420,x+120)-Math.max(cx,x))*Math.max(0,Math.min(cy+110,y+170)-Math.max(cy,y));
  assert.ok(over<120*170*.15,x+','+y);
 }
});

// The page itself, with the sizes its own stylesheet gives the words. A small
// reader works out where each corner puts them, so a rule that stops moving
// the card is a failure here, as it would be on a screen.
const fs=require('node:fs'),path=require('node:path'),S=require('../game/send-off.js');
const page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replaceAll('\r',''),css=fs.readFileSync(path.join(__dirname,'../game/bonk.css'),'utf8').replaceAll('\r','');
const cut=n=>{const at=page.indexOf('function '+n+'(');assert.ok(at>=0,n);return page.slice(at,page.indexOf('\n}',at)+3)};
const corners={},sheets={};
// The rules this size of screen gets, the strongest last.
function sheet(w,h){
 const list=[],read=text=>{for(const [,who,body] of text.matchAll(/([^{}]+)\{([^{}]*)\}/g))for(const one of who.split(','))list.push([one.trim(),body])};
 const fits=q=>q.split(',').some(p=>p.split(' and ').every(c=>{const m=c.match(/max-height: ?(\d+)px/),o=c.match(/orientation: ?(\w+)/);return m?h<=+m[1]:o?(o[1]==='landscape')===(w>h):false}));
 read(css.replace(/\/\*[^]*?\*\//g,'').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g,'').replace(/@media([^{]*)\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g,(m,q,body)=>fits(q)?body:''));
 const force=who=>(who.match(/#/g)||[]).length*100+(who.match(/\./g)||[]).length;
 return list.map((r,i)=>[...r,force(r[0]),i]).sort((a,b)=>a[2]-b[2]||a[3]-b[3]);
}
function corner(name,w,h,part='bonkCard'){
 const key=[name,w,part].join();if(corners[key])return corners[key];
 const on=new Set(['bonk',...name.split(' ')]),rule={};
 for(const [who,body] of sheets[w]??=sheet(w,h)){
  const [first,last]=who.split(' ');if((last||first)!=='#'+part||last&&!first.slice(1).split('.').every(c=>on.has(c)))continue;
  for(const line of body.split(';')){const i=line.indexOf(':');if(i>0)rule[line.slice(0,i).trim()]=line.slice(i+1).trim()}
 }
 const size=(v,all)=>v===undefined||/^(auto|none)$/.test(v)?null:Function('max','min','calc','return '+v.replace(/env\([^)]*\)/g,'0').replace(/([\d.]+)%/g,(m,n)=>n/100*all).replace(/px/g,''))(Math.max,Math.min,n=>n);
 return corners[key]={loose:rule.position==='static',left:size(rule.left,w),right:size(rule.right,w),top:size(rule.top,h),bottom:size(rule.bottom,h),most:size(rule['max-width'],w)};
}
function bonkCard(stW,stH,title,line){
 const wide=Math.max(title[0],line[0]),tall=title[1]+6+line[1],bonk={className:'',classList:{add(...c){bonk.className=[...new Set([...bonk.className.split(' '),...c])].filter(Boolean).join(' ')}}};
 const state=()=>bonk.className.replace('hit','').trim(),put=(c,w,h)=>({x:c.left??stW-c.right-w,y:c.top??stH-c.bottom-h,right:c.left==null});
 // On a phone the card is only a wrapper, and each row has a place of its own.
 const loose=()=>corner(state(),stW,stH).loose,spot=()=>loose()?{x:0,y:0}:put(corner(state(),stW,stH),wide,tall);
 const word=(part,size,down)=>{const own=()=>put(corner(state(),stW,stH,part),...size);return {get offsetLeft(){return loose()?own().x:spot().right?wide-size[0]:0},get offsetTop(){return loose()?own().y:down},offsetWidth:size[0],offsetHeight:size[1]}};
 return {bonk,loose,bonkCard:{get offsetLeft(){return spot().x},get offsetTop(){return spot().y}},bonkTitle:word('bonkTitle',title,0),bonkLine:word('bonkLine',line,title[1]+6),
  rows(){const {x,y}=spot();return [[bonkCardOf(this.bonkTitle,x,y)],[bonkCardOf(this.bonkLine,x,y)]].flat()}};
}
const bonkCardOf=(e,x,y)=>({x:x+e.offsetLeft,y:y+e.offsetTop,w:e.offsetWidth,h:e.offsetHeight});
// Plays a whole clip through the page's camera, and says how much of each body
// the words hid, averaged over the frames they were up. It also says how far
// the page's look ahead was from where its camera really went.
function watch({size:[stW,stH],title=[300,60],line=[200,34],knights,by=1,victim=2,sent=[],before=[],run={},flash=true,shake=true}){
 const W=1280,H=800,T=40,OY=80,t=3.5,el=bonkCard(stW,stH,title,line),clip={byId:by,victimId:victim,start:2,t,end:4.8,verdict:{},frames:[],effects:[...before.map(s=>[t-1.3,s]),...sent.map(s=>[t,s])].map(([t,[id,vx,vy,kind='tumble']])=>({name:'sendOff',t,args:[...knights[id],vx,vy,id,kind]}))};
 const ids=Object.keys(knights).map(Number),down=new Set(sent.map(s=>s[0]));
 for(let c=2;c<=4.8;c+=1/30)clip.frames.push({cl:c,e:ids.map(id=>{const [x,y]=knights[id],[vx,vy]=run[id]||[0,0],back=Math.min(0,c-t),e=[x+vx*back,y+vy*back,0,0,0,0,0];e[6]=c>=t&&down.has(id)?1:0;return e})});
 const scene={ents:ids.map(id=>({id,x:knights[id][0],y:knights[id][1],dead:false})),parts:[]},b={clip,scene,t:clip.start,byId:by,victimId:victim,view:null};scene.replay=b;
 let plan=[];const real=[],page=new Function('CKBonk','CKSendOff','$','SET','quietScenery','clamp','T','OY','W','H','fitS','stW','stH','G','bonkShow',
  'let scale=1,offX=0,offY=0,cam={};'+['captionBonk','aimBonk','lensBonk','frameBonk'].map(cut).join('\n')+'\nreturn {frame(){frameBonk();return {scale,x:offX,y:offY}}}')
  ({...B,caption(boxes,...rest){plan=boxes;return B.caption(boxes,...rest)}},S,id=>el[id],{shake,flash},{matches:false},(v,a,b)=>Math.max(a,Math.min(b,v)),T,OY,W,H,Math.min(stW/W,stH/H),stW,stH,scene,b);
 const hid={},seen={},box={left:T+16,right:W-T-16,top:OY+T+16,bottom:H-T-16};let frames=0;
 while(b.t<clip.end){
  const d=B.pace(b.t,t)/60;b.t+=d;const now=B.pair(clip,b.t).a.e;scene.ents.forEach((e,i)=>{[e.x,e.y]=now[i];e.dead=!!now[i][6]});
  for(const p of scene.parts)S.step(p,d,box);scene.parts=scene.parts.filter(p=>!p.done);
  for(const f of clip.effects)if(!f.done&&f.t<=b.t){f.done=true;const [x,y,vx,vy,id,kind]=f.args;scene.parts.push(Object.assign(S.launch({x,y,vx,vy,kind,calm:!shake||!flash}),{sendOff:1,ghost:{id:id+400}}))}
  const lens=page.frame();if(b.t<t)continue;frames++;
  for(const e of scene.ents){
   const p=scene.parts.find(p=>p.ghost.id===e.id+400),shot=(x,y,w,h)=>({x:lens.x+(x-w/2)*lens.scale,y:lens.y+(y-h)*lens.scale,w:w*lens.scale,h:h*lens.scale});
   // For a frame or two the clip still has them standing while they set off.
   if(!e.dead)real.push(shot(e.x,e.y+22,52,94));if(e.dead&&!p)continue;
   const wide=p&&84*p.size,k=p?shot(p.x,p.y-p.z-26+wide/2,wide,wide):real.at(-1);if(e.id===victim)real.push(k);
   // Words inside the black bar hide nothing the bar has not hidden already.
   const low=el.loose()?stH*.89:stH,over=el.rows().reduce((n,r)=>n+Math.max(0,Math.min(r.x+r.w,k.x+k.w)-Math.max(r.x,k.x))*Math.max(0,Math.min(r.y+r.h,k.y+k.h,low)-Math.max(r.y,k.y)),0)/(k.w*k.h);
   hid[e.id]=(hid[e.id]||0)+over;seen[e.id]=(seen[e.id]||0)+1;
  }
 }
 for(const id in hid)hid[id]/=frames;
 // Every body the look ahead saw must have been there when it played.
 const off=Math.max(0,...plan.filter(k=>Math.abs(k.w/k.h-62/40)>.01).map(k=>Math.min(...real.map(o=>Math.hypot(o.x-k.x,o.y-k.y,o.w-k.w)))));
 return {side:b.side,shown:el.bonk.className,hid,off};
}
const SCREENS=[[1280,720],[844,390],[1920,1080],[568,320],[390,844]];
test('the words land in all four corners, and never on the Skip button',()=>{
 for(const [w,h] of SCREENS){
  const at=name=>{const el=bonkCard(w,h,[300,60],[200,34]);el.bonk.className=name;return el.rows()[0]};
  assert.ok(at('').x<w*.1&&at('high').x<w*.1&&at('right').x+300>w*.9&&at('high right').x+300>w*.9,'left and right');
  assert.ok(at('high').y<h*.2&&at('high right').y<h*.2&&at('').y>h*.6&&at('right').y>h*.55,'high and low');
  const el=bonkCard(w,h,[300,60],[200,34]),skip={x:w-14-84,y:h-h*.022-44};
  for(const name of ['','right','high','high right']){
   el.bonk.className=name;const say=w+' '+(name||'home');
   if(!el.loose()){if(name==='right')assert.ok(el.rows()[1].y+34<=skip.y,'clear of Skip at '+say);continue}
   // On a phone the red line is in the black bar whatever the corner, beside Skip.
   const [title,line]=el.rows();assert.ok(line.y>=h*.89-8&&line.y+28<=h,'the red line sits in the bar at '+say);assert.ok(line.x+corner(name,w,h,'bonkLine').most<=skip.x,'the red line stops short of Skip at '+say);
   assert.ok(title.y+title.h<=(name==='right'?skip.y+4:h*.89),'the title clears the line and Skip at '+say);
  }
 }
});
test('the corner chosen before the replay is the one the words are shown in',()=>{
 const left={1:[230,740],2:[290,740]},right={1:[1000,740],2:[940,740]};
 const a=watch({size:[1280,720],knights:left,sent:[[2,300,0]]}),b=watch({size:[1280,720],knights:right,sent:[[2,-300,0]]});
 assert.equal(a.side,'right');assert.equal(a.shown,'right','the page has to move the words, not only decide');assert.equal(b.shown,'');
 const both=watch({size:[1280,720],knights:{1:[640,740],2:[600,740]},title:[520,60],sent:[[2,-90,0]]});assert.equal(both.shown,both.side);
 assert.equal(page.split('captionBonk(b)').length,3,'one definition and one call');
 assert.doesNotMatch(page,/\$\('bonk'\)\.className='hit'/);assert.match(page,/\$\('bonk'\)\.classList\.add\('hit'\)/,'the hit must not wipe the corner');
});
test('nobody the replay is about is hidden behind the words',()=>{
 for(const size of SCREENS)for(const [flash,shake] of [[true,true],[false,true],[true,false],[false,false]])for(const wide of [180,300,390])
  for(const [me,him] of [[[600,440],[660,440]],[[230,740],[290,740]],[[1000,740],[940,740]],[[200,200],[260,200]],[[640,400],[600,350]]])for(const vx of [-420,420])for(const kind of ['tumble','sky']){
   const {hid,side,off}=watch({size,title:[Math.min(wide,size[0]*.6),size[1]*.09],knights:{1:me,2:him},sent:[[2,vx,60,kind]],flash,shake}),say=[size,flash,shake,wide,me,vx,kind,side||'home'].join(' ');
   assert.ok(off<size[0]*.012,say+' the look ahead used another camera, '+off.toFixed(1));
   assert.ok(hid[1]<.12,say+' winner '+hid[1].toFixed(2));assert.ok(!(hid[2]>.2),say+' loser '+hid[2]?.toFixed(2));
  }
});
// Each of these puts the winner well away, so only the loser can be covered.
test('the words keep off the one who was hit, thrown or left standing',()=>{
 const both={1:[400,440],2:[300,740]},lower={1:[640,440],2:[400,740]};
 for(const [what,sent] of [['thrown',[[2,-300,60]]],['left standing',[]]])for(const [size,knights] of [[[390,844],both],[[390,844],lower],[[568,320],both],[[844,390],both],[[1280,720],both]])for(const wide of [180,300]){
  const {hid,side}=watch({size,title:[Math.min(wide,size[0]*.6),size[1]*.09],knights,sent}),say=[what,size,wide,side||'home'].join(' ');
  assert.ok(hid[2]<.15,say+' hid '+hid[2].toFixed(2)+' of them');assert.ok(!(hid[1]>.12),say+' winner '+hid[1]);
 }
 // They have to be in the way of the usual corner, or this proves nothing.
 const usual=(o)=>{const keep=B.caption;B.caption=(...a)=>{keep(...a);return ''};try{return watch(o).hid[2]}finally{B.caption=keep}};
 for(const sent of [[[2,-300,60]],[]])assert.ok(usual({size:[390,844],title:[234,76],knights:both,sent})>.35);
});
test('the words are really put in the high right corner, not just near it',()=>{
 for(const [size,me,him,v] of [[[390,844],[640,300],[1000,740],[-420,60]],[[390,844],[200,200],[300,740],[-420,60]],[[568,320],[230,740],[300,740],[-420,60]]]){
  const {side,shown,hid}=watch({size,title:[Math.min(300,size[0]*.6),size[1]*.09],knights:{1:me,2:him},sent:[[2,...v]]});
  assert.equal(side,'high right','this one has to need it');assert.deepEqual(shown.split(' ').filter(c=>c!=='hit').sort(),['high','right']);assert.ok(!(hid[2]>.2),'loser '+hid[2]);
 }
});
test('an earlier flight by the same knight is not taken for the one being shown',()=>{
 let apart=0;
 for(const size of SCREENS)for(const [vx,vy] of [[-420,60],[420,60],[-300,-160],[300,-160]])for(const x of [300,640,900]){
  const o={size,title:[Math.min(300,size[0]*.6),size[1]*.09],knights:{1:[640,440],2:[x,740]}},alone=watch({...o,sent:[[2,vx,vy]]}),again=watch({...o,before:[[2,-vx,-vy]],sent:[[2,vx,vy]]});
  assert.equal(again.side,alone.side,[size,vx,vy,x].join(' '));apart+=watch({...o,sent:[[2,-vx,-vy]]}).side!==alone.side;
 }
 assert.ok(apart>5,'the two flights must want different corners, or this proves nothing: '+apart);
});
test('the look ahead runs the camera the replay will run, from its first frame',()=>{
 for(const size of SCREENS)for(const v of [[260,0],[-260,90],[60,-260]]){
  const {off,hid}=watch({size,knights:{1:[600,500],2:[660,480]},run:{1:v,2:v.map(n=>-n)},sent:[[2,v[0]*2,v[1]*2]]});
  assert.ok(off<size[0]*.012,size+' '+v+' off by '+off.toFixed(1));assert.ok(hid[1]<.12);
 }
});
test('two knights leave at once and the words follow the one the replay is about',()=>{
 // 3 went first and is on the list first, but the replay is about 2.
 const two={1:[640,520],2:[700,520],3:[580,520]};let apart=0;
 for(const size of SCREENS)for(const [vx,vy] of [[-600,120],[-600,-200],[600,120],[600,-200],[60,600]])for(const wide of [300,390]){
  const go=sent=>watch({size,title:[wide,size[1]*.09],knights:two,sent}),alone=go([[2,vx,vy]]),pair=go([[3,-vx,-vy],[2,vx,vy]]);
  assert.equal(go([[2,vx,vy],[3,-vx,-vy]]).side,alone.side,'whoever is on the list first');
  assert.equal(pair.side,alone.side,[size,vx,vy,wide].join(' '));assert.ok(pair.hid[1]<.12,'winner '+pair.hid[1].toFixed(2));
  apart+=watch({size,title:[wide,size[1]*.09],knights:{...two,2:two[3]},sent:[[2,-vx,-vy]]}).side!==alone.side;
 }
 assert.ok(apart>3,'the two flights must want different corners, or this proves nothing: '+apart);
});
test('a winner who was knocked out in the same moment is not guarded or followed',()=>{
 // Both are flying. The empty spot where the winner stood is free for the words.
 const gone=watch({size:[1280,720],title:[390,65],knights:{1:[260,690],2:[900,690]},sent:[[1,500,-300],[2,-500,-300]]});
 assert.ok(!(gone.hid[2]>.2),'loser '+gone.hid[2]);assert.ok(gone.off<16,'the look ahead used another camera, '+gone.off.toFixed(1));assert.equal(gone.side,watch({size:[1280,720],title:[390,65],knights:{1:[260,690],2:[900,690]},sent:[[2,-500,-300]],by:-1}).side);
});
test('a long title is set smaller, and the knight on the glass keeps clear of the words',()=>{
 const show=cut('showBonk'),fit=t=>Function('clip','return '+show.match(/setProperty\('--fit',([^;]+)\);/)[1])({verdict:{title:t}});
 assert.equal(+fit('Own Goal'),1);assert.ok(+fit('Two for the Price of One')<.8);assert.equal(css.split('var(--fit,1)').length,3,'sideways and upright');
 const x=side=>{let at;const c=new Proxy({},{get:(o,k)=>k==='translate'?(v=>{at??=v}):()=>{},set:()=>true});
  new Function('bonkShow','ctx','stW','stH','dpr','clamp','stageCast','liveCast','CKArmour','drawKnightSprite','custardPuddle','rr',cut('drawSplat')+'drawSplat()')({ghost:{r:16},u:.1,side,scene:{clock:0}},c,1280,720,1,(v,a,b)=>Math.max(a,Math.min(b,v)),()=>{},()=>false,{},()=>{},()=>{},()=>{});return at};
 assert.ok(x('')>640&&x('high')>640,'words on the left');assert.ok(x('right')<640&&x('high right')<640,'words on the right');
});

// A row of words the way a browser lays it out: as wide as it likes up to the
// most the stylesheet gives it, then broken at the spaces.
function written(text,{size,most,edge,wide}){
 const vars={},style={width:'',maxWidth:'',whiteSpace:'',setProperty(k,v){vars[k]=+v}},font=()=>size*(vars['--row']??1);
 const lay=()=>{
  const of=t=>t.length*font()*wide,room=(style.width?parseFloat(style.width):style.maxWidth==='none'?1e9:most)-edge,rows=[];
  if(style.whiteSpace==='nowrap')rows.push(text);else for(const w of text.split(' ')){const last=rows.at(-1);if(last!==undefined&&of(last+' '+w)<=room)rows[rows.length-1]+=' '+w;else rows.push(w)}
  const need=Math.max(...rows.map(of));return {rows,w:style.width?parseFloat(style.width):Math.min(room,rows.length>1?room:need)+edge,need:need+edge};
 };
 return {style,rows:()=>lay().rows,spare:()=>lay().w-lay().need,font,get offsetWidth(){return Math.round(lay().w)},get offsetHeight(){return Math.round(lay().rows.length*font()*1.2)+(edge?10:0)},get clientWidth(){return Math.round(lay().w)},get scrollWidth(){return Math.round(Math.max(lay().w,lay().need))}};
}
test('no line under a replay leaves one word alone in a wide empty box',()=>{
 const fit=new Function('getComputedStyle',cut('fitBonk')+'return fitBonk')(()=>({paddingLeft:'12px',paddingRight:'12px',borderLeftWidth:'2px',borderRightWidth:'2px'})),plain=new Function('getComputedStyle',cut('fitBonk')+'return fitBonk')(()=>({paddingLeft:'0px',paddingRight:'0px'}));
 const base={t:10,victimHuman:false,byHuman:false,power:300,left:90,byHp:3,src:'sword'},said=new Map(),kinds=[...['steve','chickens','bees','meteor','catapult','mine','croissant','cannon','bombs','hotpie','heavy','sword'].map(src=>({src})),{self:true},{boss:true},{crown:true},{last:true},{left:4},{left:1},{byHp:1},{revenge:true},{sky:true},{power:1000}];
 const names=['Duchess Dumpling','Baron Von Bap','Earl Grey','Squire Squish','WWWWWWWWWWWWWW','Player 1'];
 for(const n of names)for(const kind of kinds)for(const pack of [0,1,2]){const k={...base,by:n,victim:n,...kind},v=B.judge(k,[9.5,9.6].slice(0,pack).map(t=>({by:n,t})));said.set(v.title+' '+v.line,v)}
 assert.ok(new Set([...said.values()].map(v=>v.title)).size>=20,'nearly every title there is');
 let shared=0,wasAlone=0;
 for(const [w,h] of [[568,320],[390,844],[360,640],[844,390]])for(const {title,line} of said.values()){
  const size=w>h?Math.max(15,Math.min(h*.03,25)):Math.max(15,Math.min(w*.042,25)),most=corner('',w,h,'bonkLine').most,at={size,most,edge:28,wide:/W{9}/.test(line)?.62:.47},e=written(line,at),say=w+'x'+h+' '+line+': '+e.rows().join(' / ');
  const alone=rows=>rows.length>1&&rows.some(r=>!r.includes(' ')&&!names.includes(r));wasAlone+=alone(e.rows());
  fit(e);const rows=e.rows();
  assert.ok(rows.length<3,say);assert.ok(!alone(rows),say+' became '+rows.join(' / '));assert.ok(e.font()>=size*.79,say+' set too small');assert.ok(e.offsetWidth<=most+1&&e.scrollWidth<=e.clientWidth+1,say+' runs out of its box');
  if(rows.length>1){shared++;assert.ok(e.spare()<14,say+' leaves '+e.spare().toFixed(0)+' empty')}
  const t=written(title,{size:(w>h?Math.max(24,Math.min(h*.09*Math.min(1,18/title.length),84)):Math.max(26,Math.min(w*.106*Math.min(1,18/title.length),84))),most:corner('',w,h,'bonkTitle').most,edge:0,wide:.47});plain(t);
  assert.ok(t.rows().length<2||t.rows().every(r=>r.includes(' ')),w+' '+title+': '+t.rows().join(' / '));
 }
 assert.ok(wasAlone>10&&shared>10,'the plain way has to leave words alone, or this proves nothing: '+wasAlone+', '+shared);
 // The line that was in ten of the thirteen worst: one row on a phone held sideways.
 const north=written('Duchess Dumpling was last seen heading north',{size:15,most:corner('',568,320,'bonkLine').most,edge:28,wide:.47});fit(north);assert.equal(north.rows().length,1);
 // A line only a little too long for an upright phone is set smaller, not split.
 const ways=written('Earl Grey forgot to look both ways',{size:16.4,most:corner('',390,844,'bonkLine').most,edge:28,wide:.47});assert.equal(ways.rows().length,2);fit(ways);assert.equal(ways.rows().length,1);assert.ok(ways.font()<16.4&&ways.font()>13);
 // And the page has to use it, once the words are up and can be measured.
 assert.match(cut('showBonk'),/\$\('bonk'\)\.hidden=false;[^]*fitBonk\(\$\('bonkTitle'\)\);fitBonk\(\$\('bonkLine'\)\);/);
 for(const part of ['bonkTitle','bonkLine'])for(const [w,h] of [[568,320],[390,844],[1280,720]])assert.match(sheet(w,h).filter(r=>r[0].endsWith('#'+part)&&/font/.test(r[1])).at(-1)[1],/\*var\(--row,1\)\)/,part+' listens at '+w);
});
test('the words under a replay come up with the hit and stay up, on every screen and in every corner',()=>{
 for(const [w,h] of [...SCREENS,[360,640],[667,375]])for(const side of ['','right','high','high right']){
  const seen=(classes,part)=>{const on=new Set(['bonk',...classes.split(' ')]);let v='1';for(const [who,body] of sheet(w,h)){const [first,last]=who.split(' ');if((last||first)!=='#'+part||last&&!first.slice(1).split('.').every(c=>on.has(c)))continue;v=/(?:^|;)opacity:([\d.]+)/.exec(body)?.[1]??v;assert.doesNotMatch(body,/display:none|visibility:hidden/,who);}return v;};
  assert.equal(seen(side,'bonkCard'),'0',`${w}x${h} ${side}: nothing is given away before the hit`);
  for(const part of ['bonkCard','bonkTitle','bonkLine'])assert.equal(seen(side+' hit',part),'1',`${w}x${h} ${side}: ${part} cannot be seen after the hit`);
 }
});
test('the red line never reaches Skip, on any phone held either way, and a phone turned over fits the words again',()=>{
 for(const [w,h] of [[320,568],[360,640],[390,844],[430,932],[533,320],[568,320],[667,375],[844,390]])for(const state of ['','right','high','high right']){
  const find=(who,what)=>{let v;for(const [s,body] of sheet(w,h))if(s===who)v=body.match(new RegExp('(?:^|;)'+what+':([^;]+)'))?.[1]??v;return v;};
  const {left,most}=corner(state,w,h,'bonkLine'),[,side]=find('#bonk #bonkLine','padding').split(' ').map(parseFloat),border=parseFloat(find('#bonkLine','border'));
  // The widest the whole red box can be, with its padding and its border.
  const wide=find('#bonk #bonkLine','box-sizing')==='border-box'?most:most+2*(side+border),skip=w-parseFloat(find('#bonkSkip','right').slice(4))-parseFloat(find('#bonkSkip','min-width'));
  assert.ok(left+wide<=skip-4,`${w}x${h} ${state}: the red line can end at ${left+wide}, and Skip starts at ${skip}`);assert.ok(wide>w*.55,'and it still has room: '+w);
 }
 const at=page.indexOf("addEventListener('resize',()=>{if(bonkShow)"),fitted=[],heard=[];assert.ok(at>0,'the page listens for a phone being turned');
 const turn=new Function('bonkShow','addEventListener','$','fitBonk',page.slice(at,page.indexOf('\n',at)));
 for(const up of [null,{}])turn(up,(name,go)=>{heard.push(name);go()},id=>id,id=>fitted.push(id));
 assert.deepEqual(heard,['resize','resize']);assert.deepEqual(fitted,['bonkTitle','bonkLine'],'only while a replay is up');
});
