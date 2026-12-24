// What your own big blows did, told on your own screen. First the real rules and what the
// screen makes of them, then what is shown for each. The screen itself is in front-hits-screen.
const test=require('node:test'),assert=require('node:assert/strict');
const Core=require('../game/mass-battle.js'),Wire=require('../game/mass-battle-wire.js');
const Hits=require(process.env.CK_HITS||'../game/front-hits.js');

// Two people on an empty field. Everything they do goes through the real rules.
function duel({role='vanguard',foe='vanguard',mode='brawl',gap=50,hp,online=false,every=online?3:1}={}){
 const s=Core.create({mode,teamSize:4,seed:7,difficulty:'medium'});
 Core.join(s,{id:'a',name:'A',role,team:'custardia'});Core.join(s,{id:'b',name:'B',role:foe,team:'rice'});
 const a=s.players.find(p=>p.humanId==='a'),b=s.players.find(p=>p.humanId==='b');assert.notEqual(a.team,b.team);
 for(const p of s.players)if(p.bot)Object.assign(p,{alive:false,respawn:999});
 const put=(p,x,y,angle)=>Object.assign(p,{x,y,angle,protection:0});put(a,1000,900,0);put(b,1000+gap,900,Math.PI);if(hp)b.hp=hp;
 const reader=Hits.reader(Core),out=[],enc=Wire.createEncoder(),dec=Wire.createDecoder();let n=0;
 const look=()=>{let shot=Core.snapshot(s);if(online)shot=dec.apply(JSON.parse(JSON.stringify(enc.encode(shot))));const me=shot.players.find(p=>p.id===a.id);out.push(...reader.read(shot,me));return [shot,me];};look();
 // What each of you is pressing, by the frame. Online you see one picture in three.
 const go=(frames,mine={},his={})=>{for(let i=0;i<frames;i++){Core.step(s,1/60,{a:{aimX:1,...mine},b:{aimX:-1,...his}});if(++n%every===0)look();}return out;};
 const heavy=(his,full=true)=>{go(full?40:6,{charging:true},his);go(1,{heavy:true},his);return go(40,{},his);};
 return {s,a,b,go,out,look,heavy,reader,only:type=>out.filter(m=>m.type===type)};
}
const big=d=>d.only('land').filter(m=>m.how!=='light').map(m=>[m.how,m.targets[0].took]);

