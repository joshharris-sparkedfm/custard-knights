'use strict';
// The page's own code and rules for the results stage, the ledger, the mode
// cards and getting about by keyboard, run with the smallest stand-ins they accept.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replaceAll('\r',''),page=read('index.html');
const between=(from,to)=>{const i=page.indexOf(from),j=page.indexOf(to,i);a.ok(i>=0&&j>i,from);return page.slice(i,j)};

// Boxes measured in the page, before any scrolling. '=' stays put while the rest scrolls, '*' is a list to choose from, '~' a slider.
const SETUP={
 '932x430':'Back 826 22 71 40|knight 105 75 260 48|pudding 371 75 260 48|angel 637 75 260 48|ffa 105 130 193 59|teams 305 130 193 59|lks 504 130 193 59|kotp 703 130 193 59|heist 105 195 193 59|race 305 195 193 59|flags 504 195 193 59|hotpie 703 195 193 59|courtyard 105 289 108 91|frost 219 289 108 91|factory 333 289 108 91|dungeon 447 289 108 91|roof 561 289 108 91|bog 675 289 108 91|random 789 289 108 91|classic 105 387 321 40|roomier 433 387 464 40|1 25 456 84 40|2 115 456 36 40|3 157 456 36 40|4 199 456 36 40|easy 246 456 89 40|medium 341 456 115 40|hard 246 502 95 40|steve 347 502 109 40|simple 466 456 100 40|normal 572 456 104 40|insane 466 502 210 40|90s 686 456 210 40|180s 686 502 102 40|300s 795 502 102 40|off 25 590 103 40|on 135 590 101 40|=start 25 364 872 46',
 '1000x500':'Back 892 22 71 40|knight 107 75 281 48|pudding 394 75 281 48|angel 682 75 281 48|ffa 107 130 210 60|teams 323 130 210 60|lks 538 130 210 60|kotp 754 130 210 60|heist 107 196 210 60|race 323 196 210 60|flags 538 196 210 60|hotpie 754 196 210 60|courtyard 107 291 117 97|frost 230 291 117 97|factory 353 291 117 97|dungeon 476 291 117 97|roof 600 291 117 97|bog 723 291 117 97|random 846 291 117 97|classic 107 395 354 40|roomier 467 395 496 40|1 27 464 88 40|2 121 464 40 40|3 167 464 40 40|4 213 464 40 40|easy 264 464 62 40|medium 331 464 88 40|hard 425 464 65 40|steve 264 510 227 40|simple 500 464 108 40|normal 614 464 112 40|insane 500 510 227 40|90s 737 464 115 40|180s 858 464 105 40|300s 737 510 227 40|off 27 598 111 40|on 144 598 109 40|=start 27 434 936 46'
};
function keys(screen,boxes,high){
 const doc={activeElement:null};let down=0;
 const els=boxes.split('|').map(line=>{
  const [,mark,name,...n]=line.match(/^([=*~]?)(\S+) (\d+) (\d+) (\d+) (\d+)$/),[left,top0,width,height]=n.map(Number),top=()=>top0-(mark==='='?0:down);
  const el={name,tagName:mark==='*'?'SELECT':mark==='~'?'INPUT':'BUTTON',options:[],value:50,stepUp(){this.value+=5},stepDown(){this.value-=5},told:[],dispatchEvent(e){this.told.push(e.type)},parentElement:null,getBoundingClientRect:()=>({left,top:top(),width,height,right:left+width,bottom:top()+height}),focus(){doc.activeElement=el},
   scrollIntoView(){if(mark!=='='){if(top()<8)down+=top()-8;if(top()+height>high-70)down+=top()+height-high+70}},matches:q=>mark==='*'&&/select/.test(q)||mark==='~'&&/input\[type=range\]/.test(q),closest:()=>null};return el});
 const c={document:doc,visibleScreen:()=>({id:screen}),menuControls:()=>els,Event:class{constructor(type){this.type=type}},clamp:(v,x,y)=>Math.max(x,Math.min(y,v))};vm.createContext(c);vm.runInContext(between('function menuNav(','\nfunction menuActivate'),c);
 const press=(from,k,at)=>{doc.activeElement=els.find(e=>e.name===from);if(at)down+=doc.activeElement.getBoundingClientRect().top-at;c.menuNav(...{D:[0,1],U:[0,-1],L:[-1,0],R:[1,0]}[k]);return doc.activeElement.name};
 return {els,press,missed(from){const seen=new Set([from]);for(const n of seen)for(const k of 'RLDU')seen.add(press(n,k));return els.map(e=>e.name).filter(n=>!seen.has(n))}};
}
test('on a wide phone the arrows and a pad reach everything in Custom setup, Roomier too',()=>{
 for(const [size,boxes] of Object.entries(SETUP)){
  const k=keys('setup',boxes,+size.split('x')[1]);a.deepEqual(k.missed('ffa'),[],size);
  // Two buttons side by side are one press apart, however wide they are.
  a.equal(k.press('classic','R'),'roomier',size);a.equal(k.press('roomier','L'),'classic',size);a.equal(k.press('bog','D'),'roomier',size);a.equal(k.press('courtyard','D'),'classic',size);
  a.equal(k.press('ffa','R'),'teams');a.equal(k.press('ffa','D'),'heist');a.equal(k.press('4','R'),'easy',size);a.equal(k.press('easy','R'),'medium',size);
  // Scrolled by hand until the row sits under the big Start button, right still means right.
  const under=+boxes.match(/=start \d+ (\d+)/)[1];a.equal(k.press('4','R',under),'easy',size);
 }
});
test('up and down leave a slider or a list, and left and right move it',()=>{
 // Films on a wide phone: the slider is in the bottom row, with nothing under it.
 const films='theft 31 20 148 36|bridge 185 20 97 36|return 287 20 122 36|supper 415 20 183 36|*scene 604 20 209 36|play 31 334 269 36|~seek 308 344 220 16|back 542 334 271 36',k=keys('cinema',films,390);
 a.equal(k.press('seek','D'),'back','down goes on to the next thing');a.equal(k.press('seek','U'),'play','up goes to the one before');
 a.equal(k.press('scene','D'),'play');a.equal(k.press('scene','U'),'supper');a.deepEqual(k.missed('theft'),[]);
 const seek=k.els.find(e=>e.name==='seek');seek.value=50;seek.told.length=0;a.equal(k.press('seek','R'),'seek');a.equal(seek.value,55);a.equal(k.press('seek','L'),'seek');a.equal(seek.value,50);a.deepEqual(seek.told,['input','change','input','change']);
 // The first launch has three in a column on an upright phone.
 const first=keys('firstLaunch','~music 91 426 214 16|~sounds 104 490 202 16|~shake 146 554 159 16|flash 42 616 19 19|jump 33 708 218 44|learn 33 761 218 44',844);
 a.deepEqual(['music','sounds','shake'].map(n=>first.press(n,'D')),['sounds','shake','flash']);a.deepEqual(['shake','sounds'].map(n=>first.press(n,'U')),['sounds','music']);
});

