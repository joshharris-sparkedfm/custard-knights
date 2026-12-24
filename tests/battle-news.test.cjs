const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const B=require(process.env.CK_BATTLE_ENGINE||'../game/mass-battle.js'),Wire=require('../game/mass-battle-wire.js');
const H=require('../game/herald.js'),News=require('../game/mass-battle-news.js'),Art=require('../game/faction-art.js');
const HENS=B.standoff?.hens||25;
const copy=v=>JSON.parse(JSON.stringify(v)),stepFor=(s,t)=>{for(let i=0;i<t*60&&s.status==='playing';i++)B.step(s,1/60,{});};

// Both flags in the arms of two knights nobody can shift: the worst stand-off there is.
function locked(teamSize=20){
 const s=B.create({mode:'ctf',teamSize,seed:41,difficulty:'medium'});
 for(const f of s.flags){const p=s.players.find(q=>q.team!==f.team);p.hp=1e9;p.maxHp=1e9;p.x=p.team==='custardia'?500:2700;p.y=300;f.carrier=p.id;f.x=p.x;f.y=p.y;}
 return s;
}
test('the hens break a stand-off: both flags leave together and land side by side on the middle bridge',()=>{
 const s=locked(),kept=s.scores.custardia+s.scores.rice;let first=null,landed=null;
 for(let i=0;i<40*60&&!landed;i++){
  for(const f of s.flags){const p=s.players.find(q=>q.id===f.carrier);if(p){p.x=p.team==='custardia'?500:2700;p.y=300;p.vx=p.vy=0;p.hp=1e9;}}
  B.step(s,1/60,{});
  const hens=s.flags.filter(f=>f.carrier==='hen').length;
  assert.notEqual(hens,1,'one side never loses its prize before the other');
  if(hens&&!first){first=s.elapsed;assert.equal(Wire.validate(copy(B.snapshot(s))),true,'an online player may be sent it');}
  if(first&&!hens)landed=copy(s.flags);
 }
 assert.ok(first>=HENS-.1&&first<HENS+1,'the hens came at '+first);
 assert.ok(landed,'the flags came down');
 for(const f of landed){assert.equal(f.dropped,true);assert.equal(f.x,1600);assert.ok(f.returnTimer>15);}
 assert.equal(Math.abs(landed[0].y-900),Math.abs(landed[1].y-900),'neither flag is a step nearer');
 assert.equal(s.scores.custardia+s.scores.rice,kept,'hens cannot score');
});
test('once a stand-off has set in, most of each army storms after its lost flag',()=>{
 const hunting=wait=>{const s=locked();s.standoff=wait;stepFor(s,1.2);assert.ok(s.flags.every(f=>f.carrier!=='hen'));return ['custardia','rice'].map(t=>s.players.filter(p=>p.team===t&&p._intent==='intercept').length);};
 const calm=hunting(2),storm=hunting(B.standoff.storm+1);
 for(const i of [0,1])assert.ok(storm[i]>=11&&storm[i]>=calm[i]+4,`${calm[i]} of 20 before, ${storm[i]} of 20 after`);
});
test('no bot battle leaves both flags stuck for longer than the hens allow',()=>{
 let worst=0;
 for(let i=0;i<8;i++){
  const s=B.create({mode:'ctf',teamSize:20,seed:(i+1)*7919+13,difficulty:'medium'});let held=0;
  while(s.status==='playing'){B.step(s,1/60,{});held=s.flags.every(f=>f.carrier&&f.carrier!=='hen')?held+1/60:0;worst=Math.max(worst,held);}
 }
 assert.ok(worst<=HENS+.1,'longest stand-off was '+worst.toFixed(1)+' seconds');
});
test('the task card sends you to the middle while the hens have the flags',()=>{
 const flags=['custardia','rice'].map((team,i)=>({team,x:900+i*1400,y:900,homeX:i?2820:380,homeY:900,carrier:'hen',dropped:false,returnTimer:0}));
 const t=Art.flagTask(flags,{id:'a',team:'custardia'},false);
 assert.equal(t.x,1600);assert.match(t.message,/hens/i);assert.doesNotMatch(t.title,/carrier/i);
});

