'use strict';
// The floor, the shade and the warnings are only as good as the calls that paint
// them. These run the page's own drawing functions and write down what they paint,
// so a painter that stops being called is noticed.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const at=(...p)=>path.join(__dirname,'..',...p),page=fs.readFileSync(at('index.html'),'utf8').replaceAll('\r','');
const slice=(from,to)=>{const i=page.indexOf(from),j=page.indexOf(to,i);a.ok(i>=0&&j>i,'missing '+from);return page.slice(i,j);};
const fn=name=>slice('\nfunction '+name+'(','\n}\n')+'\n}\n';
const line=start=>{const l=page.split('\n').find(l=>l.startsWith(start));a.ok(l,'missing '+start);return l+'\n';};
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const lum=c=>{const [r,g,b]=c.match(/\w\w/g).map(h=>parseInt(h,16));return .3*r+.59*g+.11*b;};

// Runs code lifted from the page. A name the test does not supply becomes a stand-in
// that writes down each call, so nothing has to be listed just to keep it quiet.
const own=new Set(['Math','Object','Array','Number','String','JSON','Map','Set','WeakMap','Boolean','Symbol','undefined','NaN','Infinity']);
function run(code,names,known={}){
 const log=[],mark=(name,v)=>{const row=[name,...v];Object.defineProperty(row,'pen',{value:{...pen}});log.push(row);};
 const stand=name=>new Proxy(function(){},{apply:(t,me,v)=>{mark(name,v);return stand(name+'()');},
  get:(t,k)=>typeof k==='symbol'?(k===Symbol.toPrimitive?()=>0:undefined):stand(name+'.'+k),set:()=>true});
 const pen={globalAlpha:1,globalCompositeOperation:'source-over'},stack=[],brush=name=>new Proxy(pen,{
  get:(t,k)=>k in t?t[k]:(...v)=>{
   if(k==='save')stack.push({...t});else if(k==='restore')Object.assign(t,stack.pop());
   mark(name+'.'+k,v);
   if(/Gradient$/.test(k)){const stops=[];return {stops,addColorStop:(p,c)=>stops.push([p,c])};}
  },set:(t,k,v)=>{t[k]=v;return true;}});
 const made=[],paper=()=>{const c={width:0,height:0,name:'paper'+made.length};c.getContext=()=>brush(c.name);made.push(c);return c;};
 const all={ctx:brush('ctx'),document:{createElement:paper},clamp,...known};
 const scope=new Proxy({},{has:(t,k)=>typeof k==='string'&&!own.has(k),get:(t,k)=>typeof k==='symbol'?undefined:k in all?all[k]:stand(k),set:(t,k,v)=>{all[k]=v;return true;}});
 const out=new Function('scope',`with(scope){${code}\nreturn {${names}}}`)(scope);
 return {...out,all,log,made,of:name=>log.filter(r=>r[0]===name),first:name=>log.findIndex(r=>r[0]===name),wipe(){log.length=0;}};
}
const T=40,OY=80,INK='#1b0d26',tcol=v=>Math.floor(v/T),trow=v=>Math.floor((v-OY)/T);
const plan=rows=>({grid:rows.map(r=>[...r]),ROWS:rows.length,COLS:rows[0].length});
const knight=(id,x={})=>({id,x:200+id*90,y:300,vx:0,vy:0,r:22,face:0,walk:0,falling:0,dashT:0,stun:0,goo:0,inv:0,swing:0,fx:{},kit:{helm:'great',plume:'none'},...x});
const LIVELY={flash:true,shake:1},CALM=[{flash:false,shake:1},{flash:true,shake:0}];

