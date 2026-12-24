'use strict';
// The sticker card, the two ledger pages, the pictures, and the places in the page that call them.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const F=require('../game/finds.js'),P=require('../game/progression.js'),C=require('../game/collection.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replaceAll('\r',''),page=read('index.html'),css=read('game/finds.css');
const part=(from,to)=>{const at=page.indexOf(from);a.ok(at>=0,'missing '+from);const end=page.indexOf(to,at);a.ok(end>at,'missing '+to);return page.slice(at,end)};

// Just enough of a page, and a canvas that writes down what was drawn on it.
function dom(){
 const doc={activeElement:null,made:0};
 class Node{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.parent=null;this.dataset={};this.attrs={};this.words='';this.hidden=false;this.style={setProperty(){}};this.className='';this.log=[];const me=this;
   this.classList={add:n=>{me.className=(me.className+' '+n).trim()},contains:n=>me.className.split(' ').includes(n)}}
  put(list,at=this.children.length){for(const n of list){const k=typeof n==='string'?Object.assign(new Node('#text'),{words:n}):n;k.remove();k.parent=this;this.children.splice(at++,0,k)}}
  append(...l){this.put(l)} prepend(...l){this.put(l,0)} after(...l){this.parent.put(l,this.parent.children.indexOf(this)+1)}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(k=>k!==this);this.parent=null}
  replaceChildren(...l){for(const k of this.children)k.parent=null;this.children=[];this.put(l)}
  set textContent(t){this.children=[];this.words=String(t)} get textContent(){return this.words+this.children.map(k=>k.textContent).join('')}
  setAttribute(k,v){this.attrs[k]=v} getAttribute(k){return this.attrs[k]??null}
  all(){return this.children.flatMap(k=>[k,...k.all()])}
  is(q){const [,tag,cls,at]=q.match(/^(\w*)(?:\.([\w-]+))?(\[aria-pressed=true\])?$/);return (!tag||this.tagName===tag.toUpperCase())&&(!cls||this.classList.contains(cls))&&(!at||this.attrs['aria-pressed']==='true')}
  querySelectorAll(q){const steps=q.split(' ');return this.all().filter(n=>{if(!n.is(steps.at(-1)))return false;let up=n.parent;for(const s of steps.slice(0,-1).reverse()){while(up&&!up.is(s))up=up.parent;if(!up)return false;up=up.parent}return true})}
  querySelector(q){return this.querySelectorAll(q)[0]||null}
  focus(){doc.activeElement=this} click(){this.onclick()}
  getContext(){const me=this;return this.ctx||=new Proxy({},{get:(t,k)=>typeof k!=='string'?undefined:k in t?t[k]:(...l)=>{me.log.push([k,...l.map(x=>x instanceof Node?'canvas':x?.d||x)])},set:(t,k,v)=>{t[k]=v;me.log.push([k,v]);return true}})}
 }
 const ids={};doc.createElement=t=>{const n=new Node(t);if(t==='canvas')(doc.canvases||=[]).push(n);return n};doc.getElementById=id=>ids[id]||=new Node('div');return doc;
}
function load(o={}){
 const document=dom(),root={document,CKFinds:F,console:{error:e=>{throw e}},Path2D:class{constructor(d){this.d=d}},Math};root.globalThis=root;vm.createContext(root);
 for(const f of ['finds-art','finds-ui'])vm.runInContext(read('game/'+f+'.js'),root,{filename:f});
 const box={},w={root,document,$:document.getElementById,state:F.normalize(o.state),coins:o.coins||0,prog:P.normalize({earned:o.coins||0}),heard:[],worn:[],focused:0,box,storage:{getItem:k=>box[k]??null,setItem(k,v){if(o.full)throw Error('full');box[k]=v}},g:null};
 w.ui=root.CKFindsUI.mount({get:()=>w.state,set:s=>{const k=F.keep(w.storage,s);w.state=k.state;return k.saved},game:()=>w.g,mine:()=>w.g.ents.filter(e=>e.human),sofa:()=>w.g?.ents.filter(e=>e.human).length>1,coins:()=>w.prog.earned,dry:()=>!P.next(w.prog),still:()=>!!o.still,focus:()=>{w.focused++},
  tip:(id,coins)=>{const r=F.tip(P,w.prog,id,coins);if(r.applied)w.prog=r.progress;return r},prizeName:x=>x.join(' '),seat:e=>e.human,wear:(n,l)=>w.worn.push([n,l.id]),wearing:l=>w.worn.some(x=>x[1]===l.id),sfx:s=>w.heard.push(s)});
 w.$('endFinds').hidden=true;w.$('endReward').hidden=true;return w;
}
const kd=(byId,victimId,src='sword',o={})=>({t:0,byId,victimId,self:byId===victimId,src,sky:false,...o});
const knight=(id,human=0,o={})=>({id,human,name:human?['Sam','Priya','Jo','Lee'][human-1]:'Bot '+id,score:0,deaths:0,...o});
const game=(id,o={})=>({roundId:id,mode:'none',ents:[knight(0,1),...[1,2,3,4,5,6,7].map(i=>knight(i))],deeds:[],...o});
const play=(w,g)=>{w.g=g;w.ui.round();return w.$('endFinds')};
const sticker=l=>l.querySelectorAll('.find').map(n=>n.querySelector('b').textContent);

