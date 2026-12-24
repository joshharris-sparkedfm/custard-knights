// The stickers in the Big Book of Bonks, and the small pictures of the clothes they bring. Drawn here in code: nothing to load.
// Each one is painted once at the size it is asked for, cut out with a cream edge, and kept.
(function(root){'use strict';
const TAU=Math.PI*2,INK='#291A33',PAPER='#fff6e2',STEEL='#c6d0e4',SHADE='#8f9cbc',CRUST='#e9a64f',DARK='#b8692a',RED='#d8344a',GOLD='#ffcb3d',WOOD='#c58448',STONE='#a29bb0',HOLE='#160c1d',WHITE='#fffaf0';

/* ---- A brush, on a square from -50 to 50. The first eight strokes are the ones the pantry uses. ---- */
function brush(c){
 const traced=d=>typeof d==='string'?new root.Path2D(d):d;
 const done=(fill,line,edge)=>{if(fill){c.fillStyle=fill;c.fill()}if(line){c.lineWidth=line;c.strokeStyle=edge||INK;c.stroke()}};
 const k={c,
  o(x,y,rx,ry,fill,line=3.4,a=0,edge){c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);done(fill,line,edge)},
  p(d,fill,line=3.4,edge){const q=traced(d);if(fill){c.fillStyle=fill;c.fill(q)}if(line){c.lineWidth=line;c.strokeStyle=edge||INK;c.stroke(q)}},
  r(x,y,w,h,q,fill,line=3.4,edge){c.beginPath();c.roundRect(x,y,w,h,q);done(fill,line,edge)},
  t(s,x,y,size,fill,line=0){c.font=size+'px "Lilita One",sans-serif';c.textAlign='center';c.textBaseline='middle';if(line){c.lineWidth=line;c.strokeStyle=INK;c.strokeText(s,x,y)}c.fillStyle=fill;c.fillText(s,x,y)},
  l(d,width,edge=INK){k.p(d,null,width,edge)},
  // A line with an ink edge round it: string, handles, wire.
  rope(d,width,colour){k.p(d,null,width+4.6);k.p(d,null,width,colour)},
  at(x,y,s,a,draw,...rest){c.save();c.translate(x,y);c.rotate(a);if(Array.isArray(s))c.scale(...s);else c.scale(s,s);draw(k,...rest);c.restore()},
  // Take a bite out of what is already there, and ink the edge of it.
  bite(d,edge){c.save();c.globalCompositeOperation='destination-out';c.fillStyle='#000';c.fill(traced(d));c.restore();k.p(edge,null)},
  inside(d,draw){c.save();c.clip(traced(d));draw(k);c.restore()}
 };
 return k;
}

/* ---- The shapes everything is made of. Each sits round its own middle, about forty across. ---- */
const helm=(k,o={})=>{
 if(o.plume!==null)k.p('M-3 -19C-8 -34 6 -43 21 -37C15 -34 16 -26 6 -18Z',o.plume||RED);
 k.p('M-19 17C-21 -2 -21 -21 0 -21C21 -21 21 -2 19 17Q0 25 -19 17Z',o.steel||STEEL);
 k.p('M7 -19C20 -17 19 0 17.5 16.500Q12 19 7 20Z',o.shade||SHADE,0);
 k.p('M-13 -11C-12 -15 -8 -17 -4 -17.5',null,3,'#fff');
 if(o.slit!==false){k.p('M-17 -5H17V3H-17Z',INK,2);if(o.eyes!==false){const s=o.look||0;k.o(-6+s,-1,2.7,2.5,'#fff',0);k.o(6+s,-1,2.7,2.5,'#fff',0)}}
 k.l('M0 4V21',2.6);
 for(const [x,y] of [[-10,9],[-6,14],[9,9],[6,14]])k.o(x,y,1.4,1.4,INK,0);
};
const boot=(k,steel=STEEL)=>{
 k.p('M-10 -22H9L10 1C20 2 27 8 27 17H-11Z',steel);k.p('M-10 -9H9.500M-10.5 2C-4 5 4 4 10 1',null,2.6);
 k.r(-13,15,42,7.5,3,'#7a3f2a');k.p('M-6 -18V-12',null,3,'#fff');
};
const chicken=(k,o={})=>{
 k.p('M-19 -2C-31 -14 -34 -4 -31 3C-31 9 -25 12 -18 9Z',WHITE);
 if(o.legs!==false){k.l('M-5 18V29M7 18V29',6);k.l('M-5 18V28M7 18V28M-9 30H-1M3 30H11',2.8,'#f2a03a')}
 k.p('M-22 4C-22 -8 -8 -8 -4 -14C-3 -30 20 -30 19 -13C18 -4 23 4 15 15C7 25 -20 23 -22 4Z',WHITE);
 k.p('M0 -24C-5 -34 3 -34 4 -29C5 -37 13 -36 12 -29C18 -34 21 -27 15 -23Z',RED,3);
 k.p('M18 -18L31 -13L18 -8Z','#f5a623',3);k.p('M18 -7C23 -6 23 2 18 1C15 0 15 -5 18 -7Z',RED,2.6);
 if(o.asleep)k.p('M6 -16Q9.5 -12 13 -16',null,2.8);else{k.o(10,-16,2.8,3.2,INK,0);if(o.cross)k.p('M4 -22L13 -19',null,3)}
 if(!o.plain)k.p('M-13 3C-9 12 3 12 6 2C0 5 -7 5 -13 3Z','#f3dcc0',2.8);
};
const pie=(k,o={})=>{
 k.p('M-29 3H29L22 21Q0 25 -22 21Z','#9aa6c2');k.p('M12 6H26L20 19L14 20Z','#7683a4',0);
 k.p('M-30 4C-29 -21 29 -21 30 4Q0 12 -30 4Z',CRUST);
 k.p('M-30 4C-31 -2 -26 -4 -22 -1C-19 -5 -13 -4 -11 0C-8 -4 -2 -4 0 1C3 -4 9 -4 11 0C14 -4 20 -5 22 -1C27 -4 31 -2 30 4Q0 12 -30 4Z','#f6c578',2.8);
 if(o.slits!==false)k.p('M-11 -12L-8 -6M0 -14V-8M11 -12L8 -6',null,3,DARK);
};
const feather=(k,colour='#fff',o={})=>{
 k.p('M-6 20C-21 14 -25 0 -19 -9L-12 -6L-16 -15C-11 -26 2 -33 16 -33C23 -33 26 -27 22 -24C27 -17 24 -8 19 -2L12 -5L16 3C11 11 4 18 -6 20Z',colour,o.line||3.4);
 k.p('M-14 -5C-12 -14 -6 -22 5 -26',null,4,'#ffffff66');
 k.p('M-13 36C-9 18 1 -6 16 -25',null,o.line||3.2);k.p('M-9 6L-2 5M3 -6L10 -7',null,2.4);
};
const egg=(k,colour=WHITE)=>{k.p('M0 -26C13 -26 21 -4 21 7C21 20 11 26 0 26C-11 26 -21 20 -21 7C-21 -4 -13 -26 0 -26Z',colour)};
const flame=(k,outer='#ff7a2b',inner=GOLD)=>{k.p('M0 24C-19 24 -23 8 -14 -4C-12 2 -8 2 -8 -5C-9 -16 -3 -23 5 -29C5 -17 21 -9 20 7C19 18 11 24 0 24Z',outer);k.p('M1 20C-10 20 -11 10 -5 4C-3 9 1 7 0 -2C7 3 12 6 10 13C9 18 6 20 1 20Z',inner,0)};
const star=(k,colour=GOLD,line=3.4)=>k.p('M0 -20L6 -7L20 -6L9 3L13 17L0 9L-13 17L-9 3L-20 -6L-6 -7Z',colour,line);
const burst=(k,colour=GOLD)=>k.p('M0 -24L6 -9L21 -16L13 -2L27 5L11 8L13 24L0 13L-13 24L-11 8L-27 5L-13 -2L-21 -16L-6 -9Z',colour);
// A mailed fist coming in from the left, with room to hold something.
const fist=k=>{k.p('M-30 -13H-9V14H-30Z',STEEL);k.p('M-24 -13V14M-16 -13V14',null,2.6);k.p('M-10 -15C2 -19 16 -17 18 -9C22 -8 22 -1 19 0C22 3 20 9 16 9C16 15 8 17 -10 15Z',STEEL);k.p('M4 -9H18M4 0H19M4 9H16',null,2.8);k.p('M-7 -13C1 -20 12 -21 14 -15C14 -11 6 -10 0 -7Z','#dfe6f4',3)};
// The same hand flat out, pushing.
const palm=k=>{k.p('M-30 -11H-6V13H-30Z',STEEL);k.p('M-22 -11V13M-14 -11V13',null,2.6);k.p('M-7 -13C2 -14 4 -23 10 -22C15 -21 13 -13 12 -8C14 -2 14 8 12 15C4 19 -2 16 -7 14Z',STEEL);k.p('M12 -4H3M13 3H3M12 10H3',null,2.6)};
const plank=(k,w=64)=>{k.p(`M${-w/2} -8L${w/2-2} -9L${w/2} -3L${w/2-2} 2L${w/2} 8L${-w/2+1} 9L${-w/2-2} 3L${-w/2+1} -2Z`,WOOD);k.p(`M${-w/2+8} -2H-4M4 -4H${w/2-9}M${-w/2+12} 4H${w/2-14}`,null,2.4,'#8c5426')};
const spoon=(k,metal='#dbe3f2')=>{k.rope('M0 -2V34',4.6,metal);k.o(0,-16,11,15,metal);k.p('M-5 -22C-4 -26 -1 -27 1 -27',null,3,'#fff')};
const bun=(k,o={})=>{k.p('M-27 12C-30 -14 -14 -21 0 -21C14 -21 30 -14 27 12C20 19 -20 19 -27 12Z','#e39a3d');k.p('M-24 9C-14 14 14 14 24 9C20 17 -20 17 -24 9Z','#ffe3ad',0);if(!o.plain)for(const [x,y] of [[-13,-7],[1,-12],[14,-5],[-3,0],[8,3]])k.o(x,y,2.6,2.2,'#5f2f22',0);k.p('M-19 -5C-17 -11 -13 -14 -8 -15',null,3,'#ffd994')};
const bee=k=>{k.o(-3,-11,6,8,'#dff2ff',2.6,-.5);k.o(6,-11,6,8,'#dff2ff',2.6,.5);k.p('M-15 1C-15 -8 14 -9 15 1C15 11 -14 11 -15 1Z',GOLD,3);k.p('M-7 -5V8M1 -6V9',null,4.2);k.o(9,-1,1.9,2.4,INK,0)};
const steam=(k,x,y,s=1)=>k.at(x,y,s,0,()=>k.rope('M0 0q-7 -7 0 -13t0 -13',3.6,'#fff'));
const puff=(k,x,y,r)=>{k.o(x,y,r,r*.85,'#fff',2.8)};
// A hole in the ground, seen from the front.
const hole=(k,x,y,rx,ry)=>{k.o(x,y,rx,ry,HOLE);k.p(`M${x-rx+4} ${y+ry*.35}Q${x} ${y+ry*1.05} ${x+rx-4} ${y+ry*.35}`,null,2.4,'#5b4d6b')};
const plate=(k,rx=43,ry=36)=>{k.o(0,2,rx,ry,WHITE);k.o(0,1,rx*.74,ry*.72,'#efe6d6',2.4,0,'#b9a9b4')};

/* ---- The forty-four ---- */
const PICTURES={
 'went-floor':k=>{
  k.p('M-47 14L-33 -4H33L47 14L42 33H-42Z',STONE);k.p('M-47 14H47M-42 33V40H42V33M-18 -4L-24 14M18 -4L24 14M-16 14V33M16 14V33',null,2.8);
  hole(k,0,14,30,11);
  // Upside down, toes out, going nowhere.
  k.at(-13,-13,[-1.02,-1.02],-.2,boot);k.at(13,-13,[1.02,-1.02],.2,boot);
  k.p('M-30 14A30 11 0 0 0 30 14C24 18 -24 18 -30 14Z',HOLE,0);k.p('M-30 14A30 11 0 0 0 30 14',null,3.4);
 },
 'went-myself':k=>{
  k.at(2,0,0.9,0,()=>{
  // One arm, one mallet, one head. All of them his.
  k.at(-12,-12,1.45,.2,burst);
  k.at(-10,20,1.24,0,helm,{plume:null,look:4});
  k.rope('M-20 -27L30 -21',5.4,WOOD);k.r(-23,-43,24,34,5,'#b8743c');k.p('M-23 -35H1M-23 -17H1',null,2.6);k.p('M-17 -30V-23',null,3,'#e6ae74');
  k.p('M14 41C48 42 50 6 37 -12',null,16);k.p('M14 41C48 42 50 6 37 -12',null,10,STEEL);k.p('M33 27L43 32M36 13L47 13',null,2.8);
  k.r(20,-34,24,24,8,STEEL);k.p('M26 -33V-19M33 -33V-19',null,2.8);k.p('M22 -15C27 -20 36 -20 41 -14',null,3);
  });
 },
 'went-overdone':k=>{
  steam(k,-13,-22,.8);steam(k,11,-22,.86);
  const toast='M-26 -12C-38 -30 -14 -31 0 -31C14 -31 38 -30 26 -12V34H-26Z';
  k.p(toast,'#a4592a');k.inside(toast,()=>{k.p('M-19 -10C-28 -24 -10 -24 0 -24C10 -24 28 -24 19 -10V28H-19Z','#f0b765',0);k.p('M2 42L36 -4V42Z','#2a1a20',0);k.p('M6 34L16 26M18 20L27 10',null,3,'#5a3a34')});k.p(toast);
  k.p('M-17 -9H17V0H-17Z',INK,2.4);k.o(-6,-4.5,2.7,2.5,'#fff',0);k.o(7,-4.5,2.7,2.5,'#fff',0);k.p('M0 1V20M-12 9V9.500M-7 15V15.5',null,3.2);
  k.at(-14,38,[-.4,.4],0,boot);k.at(14,38,.4,0,boot);
 },
 'went-pecked':k=>{
  k.at(0,16,1.42,0,helm,{plume:null,eyes:false,slit:false});
  k.p('M-25 13H25V22H-25Z',INK,2);
  for(const [x,y,a,s] of [[-20,1,.3,1.1],[-3,3,2.2,1],[17,2,1,1.15],[-18,34,2.6,1.15],[15,33,.2,1.15],[-1,39,1.2,.8]])k.at(x,y,s,a,()=>k.p('M0 -6L6 5L-6 5Z',HOLE,2.4));
  k.at(1,-19,.74,0,chicken,{legs:false,cross:true});
 },
 'went-stung':k=>{
  k.p('M-9 -34C-12 -48 6 -50 19 -46C14 -43 13 -37 7 -33Z','#3f84c9');
  k.p('M-40 33C-43 -4 -40 -37 0 -37C40 -37 43 -4 40 33Q0 47 -40 33Z',STEEL);k.p('M15 -34C40 -30 40 -2 37 32Q26 38 15 39Z',SHADE,0);
  k.p('M-35 -18H35V16H-35Z',HOLE);k.p('M0 17V42M-20 26V26.5M-12 33V33.5M20 26V26.5M12 33V33.5',null,3.6);
  k.at(-20,-4,.8,-.12,bee);k.at(20,-5,[-.8,.8],.12,bee);k.at(0,9,1.08,.06,bee);
 },
 'went-wall':k=>{
  const sky='M-36 -40H36Q41 -40 41 -35V41H-41V-35Q-41 -40 -36 -40Z';k.p(sky,'#33407e');
  k.inside(sky,()=>{k.o(-24,-22,9,9,'#fff0b8',0);k.o(-20,-25,8,8,'#33407e',0);for(const [x,y] of [[-6,-30],[4,-6],[33,-6],[-32,2]])k.o(x,y,1.5,1.5,'#fff',0)});
  k.c.setLineDash([.5,6]);k.p('M-20 14C-16 -8 0 -16 12 -20',null,3.6,'#fff');k.c.setLineDash([]);
  k.at(22,-22,.72,.2,burst,'#fff3b0');k.at(22,-23,.3,.5,helm,{plume:RED,eyes:false});
  k.p('M-41 41V14H-29V22H-17V14H-5V22H7V14H19V22H31V14H41V41Z',STONE);k.p('M-41 31H41M-24 22V31M0 22V31M24 22V31M-12 31V41M12 31V41M-34 31V41M34 31V41',null,2.4);
 },
 'went-usual':k=>{
  k.at(-6,-4,1,-.07,()=>{k.r(-27,-38,54,74,4,'#fff1c9');k.t('MENU',0,-27,13,'#8f1c28');for(const y of [-14,0,14,28]){k.p(`M-4 ${y}H20`,null,3.2,'#a98f86');k.p(`M-20 ${y-5}L-11 ${y+5}M-11 ${y-5}L-20 ${y+5}`,null,4.2,RED)}});
  k.at(20,26,1,.06,()=>{k.p('M-22 14L-16 -10H20L25 14Z',WHITE);k.t('YOURS',1.5,3,11.5,INK)});
 },
 'went-rain':k=>{
  k.rope('M2 -12V30C2 42 -13 42 -13 31',4,'#7a3f2a');
  k.p('M-41 6C-38 -30 38 -36 42 6C35 -2 27 -2 21 6C14 -3 6 -3 1 6C-6 -3 -14 -3 -20 6C-27 -2 -35 -2 -41 6Z','#3f84c9');k.p('M-20 6C-18 -10 -12 -20 -2 -26M21 6C20 -10 13 -20 2 -26',null,2.8);
  k.p('M-3 -2L-12 -16L-2 -12L2 -26L8 -13L20 -19L15 -4Z',HOLE,2.8);
  k.at(3,-24,1,.2,()=>{k.p('M-17 2L-12 -14L4 -18L18 -8L16 8L2 16L-12 12Z','#7a7087');k.o(-3,-5,4,3,'#5d546b',0);k.o(8,3,3,2.4,'#5d546b',0);k.p('M-9 -9L2 -13',null,3,'#b8b0c4')});
  k.p('M-36 16L-39 24M34 14L31 22M22 20L20 26M-25 24L-27 30',null,3.6,'#3f84c9');
 },
 'went-english':k=>{
  plate(k);
  k.p('M-32 -4C-34 -20 -20 -24 -12 -17C-4 -22 6 -12 0 -4C2 8 -12 8 -16 3C-24 8 -34 4 -32 -4Z','#fff');k.o(-16,-7,7.5,7,GOLD,2.8);
  k.rope('M-23 20C-14 28 0 28 8 21',8.5,'#a9512f');
  for(const [x,y] of [[14,6],[24,2],[20,13],[30,11],[13,16]])k.o(x,y,5,4,'#e2612f',2.4,.4);
  k.at(17,-15,.74,.32,q=>{helm(q,{plume:null,look:-2});q.p('M-6 -21L1 -11L9 -20',STEEL,3)});
 },
 'did-step':k=>{
  hole(k,17,27,27,12);k.at(26,17,.5,-.12,q=>{for(const x of [-13,-4,5,14])q.r(x-4,-14,8,22,4,STEEL,5)});k.p('M-10 28A27 12 0 0 0 44 28C38 34 -4 34 -10 28Z',HOLE,0);k.p('M-10 27A27 12 0 0 0 44 27',null,3.4);
  k.p('M-20 -40L-2 -42L8 28L-4 31Z','#d99a12');k.p('M-28 -40H-6L4 32H-40Z',GOLD);
  k.p('M-20 -20L-8 -20L-3 14H-25Z','#fff7d0',0);k.at(-14,-3,.8,0,()=>{k.o(5,-15,4.5,4.5,INK,0);k.p('M3 -9L-4 1L-13 -2M-4 1L4 9L-2 16M0 -5L11 -2',null,4.4)});
 },
 'did-bogof':k=>{
  k.at(-21,8,1.08,.24,helm,{plume:RED,look:3});k.at(21,8,[-1.08,1.08],-.24,helm,{plume:'#3f84c9',look:3});
  k.at(0,-22,.92,0,burst);k.p('M-18 -38L-22 -44M18 -38L22 -44',null,3.2);
 },
 'did-everyone':k=>{
  k.r(-46,-29,92,62,7,'#7d2440');k.r(-40,-23,80,50,4,'#f7dfc0',2.6);
  const tins=[RED,'#3f84c9','#6aa84f','#9b6fd0','#f08a2c','#2ea79b','#e277a8'];
  for(let i=0;i<8;i++){const x=-29.5+i%4*19.7,y=-9+(i>>2)*23.5;
   if(i<7){k.o(x,y+2,9.3,9.3,'#8a4a2c',2.6);k.at(x,y,.44,0,helm,{plume:tins[i],eyes:false})}
   else{let d='';for(let j=0;j<20;j++){const a=j/20*TAU,r=j%2?7.6:10;d+=(j?'L':'M')+(x+Math.cos(a)*r).toFixed(1)+' '+(y+Math.sin(a)*r).toFixed(1)}k.p(d+'Z','#fff',2.4);k.o(x,y,4.6,4.6,'#e6d3bb',2,0,'#8a7690')}}
 },
 'did-bees':k=>{
  k.r(-6,-18,46,46,4,WOOD);k.p('M-6 -4H40M-6 13H40',null,2.8);for(const [x,y] of [[6,-11],[17,-11],[28,-11]])k.o(x,y,3,3,HOLE,0);
  k.t('BZZ',17,20.5,12,INK);
  k.at(-19,7,1,0,palm);k.at(4,-33,.72,-.2,bee);k.at(31,-32,.66,.2,bee);k.p('M44 -8L49 -10M44 6H49M44 20L49 22',null,3.2);
 },
 'did-hens':k=>{
  k.p('M-34 -12L-28 -38H30L36 -12Z','#a86a34');k.p('M-24 -29H27M-27 -20H31',null,2.6);
  k.r(-36,-12,72,16,2,HOLE);
  for(const [x,y,s] of [[-27,-9,1],[-13,-13,1.1],[1,-9,1],[15,-13,1.1],[28,-9,1]])k.at(x,y,s,0,()=>{k.o(0,0,8.5,9.5,WHITE,2.8);k.p('M-4 -8C-6 -15 -1 -14 0 -11C2 -16 6 -14 4 -8Z',RED,2.2);k.p('M-3 0L5 3L-3 6Z','#f5a623',2.2);k.o(-3,-2.5,1.5,1.7,INK,0);k.o(3,-2.5,1.5,1.7,INK,0)});
  k.r(-39,2,78,34,3,WOOD);k.p('M-39 13H39M-39 25H39M-20 2V36M20 2V36',null,2.8);
  k.rope('M37 -8C48 -4 44 12 46 24',2.4,'#fff');k.o(46,28,3.6,3.6,RED,2.6);
 },
 'did-traffic':k=>{
  for(const s of [-1,1])k.at(s*24,20,1,s*.5,()=>{k.r(-4.5,6,9,19,3,'#8a5230');k.o(0,-6,15,16,s<0?RED:'#f08a2c');k.p('M-14 1Q0 9 14 1',null,2.8);k.p('M-8 -13C-6 -17 -3 -18 0 -18',null,3,'#ffd9c4')});
  k.at(4,-22,1,-.2,boot);
  k.p('M-4 -24C-14 -44 -34 -46 -38 -36C-46 -35 -44 -25 -36 -24C-37 -17 -28 -15 -22 -19C-16 -14 -8 -16 -4 -24Z','#fff');k.p('M-31 -33C-24 -33 -18 -30 -14 -26M-28 -24C-22 -25 -18 -24 -15 -22',null,2.6);
  k.p('M-3 6V13M8 4V12',null,3.2);
 },
 'did-back':k=>{
  k.at(-4,15,1.16,0,pie);
  k.bite('M-42 24L-32 15C-30 7 -28 13 -23 10C-22 1 -15 2 -13 -2C-9 -5 -12 -9 -9 -16L-30 -26L-48 -4Z','M-34 15C-30 7 -28 13 -23 10C-22 1 -15 2 -13 -2C-9 -5 -12 -9 -10 -12.5');
  k.p('M33 12C46 -30 4 -50 -18 -31L-24 -40L-32 -14L-6 -16L-12 -24C2 -35 26 -24 20 6Z','#3fa66b');
 },
 'did-finally':k=>{
  k.at(0,4,0.88,0,()=>{
  // Nought on the clock, and one more for the road.
  k.at(0,-17,1.72,.1,burst);k.at(2,-17,1.02,.42,helm,{plume:RED,eyes:false});
  k.at(2,-17,1.02,.42,()=>k.p('M-10 -4L-5 1M-5 -4L-10 1M5 -4L10 1M10 -4L5 1',null,2.6,'#fff'));
  k.r(-45,8,90,37,7,'#7a3f2a');k.r(-39,14,78,25,4,'#1f1322',2.8);k.t('0:00',0,27.5,27,'#ff6a4d');
  });
 },
 'did-drawer':k=>{
  k.rope('M-28 6L-36 -30',9,'#e39a3d');k.p('M-37 -24L-32 -25M-35 -14L-30 -15',null,2.6);
  k.p('M27 6C42 -10 38 -32 24 -40',null,8);k.p('M27 6C42 -10 38 -32 24 -40',null,3.6,'#a4592a');k.p('M27 4L24 -38',null,2.4);
  k.at(-10,-19,1,-1.25,()=>{k.p('M-22 0C-12 -13 8 -12 16 -1L27 -10V11L16 1C8 12 -12 12 -22 0Z','#5fb0c9');k.o(-12,-2,2.4,2.6,INK,0);k.p('M-4 -7C-1 -2 -1 3 -4 7',null,2.6)});
  k.o(9,-9,13,13,'#4a3d5c');k.r(4,-27,10,7,2,'#7a6c90',3);k.p('M9 -27C9 -35 16 -35 17 -38',null,3);k.at(18,-41,.24,0,flame);k.p('M2 -13C3 -17 6 -18 8 -18',null,3,'#b8a8cc');
  k.r(-42,4,84,33,4,WOOD);k.p('M-36 11H36V30H-36Z',null,2.6,'#8c5426');k.r(-9,16,18,8,4,GOLD,3);
 },
 'house-eight':k=>{
  for(const [y,r] of [[19,23],[-20,19]]){k.o(0,y,r,r*.98,CRUST);for(let i=0;i<14;i++){const a=i/14*TAU;k.o(Math.cos(a)*r*.86,y+Math.sin(a)*r*.86,2.4,2.4,'#f9d08a',0)}k.o(0,y,r*.52,r*.5,'#8d1f4a',3);k.o(-r*.16,y-r*.16,r*.12,r*.08,'#e06a92',0)}
 },
 'house-bit':k=>{
  k.at(0,2,1,.06,()=>{
   k.r(-33,-37,66,76,2,'#fff');
   k.p('M-14 -4C-16 -26 13 -27 13 -5C13 0 -14 1 -14 -4Z',null,4.2,'#3f84c9');k.p('M-10 -11L9 -12M-5 -24L3 -33L8 -24',null,4.2,RED);
   k.p('M-12 4L-15 23L12 24L10 3M-13 9L-25 1M11 8L24 -8M24 -8L30 -22M-8 24L-9 33L-15 33M6 24L8 33L14 32',null,4.2,'#3f84c9');k.p('M-6 11L4 18M4 10L-6 19',null,4,'#f08a2c');
   k.p('M-29 34H-21M20 36H28',null,4,'#6aa84f');
  });
  k.o(0,-36,8,8,RED);k.o(-2.5,-38.5,2.2,1.8,'#ffc2c8',0);
 },
 'house-poultry':k=>{
  k.at(-2,6,1.26,-.16,q=>{chicken(q,{plain:true});q.p('M-10 -11C-2 -4 12 -5 19 -10C22 0 20 10 12 17C2 20 -10 12 -10 -11Z',STEEL);q.p('M8 -6C10 4 9 12 5 18M-7 0C2 5 12 4 20 0',null,2.6);q.o(13,-1,2,2,GOLD,2)});
  k.p('M-22 -28L-27 -34M-28 -19L-35 -21M34 -30L39 -35',null,3.2,GOLD);
 },
 'house-seat':k=>{
  k.at(0,11,1.42,0,pie,{slits:false});
  // Two cheeks and the bit in the middle, pressed in, not stuck on.
  const seat='M-27 -4C-28 -15 -9 -18 0 -9C9 -18 28 -15 27 -4C26 6 8 7 0 0C-8 7 -26 6 -27 -4Z';
  k.p(seat,'#7f4219',3.2);k.inside(seat,()=>{k.o(-14,2,13,7,'#b9702f',0);k.o(14,2,13,7,'#b9702f',0)});k.p('M-27 1C-25 9 -8 10 0 3C8 10 25 9 27 1',null,2.8,'#ffdf9c');k.p(seat,null,3.2);
  steam(k,-20,-20,.8);steam(k,1,-21,.9);steam(k,22,-20,.8);
 },
 'house-crumbs':k=>{
  k.at(13,-14,1.02,.1,pie);k.bite('M-22 -26L-7 -28C-3 -22 -9 -19 -6 -15C-1 -11 -8 -8 -7 -4C-6 1 -12 1 -14 4L-30 4Z','M-7 -28C-3 -22 -9 -19 -6 -15C-1 -11 -8 -8 -7 -4C-6 1 -12 1 -14 4');
  for(const [x,y,r,a] of [[-15,8,5,.2],[-4,19,4,.6],[-21,19,3.6,0],[-13,29,5,.4],[-28,30,4.2,.2],[-37,39,4,.6],[-22,40,3.2,0],[4,28,3,0]])k.o(x,y,r,r*.8,CRUST,2.8,a);
  k.p('M31 14L38 20M20 18L24 25',null,3.2);
 },
 'house-technically':k=>{
  k.p('M-46 15H46V40H-46Z','#fff');for(let i=0;i<8;i++)for(let j=0;j<2;j++)if((i+j)%2)k.p(`M${-46+i*11.5} ${15+j*12.5}h11.5v12.5h-11.5Z`,INK,0);k.p('M-46 15H46V40H-46Z');
  // Flat out, chin on the line.
  k.p('M-30 0C-42 -14 -46 -4 -42 4C-42 10 -36 12 -28 10Z',WHITE);
  k.p('M-34 8C-36 -14 -10 -20 6 -12C12 -20 32 -18 34 -2C35 8 30 14 22 15H-20C-28 16 -33 14 -34 8Z',WHITE);
  k.p('M12 -14C10 -24 17 -23 18 -18C21 -25 28 -22 26 -16C32 -18 34 -11 30 -9Z',RED,3);
  k.p('M33 -5L45 3L32 6Z','#f5a623',3);k.p('M21 -3Q25 1.5 29 -3',null,2.8);
  k.p('M-20 -4C-16 8 0 8 4 -2C-3 1 -13 1 -20 -4Z','#f3dcc0',2.8);
  k.t('Z',4,-27,17,'#3f84c9',3.4);k.t('Z',18,-40,12,'#3f84c9',3);
 },
 'house-borrow':k=>{
  k.at(0,-1,0.93,0,()=>{
  // It says when it is due back. It does not say which year.
  k.rope('M-34 46L-34 -43',4.6,WOOD);k.o(-34,-45,4.4,4.4,GOLD,3);
  k.p('M-31 -39C-16 -48 -4 -34 12 -40C24 -45 34 -43 43 -38L34 -23L44 -7C34 -12 24 -10 12 -6C-4 0 -16 -12 -31 -4Z',RED);k.p('M-8 -41L-6 -7M22 -43L22 -9',null,2.6,'#8f1c28');k.o(8,-23,8,8,GOLD,2.8);
  k.p('M-32 6C-24 0 -18 4 -12 12',null,2.8);
  k.at(12,21,1,.07,()=>{k.p('M-26 -8L-16 -19H31V19H-16L-26 8Z','#fff3d6');k.o(-18,0,3,3,INK,0);k.t('ON',8,-8,15,'#c22b3a');k.t('LOAN',8,8,15,'#c22b3a')});
  k.at(-24,28,.72,0,fist);
  });
 },
 'house-eyebrows':k=>{
  plate(k,44,37);
  k.p('M-31 -1C-28 -14 -14 -16 -5 -8C-3 -5 -5 -3 -8 -4C-15 -7 -23 -4 -27 1C-29 3 -32 2 -31 -1Z','#6b3a1e');k.p('M31 -1C28 -14 14 -16 5 -8C3 -5 5 -3 8 -4C15 -7 23 -4 27 1C29 3 32 2 31 -1Z','#6b3a1e');
  k.p('M-25 -7L-28 -13M-18 -11L-19 -17M25 -7L28 -13M18 -11L19 -17',null,3);k.o(-31,-1,2.6,2.6,'#ff7a2b',0);k.o(31,-1,2.6,2.6,'#ff7a2b',0);
  k.p('M-14 15Q0 23 14 15',null,2.6,'#cdbfc6');steam(k,-20,-19,.62);steam(k,20,-19,.62);
 },
 'oven-pilot':k=>{
  k.r(-22,30,44,10,3,'#5d546b');k.p('M-13 30V25H13V30',null,3.4);
  k.at(0,8,1.18,0,flame,'#4aa3ea','#d4f2ff');k.o(-5,14,2.4,3,INK,0);k.o(7,14,2.4,3,INK,0);k.p('M-1 20Q1 22 3 20',null,2.4);
  k.at(1,-17,.96,.1,q=>{q.p('M-4 -14C-8 -28 6 -35 19 -30C13 -27 14 -20 6 -13Z',RED);q.p('M-21 9C-21 -12 -12 -16 0 -16C12 -16 21 -12 21 9Q0 14 -21 9Z',STEEL);q.p('M7 -14C18 -11 19 0 18 8.500L7 10.500Z',SHADE,0);q.p('M-24 7C-10 12 10 12 24 7V13C10 18 -10 18 -24 13Z',GOLD,3);q.p('M-14 -5C-13 -9 -10 -11 -6 -12',null,3,'#fff')});
 },
 'oven-peck':k=>{
  k.p('M-40 -42H40V18C40 34 18 43 0 46C-18 43 -40 34 -40 18Z','#7d2440');k.p('M-34 -36H34V17C34 29 15 37 0 39.5C-15 37 -34 29 -34 17Z',null,2.4,'#e2a24c');
  // Three stripes. Every one of them moulted.
  for(const y of [-17,3,23])for(const s of [-1,1])k.at(0,y,[s,1],0,()=>{
   k.p('M1 5C6 -1 10 -13 27 -18C31 -16 31 -11 28 -8C24 -1 12 6 1 5Z',WHITE,3);k.p('M-1 8C8 3 16 -5 26 -13',null,2.4);k.p('M12 -7L13 -1M19 -12L21 -6',null,2.2)});
 },
 'oven-coop':k=>{
  k.p('M-34 -8L-2 -34L32 -10Z',RED);k.p('M-28 -10H25L27 21H-27Z',WOOD);k.p('M-28 0H26M-27 11H27',null,2.6);k.p('M-38 -5L-2 -37L36 -8',null,7);k.p('M-37 -6L-2 -36L35 -9',null,2.8,'#ff8a8a');
  k.o(-1,2,9.5,10,HOLE,3);k.at(-1,5,.42,0,q=>{q.o(0,0,13,13,WHITE,5);q.p('M-6 -11C-8 -20 0 -20 1 -15C5 -21 10 -16 6 -10Z',RED,4);q.p('M4 -1L15 3L4 7Z','#f5a623',4);q.o(-2,-3,2.6,3,INK,0)});
  const wheel=q=>{q.o(0,0,13,13,'#e0a062');q.p('M-12 0H12M0 -12V12M-8 -8L8 8M8 -8L-8 8',null,2.6);q.o(0,0,3.6,3.6,GOLD,2.6)};
  k.at(-20,25,1,0,wheel);k.at(35,29,[.8,1.05],.5,wheel);k.p('M17 21V27M12 40H25M34 8L39 3M41 14H47',null,3.2);
 },
 'oven-mother':k=>{
  k.p('M8 -42C26 -38 40 -10 38 10C36 30 22 41 8 41Z','#e9b7c6');
  k.at(-6,0,[1.56,1.62],0,egg,WHITE);
  k.t('MUM',-6,-17,17,RED);k.p('M-6 12C-20 2 -16 -8 -10 -7C-7 -7 -6 -4 -6 -3C-6 -4 -5 -7 -2 -7C4 -8 8 2 -6 12Z','#ef7f9b',3);
  k.c.setLineDash([3.5,4]);k.p('M-24 25H12',null,3,'#8a7690');k.c.setLineDash([]);
  k.at(28,20,1,.7,()=>{k.r(-3.5,-20,7,28,2,'#3f84c9',3);k.p('M-3.5 8L0 17L3.5 8Z',INK,2.4)});
 },
 'oven-fine':k=>{
  k.r(-40,-34,80,70,9,'#574a68');k.o(0,3,29,29,'#efe6d6');
  for(let i=0;i<9;i++){const a=Math.PI*(.75+i*.1875);k.p(`M${Math.cos(a)*21} ${3+Math.sin(a)*21}L${Math.cos(a)*26} ${3+Math.sin(a)*26}`,null,3.2)}
  k.p('M0 3L-19 21A26 26 0 0 1 -26 3Z',RED,0);k.p('M0 3L-24 17',null,6);k.p('M0 3L-24 17',null,2.4,RED);k.o(0,3,6.5,6.5,GOLD,3);
  k.t('LOW',2,21,10,INK);k.p('M28 -46C36 -36 39 -30 39 -25C39 -13 18 -13 18 -25C18 -31 22 -38 28 -46Z','#6cc7f2');k.p('M23 -25C23 -21 26 -20 28 -20',null,3,'#fff');
 },
 'oven-diy':k=>{
  k.at(0,24,1.24,-.09,plank);k.p('M-20 15L-20 -3C-20 -10 -10 -9 -11 -3',null,7);k.p('M-20 15L-20 -3C-20 -10 -10 -9 -11 -3',null,2.8,'#c9d2e4');k.p('M-16 -1L-6 -3',null,4.6);
  k.at(12,-9,1,.62,()=>{k.r(-4.5,-12,9,46,3,'#e0a062');k.p('M-19 -28H11C18 -28 21 -22 23 -17L14 -15L10 -12H-19Z',STEEL);k.p('M-11 -28V-12',null,2.8);k.p('M-6 -23H6',null,3,'#fff')});
  k.p('M-32 -14L-39 -18M-30 -24L-34 -31',null,3.2);
 },
 'oven-fell':k=>{
  // Three knights, flat on their backs. These are the bottoms of their feet.
  const sole=(x,y,s,a)=>k.at(x,y,s,a,()=>{k.p('M-12 13C-16 -2 -15 -25 0 -25C15 -25 16 -2 12 13C10 25 -10 25 -12 13Z',STEEL);k.p('M-8 11C-11 0 -10 -19 0 -19C10 -19 11 0 8 11C7 19 -7 19 -8 11Z','#a4612f',2.8);k.p('M-8 4H8',null,3);k.p('M-4 -11H4M-4.5 -4H4.5',null,2.6,'#5d3320')});
  k.p('M-47 40C-46 20 -34 14 -22 18C-14 6 14 6 22 18C34 14 46 20 47 40Z',SHADE);
  sole(-34,6,.8,-.26);sole(-14,4,.8,.06);sole(14,4,.8,-.06);sole(34,6,.8,.26);
  k.p('M-24 40C-22 24 22 24 24 40Z',STEEL);sole(-13,19,.92,-.12);sole(13,19,.92,.12);
  k.at(-1,-28,.62,.1,()=>{burst(k);});k.at(-24,-31,.3,.3,star);k.at(24,-31,.3,-.3,star);
 },
 'oven-pillow':k=>{
  k.p('M-40 -14C-46 -24 -36 -29 -29 -23C-18 -29 -8 -21 2 -25C12 -30 20 -23 28 -25C38 -26 38 -15 32 -10C37 0 31 11 34 21C38 31 28 35 21 30C10 36 0 28 -10 33C-20 36 -26 30 -34 32C-45 34 -46 23 -40 18C-45 7 -38 -3 -40 -14Z','#f4ecff');
  k.p('M-24 -5C-18 -11 -10 -9 -7 -3M4 9C10 3 18 6 20 13M-22 17C-16 12 -10 15 -8 20',null,3,'#a895c4');k.p('M-32 -19L-27 -11M-34 27L-28 20M27 26L22 19',null,3,'#a895c4');
  k.p('M20 -8L34 -13L25 1Z',HOLE,2.8);k.at(27,-24,.62,.45,feather,WHITE,{line:4.6});k.p('M44 -4L47 2M38 6L40 12',null,0);
 },
 'oven-duvet':k=>{
  k.r(-48,-18,9,56,3,WOOD);k.r(-41,-4,30,18,7,'#fff');k.at(-20,-5,.8,-1.2,helm,{plume:RED,eyes:false});
  k.p('M-14 22C-20 -6 -8 -28 8 -24C16 -34 34 -32 36 -18C46 -10 46 26 42 32H-39C-42 24 -26 16 -14 22Z','#7fb2e6');k.p('M-2 32C-6 12 0 -8 8 -24M18 32C16 12 22 -8 36 -18M-14 22C4 12 24 14 44 10M-8 -6C8 -10 24 -6 42 -6',null,2.8,'#3a69a6');
  k.r(-48,30,94,9,3,WOOD);k.t('Z',-26,-34,15,'#3f84c9',3.2);k.t('Z',-12,-43,11,'#3f84c9',3);
 },
 'oven-wood':k=>{
  k.at(9,-15,.9,1.42,plank);k.at(-8,-11,.78,1.72,plank);
  k.p('M-28 -4L-21 -9L-14 -3L-7 -9L0 -3L7 -9L14 -3L21 -9L28 -4L25 44H-25Z','#d9a868');k.p('M14 -3L21 -9L28 -4L25 44H12Z','#b98343',0);k.p('M-28 -4L-21 -9L-14 -3L-7 -9L0 -3L7 -9L14 -3L21 -9L28 -4L25 44H-25Z');
  k.r(-17,11,30,21,3,WHITE,2.8);k.t('TA',-2,21.5,16,RED);
 },
 'story-back':k=>{
  // Not the front way, and not empty-handed.
  k.r(-34,-24,52,66,3,'#8c5426');const out='M-27 -17H11V42H-27Z';k.p(out,'#33427f');
  k.inside(out,()=>{k.o(-14,-3,8,8,'#fff0b8',0);k.o(-10.5,-5,7,7,'#33427f',0);k.o(3,-8,1.6,1.6,'#fff',0);k.o(-2,7,1.3,1.3,'#fff',0);k.p('M-30 20C-16 13 0 15 14 20V46H-30Z','#3f7a52',3)});k.p(out);
  k.p('M11 -17L39 -25V48L11 42Z',WOOD);k.p('M20 -18V42M30 -21V45',null,2.6,'#8c5426');k.o(33,13,3,3,GOLD,2.6);
  k.r(-41,-46,66,19,4,'#2f8f5b');k.t('WAY OUT',-8,-36,13.5,'#fff');
  k.p('M-45 27H-9L-15 42H-39Z','#9aa6c2');k.o(-27,27,18,5.5,'#4a5272');for(const [x,y] of [[-30,26],[-22,28],[-4,38],[2,31],[-2,24]])k.o(x,y,2.8,2.3,CRUST,2);
 },
 'story-acting':k=>{
  k.at(15,-8,1,.24,()=>{k.p('M-22 -24C-8 -18 8 -18 22 -24C26 4 18 24 0 30C-18 24 -26 4 -22 -24Z','#8fa4e0');k.p('M-14 -8Q-8 -3 -3 -8M4 -8Q10 -3 15 -8',null,3.6);k.p('M-9 16C-4 6 5 6 10 16Z',HOLE,3);k.o(13,3,2.6,4,'#d6efff',2.2)});
  k.at(-15,6,1.08,-.16,()=>{k.p('M-22 -24C-8 -18 8 -18 22 -24C26 4 18 24 0 30C-18 24 -26 4 -22 -24Z',GOLD);k.p('M-23 -18C-8 -12 8 -12 23 -18L22 -4C8 1 -8 1 -22 -4Z',STEEL,3);k.p('M-16 -9.500L-4 -6.500M4 -6.500L16 -9.5',null,4.2);k.p('M-12 6C-6 20 6 20 12 6C5 9 -5 9 -12 6Z',HOLE,3)});
 },
 'story-bun':k=>{
  const big='M8 -24C-12 -34 -42 -20 -41 8C-40 24 -12 26 4 23L-2 14L7 8L-1 0L8 -7L1 -15Z';
  k.p(big,'#e39a3d');k.inside(big,()=>{k.p('M8 -24L1 -15L8 -7L-1 0L7 8L-2 14L4 23H-6L-11 14L-3 8L-11 0L-2 -7L-9 -15L-1 -25Z','#ffe9bf',0);for(const [x,y] of [[-28,-6],[-18,-16],[-26,9],[-16,2]])k.o(x,y,3,2.6,'#5f2f22',0);k.p('M-34 0C-32 -9 -26 -15 -19 -18',null,3,'#ffd994')});k.p(big);
  k.p('M25 -2L20 4L26 9L20 14L26 20C36 22 42 16 41 9C40 1 32 -3 25 -2Z','#e39a3d');k.p('M25 -2L20 4L26 9L20 14L26 20L31 14L26 9L31 4Z','#ffe9bf',0);k.p('M25 -2L20 4L26 9L20 14L26 20',null,3);k.o(35,9,2.2,2,'#5f2f22',0);
  k.o(13,28,2.6,2.2,CRUST,2.2);k.o(17,-14,2.4,2,CRUST,2.2);k.o(20,34,2.2,2,CRUST,2.2);
 },
 'story-whisk':k=>{
  // The order went one way, and the other way.
  k.at(11,-15,1,.1,()=>{k.p('M-12 -28H27V8L20 3L13 11L5 3L-3 10L-12 2Z',WHITE);k.t('ORDER',8,-17.5,11.5,RED);k.p('M-4 -6H20',null,3,'#a98f86')});
  k.at(18,25,1,-.2,()=>{k.p('M-13 -8L-5 -14L3 -6L11 -14L18 -6L26 -11V18H-13Z',WHITE);k.p('M-5 1H18M-5 10H9',null,3,'#a98f86')});
  k.at(-23,1,1.12,-.3,()=>{k.rope('M0 14V36',7,'#a4592a');for(const w of [18,10])k.p(`M0 14C${-w} 6 ${-w} -36 0 -36C${w} -36 ${w} 6 0 14Z`,w>12?PAPER:null,6.4);for(const w of [18,10])k.p(`M0 14C${-w} 6 ${-w} -36 0 -36C${w} -36 ${w} 6 0 14Z`,null,2.6,'#c9d4e8');k.rope('M0 14V-34',2.4,'#c9d4e8');k.r(-5,11,10,7,2,GOLD,3)});
 },
 'story-horse':k=>{
  k.p('M-20 4V-16C-20 -40 11 -44 14 -23',null,12);k.p('M-20 4V-16C-20 -40 11 -44 14 -23',null,5.4,'#c9d2e4');
  k.r(-31,0,46,36,6,GOLD);k.p('M4 2H15V34H4Z','#d99a12',0);k.r(-31,0,46,36,6,null);k.o(-9,14,5,5,HOLE,0);k.p('M-9 16V26',null,5);
  k.at(20,18,.92,2.86,()=>{const d='M-16 20C-26 -4 -16 -24 0 -24C16 -24 26 -4 16 20';k.p(d,null,16);k.p(d,null,9,'#b8693a');for(const [x,y] of [[-19,4],[-14,-13],[0,-20],[14,-13],[19,4]])k.o(x,y,1.9,1.9,INK,0);k.p('M-21 21H-10M10 21H21',null,4)});
  k.p('M20 -37L26 -43M24 -29L32 -31',null,3.2);
 },
 'story-sit':k=>{
  for(let i=0;i<7;i++){const a=-Math.PI/2+i/7*TAU;k.at(Math.cos(a)*35,Math.sin(a)*35,1,a+Math.PI/2,()=>{k.p('M-11 -4C-10 -16 10 -16 11 -4L7 -5C5 -10 -5 -10 -7 -5Z',WOOD,2.8);k.o(0,1,8,8,[RED,'#3f84c9','#6aa84f','#9b6fd0','#f08a2c','#2ea79b','#e277a8'][i],2.8)})}
  k.o(0,0,25,25,'#e0a062');k.o(0,0,20,20,WHITE,2.4);
  k.o(0,3,14,13,'#6b3527',3);k.p('M-13 1C-13 -14 13 -14 13 1C9 7 6 0 2 5C-2 9 -4 1 -8 5C-11 6 -13 4 -13 1Z','#fff6e6',2.6);k.o(0,-9,4,4,RED,2.4);
 },
 'story-third':k=>{
  k.p('M-13 -8L-22 14L-13 10L-8 18L-1 -4ZM13 -8L22 14L13 10L8 18L1 -4Z',RED);const n=12;let d='';for(let i=0;i<n*2;i++){const a=i/(n*2)*TAU,r=i%2?20:24.5;d+=(i?'L':'M')+(Math.cos(a)*r).toFixed(1)+' '+(-18+Math.sin(a)*r).toFixed(1)}k.p(d+'Z',RED);k.o(0,-18,14.5,14.5,WHITE,3);k.t('3rd',0,-17.5,13,RED);
  for(const [x,y,a] of [[-27,24,-.16],[0,29,.05],[27,24,.2]])k.at(x,y,1,a,()=>{k.r(-12,-12,24,24,5,'#fff');k.o(0,0,3.8,3.8,INK,0)});
 },
 'story-spoons':k=>{
  for(const [x,y,s,a] of [[-30,-10,.72,-.5],[30,-10,.72,.5],[-19,-17,.78,-.3],[19,-17,.78,.3],[-7,-22,.84,-.1],[8,-20,.84,.14]])k.at(x,y,s,a,spoon,Math.abs(x)>25?'#b9c4db':'#dbe3f2');
  k.p('M-44 2H44L38 12H-38Z',HOLE);k.r(-42,8,84,30,4,WOOD);k.p('M-36 14H36V32H-36Z',null,2.6,'#8c5426');k.o(0,23,5,5,GOLD,3);
 }
};
// The shelf at the end pays in buns.
const BUN=k=>k.at(0,3,1.5,0,bun);

/* ---- Cutting out ---- */
const blank=(w,h)=>{const v=root.document.createElement('canvas');v.width=w;v.height=h;return v};
// BOX leaves room round the drawing for the paper edge and its shadow.
const BOX=117,EDGE=5,kept=new Map();
// The same drawing in one flat colour, spread outwards by so much: that is the paper it was cut from.
function cut(art,px,by,colour){
 const v=blank(px,px),c=v.getContext('2d'),steps=20;
 for(let i=0;i<steps;i++)c.drawImage(art,Math.cos(i/steps*TAU)*by,Math.sin(i/steps*TAU)*by);
 c.drawImage(art,0,0);c.globalCompositeOperation='source-in';c.fillStyle=colour;c.fillRect(0,0,px,px);return v;
}
function stage(px,draw){const v=blank(px,px),c=v.getContext('2d');c.lineJoin=c.lineCap='round';c.translate(px/2,px/2);c.scale(px/BOX,px/BOX);draw(brush(c));return v}
function keep(name,size,make){const key=name+'|'+size;let v=kept.get(key);if(!v){v=make(Math.round(size*2));kept.set(key,v)}
 // The book and the card can show the same one at once, so each asker gets its own copy.
 const out=blank(v.width,v.height);out.getContext('2d').drawImage(v,0,0);out.className='find-art';out.style.width=out.style.height=size+'px';return out}
function mounted(px,draw,bare){
 const art=stage(px,draw),u=px/BOX,v=blank(px,px),c=v.getContext('2d');
 if(bare){c.drawImage(cut(art,px,(EDGE+1)*u,'#7a4a2a8c'),0,0);c.globalCompositeOperation='destination-out';c.drawImage(cut(art,px,(EDGE-1)*u,'#000'),0,0);c.globalCompositeOperation='source-over';c.drawImage(cut(art,px,(EDGE-1)*u,'#c9a4684d'),0,0);return v}
 c.drawImage(cut(art,px,EDGE*u,'#1d0d1a59'),0,2.6*u);c.drawImage(cut(art,px,EDGE*u,PAPER),0,0);c.drawImage(art,0,0);return v;
}
const sticker=(id,size,{bare=false}={})=>{if(!PICTURES[id])throw Error('No picture for '+id);return keep(id+(bare?'|bare':''),size,px=>mounted(px,PICTURES[id],bare))};
const bunny=size=>keep('bun',size,px=>mounted(px,BUN));

/* ---- The clothes: a feather in the colour, a square of cloth, or a small knight in the pose ---- */
const small=(k,o={})=>{
 // One knight, all of him, standing on the point he turns about.
 const arm=o.arm||'M17 -14C27 -10 27 2 22 7',other=o.other||'M-17 -14C-27 -10 -27 2 -22 7';
 k.at(-9,-3,[-.42,.42],0,boot);k.at(9,-3,.42,0,boot);
 k.rope(other,6,STEEL);k.rope(arm,6,STEEL);
 k.p('M-18 -10C-20 -26 20 -26 18 -10C19 2 12 -2 10 -5H-10C-12 -2 -19 2 -18 -10Z',RED);k.p('M0 -20V-6',null,3,'#ff9a9a');
 k.at(0,-37,.84,0,helm);
};
const POSES={
 teapot:k=>k.at(0,38,1,.3,small,{arm:'M17 -16C30 -18 32 -30 40 -36',other:'M-17 -16C-36 -22 -36 4 -18 -4'}),
 floursack:k=>{k.at(-32,24,1,1.42,small);puff(k,-36,32,6);puff(k,36,33,7);puff(k,27,38,5)},
 jelly:k=>{k.at(0,40,[1.26,.84],0,small);k.p('M-42 -18C-47 -10 -37 -4 -42 5M42 -18C47 -10 37 -4 42 5',null,3.6)},
 scone:k=>{k.at(2,-26,.86,2.5,small);k.o(0,40,16,4,'#1d0d1a66',0);k.p('M-34 -12C-38 6 -28 22 -12 28M-12 28L-20 30M-12 28L-15 20',null,3.6)},
 toaster:k=>{k.at(0,16,.9,0,small);k.r(-30,14,60,28,8,'#d9e1ef');k.p('M-18 14H18',null,6);k.p('M30 24H38V31',null,4);k.p('M-36 4L-41 -2M36 4L41 -2',null,3.6)},
 bow:k=>k.at(-8,40,1,.42,small,{arm:'M17 -14C24 -8 14 0 4 -4'}),
 steveStrut:k=>k.at(0,38,1,-.14,small),plain:k=>k.at(0,38,1,0,small)
};
const LOOK={
 tuft:(k,v)=>k.at(-1,-1,1.3,.1,feather,v),
 color:(k,v)=>{k.p('M-34 -30C-20 -36 -8 -26 6 -31C18 -36 28 -30 35 -32C32 -16 38 -2 33 12C31 22 36 28 32 34L22 27L12 35L2 28L-9 36L-19 28L-30 34C-34 20 -30 8 -34 -6C-36 -14 -32 -22 -34 -30Z',v);k.p('M-14 -28C-10 -10 -16 8 -11 27M12 -30C9 -12 16 6 12 26',null,3,'#291a3355');k.p('M-26 -22C-24 -12 -27 -4 -25 4',null,3.6,'#ffffff70')},
 pose:(k,v)=>k.at(0,3,.86,0,POSES[v]||POSES.plain)
};
const look=(kind,value,size)=>keep(kind+value,size,px=>mounted(px,k=>LOOK[kind](k,value)));
root.CKFindsArt={PICTURES,sticker,look,bun:bunny};
})(globalThis);