const field=(o={})=>({mode:'ctf',status:'playing',winner:null,elapsed:100,time:500,duration:600,scoreLimit:3,scores:{custardia:0,rice:0},control:{owner:null},delivery:null,
 castles:['custardia','rice'].map(team=>({team,hp:1000,maxHp:1000})),
 flags:['custardia','rice'].map((team,i)=>({team,x:i?2820:380,y:900,homeX:i?2820:380,homeY:900,carrier:null,dropped:false,returnTimer:0})),
 players:[['me','custardia',0],['c-1','custardia',1],['r-0','rice',1],['r-1','rice',1]].map(([id,team,bot],i)=>({id,team,bot:!!bot,name:bot?(team==='rice'?'Rice ':'Custard ')+(i+1):'Pat',x:1000+i*300,y:500,alive:true,hp:100,maxHp:100,kills:0,deaths:0,score:0})),...o});
// Reads one change made to a quiet field, from the side of player `who`.
function change(edit,{from=field(),who='me',by}={}){
 const r=News.reader(),a=copy(from),b=copy(from);b.elapsed+=1/60;edit(b,Object.fromEntries(b.players.map(p=>[p.id,p])),b.flags);
 r.read(a,a.players.find(p=>p.id===who));
 return r.read(b,b.players.find(p=>p.id===who),by);
}
const calls=list=>list.map(x=>x.call);
test('a goal is shouted from your own side, with the score and what is at stake',()=>{
 const from=field({scores:{custardia:1,rice:2}});from.flags[1].carrier='c-1';
 const goal=s=>{s.scores.custardia=2;s.flags[1].carrier=null;};
 const [ours]=change(goal,{from}),[theirs]=change(goal,{from,who:'r-0'});
 assert.equal(ours.call,'scored');assert.match(ours.note,/ran it home.*Level at 2 each.*Next flag wins/);
 assert.equal(theirs.call,'conceded');
 const mine=copy(from);mine.flags[1].carrier='me';assert.deepEqual(calls(change(goal,{from:mine})),['mygoal']);
 // Only the first flag of a battle says how many it takes.
 const opener=s=>{s.scores.custardia=1;};assert.match(change(opener)[0].note,/First to 3$/);assert.match(change(opener,{who:'r-0'})[0].note,/First to 3$/);
 assert.doesNotMatch(change(s=>{s.scores.custardia=2;},{from:field({scoreLimit:7,scores:{custardia:1,rice:0}})})[0].note,/First to/);
 // The winning goal belongs to the final whistle, not to both.
 assert.deepEqual(calls(change(s=>{s.scores.custardia=3;s.status='finished';s.winner='custardia';},{from})),['won']);
});
test('flags taken, rescued and sent home are told once, by the right side',()=>{
 const take=(s,p,f)=>{f[0].carrier='r-0';};
 assert.deepEqual(calls(change(take)),['robbed']);assert.deepEqual(calls(change(take,{who:'r-1'})),['pinched']);assert.deepEqual(calls(change(take,{who:'r-0'})),['mypinch']);
 const loose=field();Object.assign(loose.flags[0],{dropped:true,x:1300,y:500});
 const save=(s,p,f)=>{Object.assign(f[0],{dropped:false,x:380,y:900});p['c-1'].score+=75;};
 const [x]=change(save,{from:loose});assert.equal(x.call,'home');assert.match(x.note,/rescued it/);
 assert.deepEqual(calls(change(save,{from:loose,who:'r-0'})),['away']);
 // Fumbled and picked straight up again: no second shout.
 const r=News.reader(),s=field(),seen=[];
 for(const c of ['r-0',null,'r-1',null,'r-0']){const b=copy(s);b.elapsed=s.elapsed+=1;b.flags[0].carrier=c;b.flags[0].dropped=!c;seen.push(...r.read(b,b.players[0]));}
 assert.ok(seen.length<=1,calls(seen).join());
});
test('a pie, a crumbling keep, the last minute and a change of lead are all called',()=>{
 const siege=field({mode:'siege',delivery:{team:'rice',left:.01}});
 const hit=s=>{s.delivery=null;s.castles[0].hp=890;};
 assert.deepEqual(calls(change(hit,{from:siege})),['ouch']);assert.deepEqual(calls(change(hit,{from:siege,who:'r-0'})),['pied']);
 const crack=field({mode:'siege'});crack.castles[1].hp=502;
 assert.deepEqual(calls(change(s=>{s.castles[1].hp=498;},{from:crack})),['crumble']);
 const late=field({mode:'brawl',scoreLimit:100,time:60.01,scores:{custardia:31,rice:31}});
 const [m]=change(s=>{s.time=59.99;},{from:late});assert.equal(m.call,'minute');assert.match(m.note,/Level at 31 each/);
 const r=News.reader(),s=copy(late),said=[];
 for(const [time,a,b] of [[59.9,31,31],[59,31,32],[50,34,32]]){const n=copy(s);n.elapsed=600-time;n.time=time;n.scores={custardia:a,rice:b};s.elapsed=n.elapsed-1;if(said.length===0&&time===59.9)r.read(late,late.players[0]);said.push(...r.read(n,n.players[0]));}
 assert.deepEqual(calls(said),['minute','behind','ahead']);
 // Early on, a lead that swaps back and forth is not news.
 assert.deepEqual(change(s=>{s.scores.rice=12;},{from:field({mode:'brawl',scoreLimit:100})}),[]);
});
test('your own knockout names who you got, and never guesses',()=>{
 const got=(s,p)=>{p.me.kills++;p['r-0'].deaths++;p['r-0'].alive=false;p['r-1'].deaths++;p['r-1'].alive=false;};
 const [sure]=change(got,{by:id=>id==='r-1'?'me':'c-1'});assert.equal(sure.call,'bonk');assert.equal(sure.note,'You got '+News.called({bot:true,name:'Rice 4',team:'rice'},'rice'));
 const [unsure]=change(got);assert.equal(unsure.note,'One of yours!','online, two fell and only one was yours');
});
test('every bot seat has its own silly name on each side',()=>{
 for(const [house,team] of [['custardia','Custard'],['rice','Rice'],['angel','Rice']])assert.equal(new Set(Array.from({length:50},(_,i)=>News.called({bot:true,name:team+' '+(i+1)},house))).size,50);
 assert.equal(News.called({bot:false,name:'Rice 4'}),'Rice 4','a person keeps the name they chose');
});
test('one caption at a time: a goal cuts a small call short and waits for a big one',()=>{
 const run=(first,then)=>{const said=[],hushed=[],s=H.stage(id=>said.push(id),()=>hushed.push(1));s.offer({call:first,by:'news'});for(let i=0;i<20;i++)s.tick(1/60);
  s.offer({call:then,by:then==='double'?'me':'news'});for(let i=0;i<30;i++)s.tick(1/60);return {live:s.live.call,said,hushed:hushed.length};};
 assert.equal(run('robbed','scored').live,'scored');assert.equal(run('double','conceded').live,'conceded');
 assert.equal(run('pied','scored').live,'pied');assert.equal(run('scored','robbed').live,'scored');
 const s=H.stage(()=>{});s.offer({call:'bonk',by:'me'});s.tick(.1);s.offer({call:'double',by:'me'});s.tick(.2);assert.equal(s.live.call,'double','a second knockout grows the first call');
});
test('the caption never sits on your knight, wherever he stands',()=>{
 for(const [w,h,top,bottom] of [[1280,720,84,640],[1920,1080,84,1000],[844,390,125,308],[390,844,140,700]])for(const [id,n] of Object.entries(H.NEWS)){
  const small=w<900,scale=small?(h<520?.58:.72):1,half=H.tall({call:id,note:'x'},scale);
  for(let y=top+40;y<bottom-20;y+=7){
   const you={top:y-(small?62:92),bottom:y+(small?20:26)},room=Math.max(you.top-top,bottom-you.bottom)>=half*2;
   const c=H.place({half,like:small?h*.3:h*.25,top,bottom,you});
   if(room)assert.ok(c+half<=you.top+.01||c-half>=you.bottom-.01,`${id} on ${w}x${h} with a knight at ${y}`);
   assert.ok(c-half>=top-.01,id+' hides the score');
  }
 }
});
// A sheet that keeps where every mark landed, so what was measured can be held against what was drawn.
function inked(x,o){
 let m={k:1,y:0},font=10,line=0,alpha=1;const kept=[],words=[],alphas=[];let top=1e9,foot=-1e9;
 const mark=(y,half=0)=>{const at=m.y+m.k*y;top=Math.min(top,at-half*m.k);foot=Math.max(foot,at+half*m.k);},write=(s,_,y)=>{words.push(String(s));alphas.push(alpha);mark(y,font*.36+line/2);};
 const own={save:()=>kept.push({m:{...m},font,line,alpha}),restore:()=>({m,font,line,alpha}=kept.pop()),translate:(_,y)=>{m.y+=m.k*y;},scale:(_,y)=>{m.k*=y;},rotate(){},beginPath(){},closePath(){},fill(){},stroke(){},moveTo:(_,y)=>mark(y),lineTo:(_,y)=>mark(y),
  measureText:s=>({width:String(s).length*font*.5}),createLinearGradient:()=>({addColorStop(){}}),strokeText:write,fillText:write};
 H.paint(new Proxy(own,{get:(t,k)=>t[k],set:(t,k,v)=>{if(k==='font')font=parseFloat(/([\d.]+)px/.exec(v)[1]);else if(k==='lineWidth')line=v;else if(k==='globalAlpha')alpha=v;return true;}}),x,o);
 return {top,foot,words,alpha:Math.max(...alphas)};
}
const callOf=(call,more)=>({call,t:.9,max:2.5,n:3,by:'me',tint:'#ffd75a',...(H.NEWS[call]?{note:'We lead 1 to 0'}:{}),...more});
test('a caption is drawn inside the box that was kept free for it, however little room there is',()=>{
 let bare=0,shrunk=0,whole=0;
 for(const call of [...Object.keys(H.NEWS),...Object.keys(H.CALLS)])for(const scale of [.52,.58,.72,1])for(const room of [30,44,60,80,120,300]){
  const x=callOf(call),top=100,clear=H.settle(x,{scale,calm:false,dt:1/60,you:{top:top+room,bottom:900},others:[],like:0,top,bottom:900}),d=inked(x,{x:400,y:x.y,scale,width:4000,big:'A',small:'B'}),say=`${call} at ${scale} with ${room} px`;
  if(!clear)continue;
  assert.ok(d.top>=x.y-x.half-1.5&&d.foot<=x.y+x.half+1.5,`${say}: drawn from ${(d.top-x.y).toFixed(1)} to ${(d.foot-x.y).toFixed(1)}, kept free ${x.half.toFixed(1)}`);
  assert.ok(d.foot<=top+room+2.5,say+' is on your knight');
  // The second line goes first when room is short. The words themselves always stay.
  if(H.NEWS[call]){assert.ok(d.words.includes(H.NEWS[call].text),say);assert.equal(d.words.includes(x.note),!x.bare,say+(x.bare?' still has its second line':' lost its second line'));}
  bare+=!!x.bare;shrunk+=x.fit<.95;whole+=!x.bare&&x.fit===1;
 }
 assert.ok(bare>30&&shrunk>30&&whole>30,[bare,shrunk,whole]+' of each kind were tried');
});
test('a caption is pushed along in front of a running knight, and never let go of',()=>{
 for(const way of [-1,1])for(const speed of [5,9,14]){
  const x=callOf('scored',{note:''}),you=way<0?{top:330,bottom:430}:{top:370,bottom:470};let like=way<0?170:630;const step=()=>H.settle(x,{scale:1,calm:false,dt:1/60,you,others:[],like,top:80,bottom:720});
  // It has a little way to give before the edge, which is where a slide alone is too slow for him.
  assert.equal(step(),true);const side=x.y<you.top;assert.equal(side,way<0,'it starts in his way');like=way<0?0:720-x.half;let frames=0;
  while(way<0?you.top-80>x.half*2+speed:720-you.bottom>x.half*2+speed){
   you.top+=way*speed;you.bottom+=way*speed;assert.equal(step(),true,`it is hidden while he runs at ${speed} a frame`);assert.equal(x.y<you.top,side);assert.equal(x.hop,undefined,'and it has not hopped');frames++;
  }
  assert.ok(frames>8,'a proper run: '+frames);
  for(let i=0;i<16;i++){you.top+=way*speed;you.bottom+=way*speed;step();}
  assert.notEqual(x.y<you.top,side,'out of room, it goes to his other side');
 }
});
test('after a hop to his other side a caption fades in again, news and chains alike',()=>{
 for(const call of ['scored','bonk','double','pielimanjaro']){
  const show=x=>inked(x,{x:400,y:300,scale:1,width:4000,big:'A',small:'B'}).alpha,x=callOf(call),you={top:300,bottom:400},step=()=>H.settle(x,{scale:.7,calm:false,dt:1/60,you,others:[],like:0,top:100,bottom:700});
  step();assert.equal(show(x),1,call+' is plain to see before');assert.ok(x.y<300);Object.assign(you,{top:130,bottom:230});step();assert.ok(x.y>230,call+' hopped');
  const seen=[show(x)];for(let i=0;i<14;i++){step();seen.push(show(x));}
  assert.ok(seen[0]<.2,call+' must not flash up: '+seen[0]);assert.equal(seen.at(-1),1,call);assert.ok(seen.every((v,i)=>!i||v>=seen[i-1]));assert.ok(seen.filter(v=>v<.95).length>4,call+' takes a moment');
 }
});
test('news calls are our own words, have a tune, and leave the medal strip alone',()=>{
 const theirs=/kill|spree|rampage|godlike|dominat|flag (taken|captured|returned|dropped)|your team has|enemy (has|flag)|match point|overtime|sudden death|double|triple|headshot|first blood|unstoppable|ace\b|victory|defeat/i;
 for(const [id,n] of Object.entries(H.NEWS)){assert.doesNotMatch(n.text,theirs,id);assert.ok(n.tune.length&&n.hold<=2.6&&n.rank,id);assert.ok(!H.CALLS[id]);}
});
test('the page loads the news before the battle and plays it through the Herald switch',()=>{
 const page=fs.readFileSync(require.resolve('../index.html'),'utf8');
 assert.ok(page.indexOf('game/mass-battle-news.js')>page.indexOf('game/herald.js')&&page.indexOf('game/mass-battle-news.js')<page.indexOf('game/mass-battle-ui.js'));
 const from=page.indexOf('function heraldSay('),code=page.slice(from,page.indexOf('\n}',from)+2),played=[];
 const c={CKHerald:H,AC:{},muted:false,SET:{sfx:1,herald:true},document:{hidden:false},sfxMixer:{settings(){}},tone:(...a)=>played.push(a),heraldLoad(){},heraldVoice:{},HERALD:{}};
 vm.runInNewContext(code+';this.say=heraldSay',c);
 c.say('scored',{});assert.equal(played.length,H.NEWS.scored.tune.length);
 c.SET.herald=false;c.say('scored',{});c.SET.herald=true;c.muted=true;c.say('scored',{});assert.equal(played.length,H.NEWS.scored.tune.length,'off means off');
 // The best of the news is spoken as well, on the same switch.
 const spoken=[],node=()=>({connect(){return this;},gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},addEventListener(){},start(){spoken.push(this.buffer);}});
 Object.assign(c,{AC:{currentTime:0,destination:{},createBufferSource:node,createGain:node},heraldVoice:{scored:'get in'},heraldHush(){},heraldQuiet(){},heraldPlaying:null,heraldNext:null});c.sfxMixer={settings(){},track(){},bus:{}};c.muted=false;
 c.say('scored',{});assert.deepEqual(spoken,['get in']);c.SET.herald=false;c.say('scored',{});assert.equal(spoken.length,1);
 assert.match(page,/still:\(\)=>!SET\.shake\|\|!SET\.flash/);
});