test('a sticker lands on the results with its joke, and one press puts the clothes on',()=>{
 const w=load({state:{got:{'went-floor':{n:1},'went-wall':{n:1}}}}),box=play(w,game('a',{deeds:[kd(1,0,'lava')]}));
 a.equal(box.hidden,false);a.deepEqual(sticker(box),['Slightly Overdone']);a.match(box.textContent,/New in the book.*Crisp outside\. Cross inside\./);a.match(box.textContent,/New plume colourBeetroot is yours\./);a.deepEqual(w.heard,['unlock']);
 const wear=box.querySelectorAll('button');a.deepEqual(wear.map(b=>b.textContent),['Wear it']);wear[0].click();
 a.deepEqual(w.worn,[[1,'beetroot']]);a.match(box.textContent,/Suits you\./);a.equal(box.querySelectorAll('button').length,0);a.equal(w.focused,1,'the focus goes home');
});
test('nothing happens after practice, Story, a demo, the first fight, or a night nobody held, and never twice for one round',()=>{
 for(const odd of [{practice:{}},{campaign:{}},{demo:true},{firstFight:{}},{horde:{night:true,completed:15,oven:{hp:9},picks:{}}}]){
  const w=load(),box=play(w,game('a',{deeds:[kd(1,0,'pit')],...odd}));a.equal(box.hidden,true,Object.keys(odd)[0]);a.deepEqual(w.state.got,{});
 }
 const w=load();play(w,game('a',{deeds:[kd(1,0,'pit')]}));const again=play(w,game('a',{deeds:[kd(1,0,'lava')]}));a.equal(again.hidden,true);a.deepEqual(Object.keys(w.state.got),['went-floor']);
});
test('the Long Night carries on under a new number and counts only the new hens',()=>{
 const w=load(),g=game('h1',{horde:{phase:'won',completed:15,oven:{hp:20},picks:{}}});g.ents[0].score=80;play(w,g);a.equal(w.state.hens,80);
 g.roundId='h2';g.horde.night=true;g.horde.completed=17;g.ents[0].score=95;play(w,g);a.equal(w.state.hens,95);
});
test('an oven that got very low is remembered for that watch only',()=>{
 const w=load({state:{got:{'oven-pilot':{n:1}}}}),h=(id,hp)=>({roundId:id,horde:{phase:'lost',completed:4,oven:{hp},picks:{}}});
 // The night goes on in the same kitchen under a new round, so the mark names the watch it belongs to.
 const g=game('old',h('old',2));w.ui.held(g);Object.assign(g,{roundId:'new'});g.horde.oven.hp=0;play(w,g);a.ok(!w.state.got['oven-fine']);
 const g2=game('h2',h('h2',5));w.ui.held(g2);g2.horde.oven.hp=0;play(w,g2);a.ok(w.state.got['oven-fine']);
});
test('a guest whose machine has no list of knockouts still gets a House Special',()=>{
 const w=load(),g=game('a',{mode:'ffa'});delete g.deeds;g.ents[0].score=9;a.deepEqual(sticker(play(w,g)),['Eight Is Plenty']);
});
test('the card never shows two next lines, and never takes the focus when it arrives',()=>{
 const w=load({state:{got:{'went-floor':{n:1},'went-wall':{n:1}}}}),box=play(w,game('a'));a.match(box.textContent,/^Nearly there: 1 more sticker on How You Went: Beetroot$/);a.ok(box.querySelector('.nearly'));
 a.match(css,/#endPrizes:has\(#nextUnlock:not\(\[hidden\]\)\) \.nearly,#endPrizes:has\(\.collectionReward button\) \.nearly\{display:none\}/);
 const next=play(w,game('b',{deeds:[kd(1,0,'lava')]}));a.equal(next.querySelector('.nearly'),null,'a sticker needs no second line');
 a.equal(w.document.activeElement,null);a.equal(w.focused,0);
 a.match(part('function focusScreen(','\n'),/el\.id==='end'&&\(.*closest\('\.podiumActions'\)/,'the results still open on their own buttons');
});
test('the first costume asks its question alone, and the clothes wait',()=>{
 a.match(css,/:has\(\.collectionReward button\) \.find-look \.wear\{display:none\}/);a.match(css,/:has\(\.collectionReward button\) \.find-look \.waits\{display:block\}/);
 const w=load({state:{got:{'went-floor':{n:1},'went-wall':{n:1}}}});a.equal(play(w,game('a',{deeds:[kd(1,0,'lava')]})).querySelector('.waits').textContent,'It is in the Wardrobe.');
});
test('on a sofa it says who, and everybody gets a button of their own, four at most',()=>{
 const w=load({state:{got:{'went-floor':{n:1},'went-wall':{n:1}}}}),g=game('a',{deeds:[kd(5,1,'lava')]});g.ents=[1,2,3,4].map((h,i)=>knight(i,h)).concat([4,5,6,7].map(i=>knight(i)));
 const box=play(w,g);a.match(box.textContent,/Found by Priya/);a.deepEqual(box.querySelectorAll('button').map(b=>b.textContent),['Sam','Priya','Jo','Lee'].map(n=>n+': wear\u00a0it'));
 box.querySelectorAll('button')[2].click();a.deepEqual(w.worn,[[3,'beetroot']]);a.equal(box.querySelectorAll('button').length,3);a.match(box.textContent,/Suits you, Jo\./);
});
test('one fanfare is enough when the coins have already played it',()=>{
 const w=load();w.$('endReward').hidden=false;w.$('endReward').textContent='+9 Custard Coins · Tier 1 of 18 · Unlocked Stripes cape';play(w,game('a',{deeds:[kd(1,0,'pit')]}));a.deepEqual(w.heard,[]);
});
test('coins that only save at the second try still open the shelf on the same card',()=>{
 const w=load({coins:500}),g=game('h',{horde:{phase:'won',completed:4,oven:{hp:20},picks:{}}});play(w,g);w.prog.earned=640;w.ui.late();
 a.match(w.$('endFinds').textContent,/The Very Small Bow is yours\.And 2 more in the Wardrobe\./);a.deepEqual(sticker(w.$('endFinds')),['Pilot Light']);w.ui.late();a.deepEqual(w.state.kept.length,3);
});
test('a Cup shows the same card on its own screen, once however often it is drawn',()=>{
 const w=load(),panel=w.document.createElement('div');play(w,game('a',{deeds:[kd(1,0,'pit')]}));w.ui.again(panel);w.ui.again(panel);a.equal(panel.querySelectorAll('.finds-card').length,1);a.deepEqual(sticker(panel),['The Floor Stopped']);
 const quiet=w.document.createElement('div');play(w,game('b'));w.ui.again(quiet);a.equal(quiet.children.length,0);
 a.match(part('function showCup(','\nfunction syncCup('),/findsUI\.again\(\$\('cupPrizes'\)\)/);
});
test('Story pays once, and its result shows one card, under the button that carries on',()=>{
 const w=load(),r={id:'banquet',receipt:'r1',won:true},save={results:{banquet:{spoons:[true,true,false],attempts:1}}};w.ui.story(r,save);a.equal(w.prog.earned,30);a.equal(w.prog.matches,0);
 const panel=w.document.createElement('div'),go=w.document.createElement('button');panel.append(w.document.createElement('p'),go);w.ui.storyCard(panel);w.ui.storyCard(panel);
 a.equal(panel.querySelectorAll('.finds-card').length,1);a.equal(panel.children[2].className.split(' ')[0],'finds-card');a.match(panel.textContent,/\+30 Custard Coins · Unlocked cape stripes.*Out the Back Way/);
 w.ui.story(r,save);a.equal(w.prog.earned,30,'the same receipt pays nothing');w.ui.storyCard(panel);a.equal(panel.querySelectorAll('.finds-card').length,0,'and says nothing');
});
test('a sticker says it only counts if you host exactly when a guest could never earn it',()=>{
 const F=require('../game/finds.js'),page=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').replaceAll('\r','');
 // What a guest's page writes down when a knockout arrives, by the page's own words.
 const got=page.match(/if\(a\[33\]\) e\.lastKO=[^\n]*?;( if\(a\[6\]&&!wasDead&&!G\.replay&&e\.lastKO\)noteBonk\([^\n]*?\}\);)/),from=page.indexOf('function noteBonk(');a.ok(got);
 const note=page.slice(from,page.indexOf(' if(!BONK)return;',from))+'}',G={clock:0,ents:Array.from({length:8},(_,id)=>({id,name:'K'+id}))};
 const guest=new Function('G',note+'return(e,a,wasDead)=>{'+got[0]+'}')(G);
 const srcs=['pit','lava','chickens','peck','bees','meteor','sword','bow','bomb','pie','spike'],roll=(n=>()=>(n=n*48271%2147483647)/2147483647)(77),pick=n=>Math.floor(roll()*n),host=new Set(),away=new Set();
 for(let i=0;i<4000;i++){
  const few=1+pick(3),deeds=Array.from({length:2+pick(26)},(_,k)=>{const self=roll()<.1,victimId=pick(2)?0:pick(8),by=self?victimId:pick(few+1)?0:pick(8);return {t:k*(roll()<.3?.1:1.5),byId:self||by===victimId?-1:by,victimId,self:self||by===victimId,src:srcs[pick(srcs.length)],sky:roll()<.4}});
  G.deeds=[];for(const d of deeds){G.clock=d.t;const row=[];row[6]=1;row[33]=[d.self?'bonked themselves':'was bonked',d.src,d.byId<0?null:'K'+d.byId];guest(G.ents[d.victimId],row,false);}
  a.equal(G.deeds.length,deeds.length);
  const earn=(l,out)=>{let s=null;for(let n=0;n<22;n++){const r=F.round(s,{id:'r'+n,kind:'arena',mode:'ffa',others:7,deeds:l,mine:[{id:0,name:'You',score:0}]});s=r.state;if(!r.stickers.length)break}for(const id of Object.keys(s.got))if(/^(went|did)-/.test(id))out.add(id)};
  earn(deeds,host);earn(G.deeds,away);
 }
 const all=F.STICKERS.filter(x=>x.page==='went'||x.page==='did').map(x=>x.id).filter(id=>host.has(id));a.ok(all.length>=14,'tried '+all.length);
 const never=all.filter(id=>!away.has(id)).sort();a.deepEqual(never,['did-traffic','went-wall']);
 const w=load({state:{got:{},fresh:[],kept:[]},coins:0});w.ui.page();const book=w.$('findsBook'),said=[];
 book.querySelectorAll('.finds-tabs button').forEach(b=>{b.click();for(const li of book.querySelectorAll('.finds-grid li'))if(/only counts if you host/.test(li.textContent))said.push(li.textContent)});
 a.equal(said.length,never.length);for(const id of never)a.ok(said.some(t=>t.includes(F.STICKERS.find(x=>x.id===id).nudge)),id);
 a.doesNotMatch(book.textContent,/\bPC\b/);
});
test('the ledger: found ones with their joke, the rest a nudge and no name, prizes, and what is next',()=>{
 const w=load({state:{got:{'went-floor':{n:3},'went-wall':{n:1},'went-stung':{n:1}},fresh:['went-stung'],kept:['beetroot']},coins:100});w.ui.page();
 const book=w.$('findsBook'),text=book.textContent;a.match(text,/3 of 44/);a.match(text,/The Floor StoppedThere was a floor[^×]*×3/);a.match(text,/Warm\. Warmer\./);a.doesNotMatch(text,/Slightly Overdone|Crisp outside/);
 a.equal(book.querySelectorAll('.finds-tabs button').length,5);a.equal(book.querySelectorAll('.new').length,1);a.equal(book.querySelector('.finds-tabs [aria-pressed=true]').dataset.page,'went');
 a.doesNotMatch(text,/\bPC\b/);a.match(text,/Any 6: The Dropped Scone/);
 book.querySelectorAll('.finds-prizes button')[0].click();a.deepEqual(w.worn,[[1,'beetroot']]);a.match(book.textContent,/Wearing it/);
 a.match(w.$('findsNext').textContent,/Coming up.*The shelf.*It opens at 450 Custard Coins, or sooner\. 350 to go\./);
 a.deepEqual(w.state.fresh,[]);w.ui.page();a.equal(book.querySelectorAll('.new').length,0,'read once, no dot next time');
 book.querySelectorAll('.finds-tabs button')[3].click();a.match(book.textContent,/Three waves will do\./);
});
test('the shelf after the old prizes, and buns when even that is empty',()=>{
 const w=load({coins:640});w.ui.page();const right=w.$('findsNext');a.match(right.textContent,/Gooseberry, a plume colour, in 50 coins\./);a.equal(right.querySelectorAll('.finds-shelf li').length,12);a.equal(right.querySelectorAll('.mine').length,3);
 w.prog.earned=1870;w.ui.page();a.match(right.textContent,/Buns baked in your honour: 7\./);a.equal(right.querySelector('.finds-buns').children.length,7);
 w.prog.earned=9e6;w.ui.page();a.equal(right.querySelector('.finds-buns').children.length,24);
});
test('an old save opens the book with what it had already earned, and is told once',()=>{
 const w=load({coins:1000}),save={results:{banquet:{spoons:[true,true,true],attempts:4}}};w.ui.catchUp(save);const el=w.$('plateGoal');w.ui.plate(el);a.equal(el.textContent,'New in the King’s Ledger: 2 stickers and 9 prizes');
 w.ui.page();a.match(w.$('findsBook').textContent,/Found down the back of the sofa: 2 stickers and 9 prizes from before there was a book\./);w.ui.page();a.doesNotMatch(w.$('findsBook').textContent,/sofa/);
 a.equal(w.prog.earned,1000,'and is not paid for it');w.ui.catchUp(save);w.ui.plate(el);a.doesNotMatch(el.textContent,/New in/);
});
test('the front page has a line only when something is at least half way',()=>{
 const el={hidden:false,textContent:''},w=load({state:{got:{'went-floor':{n:1}}}});w.ui.plate(el);a.equal(el.hidden,true);
 play(w,game('a',{deeds:[kd(1,0,'lava')]}));w.ui.plate(el);a.equal(el.hidden,false);a.equal(el.textContent,'1 more sticker on How You Went: Beetroot');
});
test('with storage that is full, a round still ends and the card still shows',()=>{
 const w=load({full:true}),box=play(w,game('a',{deeds:[kd(1,0,'pit')]}));a.deepEqual(sticker(box),['The Floor Stopped']);w.ui.page();w.ui.catchUp({results:{}});a.deepEqual(sticker(play(w,game('b',{deeds:[kd(1,0,'lava')]}))),['Slightly Overdone']);
});

// The shipped wardrobe rules, run on their own.
function wardrobe(kept=[]){
 const c={CKFinds:F,FINDS:F.normalize({kept}),CKCollection:C,COLLECTION:C.normalize(),PROG:P.normalize(),CKProgress:P,isTeams:m=>['teams','heist','flags'].includes(m),CUST:'#FFD23F',PINK:'#FF8FB1'};vm.createContext(c);
 vm.runInContext([...['const HELMS=','const FFA_COLS=','const CAPES=','const EXTRA_COLS=','const METALS=','const EMBLEMS=','const TIER_COST=','const DEFAULT_PROFILE=','const tierOf='].map(s=>part(s,'\n')),part('function owned(','\nfunction lockText('),part('function cleanKit(','\n// null: not read yet'),part('function applyKit(',' }\n')+' }'].join('\n').replace(/^const /gm,'var '),c);return c;
}
test('clothes nobody has earned go back to plain here, and are kept when they arrive from another PC',()=>{
 const k={helm:'great',pose:'teapot',tuft:'#8E2A5B',color:'#7A3F73'},c=wardrobe(),mine=c.cleanKit(k,true),theirs=c.cleanKit(k);
 a.deepEqual([mine.pose,mine.tuft,mine.color],['plain','match','#FF5A4E']);a.deepEqual([theirs.pose,theirs.tuft,theirs.color],['teapot','#8E2A5B','#7A3F73']);
 const rich=wardrobe(['teapot','beetroot','damson']).cleanKit(k,true);a.deepEqual([rich.pose,rich.tuft,rich.color],['teapot','#8E2A5B','#7A3F73']);
 a.deepEqual([c.cleanKit({pose:'nonsense',tuft:'<b>'}).pose,c.cleanKit({pose:'nonsense',tuft:'<b>'}).tuft],['plain','match']);
});
test('the page lists the same clothes as the book, and only those',()=>{
 const c=wardrobe(),by=k=>Object.values(F.LOOKS).filter(l=>l[0]===k).map(l=>l[1]).sort();
 a.deepEqual([...c.TUFTS].filter(x=>x!=='match').sort(),by('tuft'));a.deepEqual([...c.POSES].filter(x=>!['plain','steveStrut'].includes(x)).sort(),by('pose'));for(const v of by('color'))a.ok(c.EXTRA_COLS.includes(v),v);
});
test('in a team match a plume keeps the side’s colour, whatever the outfit says',()=>{
 const c=wardrobe(),k={tuft:'#8E2A5B'};for(const m of ['teams','heist','flags']){const e={color:'#f00'};c.applyKit(e,k,[e],m);a.equal(e.tuft,null,m)}
 const e={color:'#f00'};c.applyKit(e,k,[e],'ffa');a.equal(e.tuft,'#8E2A5B');c.applyKit(e,{},[e],'ffa');a.equal(e.tuft,null);
});
test('backups: one from before still loads, one with the book joins it and never shrinks it, and a plume travels',()=>{
 const store=o=>({box:o,getItem:k=>o[k]??null,setItem(k,v){o[k]=v}}),outfit={house:'custardia',helm:'great',plume:'feather',metal:'steel',emblem:'star',color:'#7A3F73',cape:'plain',blade:'steel',chick:'hen',pose:'teapot',visor:'closed',tuft:'#8E2A5B'};
 const before=store({'ck-progress':JSON.stringify(P.normalize({earned:90}))}),file=C.exportBackup(before),now=store({[F.KEY]:JSON.stringify(F.normalize({got:{'went-floor':{n:4}},kept:['bow'],hens:9}))});
 C.importBackup(now,file);a.equal(F.read(now).got['went-floor'].n,4);
 const other=store({[F.KEY]:JSON.stringify(F.normalize({got:{'went-floor':{n:1},'did-step':{n:1}},kept:['teapot','beetroot']})),'ck-profile':JSON.stringify(outfit)});
 C.importBackup(now,C.exportBackup(other));const s=F.read(now);a.equal(s.got['went-floor'].n,4);a.ok(s.got['did-step']);a.deepEqual(s.kept,['bow','teapot','beetroot']);a.equal(s.hens,9);a.equal(JSON.parse(now.box['ck-profile']).tuft,'#8E2A5B');
 a.throws(()=>C.importBackup(now,JSON.stringify({format:'custard-knights-wardrobe',version:1,saves:{[F.KEY]:{v:9}}})),/sticker book/);
});
test('every sticker has a picture, none is blank, no two are alike, and every look has one too',()=>{
 const w=load(),A=w.root.CKFindsArt,seen=new Map();a.deepEqual(Object.keys(A.PICTURES).sort(),F.STICKERS.map(s=>s.id).sort());
 const drawn=make=>{w.document.canvases=[];make();const art=w.document.canvases.find(v=>v.log.some(l=>l[0]==='fill'||l[0]==='stroke'));return art?art.log:[]};
 for(const s of F.STICKERS){const log=drawn(()=>A.sticker(s.id,84)),ink=log.filter(l=>l[0]==='fill'||l[0]==='stroke').length,key=JSON.stringify(log);a.ok(ink>=10,s.id+' is nearly blank');a.ok(!seen.has(key),s.id+' looks like '+seen.get(key));seen.set(key,s.id)}
 for(const [id,[kind,value]] of Object.entries(F.LOOKS)){const key=JSON.stringify(drawn(()=>A.look(kind,value,44)));a.ok(key.length>200&&!seen.has(key),id);seen.set(key,id)}
 const one=A.sticker('went-floor',56),two=A.sticker('went-floor',56);a.notEqual(one,two,'two places can show the same sticker');a.equal(one.width,112);a.ok(A.sticker('went-floor',56,{bare:true}).width);a.ok(A.bun(26).width);
});
test('the page loads the book in order and calls it where it should',()=>{
 const at=s=>{const i=page.indexOf(s);a.ok(i>0,s);return i};a.ok(at('game/pantry-art.js')<at('game/finds-art.js'));a.ok(at('game/finds.js')<at('game/finds-ui.js'));a.ok(at('game/finds.css'));
 a.match(part('function endMatch(','\n// Wave 15 is a full win'),/writeLedger\(roster\);findsUI\.round\(\);/);
 a.match(part('function openLedger(','\n}'),/CKCookbook\.page\(\);findsUI\.page\(\);/);
 // Nothing may ask for the book before it is made: the page would stop loading.
 const made=at('const findsUI=');for(const m of page.slice(0,made).matchAll(/^(?:refreshHome|refreshPlate|openLedger)\(/gm))a.fail('called too early: '+m[0]);
});
test('after a round, arrow keys and pads find Wear it from any button, and never skip it',()=>{
 const code=part('function menuNav(','\nfunction menuActivate'),box=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
 // Where a 1280 by 720 screen puts them, then a phone on its side, where the prize is still scrolled behind the bar.
 for(const [name,row,wear,full,bar] of [
  ['1280',box(625,444,591,60),[box(1117,454,88,40)],box(625,325,96,18),[116,486,856].map(x=>box(x,595,360,39))],
  ['four of them',box(625,454,581,128),[636,777,918,1059].map(x=>box(x,518,135,56)),box(625,333,96,18),[116,486,856].map(x=>box(x,645,360,38))],
  ['upright',box(21,531,338,158),[[32,595],[193,595],[32,641],[193,641]].map(([x,y])=>box(x,y,155,40)),box(21,418,97,20),[17,138,259].map(x=>box(x,792,114,36))],
  ['phone',box(347,342,458,52),[box(731,350,66,36)],box(347,246,83,18),[22,291,559].map(x=>box(x,339,263,30))]]){
  const doc={},gift={getBoundingClientRect:()=>row,closest:()=>null},els=[];
  const add=(name,rect,kind)=>els.push({name,kind,parentElement:null,tagName:'BUTTON',getBoundingClientRect:()=>rect,focus(){doc.activeElement=this},scrollIntoView(){},matches:()=>false,closest:q=>q==='.find-look'&&kind==='wear'?gift:q==='.podiumActions'&&kind==='bar'?{}:null});
  add('full',full);wear.forEach((r,i)=>add('wear'+i,r,'wear'));['again','setup','menu'].forEach((n,i)=>add(n,bar[i],'bar'));
  const c={document:doc,visibleScreen:()=>({id:'end'}),menuControls:()=>els,clamp:(v,x,y)=>Math.max(x,Math.min(y,v))};vm.createContext(c);vm.runInContext(code,c);
  const go=(from,...keys)=>{doc.activeElement=els.find(e=>e.name===from);return keys.map(k=>{c.menuNav(...{D:[0,1],U:[0,-1],L:[-1,0],R:[1,0]}[k]);return doc.activeElement.name})};
  for(const from of ['again','setup','menu']){const seen=go(from,...name==='upright'?'UUU':'UU');a.match(seen[0],/^wear/,name+': up from '+from);a.equal(seen.at(-1),'full',name)}
  const back=go('full',...name==='upright'?'DDD':'DD');a.match(back[0],/^wear/,name+': down from the standings');a.match(back.at(-1),/^(again|setup|menu)$/,name);
  a.deepEqual(go('again','R','R','L'),['setup','menu','setup'],name);
  if(name==='upright')a.deepEqual(go('again','U','R','U','L','D'),['wear2','wear3','wear1','wear0','wear2']);
  else if(wear.length>1){a.equal(go('again','U')[0],'wear0');a.equal(go('menu','U')[0],'wear2');a.deepEqual(go('wear0','R','R','R','L'),['wear1','wear2','wear3','wear2'])}
 }
});
test('hens still to beat have a picture of their own, though they bring no clothes',()=>{
 const w=load({state:{hens:140},coins:20});w.ui.page();const rows=w.$('findsNext').querySelectorAll('.finds-near li');
 a.match(rows[0].textContent,/Enough for a Pillow: 140 of 150 hens/);a.equal(rows[0].children[0].tagName,'CANVAS');
});
test('when the old prizes run out the wardrobe names the next one on the shelf',()=>{
 const say=(earned,next)=>{const el={textContent:''},c={PROG:{earned},CKFinds:F,CKProgress:{next:()=>next},TRACK:Array(18),tierOf:()=>18,prizeName:x=>x,$:()=>el};vm.createContext(c);vm.runInContext('{'+part(' const next=CKProgress.next(PROG); $(\'wardProg\')','\n $(\'wardCh\'')+'}',c);return el.textContent};
 a.match(say(460,null),/Everything on the track is yours\. 50 more coins bring The Very Small Bow\.$/);a.match(say(509,null),/ 1 more coin brings /);
 a.match(say(9999,null),/Everything on the track is yours\.$/);a.doesNotMatch(say(20,{coins:5,prize:'Rooster'}),/bring/);
});
// Boots, both hands and the top of the feather of a knight one r wide, moved the way each pose moves them.
test('every victory pose stays on its plinth, and holds one still moment when stillness is asked for',()=>{
 const root={Math};root.globalThis=root;vm.createContext(root);vm.runInContext(read('game/collection-art.js'),root);const A=root.CKCollectionArt,r=10,feet=.7;
 const run=(pose,t,still)=>{let m=[1,0,0,1,0,0];const mul=n=>{m=[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]]},keep=[];
  const c=new Proxy({},{get:(o,k)=>({translate:(x,y)=>mul([1,0,0,1,x,y]),rotate:q=>mul([Math.cos(q),Math.sin(q),-Math.sin(q),Math.cos(q),0,0]),scale:(x,y)=>mul([x,0,0,y,0,0]),transform:(...n)=>mul(n),save:()=>keep.push(m),restore:()=>{m=keep.pop()},createRadialGradient:()=>({addColorStop(){}})})[k]||(()=>{}),set:()=>true});
  a.equal(A.act(c,{pose,id:0},r,t,still,feet),true,pose);return [[0,0],[-1.2,-1.2],[1.2,-1.2],[0,-3.3]].map(([x,y])=>[m[0]*x*r+m[2]*(y+feet)*r+m[4],m[1]*x*r+m[3]*(y+feet)*r+m[5]-feet*r].map(v=>v/r))};
 for(const l of Object.values(F.LOOKS).filter(l=>l[0]==='pose')){
  let moved=0;for(let t=0;t<12;t+=.04)for(const [i,[x,y]] of run(l[1],t,false).entries()){a.ok(Math.abs(x)<2.3,l[1]+' reaches sideways to '+x);a.ok(y<.8,l[1]+' goes through the floor at '+t+': '+y);a.ok(y>-4.95,l[1]+' leaves the picture');if(i===3)moved=Math.max(moved,Math.hypot(x,y+3.3))}
  a.ok(moved>.3,l[1]+' hardly moves: '+moved);a.deepEqual(run(l[1],1,true),run(l[1],7.3,true),l[1]+' should hold still');
 }
 a.equal(A.act({},{pose:'plain'},r,1,false),false);a.equal(A.act({},{pose:'constructor'},r,1,false),false);
});
test('with a full stage the sack of flour falls clear of the neighbour in front, and stays in the middle when there is room',()=>{
 const root={Math};root.globalThis=root;vm.createContext(root);vm.runInContext(read('game/collection-art.js'),root);const real=root.CKCollectionArt;
 const down=people=>{ // How far left the winner lies, two seconds in, on the page's own stage.
  const moves=[],c=new Proxy({},{get:(o,k)=>k==='translate'?(...v)=>moves.push(v):k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true}),none=()=>{};let x=null;
  const cast=Array.from({length:people},(_,i)=>({id:i,r:10,honour:i===0,sulk:i>0,pose:i?'plain':'floursack',name:'P'+i}));
  const box={Math,$:id=>({hidden:id!=='end',getContext:()=>c,width:800,height:520}),CUP:null,honoursCast:cast,honoursStart:0,honoursFrame:-1,performance:{now:()=>2000},quietHall:()=>false,G:{},CKPodium:require('../game/podium.js'),sulkCloud:{src:'x'},liveCast:()=>true,combatBeat:none,carpetShadow:none,stageNames:none,ctx:c,KV:1,drawKnight:none,CKTournamentArt:{marker:none},
   CKArmour:{prepare:()=>true,has:()=>true,draw:none},CKCollectionArt:{...real,act:(px,e,r,...rest)=>{moves.length=0;const did=real.act(px,e,r,...rest);if(e.id===0)x=Math.min(...moves.map(m=>m[0]))/r;return did}}};
  vm.createContext(box);vm.runInContext(part('function drawHonours(){','function drawCollectionPodiums(')+';drawHonours()',box);return x};
 const alone=down(1),pair=down(2),four=down(4);a.ok(alone<-1.5&&alone>-1.7,'lies across its own middle: '+alone);a.equal(pair,alone);
 a.ok(alone-four>.6,'leaves room for the one in front: '+four);a.equal(down(3),four);
});
test('Wear it dresses the knight on the stage, only in the new piece, and a pose starts from its beginning',()=>{
 const me={seat:2,color:'#f00',tuft:null,pose:'plain'},saved=[],c={honoursCast:[{seat:1,localWinner:true},me],honoursStart:1000,honoursFrame:5,performance:{now:()=>6000},productEquip:(n,p)=>saved.push([n,p]),loadProfile:()=>saved.at(-1)?.[1]||{color:'#0f0'},knightAppearance:p=>({color:p.color,tuft:p.tuft,plume:'p'})};
 vm.createContext(c);vm.runInContext('var w={'+part(' wear:(n,look)','\n // Your own book')+'}.wear',c);
 c.w(2,F.look('scone'));a.deepEqual([me.pose,me.trying,me.poseFrom,me.color],['scone',true,5,'#f00']);a.equal(c.honoursStart,1000,'nobody else starts again');a.equal(c.honoursFrame,-1);
 c.w(2,F.look('beetroot'));a.equal(me.tuft,'#8E2A5B');a.equal(me.color,'#f00');a.deepEqual(saved.map(x=>x[0]),[2,2]);
});