/* ---------- one whole frame ---------- */
function frame(G={},SET=LIVELY,theme='grass',view={}){
 const {grid,ROWS,COLS}=plan(['#######','#.x...#','#..^..#','#######']),seen=[];
 const g={clock:5,shake:0,punch:0,ents:[knight(0),knight(1)],parts:[],pads:[],bananas:[],decals:[],pickups:[],mines:[],bombs:[],bees:[],flock:[],proj:[],floaters:[],holes:[],amb:[],ev:null,mayhem:null,mode:'ffa',grid,crateHp:{},map:{theme},...G};
 const spy=k=>(...v)=>{w.log.push([k,...v]);seen.push([k,w.all.dusk,w.all.grounded]);};
 const w=run(fn('draw'),'draw',{G:g,SET,T,W:280,H:240,OY,HH:16,WB:60,ROWS,COLS,INK,dpr:1,scale:1,offX:0,offY:0,stW:280,stH:240,hudX:0,hudY:0,hudS:1,HUD_H:800,cv:{width:280,height:240},custCv:{width:1},bg:{},dk:{},wl:{},
  terrainReady:()=>true,unposed:()=>[],terrainDirty:false,grounds:{grass:{naturalWidth:1},factory:{naturalWidth:1}},reflected:[],alive:e=>!e.dead,isMine:e=>e.id===0,isChicken:()=>false,liveCast:()=>true,isBoss:()=>false,sizeMul:()=>1,
  tcol,trow,stillNow:()=>!SET.flash||!SET.shake,CUST:'#fc0',CREAM:'#fff',showHit:false,crossingOpponent:()=>null,quietScenery:{matches:false},NUN:'x',ADVENTURE:null,drawKnight:spy('drawKnight'),castFalls:spy('castFalls'),...view});
 w.draw();return {...w,seen};
}
test('one frame paints every fitting, peel, shade and warning, in an order that keeps danger on top',()=>{
 const pads=[{x:60,y:140,r:1,item:'bow'},{x:220,y:180,r:2,item:null}],bananas=[{x:90,y:150,t:9}],mines=[{x:1,y:1,t:5}],pickups=[{x:9,y:9}];
 const w=frame({pads,bananas,mines,pickups,decals:[{k:'splat',x:100,y:150,r:20,t:8}],ev:{kind:'disco',t:4,max:9}});
 // The dark corners, the splats, the coloured lights and the shade all go down before the first warning.
 const step=['drawDynamicTiles','custardPuddle','darkCorners','CKTrifle.under','castFalls','drawWarnings','padRing','drawBanana','drawMine','drawPickup','CKArmour.beginFight','drawWallRow','drawKnight','CKTrifle.over'],order=step.map(w.first);
 a.ok(order.every(i=>i>=0),'left out: '+step.filter((s,i)=>order[i]<0));
 a.deepEqual(order,[...order].sort((p,q)=>p-q),'painted out of order');
 a.deepEqual(w.of('padRing').map(r=>r[1]),pads,'every plinth has a ring');
 a.deepEqual(w.of('drawPadItem').map(r=>r[1]),pads,'every plinth shows its weapon');
 a.deepEqual(w.of('drawBanana').map(r=>r[1]),bananas);a.deepEqual(w.of('drawMine').map(r=>r[1]),mines);
 a.deepEqual(w.of('drawCrate').map(r=>r.slice(1)),[[2,1]]);
 a.equal(w.of('drawInCustard').length,2,'both knights are asked whether they stand in custard');
 for(const s of ['drawWarnings','castFalls','CKTrifle.under','CKTrifle.over','CKTrifle.surround'])a.equal(w.of(s).length,1,s);
});
test('shade falls the way the walls throw it, and menus get their own once the frame is done',()=>{
 for(const [theme,way] of [['grass',1],['factory',-1]]){
  const w=frame({},LIVELY,theme);a.equal(w.seen.length,3);
  for(const [who,dusk,grounded] of w.seen){a.equal(dusk,way,who+' in '+theme);if(who==='drawKnight')a.equal(grounded,true);}
  a.equal(w.all.dusk,1);a.equal(w.all.grounded,false);
 }
});
test('a Ghost leaves no trail in slow motion, and calm settings leave none at all',()=>{
 const G=()=>({mayhem:{kind:'slowmo',t:2,max:4},ents:[knight(0),knight(1,{fx:{ghost:5}})]});
 a.deepEqual(frame(G()).of('slowTrail').map(r=>r[1].id),[0]);
 for(const SET of CALM)a.equal(frame(G(),SET).of('slowTrail').length,0);
});
test('calm settings reach every party trick',()=>{
 const age=SET=>frame({decals:[{k:'splat',x:100,y:150,r:20,t:8}]},SET).of('custardPuddle')[0][6];
 for(const SET of CALM)a.equal(age(SET),9);a.notEqual(age(LIVELY),9,'a splat should land');
 for(const SET of [LIVELY,...CALM]){
  const w=frame({pickups:[{x:3,y:4}],pads:[{x:5,y:6,r:1,item:'bow'},{x:7,y:8,r:1}]},SET);
  for(const k of ['CKTrifle.under','CKTrifle.over','CKTrifle.surround'])a.equal(w.of(k)[0][2].still,SET!==LIVELY,k);
  a.deepEqual(w.of('CKTrifle.over')[0][2].loot.map(p=>p.x),[3,5],'the mirror ball is told where the prizes are');
 }
});

