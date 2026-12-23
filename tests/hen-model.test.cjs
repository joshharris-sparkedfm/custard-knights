const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.resolve(__dirname,'../game/'+name+'.js'),'utf8');
const kit=(()=>{const window={};vm.runInNewContext(read('armour-kit'),{window});return window.CKArmourKit})();
// One corner of a part: where it is, its colour, and the joint that moves it.
const corners=(part,keep=()=>true)=>{const b=Buffer.from(kit.parts[part][0],'base64'),out=[];
 for(let i=0;i<b.length;i+=12){const v={x:b.readInt16LE(i)/4096,y:b.readInt16LE(i+2)/4096,z:b.readInt16LE(i+4)/4096,colour:kit.m[b[i+6]],joint:b[i+7]};if(keep(v))out.push(v)}return out};
const most=(list,of)=>Math.max(...list.map(of));
// The software renderer draws real birds without a browser.
const window={};let last;
const context=vm.createContext({window,atob,Date:{now:()=>100},document:{createElement:()=>({addEventListener(){},getContext:type=>type==='2d'?{clearRect(){},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:({data})=>{last=data.slice()}}:null})}});
for(const name of ['armour-kit','cast-raster','armour'])vm.runInContext(read(name),context);
function bird(chickSkin,face,color){
 assert.ok(window.CKArmour.prepare([{id:3,face,color,chick:true,chickSkin,kit:{helm:'great',metal:'steel'},walk:0,vx:0,vy:0,x:300,y:200}],.4,false,{mounted:()=>'bird',winner:()=>false}));return last;
}
// Change only the player's colour. Whatever changes on the bird is what tells you whose it is.
function share(skin,face){
 const a=bird(skin,face,'#ff3b30'),b=bird(skin,face,'#2f6bff');let ink=0,own=0;
 for(let i=0;i<a.length;i+=4)if(a[i+3]){ink++;if(Math.abs(a[i]-b[i])+Math.abs(a[i+2]-b[i+2])>60)own++}
 return own/ink;
}
test('a player who is a chicken shows their colour from every side',()=>{
 for(const skin of ['hen','rooster','rubber','custard','knight'])for(let i=0;i<8;i++){
  const part=share(skin,i*Math.PI/4);assert.ok(part>.045,`${skin} from side ${i}: ${(part*100).toFixed(1)}%`);
 }
});
test('a scarf the same colour as the bird still has an edge',()=>{
 // Take the same bird with no scarf, and count the spots the scarf has made much darker.
 const plain=(skin,face)=>{assert.ok(window.CKArmour.prepare([{id:3,face,color:'#fff',chick:true,chickSkin:skin,walk:0,vx:0,vy:0,x:300,y:200}],.4,false,{mounted:()=>'bird',winner:()=>false}));return last};
 for(const [skin,own] of [['rooster','#e0762e'],['golden','#ff9f43'],['rubber','#ffc933']]){const sides=[];for(let i=0;i<8;i++){
  const a=bird(skin,i*Math.PI/4,own).slice(),b=plain(skin,i*Math.PI/4);let edge=0,ink=0;
  for(let k=0;k<a.length;k+=4)if(b[k+3]>200&&a[k+3]>200){ink++;if(a[k]+a[k+1]+a[k+2]<.38*(b[k]+b[k+1]+b[k+2]))edge++}
  sides.push(100*edge/ink);
 }
  const say=skin+' '+sides.map(v=>v.toFixed(1)).join();assert.ok(Math.min(...sides)>1.2,say);assert.ok(sides.reduce((n,v)=>n+v)/8>2.1,say);}
});
test('Steve never wears a player\'s scarf',()=>{for(let i=0;i<8;i++)assert.equal(share('steve',i*Math.PI/4),0)});
test('a hen\'s brows sit on her eyes and not above her head',()=>{
 for(const part of ['bird_face','lite_face']){
  const brows=corners(part,v=>v.joint===1),eyes=corners(part,v=>v.joint===4);
  assert.ok(brows.length&&eyes.length);
  assert.ok(most(brows,v=>v.z)<most(eyes,v=>v.z)+.03,part+' brows stand up like horns');
  assert.ok(most(brows,v=>Math.hypot(v.x,v.y+.4))<most(eyes,v=>Math.hypot(v.x,v.y+.4))+.05,part+' brows float off the face');
 }
});
test('the helmet band goes over the eyes, not across them',()=>{
 for(const part of ['bird_helm','lite_helm']){
  const pupils=corners(part.replace('helm','face'),v=>v.colour==='pupil').map(v=>v.z),middle=(Math.max(...pupils)+Math.min(...pupils))/2;
  const band=corners(part,v=>v.colour==='gold'&&v.y<-.55&&Math.abs(v.x)>.2);
  assert.ok(band.length);assert.ok(Math.min(...band.map(v=>v.z))>middle+.07,part);
 }
});
test('wing feathers wrap round the body, so from behind they are not the edge of a board',()=>{
 for(const part of ['bird_base','lite_base'])for(const joint of [13,14]){
  const wing=corners(part,v=>v.joint===joint),tips=wing.filter(v=>v.y>.40),side=v=>Math.abs(v.x);
  assert.ok(tips.length);assert.ok(most(tips,side)<most(wing,side)-.09,part+' tips turn in');
 }
});
test('rebuilding the birds keeps the Sunday Roast and every colour',()=>{
 assert.equal(kit.m.length,33);assert.ok(corners('sundayRoast').length>100);
});
