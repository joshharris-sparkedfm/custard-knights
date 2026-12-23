const test=require('node:test'),assert=require('node:assert/strict'),C=require('../game/campaign.js');
test('Rind warning priority keeps exact authored tell expiry and releases the punish objective',()=>{
 for(const difficulty of ['easy','medium','hard','steve'])for(const assisted of [false,true]){
  const h=harness('rind');h.c.difficulty(difficulty);h.c.assist(assisted);h.c.begin('rind',h.g,h.api);h.tick(2.5);
  const b=h.c.run.boss;assert.equal(h.g.banner.kind,'hazard');assert.equal(h.g.banner.key,'campaign:rind:boss-tell');assert.equal(h.g.banner.max,b.timer);
  const W=require('../game/warnings.js'),result=W.offer(h.g.banner,{title:'Egg!',sub:'',col:'#FFD23F',t:2.8,max:2.8,kind:'reward',key:'pickup:steve'});
  assert.equal(result.accepted,false);assert.equal(h.g.banner.title,'SPOON SLAM');
  h.p.x=100;h.p.y=100;h.tick(b.timer+.01);assert.equal(h.g.banner.title,'SPOON STUCK');assert.equal(h.g.banner.kind,'objective');
  h.c.finish(false,'fixture');assert.equal(h.g.banner,null);
 }
});
test('Rind phase change and rescue replace obsolete warnings while preserving the real script',()=>{
 const h=harness('rind');h.tick(2.5);h.c.run.boss.hp=4;h.tick(.01);
 assert.equal(h.g.banner.title,'THE SHIELD WALL');assert.equal(h.c.run.boss.step,'stalk');
 h.tick(2.5);assert.equal(h.g.banner.title,'SPOON SWEEP');h.c.run.boss.dead=true;h.tick(.01);
 assert.equal(h.g.banner.kind,'objective');assert.equal(h.c.run.phase,2);
 const time=h.g.time,hp=h.p.hp;h.tick(30);assert.equal(h.g.banner.title,'BRAN IS TRAPPED');assert.equal(h.g.time,time);assert.equal(h.p.hp,hp);assert.equal(h.c.run.warnings.length,0);
 h.c.stop();assert.equal(h.g.banner,null);
});
test('pudding danger is announced before damage and canceled tells get a fresh authored cue key',()=>{
 const h=harness('puddings'),e=h.g.ents.find(e=>e.campaignRole==='stand-raider'),stand=h.c.run.stands[0],shown=[];
 h.api.showBanner=(b,kind,key,cue)=>{shown.push({b,kind,key,cue,hp:stand.hp});h.g.banner={...b,kind,key};};
 h.api.clearBanner=key=>{if(!key||h.g.banner?.key===key)h.g.banner=null;};
 e.x=stand.x;e.y=stand.y;h.c.input(e,.01);
 assert.equal(shown[0].kind,'hazard');assert.equal(shown[0].cue,'alarm');assert.equal(shown[0].hp,4);assert.equal(shown[0].b.max,1.4);
 const originalKey=shown[0].key;e.x+=100;h.c.input(e,.01);assert.equal(h.g.banner,null);assert.equal(stand.hp,4);
 e.x=stand.x;h.c.input(e,.01);assert.notEqual(shown[1].key,originalKey);assert.equal(shown[1].hp,4);
 h.c.input(e,1.4);assert.equal(stand.hp,3);assert.equal(h.g.banner.kind,'objective');assert.equal(shown.at(-1).cue,null);
});
test('all story difficulties preserve health, objectives, checkpoints and legacy spoons',()=>{
 for(const difficulty of Object.keys(C.difficulties))for(const node of C.nodes){
  const h=harness(node.id),before=h.c.save.results;h.c.difficulty(difficulty);
  const g={roundId:'difficulty',ents:[h.api.makeKnight({id:0,human:1})],flows:new Map()};h.c.begin(node.id,g,h.api);
  assert.equal(h.c.run.difficulty,difficulty);assert.equal(g.ents[0].hp,3);assert.deepEqual(h.c.save.results,before);
  for(let k=0;k<180;k++){h.c.tick(1/60);for(const e of g.ents.slice(1)){const i=h.c.input(e,1/60);assert.ok(Number.isFinite(i.mx)&&Number.isFinite(i.my));}}
  assert.ok(h.c.objective().length>0);const restored=C.normalize(JSON.parse(h.storage.data));assert.equal(restored.difficulty,difficulty);
 }
 assert.equal(C.normalize({difficulty:'__proto__'}).difficulty,'medium');
});
// One thumb swings, blocks and dashes, so a phone lost the Shield wall far more often than a keyboard did.
test('by touch the shield wall guards take turns and warn for longer, and keys and pads are as they were',()=>{
 const wall=byTouch=>{
  const h=harness('rind');h.api.byTouch=()=>byTouch;h.c.run.boss.hp=4;h.tick(.01);
  const guards=h.g.ents.filter(e=>e.campaignRole==='shield'),out={most:0,cuts:[],tell:[],sweep:0};
  const since={};guards.forEach((e,i)=>Object.assign(e,{x:h.p.x+(i?90:-90),y:h.p.y,protect:0}));
  for(let i=0;i<60*24;i++){
   h.c.run.elapsed+=1/60;
   for(const e of guards){const was=e.campaignTell,cut=h.c.input(e,1/60).atk;if(!was&&e.campaignTell)since[e.id]=i;if(cut){out.cuts.push([i/60,e.id]);out.tell.push((i+1-since[e.id])/60);}}
   out.most=Math.max(out.most,guards.filter(e=>e.campaignTell).length);
  }
  h.p.x=100;h.p.y=100;h.tick(2.5);out.sweep=h.c.run.boss.timer;return out;
 };
 const keys=wall(false),touch=wall(true),near=(a,b)=>assert.ok(Math.abs(a-b)<.03,a+' and '+b);
 assert.equal(keys.most,2,'both at once, as before');keys.tell.forEach(t=>near(t,.65));near(keys.sweep,1.15);
 assert.equal(touch.most,1,'one at a time');assert.ok(touch.cuts.length>3);touch.tell.forEach(t=>near(t,.8));near(touch.sweep,1.4);
 for(let i=1;i<touch.cuts.length;i++)assert.ok(touch.cuts[i][0]-touch.cuts[i-1][0]>1.3,'time to get back to Block');
 // A guard used to swing while Rind's warning was up: one to block and one to dash, with one thumb.
 for(const byTouch of [false,true]){
  const h=harness('rind');h.api.byTouch=()=>byTouch;h.c.run.boss.hp=4;h.tick(.01);
  const e=h.g.ents.find(e=>e.campaignRole==='shield'),b=h.c.run.boss;Object.assign(e,{x:h.p.x+90,y:h.p.y,protect:0});
  const lifts=(step,timer)=>{Object.assign(b,{step,timer});Object.assign(e,{campaignTell:false,windLock:0});h.c.run.elapsed=2.4-e.id*.35;h.c.input(e,1/60);return !!e.campaignTell;};
  assert.deepEqual([lifts('stalk',2),lifts('stalk',.6),lifts('warn',1),lifts('exhausted',2)],byTouch?[true,false,false,true]:[true,true,true,true]);
 }
 // Only this round changes. The first one is as it was on every device.
 const first=harness('rind');first.api.byTouch=()=>true;first.tick(2.5);near(first.c.run.boss.timer,1.15);
});
// The rule above is only as good as what the page tells it.
test('the page tells the campaign it is touch on a phone, and never for keys or a pad',()=>{
 const page=require('node:fs').readFileSync(require.resolve('../index.html'),'utf8').replace(/\r/g,''),from=page.indexOf('ADVENTURE=CKCampaignIntegration.connect({'),body=page.slice(from,page.indexOf('\n});',from));assert.ok(from>0);
 const told=/(?:^|[,\s])byTouch:(\(\)=>[^,\n]+)/.exec(body);assert.ok(told,'the page says nothing');
 assert.deepEqual(['touch','kbm','pad'].map(INPUT=>new Function('INPUT','return ('+told[1]+')()')(INPUT)),[true,false,false]);
 // And the campaign is handed what the page says, and nothing in between.
 assert.match(require('node:fs').readFileSync(require.resolve('../game/campaign-integration.js'),'utf8'),/function connect\(engine,[^]*campaign\.begin\(id,g,engine,/);
});
test('story STEVE keeps readable fixed boss tells and punish windows; Easy gives longer windows',()=>{
 const windows=[];
 for(const difficulty of ['easy','medium','hard','steve']){
  const h=harness('rind');h.c.difficulty(difficulty);h.c.begin('rind',h.g,h.api);h.c.tick(2.5);const b=h.c.run.boss,target={...b.target};
  windows.push(b.timer);assert.ok(b.timer>=.8);h.p.x=100;h.p.y=100;h.c.tick(b.timer+.01);assert.deepEqual(b.target,target);assert.equal(b.step,'exhausted');assert.ok(b.timer>=2);assert.equal(b.hp,8);
 }
 assert.ok(windows.every((v,i)=>i===0||v<windows[i-1]));
});
function unlockedSave(){const s=C.normalize({});for(const n of C.nodes)s.results[n.id]={spoons:[true,false,false],attempts:1,best:100,assisted:false};return s;}
function harness(id='banquet',options={}){
 const storage={data:null,getItem(){return this.data;},setItem(k,v){this.data=v;}};let finished=[];const c=C.create({storage,onFinish:r=>finished.push(r)});c.restore(unlockedSave());
 const hits=[];const api={makeKnight:o=>({r:22,dead:false,falling:0,inv:0,stun:0,dashT:0,guardLock:0,guard:1.5,vx:0,vy:0,face:0,fx:{},...o}),redraw(){},steer:(e,x,y)=>{const d=Math.hypot(x-e.x,y-e.y)||1;return {x:(x-e.x)/d,y:(y-e.y)/d};},hurt(e,a,d,o){hits.push({e,a,d,o});c.event('hit',{v:e.id,a:a.id,damage:d,src:o.src});e.hp-=d;if(e.hp<=0){e.dead=true;c.event('ko',{v:e.id,a:a.id,src:o.src});}}};
 const g={roundId:'test-round',ents:[api.makeKnight({id:0,human:1,hp:3})],flows:new Map()};c.begin(id,g,api);return {c,g,p:g.ents[0],api,hits,storage,finished,tick(t){g.time-=t;c.tick(t);}};
}
test('main route skips biscuit toll, locked nodes reject launch',()=>{let s=C.normalize({});assert.equal(C.next(s).id,'banquet');assert.equal(C.unlocked(s,'rind'),false);for(const id of ['banquet','puddings','guard'])s=C.award(s,id,{receipt:id,spoons:[true],elapsed:20}).save;assert.equal(C.next(s).id,'bridge');assert.equal(C.unlocked(s,'biscuit'),true);const c=C.create({storage:null});assert.throws(()=>c.begin('rind',{},{}),/locked/);});
test('spoons merge across replays and duplicate receipts never pay twice',()=>{let s=C.normalize({});const a=C.award(s,'banquet',{receipt:'one',spoons:[true,true,false],elapsed:40});assert.deepEqual(a.added,[0,1]);const b=C.award(a.save,'banquet',{receipt:'two',spoons:[true,false,true],elapsed:35});assert.deepEqual(b.save.results.banquet.spoons,[true,true,true]);assert.deepEqual(b.added,[2]);assert.equal(b.save.results.banquet.best,35);const duplicate=C.award(b.save,'banquet',{receipt:'two',spoons:[true,true,true]});assert.equal(duplicate.applied,false);assert.equal(duplicate.save.results.banquet.attempts,2);});
test('save normalization tolerates corruption, malformed spoons and missing versions',()=>{assert.deepEqual(C.normalize({results:{banquet:{spoons:['true',true,1],attempts:-1,best:'bad'}}}).results.banquet,{spoons:[false,true,false],attempts:0,best:null,assisted:false});const c=C.create({storage:{getItem(){return '{broken';},setItem(){throw Error('full');}}});assert.equal(c.next().id,'banquet');c.select('banquet');assert.equal(c.saveError,true);});
function bonkEnemies(h){for(const e of h.g.ents.filter(e=>!e.human&&!e.dead)){e.dead=true;h.c.event('ko',{v:e.id,a:0,src:'sword'});assert.equal(e.respawn,Infinity);}}
function openPantry(h){const q=h.c.run.cage;h.g.grid[q.r][q.c]='.';h.g.crateHp[q.r*32+q.c]=0;h.c.event('crate',{c:q.c,r:q.r,destroyed:true});}
function escortCooks(h){for(let i=0;i<1500&&h.c.run.phase===1;i++){const s=h.c.run.staff.find(s=>!s.rescued);h.p.x=s.x+60;h.p.y=s.y;h.tick(1/60);}assert.equal(h.c.run.phase,2);}
test('banquet needs the actual destroyed barricade plus guards before any civilian can move',()=>{
 const h=harness(),q=h.c.run.cage;h.p.score=100;h.p.x=1100;h.tick(2);assert.equal(h.c.run.phase,0);assert.equal(h.c.run.status,'playing');assert.equal(h.g.ents.length,3);assert.equal(h.c.run.staff.length,3);assert.equal(h.g.crateHp[q.r*32+q.c],3);
 h.c.event('crate',{c:q.c+1,r:q.r,destroyed:true});h.c.event('crate',{c:q.c,r:q.r,destroyed:false});h.c.event('crate',{c:q.c,r:q.r,destroyed:true});assert.equal(h.c.run.barricadeOpen,false);
 bonkEnemies(h);h.tick(2);assert.equal(h.c.run.phase,0);assert.match(h.c.objective(),/Swing at barricade/);openPantry(h);h.tick(.1);assert.equal(h.c.run.phase,1);assert.ok(h.c.run.staff.every(s=>!s.following&&!s.rescued));assert.match(h.c.objective(),/0\/3 cooks safe/);
});
test('banquet escort needs proximity, routes through the open doorway and never treats cooks as combatants',()=>{
 const h=harness();openPantry(h);h.tick(.1);assert.equal(h.c.run.phase,0);bonkEnemies(h);h.tick(.1);const s=h.c.run.staff[0],start={x:s.x,y:s.y};h.tick(5);assert.deepEqual({x:s.x,y:s.y},start);
 h.p.x=s.x;h.p.y=s.y;h.tick(.2);assert.equal(s.following,true);assert.ok(s.x>start.x);const after={x:s.x,y:s.y};h.p.x=1100;h.p.y=420;h.tick(2);assert.equal(s.waiting,true);assert.deepEqual({x:s.x,y:s.y},after);assert.equal(h.c.run.phase,1);
 for(let i=0;i<1800&&h.c.run.phase===1;i++){const cook=h.c.run.staff.find(c=>!c.rescued);h.p.x=cook.x+60;h.p.y=cook.y;h.tick(1/60);for(const c of h.c.run.staff){if(c.x>=720&&c.x<=800)assert.equal(c.y,420);assert.equal(h.g.ents.includes(c),false);}}
 assert.equal(h.c.run.phase,2);assert.ok(h.c.run.staff.every(c=>c.rescued));assert.equal(h.g.ents.filter(e=>!e.human&&!e.dead).length,2);assert.match(h.c.objective(),/2 guards left/);
});
test('banquet requires a real reinforcement defeat, six seconds in pantry, then a deliberate two-handed rescue',()=>{
 const h=harness();bonkEnemies(h);openPantry(h);h.tick(.1);escortCooks(h);h.p.x=1100;h.p.y=420;h.tick(8);assert.equal(h.c.run.hold,0);assert.equal(h.c.run.phase,2);
 h.p.x=960;h.tick(6);assert.equal(h.c.run.phase,2);assert.equal(h.c.run.status,'playing');bonkEnemies(h);h.tick(.1);assert.equal(h.c.run.phase,3);assert.equal(h.c.run.hold,0);h.tick(2);assert.equal(h.c.run.status,'playing');h.p.x=1100;
 h.c.playerInput({atk:true});h.tick(3.5);assert.equal(h.c.run.hold,0);
 h.c.playerInput({atk:false});const grab=h.c.playerInput({mx:1,my:1,atk:true,block:true,dash:true});
 assert.deepEqual(grab,{mx:0,my:0,atk:false,block:false,dash:false});
 h.tick(1);assert.equal(h.p.rescue.lay,1);assert.ok(h.p.rescue.reach>.5);assert.ok(h.c.run.staff[2].x<1170);
 h.p.x=960;h.tick(.1);assert.equal(h.c.run.hold,0);assert.equal(h.p.rescue,null);
 h.p.x=1100;h.p.dashT=-.001;h.c.playerInput({atk:true});h.tick(1.6);
 h.c.playerInput({atk:false});h.tick(.8);assert.equal(h.finished.length,0);
 h.c.playerInput({atk:true});h.tick(1.5);assert.equal(h.finished[0].won,true);assert.deepEqual(h.finished[0].spoons,[true,true,true]);assert.equal(h.finished.length,1);
 h.c.begin('banquet',h.g,h.api);assert.equal(h.c.run.phase,0);assert.equal(h.c.run.barricadeOpen,false);assert.equal(h.c.run.staff.filter(s=>s.rescued).length,0);assert.deepEqual(h.c.save.results.banquet.spoons,[true,true,true]);
});
test('pudding attackers warn and damage stands; bonking all wave enemies is needed',()=>{const h=harness('puddings');const e=h.g.ents[1],s=h.c.run.stands[0];e.x=s.x;e.y=s.y;h.c.input(e,.1);assert.equal(s.hp,4);assert.ok(h.c.run.warnings.length);h.c.input(e,1.5);assert.equal(s.hp,3);for(const e of h.g.ents.slice(1))e.dead=true;h.tick(.1);assert.equal(h.c.run.wave,2);assert.equal(h.c.run.status,'playing');for(const e of h.g.ents.slice(1))e.dead=true;h.tick(.1);assert.equal(h.finished[0].won,true);assert.equal(h.finished[0].spoons[1],false);});
test('destroying every pudding stand fails without awarding completion',()=>{const h=harness('puddings');h.c.run.stands.forEach(s=>s.hp=0);h.tick(.1);assert.equal(h.finished[0].won,false);assert.deepEqual(h.finished[0].spoons,[false,false,false]);});
test('the instructor raises the bow before firing on the correct side, including behind the firing line',()=>{
 for(const [dx,dy] of [[-240,0],[260,0],[0,184],[0,-184],[11,8]]){
  const h=harness('biscuit'),a=h.c.run.archer;
  h.p.x=a.x+dx;h.p.y=a.y+dy;h.tick(1.27);
  assert.ok(a.nock>.5);assert.equal(h.g.proj.length,0);
  h.tick(.25);const [q]=h.g.proj;
  assert.equal(a.nock,0);assert.equal(a.fired,'bow');
  assert.ok(q.vx*dx+q.vy*dy>0);
  assert.ok(Math.hypot(q.x-h.p.x,q.y-h.p.y)<Math.hypot(dx,dy));
  assert.ok(Math.abs((q.x-a.x)*dy-(q.y-a.y)*dx)<1e-6);
  assert.ok(!a.wpn);
 }
});
test('arrow trial counts actual reflections, grants extra-feat window, keeps archer alive',()=>{const h=harness('biscuit');h.tick(2);assert.equal(h.g.proj.length,1);h.g.ents[1].dead=true;h.c.event('ko',{v:1,a:0,src:'bow'});assert.equal(h.g.ents[1].dead,false);for(let i=0;i<3;i++)h.c.event('reflect',{id:0});h.tick(.1);assert.equal(h.c.run.status,'playing');assert.ok(h.c.run.exitT>h.c.run.elapsed);for(let i=0;i<2;i++)h.c.event('reflect',{id:0});h.tick(.1);assert.equal(h.finished[0].won,true);assert.equal(h.finished[0].spoons[1],true);});
test('three returned arrows win the Biscuit Test, whatever the extra seconds bring',()=>{
 const ends={
  bonked:h=>{h.p.hp=0;h.p.dead=true;h.c.event('ko',{v:0,a:1,src:'bow'});},
  'out of time':h=>{h.g.time=0;h.tick(.1);},
  'told to give up':h=>h.c.finish(false,'Left.'),
 };
 for(const [name,end] of Object.entries(ends)){
  const h=harness('biscuit');delete h.c.save.results.biscuit;h.c.event('hit',{v:0,a:1,damage:1,src:'bow'});
  for(let i=0;i<3;i++)h.c.event('reflect',{id:0});h.tick(.1);assert.equal(h.g.banner.title,'PRACTICE COMPLETE');
  end(h);assert.equal(h.finished.length,1,name);assert.equal(h.finished[0].won,true,name);
  assert.deepEqual(h.finished[0].spoons,[true,false,false],name);assert.deepEqual(h.c.save.results.biscuit.spoons,[true,false,false],name);
 }
 for(const [name,go] of Object.entries({'back to the map':h=>h.c.stop(),'try again':h=>h.c.begin('biscuit',h.g,h.api)})){
  const h=harness('biscuit');delete h.c.save.results.biscuit;for(let i=0;i<3;i++)h.c.event('reflect',{id:0});h.tick(.1);
  go(h);assert.deepEqual(h.c.save.results.biscuit?.spoons,[true,false,false],name);assert.equal(h.finished.length,0,name);
  assert.deepEqual(C.normalize(JSON.parse(h.storage.data)).results.biscuit.spoons,[true,false,false],name);
 }
 const short=harness('biscuit');delete short.c.save.results.biscuit;for(let i=0;i<2;i++)short.c.event('reflect',{id:0});short.p.dead=true;short.c.event('ko',{v:0,a:1,src:'bow'});
 assert.equal(short.finished[0].won,false,'two arrows is still a loss');
});
test('a Biscuit Test win is saved the moment it is won, and counted once when the run ends',()=>{
 const kept=h=>C.normalize(JSON.parse(h.storage.data));
 for(const [name,before] of Object.entries({'first win':undefined,'been here before':{spoons:[true,false,false],attempts:2,best:1,assisted:false}})){
  const played=before?before.attempts:0,start=()=>{const h=harness('biscuit');if(before)h.c.save.results.biscuit={...before};else delete h.c.save.results.biscuit;h.c.select('biscuit');return h;};
  const h=start();h.c.event('reflect',{id:0});h.c.event('reflect',{id:0});h.tick(.1);
  assert.equal(kept(h).results.biscuit?.attempts||0,played,name+': two arrows save nothing');
  h.c.event('reflect',{id:0});h.tick(.1);assert.equal(h.c.run.status,'playing');assert.equal(h.finished.length,0);
  // The tab closes here: whatever is on the disk now is all there will ever be.
  assert.deepEqual(kept(h).results.biscuit.spoons,[true,false,false],name);assert.equal(kept(h).results.biscuit.attempts,played+1,name);
  h.tick(1);assert.equal(kept(h).results.biscuit.attempts,played+1,name+': saved once, not every frame');
  h.c.event('reflect',{id:0});h.c.event('reflect',{id:0});h.tick(.1);
  assert.equal(h.finished.length,1);assert.deepEqual(h.finished[0].added,before?[1,2]:[0,1,2],name+': the results still name every new spoon');
  const end=kept(h);assert.deepEqual(end.results.biscuit.spoons,[true,true,true],name);assert.equal(end.results.biscuit.attempts,played+1,name+': one run, one attempt');
  assert.equal(end.receipts.filter(r=>r===h.finished[0].receipt).length,1);if(before)assert.equal(end.results.biscuit.best,1);
  const left=start();for(let i=0;i<3;i++)left.c.event('reflect',{id:0});left.tick(.1);left.c.stop();
  assert.equal(kept(left).results.biscuit.attempts,played+1,name+': leaving does not count it twice');
 }
});
test('bridge sequential checkpoints survive falls; third fall fails',()=>{const h=harness('bridge');h.p.x=1100;h.tick(.1);assert.equal(h.c.run.route,0);h.p.x=440;h.tick(.1);assert.equal(h.c.run.route,1);h.p.dead=true;h.c.event('ko',{v:0,src:'pit'});assert.equal(h.c.run.status,'playing');h.p.dead=false;h.c.event('respawn',{id:0});assert.equal(h.p.x,440);for(let i=0;i<2;i++)h.c.event('ko',{v:0,src:'pit'});assert.equal(h.finished[0].won,false);});
test('bridge cannot finish by skipping gates; dash feat requires crossing the whole gap',()=>{const h=harness('bridge');h.p.x=300;h.p.dashT=.12;h.tick(.1);assert.notEqual(h.c.run.gapDash,true);h.p.x=380;h.tick(.1);assert.equal(h.c.run.gapDash,true);for(const x of [440,760,1100]){h.p.x=x;h.tick(.1);}h.tick(3);assert.equal(h.finished[0].won,true);assert.deepEqual(h.finished[0].spoons,[true,true,true]);});
function advanceTools(h){for(let i=0;i<100&&h.c.run.phase===0;i++){h.p.x=h.c.run.tools.x;h.p.y=h.c.run.tools.y;h.tick(.1);}assert.equal(h.c.run.phase,1);}
test('Stirling advances tools through player proximity, without a mandatory block or friendly damage target',()=>{
 const h=harness('stirling');h.tick(8);assert.equal(h.c.run.tools.x,340);assert.equal(h.c.run.phase,0);
 for(let i=0;i<3;i++)h.c.event('block',{id:0});h.tick(.1);assert.equal(h.c.run.phase,0);
 h.p.x=340;h.tick(.5);assert.equal(h.c.run.tools.x,385);h.p.x=180;h.tick(1);assert.equal(h.c.run.tools.x,385);
 advanceTools(h);assert.equal(h.c.run.tools.delivered,true);assert.equal(h.c.run.accessClear,false);assert.equal(h.g.grid[9][21],'#');
 assert.equal(h.g.ents.some(e=>e.name==='Sir Stirling'),false);assert.equal(h.g.ents[1].name,'Captain Whisk');assert.ok(h.c.run.support.blocked>0);
 h.c.event('parry',{id:0});bonkEnemies(h);h.tick(.1);assert.equal(h.c.run.phase,2);assert.equal(h.c.run.accessClear,true);assert.equal(h.g.grid[9][21],'#');assert.equal(h.c.run.serviceOpen,false);
 h.p.x=720;h.g.ents.slice(1).forEach(e=>e.dead=true);h.tick(8.1);assert.equal(h.finished[0].won,true);assert.equal(h.finished[0].spoons[1],true);
});
test('Stirling can finish all support stages without one block; interruption resets the tools hold',()=>{
 const h=harness('stirling');advanceTools(h);bonkEnemies(h);h.tick(.1);assert.equal(h.c.run.phase,2);
 h.p.x=720;h.p.y=440;h.g.ents[1].x=720;h.g.ents[1].y=440;h.tick(1);assert.equal(h.c.run.hold,0);assert.match(h.c.objective(),/contested/);
 h.g.ents.slice(1).forEach(e=>e.dead=true);h.tick(2);assert.equal(h.c.run.hold,2);h.p.x=500;h.tick(.1);assert.equal(h.c.run.hold,0);
 h.p.x=720;h.tick(7.9);assert.equal(h.c.run.status,'playing');h.tick(.2);assert.equal(h.finished[0].won,true);assert.equal(h.c.run.blocks,0);assert.equal(h.c.run.serviceOpen,true);assert.equal(h.g.grid[9][21],'.');assert.equal(h.finished[0].spoons[1],false);
});
test('Stirling prevents scheduled north-lane combat arrivals without becoming an enemy',()=>{
 const h=harness('stirling');h.tick(3);assert.equal(h.c.run.support.blocked,1);assert.equal(h.g.ents.length,1);
 // Diagnostic removal of support proves that the intercepted arrival would
 // join combat. Ordinary play guarantees covering; it adds no escort tax.
 h.c.run.support.covering=false;h.tick(3);assert.equal(h.g.ents[1].name,'North lane pursuer');assert.equal(h.g.ents[1].campaignRole,'raider');
});
test('legacy Stirling checkpoints reconstruct delivered tools and access without replaying earlier support',()=>{
 for(const phase of [1,2])for(const assisted of [false,true]){
  const h=harness('stirling');h.c.assist(assisted);h.c.restore({...h.c.save,checkpoint:{id:'stirling',phase}});h.c.begin('stirling',h.g,h.api,true);
  assert.equal(h.c.run.phase,phase);assert.equal(h.c.run.tools.delivered,true);assert.equal(h.c.run.tools.x,720);assert.equal(h.g.grid[9][21],'#');assert.equal(h.c.run.accessClear,phase===2);
  assert.equal(h.c.run.resumed,true);assert.ok(h.c.run.support);assert.equal(h.p.hp,assisted?5:3);assert.equal(h.g.ents.some(e=>e.name==='Sir Stirling'),false);
  if(phase===1){bonkEnemies(h);h.tick(.1);}bonkEnemies(h);h.p.x=720;h.p.y=440;h.tick(8.1);assert.equal(h.finished[0].won,true);assert.equal(h.finished[0].spoons[2],false);
 }
});
test('Steve cage opens only at the actual crate; egg and route are required',()=>{const h=harness('steve');h.c.event('crate',{c:8,r:8,destroyed:true});assert.equal(h.g.pickups.length,0);h.g.grid[8][9]='.';h.c.event('crate',{c:9,r:8,destroyed:true});assert.equal(h.g.pickups[0].kind,'steve');h.p.x=580;h.p.y=300;h.tick(.1);assert.equal(h.c.run.route,0);h.p.fx.steve=10;for(const point of h.c.run.gates){h.p.x=point.x;h.p.y=point.y;h.tick(.1);}assert.equal(h.finished[0].won,true);});
test('Steve service route preserves ordered gates, cage timing, egg reacquisition and one terminal result',()=>{
 const h=harness('steve');assert.deepEqual(h.c.run.gates.map(({x,y,r})=>({x,y,r})),[{x:580,y:300,r:65},{x:820,y:540,r:65},{x:1100,y:440,r:75}]);
 assert.match(h.c.objective(),/Swing.*cage.*bowl winch/);h.tick(12);openPantry(h);assert.equal(h.c.run.eggOpened,12);
 const opened=h.c.run.eggOpened;h.g.pickups=[];h.tick(.1);assert.equal(h.g.pickups[0].kind,'steve');assert.equal(h.g.pickups[0].x,h.c.run.cage.x);assert.match(h.c.objective(),/egg at cage.*bowl winch/);
 h.p.fx.steve=10;Object.assign(h.p,h.c.run.gates[2]);h.tick(.1);assert.equal(h.c.run.route,0);assert.match(h.c.objective(),/Gate 1\/3.*Shed exit.*bowl winch/);
 Object.assign(h.p,h.c.run.gates[0]);h.tick(.1);assert.equal(h.c.run.route,1);assert.match(h.c.objective(),/Gate 2\/3.*Channel bend/);
 const route=h.c.run.route;h.c.run.route=2;assert.equal(h.c.objective(),'Gate 3/3 · Bowl winch');h.c.run.route=route;
 h.p.fx.steve=0;h.g.pickups=[];Object.assign(h.p,h.c.run.gates[1]);h.tick(2.1);assert.equal(h.c.run.route,1);assert.equal(h.g.pickups.length,1);assert.equal(h.c.run.eggOpened,opened);
 h.p.fx.steve=10;for(const q of h.c.run.gates.slice(1)){Object.assign(h.p,q);h.tick(.1);}assert.equal(h.finished.length,1);assert.deepEqual(h.finished[0].spoons,[true,true,true]);h.c.finish(true);assert.equal(h.finished.length,1);
 const slow=harness('steve');openPantry(slow);slow.tick(60.1);slow.p.fx.steve=10;for(const q of slow.c.run.gates){Object.assign(slow.p,q);slow.tick(.1);}assert.equal(slow.finished[0].spoons[1],false);
});
test('Rind telegraphs fixed target, provides punish window and sweep hurts allies',()=>{const h=harness('rind'),b=h.c.run.boss;h.p.inv=0;h.tick(2.5);assert.equal(b.step,'warn');const target={...b.target};h.p.x=180;h.p.y=600;h.tick(1.2);assert.equal(b.step,'exhausted');assert.deepEqual(b.target,target);assert.equal(h.hits.length,0);b.hp=4;h.tick(.1);assert.equal(h.c.run.phase,1);const ally=h.g.ents[2];ally.inv=0;ally.protect=0;ally.x=h.p.x;ally.y=h.p.y;h.tick(2.5);h.p.x=360;h.tick(1.2);assert.ok(h.hits.some(hit=>hit.e===ally));assert.equal(h.c.run.guardsHit,1);assert.equal(h.storage.data.includes('"phase":1'),true);});
test('Rind defeat leads to a real safe cut, then visible guard-clear/support movement before one result',()=>{
 const h=harness('rind');h.c.run.boss.dead=true;h.c.event('ko',{v:1,a:0,src:'heavy'});assert.equal(h.c.run.phase,2);assert.equal(h.c.run.status,'playing');assert.equal(h.g.campaignRescuePaused,true);
 h.c.event('crate',{c:22,r:8,destroyed:false});h.c.event('crate',{c:22,r:8,destroyed:true});assert.equal(h.c.run.rescue.freed,false,'a story/event call cannot replace actual tile destruction');assert.equal(h.finished.length,0);
 h.g.grid[8][22]='.';h.c.event('crate',{c:22,r:8,destroyed:true});assert.equal(h.c.run.rescue.freed,true);assert.equal(h.c.run.status,'playing');assert.equal(h.finished.length,0);const guardX=h.c.run.rescue.guard.x;
 h.tick(.5);assert.ok(h.c.run.rescue.guard.x>guardX);assert.equal(h.c.run.rescue.rind.supporting,false);assert.equal(h.finished.length,0);
 h.tick(2.4);assert.equal(h.c.run.phase,3);assert.equal(h.c.run.rescue.settled,true);assert.equal(h.c.run.rescue.rind.supporting,true);assert.equal(h.g.campaignRescuePaused,false);assert.deepEqual(h.c.save.checkpoint,{id:'rind',phase:3});assert.equal(h.finished.length,0);assert.equal(h.c.finish(true),null);completeFinale(h);assert.equal(h.finished[0].won,true);h.c.finish(true);assert.equal(h.finished.length,1);
});
test('boss and support checkpoint resume reset scripts and cannot earn full-run flawless spoon',()=>{
 for(const id of ['rind','stirling']){const h=harness(id);h.c.restore({...h.c.save,checkpoint:{id,phase:1}});const g={roundId:'resume',ents:[h.api.makeKnight({id:0,human:1})],flows:new Map()};h.c.begin(id,g,h.api,true);assert.equal(h.c.run.phase,1);assert.equal(h.c.run.resumed,true);
  if(id==='rind'){const live={...h,g,p:g.ents[0],tick(t){g.time-=t;h.c.tick(t);}};h.c.run.boss.dead=true;h.c.event('ko',{v:h.c.run.boss.id,a:0,src:'heavy'});openPantry(live);live.tick(3);completeFinale(live);}else h.c.finish(true);assert.equal(h.finished[0].spoons[2],false);
 }
});
test('rescue checkpoint resumes with marked living skin and no boss replay',()=>{const h=harness('rind');h.c.restore({...h.c.save,checkpoint:{id:'rind',phase:2}});const g={roundId:'resume-rescue',ents:[h.api.makeKnight({id:0,human:1})],flows:new Map()};h.c.begin('rind',g,h.api,true);assert.equal(h.c.run.phase,2);assert.equal(g.grid[8][22],'x');assert.ok(g.ents.slice(1).every(e=>e.dead));assert.equal(g.campaignRescuePaused,true);assert.deepEqual({x:g.ents[0].x,y:g.ents[0].y},{x:720,y:520});assert.equal(h.c.run.rescue.guard.name,C.crossingGuard.name);assert.equal(h.c.run.rescue.freed,false);assert.equal(h.finished.length,0);});
test('assistance modifies only campaign health and authored timing',()=>{const h=harness('rind');h.c.assist(true);const g={roundId:'assist',ents:[h.api.makeKnight({id:0,human:1})],flows:new Map()};h.c.begin('rind',g,h.api);assert.equal(g.ents[0].campaignMaxHp,5);h.c.tick(2.5);assert.equal(h.c.run.boss.timer,1.5);h.c.tick(1.6);assert.equal(h.c.run.boss.timer,3.8);});
test('replaying another node never erases an unfinished boss checkpoint',()=>{const h=harness('banquet');h.c.restore({...h.c.save,checkpoint:{id:'rind',phase:1}});h.c.finish(true);assert.deepEqual(h.c.save.checkpoint,{id:'rind',phase:1});const g={roundId:'replay',ents:[h.api.makeKnight({id:0,human:1})],flows:new Map()};h.c.begin('banquet',g,h.api,false);h.c.finish(false);assert.deepEqual(h.c.save.checkpoint,{id:'rind',phase:1});assert.equal(h.c.run.result.checkpoint,null);});
test('campaign backup merge preserves independent spoons and completed chapter ownership',()=>{let a=C.normalize({results:{banquet:{spoons:[true,true,false],attempts:3,best:40}}});const b=C.normalize({results:{banquet:{spoons:[true,false,true],attempts:1,best:35},puddings:{spoons:[true,true,true],attempts:2,best:80}}});const merged=C.merge(a,b);assert.deepEqual(merged.results.banquet.spoons,[true,true,true]);assert.equal(merged.results.banquet.attempts,3);assert.equal(merged.results.banquet.best,35);assert.equal(merged.selected,'guard');assert.deepEqual(merged.results.puddings.spoons,[true,true,true]);});
test('displacing a pudding raider cancels its attack; returning starts a complete fresh warning',()=>{const h=harness('puddings'),e=h.g.ents[1],s=h.c.run.stands[0];e.x=s.x;e.y=s.y;h.c.input(e,1.2);assert.ok(e.standTimer<.3);e.x+=160;h.c.input(e,.1);assert.equal(e.standTimer,0);assert.equal(h.c.run.warnings.some(w=>w.actor===e.id),false);e.x=s.x;h.c.input(e,.3);assert.equal(s.hp,4);assert.ok(e.standTimer>1);assert.equal(h.c.run.warnings.filter(w=>w.actor===e.id).length,1);e.stun=.3;h.c.input(e,.2);assert.equal(e.standTimer,0);assert.equal(h.c.run.warnings.some(w=>w.actor===e.id),false);});
test('destroyed pudding target cannot transfer an almost-ready hit to another stand',()=>{const h=harness('puddings'),e=h.g.ents[1],s=h.c.run.stands[0],other=h.c.run.stands[1];e.x=s.x;e.y=s.y;h.c.input(e,1.2);s.hp=0;e.x=other.x;e.y=other.y;h.c.input(e,.3);assert.equal(other.hp,4);assert.ok(e.standTimer>1);assert.equal(e.standTarget,other);});
test('Rind timing cues match normal and assisted attack windows without changing target',()=>{for(const assisted of [false,true]){const h=harness('rind');h.c.assist(assisted);h.tick(2.5);const b=h.c.run.boss,target={...b.target};assert.equal(b.warnMax,assisted?1.5:1.15);h.p.x=180;h.p.y=600;h.tick(b.warnMax/2);assert.equal(b.step,'warn');assert.equal(h.hits.length,0);assert.deepEqual(b.target,target);h.tick(b.warnMax/2+.01);assert.equal(b.step,'exhausted');assert.equal(b.recoveryMax,assisted?3.8:2.8);assert.equal(h.c.run.effects.length,1);assert.deepEqual({x:h.c.run.effects[0].x,y:h.c.run.effects[0].y},target);}});

test('safe rescue scrubs residual attacks/hazards at KO, holds a finite clock and has no friendly combat targets',()=>{
 for(const assisted of [false,true]){
  const h=harness('rind');h.c.assist(assisted);h.c.begin('rind',h.g,h.api);const b=h.c.run.boss;
  for(const key of ['proj','bombs','mines','bees','flock','bananas','pickups'])h.g[key]=[{owner:b,life:10}];
  h.g.holes=[{c:10,r:10,open:1,t:0}];h.g.grid[10][10]='o';h.g.ev={kind:'meteors',owner:b};h.g.mayhem={kind:'gust'};h.g.rareEvent={kind:'mcginley'};h.g.banner={kind:'hazard',key:'residual'};
  h.c.run.warnings=[{actor:b.id,t:10}];h.c.run.effects=[{t:10}];
  for(const e of h.g.ents)Object.assign(e,{swing:1,charge:1,holdT:1,atkBuf:1,dashBuf:1,dashT:1,dashAtkT:1,atkWas:true,blocking:true,vx:30,vy:20,wpn:{kind:'bow'},fx:{bees:10,banana:10,norr:10},lvl:{},campaignTell:true});
  b.dead=true;h.c.event('ko',{v:b.id,a:0,src:'heavy'});assert.equal(h.c.run.phase,2,'cleanup happens on the actual KO before the next engine passes');
  for(const key of ['proj','bombs','mines','bees','flock','bananas','pickups'])assert.deepEqual(h.g[key],[],key);
  assert.deepEqual(h.g.holes,[]);assert.equal(h.g.grid[10][10],'.');for(const key of ['ev','mayhem','rareEvent'])assert.equal(h.g[key],null);assert.deepEqual(h.c.run.warnings,[]);assert.deepEqual(h.c.run.effects,[]);
  for(const e of h.g.ents){for(const key of ['swing','charge','holdT','atkBuf','dashBuf','dashT','dashAtkT','vx','vy'])assert.equal(e[key],0,key);assert.equal(e.blocking,false);assert.equal(e.atkWas,false);assert.deepEqual(e.fx,{});assert.equal(e.wpn,null);if(!e.human){assert.equal(e.dead,true);assert.equal(e.respawn,Infinity);assert.deepEqual(h.c.input(e,.1),{mx:0,my:0,atk:false,dash:false,block:false,faceTo:null});}}
  assert.equal(h.g.ents.includes(h.c.run.rescue.guard),false);assert.equal(h.g.ents.includes(h.c.run.rescue.rind),false);assert.equal(h.p.hp,assisted?5:3);
  const time=h.g.time,hp=h.p.hp;assert.ok(Number.isFinite(time)&&time>0);for(let i=0;i<180;i++)h.tick(1);assert.equal(h.g.time,time);assert.equal(h.p.hp,hp);assert.equal(h.c.run.status,'playing');assert.equal(h.finished.length,0);assert.equal(h.c.run.hits,0);assert.equal(h.g.quietStory,false);
 }
});
test('safe clock flag resets after stop, failure, another encounter and a fresh quiet arena',()=>{
 const h=harness('rind');h.c.restore({...h.c.save,checkpoint:{id:'rind',phase:2}});h.c.begin('rind',h.g,h.api,true);h.c.stop();assert.equal(h.g.campaignRescuePaused,false);
 h.c.begin('rind',h.g,h.api,true);h.p.dead=true;h.c.event('ko',{v:0,src:'sword'});assert.equal(h.g.campaignRescuePaused,false);assert.equal(h.finished.at(-1).won,false);assert.deepEqual(h.c.save.checkpoint,{id:'rind',phase:2});
 h.c.begin('rind',h.g,h.api,true);h.c.begin('guard',h.g,h.api);assert.equal(h.g.campaignRescuePaused,false);const time=h.g.time;h.tick(1);assert.equal(h.g.time,time-1);
 h.c.begin('rind',h.g,h.api,true);h.c.beginPrelude(h.g,h.api);assert.equal(h.g.campaignRescuePaused,false);assert.equal(h.g.quietStory,true);
});
test('engine countdown skip is scoped to campaign rescue and never changes ordinary arena timers',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),source=fs.readFileSync(require.resolve('../index.html'),'utf8');
 const guard=source.match(/if\(!G\.quietStory[^;]*G\.time-=dt;/)[0];
 for(const campaign of [false,true])for(const paused of [false,true])for(const quiet of [false,true]){
  const state={G:{quietStory:quiet,campaign,campaignRescuePaused:paused,time:100},dt:1};vm.runInNewContext(guard,state);assert.equal(state.G.time,quiet||campaign&&paused?100:99);
 }
});

function completeFinale(h){
 const f=h.c.run.finale;h.g.grid[f.jam.r][f.jam.c]='.';h.c.event('crate',{c:f.jam.c,r:f.jam.r,destroyed:true});bonkEnemies(h);h.tick(3);Object.assign(h.p,f.winch);h.c.playerInput({atk:false,mx:0,my:0});h.c.playerInput({atk:true,mx:0,my:0});h.tick(4);assert.equal(f.diverting,true);assert.equal(h.c.run.status,'playing');h.tick(2);
}
test('a shared bun weakens only the sluice jam, including on checkpoint reload',()=>{
 for(const shared of [true,false]){
  const h=harness('rind');
  h.c.restore({...h.c.save,sharedBun:shared,checkpoint:{id:'rind',phase:3}});
  h.c.begin('rind',h.g,h.api,true);
  const f=h.c.run.finale;
  assert.equal(f.cracked,shared);
  assert.equal(h.g.crateHp[10*32+24],shared?2:3);
  assert.equal(h.g.grid[10][24],'x');
  assert.equal(f.jammed,true);
  assert.equal(f.hold,0);
  assert.equal(h.c.run.guardsHit,0);
  assert.equal(h.c.run.hits,0);
 }
});
function phaseThree(){const h=harness('rind');const save={...h.c.save,results:{...h.c.save.results},checkpoint:{id:'rind',phase:3}};delete save.results.rind;h.c.restore(save);h.c.begin('rind',h.g,h.api,true);return h;}
test('checkpoint allowlist admits only Rind3 and reconstructs the intact finale before any boss branch',()=>{
 for(const id of ['stirling','rind','guard','__proto__'])for(const phase of [0,1,2,3,4,'3']){const cp=C.normalize({checkpoint:{id,phase}}).checkpoint;assert.equal(!!cp,(id==='stirling'&&[1,2].includes(phase))||(id==='rind'&&[1,2,3].includes(phase)));}
 const h=phaseThree();assert.equal(h.c.run.phase,3);assert.equal(h.c.run.boss,null);assert.equal(h.g.grid[8][22],'.');assert.equal(h.c.run.rescue.freed,true);assert.equal(h.c.run.finale.jammed,true);assert.equal(h.c.run.finale.toolsReady,true);assert.equal(h.g.time,120);assert.equal(h.p.hp,3);assert.equal(h.c.run.resumed,true);assert.equal(h.c.run.guardsHit,0);assert.equal(h.c.run.hits,0);assert.equal(h.finished.length,0);assert.equal(C.checkpointLabel(h.c.save.checkpoint),'Divert the siege bowl');
 h.c.restore({...h.c.save,assist:true});h.c.begin('rind',h.g,h.api,true);assert.equal(h.p.hp,5);assert.equal(h.g.time,120);
 const completed={...h.c.save,results:{...h.c.save.results,rind:{spoons:[true,true,true],attempts:4,best:90}}};assert.equal(C.merge(completed,completed).checkpoint,null);
});
test('winch requires real jam cut, a released then held Swing, supplied tools and an uncontested circle',()=>{
 const h=phaseThree(),f=h.c.run.finale;Object.assign(h.p,f.winch);h.c.playerInput({atk:true});h.tick(5);assert.equal(f.hold,0);assert.equal(f.diverting,false);assert.equal(h.c.finish(true),null);assert.equal(h.finished.length,0);assert.equal(h.c.save.results.rind,undefined);
 h.c.event('crate',{c:f.jam.c,r:f.jam.r,destroyed:true});assert.equal(f.jammed,true);h.g.grid[f.jam.r][f.jam.c]='.';h.c.event('crate',{c:f.jam.c,r:f.jam.r,destroyed:true});assert.equal(f.jammed,false);h.c.playerInput({atk:true});h.tick(5);assert.equal(f.hold,0);
 bonkEnemies(h);h.tick(.01);h.c.playerInput({atk:false});h.c.playerInput({atk:true,mx:1});h.tick(2);assert.equal(f.hold,2);h.c.playerInput({atk:false});h.tick(.1);assert.equal(f.hold,0);
 h.c.playerInput({atk:true});h.tick(2);h.p.x=f.winch.x+f.winch.r;h.tick(.1);assert.equal(f.hold,0);Object.assign(h.p,f.winch);
 h.c.playerInput({atk:true});h.tick(2);const e=h.g.ents.find(e=>!e.human);e.dead=false;e.x=f.winch.x;e.y=f.winch.y;h.tick(.1);assert.equal(f.hold,0);assert.equal(f.contested,true);bonkEnemies(h);h.tick(.1);h.c.playerInput({atk:false});h.tick(.01);
 h.c.playerInput({atk:true});h.tick(3.9);assert.equal(h.finished.length,0);assert.equal(f.bowlProgress,0);h.tick(.1);assert.equal(f.channelOpen,true);assert.equal(f.diverting,true);assert.equal(h.c.save.results.rind,undefined);h.tick(1);assert.equal(f.bowlProgress,.5);assert.equal(h.finished.length,0);h.tick(1);assert.equal(h.finished[0].won,true);assert.deepEqual(h.finished[0].spoons,[true,false,false]);assert.equal(h.finished.length,1);h.c.finish(true);assert.equal(h.finished.length,1);
});
test('normal rescue enters a fresh phase budget without losing counters; tools and cover have actual effects',()=>{
 const h=harness('rind');h.c.run.hits=2;h.c.run.guardsHit=1;h.c.run.elapsed=81;h.g.time=1;h.c.run.boss.dead=true;h.c.event('ko',{v:1,a:0});openPantry(h);h.tick(3);assert.equal(h.c.run.phase,3);assert.equal(h.g.time,120);assert.equal(h.c.run.elapsed,84);assert.equal(h.c.run.hits,2);assert.equal(h.c.run.guardsHit,1);assert.equal(h.c.run.resumed,false);const f=h.c.run.finale;assert.equal(f.toolsReady,false);
 h.g.grid[f.jam.r][f.jam.c]='.';h.c.event('crate',{c:f.jam.c,r:f.jam.r,destroyed:true});bonkEnemies(h);Object.assign(h.p,f.winch);h.c.playerInput({atk:false});h.c.playerInput({atk:true});h.tick(1);assert.equal(f.hold,0);h.tick(2);assert.equal(f.toolsReady,true);assert.ok(f.north.blocked>0);assert.ok(f.east.blocked>0);assert.equal(h.g.ents.filter(e=>!e.human&&!e.dead).length,0);assert.equal(h.c.run.guardsHit,1);
 f.north.covering=false;h.tick(3);assert.ok(h.g.ents.some(e=>e.name==='Uncovered service pursuer'));h.c.finish(false,'fixture');h.c.begin('rind',h.g,h.api,true);assert.equal(h.c.run.phase,3);assert.equal(h.g.time,120);assert.equal(h.c.run.finale.toolsReady,true);assert.equal(h.c.run.hits,0);assert.equal(h.c.run.guardsHit,0);assert.equal(h.c.run.resumed,true);
});
test('completed-save finale replay is explicit, preserves old ownership and cannot fabricate the sweep or flawless spoon',()=>{
 const h=phaseThree();assert.throws(()=>h.c.beginFinale(h.g,h.api),/Complete Rind/);const old={spoons:[true,true,true],attempts:7,best:55,assisted:true};h.c.restore({...h.c.save,checkpoint:null,results:{...h.c.save.results,rind:old}});const receipts=[...h.c.save.receipts];assert.deepEqual(h.c.save.results.rind,old);h.c.beginFinale(h.g,h.api);assert.equal(h.c.run.phase,3);assert.equal(h.c.run.resumed,true);assert.equal(h.c.run.guardsHit,0);assert.deepEqual(h.c.save.results.rind,old);assert.deepEqual(h.c.save.receipts,receipts);completeFinale(h);assert.deepEqual(h.finished[0].spoons,[true,false,false]);assert.deepEqual(h.c.save.results.rind.spoons,[true,true,true]);assert.equal(h.c.save.results.rind.attempts,8);assert.equal(h.finished.length,1);
});
test('unfinished finale timeout or death retains checkpoint3 and reload reconstructs fresh local state without the earlier bonus',()=>{
 for(const death of [false,true]){
  const h=phaseThree();h.c.run.finale.hold=2;h.c.run.finale.jammed=false;h.c.run.guardsHit=1;
  if(death){h.p.dead=true;h.c.event('ko',{v:0,src:'sword'});}else{h.g.time=0;h.c.tick(.01);}
  assert.equal(h.finished[0].won,false);assert.deepEqual(h.c.save.checkpoint,{id:'rind',phase:3});assert.deepEqual(h.c.save.results.rind.spoons,[false,false,false]);
  const c=C.create({storage:h.storage}),g={roundId:'reload-finale',ents:[h.api.makeKnight({id:0,human:1})],flows:new Map()};c.begin('rind',g,h.api,true);assert.equal(c.run.phase,3);assert.equal(c.run.boss,null);assert.equal(c.run.rescue.freed,true);assert.equal(c.run.finale.toolsReady,true);assert.equal(c.run.finale.jammed,true);assert.equal(c.run.finale.hold,0);assert.equal(c.run.finale.released,false);assert.equal(c.run.guardsHit,0);assert.equal(c.run.resumed,true);assert.equal(g.time,120);assert.equal(c.run.player.hp,3);
 }
});

test('the bun at the north rail changes the homecoming only after a won crossing',()=>{
 const h=harness('bridge'),story=require('../game/story-scenes.js');
 Object.assign(h.p,{x:592,y:194,vx:170});h.tick(.72);assert.equal(h.c.run.bun.left,false);
 h.p.vx=0;h.tick(.28);assert.equal(h.c.run.bun.left,false);
 h.p.y=340;h.tick(.1);assert.equal(h.c.run.bun.waiting,0);
 Object.assign(h.p,{y:194,stun:.2});h.tick(.6);assert.equal(h.c.run.bun.waiting,0);
 Object.assign(h.p,{stun:-4,dashT:.15});h.tick(.6);assert.equal(h.c.run.bun.waiting,0);
 h.p.dashT=-.001;h.tick(.32);assert.equal(h.c.run.bun.left,false);h.tick(.25);assert.ok(h.c.run.bun.left);
 h.tick(4);assert.equal(h.c.run.bun.visit,undefined);
 h.p.x=455;h.tick(.1);assert.ok(h.c.run.bun.visit>0);assert.equal(h.c.run.bun.side,1);
 assert.equal(h.c.save.sharedBun,undefined);assert.equal(h.c.run.route,0);
 h.p.y=440;for(const x of [440,760,1100]){h.p.x=x;h.tick(.1)}h.tick(3.1);
 assert.ok(h.c.save.sharedBun);assert.ok(C.merge({},h.c.save).sharedBun);
 assert.equal(C.normalize({sharedBun:true}).sharedBun,undefined);
 assert.match(story.captions('rind','homecoming',4,true).text,/half your bun/);
 assert.doesNotMatch(story.captions('rind','homecoming',4).text,/half your bun/);
});
test('the bakery promise protects exactly the chosen cook for one blow and survives restore',()=>{
 for(const [promise,x,index] of [['alf',547,1],['pip',699,2]]){
  const {c,g,api,p}=harness();
  c.beginAftermath(g,api);p.x=x;p.y=505;c.playerInput({atk:true});c.tick(.02);
  assert.equal(c.save.promise,promise);
  c.restore(JSON.parse(JSON.stringify(c.save)));c.begin('puddings',g,api);
  const stand=c.run.stands[index],foe=g.ents.find(e=>e.campaignRole==='stand-raider');
  assert.deepEqual(c.run.stands.filter(s=>s.barricade),[stand]);
  foe.x=stand.x;foe.y=stand.y;
  for(let i=0;i<95;i++)c.input(foe,1/60);
  assert.equal(stand.hp,4);assert.equal(stand.barricade,false);
  assert.ok(foe.stun>0);assert.equal(c.run.spill.cook,promise==='pip'?'Pip':'Alf');
  foe.stun=0; // The live arena, absent from this fixture, ticks down stun.
  for(let i=0;i<95;i++)c.input(foe,1/60);
  assert.equal(stand.hp,3);
 }
});

// A block shoves both knights apart. The next swing used to fall short, so a good block counted for nothing.
test('Bran and Whisk step back into reach as they swing, and other shields keep their distance',()=>{
 const lean=(h,e)=>{Object.assign(e,{x:h.p.x+82,y:h.p.y,protect:0,campaignTell:true,windElapsed:.1});h.c.run.elapsed=2.4-e.id*.35;return h.c.input(e,.01);};
 const bran=harness('guard');assert.ok(lean(bran,bran.c.run.guard).mx<-.5);assert.equal(bran.c.run.guard.campaignTell,true);
 bran.c.run.guard.x=bran.p.x+58;assert.equal(bran.c.input(bran.c.run.guard,.01).mx||0,0,'close enough, so no shoving');
 const mill=harness('stirling');advanceTools(mill);assert.ok(lean(mill,mill.c.run.whisk).mx<-.5);
 const rind=harness('rind');rind.c.run.boss.hp=4;rind.tick(.01);const wall=rind.g.ents.find(e=>e.campaignRole==='shield');
 assert.equal(lean(rind,wall).mx||0,0,'the shield wall is as it was');
});
test('the arrow lesson counts to five once three are home, never four out of three',()=>{
 const h=harness('biscuit');assert.match(h.c.objective(),/0\/3 sent back/);
 for(let i=0;i<3;i++)h.c.event('reflect',{id:0});h.tick(.1);h.c.event('reflect',{id:0});
 assert.match(h.c.objective(),/^Extra spoon: 4\/5 sent back/);assert.doesNotMatch(h.c.objective(),/\/3/);
});
test('a prepared campaign cut drops guard, cancels on stun or range loss and gives one full warning on re-entry',()=>{
 const h=harness('guard'),r=h.c.run,e=r.guard;
 e.x=h.p.x+118;e.y=h.p.y;
 r.elapsed=2.24-e.id*.35;
 const step=dt=>{const request=h.c.input(e,dt);r.elapsed+=dt;return request;};
 assert.equal(step(.01).block,true);
 assert.ok(!e.campaignTell);
 e.x=h.p.x+70;
 assert.equal(step(.05).block,false);
 assert.ok(e.campaignTell);
 e.stun=.16;
 assert.ok(!step(.02).atk);
 assert.equal(e.campaignWindup,0);
 e.stun=0;
 step(.14);
 assert.ok(e.campaignTell);
 e.x=h.p.x+132;
 step(.01);
 assert.equal(e.campaignTell,false);
 e.x=h.p.x+72;
 for(let i=0;i<12;i++){
  assert.ok(!step(.05).atk);
  assert.ok(e.campaignTell);
 }
 assert.ok(step(.055).atk);
 assert.equal(e.campaignTell,false);
 assert.equal(e.campaignWindup,0);
 assert.ok(!step(.016).atk);
});
test('Rind faces the locked target even if the recruit dodges behind him',()=>{
 const h=harness('rind'),b=h.c.run.boss;
 h.tick(2.45);const target={...b.target};
 h.p.x=b.x+101;h.p.y=b.y;
 assert.equal(h.c.input(b,.01).faceTo,Math.atan2(target.y-b.y,target.x-b.x));
 assert.deepEqual(b.target,target);
});

test('Three clashes open Bran’s crossing without an invented KO, even after a parry',()=>{
 const h=harness('guard'),r=h.c.run;
 h.c.event('block',{id:r.guard.id});
 h.c.event('block',{id:h.p.id});h.tick(.25);
 h.c.event('parry',{id:h.p.id});h.tick(.5);
 assert.equal(r.blocks,2);assert.equal(h.finished.length,0);
 h.c.event('block',{id:h.p.id});h.tick(.06);
 assert.equal(r.guard.hp,5);assert.equal(r.guard.dead,false);
 assert.equal(h.finished.length,1);assert.equal(h.c.save.bran,'staged');
 assert.deepEqual(h.finished[0].spoons,[true,true,true]);
 assert.equal(JSON.parse(h.storage.data).bran,'staged');
 const hard=harness('guard');bonkEnemies(hard);hard.tick(.05);
 assert.equal(hard.c.save.bran,'hurt');
 assert.equal(C.merge(hard.c.save,h.c.save).bran,'staged');
 assert.equal(C.merge(h.c.save,hard.c.save).bran,'staged');
 assert.equal(C.normalize({bran:'staged'}).bran,undefined);
 assert.equal(C.normalize({...h.c.save,bran:'bad'}).bran,undefined);
});
test('A staged fight keeps the sluice guard out of a fresh or reloaded final stand',()=>{
 for(const bran of ['staged','hurt',undefined]){
  const h=phaseThree();
  h.c.restore({...h.c.save,bran});
  h.c.begin('rind',h.g,h.api,true);
  assert.equal(h.c.run.finale.branReady,bran==='staged');
  assert.equal(h.g.ents.filter(e=>!e.human).length,bran==='staged'?0:1);
  h.tick(.4);assert.equal(h.finished.length,0);assert.equal(h.c.run.finale.jammed,true);
 }
});

test('Captain Whisk is an Angel at the ovens and accepts three real blocks in the tool yard',()=>{
 const bakery=harness('puddings');bonkEnemies(bakery);bakery.tick(.05);
 const captain=bakery.g.ents.find(e=>e.name==='Captain Whisk');
 assert.equal(captain.house,'angel');assert.equal(captain.kit.helm,'crest');
 const h=harness('stirling');advanceTools(h);const r=h.c.run;
 h.c.event('block',{id:r.whisk.id});assert.equal(r.clashes,0);
 h.c.event('block',{id:0});h.c.event('parry',{id:0});h.tick(.5);
 assert.equal(r.phase,1);assert.equal(h.c.save.whisk,undefined);
 h.c.event('block',{id:0});h.tick(.05);
 assert.equal(r.phase,2);assert.equal(r.whisk.dead,false);assert.equal(r.whisk.hp,3);
 assert.equal(h.g.ents.length,2);
 assert.deepEqual(JSON.parse(h.storage.data).checkpoint,{id:'stirling',phase:2,persuaded:true});
 h.c.restore(JSON.parse(h.storage.data));h.c.begin('stirling',h.g,h.api,true);
 assert.equal(h.c.run.persuaded,true);assert.equal(h.g.ents.length,2);
 bonkEnemies(h);Object.assign(h.p,{x:720,y:440});h.tick(8.1);
 assert.equal(h.c.save.whisk,'joined');
 const ko=harness('stirling');advanceTools(ko);bonkEnemies(ko);ko.tick(.1);assert.equal(ko.g.ents.length,3);
 bonkEnemies(ko);Object.assign(ko.p,{x:720,y:440});ko.tick(8.1);
 assert.equal(ko.c.save.whisk,'beaten');
 assert.equal(C.merge(ko.c.save,h.c.save).whisk,'joined');
 assert.equal(C.merge(h.c.save,ko.c.save).whisk,'joined');
 assert.equal(C.normalize({whisk:'joined'}).whisk,undefined);
 assert.equal(C.normalize({...h.c.save,whisk:'unknown'}).whisk,undefined);
 for(const [c,joined] of [[h,true],[ko,false]]){
  c.c.begin('rind',c.g,c.api,false,true);
  assert.equal(c.c.run.finale.whiskReady,joined);
 }
});

test('one wave-one scout takes the promised route and a double strike springs only one trap',()=>{
 for(const promise of ['alf','pip',undefined]){
  const {c,g,api}=harness();
  c.restore({...c.save,promise});c.begin('puddings',g,api);
  const [a,b]=g.ents.slice(1),stand=c.run.stands[promise==='pip'?2:1];
  assert.equal(b.scoutTarget,promise?stand:undefined);
  assert.equal(a.scoutTarget,undefined);
  for(const e of [a,b]){
   Object.assign(e,{x:stand.x+45,y:stand.y+(e===a?-22:22)});
   c.input(e,.01);
  }
  assert.equal(c.run.warnings.length,2);
  c.input(a,1.42);c.input(b,1.42);
  assert.equal(stand.hp,promise?4:2);
  assert.equal(c.run.warnings.length,0);
  if(promise){
   for(const e of [a,b]){
    assert.ok(e.stun>0&&e.vx>0&&!e.standTimer);
    assert.equal(e.hp,2);assert.equal(e.swing,0);
   }
   assert.ok(!stand.barricade);
  }
  a.dead=b.dead=true;c.tick(.02);
  assert.equal(c.run.wave,2);assert.ok(g.ents.slice(3).every(e=>!e.scoutTarget));
 }
});
test('the cook whose supplies survived interrupts one shield guard once, also on checkpoint restart',()=>{
 for(const memory of ['alf-kept','pip-kept','alf-lost','pip-lost',undefined])for(const resume of [false,true]){
  const {c,g,api}=harness('rind'),cook=memory==='alf-kept'?'Alf':memory==='pip-kept'?'Pip':null;
  c.restore({...c.save,promise:cook==='Alf'?'pip':'alf',ovenMemory:memory,checkpoint:resume?{id:'rind',phase:1}:null});
  c.begin('rind',g,api,resume);const r=c.run;
  if(!resume){r.boss.hp=4;c.tick(.02);}
  const [high,low]=g.ents.slice(2);
  assert.equal(r.phase,1);assert.equal(r.aid?.cook||null,cook);
  c.tick(1.24);assert.equal(low.stun,0);
  Object.assign(low,{protect:0,inv:0,blocking:true,campaignTell:true});
  c.tick(.15);assert.equal(high.stun,0);assert.equal(low.hp,2);
  assert.equal(r.guardsHit,0);assert.equal(low.stun>0,!!cook);
  if(cook){
   assert.equal(low.blocking,false);assert.equal(low.campaignTell,false);
   assert.equal(r.spill.cook,cook);assert.ok(g.banner.sub.includes(cook),JSON.stringify({cook,resume,b:g.banner}));
  }
  low.stun=0;c.tick(.5);assert.equal(low.stun,0);
  r.boss.dead=true;c.tick(.02);
  assert.equal(r.phase,2);assert.ok(!r.spill&&!r.aid);
 }
});
test('a defeated, dashing or protected guard cannot take a second hit from the cooks',()=>{
 for(const field of ['dead','protect','inv','dashT']){
  const {c,g,api}=harness();c.restore({...c.save,ovenMemory:'pip-kept'});
  c.begin('rind',g,api);c.run.boss.hp=4;c.tick(.01);
  const e=c.run.aid.guard;
  Object.assign(e,{protect:0,inv:0,[field]:1});c.tick(1.4);
  assert.equal(e.stun,0);assert.equal(e.hp,2);
  e[field]=0;c.tick(.4);assert.equal(e.stun,0);
 }
});

test('the Biscuit Keeper earns one return to the last ridden gate per attempt',()=>{
 for(const reached of [1,2])for(const trial of ['skipped','lost','won']){
  const h=harness('steve'),s=unlockedSave();
  if(trial==='skipped')delete s.results.biscuit;
  if(trial==='lost')s.results.biscuit.spoons=[false,false,false];
  h.c.restore(s);h.c.begin('steve',h.g,h.api);
  const r=h.c.run,p=h.p,ride=q=>{p.x=q.x;p.y=q.y;h.tick(.1);};
  openPantry(h);
  assert.equal(r.egg.rider,0);assert.equal(r.egg.x,r.cage.x);
  // Run out before the first gate. Keep the crumbs for later.
  h.g.pickups=[];p.fx.steve=2;h.tick(.1);assert.match(h.c.objective(),/Ride ends in 2s/);
  delete p.fx.steve;h.tick(.1);assert.equal(r.egg.x,r.cage.x);
  h.g.pickups=[];p.fx.steve=10;
  r.gates.slice(0,reached).forEach(ride);
  delete p.fx.steve;p.x=736;p.y=415;h.tick(.2);
  const where=trial==='won'?r.gates[reached-1]:r.cage;
  assert.equal(r.route,reached);assert.equal(h.g.pickups.length,1);
  assert.equal(r.egg,h.g.pickups[0]);assert.deepEqual([r.egg.x,r.egg.y],[where.x,where.y]);
  assert.ok(h.c.objective().includes(trial==='won'?where.label:'cage'));
  h.tick(5);assert.equal(h.g.pickups.length,1);
  h.g.pickups=[];p.fx.steve=10;ride(where);
  assert.equal(r.trail,null);assert.equal(r.route,reached);
  delete p.fx.steve;h.tick(2.1);assert.equal(r.egg.x,r.cage.x);
  h.tick(60);h.g.pickups=[];p.fx.steve=10;r.gates.slice(reached).forEach(ride);
  assert.equal(h.finished.length,1);assert.deepEqual(h.finished[0].spoons,[true,false,true]);
  h.c.begin('steve',h.g,h.api,true);
  assert.equal(h.c.run.crumbs,trial==='won');assert.equal(h.c.run.route,0);
  assert.equal(h.c.run.eggOpened,undefined);assert.equal(p.fx.steve,undefined);
 }
});
test('a mounted dash through the bells shortens recovery once and cannot skip the turn',()=>{
 const h=harness('steve'),calls=[],r=h.c.run;
 h.api.gateBell=(...args)=>calls.push(args);
 openPantry(h);h.g.pickups=[];
 const cross=i=>{h.p.x=r.gates[i].x;h.p.y=r.gates[i].y;h.tick(.016);};
 h.p.dashT=.1;h.p.dashCd=.88;cross(0);assert.equal(h.p.dashCd,.88);
 h.p.fx.steve=10;cross(1);assert.equal(h.p.dashCd,.88);
 cross(0);assert.equal(h.p.dashCd,.2);assert.equal(h.p.dashT,.1);
 h.p.dashCd=.85;cross(0);assert.equal(h.p.dashCd,.85);
 h.p.dashT=0;cross(1);assert.equal(h.p.dashCd,.85);
 h.p.dashT=.08;cross(2);assert.equal(h.p.dashCd,.85);
 assert.deepEqual(calls,[[1,true],[2,false],[3,false]]);assert.equal(r.refunds,1);
});