/* ---------- shade ---------- */
test('scenery off the glass is not drawn on a phone, and scenery on the glass always is',()=>{
 const pads=[{x:60,y:140,r:1,item:'bow'},{x:260,y:180,r:2,item:'bow'}],all=frame({pads}),near=(offX,offY)=>frame({pads},LIVELY,'grass',{offX,offY,stW:90,stH:90});
 a.deepEqual([all.of('drawPadItem').length,all.of('drawCrate').length,all.of('drawWallRow').length],[2,1,4],'all of it, when all of it shows');a.ok(all.of('padRing').every(r=>r[2]===true));
 // A view of the top left corner. The far plinth is away to the right.
 const left=near(0,-80);a.deepEqual(left.of('drawPadItem').map(r=>r[1]),[pads[0]]);a.deepEqual(left.of('padRing').map(r=>r.slice(1)),[[pads[0],true],[pads[1],false]],'a ring out of sight still keeps count');
 a.equal(left.of('drawCrate').length,1,'close enough to lean into view');a.equal(left.of('drawWallRow').length,4);
 const away=near(-900,-900);a.deepEqual(['drawPadItem','drawCrate','drawWallRow'].map(k=>away.of(k).length),[0,0,0]);a.equal(away.of('drawKnight').length,2,'the knights are always drawn');
 const reach=away.of('castFalls')[0][1];a.equal(reach(945,945,1),true);a.equal(reach(200,300,160),false,'and only their shade is left out');
});
test('a row of wall is laid down where there is wall, and nowhere else',()=>{
 const rows=['##########################','#........................#','#.##................h....#','#........................#','##########################'],{grid,ROWS,COLS}=plan(rows),W=COLS*T,wall=[];
 const quiet=new Proxy({globalAlpha:1},{get:(t,k)=>k in t?t[k]:()=>({addColorStop(){}}),set:(t,k,v)=>{t[k]=v;return true;}}),wl={getContext:()=>quiet,width:1,height:1};
 const known={G:{grid,map:{theme:'grass'},campaign:null,horde:null,clock:0},T,OY,HH:16,WB:60,W,H:OY+ROWS*T,ROWS,COLS,INK,bg:{getContext:()=>quiet},wl,wallShade:{getContext:()=>quiet},grounds:{grass:{naturalWidth:1}},fittings:{},joinery:{},press:{},PAL:{grass:{}},seeded:()=>()=>.5,STATIC_SOLID:t=>'#hw'.includes(t),softShade(){},floorFitting(){},CKTournamentArt:{lantern:{naturalWidth:1},district(){}},jellyNow:()=>0,drawWall:(c,x,r)=>wall.push([x,r])};
 const w=run(fn('wallFall')+fn('drawBg')+fn('drawWallRow'),'drawBg,drawWallRow',known);w.drawBg();
 a.ok(wall.some(([x,r])=>r===2&&x===2)&&wall.some(([x,r])=>r===2&&x===20),'the row has walls in it');
 for(const [x,r] of wall)a.ok(wl.runs[r].some(([from,to])=>from<=x*T-T/2&&to>=x*T+T*1.5),'a wall at '+x+','+r+' would be cut off');
 w.wipe();w.drawWallRow(2);const laid=w.of('ctx.drawImage').map(r=>r.slice(2));a.equal(laid.length,2,'two pieces with bare floor between');a.ok(laid.reduce((n,r)=>n+r[2]/2,0)<W*.4,'most of the row is air');
 for(const [sx,,sw,,x,,wide] of laid)a.deepEqual([sx,sw],[x*2,wide*2],'each piece goes back exactly where it came from');
 w.wipe();w.drawWallRow(1);a.equal(w.of('ctx.drawImage').length,0,'a row of nothing costs nothing');
});
test('the soft lights that never change are mixed once',()=>{
 const w=run('const gloomy=1;'+slice('let gloom=null','\nfunction hatchMark(').replace(/\/\/ Two planked[^\n]*$/,'')+slice('const prizeInk=','\nfunction drawPrize(')+fn('drawPrize'),'darkCorners,drawPrize',{W:1280,H:800,OY,T,G:{map:{theme:'grass'}},SET:LIVELY,joinery:{naturalWidth:1152},TIER_COL:{1:'#00ffff',2:'#ff00ff'},CUST:'#ffcc00',prizeSlots:{bow:0},rgba:(h,k)=>h+'/'+k,liveCast:()=>true,courtModel(){}}),mixes=()=>w.of('ctx.createRadialGradient').length;
 for(let i=0;i<9;i++)w.darkCorners();a.equal(mixes(),1);a.equal(w.of('ctx.fillRect').length,9,'and laid down every time');w.wipe();
 const loose=tier=>({kind:'power',tier,t:1,x:50,y:50}),pad={item:'bow',t:1,x:90,y:90};
 for(let i=0;i<9;i++){w.drawPrize(loose(1));w.drawPrize(pad,true);}a.equal(mixes(),4,'a shade and a glow for each');
 w.wipe();w.drawPrize(loose(2));a.equal(mixes(),1,'another colour is another glow');
});
test('a spark leaves the brush as it found it',()=>{
 const spark={kind:'spark',x:9,y:9,vx:50,vy:0,size:3,col:'#fff',life:.2,max:.3},w=run('ctx.lineCap="butt";'+fn('drawParts'),'drawParts',{G:{parts:[spark,{kind:'ring',x:9,y:9,size:20,col:'#f00',life:.2,max:.3}]},SET:LIVELY});w.drawParts();
 const [lit,ring]=w.of('ctx.stroke');a.equal(lit.pen.globalCompositeOperation,'lighter');a.equal(lit.pen.lineCap,'round');a.equal(ring.pen.globalCompositeOperation,'source-over');a.equal(ring.pen.lineCap,'butt');
});
const shadeCode=slice('let contactMap,dusk=1,grounded=false;','\nfunction crossingOpponent(')+'\nconst turn=(d,g)=>{dusk=d;grounded=g;};';
const yard=plan(['#######','#.....#','#.m...#','#.....#','#.....#','#.....#','#######']).grid;
const cast=(ents,theme='grass',ev=null)=>run(shadeCode,'castContact,castFalls,turn,SHADE',{G:{ents,ev,map:{theme},grid:yard},T,OY,tcol,trow,sizeMul:()=>1,brawlScale:()=>1,onHorse:()=>false,floodable:()=>true});
test('every knight throws one long soft fall on the floor, whoever and wherever they are',()=>{
 const w=cast([knight(0),knight(1,{falling:.4}),knight(2,{dead:true}),knight(3,{fx:{ghost:5}}),knight(4,{dashT:.1})]);w.castFalls();
 const laid=w.of('ctx.drawImage'),deep=laid.map(r=>r.pen.globalAlpha);a.equal(laid.length,3,'one picture each, none for the fallen');
 a.ok(deep[1]<deep[0]*.4,'a Ghost barely has a shadow');a.ok(deep[2]<deep[0],'a dash lifts off the floor');
 for(const p of laid)a.equal(p[1].name,'paper'+w.SHADE.fall);
 a.deepEqual(w.of('ctx.translate').map(r=>r[1]),[200,470,560]);
 w.wipe();w.turn(-1,true);w.castFalls();a.ok(w.of('ctx.scale').length===3&&w.of('ctx.scale').every(r=>r[1]<0),'the factory is lit from the other side');
 // Down and to the right, well clear of the boots.
 const long=w.SHADE.fall,v=cast([knight(0)]);v.castFalls();const spots=v.of('paper'+long+'.translate').map(r=>[r[1]-90,r[2]-60]);
 a.ok(spots.some(([x,y])=>x>50&&y>30),'no long fall');
});
test('the long fall shows on dark flags and does not blot a custard flood',()=>{
 const deep=(theme,ev,at={x:100})=>{const w=cast([knight(0,at)],theme,ev);w.castFalls();const l=w.of('ctx.drawImage');a.equal(l.length,1);return [l[0].pen.globalAlpha,l[0][1].name,w];};
 const [dungeon]=deep('dungeon'),[court]=deep('grass'),[flood,name,w]=deep('dungeon',{kind:'custard',t:5,max:9}),syrup=w.SHADE.syrup;
 a.ok(dungeon>=.9&&court>=.6&&dungeon>court,`dungeon ${dungeon}, courtyard ${court}`);
 a.ok(flood<=.55&&name==='paper'+syrup,'a light brown stain on custard, not a streak of ink');
 const ink=w.of('paper'+syrup+'.fillRect').map(r=>r.pen.fillStyle.stops[0][1].match(/\d+/g).map(Number));a.ok(ink.length>1);
 for(const [r,,b] of ink)a.ok(r>70&&b<20,'it is brown');
 a.equal(deep('bog',null,{x:80,y:140})[1],'paper'+syrup,'the Custard Bog pools too');
});
test('in a menu a knight stands on one flat pool, with nothing dark below the soles',()=>{
 const w=cast([]),under=(...v)=>{w.wipe();w.castContact(...v);return w.of('ctx.drawImage')[0][1].name;};
 w.turn(1,false);const still='paper'+w.SHADE.still;w.castContact(22,false,false);
 const low=w.of(still+'.translate').map(r=>r[2]),tall=w.of(still+'.scale').map(r=>r[2]);
 a.equal(low.length,1);a.ok(low[0]+tall[0]<=76,'the pool ends '+(low[0]+tall[0]-60)+' below the soles');
 a.equal(under(22,false,false),still);w.turn(1,true);a.equal(under(22,false,false),'paper'+w.SHADE.boots);a.equal(under(22,true,false),'paper'+w.SHADE.mount);
});
test('walls, plinths and spike plates all throw a shade when the floor is laid',()=>{
 const lay=(rows,theme)=>{
  const {grid,ROWS,COLS}=plan(rows),soft=[],down=[];let shapes=0;
  const rec=note=>new Proxy({globalAlpha:1},{get:(t,k)=>k in t?t[k]:()=>{note(k);return {addColorStop(){}};},set:(t,k,v)=>{t[k]=v;return true;}}),pen=rec(()=>{}),mask=rec(k=>{if(k==='clearRect')shapes=0;if(/^(fillRect|ellipse|rect)$/.test(k))shapes++;});
  run(fn('wallFall')+fn('drawBg'),'drawBg',{G:{grid,map:{theme},campaign:null,horde:null},T,OY,HH:16,WB:60,W:COLS*T,H:OY+ROWS*T,ROWS,COLS,INK,bg:{getContext:()=>pen},wl:{getContext:()=>pen,width:1,height:1},wallShade:{getContext:()=>mask},
   grounds:{[theme]:{naturalWidth:1}},fittings:{naturalWidth:1152},joinery:{naturalWidth:1152},press:{naturalWidth:960},PAL:{[theme]:{}},seeded:()=>()=>.5,STATIC_SOLID:t=>'#hw'.includes(t),
   softShade:(c,m,x,y,blur)=>soft.push({deep:c.globalAlpha,x,y,blur,shapes}),floorFitting:(c,i,x,y)=>{down.push([i,x,y,soft.length]);return true;}}).drawBg();
  return {soft,down};
 };
 const {soft,down}=lay(['######','#.W..#','#..^.#','#.#..#','######'],'grass');
 a.deepEqual(down,[[0,100,140,2],[2,140,180,2]],'a plinth is picture 0, a resting plate is picture 2, and both lie on their own shade');
 a.equal(soft.length,5,'two for low fittings, two for walls and a tight line at the foot');
 a.ok(soft[2].x>10&&soft[2].blur>=8&&soft[2].deep>=.3,'the long fall from the walls');a.ok(soft[4].deep>=.5&&soft[4].blur<=4&&soft[4].y<=3,'the line where a wall meets the floor');
 a.ok(soft.every(s=>s.shapes>0),'a shade of nothing');
 const other=lay(['######','#.W..#','#..^.#','#.#..#','######'],'factory').soft;a.ok(other[0].x<0&&other[2].x<0,'the factory throws everything the other way');
 a.equal(lay(['####','#..#','####'],'grass').soft.length,3,'no fittings, no fitting shade');
});
test('crates and boots get fresh shade after a change of arena or a display recovery',()=>{
 const code=slice('let crateDusk','\nfunction drawBg(')+fn('wallFall')+shadeCode+'\nlet terrainDirty,custBuilt,custKey;\n'+slice('const terrainReady=CKRenderer.watch(','\n});\n')+'\n});\n';
 let recover;const w=run(code,'crateShade,castContact',{G:{grid:[['x']],map:{theme:'grass'}},T,OY,HH:16,ROWS:1,COLS:1,grounds:{grass:{naturalWidth:1},factory:{naturalWidth:1}},CKRenderer:{watch:(list,f)=>{recover=f;return ()=>true;}},clearFactionSprites(){}});
 const lay=()=>{w.wipe();w.crateShade();const l=w.of('ctx.drawImage');a.equal(l.length,1);return [l[0][1],l[0][2]];};
 const [first,left]=lay();a.equal(lay()[0],first,'baked once');
 w.all.G.map.theme='factory';const [other,right]=lay();a.notEqual(other,first,'a new arena bakes its own');a.ok(right<left,'and it falls the other way');
 a.equal(lay()[0],other);recover();a.notEqual(lay()[0],other,'a recovered display has lost the old picture');
 const boots=()=>{w.wipe();w.castContact(22,false,false);return w.of('ctx.drawImage')[0][1];},pair=boots();a.equal(boots(),pair);recover();a.notEqual(boots(),pair);
 a.match(fn('drawDynamicTiles'),/\n crateShade\(\);\n/);
});
test('the floor is laid again when the fittings picture arrives',()=>{
 a.match(page,/for\(const photo of \[[^\]]*\bfittings\b[^\]]*\]\)/);
});

