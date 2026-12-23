const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.resolve(__dirname,'../game/'+name+'.js'),'utf8').replaceAll('\r','');
// The software renderer draws real knights without a browser.
function knight(face){
 const window={};let last;
 const context=vm.createContext({window,atob,Date:{now:()=>100},document:{createElement:()=>({addEventListener(){},getContext:type=>type==='2d'?{clearRect(){},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:({data})=>{last=data.slice()}}:null})}});
 for(const name of ['armour-kit','cast-raster','armour'])vm.runInContext(read(name),context);
 assert.ok(window.CKArmour.prepare([{id:1,face,color:'#57a4db',kit:{helm:'great'},walk:0,vx:0,vy:0,x:300,y:200}],1,false,{mounted:()=>'',winner:()=>false}));
 return {data:last,w:Math.sqrt(last.length/4)};
}
const light=(p,i)=>(p.data[i*4]+p.data[i*4+1]+p.data[i*4+2])/3;
test('there is no pale line under a knight\'s boots',()=>{
 for(const face of [.3,Math.PI/2,Math.PI,-Math.PI/2,2.3]){
  const p=knight(face);let sole=0,boot=0,columns=0,low=0;
  for(let i=p.w*p.w-1;i>=0&&!low;i--)if(p.data[i*4+3]===255)low=Math.floor(i/p.w);
  for(let x=0;x<p.w;x++)for(let y=low;y>low-2;y--)if(p.data[(y*p.w+x)*4+3]===255){sole+=light(p,y*p.w+x);boot+=light(p,(y-4)*p.w+x);columns++;break}
  assert.ok(columns>5,'found the boots');assert.ok(sole<boot*1.02,`facing ${face.toFixed(1)}: sole ${(sole/columns).toFixed(0)}, boot ${(boot/columns).toFixed(0)}`);
 }
});
test('the shader lights the edge of a knight from the side that is seen',()=>{
 const rule=/vec3 n=normalize\(N\);(if\(n\.z>\.0\)n=.*?;)\n/.exec(read('armour'))[1];
 // The rule is one line of arithmetic. Run it as written, on a knight and on a hen.
 const js=rule.replace(/vec3\(n\.xy,-n\.z\)/g,'fold(n)').replace(/([?:])-n\b/g,'$1back(n)').replace(/n=-n;/,'n=back(n);');
 const lit=(n,o)=>vm.runInNewContext(js+'n',{n,hen:false,link:0,...o,fold:v=>({x:v.x,y:v.y,z:-v.z}),back:v=>({x:-v.x,y:-v.y,z:-v.z})});
 const right={x:.98,y:-.1,z:.17};
 for(const o of [{hen:false},{hen:true}])assert.equal(lit(right,o).x,.98,'the shaded side stays shaded');
 assert.equal(lit(right,{link:8}).x,-.98,'a cape has a real back');
 assert.equal(lit({x:.1,y:0,z:.99},{}).z,-.99);assert.equal(lit({x:.1,y:0,z:.99},{}).x,-.1,'so has anything facing right away');
});
