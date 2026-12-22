// Runs the page's own arena code on every map, at both sizes.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const page=fs.readFileSync(process.env.CK_PAGE||require.resolve('../index.html'),'utf8').replace(/\r/g,'');
const cut=(from,to)=>{const a=page.indexOf(from);if(a<0)return '';return page.slice(a,page.indexOf(to,a)+to.length);},line=s=>cut(s,'\n');
const COLS=32,ROWS=18,OY=80,SIZES={classic:40,roomier:44},MAPS=vm.runInNewContext('('+cut('const MAPS={','\n};').slice(11).replace(/;$/,'')+')');
function arena(key,T,mode){
 const c={T,COLS,ROWS,OY,W:COLS*T,H:OY+ROWS*T,mode,MAPS,mapKey:key,setup:null,small:false,ents:Array.from({length:8},(_,id)=>({id,chick:true,human:id?0:1})),shuffle:a=>a,G:null};
 vm.runInNewContext([line('const SOLID='),cut('function buildGrid(','\n}'),line('const tcol='),line('const centerOf='),line('function tileAt('),line('function solid('),line('function passable('),cut('function flagSpots(','\n}'),cut('const RACE_MARKS={','\n};'),line('function openSpot('),line('function nearestFloor('),
  "const grid=buildGrid(MAPS['"+key+"'].q),floor=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(grid[r][c]==='.')floor.push(centerOf(c,r));G={grid,floor,mapKey:'"+key+"',map:MAPS['"+key+"']};",
  mode==='race'?cut("if(mode==='race'){",'\n if(!setup)').replace(/\n if\(!setup\)$/,''):line("if(mode==='flags'){"),'this.passable=passable;this.at=tileAt;'].join('\n'),c);
 return c;
}
for(const key of Object.keys(MAPS))for(const [size,T] of Object.entries(SIZES))test(`Flag Frenzy is fair on ${MAPS[key].name}, ${size}`,()=>{
 const c=arena(key,T,'flags'),[a,b,d]=c.G.flags,gap=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 for(const [p,q] of [[a,b],[b,d],[a,d]])assert.ok(gap(p,q)>=p.r+q.r+90,`${p.name} and ${q.name} are ${gap(p,q).toFixed(0)} apart and each reaches ${p.r}`);
 assert.ok(Math.abs(b.x-c.W/2)<.01,'B is as near to red as to blue');
 assert.ok(Math.abs(a.x+d.x-c.W)<.01&&a.y===d.y,'A and C mirror each other');
 for(const f of [a,b,d]){let room=0;for(let r=0;r<ROWS;r++)for(let k=0;k<COLS;k++)if(c.passable(k,r)&&Math.hypot((k+.5)*T-f.x,OY+(r+.5)*T-f.y)<f.r)room++;assert.ok(room>=4,f.name+' has somewhere to stand');}
});

