// Runs the page's own arena code on every map, at both sizes.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const page=fs.readFileSync(process.env.CK_PAGE||require.resolve('../index.html'),'utf8').replace(/\r/g,'');
const cut=(from,to)=>{const a=page.indexOf(from);if(a<0)return '';return page.slice(a,page.indexOf(to,a)+to.length);},line=s=>cut(s,'\n');
const COLS=32,ROWS=18,OY=80,SIZES={classic:40,roomier:44},MAPS=vm.runInNewContext('('+cut('const MAPS={','\n};').slice(11).replace(/;$/,'')+')');
function arena(key,T,mode){
 const c={T,COLS,ROWS,OY,W:COLS*T,H:OY+ROWS*T,mode,MAPS,ents:Array.from({length:8},(_,id)=>({id,chick:true,human:id?0:1})),shuffle:a=>a,G:null};
 vm.runInNewContext([line('const SOLID='),cut('function buildGrid(','\n}'),line('const tcol='),line('const centerOf='),line('function tileAt('),line('function solid('),line('function passable('),cut('function flagSpots(','\n}'),cut('function raceGrid(','\n}'),line('function openSpot('),line('function nearestFloor('),
  "const grid=buildGrid(MAPS['"+key+"'].q),floor=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(grid[r][c]==='.')floor.push(centerOf(c,r));G={grid,floor,mapKey:'"+key+"',map:MAPS['"+key+"']};",
  mode==='race'?line("if(mode==='race'){"):line("if(mode==='flags'){"),'this.passable=passable;this.at=tileAt;'].join('\n'),c);
 return c;
}
for(const key of Object.keys(MAPS))for(const [size,T] of Object.entries(SIZES))test(`Flag Frenzy is fair on ${MAPS[key].name}, ${size}`,()=>{
 const c=arena(key,T,'flags'),[a,b,d]=c.G.flags,gap=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 for(const [p,q] of [[a,b],[b,d],[a,d]])assert.ok(gap(p,q)>=p.r+q.r+90,`${p.name} and ${q.name} are ${gap(p,q).toFixed(0)} apart and each reaches ${p.r}`);
 assert.ok(Math.abs(b.x-c.W/2)<.01,'B is as near to red as to blue');
 assert.ok(Math.abs(a.x+d.x-c.W)<.01&&a.y===d.y,'A and C mirror each other');
 for(const f of [a,b,d]){let room=0;for(let r=0;r<ROWS;r++)for(let k=0;k<COLS;k++)if(c.passable(k,r)&&Math.hypot((k+.5)*T-f.x,OY+(r+.5)*T-f.y)<f.r)room++;assert.ok(room>=4,f.name+' has somewhere to stand');}
});