/* ---------- warnings ---------- */
const warn=(clock,x={})=>{const w=run(line('function spikeState(')+fn('drawWarnings'),'drawWarnings',{G:{clock,grid:plan(['.^.','oL^']).grid,practice:null,ev:null,...x},T,OY,ROWS:2,COLS:3,bg:'floor'});w.drawWarnings();return w;};
test('each spike state has its own picture, laid over everything else on the floor',()=>{
 for(const [clock,cell] of [[1,null],[2.3,3],[2.7,3],[2.9,4],[3.3,4]]){
  const w=warn(34+clock);
  a.deepEqual(w.of('floorFitting').map(r=>r.slice(2)),cell?[[cell,60,100,48],[cell,100,140,48]]:[],'at '+clock);
  a.equal(w.of('drawTrapdoors').length,1);
 }
 a.equal(warn(36.9,{practice:{}}).of('floorFitting').length,0,'practice spikes stay down');
 a.doesNotMatch(fn('drawDynamicTiles'),/'\^'|drawTrapdoors/,'a warning painted with the floor ends up under the shade');
});
test('no coloured light can turn a pit or a lava pool into floor',()=>{
 a.equal(warn(35).of('ctx.drawImage').length,0);
 for(const light of [{ev:{kind:'disco'}},{ev:{kind:'mirror'}},{ev:{kind:'jelly'}},{mayhem:{kind:'slowmo'}}]){
  const put=warn(35,light).of('ctx.drawImage'),name=JSON.stringify(light);
  a.deepEqual(put.map(r=>r.slice(6)),[[0,120,40,40],[40,120,40,40]],name);a.ok(put.every(r=>r.pen.globalAlpha>=.8&&r[1]==='floor'),name);
 }
 a.equal(warn(35,{mayhem:{kind:'gust'}}).of('ctx.drawImage').length,0);
});
test('a cracked tile has a thick red outline on a dark one, and a mark that is not a colour',()=>{
 const code=slice('const hatches=new WeakMap()','function plaque(');
 for(const SET of [LIVELY,...CALM])for(const t of [1.5,.8,.1]){
  const w=run(code,'drawTrapdoors',{G:{clock:5,holes:[{c:2,r:2,open:0,t}]},T,OY,COLS:9,INK,SET,floorFitting:()=>true});w.drawTrapdoors();
  const box=w.of('ctx.strokeRect').map(r=>r.pen),red=box.findIndex(p=>/^rgba\(255,74,48,/.test(p.strokeStyle));
  a.ok(red>0,'no red outline');a.ok(box[red].lineWidth>=3,'it is only '+box[red].lineWidth+' wide');a.ok(+box[red].strokeStyle.match(/([\d.]+)\)$/)[1]>=.24);
  a.ok(box[red-1].lineWidth>=box[red].lineWidth+2&&lum(box[red-1].strokeStyle)<40,'the red needs a dark edge to stand on');
  const i=w.log.findLastIndex(r=>r[0]==='ctx.fill');a.ok(i>0&&lum(w.log[i].pen.fillStyle)>220,'no pale mark');
  const edge=w.log[i-1];a.ok(edge[0]==='ctx.stroke'&&lum(edge.pen.strokeStyle)<40&&edge.pen.lineWidth>2,'the mark has a dark edge');
 }
});