// Just enough of a page to build rows in.
class Node{
 constructor(tag){Object.assign(this,{tag,children:[],own:'',className:'',attr:{},hidden:false,title:'',css:{}});this.style={setProperty:(k,v)=>{this.css[k]=v}};const n=this;this.classList={add(c){n.className=(n.className+' '+c).trim()},toggle(){},remove(){},contains:c=>n.className.split(' ').includes(c)}}
 get textContent(){return this.own+this.children.map(c=>c.textContent).join('')} set textContent(v){this.own=String(v);this.children=[]}
 set innerHTML(html){this.own='';this.children=[...html.matchAll(/<(\w+)([^>]*)>([^<]*)<\/\1>/g)].map(([,tag,attr,text])=>{const n=new Node(tag);n.own=text;n.className=(attr.match(/class="([^"]*)"/)||[])[1]||'';return n})}
 append(...list){for(const n of list)this.children.push(typeof n==='string'?Object.assign(new Node('#text'),{own:n}):n)} appendChild(n){this.append(n);return n}
 replaceChildren(...list){this.own='';this.children=[];this.append(...list)} setAttribute(k,v){this.attr[k]=v} getAttribute(k){return this.attr[k]??null}
 all(tag){return this.children.flatMap(c=>[...(c.tag===tag?[c]:[]),...c.all(tag)])}
}
function desk(){const nodes={};return {$:id=>nodes[id]??=new Node(id),document:{createElement:t=>new Node(t)},nodes}}
const L=require('../game/ledger.js'),A=require('../game/silly-awards.js'),P=require('../game/podium.js');
test('one of anything in the results table is one, in every mode',()=>{
 const code=between(' const roster=G.horde?G.ents:sorted;','\n tallySofa();writeLedger(roster);');
 const rows=(mode,ents,horde=null)=>{const d=desk(),c={...d,G:{mode,horde,ents},sorted:ents,ol:d.$('board'),isMine:e=>!!e.human,LIVES_MODES:new Set(['lks','hotpie']),some:L.count,placeOf:(list,e)=>list.indexOf(e)+1};vm.createContext(c);vm.runInContext(code,c);return d.$('board').children.map(li=>li.children[3].textContent+' / '+li.children[4].textContent)};
 const e=(o={})=>({name:'x',score:0,deaths:0,laps:0,lives:0,color:'#fff',...o});
 a.deepEqual(rows('race',[e({laps:1}),e({laps:2}),e({finished:61,laps:3}),e()]),['1 lap / ','2 laps / ','done / ','0 laps / ']);
 a.deepEqual(rows('heist',[e({score:1}),e({score:2}),e()]),['1 / 1 pie','2 / 2 pies','0 / 0 pies']);
 a.deepEqual(rows('ffa',[e({score:1,deaths:1})],{}),['1 KO / ']);a.deepEqual(rows('ffa',[e({human:1,score:2,work:1}),e({human:2,score:1})],{}),['2 KOs / 1 job','1 KO / 0 jobs']);
 // The pause menu counts the same way, and so does the plate beside the match.
 const status=page.match(/const status=people\.map\((.*?)\)\.join/)[1],say=(mode,e)=>new Function('G','some','LIVES_MODES','return '+status)({mode},L.count,new Set(['lks','hotpie']))(e);
 a.equal(say('race',{laps:1}),'1 lap');a.equal(say('lks',{lives:1}),'1 life');a.equal(say('lks',{lives:2}),'2 lives');a.equal(say('ffa',{score:1}),1);
 for(const f of ['index.html','game/match-ribbon.js','game/podium.js','game/ledger.js'])for(const [i,l] of read(f).split('\n').entries())a.doesNotMatch(l,/\.lives\+' lives'|\.laps\+' laps'|\.score\+' (KOs|pies)'/,f+' line '+(i+1));
});test('the line under a Horde result counts one of everything',()=>{
 const line=page.split('\n').find(l=>l.startsWith("  sub=(s.night?some(s.completed,'wave')"));a.ok(line);
 const say=s=>new Function('s','some','let sub;'+line+';return sub')({night:false,completed:3,kills:0,builds:0,repairs:0,...s},L.count);
 a.equal(say({kills:1,builds:1,repairs:1}),'3 of 15 waves held \u00b7 1 foe turned back \u00b7 1 defence \u00b7 1 repair');
 a.equal(say({kills:2,builds:3,repairs:4}),'3 of 15 waves held \u00b7 2 foes turned back \u00b7 3 defences \u00b7 4 repairs');
 a.match(say({night:true,completed:1,kills:1}),/^1 wave held \u00b7 1 foe turned back/);a.match(say({}),/ 0 foes turned back/);
});
test('your own row says why you got the silly title, and nobody else is explained',()=>{
 const d=desk(),ents=[{id:0,name:'You',human:1,score:4,walk:200},{id:1,name:'Sir Loin',score:2,walk:90},{id:2,name:'Earl Grey',score:0,walk:20}],saved={};
 for(const e of ents){const li=d.$('board').appendChild(new Node('li'));li.innerHTML='<span>1</span><span></span><span></span><span></span><span></span>';li.children[2].textContent=e.name}
 const c={...d,G:{ents,mode:'ffa',mapKey:'courtyard',map:{name:'Castle Courtyard'},winners:[ents[0]],roundId:'r1',deeds:[{t:1,byId:1,victimId:0,src:'sword'}]},isMine:e=>!!e.human,cfg:{length:180},NAMES:['Sir Loin','Earl Grey'],NET:{role:null},CKLedger:L,CKAwards:A,localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>{saved[k]=v}}};
 vm.createContext(c);const before=new Set(Object.keys(c));vm.runInContext(between('function writeLedger(','\n// A court portrait'),c);c.writeLedger(ents);
 const rows=d.$('board').children,won=A.award(ents,c.G.deeds);
 for(const [i,li] of rows.entries()){const t=won.get(ents[i].id);a.equal(li.all('i')[0].textContent,t.name);a.deepEqual(li.all('em').map(n=>n.textContent),i?[]:[t.why],ents[i].name)}
 a.ok(won.get(0).why);a.equal(d.$('ledgerLine').textContent.startsWith('First mark in the ledger: 4 KOs'),true);
 a.deepEqual(Object.keys(c).filter(k=>!before.has(k)),['writeLedger'],'nothing may leak out of the function');
 // The next round is just the same, so it hands out something new. In a room everybody gets what the host would give.
 const again=id=>{for(const li of rows)li.children[2].textContent='x';c.G.roundId=id;c.writeLedger(ents);return rows[0].all('i')[0].textContent};
 a.notEqual(again('r2'),won.get(0).name);c.NET.role='client';a.equal(again('r3'),won.get(0).name);
});
test('the ledger seals won titles in wax with their names, and paints every rival',()=>{
 const d=desk(),won=[A.TITLES[1],A.TITLES[9]],table=L.normalize({v:1,rounds:1,wins:{ffa:1},titles:{[won[0].id]:1,[won[1].id]:3},rivals:{'Earl Grey':{you:1,them:4},'Sir Loin':{you:3,them:1}}}),faces=[];
 const c={...d,othersFirst(){},localStorage:{getItem:()=>JSON.stringify(table)},CKLedger:L,CKAwards:A,CKCookbook:{page(){}},findsUI:{page(){}},CKWatchRecords:{read:()=>({}),rows:()=>[{wave:0}]},CKHorde:{SPICES:[{name:'Mild'},{name:'Hot'},{name:'Extra Hot'}]},MAPS:{courtyard:{},frost:{}},MODES:{ffa:{name:'Free-for-all'}},ADVENTURE:{campaign:{save:{}}},CKCampaign:{nodes:[]},showScreen(){},rivalFace:names=>n=>{const f=new Node('canvas');f.of=n;faces.push(n);return f}};
 vm.createContext(c);vm.runInContext(between('function openLedger(','\nfunction finalResults('),c);c.openLedger();
 const sealed=d.$('ledgerTitles').children,bare=d.$('ledgerBare').children;
 a.deepEqual(sealed.map(li=>li.textContent),[won[0].name,won[1].name+' ×3']);a.equal(bare.length,A.TITLES.length-2);a.ok(bare.every(li=>!li.textContent),'a locked title keeps its name to itself');
 a.ok(sealed.every(li=>li.children[0].css['--y']<3),'wax');a.ok(bare.every(li=>li.children[0].css['--y']>=3),'only pressed into the paper');
 const rivals=d.$('ledgerRivals').children;a.deepEqual(rivals.map(li=>[li.children[0].tag,li.children[0].of]),[['canvas','Earl Grey'],['canvas','Sir Loin']]);a.match(rivals[0].textContent,/Earl Grey1 : 4/);a.equal(rivals[0].className,'owed');
});

// Draw the results stage once and write down what went where.
function drawStage(list,{t=9000,quiet=false}={}){
 const log=[],spots=P.places(list),nodes={end:{hidden:false},cupResults:{hidden:true},firstLaunch:{hidden:true},pause:{hidden:true}},at=[[0,0]];
 const px=new Proxy({},{get:(o,k)=>k==='save'?()=>at.push(at.at(-1).slice()):k==='restore'?()=>at.pop():k==='translate'?(x,y)=>{at.at(-1)[0]+=x;at.at(-1)[1]+=y}:k==='drawImage'?(img=>log.push({what:'cloud',img})):()=>({addColorStop(){}}),set:()=>true});
 nodes.endCast={width:800,height:600,getContext:()=>px};
 const cast=list.map((m,i)=>({r:16,seat:i,sulk:!m.won,honour:m.won,tag:m.tag||'',color:'#fff',place:spots[i]}));
 const c={$:id=>nodes[id],honoursCast:cast,honoursStart:0,honoursFrame:0,performance:{now:()=>t},quietHall:()=>quiet,G:{},CKPodium:{...P,cloud:(...v)=>{log.push({what:'cloud',x:v[1],y:v[2]})}},liveCast:()=>false,CKArmour:{},CKCollectionArt:{bend(){},calm:()=>false},combatBeat:0,sulkCloud:{},carpetShadow(){},KV:1,ctx:null,
  drawKnight:e=>log.push({what:'knight',seat:e.seat,x:Math.round(at.at(-1)[0]),bow:e.bowRespect||0,glance:e.glance||0}),CKTournamentArt:{marker:(...v)=>log.push({what:'tag',text:v[3],x:at.at(-1)[0]})},stageNames:(px,cast,xs)=>{if(cast.length>1)log.push({what:'names',xs:[...xs]})}};
 vm.createContext(c);vm.runInContext(between('function drawHonours(','\nfunction drawCollectionPodiums'),c);c.drawHonours();return {log,spots};
}
test('the loser hangs their head under a cloud of their own, with their name at their feet',()=>{
 const {log,spots}=drawStage([{won:true},{won:false,tag:'YOU'}]),of=w=>log.filter(e=>e.what===w);
 a.deepEqual(of('knight').map(k=>k.x).sort((x,y)=>x-y),spots.map(s=>s.x).sort((x,y)=>x-y),'everybody in their own place');
 const [winner,loser]=[0,1].map(i=>of('knight').find(k=>k.seat===i));a.ok(loser.bow>.6,'head down');a.equal(winner.bow,0);
 a.equal(of('cloud').length,1);a.ok(Math.abs(of('cloud')[0].x-spots[1].x)<1);a.ok(of('cloud')[0].y<spots[1].y-spots[1].size*70,'over the head');
 a.deepEqual(of('tag').map(t=>[t.text,t.x]),[['YOU',spots[1].x]]);
 a.equal(drawStage([{won:true}]).log.filter(e=>e.what!=='knight').length,0,'no cloud and no arrow for a win');
 // Names go under the boots only when nobody wears an arrow, so the two never collide.
 a.equal(of('names').length,0);const pair=drawStage([{won:true},{won:true}]);a.deepEqual(pair.log.filter(e=>e.what==='names')[0].xs,pair.spots.map(s=>s.x));
});
test('with four sulking friends every name is drawn on top of every knight',()=>{
 const {log}=drawStage([{won:true},...['P1','P2','P3','P4'].map(tag=>({won:false,tag}))]);
 a.equal(log.filter(e=>e.what==='tag').length,4);a.ok(log.findIndex(e=>e.what==='tag')>log.findLastIndex(e=>e.what==='knight'),'a shield must not hide a name');
});

// Which rules a screen of this size really gets, in the order the page loads them.
function rulesAt(css,w,h){
 const out=[],ask=q=>q.split(',').some(p=>p.split(' and ').every(c=>{const m=c.match(/(min|max)-(width|height): ?([\d.]+)px/),o=c.match(/orientation: ?(\w+)/);return m?(m[1]==='min'?(m[2]==='width'?w:h)>=+m[3]:(m[2]==='width'?w:h)<=+m[3]):o?(o[1]==='landscape')===(w>h):false}));
 const walk=s=>{for(let i=0;i<s.length;){const open=s.indexOf('{',i);if(open<0)return;let n=1,j=open+1;while(n&&j<s.length){if(s[j]==='{')n++;if(s[j]==='}')n--;j++}
  const head=s.slice(i,open).trim(),body=s.slice(open+1,j-1);if(head.startsWith('@media')){if(ask(head.slice(6)))walk(body)}else if(!head.startsWith('@'))out.push([head,body]);i=j}};
 walk(css.replace(/\/\*[^]*?\*\//g,''));return out;
}
const STYLES=[...page.matchAll(/<style[^>]*>([^]*?)<\/style>|<link rel="stylesheet" href="(game\/[^"]+)">/g)].map(m=>m[1]??read(m[2])).join('\n');
const styled=(w,h)=>{const rules=rulesAt(STYLES,w,h);return (who,what)=>{let v;for(const [head,body] of rules)if(head.split(/,(?![^(]*\))/).some(s=>s.trim()===who))for(const d of body.split(';')){const i=d.indexOf(':');if(i>0&&d.slice(0,i).trim()===what)v=d.slice(i+1).trim()}return v}};
test('a phone shows the modes and arenas in rows, with each picture beside its name',()=>{
 const across=v=>+(v?.match(/^repeat\((\d+),/)||[0,1])[1];
 for(const [w,h,modes,arenas] of [[844,390,4,7],[932,430,4,7],[568,320,4,3],[390,844,2,3],[360,640,2,3]]){
  const get=styled(w,h),say=w+' x '+h;
  a.equal(across(get('#setup #modeCards','grid-template-columns')),modes,say+' modes');a.equal(across(get('#setup #arenaCards','grid-template-columns')),arenas,say+' arenas');
  a.equal(get('#setup #modeCards .card','display'),'grid',say);a.match(get('#setup #modeCards .card','grid-template-columns')||'',/^minmax\(0,min\(46%,86px\)\) minmax\(min-content,1fr\)$/,say+' picture beside the name, and the name keeps the room it needs');
  a.equal(get('#setup #modeCards .card','min-height'),'50px',say+' eight modes have to fit above the arenas');
 }
});
test('Large text on a small phone puts each mode under its picture, where the name has the whole width',()=>{
 for(const [w,h] of [[533,320],[568,320],[667,331],[667,375]]){
  const get=styled(w,h),card='body[data-text=large] #setup #modeCards .card',say=w+' x '+h;
  a.equal(get(card,'grid-template-columns'),'minmax(0,1fr)',say+' one above the other');a.equal(get(card,'justify-items'),'center',say);a.equal(get(card,'text-align'),'center',say);
  a.ok(parseFloat(get(card+' canvas.icon','width'))<=66,say+' and the picture leaves room for the name');
 }
 for(const [w,h] of [[844,390],[1280,720]])a.equal(styled(w,h)('body[data-text=large] #setup #modeCards .card','grid-template-columns'),undefined,'a wider screen keeps them side by side');
});
test('the tip after a lost chapter can be seen on every phone',()=>{
 const tip='#campaignResult .campaign-panel[data-lost=true]>.note';
 for(const [w,h] of [[533,320],[568,320],[667,331],[667,375],[740,360],[844,390],[932,430],[390,844],[1280,720]]){
  const get=styled(w,h),say=w+' x '+h;a.equal(get(tip,'display'),'block',say);
  for(const [what,off] of [['visibility','hidden'],['opacity','0'],['height','0'],['max-height','0'],['font-size','0']])a.notEqual(get(tip,what),off,say+' '+what);
  a.ok(parseFloat(get(tip,'font-size'))>=14,say);
 }
});

// The mode pictures, painted onto canvases that only write down what was asked.
function painter({silk=true,joinery=true,live=true,pending=false}={}){
 const made=[],shown=[],seen=[],art=loaded=>({complete:loaded,on:[],addEventListener(k,f){if(k==='load')this.on.push(f)},arrive(){this.complete=true;for(const f of this.on.splice(0))f()}});
 const canvas=()=>{const c={width:0,height:0,dataset:{},className:'',from:[]};c.getContext=()=>({save(){},restore(){},translate(){},scale(){},clearRect(){c.from.length=0},setTransform(...m){c.at=m},drawImage(img,x,y,w,h){c.from.push([img,w,h])}});made.push(c);return c};
 const c={document:{createElement:canvas,querySelectorAll:()=>shown},ctx:null,TOM:'#f00',silk:art(silk),joinery:art(joinery),portraitPending:pending,liveCast:()=>live,mkKnight:o=>o,stageCast(){},carpetShadow(){},drawKnight:e=>seen.push([e,c.ctx.at?.()]),drawFlag(){},drawPie(){},drawGate(){},heart(){},fuseSpark(){}};
 vm.createContext(c);vm.runInContext(between('const modeIcons={};','\n// Repaint any card')+between('function copyCanvas(','\nfunction modeLine('),c);return {c,made,shown,seen};
}
const SCENES=[...between('function modeIcon(','\nfunction repaintModes').matchAll(/k==='(\w+)'/g)].map(m=>m[1]);
test('a mode picture is painted large and halved down to the size it is shown at',()=>{
 for(const wide of [125,193,320,375]){
  const {c,made}=painter(),out=c.modeIcon('ffa',wide),steps=[];a.equal(out.width,wide);
  let from=out.from[0][0];while(from){steps.push(from.width);from=from.from[0]?.[0]}
  const large=steps.at(-1);a.ok(large>=900,wide+' was painted at '+large);
  for(let i=1;i<steps.length;i++)a.equal(steps[i],steps[i-1]*2,'one half at a time, or pixels are skipped');
  a.ok(made.every(m=>m.width<=2000),'and never so large that a phone runs out of room');
 }
});
test('nobody in a mode picture has their plume cut off',()=>{
 a.equal(SCENES.length,8);const code=between('function modeIcon(','\nfunction repaintModes');
 for(const k of SCENES){
  const line=code.slice(code.indexOf("k==='"+k+"'")),scene=line.slice(0,line.indexOf(' else if(')>0?line.indexOf(' else if('):line.indexOf(' try{')),puts=[...scene.matchAll(/put\(\{(.*?)\},(\d+),(\d+)(?:,([\d.]+))?\)/g)];a.ok(puts.length,k);
  for(const [,who,x,y,size='.9'] of puts){if(/chick:true/.test(who))continue;a.ok(+y+12-size*66>=2,k+' plume at '+(+y+12-size*66).toFixed(1));a.ok(+x-size*24>0&&+x+size*24<160,k+' sideways')}
 }
});
test('pies, flags and gates that load late are painted onto cards already up',()=>{
 const {c,shown}=painter({silk:false}),first=c.modeIcon('flags');shown.push(first);
 a.equal(Object.keys(vm.runInContext('modeIcons',c)).length,0,'an unfinished picture is not kept');const old=first.from[0][0];
 c.silk.arrive();a.notEqual(first.from[0][0],old,'painted again in place, on the same card');a.equal(shown[0],first);a.equal(first.from.length,1,'and not on top of the old one');
 a.equal(Object.keys(vm.runInContext('modeIcons',c)).join(),'flags','now it is worth keeping');
 // The gates are in a picture of their own, and it can be the late one.
 const gates=painter({joinery:false}),race=gates.c.modeIcon('race');gates.shown.push(race);const bare=race.from[0][0];
 a.equal(Object.keys(vm.runInContext('modeIcons',gates.c)).length,0);gates.c.joinery.arrive();a.notEqual(race.from[0][0],bare,'the race card gets its gate');a.equal(race.from.length,1);
 a.equal(Object.keys(vm.runInContext('modeIcons',gates.c)).join(),'race');
 // Without the live armour the cards wait for the drawn knights instead.
 const slow=painter({live:false,pending:true});slow.c.modeIcon('ffa');a.equal(Object.keys(vm.runInContext('modeIcons',slow.c)).length,0);
 a.match(page,/portraitPending=false;if\(!liveCast\(\)\)repaintModes\(\)/);
});
test('Films fits the smallest phone held sideways, with nothing to scroll',()=>{
 const px=(v,all,big=1)=>+Function('min','max','return '+v.replace(/calc/g,'').replace(/var\(--big,1\)/g,big).replace(/100vh/g,all).replace(/([\d.]+)vh/g,(m,n)=>n/100*all).replace(/100%/g,'9999').replace(/([\d.]+)px/g,'$1'))(Math.min,Math.max);
 for(const [w,h,big] of [[480,320],[533,320],[568,320],[599,337],[600,320],[640,320],[667,331],[640,360],[667,375],[740,360],[600,320,1.2],[667,331,1.2],[740,360,1.2],[844,390,1.2]]){
  const get=styled(w,h),say=w+' x '+h+(big?' large':''),side=/^1\/2\//.test(get('.ck-reel header','grid-area')||'');
  // Either the scenes go down the side, or all five share one line.
  a.equal(side,w<600,say);a.equal(get('.ck-reel header','flex-wrap'),'nowrap',say);if(side)a.equal(get('.ck-reel header','flex-direction'),'column',say);
  const film=Math.max(px(get('#cinemaFrame','width'),h,big),px(get('#cinemaFrame','min-width'),h))/1.778,button=px(get('.ck-reel .btn','min-height'),h),gap=parseFloat(get('.ck-reel','gap')),pad=parseFloat(get('.ck-reel','padding')),line=side?px(get('#cinemaLine','height'),h):16*1.6-8;
  // 24 is the margin every overlay keeps, and 2 the edge of the panel.
  const tall=24+(big||1)*(2+pad*2+film+gap+line+gap+button+(side?0:button+gap));a.ok(tall<=h,say+' needs '+tall.toFixed(1));
  // Pause turns into the wider Replay when a film ends, and Back must not drop to a row of its own below the screen.
  if(side){a.equal(get('.ck-reel footer','flex-wrap'),'nowrap',say);a.ok(parseFloat(get('#cinemaSeek','min-width'))<=30,say+' the slider gives way first');}
  if(side){a.ok(film*1.778>=270,say+' and the film is not made small to do it');a.ok(button*5+6*4<=film+gap+line+gap+button,say+' five scenes fit beside it');a.ok(line>=2*15*1.2,'the longest lines take two rows')}
 }
});
