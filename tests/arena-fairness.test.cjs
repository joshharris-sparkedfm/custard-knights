// Runs the page's own arena code on every map, at both sizes.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const page=fs.readFileSync(process.env.CK_PAGE||require.resolve('../index.html'),'utf8').replace(/\r/g,'');
const cut=(from,to)=>{const a=page.indexOf(from);if(a<0)return '';return page.slice(a,page.indexOf(to,a)+to.length);},line=s=>cut(s,'\n');
const COLS=32,ROWS=18,OY=80,SIZES={classic:40,roomier:44},MAPS=vm.runInNewContext('('+cut('const MAPS={','\n};').slice(11).replace(/;$/,'')+')');
function arena(key,T,mode){
 const c={T,COLS,ROWS,OY,W:COLS*T,H:OY+ROWS*T,mode,MAPS,mapKey:key,setup:null,small:false,ents:Array.from({length:8},(_,id)=>({id,chick:true,human:id?0:1,ai:{}})),shuffle:a=>a,rand:(a,b)=>(a+b)/2,G:null};
 vm.runInNewContext([line('const SOLID='),cut('function buildGrid(','\n}'),line('const tcol='),line('const centerOf='),line('function tileAt('),line('function solid('),line('function passable('),cut('function flagSpots(','\n}'),cut('const RACE_MARKS={','\n};'),line('function openSpot('),line('function nearestFloor('),line('const norm='),cut('function clearWalk(','return true; }'),cut('function flowTo(','\n}'),cut('function steer(','\n}'),
  "const grid=buildGrid(MAPS['"+key+"'].q),floor=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(grid[r][c]==='.')floor.push(centerOf(c,r));G={grid,floor,flows:new Map(),clock:0,mapKey:'"+key+"',map:MAPS['"+key+"']};",
  mode==='race'?cut("if(mode==='race'){",'\n if(!setup)').replace(/\n if\(!setup\)$/,''):line("if(mode==='flags'){"),'this.passable=passable;this.at=tileAt;this.steer=steer;'].join('\n'),c);
 return c;
}
for(const key of Object.keys(MAPS))for(const [size,T] of Object.entries(SIZES))test(`Flag Frenzy is fair on ${MAPS[key].name}, ${size}`,()=>{
 const c=arena(key,T,'flags'),[a,b,d]=c.G.flags,gap=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 for(const [p,q] of [[a,b],[b,d],[a,d]])assert.ok(gap(p,q)>=p.r+q.r+90,`${p.name} and ${q.name} are ${gap(p,q).toFixed(0)} apart and each reaches ${p.r}`);
 assert.ok(Math.abs(b.x-c.W/2)<.01,'B is as near to red as to blue');
 assert.ok(Math.abs(a.x+d.x-c.W)<.01&&a.y===d.y,'A and C mirror each other');
 for(const f of [a,b,d]){let room=0;for(let r=0;r<ROWS;r++)for(let k=0;k<COLS;k++)if(c.passable(k,r)&&Math.hypot((k+.5)*T-f.x,OY+(r+.5)*T-f.y)<f.r)room++;assert.ok(room>=4,f.name+' has somewhere to stand');}
});

// Bots walk every arena. If they take the left of two equal routes, one team's flag is easy and the other's is hard.
for(const key of Object.keys(MAPS))for(const [size,T] of Object.entries(SIZES))test(`the right half of ${MAPS[key].name} plays exactly like the left, ${size}`,()=>{
 const c=arena(key,T,'flags');
 let looked=0;const wrong=[];
 for(const f of c.G.flags)for(const [dx,dy] of [[3.3,-7.7],[-21.1,12.9]]){const tx=f.x+dx,ty=f.y+dy;if(!c.passable(Math.floor(tx/T),Math.floor((ty-OY)/T)))continue;
  for(let r=1;r<ROWS-1;r++)for(let k=1;k<COLS-1;k++){if(!c.passable(k,r))continue;const x=(k+.5)*T+2.3,y=OY+(r+.5)*T-3.1,a=c.steer({x,y},tx,ty),b=c.steer({x:c.W-x,y},c.W-tx,ty);looked++;
   if(Math.abs(a.x+b.x)>1e-6||Math.abs(a.y-b.y)>1e-6)wrong.push(`${k},${r} to ${f.name}`);}}
 assert.ok(looked>1000,'the whole floor was walked: '+looked);
 assert.deepEqual(wrong,[],`${wrong.length} of ${looked} steps differ between the halves`);
});

