'use strict';
// How the birds look: who wears which coat, and what flies off when one is bonked.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8').replaceAll('\r','');
const page=read('index.html');
const cut=(from,to='\n}\n')=>{const at=page.indexOf(from);assert.ok(at>=0,'missing '+from);return page.slice(at,page.indexOf(to,at)+to.length);};
// The real outfits and coats, with no picture drawn.
const window={};
vm.runInNewContext(read('game/armour-kit.js'),{window});
vm.runInNewContext(read('game/armour.js').replace('root.CKArmour={','offline=true;root.wears=(e,mount)=>({parts:outfit(e,mount,null,false),coat:breed(e,mount)});root.CKArmour={'),{window,atob,document:{createElement:()=>({addEventListener(){}})}});
const kit={helm:'great',plume:'feather'},wears=(skin,mount='bird',o={})=>window.wears({chickSkin:skin,fx:{},...o},mount);
const light=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
test('Steve is a white bird with a big comb and a teal tail, ridden or not',()=>{
 const drawn=cut('CKTournamentArt.drawSteve=','\n };\n'),skin=/chickSkin:'(\w+)'/.exec(drawn)[1];
 for(const [name,bird] of [['in the Story',wears(skin,'bird',{kit})],['with a rider',wears('hen','steve',{kit,house:'custardia'})]]){
  const [r,g,b]=light(bird.coat[0]);assert.ok(Math.min(r,g,b)>220&&r-b<34,name+' he is white, not '+bird.coat[0]);
  for(const part of ['bird_base','bird_crest','bird_rtail'])assert.ok(bird.parts.includes(part),name+' he has his '+part);
  assert.ok(!bird.parts.includes('bird_scarf'),name+' he wears no player colours');
 }
 assert.deepEqual([...wears(skin).coat],[...wears('hen','steve',{kit}).coat],'one coat everywhere');
});
test('ginger belongs to the runner and the racer you unlock',()=>{
 for(const bird of [wears('rooster'),wears('rooster','bird',{kit})]){const [r,,b]=light(bird.coat[0]);assert.ok(r-b>150)}
});
test('the hand-drawn Steve has no ginger left on him',()=>{
 const art=cut('function drawSteve(e,r,fx,moving){');
 for(const old of ['#E89A45','#C9692A','#C8621E'])assert.ok(!art.includes(old),old);
});
// What is painted for one flying body, in each kind of cast.
function flight(kind,{live,ready,sprites=false}){
 const seen=[],note=name=>(...a)=>{seen.push(name);return true};
 const c={KV:1,ctx:new Proxy({},{get:()=>()=>{},set:()=>true}),impactDust:{},clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),sizeMul:()=>1,liveCast:()=>live,useSprites:()=>sprites,
  CKArmour:{has:()=>ready,draw:note('model')},drawKnightSprite:note('knight'),drawChickenSprite:note('hen sprite'),drawChicken:note('hen drawing')};
 vm.runInNewContext(cut('function drawSendOff(p){')+'drawSendOff(p)',Object.assign(c,{p:{sendOff:kind,ghost:{r:16},x:0,y:0,z:9,rot:0,size:1}}));return seen;
}
test('a bonked hen flies off as a hen, however the knights are drawn',()=>{
 for(const live of [true,false])assert.deepEqual(flight('hen',{live,ready:true}),['model']);
 assert.deepEqual(flight('hen',{live:false,ready:false}),['hen drawing']);
 assert.deepEqual(flight('hen',{live:false,ready:false,sprites:true}),['hen sprite']);
 assert.deepEqual(flight('tumble',{live:false,ready:true}),['knight'],'knights are not swapped for models');
});
test('flying hens are posed with the flock when knights are drawn by hand',()=>{
 const line=cut('if(!liveCast()&&G.horde)CKArmour.prepare(',';'),ghost={r:16,chick:true};let posed=null;
 vm.runInNewContext(line,{liveCast:()=>false,G:{horde:{},clock:1,parts:[{sendOff:'hen',ghost},{sendOff:'tumble',ghost:{}},{kind:'feather'}]},SET:{},kitchen:[],flock:[{}],CKArmour:{prepare:list=>{posed=list}}});
 assert.equal(posed.length,2);assert.equal(posed[1],ghost);
});
test('a word star sits over the blow and leaves the knight in view',()=>{
 const stars=[],hen={type:'hen',r:16,x:752,y:440,hp:0},knight={x:706,y:440,r:16};
 const c={G:{horde:{boss:null},shake:0,clock:9,bonkAt:0},SET:{},rand:()=>0,henAt:()=>hen,swinger:()=>knight,feathers(){},dust(){},henOff(){},isMine:()=>false,
  CKFlockFx:{throwOf:()=>({sky:false,speed:300,word:true}),parcel:b=>b,WORDS:['BONK!']},bonkStar:(x,y,size,word)=>stars.push({x,y,size,word})};
 vm.runInNewContext(cut('function watchPluck(')+'watchPluck(752,440,13,0)',c);
 const [s]=stars;assert.equal(s.word,0);
 assert.ok(s.size<=38,'about a fifth smaller, not '+s.size);
 // Its lowest point stays above the middle of the knight, whose face is about 34 up.
 assert.ok(s.y+s.size<=knight.y-14,'it hangs to '+(s.y+s.size-knight.y));
});