/* ---------- plinths ---------- */
test('a part filled ring is broad and reads without its colour',()=>{
 const w=run(slice('function padFill(','function drawPadItem('),'padRing',{T,SET:LIVELY,NET:{role:null},G:{clock:10},fittings:{naturalWidth:1152}});
 const p={x:100,y:100,item:null,cd:4,full:8,pop:-9};w.padRing(p);
 const sweep=w.of('ctx.ellipse').map(e=>(e[7]-e[6])/(Math.PI*2)),arcs=w.of('ctx.stroke').map(r=>r.pen);
 a.equal(sweep[0],1);a.ok(sweep.length===3&&Math.abs(sweep[1]-.5)<1e-9&&Math.abs(sweep[2]-.5)<1e-9);
 a.ok(lum(arcs[2].strokeStyle)-lum(arcs[0].strokeStyle)>180,'fill '+arcs[2].strokeStyle+' on '+arcs[0].strokeStyle);
 a.ok(arcs[0].lineWidth>=4&&arcs[1].lineWidth>=3.4,'a hair line is lost beside the brass');
 w.wipe();w.padRing({...p,item:'bow',cd:0});a.ok(w.of('ctx.stroke').length>0&&w.of('ctx.stroke').every(r=>lum(r.pen.strokeStyle)>150),'no groove once it is full');
});
test('the weapon on a plinth is the big polished one, and an empty plinth shows none',()=>{
 const w=run(fn('drawPadItem'),'drawPadItem'),p={x:100,y:100,item:'bow'};w.drawPadItem(p);a.deepEqual(w.of('drawPrize').map(r=>r.slice(1)),[[p,true]]);a.equal(w.log.length,1);
 w.wipe();w.drawPadItem({...p,item:null});a.equal(w.log.length,0);
});