test('a heavy that lands says so once, with what it took off him',()=>{
 for(const online of [false,true]){
  const d=duel({online});d.heavy();assert.equal(d.out.length,1);const [m]=d.out,[t]=m.targets;
  assert.deepEqual([m.type,m.how,m.full,m.big,t.id,t.took,t.hp,t.ko],['land','heavy',true,true,d.b.id,36,94,false]);
 }
});
test('a heavy that knocks him out is your knockout',()=>{
 for(const online of [false,true]){const d=duel({hp:20,online});d.heavy();assert.equal(d.out.length,1);assert.equal(d.out[0].targets[0].ko,true);assert.equal(d.a.kills,1);}
});
test('a heavy that hits nothing is a miss, and says whether anybody was near enough to care',()=>{
 for(const [gap,close] of [[118,true],[500,false]]){const d=duel({gap});d.heavy();assert.deepEqual(d.out.map(m=>[m.type,m.how,m.close]),[['miss','heavy',close]]);}
});
test('half a wind-up reaches less far than a full one, and both are told truly',()=>{
 let apart=0;for(let gap=60;gap<120;gap+=3)for(const full of [false,true]){const d=duel({gap});d.heavy({},full);const hit=d.b.hp<130;assert.equal(d.out[0].type,hit?'land':'miss',`${gap} away, full ${full}`);if(hit)apart+=full?1:-1;}
 assert.ok(apart>=4,'a full wind-up caught him from further off');
});
test('a heavy smashes a raised shield, a light cut is blocked, and a late shield parries it',()=>{
 const smash=duel();smash.heavy({guard:true});assert.equal(smash.out[0].type,'land');assert.equal(smash.out[0].targets[0].guard,true);
 const block=duel();block.go(30,{},{guard:true});block.go(1,{attack:true},{guard:true});block.go(30,{},{guard:true});assert.deepEqual(block.out.map(m=>m.type),['block']);
 const parry=duel();parry.go(1,{attack:true},{guard:true});parry.go(30,{},{guard:true});assert.deepEqual(parry.out.map(m=>m.type),['parry']);
});
test('a rival who dashes through your heavy dodged it, and one who has just arrived cannot be hit',()=>{
 // Hold him in the dash, inside the reach, for the whole of the cut.
 const held=duel({gap:40});held.go(40,{charging:true});held.go(1,{heavy:true});
 for(let i=0;i<20;i++){Object.assign(held.b,{dashTime:.12,dashing:true,x:1040,y:900,vx:0,vy:0});held.go(1);}
 assert.equal(held.b.hp,130);assert.deepEqual(held.out.map(m=>m.type),['dodge']);
 const safe=duel();safe.b.protection=5;safe.heavy();assert.deepEqual(safe.out.map(m=>m.type),['safe']);assert.equal(safe.b.hp,130);
});
test('your shield bash, your Bash, your power shot and your bomb each land under their own name',()=>{
 const bash=duel({gap:44});bash.go(20,{guard:true});bash.go(1,{guard:true,attack:true});bash.go(30);assert.deepEqual(big(bash),[['bash',0]]);
 const shove=duel({gap:80});shove.go(1,{ability:true});shove.go(30);assert.deepEqual(big(shove),[['shove',12]]);
 const power=duel({role:'ranger',gap:300});power.go(1,{ability:true});power.go(50);assert.deepEqual(big(power),[['power',35]]);
 const bomb=duel({role:'engineer',gap:240});bomb.go(1,{ability:true});bomb.go(60);assert.deepEqual(big(bomb),[['bomb',33]]);
});
test('a bomb or a power shot across the field still tells you, whether it landed or not',()=>{
 for(const online of [false,true]){
  const bomb=duel({role:'engineer',gap:900,online});bomb.go(1,{ability:true});bomb.go(60);assert.deepEqual(bomb.out.map(m=>[m.type,m.how]),[['miss','bomb']]);
  const far=duel({role:'ranger',gap:600,hp:30,online});far.go(1,{ability:true});far.go(80);assert.equal(far.out[0].how,'power');assert.equal(far.out[0].targets[0].ko,true);
 }
 const shut=duel({role:'ranger',gap:300});shut.go(30,{},{guard:true});shut.go(1,{ability:true},{guard:true});shut.go(50,{},{guard:true});assert.equal(shut.out[0].type,'block','a shield took most of it');
});
test("a friend's blow beside you is never called yours",()=>{
 const d=duel(),pal=d.s.players.find(p=>p.team===d.a.team&&p!==d.a);Object.assign(pal,{alive:true,bot:false,humanId:'c',x:1050,y:960,angle:-Math.PI/2,protection:0,hp:pal.maxHp});
 for(let i=0;i<90;i++){Core.step(d.s,1/60,{a:{aimX:1},b:{aimX:-1},c:{aimY:-1,aimX:0,charging:i<40,heavy:i===40}});d.look();}
 assert.ok(d.b.hp<130,'the friend really hit him');assert.deepEqual(d.out,[]);
});
test("in a crush a friend's blow on the same knight is not called yours, nor two small ones a big one",()=>{
 for(const online of [false,true]){
  // He loses blood to somebody else while your sword is passing him, then yours arrives.
  for(const [what,amounts,hp,want] of [["a friend's cut",[20],130,[36]],['two arrows',[16,16],130,[36]],["a friend's last blow",[9],9,[]],['a power shot',[35],130,[36]]]){
   const d=duel({online});if(hp<130)d.b.hp=hp;d.go(40,{charging:true});d.b.protection=9;d.go(1,{heavy:true});d.go(8);
   for(const n of amounts)d.b.hp-=n;if(d.b.hp<=0)Object.assign(d.b,{hp:0,alive:false,deaths:1,respawn:9});d.go(3);d.b.protection=0;d.go(36);
   const said=d.only('land').flatMap(m=>m.targets.map(t=>t.took));assert.deepEqual(said,want,`${what}, ${online?'online':'practice'}: said ${said}`);
  }
  for(const [what,amounts,want] of [['two arrows',[16,16],0],['an arrow and a cut',[16,20],0],['a power shot',[35],1],['a power shot and an arrow',[35,16],1]]){
   const d=duel({foe:'ranger',gap:300,online});d.a.hp=130;d.go(3);
   d.s.projectiles.push({id:++d.s._nextId,owner:'x',team:d.b.team,kind:'arrow',x:d.a.x+30,y:d.a.y,angle:Math.PI,speed:0,radius:5,life:.9,damage:0,hit:[d.a.id]});d.go(3);
   for(const n of amounts)d.a.hp-=n;d.go(3);assert.equal(d.only('hurt').length,want,`${what} on you, ${online?'online':'practice'}`);
  }
 }
});
test('a bash that knocks him out of reach between two pictures still counts online',()=>{
 let hits=0;for(let gap=44;gap<100;gap+=2)for(let wait=0;wait<3;wait++){
  const d=duel({gap,online:true});let stunned=false;d.go(20+wait,{guard:true});d.go(1,{guard:true,attack:true});for(let i=0;i<30;i++){d.go(1);stunned||=d.b.stun>0;}
  hits+=stunned;assert.deepEqual(d.out.map(m=>m.type),[stunned?'land':'miss'],`${gap} apart, starting ${wait} ticks later`);
 }
 assert.ok(hits>40);
});
// Everything of yours that lands, with something else happening to him in the very same moment.
const BLOWS=[
 ['heavy',{},d=>{step(d,40,{charging:true});step(d,1,{heavy:true});step(d,40);}],['shove',{gap:80},d=>{step(d,1,{ability:true});step(d,40);}],
 ['power',{role:'ranger',gap:300},d=>{step(d,1,{ability:true});step(d,60);}],['bomb',{role:'engineer',gap:240},d=>{step(d,1,{ability:true});step(d,70);}],
];
function step(d,frames,mine={}){for(let i=0;i<frames;i++){const hp=d.b.hp;Core.step(d.s,1/60,{a:{aimX:1,...mine},b:{aimX:-1}});if(d.b.hp<hp)d.meanwhile?.(hp-d.b.hp);d.look();}}
test('when a blow cannot be told apart from a friend\'s it says nothing, and never calls it a miss',()=>{
 for(const [how,where,play] of BLOWS){
  const d=duel(where);let took=0;d.meanwhile=n=>{took+=n;d.b.hp-=7;};play(d);assert.ok(took>10,how+' really landed');assert.deepEqual(d.out.map(m=>m.type),[],how);
 }
});
test('a rival who is mended in the same moment was still hit',()=>{
 for(const [how,where,play] of BLOWS){
  const d=duel(where);d.b.hp=60;d.meanwhile=()=>{d.b.hp+=32;d.s.effects.push({id:++d.s._nextId,kind:'heal',team:d.b.team,x:d.b.x+20,y:d.b.y,life:.3});};play(d);assert.deepEqual(d.out.map(m=>[m.type,m.how]),[['land',how]]);
 }
});
test('two fall at once and one is yours: one is told, and a knockout out of sight is told too',()=>{
 const d=duel({hp:20}),c=d.s.players.find(p=>p.team===d.b.team&&p!==d.b);Object.assign(c,{alive:true,bot:false,humanId:'c',x:1040,y:870,angle:0,protection:9,hp:20});
 d.meanwhile=()=>Object.assign(c,{alive:false,hp:0,deaths:1,respawn:9});BLOWS[0][2](d);
 assert.equal(d.a.kills,1);const told=d.only('land').flatMap(m=>m.targets);assert.deepEqual(told.map(t=>[t.id,t.ko]),[[d.b.id,true]]);
 const far=duel({gap:700});far.go(5);Object.assign(far.b,{alive:false,hp:0,deaths:1,respawn:9});far.a.kills++;far.go(3);assert.deepEqual(far.out.map(m=>[m.type,m.how,m.targets[0].ko]),[['land','other',true]]);
});
test('a heavy on the keep counts, and so does one on whoever has your flag',()=>{
 const d=duel({mode:'siege',gap:900}),keep=d.s.castles.find(k=>k.team!==d.a.team);Object.assign(d.a,{x:keep.x-keep.radius-30,y:keep.y});Object.assign(d.b,{x:200,y:300});d.look();d.heavy();
 assert.deepEqual(d.out.map(m=>[m.type,m.how,m.took]),[['wall','heavy',22]],'a keep takes less from a small battle');
 const f=duel({mode:'ctf'}),flag=f.s.flags.find(k=>k.team===f.a.team);Object.assign(flag,{carrier:f.b.id,dropped:false});f.look();f.heavy();assert.equal(f.only('land')[0].targets[0].carrier,true);
});
test('being hit by something big says what it was and which way it came from',()=>{
 const near=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))<.5;
 const heavy=duel();heavy.go(40,{},{charging:true});heavy.go(1,{},{heavy:true});heavy.go(30);let [h]=heavy.only('hurt');assert.equal(h.how,'heavy');assert.ok(near(h.angle,0),'from the right');assert.equal(h.took,36);
 const shot=duel({foe:'ranger',gap:300});shot.go(1,{},{ability:true});shot.go(50);[h]=shot.only('hurt');assert.equal(h.how,'power');assert.ok(near(h.angle,0));
 const bomb=duel({foe:'engineer',gap:240});bomb.go(1,{},{ability:true});bomb.go(60);[h]=bomb.only('hurt');assert.equal(h.how,'bomb');
 const shove=duel({gap:80});shove.go(1,{},{ability:true});shove.go(20);[h]=shove.only('hurt');assert.equal(h.how,'shove');
 const light=duel();light.go(1,{},{attack:true});light.go(30);assert.ok(light.a.hp<130);assert.equal(light.only('hurt').length,0,'a small cut is not worth a word');
});
test('a wind-up aimed at you is shown, one aimed at somebody else is not, and a bomb is ringed where it will go off',()=>{
 const d=duel({gap:70});d.go(10,{},{charging:true});let [shot,me]=d.look();assert.deepEqual(d.reader.threats(shot,me).map(t=>t.kind),['charge']);
 d.go(10,{},{charging:true,aimX:1});[shot,me]=d.look();assert.deepEqual(d.reader.threats(shot,me),[]);
 const b=duel({foe:'engineer',gap:240}),seen=[];b.go(1,{},{ability:true});
 for(let i=0;i<60;i++){b.go(1);const [s,m]=b.look();seen.push(...b.reader.threats(s,m));}
 const bang=b.only('hurt')[0].at;assert.ok(seen.length>30);
 for(const t of seen){const off=Math.hypot(t.x-bang.x,t.y-bang.y);assert.ok(off<14,`ringed ${off.toFixed(0)} away from where it went off`);}
});
test('in a real battle of a hundred the knockouts it claims are the ones the host counted, in practice and online',()=>{
 for(const every of [1,3]){
  let said=0,real=0,changed=0;
  for(const seed of [11,12]){
   const s=Core.create({mode:'brawl',teamSize:50,seed,difficulty:'easy'});Core.join(s,{id:'a',name:'A',role:'vanguard'});const a=s.players.find(p=>p.humanId==='a'),r=Hits.reader(Core),enc=Wire.createEncoder(),dec=Wire.createDecoder();
   for(let i=0;i<60*30;i++){
    let foe=null,d=1e9;for(const q of s.players)if(q.team!==a.team&&q.alive){const k=Math.hypot(q.x-a.x,q.y-a.y);if(k<d){d=k;foe=q;}}
    const x=foe?foe.x-a.x:1,y=foe?foe.y-a.y:0,n=i%80;if(a.alive)a.hp=a.maxHp;const before=a.kills;
    Core.step(s,1/60,{a:{moveX:d>45?x/d:0,moveY:d>45?y/d:0,aimX:x,aimY:y,charging:n<50,heavy:n===50}});real+=a.kills-before;
    if(i%every)continue;let shot=Core.snapshot(s);if(every>1)shot=dec.apply(JSON.parse(JSON.stringify(enc.encode(shot))));
    const was=JSON.stringify(shot);for(const m of r.read(shot,shot.players.find(p=>p.id===a.id)))said+=m.type==='land'?m.targets.filter(t=>t.ko).length:0;if(JSON.stringify(shot)!==was)changed++;
   }
  }
  assert.ok(real>=8,'only '+real+' knockouts to go by');assert.equal(said,real,`${every>1?'online':'practice'}: said ${said}, really ${real}`);assert.equal(changed,0,'reading changed the picture it was given');
 }
});