// How far a chicken has to run to the first gate, in tiles, round the walls and pits. Deep custard slows it to about half, so it counts nearly double.
function run(c){
 const N=4,W=COLS*N,H=ROWS*N,R=74/c.T,g={x:c.G.cps[0].x/c.T,y:(c.G.cps[0].y-OY)/c.T},free=new Uint8Array(W*H),D=new Float64Array(W*H).fill(Infinity),B=[];
 const body=[[0,0],[-.36,0],[.36,0],[0,-.36],[0,.36]],put=(d,k)=>(B[Math.floor(d*8)]||=[]).push(k);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=(i+.5)/N,y=(j+.5)/N;free[j*W+i]=body.every(([a,b])=>c.passable(Math.floor(x+a),Math.floor(y+b))&&c.G.grid[Math.floor(y+b)][Math.floor(x+a)]!=='^');if(free[j*W+i]&&Math.hypot(x-g.x,y-g.y)<=R){D[j*W+i]=0;put(0,j*W+i);}}
 const dirs=[[1,0],[0,1],[1,1],[1,-1],[2,1],[1,2],[2,-1],[1,-2]].flatMap(([a,b])=>[[a,b],[-a,-b]]);
 for(let s=0;s<B.length;s++)for(let z=0;z<(B[s]||[]).length;z++){const k=B[s][z],i=k%W,j=(k-i)/W;for(const [a,b] of dirs){const x=i+a,y=j+b,n=y*W+x,d=D[k]+Math.hypot(a,b)/N*(c.G.grid[Math.floor(y/N)]?.[Math.floor(x/N)]==='m'?1/.55:1);if(x<0||y<0||x>=W||y>=H||!free[n]||d>=D[n]-1e-9)continue;D[n]=d;put(d,n);}}
 return p=>D[Math.floor((p.y-OY)/c.T*N)*W+Math.floor(p.x/c.T*N)];
}
for(const key of Object.keys(MAPS))for(const [size,T] of Object.entries(SIZES))test(`Chicken Racing starts everybody level on ${MAPS[key].name}, ${size}`,()=>{
 const c=arena(key,T,'race'),far=run(c),at=c.ents.map(e=>({x:e.x,y:e.y})),d=at.map(far),last=c.G.cps[3];
 assert.ok(d.every(Number.isFinite),'every mark can reach gate 1');
 // Corners, belts and ice make up the rest: the marks were set by racing eight bots from them hundreds of times.
 assert.ok(Math.max(...d)-Math.min(...d)<=3.2,'the runs to gate 1 differ by '+(Math.max(...d)-Math.min(...d)).toFixed(1)+' tiles');
 for(const [i,p] of at.entries()){
  assert.ok(Math.hypot(p.x-last.x,p.y-last.y)<8.5*T,'the start is by the last gate');
  assert.ok('.S~'.includes(c.at(p.x,p.y)),'a mark is on plain floor or ice, never on a crate, a pit or a spike');
  for(const q of at.slice(i+1))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>=44,'nobody starts on top of anybody');
 }
});
for(const key of Object.keys(MAPS))test(`the start of ${MAPS[key].name} is one line, not eight scattered marks`,()=>{
 const m=arena(key,40,'race').G.marks.map(p=>({x:p.x/40,y:p.y/40})),a=m[0],b=m[7],long=Math.hypot(b.x-a.x,b.y-a.y);
 assert.equal(m.length,8);assert.ok(long<12,'the line is '+long.toFixed(1)+' tiles long');
 for(const [i,p] of m.entries()){
  const off=Math.abs((p.x-a.x)*(b.y-a.y)-(p.y-a.y)*(b.x-a.x))/long;assert.ok(off<=1.6,`mark ${i+1} is ${off.toFixed(1)} tiles off the line`);
  if(i){const step=Math.hypot(p.x-m[i-1].x,p.y-m[i-1].y);assert.ok(step<=2.8,`mark ${i+1} is ${step.toFixed(1)} tiles from its neighbour`);}
 }
});
test('a map that names a row for B gets it: in Frosty Keep B is on the ice bridge between the pits',()=>{
 for(const [key,m] of Object.entries(MAPS))if(m.flagRow)for(const T of Object.values(SIZES)){const b=arena(key,T,'flags').G.flags[1];assert.equal(Math.floor((b.y-OY)/T),m.flagRow,m.name);}
 for(const T of Object.values(SIZES)){const c=arena('frost',T,'flags'),b=c.G.flags[1];assert.equal(c.at(b.x,b.y),'~','B is on the ice');assert.ok([-1,1].every(s=>[1,2,3].some(k=>c.at(b.x+s*k*T,b.y)==='W')),'with cold water on both sides');}
});
test('the start line is drawn on the floor: one chequered band ahead of the marks, never over a pit, and only in a race',()=>{
 const draw=(mode,c)=>{
  const squares=[],ctx={beginPath(){},fill(){},moveTo:(x,y)=>squares.push([x,y]),lineTo:(x,y)=>squares.at(-1).push(x,y)};
  vm.runInNewContext(cut('function drawStartLine(){','\n}')+line("if(G.mode==='race'&&G.cps){"),{G:{...c.G,mode},T:c.T,tileAt:c.at,ctx,INK:'',CREAM:'',drawGate(){}});return squares;
 };
 for(const key of Object.keys(MAPS)){
  const c=arena(key,40,'race'),all=draw('race',c),marks=c.G.marks;assert.ok(all.length>60,key+' has '+all.length+' squares');
  for(const q of all){const x=(q[0]+q[4])/2,y=(q[1]+q[5])/2;assert.ok(!'oL'.includes(c.at(x,y)),key+' paints over a pit');assert.ok(marks.some(m=>Math.hypot(m.x-x,m.y-y)<140),key+' strays from the marks');}
  for(const m of marks)assert.ok(all.some(q=>Math.hypot(q[0]-m.x,q[1]-m.y)<90)||[-1,0,1].some(i=>'oL'.includes(c.at(m.x+i*40,m.y+40)+c.at(m.x+i*40,m.y-40))),key+' has a gap in front of a mark');
  assert.equal(draw('ffa',c).length,0);
 }
});
test('starting marks are drawn by lot, and a guest never moves the host\'s chickens',()=>{
 const code=cut("if(mode==='race'){",'\n if(!setup)');assert.match(code,/if\(!setup\)\{ const lane=shuffle\(/);
});