/* ---------- toppings ---------- */
const dress=(e,x={},SET=LIVELY)=>{
 const note=k=>(...v)=>{w.log.push([k,...v.slice(1)]);return true;};
 const w=run(fn('drawKnight')+fn('onBrow')+fn('drawCrown')+fn('knightFx'),'drawKnight',{G:{clock:4,ents:[e]},T,INK,SET,sizeMul:()=>1,brawlScale:()=>1,strideLift:()=>0,saddleLift:()=>0,isMine:()=>false,isChicken:()=>false,isBoss:()=>!!x.boss,onHorse:e=>!!e.pony,liveCast:()=>true,
  stillNow:()=>!SET.flash||!SET.shake,CKArmour:{has:()=>true,brow:()=>x.brow||{x:0,y:-1.572,lean:0},draw:note('body')},CKTrifle:{belt:note('belt'),dollop:note('dollop'),crown:note('crown')},crossingOpponent:()=>null});
 w.drawKnight(e);return w;
};
test('a knight is grounded, and a Ghost only just',()=>{
 const call=x=>dress(knight(0,x)).of('castContact').map(r=>r.slice(1));
 a.deepEqual(call(),[[22,false,false,1]]);a.deepEqual(call({fx:{steve:9}}),[[22,true,false,1]]);a.ok(call({fx:{ghost:9}})[0][3]<.4);
});
test('a Ghost kicks up no dust when it dashes or runs flat out',()=>{
 const streak=x=>dress(knight(0,{vx:300,...x})).of('drawFootfall').length;
 a.deepEqual([{dashT:.1},{fx:{speed:5}},{}].map(streak),[1,1,0]);
 a.deepEqual([{dashT:.1,fx:{ghost:5}},{fx:{speed:5,ghost:5}}].map(streak),[0,0]);
 // The puffs come from the fight itself: the dash, its trail, and a hard skid.
 const puffs=page.split('\n').flatMap(l=>[...l.matchAll(/(if\([^;{}]*\)\s*)?dust\(e\.x,e\.y\+12,[18]\)/g)].map(m=>m[1]||'always'));
 a.equal(puffs.length,3);for(const p of puffs)a.match(p,/!e\.fx\.ghost/);
});
test('prickles go round the wearer in two halves that meet, on foot, on Steve and on a pony',()=>{
 for(const [e,up] of [[{fx:{thorns:5}},0],[{fx:{thorns:5,steve:5}},1.4],[{fx:{thorns:5},pony:1},1.4]]){
  const w=dress(knight(0,e)),belts=w.of('belt');a.equal(belts.length,2);
  const [rear,front]=belts,body=w.first('body');a.ok(w.log.indexOf(rear)<body&&w.log.indexOf(front)>body,'the wearer stands inside it');
  a.deepEqual([rear[4],front[4]],[false,true]);a.equal(rear[2],front[2],'the halves are '+(front[2]-rear[2])+' apart');a.ok(-rear[2]/22>=up,'it is round the mount');
 }
 for(const SET of CALM)a.ok(dress(knight(0,{fx:{thorns:5}}),{},SET).of('belt').every(r=>r[3]===0),'prickles spin with calm settings');
 a.ok(dress(knight(0,{fx:{thorns:5}})).of('belt').every(r=>r[3]>0));
});
test('the crown and a faceful of custard go wherever the head goes',()=>{
 const brow={x:-.7,y:-1.31,lean:-.4};
 for(const [boss,goo,what] of [[true,0,'crown'],[false,2,'dollop']]){
  const w=dress(knight(0,{goo}),{boss,brow}),i=w.first(what);a.ok(i>w.first('body'),what+' is missing');
  const move=w.log.slice(0,i).findLast(r=>r[0]==='ctx.translate'),turn=w.log.slice(0,i).findLast(r=>r[0]==='ctx.rotate');
  a.deepEqual(move.slice(1).map(v=>+(v/22).toFixed(3)),[brow.x,brow.y],what);a.equal(turn?.[1],brow.lean,what);
 }
 a.equal(dress(knight(0)).of('crown').length+dress(knight(0)).of('dollop').length,0);
 const tilt=(walk,SET)=>dress(knight(0,{walk}),{boss:true},SET).of('crown')[0][4];
 a.equal(tilt(0,CALM[0]),tilt(1.1,CALM[0]));a.notEqual(tilt(0),tilt(1.1));
});
test('the rig reports the real top of the helm in every pose',()=>{
 const window={},c=vm.createContext({window,document:{createElement:()=>({addEventListener(){}})},atob}),rig=fs.readFileSync(at('game','armour.js'),'utf8');
 vm.runInContext(fs.readFileSync(at('game','armour-kit.js'),'utf8'),c);
 vm.runInContext(rig.replace('root.CKArmour={',`offline=true;for(const k of ['pony','bird_base'])soles(k,readMesh(k).v);
  root.brow=(e,m)=>{poseActor(e,4,m,{motion:true,winner:()=>false,beat:()=>null});return {...skin.brow};};root.CKArmour={`),c);
 const pose=(x={},m='')=>window.brow(knight(0,x),m),rest=pose();
 a.ok(Math.abs(rest.x)<.12&&Math.abs(rest.y+1.572)<.12&&Math.abs(rest.lean)<.1,JSON.stringify(rest));
 for(const [name,x] of [['dash',{dashT:.12,vx:640}],['hit',{flash:.2}],['stun',{stun:.8}]]){
  const right=pose(x),left=pose({...x,face:Math.PI,vx:-(x.vx||0)});
  a.ok(Math.abs(right.x)>.15&&Math.abs(right.lean)>.1,name+' '+JSON.stringify(right));
  a.equal(Math.sign(right.x),Math.sign(right.lean),name+' tips the way it moves');a.equal(Math.sign(left.x),-Math.sign(right.x),name+' to the left');
 }
 a.ok(pose({fx:{steve:9}},'steve').y<rest.y-1.2,'up on Steve');a.ok(pose({},'pony').y<rest.y-1.2,'up on a pony');
 a.equal(rig.match(/wide:skin\.wide,(?:tight:skin\.tight,)?brow:skin\.brow\}/g).length,2,'both the graphics card and the plain painter pass it on');
});