// How far a chicken has to run to the first gate, in tiles, round the walls and pits.
function run(c){
 const N=4,W=COLS*N,H=ROWS*N,R=74/c.T,g={x:c.G.cps[0].x/c.T,y:(c.G.cps[0].y-OY)/c.T},free=new Uint8Array(W*H),D=new Float64Array(W*H).fill(Infinity),B=[];
 const body=[[0,0],[-.36,0],[.36,0],[0,-.36],[0,.36]],put=(d,k)=>(B[Math.floor(d*8)]||=[]).push(k);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=(i+.5)/N,y=(j+.5)/N;free[j*W+i]=body.every(([a,b])=>c.passable(Math.floor(x+a),Math.floor(y+b))&&c.G.grid[Math.floor(y+b)][Math.floor(x+a)]!=='^');if(free[j*W+i]&&Math.hypot(x-g.x,y-g.y)<=R){D[j*W+i]=0;put(0,j*W+i);}}
 const dirs=[[1,0],[0,1],[1,1],[1,-1],[2,1],[1,2],[2,-1],[1,-2]].flatMap(([a,b])=>[[a,b],[-a,-b]]);
 for(let s=0;s<B.length;s++)for(let z=0;z<(B[s]||[]).length;z++){const k=B[s][z],i=k%W,j=(k-i)/W;for(const [a,b] of dirs){const x=i+a,y=j+b,n=y*W+x,d=D[k]+Math.hypot(a,b)/N;if(x<0||y<0||x>=W||y>=H||!free[n]||d>=D[n]-1e-9)continue;D[n]=d;put(d,n);}}
 return p=>D[Math.floor((p.y-OY)/c.T*N)*W+Math.floor(p.x/c.T*N)];
}
for(const key of Object.keys(MAPS))for(const [size,T] of Object.entries(SIZES))test(`Chicken Racing starts everybody level on ${MAPS[key].name}, ${size}`,()=>{
 const c=arena(key,T,'race'),far=run(c),at=c.ents.map(e=>({x:e.x,y:e.y})),d=at.map(far),last=c.G.cps[3];
 assert.ok(d.every(Number.isFinite),'every mark can reach gate 1');
 assert.ok(Math.max(...d)-Math.min(...d)<=2.4,'the runs to gate 1 differ by '+(Math.max(...d)-Math.min(...d)).toFixed(1)+' tiles');
 for(const [i,p] of at.entries()){
  assert.ok(Math.hypot(p.x-last.x,p.y-last.y)<8.5*T,'the start is by the last gate');
  assert.ok('.S~'.includes(c.at(p.x,p.y)),'a mark is on plain floor or ice, never on a crate, a pit or a spike');
  for(const q of at.slice(i+1))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>=44,'nobody starts on top of anybody');
 }
});
test('a map that names a row for B gets it: in Frosty Keep B is on the ice bridge between the pits',()=>{
 for(const [key,m] of Object.entries(MAPS))if(m.flagRow)for(const T of Object.values(SIZES)){const b=arena(key,T,'flags').G.flags[1];assert.equal(Math.floor((b.y-OY)/T),m.flagRow,m.name);}
 for(const T of Object.values(SIZES)){const c=arena('frost',T,'flags'),b=c.G.flags[1];assert.equal(c.at(b.x,b.y),'~','B is on the ice');assert.ok([-1,1].every(s=>[1,2,3].some(k=>c.at(b.x+s*k*T,b.y)==='W')),'with cold water on both sides');}
});
test('the start line is drawn on the floor: a box round every mark, facing gate 1, and only in a race',()=>{
 const draw=(mode,{G})=>{
  const at=[],turned=[],strokes=[],squares=[],ctx=new Proxy({translate:(x,y)=>at.push([x,y]),rotate:a=>turned.push(a),stroke:()=>strokes.push(1),fillRect:()=>squares.push(1)},{get:(o,k)=>k in o?o[k]:()=>{},set:()=>true});
  vm.runInNewContext(cut('function drawStartLine(){','\n}')+line("if(G.mode==='race'&&G.cps){"),{G:{...G,mode},ctx,INK:'',CREAM:'',drawGate(){}});return {at,turned,strokes:strokes.length,squares:squares.length};
 };
 const c=arena(Object.keys(MAPS)[0],40,'race'),d=draw('race',c),g=c.G.cps[0];
 assert.equal(c.G.marks.length,8);assert.deepEqual(d.at.map(([x,y])=>[x,y-9]),[...c.G.marks].map(m=>[m.x,m.y]));assert.equal(d.strokes,8);assert.equal(d.squares,96);
 for(const [i,m] of c.G.marks.entries())assert.ok(Math.abs(d.turned[i]-Math.atan2(g.y-m.y,g.x-m.x))<1e-9);
 assert.equal(draw('ffa',c).strokes,0);
});
test('starting marks are drawn by lot, and a guest never moves the host\'s chickens',()=>{
 const code=cut("if(mode==='race'){",'\n if(!setup)');assert.match(code,/if\(!setup\)\{ const lane=shuffle\(/);
});
