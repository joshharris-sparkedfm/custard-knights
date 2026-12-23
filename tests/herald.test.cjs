'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const H=require('../game/herald.js'),P=require('../game/preferences.js');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r','');
const page=read('index.html'),front=read('game/mass-battle-ui.js');
const calls=(t,list)=>list.flatMap(([by,victim,at])=>t.fell(by,victim,at).map(x=>x.call));

test('every call is ours: no phrase from another game is ever shouted, written or used as a file name',()=>{
 // Medal and announcer phrases that belong to other games, or are close enough to one to be asked about.
 const theirs=['killimanjaro','killamanjaro','killaminjaro','kilimanjaro','doublekill','triplekill','quadrakill','multikill','megakill','ultrakill','monsterkill','overkill','pentakill',
  'killtacular','killtrocity','killtastrophe','killpocalypse','killionaire','killfrenzy','killingspree','killingfrenzy','runningriot','rampage','untouchable','invincible','inconceivable','unfrigginbelievable',
  'berserker','godlike','unstoppable','dominating','wickedsick','holyshit','headshot','firstblood','ultracombo','hypercombo','combobreaker','killjoy','finishhim','flawlessvictory','boomshakalaka','heisonfire','hesonfire','onfire','playofthegame'];
 const flat=s=>s.toLowerCase().replace(/[^a-z]/g,'');
 for(const [id,c] of [H.CALLS,H.MATCH,H.NEWS].flatMap(Object.entries))for(const word of [id,c.text]){
  for(const t of theirs)a.ok(!flat(word).includes(t),word+' is too close to '+t);
  a.doesNotMatch(flat(word),/kill|spree|frenzy|legendary/,word);
 }
});
test('there is one call for every step of every ladder, and each is bigger than the last',()=>{
 for(const [name,r] of Object.entries(H.RULES))for(const ladder of ['chain','streak','flock'])if(r[ladder]){
  a.equal(H.ids(ladder).length,r[ladder].length,name+' '+ladder);
  a.deepEqual([...r[ladder]].sort((x,y)=>x-y),r[ladder]);
 }
 for(const ladder of ['chain','streak','flock']){
  const list=H.ids(ladder).map(id=>H.CALLS[id]);
  list.reduce((small,big)=>{a.ok(big.size>small.size&&big.hold>=small.hold&&big.tier===small.tier+1,big.text);return big});
 }
 a.equal(H.ids('chain').at(-1),'pielimanjaro');a.equal(H.ids('stop').length,1);
});
test('quick knockouts climb the ladder once, and a pause or a fall starts it again',()=>{
 const t=H.tally('brawl');
 a.deepEqual(calls(t,[[1,2,0],[1,3,3.4],[1,4,6.8],[1,5,10],[1,6,13],[1,7,16]]).filter(id=>H.CALLS[id].ladder==='chain'),['double','triple','quadruple','custardgeddon','pielimanjaro']);
 a.deepEqual(calls(t,[[1,8,18]]).filter(id=>H.CALLS[id].ladder==='chain'),[],'the top call is heard once a chain');
 a.equal(t.best(1),7);
 a.deepEqual(calls(t,[[1,2,21.6]]).filter(id=>H.CALLS[id].ladder==='chain'),[],'more than three and a half seconds later is a new chain');
 t.fell(2,1,24);a.equal(t.run(1),0);a.deepEqual(calls(t,[[1,2,24.5]]),[],'falling ends a chain at once');
 a.deepEqual(calls(t,[[1,2,25]]),['double']);
});
test('several knocked out by one bomb count as a chain, and scenery or an own goal counts for nobody',()=>{
 const t=H.tally('brawl');a.deepEqual(calls(t,[[1,2,5],[1,3,5],[1,4,5]]).at(-1),'triple');
 a.deepEqual(calls(t,[[null,1,6],[null,2,6],[3,3,6],[3,3,6.1]]),[]);a.equal(t.run(3),0);
 a.deepEqual(calls(t,[[3,1,7],[3,3,7.5]]),[],'falling in yourself never finishes a chain');
});
test('a long run is called at three, six, eight and eleven, and ending a run of six or more is called too',()=>{
 const t=H.tally('brawl'),heard=[];for(let i=1;i<=12;i++)heard.push(...calls(t,[[1,2,i*10]]));
 a.deepEqual(heard,['boil','boiling','smoke','brigade']);
 a.deepEqual(calls(t,[[2,1,200]]),['curdled']);a.deepEqual(calls(t,[[2,1,300]]),[]);
 for(let i=0;i<5;i++)t.fell(3,4,400+i*10);a.deepEqual(calls(t,[[4,3,500]]),[],'a run of five ends quietly');
 for(let i=0;i<6;i++)t.fell(3,4,600+i*10);a.deepEqual(calls(t,[[null,3,700]]),[],'nobody is credited when the pit ends it');
});
test('a chain speaks for a first small run that lands on it, but not for a bigger one',()=>{
 const t=H.tally('brawl');a.deepEqual(calls(t,[[1,2,1],[1,2,10],[1,2,12]]),['double']);
 t.fell(1,2,20);a.deepEqual(calls(t,[[1,2,30],[1,2,32]]),['double','boiling']);
});
test('hens have a ladder of their own and never set off the arena calls',()=>{
 const t=H.tally('watch'),heard=[];for(let i=1;i<=12;i++)heard.push(...calls(t,[[1,null,i*1.9]]).map(id=>id+' at '+i));
 a.deepEqual(heard,['stuffing at 4','hendemonium at 8']);
 a.deepEqual(calls(t,[[1,null,40],[1,null,42.1],[1,null,44.2],[1,null,46.3]]),[],'slower than two seconds apart is not a chain');
});
test('one voice at a time: a bigger call takes over, and old news is dropped',()=>{
 const said=[];let hushed=0;const s=H.stage(id=>said.push(id),()=>hushed++);
 s.offer({call:'double',by:1,n:2});s.offer({call:'triple',by:1,n:3});s.tick(.2);
 a.deepEqual(said,['triple'],'two in the same moment are said as one');a.equal(hushed,0);
 s.offer({call:'quadruple',by:1,n:4});a.equal(hushed,1);s.tick(.2);a.deepEqual(said,['triple','quadruple']);
 s.offer({call:'custardgeddon',by:2,n:5});a.equal(s.live.call,'quadruple','someone else waits');
 for(let i=0;i<23;i++)s.tick(.1);s.tick(.2);a.deepEqual(said.at(-1),'custardgeddon');
 s.clear();s.offer({call:'pielimanjaro',by:2,n:6});s.tick(.2);s.offer({call:'boil',by:3,n:3});for(let i=0;i<40;i++)s.tick(.1);a.ok(!said.includes('boil'),'too late to matter');
 for(let i=0;i<6;i++)s.offer({call:'double',by:10+i,n:2});a.ok(s.waiting<=2);
 s.clear();a.equal(s.live,null);a.equal(s.waiting,0);a.equal(s.offer({call:'constructor',by:1,n:1}),false);
});
test('a crowded sofa still sees the small calls but only hears the big ones',()=>{
 a.equal(H.spoken('double',true),false);a.equal(H.spoken('boil',true),false);
 for(const id of ['triple','pielimanjaro','boiling','curdled','stuffing'])a.ok(H.spoken(id,true),id);
 for(const id of Object.keys(H.CALLS))a.ok(H.spoken(id),id);a.equal(H.spoken('nonsense'),false);
 a.match(page,/function heraldSay\(id,x\)\{\n if\(x\?\.hush\)return;/);a.match(page,/hush:!CKHerald\.spoken\(x\.call,seats>2\)/);
 a.match(front,/hush:!root\.CKHerald\.spoken\(x\.call,snap\.players\.length>=80\)/);
});
// The page's own listener, run against a small pretend match.
function listener(over={}){
 const from=page.indexOf('const heraldStage='),code=page.slice(from,page.indexOf('\n}\n',page.indexOf('function heraldRemote('))+3);
 const sent=[],c={CKHerald:H,heraldSay(){},heraldHush(){},SET:{herald:true},NET:{role:null,fxq:sent},CUST:'',CREAM:'',burst(){},alive:()=>true,isMine:e=>e.human===1,clamp:(v,x,y)=>Math.max(x,Math.min(y,v)),
  G:{clock:1,ents:[{id:1,human:1,name:'P1',x:0,y:0},{id:2,human:2,name:'Mo',x:0,y:0},{id:3,name:'Sir Render',x:0,y:0},{id:4,name:'Dame',x:0,y:0}],...over}};
 vm.createContext(c);vm.runInContext(code+';this.stage=heraldStage;this.note=heraldNote;this.remote=heraldRemote',c);
 return {c,sent,hit:(by,victim)=>c.note(c.G.ents.find(e=>e.id===victim)||null,c.G.ents.find(e=>e.id===by)||null)};
}
test('only real people are called, and a friend online hears it too',()=>{
 let g=listener();g.hit(3,4);g.hit(3,4);g.hit(3,4);a.equal(g.c.stage.live,null,'computer knights are never called');
 g.hit(1,3);g.hit(1,4);a.equal(g.c.stage.live.call,'double');
 g=listener();g.c.NET.role='host';g.hit(2,3);g.hit(2,4);
 a.deepEqual(JSON.parse(JSON.stringify(g.sent)),[['herald',['double',2,2,-1]]]);a.equal(g.c.stage.live,null,'a small call belongs to the friend who earned it');
 for(let i=0;i<4;i++)g.hit(2,3);a.equal(g.c.stage.live.call,'pielimanjaro','a big one is news for everybody');a.equal(g.c.stage.live.who,'Mo');
});
test('the title demo, practice, Story, replays and online guests never start a call of their own',()=>{
 for(const over of [{demo:true},{practice:{}},{campaign:{}},{over:true},{replay:{}}]){const g=listener(over);g.hit(1,3);g.hit(1,4);a.equal(g.c.stage.live,null,JSON.stringify(over));}
 const g=listener();g.c.NET.role='client';g.hit(1,3);g.hit(1,4);a.equal(g.c.stage.live,null);
 g.c.remote('double',1,2,4);a.equal(g.c.stage.live.call,'double');
 for(const bad of [['__proto__',1,2,4],['toString',1,2,4],['double','x',2,4],['double',1,NaN,4]]){const b=listener();b.c.remote(...bad);a.equal(b.c.stage.live,null);}
});
test('switching the Herald off silences it everywhere, and the choice is kept',()=>{
 const g=listener();g.c.SET.herald=false;g.hit(1,3);g.hit(1,4);a.equal(g.c.stage.live,null);
 a.equal(P.settings({herald:false}).herald,false);a.equal(P.settings({herald:'no'}).herald,true);a.equal(P.settings(null).herald,true);
 a.match(page,/id="cHerald"/);a.match(front,/options\.herald/);a.match(page,/offer:x=>SET\.herald!==false&&heraldStage\.offer/);
});
test('the medals are fetched when a match begins, so the first call already has its picture',()=>{
 const asked=[];globalThis.Image=class{set src(v){asked.push(v)}};
 try{H.stage().clear();a.deepEqual(asked,['game/herald-medals.webp']);}finally{delete globalThis.Image;}
 a.match(page,/function newGame\(demo,setup\)\{ heraldStage\.clear\(\);/);
});
test('on a phone the caption never reaches the knockout list',()=>{
 const m=page.match(/CKHerald\.paint\(ctx,shout,\{x:thumbs\?(\d+):640,width:thumbs\?(\d+):900/),limit=page.match(/G\.clock<4\?273:(\d+)/);
 a.ok(m&&limit);a.ok(+m[1]+m[2]/2+10<1280-41-limit[1],'caption ends before the longest line in the list starts');
});
test('counting never changes a score or a knight',()=>{
 const g=listener(),before=JSON.stringify(g.c.G.ents);for(let i=0;i<9;i++)g.hit(1,3);a.equal(JSON.stringify(g.c.G.ents),before);
});
test('the biggest shout is still heard when a pile-up has filled the mixer',()=>{
 const from=page.indexOf('function heraldHush(){'),code=page.slice(from,page.indexOf('const heraldStage=',from)),started=[];
 const node=()=>({gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){}},connect(n){return n;},disconnect(){},addEventListener(){},start(){started.push(this.buffer);},stop(){}});
 const AC={currentTime:0,destination:{},createGain:node,createBufferSource:node},mixer=require('../audio/warning-mixer.js').create(AC);
 while(mixer.admit())mixer.track(node(),[]);
 const c={AC,sfxMixer:mixer,muted:false,SET:{sfx:1,herald:true},document:{hidden:false},heraldVoice:{pielimanjaro:'pie'},heraldLoad(){},heraldQuiet(){},CKHerald:H,tone(){},noise(){}};
 vm.createContext(c);vm.runInContext('let heraldPlaying=null;'+code+';this.say=heraldSay',c);
 c.say('pielimanjaro',{});a.deepEqual(started,['pie']);
 c.SET.herald=false;c.say('pielimanjaro',{});c.SET.herald=true;c.muted=true;c.say('pielimanjaro',{});a.equal(started.length,1,'switched off or muted stays silent');
});
test('the record of where the voice came from matches the shipped recordings',()=>{
 const r=JSON.parse(fs.readFileSync(path.join(root,'release','voice','herald.json'),'utf8')),by=new Map(r.recordings.map(x=>[x.id,x]));
 a.deepEqual([...by.keys()].sort(),[...H.LINES].sort());a.match(r.generation.licence,/paid ElevenLabs plan/);a.match(r.generation.rules,/under 18s/);
 a.deepEqual(fs.readdirSync(path.join(root,'audio','herald')).sort(),H.LINES.map(id=>id+'.mp3').sort(),'nothing left over');
 for(const [id,x] of by){const b=fs.readFileSync(path.join(root,'audio','herald',id+'.mp3'));a.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),x.sha256,id);
  const letters=t=>t.toLowerCase().replace(/[^a-z]/g,'');const shown=H.CALLS[id]||H.MATCH[id]||H.NEWS[id];a.equal(letters(x.line),letters(shown.text),'the voice says what the screen shows');
  if(shown.hold)a.ok(shown.hold>=x.seconds-.1,id+' is still being said when its caption goes');}
});
test('every call has its own medal and its own recorded line',()=>{
 for(const id of H.LINES){const f=path.join(root,'audio','herald',id+'.mp3');a.ok(fs.existsSync(f)&&fs.statSync(f).size>4000,id);a.ok(fs.statSync(f).size<120000,id+' is too heavy for a phone');}
 const b=fs.readFileSync(path.join(root,'game','herald-medals.webp'));a.equal(b.toString('latin1',0,4)+b.toString('latin1',8,12),'RIFFWEBP');
 const at=b.indexOf('VP8X');a.ok(at>0);a.equal(1+b.readUIntLE(at+12,3),H.CELL*Object.keys(H.CALLS).length);a.equal(1+b.readUIntLE(at+15,3),H.CELL);
});
// The start, the last half minute and the end, run from the page's own code.
function matchCalls(over={}){
 const from=page.indexOf('function heraldMatch('),code=page.slice(from,page.indexOf('\n}\n',page.indexOf('function heraldResult('))+3),said=[],shown=[];
 const c={CKHerald:H,SET:{herald:true},NET:{role:null},CUST:'',LIVES_MODES:new Set(['lks','hotpie']),performance:{now:()=>0},heraldLoad(){},isMine:e=>!!e.human&&!e.netId,sofa:()=>false,heraldSay:id=>said.push(id),
  heraldVoice:Object.fromEntries(H.LINES.map(id=>[id,'a recording'])),G:{roundId:'r1',mode:'ffa',time:90,clock:0,winners:[],ents:[1,0,0].map((human,id)=>({id,human,name:human?'You':'Bot '+id}))},...over};
 c.showBanner=b=>{if(c.busy)return false;shown.push(b);c.G.banner=b;return true;};vm.createContext(c);
 vm.runInContext("var heraldPlaying=null,heraldNext=null,heraldLate=null,heraldTurn=0,heraldRead='';"+code,c);return {c,said,shown};
}
test('a match opens with a different line each time, and a duel and a race have their own',()=>{
 const {c}=matchCalls(),open=()=>c.heraldOpening().text;
 a.deepEqual([open(),open(),open(),open()],['KNIGHTS, TO YOUR SPOONS!','RAISE YOUR PUDDINGS!','BONK RESPONSIBLY!','KNIGHTS, TO YOUR SPOONS!']);
 c.G.ents.length=2;a.equal(open(),'ONE OF YOU IS TOAST!');c.G.mode='race';a.equal(open(),'RELEASE THE CHICKENS!');
 a.match(page,/=heraldOpening\(\);showBanner\(\{title,sub:\(CUP\?.*,t,max:t\},'objective','match:start'/);a.equal(H.called('FIGHT!'),null,'an older host is simply not read out');
});
test('whoever sees the notice hears it once, a guest online included, and never over a shout',()=>{
 for(const role of [null,'host','client']){
  const {c,said}=matchCalls({NET:{role}});c.G.banner={title:H.MATCH.raise.text};
  for(let i=0;i<5;i++)c.heraldNotices();a.deepEqual(said,['raise'],String(role));
  c.G.banner=null;c.heraldNotices();c.G.banner={title:'PIE CATAPULT'};c.heraldNotices();c.G.banner={title:H.MATCH.raise.text};c.heraldNotices();a.equal(said.length,1,'nor when a late update brings the notice back');
  c.G.roundId='r2';c.G.banner={title:H.MATCH.raise.text};c.heraldNotices();a.equal(said.length,2,'the next match says its own');
  c.heraldPlaying={};c.G.banner={title:H.MATCH.orders.text};c.heraldNotices();a.equal(said.length,2);a.equal(c.heraldNext,null);
 }
 for(const quiet of ['demo','practice','campaign']){const {c,said}=matchCalls();c.G[quiet]=true;c.G.banner={title:H.MATCH.raise.text};c.heraldNotices();a.deepEqual(said,[],quiet);}
 a.match(page,/heraldStage\.tick\(dt\);if\(G&&!G\.demo\)heraldNotices\(\);/);
});
test('last orders is called once with half a minute left, and the last two are named once',()=>{
 const {c,shown}=matchCalls(),step=(time,clock)=>{Object.assign(c.G,{time,clock});c.heraldClock();};
 step(31,60);a.equal(shown.length,0);step(29.9,61);step(20,71);a.deepEqual(shown.map(b=>b.title),['LAST ORDERS!']);
 const late=matchCalls({busy:true}),tick=(time,busy)=>{Object.assign(late.c.G,{time,clock:60});late.c.busy=busy;late.c.heraldClock();};
 tick(29.9,true);tick(28,false);tick(27,false);a.equal(late.shown.length,1,'it waits for a bigger notice, then comes once');
 const gone=matchCalls();Object.assign(gone.c.G,{time:24,clock:60});gone.c.heraldClock();a.equal(gone.shown.length,0,'and is dropped when it is no longer half a minute');
 const short=matchCalls();Object.assign(short.c.G,{time:25,clock:5});short.c.heraldClock();a.equal(short.shown.length,0,'not when the whole match is that short');
 const k=matchCalls();k.c.G.mode='lks';k.c.G.ents.push({id:3,name:'Dame Jam'});k.c.heraldClock();k.c.G.ents[1].chick=true;k.c.heraldClock();a.equal(k.shown.length,0);
 k.c.G.ents[2].chick=true;k.c.heraldClock();k.c.heraldClock();a.deepEqual(k.shown.map(b=>b.title+' '+b.sub),['TWO PUDDINGS LEFT! You against Dame Jam.']);
 const all=matchCalls();all.c.G.mode='lks';for(const e of all.c.G.ents)e.chick=e.id>0;all.c.heraldClock();all.c.G.ents[1].chick=false;all.c.heraldClock();a.equal(all.shown.length,0,'two out at once leaves nobody to announce');
 const guest=matchCalls({NET:{role:'client'}});Object.assign(guest.c.G,{time:20,clock:99});guest.c.heraldClock();a.equal(guest.shown.length,0,'the host puts it up for everyone');
});
test('Horde is opened once, and the Roast is announced whenever it is served',()=>{
 const {c,said}=matchCalls();const at=(phase,wave,boss)=>{c.G.horde={phase,wave,boss};c.heraldClock();c.heraldClock();};
 at('build',1);a.deepEqual(said,[]);at('attack',1);at('build',2);at('attack',2);a.deepEqual(said,['oven']);
 at('build',5);at('attack',5,{id:'roast'});a.deepEqual(said,['oven','roast']);at('build',6);at('attack',10,{id:'peck'});a.equal(said.length,2);
});
test('the result is said after the last shout has finished, and matches what happened to you',()=>{
 const end=(G,more={})=>{const {c,said}=matchCalls(more);Object.assign(c.G,G);c.heraldResult();return said[0];},me={human:1},bot={human:0},pal={human:2};
 a.equal(end({winners:[me]}),'win');a.equal(end({winners:[bot]}),'lose');a.equal(end({winners:[],level:[me,bot]}),'level');a.equal(end({winners:[],level:null}),'level','alone in a side that drew');
 a.equal(end({winners:[pal]}),'win','two on one sofa');a.equal(end({winners:[{human:2,netId:'far'}]}),'lose','a friend online won, not this sofa');a.equal(end({winners:[me]},{SET:{herald:false}}),undefined);
 a.equal(end({winners:[me],horde:{phase:'won'}}),'ovenwon');a.equal(end({winners:[],horde:{phase:'lost'}}),'goose');
 a.equal(end({winners:[me],horde:{phase:'lost',night:{},record:{beaten:true}}}),'win');a.equal(end({winners:[me],horde:{phase:'lost',night:{},record:{}}}),'goose');
 const {c,said}=matchCalls();c.heraldPlaying={};c.G.winners=[me];c.heraldResult();a.deepEqual(said,[]);a.equal(c.heraldNext,'win');
 a.match(page,/const next=heraldNext;heraldPlaying=heraldNext=null;heraldQuiet\(1\);if\(next\)heraldSay\(next\);/);
});
test('the first match still gets its opening line when the recording lands a moment late',()=>{
 const {c,said}=matchCalls();delete c.heraldVoice.raise;c.G.banner={title:H.MATCH.raise.text};c.heraldNotices();a.deepEqual(said,[]);a.equal(c.heraldLate.id,'raise');
 a.match(page,/if\(heraldLate\?\.id===id&&heraldLate\.g===G&&performance\.now\(\)-heraldLate\.at<1500\)heraldMatch\(id\);/);
});
test('a new match, the menu and the Options switch all cut off what he was saying',()=>{
 a.match(page,/^function newGame\(demo,setup\)\{ heraldStage\.clear\(\);heraldHush\(\);heraldRead='';/m);
 a.match(page,/else\{heraldStage\.clear\(\);heraldHush\(\);\} \};/);
 const at=page.indexOf('function heraldHush('),code=page.slice(at,page.indexOf('\n}\n',at)+3),stopped=[];
 const c={AC:{currentTime:1},heraldQuiet(){},heraldPlaying:{gain:{gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){}}},source:{stop:t=>stopped.push(t)}},heraldNext:'win',heraldLate:{}};
 vm.createContext(c);vm.runInContext(code+';heraldHush()',c);a.equal(stopped.length,1);a.equal(c.heraldNext,null,'a result still waiting goes too');a.equal(c.heraldPlaying,null);a.equal(c.heraldLate,null);
});
test('the page really calls him: every recording is fetched, the clock is watched and the result is said',()=>{
 a.match(page,/for\(const id of CKHerald\.LINES\)fetch\('audio\/herald\/'\+id\+'\.mp3'\)/);
 a.match(page,/^ if\(!G\.demo&&!G\.over\)heraldClock\(\);$/m);
 a.match(page,/\?'victory':'defeat'\);heraldResult\(\);$/m);
});