/* ---------- custard ---------- */
test('a banana skin is painted, and jelly crates and hedges wobble only when they may',()=>{
 const b=run(fn('drawBanana'),'drawBanana',{CKTrifle:{peel:(...v)=>{b.log.push(['peel',...v.slice(1)]);return true;}}});b.drawBanana({x:4,y:5,a:1,t:7});a.deepEqual(b.log,[['peel',4,5,1,7]]);
 const code=line('const jellyNow=')+fn('inJelly')+fn('drawWallRow')+fn('drawCrate'),{grid,ROWS,COLS}=plan(['####','#xh#','####']);
 const jelly=(kind,fade,still)=>{const j=run(code,'drawCrate,drawWallRow',{G:{clock:3,ev:kind&&{kind},grid,crateHp:{},map:{theme:'grass'}},T,OY,HH:16,WB:60,W:160,wl:{runs:[[],[[0,160]],[]]},ROWS,COLS,joinery:{naturalWidth:1152},courtRows:{grass:0},STATIC_SOLID:t=>t==='#'||t==='h',stillNow:()=>still,
   courtProp:()=>{j.log.push(['crate']);return true;},CKTrifle:{ready:()=>true,fade:()=>fade,jelly:(...v)=>j.log.push(['jelly',v[7],v[9]])}});j.drawCrate(1,1);j.drawWallRow(1);return [j.of('jelly').map(r=>r.slice(1)),j.of('crate').length];};
 a.deepEqual(jelly(null,1,false),[[],1]);
 a.deepEqual(jelly('jelly',1,false),[[[3,1],[3,1]],0],'the crate and the hedge');
 a.deepEqual(jelly('jelly',.5,false),[[[3,.5],[3,.5]],1],'the crate shows through while it sets');
 a.deepEqual(jelly('jelly',1,true),[[[0,1],[0,1]],0],'jelly wobbles with calm settings');
});
const wading=(e,x={})=>{const w=run(line('const floodable=')+fn('drawInCustard'),'drawInCustard',{G:{ev:null,holes:[],map:{theme:'grass'},grid:plan(['#####','#...#','#.W.#','#####']).grid,...x},T,OY,ROWS:4,COLS:5,SOLID:new Set('#'),alive:e=>!e.dead,tcol,trow,tileAt:()=>'m',sizeMul:()=>1,brawlScale:()=>1,onHorse:()=>false,isChicken:()=>false});w.drawInCustard(e);return w.of('CKTrifle.collar').length;};
test('a ring of custard closes round the boots in the flood, but not round a Ghost',()=>{
 const flood={ev:{kind:'custard',t:5,max:9,owner:{}}},e=x=>knight(0,{x:60,y:135,...x});
 a.equal(wading(e(),flood),1);a.equal(wading(e()),0);a.equal(wading(e(),{map:{theme:'bog'}}),1,'and in the Custard Bog');
 a.equal(wading(e({fx:{ghost:5}}),flood),0,'the ring gives a Ghost away');a.equal(wading(e({dashT:.1}),flood),0);a.equal(wading(e({fx:{steve:5}}),flood),0);
 a.equal(wading(e({x:100,y:175}),flood),0,'a plinth stands clear of it');
});
test('the flood laps round plinths and the well, follows new cracks, and shows no Ghost wading',()=>{
 const {grid,ROWS,COLS}=plan(['######','#.W..#','#.ww.#','#.ww.#','######']),G={clock:5,grid,holes:[],ents:[knight(0,{vx:200}),knight(1,{vx:200,fx:{ghost:5}}),knight(2,{vx:200})]};let wet;
 const pool=still=>{const w=run('let custBuilt=-9,custKey="";\n'+line('const floodable=')+line('const floodKey=')+fn('buildCustardLayer')+slice('function drawCustardFlood(','// Boots go in'),'drawCustardFlood,floodKey',{G,T,OY,W:240,H:280,ROWS,COLS,SOLID:new Set('#w'),custCv:{width:240,getContext:()=>({setTransform(){},clearRect(){}})},fittings:{naturalWidth:1152},alive:()=>true,stillNow:()=>still,
  CKTrifle:{ready:()=>true,pour:(c,ok)=>{wet=ok;return true;},lap:(c,x,y)=>w.log.push(['lap',x,y]),simmer:(c,ok,t)=>w.log.push(['simmer',t]),wake:(c,x)=>w.log.push(['wake',x])}});w.drawCustardFlood({t:5,max:9,owner:G.ents[2]});return w;};
 const w=pool(false);a.deepEqual([[1,1],[2,1],[3,3],[0,0]].map(p=>wet(...p)),[true,true,true,false],'it runs right up to the round things');
 a.deepEqual(w.of('lap').map(r=>r.slice(1)),[[100,140],[120,198]],'once round the plinth and once round the well');
 a.deepEqual(w.of('wake').map(r=>r[1]),[G.ents[0].x],'one knight wades, one is a Ghost and one spilt it');a.equal(w.of('simmer')[0][1],5);
 const calm=pool(true);a.equal(calm.of('wake').length,0);a.equal(calm.of('simmer')[0][1],0,'bubbles rise with calm settings');
 const before=w.floodKey();G.holes=[{c:1,r:1}];a.notEqual(w.floodKey(),before,'a new crack is left bare');
});