const me={id:'me',x:0,y:0},foe=(id,x,y,o={})=>({id,x,y,took:36,hp:94,from:130,maxHp:130,ko:false,...o}),land=(how,targets,o={})=>({type:'land',how,key:how+targets[0].id,big:how!=='light',x:0,y:0,targets,...o});
test('landed, missed, blocked, dodged and hurt all look and sound different',()=>{
 const show=m=>{const s=Hits.stage(),sound=s.add(m,me).map(x=>x[0]).join('+');return {tone:s.word?.tone,text:s.word?.text,sound,burst:s.bursts[0]?.size||0,held:s.held};};
 const hit=show(land('heavy',[foe('a',50,0)])),miss=show({type:'miss',how:'heavy',key:'m',x:60,y:0,close:true}),shut=show({type:'block',how:'light',key:'b',x:50,y:0}),dodge=show({type:'dodge',how:'heavy',key:'d',x:50,y:0}),hurt=show({type:'hurt',how:'heavy',key:'h',x:0,y:0,angle:0,took:36});
 assert.equal(new Set([hit,miss,shut,dodge,hurt].map(x=>x.text)).size,5);assert.equal(new Set([hit,miss,shut,hurt].map(x=>x.sound)).size,4);
 assert.deepEqual([hit.tone,miss.tone,shut.tone,dodge.tone,hurt.tone],['land','pale','steel','pale','red']);
 assert.ok(hit.held&&!miss.held&&!shut.held&&!dodge.held,'only a landed blow stops the picture');assert.ok(hit.burst>shut.burst&&miss.burst===0);
 for(const how of ['heavy','bash','shove','power','bomb']){const s=Hits.stage();assert.ok(s.add(land(how,[foe('a',50,0)]),me).length,how+' has a sound');assert.ok(s.held&&s.kick&&s.word&&s.reacts.size,how+' has its moment');}
 const small=Hits.stage();small.add(land('light',[foe('a',50,0,{took:20})]),me);assert.ok(!small.word&&!small.held&&!small.kick&&small.chips.size,'a small cut only chips his bar');
});
test('one blow says one thing: a knockout beats a landing, and nothing lesser talks over it',()=>{
 const s=Hits.stage();s.add(land('heavy',[foe('a',50,0,{ko:true,hp:0})],{key:'k'}),me);assert.equal(s.word.tone,'ko');assert.equal(s.ghosts.length,1);
 s.add(land('heavy',[foe('b',50,20)],{key:'k'}),me);assert.equal(s.word.tone,'ko');assert.equal(s.word.n,1);
 s.add(land('heavy',[foe('c',50,40,{ko:true,hp:0})],{key:'k'}),me);assert.equal(s.word.n,2);
 s.add({type:'miss',how:'heavy',key:'z',x:60,y:0,close:true},me);assert.equal(s.word.tone,'ko');
 const up=Hits.stage();up.add(land('heavy',[foe('a',50,0)],{key:'k'}),me);up.add(land('heavy',[foe('b',50,0,{ko:true})],{key:'k'}),me);assert.equal(up.word.tone,'ko','a knockout later in the same cut takes over');
});
test('no more than two numbers go up for one blow, however many it catches',()=>{
 const s=Hits.stage();s.add(land('bomb',['a','b','c','d','e'].map((id,i)=>foe(id,200,i*20))),me);assert.equal(s.chips.size,5);assert.equal([...s.chips.values()].filter(c=>!c.many).length,2);
});
test('the picture stops for a blink and never twice running, however many you hit',()=>{
 const s=Hits.stage(),snap={status:'playing'};let stopped=0;
 for(let i=0;i<120;i++){if(i%4===0)s.add(land('heavy',[foe('a'+i,50,0)],{key:'k'+i,full:true}),me);if(s.held)stopped++;s.view(snap);s.tick(1/60);}
 assert.ok(stopped>0&&stopped<120*.32,`${stopped} of 120 frames were stopped`);
 const one=Hits.stage();one.add(land('heavy',[foe('a',50,0)],{full:true}),me);const first={status:'playing'},later={status:'playing'};assert.equal(one.view(first),first);one.tick(1/60);assert.equal(one.view(later),first);
 for(let i=0;i<9;i++)one.tick(1/60);assert.equal(one.view(later),later,'and then it is the live battle again');
});
test('a blow that stops your wind-up says so once, and nothing you did yourself does',()=>{
 for(const online of [false,true]){
  const cut=duel({online});cut.go(14,{charging:true});cut.go(1,{charging:true},{attack:true});cut.go(24,{charging:true});
  assert.ok(cut.a.hp<130,'he really was hit');
  for(let k=0;k<8;k++){const slow=duel({online,every:8});slow.go(14+k,{charging:true});slow.go(1,{charging:true},{attack:true});slow.go(32,{charging:true});assert.equal(slow.only('putoff').length,1,'on a slow PC too, '+k);}
const said=cut.only('putoff');assert.equal(said.length,1,online?'online':'practice');assert.deepEqual([said[0].id,said[0].how],[cut.a.id,'heavy']);
  // Let go, half wound up. Raised a shield. Threw your Bash. Dashed off.
  for(const mine of [{},{guard:true},{ability:true},{dash:true},{heavy:true}]){const d=duel({online,gap:400});d.go(14,{charging:true});d.go(4,mine);d.go(40);assert.deepEqual(d.only('putoff'),[],Object.keys(mine)[0]||'let go');}
  const calm=duel({online});calm.go(1,{},{attack:true});calm.go(24);assert.ok(calm.a.hp<130);assert.deepEqual(calm.only('putoff'),[],'nothing was winding up');
  const gone=duel({online});gone.a.hp=5;gone.go(14,{charging:true});gone.go(1,{charging:true},{attack:true});gone.go(24,{charging:true});assert.equal(gone.a.alive,false);assert.deepEqual(gone.only('putoff'),[],'a knockout has a card of its own');
 }
 // Your sword was already on its way.
 const late=duel();late.go(40,{charging:true});late.go(1,{heavy:true});assert.equal(late.a.attack.phase,'windup');late.a.stun=.1;late.go(3);assert.equal(late.only('putoff').length,1);
 const last=duel();last.a.hp=5;last.go(40,{charging:true},{});last.go(1,{heavy:true});assert.equal(last.a.attack.phase,'windup');Object.assign(last.a,{alive:false,hp:0,attack:null});last.look();assert.deepEqual(last.only('putoff'),[],'not over your own knockout');
});
test('PUT OFF! is small, sits by you, and gives way to anything bigger',()=>{
 const put={type:'putoff',how:'heavy',key:'o1',x:0,y:0,id:'me'},s=Hits.stage();s.add(put,me);assert.deepEqual([s.word.text,s.word.tone,s.word.id,s.held,!!s.kick],['PUT OFF!','pale','me',false,false]);
 assert.ok(s.word.size<24,'smaller than a miss');const hurt={type:'hurt',how:'heavy',key:'h',x:0,y:0,angle:0,took:36};
 s.add(hurt,me);assert.equal(s.word.kind,'byHeavy');s.add({...put,key:'o2'},me);assert.equal(s.word.kind,'byHeavy');
 // It waits for the bigger word to go, then says its piece once.
 const seen=t=>{const out=[];for(let i=0;i<t*60;i++){s.tick(1/60);if(s.word&&s.word.key!==out.at(-1))out.push(s.word.key);}return out;};assert.deepEqual(seen(3),['h','o2']);assert.equal(s.word,null);
 // Not if there is so much to say that it is old news by then, and not over your own knockout.
 s.add({...hurt,key:'h2'},me);s.add({...put,key:'o3'},me);seen(.6);s.add({...hurt,key:'h3'},me);assert.deepEqual(seen(3),['h3']);
 s.add({...hurt,key:'h4'},me);s.add({...put,key:'o4'},me);s.add({...hurt,key:'h5',ko:true},me);assert.deepEqual(seen(3),['h4']);
 const ko=Hits.stage();ko.add(land('heavy',[foe('a',50,0,{ko:true,hp:0})],{key:'k'}),me);ko.add(put,me);assert.equal(ko.word.tone,'ko');
});
test('the words are short, ours and plain',()=>{
 for(const [kind,list] of Object.entries(Hits.WORDS))for(const w of list){assert.ok(w.length<=18,w+' is long');assert.match(w,/^[A-Z' ]+!$/,kind);}
});