test('the arena pictures in the menus come from the game, six to a sheet, and stay light',()=>{
 const b=fs.readFileSync(at('game','arena-plates.webp'));a.equal(b.toString('latin1',8,16),'WEBPVP8 ');
 a.deepEqual([b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383],[1920,800]);a.ok(b.length<463000,b.length+' bytes');
 const hook=slice('  arenaPlate:async()=>{','\n  },\n');a.match(hook,/fittings\]\.map\(i=>i\.decode/);
 const order=['drawBg()','galleryLights(','drawDynamicTiles()','darkCorners()','drawWarnings()','drawCrate('].map(s=>hook.indexOf(s));
 a.ok(order.every((v,i)=>v>(i?order[i-1]:0)),'the hook paints what a fight does: '+order);
});
test('the dark corners and drifting feathers follow the size of the court',()=>{
 const T0=40,size=t=>({T:t,W:32*t,H:OY+18*t}),w=run(slice('let gloom=null','\n// Two planked')+fn('airRoom').replace(/^/,'const airy={};')+'function resizeTo(o){T=o.T;W=o.W;H=o.H;}','darkCorners,airRoom,resizeTo',{...size(T0),OY});
 const middles=()=>w.of('ctx.createRadialGradient').map(r=>[r[1],r[2]]);
 w.darkCorners();w.darkCorners();a.deepEqual(middles(),[[640,440]],'made once');const small={...w.airRoom()};
 w.resizeTo(size(44));w.darkCorners();a.deepEqual(middles().at(-1),[704,476]);const big=w.airRoom();a.ok(big.right===1408-54&&big.bottom===872-52&&big.right>small.right,'feathers may use the whole court');
 w.resizeTo(size(T0));a.deepEqual({...w.airRoom()},small);a.match(page,/CKFlockFx\.drift\(p,dt,airRoom\(\)\)/);
});
