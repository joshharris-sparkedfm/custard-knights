// Everything the pantry looks like. All of it is drawn here in code: no pictures to load, nothing to license.
// Each icon is painted once into one sheet, each card once a break, and both are stamped after that.
(function(root){
'use strict';
const P=root.CKPantry,W=root.CKPantryPowers,watch=root.CKWatch,rules=root.CKHorde;
if(!P||!W||!watch)return;
const TAU=Math.PI*2,ink='#2a0f1c',cream='#ffefdb';
const cap=(x,a,b)=>Math.min(b,Math.max(a,x)),ease=u=>u*u*(3-2*u),spot=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];

/* ---- Icons, on a square from -32 to 32 ---- */
const traced=new Map();
const trace=d=>{let q=traced.get(d);if(!q){q=new root.Path2D(d);if(traced.size<400)traced.set(d,q)}return q};
const kit=c=>{
 const done=(fill,line,edge)=>{if(fill){c.fillStyle=fill;c.fill()}if(line){c.lineWidth=line;c.strokeStyle=edge||ink;c.stroke()}};
 return {
  o(x,y,rx,ry,fill,line=3,a=0,edge){c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);done(fill,line,edge)},
  p(d,fill,line=3,edge){const q=trace(d);if(fill){c.fillStyle=fill;c.fill(q)}if(line){c.lineWidth=line;c.strokeStyle=edge||ink;c.stroke(q)}},
  r(x,y,w,h,k,fill,line=3){c.beginPath();c.roundRect(x,y,w,h,k);done(fill,line)},
  t(s,x,y,size,fill,line=4){c.font=size+'px "Lilita One",sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';if(line){c.lineWidth=line;c.strokeStyle=ink;c.strokeText(s,x,y)}c.fillStyle=fill;c.fillText(s,x,y)},
  flame(x,y,k){c.save();c.translate(x,y);c.scale(k,k);this.p('M0 12C-11 12 -12 1 -6 -5C-5 -1 -2 -2 -3 -7C-4 -12 0 -16 3 -18C2 -12 11 -8 11 2C11 9 6 12 0 12Z','#ff6a2b',2.6);this.p('M0 10C-6 10 -6 4 -2 0C-1 3 2 1 1 -4C5 -1 7 2 6 5C5 9 3 10 0 10Z','#ffd23f',0);c.restore()},
  steam(x,y){c.save();c.translate(x,y);this.p('M0 0q-5 -5 0 -9t0 -9',null,3,'#fff6e6');c.restore()},
  eyes(x,y,g=5,s=2.4){this.o(x-g,y,s,s*1.3,ink,0);this.o(x+g,y,s,s*1.3,ink,0)}
 };
};
const ICONS={
 crust:k=>{k.p('M-26 14C-30 -14 -10 -20 0 -20C12 -20 30 -14 26 14Z','#d98a3d');k.p('M-14 -14l8 12M0 -18l8 12M13 -14l7 11',null,4,'#ffe0a6');k.r(-28,8,56,11,4,'#9aa3ba');for(const x of [-19,0,19])k.o(x,13.5,2.6,2.6,'#e8edf7',1.5)},
 cream:k=>{k.p('M-20 2H20L15 25H-15Z','#2e8f8a');k.p('M-24 4C-26 -8 -14 -8 -13 -13C-11 -24 8 -26 11 -14C22 -14 27 -4 23 4Z','#fff3d2');k.p('M-3 -24C6 -30 9 -22 4 -19',null,3);k.o(-8,-6,4,2.4,'#ffffff',0,-.4)},
 jam:k=>{k.p('M-26 2H26L19 22H-19Z','#d98a3d');k.o(0,0,27,10,'#f2b765');k.o(0,-2,21,7.5,'#8d1f4a',2);for(const [x,y] of [[-11,-5],[0,-8],[11,-5],[-5,0],[6,0]])k.o(x,y,5.4,5,'#d63a6b',2);k.o(-2,-10,1.6,1.2,'#fff',0)},
 brew:k=>{k.p('M14 -4C30 -8 30 16 13 14',null,6);k.p('M14 -4C30 -8 30 16 13 14',null,2,'#7bd3c0');k.r(-20,-10,34,34,7,'#2e8f8a');k.o(-3,-10,17,5.6,'#fff0c8');k.steam(-9,-17);k.steam(3,-17)},
 bricks:k=>{for(const [x,y] of [[-26,8],[2,8],[-12,-6],[-26,-20],[2,-20]])k.r(x,y,24,13,2.5,x===2?'#e07a4a':'#c75a35',2.6)},
 toffee:k=>{k.p('M5 -28L2 -10',null,7);k.p('M5 -28L2 -10',null,3.4,'#ffe9c4');k.o(0,6,21,20,'#a34a1c');k.p('M-21 12C-26 28 26 28 21 12C14 20 -14 20 -21 12Z','#7a3312',2);k.o(-8,-2,5,7,'#ffc98a',0,.6)},
 pepper:k=>{k.o(0,-20,8,8,'#8a3a26');k.p('M-10 -12H10L14 20H-14Z','#a9512f');k.r(-15,16,30,8,3,'#6a2a1c');k.p('M-6 -8L-8 14',null,3,'#f0a072');for(const [x,y] of [[-24,18],[22,8],[25,20],[-23,4]])k.o(x,y,3,3,ink,0)},
 apron:k=>{k.p('M-9 -24C-16 -10 -16 -10 -22 -2L-18 24H18L22 -2C16 -10 16 -10 9 -24Z','#fff3e0');k.p('M-9 -24C-6 -14 6 -14 9 -24',null,3);k.r(-10,4,20,12,3,'#d04c73',2.4);k.p('M-22 -2H-29M22 -2H29',null,4)},
 pin:k=>{k.p('M-27 18L-18 9M27 -18L18 -9',null,11);k.p('M-27 18L-18 9M27 -18L18 -9',null,6,'#c23b4b');k.p('M-22 3L3 -22L22 -3L-3 22Z','#f0c07a');k.p('M-13 2L4 -14',null,3.4,'#ffe6b8')},
 crumbs:k=>{k.p('M-26 -2C-32 -20 8 -24 8 -4V20H-22V0Z','#e39a4b');k.p('M-19 -3C-23 -14 2 -15 2 -2V14H-16V1Z','#ffe3ad',0);for(const [x,y,r] of [[17,10,4],[25,3,3],[24,18,4.5],[15,22,2.6]])k.o(x,y,r,r,'#f2b765',2)},
 glaze:k=>{k.r(-24,0,48,22,3,'#c75a35');k.p('M-8 1V22M10 1V22M-24 11H24',null,2.4);k.flame(-13,-5,1);k.flame(12,-6,1.05)},
 leftovers:k=>{k.o(0,16,29,7,'#cfd6e6');k.p('M-23 14C-23 -14 23 -14 23 14Z','#aeb7cd');k.o(0,-10,4.4,4.4,'#ffd35c',2.6);k.p('M-15 6C-13 -4 -5 -7 -2 -7',null,4,'#ffffff')},
 mustard:k=>{k.p('M8 -28L4 -10',null,6);k.p('M8 -28L4 -10',null,2.6,'#e8b878');k.r(-18,-12,36,36,8,'#ffd23f');k.r(-20,-16,40,9,4,'#fff3d2',2.6);k.r(-12,-1,24,14,3,'#fff8e8',2);k.flame(0,8,.48)},
 slick:k=>{k.o(3,19,28,8,'#ffc93c');k.p('M-13 -26H7V-4C7 2 25 2 25 13H-13Z','#8a4a2c');k.p('M-13 -26H7V-17H-13Z','#e0a06a',2.6);k.p('M-24 12L-12 7V17H-24Z','#fff3a8',2.6);k.p('M-27 -8H-18M-29 0H-18',null,3,'#ffe9c4')},
 spoon:k=>{k.p('M-24 26L4 -4',null,12);k.p('M-24 26L4 -4',null,6.4,'#cfd6e6');k.o(12,-13,12,17,'#e9eef8',3,.75);k.o(12,-12,7.4,11,'#ffc93c',2,.75);k.o(8,-19,2.4,4,'#fff',0,.75)},
 pud:k=>{k.o(3,4,22,22,'#5f2f22');k.p('M-17 -4C-16 -26 22 -26 23 -3C17 5 14 -3 9 4C4 10 0 0 -5 4C-10 8 -13 2 -17 -4Z','#fff6e6',2.6);k.o(3,-19,5,5,'#e0304e',2.4);k.o(-3,14,2.4,2.4,'#c98a5a',0);k.o(12,12,2.4,2.4,'#c98a5a',0);k.p('M-30 -2H-22M-31 9H-22M-28 19H-20',null,3,'#ffe9c4')},
 peas:k=>{k.p('M-28 14C-22 -14 10 -28 28 -20C24 8 -6 26 -28 14Z','#5f9a35');for(const [x,y,r] of [[-14,7,6.6],[0,-1,7.6],[14,-10,6.6]]){k.o(x,y,r,r,'#a9dc5a',2.4);k.o(x-2,y-2.4,1.8,1.4,'#efffcf',0)}k.p('M28 -20l5 -7',null,3)},
 crois:k=>{k.p('M-28 13C-28 -16 -12 -24 0 -24C12 -24 28 -16 28 13C20 16 16 8 14 4C8 -4 -8 -4 -14 4C-16 8 -20 16 -28 13Z','#e39a3d');k.p('M-17 -14L-13 2M-6 -23L-6 -3M7 -23L6 -3M18 -14L13 2',null,2.8);k.p('M-22 -4C-19 -12 -16 -15 -13 -17',null,3,'#ffe0a6')},
 oops:k=>{k.p('M0 -30L7 -17L22 -22L18 -8L31 0L18 8L22 22L7 17L0 30L-7 17L-22 22L-18 8L-31 0L-18 -8L-22 -22L-7 -17Z','#d63a6b');k.o(0,0,15,14,'#e8a457',2.6);k.p('M-13 -3C-10 -14 10 -14 13 -3C8 2 4 -4 0 1C-4 4 -8 -2 -13 -3Z','#ffd6e2',2);k.eyes(0,5,4.4,1.8)},
 buns:k=>{k.flame(-12,-10,1.1);k.flame(11,-10,1.1);k.flame(0,-14,1.2);k.p('M-24 14C-24 -8 24 -8 24 14C20 24 -20 24 -24 14Z','#e39a3d');k.p('M-14 8C-10 3 10 3 14 8',null,3.4,'#ffe9c4')},
 cake:k=>{for(const y of [16,8,0])k.o(0,y,27,9,y===8?'#e8a457':'#f2bb6c');k.p('M-16 -3C-14 8 -6 0 -4 9C0 15 4 6 8 5C14 3 15 -2 16 -4Z','#9c4d1d',0);k.r(-8,-15,16,11,2.5,'#fff3a8',2.6)},
 ginger:k=>{k.o(0,-14,11,11,'#c77a3a');k.p('M-8 -5C-24 -8 -30 4 -20 7L-9 6L-15 22C-12 30 -4 28 0 14C4 28 12 30 15 22L9 6L20 7C30 4 24 -8 8 -5Z','#c77a3a');k.eyes(0,-15,4.2,1.8);k.p('M-4 -9Q0 -6 4 -9',null,2,'#fff3e0');for(const y of [1,8])k.o(0,y,2,2,'#e0304e',0)},
 onion:k=>{k.p('M0 -26C2 -14 24 -10 22 8C20 24 -20 24 -22 8C-24 -10 -2 -14 0 -26Z','#c98ac8');k.p('M0 -16C-8 -6 -11 4 -7 19M0 -16C8 -6 11 4 7 19',null,2.4,'#7a3f80');k.p('M-3 -25L-9 -32M1 -25L3 -33M3 -24L11 -30',null,3,'#7fb040');k.o(-24,20,3.4,5,'#8fd8ff',2);k.o(25,21,3.4,5,'#8fd8ff',2)},
 burp:k=>{k.p('M-24 -2C-30 -20 -10 -28 -2 -20C10 -30 30 -18 24 -3C34 10 18 24 6 17C-4 27 -30 18 -24 -2Z','#8fd873');k.p('M-14 -9l8 3M14 -9l-8 3',null,3);k.o(0,6,7,8,'#3a5c2a',2.4);k.o(0,10,4,3,'#ff8474',0)},
 cherry:k=>{k.p('M-11 6C-8 -12 4 -20 16 -26C14 -12 14 -4 13 4',null,3.4,'#5f9a35');k.p('M16 -26C24 -30 30 -22 30 -18C24 -16 18 -18 16 -26Z','#7fc04a',2.6);k.o(-12,13,13,13,'#e0304e');k.o(13,11,12,12,'#c81f3e');k.o(-17,8,3,4,'#ffb3c0',0,.6);k.o(9,6,2.6,3.6,'#ffb3c0',0,.6)},
 twice:k=>{k.p('M-24 8H24V26H-24Z','#9aa3ba');k.r(-17,4,34,7,3,'#4a4458',2.4);k.p('M-15 6V-12C-24 -18 -14 -28 0 -28C14 -28 24 -18 15 -12V6Z','#e8a457');k.p('M-10 5V-14C-16 -18 -10 -23 0 -23C10 -23 16 -18 10 -14V5Z','#ffe3ad',0);k.eyes(0,-11,4.6,2);k.p('M-4 -4Q0 0 4 -4',null,2.2)},
 sherb:k=>{k.p('M4 -30L-18 4H-3L-8 30L20 -8H4L12 -30Z','#ffe14a');k.o(-22,-14,4,4,'#ff9ac0',2.2);k.o(24,8,5,5,'#8fe8ff',2.2);k.o(18,-22,3.4,3.4,'#b6f27a',2);k.o(-22,18,4.4,4.4,'#ff9ac0',2.2)},
 twin:k=>{k.p('M-22 6L14 -20L22 -9L-12 16Z','#3f8f8a');k.p('M-12 18L24 -6L30 4L-4 27Z','#2e726e');k.o(18,-15,6,7.4,ink,0,.6);k.o(27,-1,5.6,7,ink,0,.6);k.o(-15,16,10,10,'#c23b4b');k.o(-15,16,3.6,3.6,'#ffd35c',2)},
 corn:k=>{for(const [x,y,r] of [[-12,-8,8],[0,-14,9],[12,-8,8],[-5,-4,7],[6,-5,7],[22,-20,5],[-22,-22,5]])k.o(x,y,r,r*.92,'#fff3c4',2.4);k.p('M-20 -2H20L14 26H-14Z','#fff8ea');k.p('M-11 -2L-8 26H-2V-2ZM5 -2V26H11L14 -2Z','#e0304e',0);k.p('M-20 -2H20L14 26H-14Z',null,3)},
 gas:k=>{k.p('M-26 24V-4C-26 -26 26 -26 26 -4V24Z','#c75a35');k.p('M-15 24V2C-15 -10 15 -10 15 2V24Z',ink,0);k.flame(0,10,1.15);k.eyes(0,-14,7,2.4);k.p('M-13 -20l7 3M13 -20l-7 3',null,2.6)},
 boing:k=>{k.p('M-15 24H15L-13 16H13L-11 8H11',null,8);k.p('M-15 24H15L-13 16H13L-11 8H11',null,3.6,'#cfd6e6');k.p('M-24 -6H24L17 7H-17Z','#d98a3d');k.o(0,-7,25,8,'#f2b765');k.o(0,-8,18,5,'#8d1f4a',2);k.p('M-26 -20L-20 -15M26 -20L20 -15M0 -28V-20',null,3,'#ffe9c4')},
 rise:k=>{k.p('M-21 6C-32 -10 -16 -26 0 -25C16 -26 32 -10 21 6Z','#ffe3ad');k.eyes(0,-9,6,2.4);k.p('M-5 -2Q0 3 5 -2',null,2.4);k.p('M-26 5H26C24 26 -24 26 -26 5Z','#4f8fd0');k.p('M-18 12C-16 18 -11 20 -7 21',null,3.4,'#bfe0ff')},
 honey:k=>{k.p('M-20 -8C-30 6 -22 26 0 26C22 26 30 6 20 -8Z','#ffb526');k.r(-22,-17,44,10,5,'#fff3d2');k.p('M-14 -8C-14 6 -7 3 -7 -8ZM2 -8C2 14 13 10 13 -8Z','#ffdf6a',2.2);k.p('M20 -30L12 -14',null,7);k.p('M20 -30L12 -14',null,3.4,'#c98a5a')},
 kettle:k=>{k.p('M-14 -10C-14 -30 14 -30 14 -10',null,6);k.p('M18 6L30 -6L27 -11L14 -4Z','#d04c73');k.p('M-22 22C-28 -14 24 -14 20 22Z','#e85a62');k.o(-1,-11,6,3.4,'#ffd35c',2.4);k.eyes(-2,5,6,2.6);k.p('M-14 -3l8 4M10 -3l-8 4',null,2.8);k.p('M-6 14Q-2 9 3 14',null,2.6);k.steam(30,-14)},
 cook:k=>{k.o(0,6,18,18,'#ffcfa3');k.p('M-19 0C-22 -8 -14 -14 0 -13C14 -14 22 -8 19 0C10 -5 -10 -5 -19 0Z','#b9b3c4',2.6);k.o(0,-20,10,9,'#cfc9da');k.eyes(0,6,6.4,2.2);k.p('M-6 14Q0 19 6 14',null,2.6);k.o(-11,12,3.4,2.4,'#ff9ac0',0);k.o(11,12,3.4,2.4,'#ff9ac0',0)},
 brenda:k=>{k.p('M-22 6L-30 -8L-16 -4Z','#ffe3ad',2.6);k.o(-3,9,21,17,'#ffd35c');k.o(10,-9,13,13,'#ffe08a');k.p('M21 -10L32 -5L21 -1Z','#ff8a3c',2.6);k.eyes(13,-11,3.6,2);k.p('M0 -20L-7 -30L6 -26L18 -31L15 -20Z','#ff6fa0',2.6);k.o(5,-22,3.4,3.4,'#ffd6e2',2)},
 steve:k=>{k.p('M-14 -14C-22 -30 -8 -30 -5 -24C-4 -34 8 -33 7 -24C13 -31 21 -24 14 -14Z','#e0304e');k.o(0,2,21,20,'#fff6e6');k.r(-22,-11,44,9,3,'#4f8fd0',2.6);k.p('M-7 5L7 5L0 17Z','#ffa52c',2.6);k.eyes(0,2,8.5,3);k.p('M-15 -3l9 3M15 -3l-9 3',null,3);k.p('M-4 18C-6 28 5 28 4 18Z','#e0304e',2.4)},
 staff:k=>{for(const [x,col] of [[-13,'#54c9ff'],[13,'#89f6aa']]){k.p('M'+(x-11)+' 20V-2C'+(x-11)+' -18 '+(x+11)+' -18 '+(x+11)+' -2V20Z',col);k.r(x-7,-1,14,5,2,ink,0)}k.p('M0 -30L22 -20L0 -11L-22 -20Z','#4a2f66',2.6);k.p('M17 -19V-8',null,2.6,'#ffd35c')},
 coupon:k=>{k.p('M-28 -14H28V-4C22 -3 22 5 28 6V16H-28V6C-22 5 -22 -3 -28 -4Z','#fff3d2');k.p('M12 -14V16',null,2.4,'#c98a5a');k.t('-1',-8,2,24,'#e0304e',0);k.o(20,1,2.6,2.6,'#e0304e',0)},
 golden:k=>{k.o(-3,9,21,16,'#ffb21f');k.o(11,-9,12,12,'#ffd23f');k.p('M21 -10L31 -6L21 -2Z','#ff7a2b',2.6);k.eyes(13,-11,3.4,1.9);k.p('M4 -20C2 -28 9 -28 11 -23C15 -29 21 -24 16 -18Z','#e0304e',2.4);k.p('M-24 -20l3 6l6 3l-6 3l-3 6l-3 -6l-6 -3l6 -3Z','#fff8d8',2)},
 tart:k=>{k.o(0,5,28,20,'#e8a457');k.o(0,3,21,14,'#fff0c8',2);k.p('M0 14C-18 2 -13 -9 -5 -8C-2 -8 0 -5 0 -3C0 -5 2 -8 5 -8C13 -9 18 2 0 14Z','#e0304e',2.4);k.o(-6,-2,2.4,1.8,'#ffb3c0',0)},
 tips:k=>{k.r(-18,-14,36,40,9,'#cfeaf2');k.r(-20,-20,40,9,4,'#c98a5a');for(const [x,y] of [[-8,17],[6,18],[0,9],[-9,6],[9,7]])k.o(x,y,6.4,5,'#ffd35c',2.2);k.o(3,-27,6,5,'#ffd35c',2.2)},
 nose:k=>{k.p('M-3 -26C-3 -8 -22 0 -22 11C-22 22 -9 20 -5 17C-2 21 6 21 8 17C14 21 24 16 20 6C17 -2 8 -8 8 -26','#ffcfa3');k.o(-9,14,3,2.6,'#b8574a',0);k.o(9,14,3,2.6,'#b8574a',0);k.p('M-30 26q4 -5 0 -9M27 27q-4 -5 0 -9',null,3,'#b6f27a')},
 bank:k=>{k.o(0,6,25,18,'#f0a072');k.p('M-19 -5L-22 -16L-10 -11ZM17 -6L22 -16L10 -11Z','#f0a072',2.6);k.o(14,6,8,6.4,'#ffc49a',2.4);k.o(11.6,6,1.6,2,ink,0);k.o(16.4,6,1.6,2,ink,0);k.eyes(2,-1,6,2);k.r(-10,-15,14,4,2,ink,0);k.o(-3,-22,7,7,'#ffd35c',2.4)},
 chilli:k=>{k.p('M14 -22C24 -8 14 24 -26 24C-6 16 -10 -6 -2 -18C4 -25 10 -26 14 -22Z','#e0304e');k.p('M6 -23C8 -34 18 -30 16 -21',null,5,'#5f9a35');k.o(5,-7,3.4,4.6,'#fff',2);k.o(13,-6,3,4.2,'#fff',2);k.o(5.6,-6,1.5,2.2,ink,0);k.o(13,-5,1.5,2,ink,0);k.p('M-16 20C-6 17 0 10 2 3',null,3,'#ff9aa8')},
 flock:k=>{for(const [x,y] of [[-14,-4],[13,-4],[0,-13],[0,3]]){k.o(x,y,10,9,'#fff6e6',2.6);k.eyes(x,y-1,3,1.5);k.p('M'+(x-2.6)+' '+(y+2)+'h5.2l-2.6 4Z','#ffa52c',1.4)}k.o(0,18,29,8,'#cfd6e6');k.o(0,16,21,4,'#eef2fa',0)},
 big:k=>{k.o(0,10,28,20,'#ff8f5a');k.p('M-15 -2V-14C-15 -30 15 -30 15 -14V-2Z','#cfd6e6');k.r(-10,-16,20,5,2.4,ink,0);k.p('M0 -30C2 -36 10 -34 12 -30',null,4,'#e0304e');k.o(0,12,3,3,'#c75a35',2);k.p('M-18 4C-20 12 -17 19 -13 22',null,3.4,'#ffc49a')},
 cheap:k=>{k.r(-28,-6,40,26,3,'#c75a35');k.p('M-12 -6L-6 4L-14 11L-8 20',null,3);k.p('M2 -16L22 -26L31 -14L12 -2Z','#fff3d2',2.6);k.o(23,-20,2,2,ink,0);k.t('!',15,-12,15,'#e0304e',0)},
 lucky:k=>{k.p('M-24 -2H24C26 28 -26 28 -24 -2Z','#4a2f66');k.o(0,-3,26,8,'#b06ad8');k.r(-31,-1,9,7,3,'#4a2f66',2.6);k.r(22,-1,9,7,3,'#4a2f66',2.6);k.t('?',0,-13,34,'#ffe14a',6)},
 bite:k=>{k.p('M-28 0C-24 -30 24 -30 28 0C24 28 -24 28 -28 0Z','#e0304e');k.p('M-22 -2C-16 -20 16 -20 22 -2C16 18 -16 18 -22 -2Z','#6a1026',2.4);k.p('M-17 -9L-12 -1L-7 -13L-1 -2L5 -14L10 -1L16 -9C8 -18 -8 -18 -17 -9Z','#fff',2);k.o(2,9,9,5,'#ff9aa8',0)},
 star:k=>{k.p('M0 -29L8 -10L29 -9L13 4L18 25L0 14L-18 25L-13 4L-29 -9L-8 -10Z','#ffd35c');k.p('M-7 -7L-10 -2',null,3,'#fff8d8');k.eyes(0,-1,5,2.2);k.p('M-5 6Q0 11 5 6',null,2.6)}
};
// Kinds are told apart by the colour behind the icon, and by a word on the card for anybody who cannot see that.
const KINDS=Object.freeze({
 knight:{name:'You',tint:'#3f74b8',deep:'#1f3b6b'},oven:{name:'Kitchen',tint:'#c4682d',deep:'#6d2f14'},help:{name:'Helper',tint:'#3f8f5a',deep:'#1c4a30'},
 luck:{name:'Luck',tint:'#b88a1e',deep:'#614408'},dare:{name:'Bargain',tint:'#a3243f',deep:'#4c0a1c'}
});
const CELL=112,WIDE=8,order=[...P.LIST.map(d=>d.id),'star'];
let sheet=null;
function canvas(w,h){const v=root.document.createElement('canvas');v.width=w;v.height=h;return v}
function icons(){
 if(sheet)return sheet;
 sheet=canvas(CELL*WIDE,CELL*Math.ceil(order.length/WIDE));const c=sheet.getContext('2d');
 order.forEach((id,i)=>{
  const d=P.byId[id],k=KINDS[d?.kind]||KINDS.luck;
  c.save();c.translate(i%WIDE*CELL+CELL/2,Math.floor(i/WIDE)*CELL+CELL/2);c.scale(CELL/76,CELL/76);c.lineJoin=c.lineCap='round';
  const g=c.createRadialGradient(-8,-14,4,0,0,40);g.addColorStop(0,k.tint);g.addColorStop(1,k.deep);
  c.beginPath();c.roundRect(-35,-35,70,70,17);c.fillStyle=g;c.fill();
  c.lineWidth=d?.rare===2?5:3.6;c.strokeStyle=d?.rare===2?'#ffd35c':d?.rare?'#d9e2f7':d?.kind==='dare'?'#ff8474':'#1c0a16';c.stroke();
  c.scale(.86,.86);ICONS[id]?.(kit(c));c.restore();
 });
 return sheet;
}
function icon(c,id,x,y,w){const i=order.indexOf(id);if(i>=0)c.drawImage(icons(),i%WIDE*CELL,Math.floor(i/WIDE)*CELL,CELL,CELL,x-w/2,y-w/2,w,w)}
// For the pause screen, the results and the cookbook. A dish nobody has met yet is only a shape.
function badge(id,size=44,shade=false){
 const v=canvas(size*2,size*2),c=v.getContext('2d');v.className='dish-icon';v.setAttribute('aria-hidden','true');
 icon(c,id,size,size,size*2);if(shade){c.globalCompositeOperation='source-atop';c.fillStyle='#1c0a16d8';c.fillRect(0,0,size*2,size*2)}
 return v;
}
const font=(c,n)=>{c.font=n+'px "Lilita One",sans-serif'};
function words(c,t,x,y,size,fill,edge=0,most=0,align='center'){
 font(c,size);if(most){const w=c.measureText(t).width;if(w>most)font(c,size*most/w)}
 c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';if(edge){c.lineWidth=edge;c.strokeStyle=ink;c.strokeText(t,x,y)}c.fillStyle=fill;c.fillText(t,x,y);
}
function lines(c,text,most){
 const out=[];let row='';for(const w of text.split(' ')){const next=row?row+' '+w:w;if(row&&c.measureText(next).width>most){out.push(row);row=w}else row=next}
 return row?[...out,row]:out;
}

/* ---- The menu cards ---- */
const cards=new Map(),TOP=30; // Room above a card for its ribbon.
function card(s,r,sharp,least=0,big=1){ // least: the smallest type anybody should be asked to read, in court pixels.
 let type=Math.min(28*big,Math.max(24.5*big,least));
 const d=P.byId[r.id],p=P.promise(s,r.id),key=[r.id,p.level,p.makes.map(q=>q.id),p.pairs.map(q=>q.id),r.w,r.h,sharp,type.toFixed(1),root.document.fonts?.check?.('20px "Lilita One"')].join('/');
 if(cards.has(key))return cards.get(key);
 if(cards.size>24)cards.clear();
 const w=r.w,h=r.h,v=canvas(Math.ceil((w+24)*sharp),Math.ceil((h+TOP+24)*sharp)),c=v.getContext('2d'),k=KINDS[d.kind],rare=d.rare===2,bad=d.kind==='dare';
 c.scale(sharp,sharp);c.translate(w/2+12,h/2+12+TOP);c.lineJoin=c.lineCap='round';
 const x=-w/2,y=-h/2;
 c.fillStyle='#12060e70';c.beginPath();c.roundRect(x+3,y+7,w,h,15);c.fill();
 const paper=c.createLinearGradient(0,y,0,y+h);paper.addColorStop(0,rare?'#fff3bd':'#fff4df');paper.addColorStop(1,rare?'#ffd977':bad?'#f3cdbd':'#f2d9b4');
 c.fillStyle=paper;c.beginPath();c.roundRect(x,y,w,h,15);c.fill();
 // The coloured head of the card: what it is, how far along you are, and what it would go with.
 c.save();c.clip();c.fillStyle=k.tint;c.fillRect(x,y,w,86);c.fillStyle=k.deep;c.globalAlpha=.5;c.fillRect(x,y+80,w,6);
 if(rare){c.globalAlpha=.4;c.fillStyle='#fff6c8';for(let i=0;i<9;i++){const a=-1.35+i*.34;c.beginPath();c.moveTo(x+50,y+46);c.lineTo(x+50+Math.cos(a)*300,y+46+Math.sin(a)*300);c.lineTo(x+50+Math.cos(a+.12)*300,y+46+Math.sin(a+.12)*300);c.fill()}}
 c.restore();
 c.lineWidth=rare?5:3.6;c.strokeStyle=rare?'#ffb21f':bad?'#a3243f':ink;c.beginPath();c.roundRect(x,y,w,h,15);c.stroke();
 icon(c,r.id,x+47,y+44,80);
 const right=x+92,room=w-102,owned=q=>P.has(s,q),partner=(p.makes[0]||p.pairs[0])?.of.filter(q=>q!==r.id)||[];
 words(c,rare?'Rare!':k.name,right,y+23,Math.min(29,type-1.5),rare?'#fff':cream,4,room,'left');
 let row=right;
 if(d.max>1)for(let i=0;i<d.max;i++,row+=20){c.beginPath();c.arc(row+9,y+58,7.2,0,TAU);c.fillStyle=i<p.level?'#ffe14a':'#00000055';c.fill();c.lineWidth=3;c.strokeStyle=ink;c.stroke()}
 // The dish it would go with, as a picture. It never says what they make until you hold the rest of it.
 if(partner.length){
  const size=d.max>2?26:31;if(d.max<2)row-=2;words(c,'+',row+10,y+58,24,p.makes.length?'#ffe14a':'#fff',4);
  partner.slice(0,2).forEach((q,i)=>{c.globalAlpha=owned(q)?1:.62;icon(c,q,Math.min(row+33+i*(size+2),w/2-size*.62),y+58,size)});c.globalAlpha=1;
 }
 words(c,d.name+(p.level>1?' '+p.level:''),0,y+106,29*big,bad?'#8a1230':'#3a1424',0,w-18);
 const wrap=px=>{font(c,px);const out=lines(c,d.say[p.level-1],w-20).map(t=>[t,'#4a2432']);return d.bad?[...out,...lines(c,d.bad,w-20).map(t=>[t,'#c0143a'])]:out};
 let rows=wrap(type);
 // Bigger words can need another line, and then every line has to shrink. So Large takes whichever size really prints
 // biggest, from its own down to Normal's, and never comes out smaller than Normal.
 if(big>1){
  const prints=(px,n)=>Math.min(px,(h-126)/n*.99);let best=prints(type,rows.length);
  for(let px=type,low=Math.min(28,Math.max(24.5,least/big));px>low;){px=Math.max(low,px-.5);const next=wrap(px),size=prints(px,next.length);if(size>best+.01){best=size;type=px;rows=next}}
 }
 const step=Math.min(type*1.1,(h-126)/rows.length),top=y+121+(h-126-step*rows.length)*.3+step/2; // High on the card: knights stand on the bottom of it.
 rows.forEach(([t,fill],i)=>words(c,t,0,top+i*step,Math.min(type,step*.99),fill,0,w-16));
 if(p.makes.length){ // A ribbon over the top edge, where nobody's helmet can hide the good news.
  const yy=-h/2-9;c.fillStyle='#ffd23f';c.strokeStyle=ink;c.lineWidth=3.4;c.beginPath();c.moveTo(-w/2-7,yy-17);c.lineTo(w/2+7,yy-17);c.lineTo(w/2-3,yy);c.lineTo(w/2+7,yy+17);c.lineTo(-w/2-7,yy+17);c.lineTo(-w/2+3,yy);c.closePath();c.fill();c.stroke();
  words(c,'Makes '+p.makes[0].name+'!',0,yy+1,22,'#4a1424',0,w-14);
 }
 cards.set(key,v);return v;
}
// Which card a person is about to pick, by the rule the swing uses.
function pointed(g){
 const list=rules.recipes(g.horde),out=new Set();
 for(const e of g.ents)if(e.human&&!e.dead){let best=null,d=78;for(const r of list){const n=Math.hypot(Math.max(0,Math.abs(e.x-r.x)-r.w/2),Math.max(0,Math.abs(e.y-r.y)-r.h/2));if(n<d){d=n;best=r}}if(best)out.add(best.id)}
 return out;
}
function spark(c,x,y,r,fill){if(r<=.3)return;c.beginPath();for(let i=0;i<8;i++){const [a,b]=spot(i*TAU/8,i%2?r*.34:r);c[i?'lineTo':'moveTo'](x+a,y+b)}c.closePath();c.fillStyle=fill;c.fill()}
const dealt=new WeakMap();
function menu(c,g,t,least=0,big=1){
 const s=g.horde,list=rules.recipes(s);if(!list.length||!list[0].w)return;
 if(!dealt.has(s.offer))dealt.set(s.offer,g.clock);
 const age=t?g.clock-dealt.get(s.offer):9,hot=pointed(g),sharp=Math.min(2.5,Math.max(1,Math.ceil((c.getTransform?.().a||1)*4)/4));
 list.forEach((r,i)=>{
  const u=ease(cap((age-i*.11)/.26,0,1));if(!u)return;
  const on=hot.has(r.id),v=card(s,r,sharp,least,big),k=(on?1.045:1)*(1+(t?.1*Math.sin(Math.PI*u):0));
  c.save();c.translate(r.x,r.y-(on?6:0)-(1-u)*60);if(t)c.rotate((1-u)*(i-1||.6)*.5);c.scale(k*Math.max(.05,u),k);
  if(on){c.fillStyle='#ffe58a';c.globalAlpha=t?.6+.25*Math.sin(t*7):.75;c.beginPath();c.roundRect(-r.w/2-7,-r.h/2-7,r.w+14,r.h+14,20);c.fill();c.globalAlpha=1}
  c.drawImage(v,-r.w/2-12,-r.h/2-12-TOP,v.width/sharp,v.height/sharp);
  if(P.byId[r.id].rare===2&&t)for(let j=0;j<4;j++){const q=(t*.7+j/4)%1,[a,b]=spot(j*1.9+Math.floor(t*.7+j/4)*2.1,112);spark(c,a*.95,b*1.02,8*Math.sin(q*Math.PI),'#fff8d8')}
  c.restore();
 });
}

/* ---- The strip: what you have, along the bottom of the court ---- */
function strip(c,g,least,t){
 const s=g.horde,all=P.owned(s);if(!all.length)return;
 const lit=s.larder?.lit||{},made=P.made(s),big=Math.max(35,Math.min(46,least*1.7)),most=least>22?500:860;
 // A long night cooks more than a phone can show. The latest stay up and the rest are counted. Pause lists the lot.
 const fits=Math.floor((most-big)/(big*.74))+1-(made.length?1:0),own=all.length>fits?all.slice(1-fits):all,more=all.length-own.length;
 const n=own.length+(made.length?1:0),wide=Math.min(most,n*(big+3)),gap=n>1?Math.min(big+3,(wide-big)/(n-1)):0,x0=590-gap*(n-1)/2,y=771;
 own.forEach(({dish:d,level:l},i)=>{
  const jump=t?Math.sin(Math.min(1,(lit[d.id]||0)/.5)*Math.PI):0,x=x0+i*gap;
  icon(c,d.id,x,y-jump*9,big*(1+.24*jump));
  if(d.max>1)for(let j=0;j<l;j++){c.beginPath();c.arc(x-(l-1)*4.6+j*9.2,y+big*.47-jump*9,3.9,0,TAU);c.fillStyle='#ffe14a';c.fill();c.lineWidth=1.8;c.strokeStyle=ink;c.stroke()}
 });
 if(more)words(c,'+'+more,x0-big*.62,y,big*.62,cream,4,0,'right');
 if(made.length){const x=x0+(n-1)*gap;icon(c,'star',x,y,big);words(c,String(made.length),x+big*.3,y+big*.3,big*.44,'#fff',4)}
 const q=s.served; // The one just picked flies down and joins the end of the row.
 if(q&&t){const u=ease(cap(1-(q.t-.45)/.65,0,1)),i=Math.max(0,own.findIndex(o=>o.dish.id===q.id)),x=q.x+(x0+i*gap-q.x)*u,yy=q.y+(y-q.y)*u-Math.sin(u*Math.PI)*70;if(u<1)icon(c,q.id,x,yy,96*(1-u)+big*u)}
}

/* ---- On the floor ---- */
const puddles=new Map();
function puddle(c,key,x,y,r,seed,fill,edge,shine){ // Five wobbly shapes of each sort, painted once.
 const name=key+seed%5;let v=puddles.get(name);
 if(!v){
  v=canvas(160,110);const q=v.getContext('2d');q.translate(80,55);q.scale(1,.64);
  const at=(i,k)=>{const a=i/16*TAU;return spot(a,62*k*(.9+.12*Math.sin(a*3+seed%5*1.3)+.08*Math.sin(a*5+seed%5*2.1)))};
  const blob=k=>{q.beginPath();for(let i=0;i<=16;i++){const [a,b]=at(i,k),[u,w]=at(i+1,k);if(i)q.quadraticCurveTo(a,b,(a+u)/2,(b+w)/2);else q.moveTo((a+u)/2,(b+w)/2)}q.closePath()};
  blob(1);q.fillStyle=edge;q.fill();q.translate(0,-3);blob(.93);q.fillStyle=fill;q.fill();
  q.strokeStyle=shine;q.lineWidth=5;q.lineCap='round';q.beginPath();q.ellipse(-14,-14,30,20,0,3.3,4.6);q.stroke();puddles.set(name,v);
 }
 c.drawImage(v,x-r*1.29,y-r*.89,r*2.58,r*1.77);
}
function pieTin(c,x,y,r,t){const k=kit(c);c.save();c.translate(x,y);c.scale(r/26,r/26);c.lineJoin='round';k.o(0,5,25,11,'#6d2f14',2.6);k.o(0,0,25,11,'#e8a457',2.6);k.o(0,-1,18,7,'#d63a6b',2);if(t)k.steam(Math.sin(t*3)*2,-9);c.restore()}
function splat(c,q,u,fill){
 c.save();c.translate(q.x,q.y);c.scale(1,.66);c.globalAlpha=.85*(1-u*u);c.fillStyle=fill;c.beginPath();
 const long=q.r*(.35+.75*Math.min(1,u*3.2)),at=i=>spot(i/22*TAU,long*(i%2?.72:1+.14*Math.sin(i%22*2.9)));
 for(let i=0;i<=22;i++){const [a,b]=at(i),[d,e]=at(i+1);if(i)c.quadraticCurveTo(a,b,(a+d)/2,(b+e)/2);else c.moveTo((a+d)/2,(b+e)/2)}c.closePath();c.fill();
 c.globalAlpha*=.7;c.fillStyle='#ffc0d2';c.beginPath();c.ellipse(-q.r*.2,-q.r*.24,q.r*.34,q.r*.13,-.3,0,TAU);c.fill();c.restore();
}
// Croissants go round behind you first and then in front, so half are drawn before the knight and half after.
function pastry(c,s,k,e,t,back){
 if(!k.crois)return;const N=W.N.crois,r=N.r*(e.grown?1.35:1);
 for(let i=0;i<k.crois;i++){const a=s.time*N.turn+i/k.crois*TAU+e.id;if(Math.sin(a)<0!==back)continue;
  c.save();c.translate(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r*.8-14);c.save();c.globalAlpha=.35;c.fillStyle=ink;c.beginPath();c.ellipse(0,25,15,5,0,0,TAU);c.fill();c.restore();c.rotate(t?a*2.2:0);c.scale(.66,.66);c.lineJoin=c.lineCap='round';ICONS.crois(kit(c));c.restore()}
}
// The menu goes over the honey and under the knights.
function floor(c,g,t,least=0,big=1){ground(c,g,t);menu(c,g,t,least,big)}
function ground(c,g,t){
 const s=g.horde,f=s.larder;if(!f)return;const k=W.look(s),N=W.N;
 if(k.honey)for(const [i,[x,y]] of root.CKKitchens.of(s.kitchen).honey.entries())puddle(c,'honey',x,y+4,W.at(N.honey.r,k.honey),i,'#ffb526','#a85f0c','#fff0b0');
 for(const q of f.floor){
  const life=cap(q.t/.5,0,1),grow=Math.min(1,(q.max-q.t)/.12+.2);
  c.save();c.globalAlpha=life;
  if(q.kind==='slick')puddle(c,q.hot?'brulee':'custard',q.x,q.y,q.r*1.12*grow,q.id,q.hot?'#e88a24':'#ffd84f',q.hot?'#7a3010':'#c08a1a','#fff8d0');
  else if(q.kind==='cream')puddle(c,'cream',q.x,q.y,q.r*grow,q.id,'#fff8ea','#d9b98f','#ffffff');
  else if(q.kind==='pie')pieTin(c,q.x,q.y,q.r,t);
  else if(q.kind==='tart'){const bob=t?Math.sin(t*4+q.id)*3:0;c.globalAlpha=life*.4;c.fillStyle=ink;c.beginPath();c.ellipse(q.x,q.y+12,15,5,0,0,TAU);c.fill();c.globalAlpha=q.t<2&&t&&Math.floor(t*8)%2?.45:life;c.translate(q.x,q.y-8+bob);c.scale(.66,.66);c.lineJoin='round';ICONS.tart(kit(c))}
  c.restore();
  if(q.kind==='slick'&&q.hot&&t){c.save();c.translate(q.x+Math.sin(q.id*3)*9,q.y-5);c.globalAlpha=life;kit(c).flame(0,0,.5+.09*Math.sin(t*15+q.id));c.restore()}
 }
 if(s.phase==='attack')for(const e of g.ents)if(!e.dead&&(e.human||k.staff)){
  const own=e.human?k:k.basic;
  if(own.onion){const r=W.at(N.onion.r,own.onion),hot=own.made.has('breath');c.save();c.translate(e.x,e.y+8);c.scale(1,.62);c.globalAlpha=.16+(t?.05*Math.sin(t*3):0);c.fillStyle=hot?'#ff7a3a':'#b6e86a';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.globalAlpha=.5;c.strokeStyle=hot?'#ffb27a':'#d8f7a0';c.lineWidth=3;c.setLineDash([14,20]);c.lineDashOffset=t?-t*22:0;c.stroke();c.restore()}
  pastry(c,s,own,e,t,true);
 }
 for(const q of f.air)if(q.kind==='cherry'){const u=1-q.t/q.max;c.save();c.translate(q.x,q.y);c.scale(1,.6);c.globalAlpha=.3+.4*u;c.fillStyle=ink;c.beginPath();c.arc(0,0,N.cherry.r*(.3+.6*u),0,TAU);c.fill();c.globalAlpha=.9;c.lineWidth=5;c.strokeStyle='#ff6a88';c.setLineDash([18,12]);c.beginPath();c.arc(0,0,N.cherry.r,0,TAU);c.stroke();c.restore()}
 for(const q of f.show)if(q.kind==='splat'||q.kind==='jam')splat(c,q,1-q.t/q.max,q.tint||(q.kind==='jam'?'#d63a6b':'#7a3a22'));
}

/* ---- In the air ---- */
function thrown(c,q,g,motion){
 const p=kit(c);c.lineJoin=c.lineCap='round';
 const shade=(y,rx,ry)=>{c.globalAlpha=.35;c.fillStyle=ink;c.beginPath();c.ellipse(q.x,y,rx,ry,0,0,TAU);c.fill();c.globalAlpha=1};
 if(q.kind==='pud'){
  const z=q.r/26,hop=motion?Math.abs(Math.sin(q.roll*.8))*5:0;shade(q.y+q.r*.7,q.r*1.05,q.r*.36);
  c.translate(q.x,q.y-hop);c.scale(z,z);c.rotate(Math.cos(q.a)<0?-q.roll:q.roll);
  p.o(0,0,25,25,'#5f2f22',3.4);p.p('M-21 -12C-14 -32 16 -32 21 -12C15 -3 11 -12 6 -4C0 4 -4 -8 -10 -3C-15 0 -18 -6 -21 -12Z','#fff6e6',2.8);p.o(0,-25,5.6,5.6,'#e0304e',2.4);for(const [x,y] of [[-10,9],[8,13],[13,2],[-2,15]])p.o(x,y,2.4,2.4,'#c98a5a',0);p.p('M-19 8C-17 15 -12 19 -7 21',null,3,'#a0604a');
 }else if(q.kind==='pea'){p.o(q.x,q.y+8,6,2.6,'#1c0a1666',0);p.o(q.x,q.y-12,6.6,6.6,'#a9dc5a',2.4);p.o(q.x-2,q.y-14,1.8,1.4,'#efffcf',0)}
 else if(q.kind==='cherry'){const u=1-q.t/q.max;c.translate(q.x,q.y-560*(1-u*u)-34);c.scale(2.3,2.3);p.p('M0 -14C0 -26 8 -32 16 -34',null,4,'#5f9a35');p.o(0,4,20,19,'#e0304e',2.4);p.o(-7,-3,4,6,'#ffb3c0',0,.6);p.eyes(4,6,4,1.8)}
 else{
  shade(q.y+14,26,8);
  if(motion){c.save();c.translate(q.x,q.y-14);c.rotate(q.a);c.globalAlpha=.4;c.strokeStyle='#fff3d2';c.lineWidth=5;for(const y of [-14,0,14]){c.beginPath();c.moveTo(-34,y);c.lineTo(-70-(y?0:20),y);c.stroke()}c.restore()}
  c.translate(q.x,q.y-14);c.rotate(motion?g.clock*19+q.id:q.a);c.scale(1.18*q.r/34,1.18*q.r/34);
  if(q.kind==='spoon')ICONS.spoon(p);
  else if(q.kind==='knife'){p.p('M-26 4H-4',null,10);p.p('M-26 4H-4',null,5,'#c23b4b');p.p('M-4 8V-3C10 -8 24 -6 30 4L-4 8Z','#e9eef8')}
  else{p.p('M-28 0H6',null,10);p.p('M-28 0H6',null,5,'#cfd6e6');p.p('M6 -10H28M6 0H28M6 10H28M6 -10V10',null,8);p.p('M6 -10H28M6 0H28M6 10H28M6 -10V10',null,3.6,'#e9eef8')}
 }
}
function fire(c,q,u,t){ // A mouthful of oven: narrow at the door, ragged at the end.
 const long=q.r*Math.min(1,u*3.4),wide=q.big?58:q.r*.4,n=q.big?26:12,p=kit(c),fade=Math.min(1,(1-u)*2.6);
 c.translate(q.x,q.y);c.save();c.rotate(q.a);
 // Three tongues, one inside the next. The edges lick back and forth.
 for(const [k,fill,edge] of [[1,'#ff4a1a','#7a1608'],[.7,'#ff9a26',0],[.38,'#ffe98a',0]]){
  c.globalAlpha=fade*(k===1?.86:.92);c.beginPath();c.moveTo(-4,-9*k);
  for(let i=1;i<=9;i++){const d=i/9;c.lineTo(long*k**.3*d,-wide*k*Math.sqrt(d)*(.74+.3*Math.sin(i*2.3-t*26)))}
  c.lineTo(long*k**.3*(1.05+.03*Math.sin(t*31)),0);
  for(let i=9;i>0;i--){const d=i/9;c.lineTo(long*k**.3*d,wide*k*Math.sqrt(d)*(.74+.3*Math.sin(i*1.9+t*24)))}
  c.lineTo(-4,9*k);c.closePath();c.fillStyle=fill;c.fill();if(edge){c.lineWidth=4;c.lineJoin='round';c.strokeStyle=edge;c.stroke()}
 }
 c.restore();c.globalAlpha=fade;
 for(let i=0;i<n;i++){const d=long*(i+.7)/n,side=Math.sin(i*2.7+t*19)*wide*.8*Math.sqrt(d/long||0);p.flame(Math.cos(q.a)*d-Math.sin(q.a)*side,Math.sin(q.a)*d+Math.cos(q.a)*side,.8+.75*(d/long||0))}
}
function moment(c,s,q,u,t){
 const p=kit(c);c.lineJoin=c.lineCap='round';
 if(q.kind==='jam')for(let i=0;i<13;i++){const [a,b]=spot(i*2.4,q.r*(.3+.8*u)*(.55+.45*Math.sin(i*5.3)**2)),z=Math.sin(u*Math.PI)*(50+i%4*17);c.globalAlpha=1-u*u;p.o(q.x+a,q.y+b*.66-z,4.5+i%3*2,4.5+i%3*2,'#d63a6b',2)}
 else if(q.kind==='burp')for(let i=0;i<14;i++){const [a,b]=spot(i/14*TAU+.3*Math.sin(i*4),q.r*ease(u));c.globalAlpha=.75*(1-u);p.o(q.x+a,q.y+b*.66-18,13+17*u,11+14*u,i%2?'#a8ee8a':'#7fd060',2.4)}
 else if(q.kind==='ring'){c.globalAlpha=1-u;c.translate(q.x,q.y);c.scale(1,.66);c.lineWidth=11*(1-u)+2;c.strokeStyle=q.tint;c.beginPath();c.arc(0,0,q.r*ease(u),0,TAU);c.stroke()}
 else if(q.kind==='pancake'){const b=s.hens.find(b=>b.id===q.who),x=b?.x??q.x,y=b?.y??q.y,z=u<.25&&t?(1-u/.25)*90:0;c.globalAlpha=Math.min(1,q.t*5);p.o(x,y-22-z,25,9,'#c98033',2.8);p.o(x,y-25-z,24,8,'#f2bb6c',0);p.r(x-6,y-32-z,12,7,2,'#fff3a8',2)}
 else if(q.kind==='crumbs')for(let i=0;i<9;i++){const [a,b]=spot(i*1.7,14+44*u);c.globalAlpha=1-u;p.o(q.x+a,q.y-16+b*.6+u*u*30,4,3.4,'#c77a3a',2)}
 else if(q.kind==='toast'){c.globalAlpha=Math.min(1,q.t*6);c.translate(q.x,q.y+8);ICONS.twice(p)}
 else if(q.kind==='fizz'){c.globalAlpha=1-u;p.o(q.x,q.y+10-u*46,4.5-2*u,4.5-2*u,['#ff9ac0','#8fe8ff','#ffe14a'][Math.floor(q.x)%3],2)}
 else if(q.kind==='spring'){c.translate(q.x,q.y);c.scale(1,1-u*.5);ICONS.boing(p)}
 else if(q.kind==='corn')for(let i=0;i<q.n;i++){const [a,b]=spot(i*2.4,q.r*(.2+.85*u)*(.5+.5*Math.sin(i*3.1)**2)),z=Math.sin(u*Math.PI)*(34+i%3*14);c.globalAlpha=Math.min(1,(1-u)*3);p.o(q.x+a,q.y+b*.7-z,6.6,6,'#fff3c4',2.2);p.o(q.x+a+2,q.y+b*.7-z+1,2,1.8,'#ffc93c',0)}
 else if(q.kind==='flame')fire(c,q,u,t);
 else if(q.kind==='whistle')for(let i=0;i<3;i++){const v=cap(u*1.5-i*.18,0,1);if(!v||v===1)continue;c.save();c.globalAlpha=(1-v)*.8;c.translate(q.x,q.y-40);c.scale(1,.66);c.lineWidth=7;c.strokeStyle='#fff3e0';c.beginPath();c.arc(0,0,q.r*v,0,TAU);c.stroke();c.restore()}
}
function air(c,g,motion){
 const s=g.horde,f=s.larder;if(!f)return;const k=W.look(s),t=motion?g.clock:0;
 if(s.phase==='attack')for(const e of g.ents)if(!e.dead&&(e.human||k.staff))pastry(c,s,e.human?k:k.basic,e,t,false);
 for(const q of f.air){c.save();thrown(c,q,g,motion);c.restore()}
 for(const q of f.show){if(q.kind==='splat')continue;c.save();moment(c,s,q,1-q.t/q.max,t);c.restore()}
}

/* ---- People and hens ---- */
// A second you, in biscuit. It stands where you left it and takes the blame.
function biscuit(c,q,t){
 const left=q.hp/q.max,pop=Math.min(1,(q.life-q.t)/.14+.3),b=q.r/22;
 c.save();c.fillStyle='#14092066';c.beginPath();c.ellipse(q.x,q.y+14,24*b,8*b,0,0,TAU);c.fill();c.globalAlpha=q.t<.8&&t&&Math.floor(t*10)%2?.55:1;
 c.translate(q.x,q.y-14);c.rotate(t?Math.sin(t*9+q.id)*.05:0);c.scale(1.12*b*pop,1.12*b*pop);c.lineJoin=c.lineCap='round';const k=kit(c);
 k.p('M-10 8L-13 26H-3L0 14L3 26H13L10 8Z','#b56a2e');k.p('M-14 -6C-26 -4 -28 8 -20 10L-12 6V14H12V6L20 10C28 8 26 -4 14 -6Z','#c77a3a');
 k.p('M-14 -6V-20C-14 -36 14 -36 14 -20V-6Z','#d98a48');k.r(-9,-21,18,5.4,2.4,ink,0);k.p('M-14 -10C-7 -7 7 -7 14 -10',null,2.4,'#fff3e0');k.p('M0 -32C3 -40 12 -38 14 -33',null,4,'#fff3e0');for(const y of [0,7])k.o(0,y,2.2,2.2,'#e0304e',0);
 if(left<.7)k.p('M8 -30L4 -24L9 -20',null,2.4);if(left<.4)k.p('M-12 2L-5 6L-9 12',null,2.4);
 c.restore();
}
function kettle(c,p,t){
 const mad=p.steam==null?0:cap(1-p.steam/3,0,1),shake=t&&mad>.5?Math.sin(t*40)*1.6*mad:0;
 c.save();c.fillStyle='#14092066';c.beginPath();c.ellipse(p.x,p.y+16,30,10,0,0,TAU);c.fill();c.translate(p.x+shake,p.y-10);c.scale(1.05+mad*.1,1.05+mad*.1);c.lineJoin=c.lineCap='round';ICONS.kettle(kit(c));
 if(t&&mad)for(let i=0;i<3;i++){const u=(t*1.6+i/3)%1;c.globalAlpha=(1-u)*.7*mad;c.fillStyle='#fff6e6';c.beginPath();c.arc(32+u*16,-14-u*26,4+9*u,0,TAU);c.fill()}
 c.restore();
}
function logs(c,p){
 c.save();c.fillStyle='#14092066';c.beginPath();c.ellipse(p.x,p.y+20,38,12,0,0,TAU);c.fill();c.translate(p.x,p.y);c.lineJoin=c.lineCap='round';const k=kit(c);
 for(const [x,y] of [[-14,10],[14,10],[0,-9]]){k.r(x-22,y-9,38,18,8,'#9a5a2e');k.o(x+15,y,8,9,'#f0c07a',3);k.o(x+15,y,3.6,4.4,null,2,0,'#b56a2e')}
 c.restore();
}
// Something to tell our hens from theirs, and the state a hen of theirs is in.
function dress(c,b,g,motion){
 const t=motion?g.clock:0,r=b.r,u=r/16;
 if(b.pal){
  c.save();c.translate(b.x,b.y);c.lineJoin=c.lineCap='round';const k=kit(c),co=Math.cos(b.face||0),si=Math.sin(b.face||0),hx=co*r*.62,hy=-r*1.95+si*r*.25;
  if(b.pal==='brenda'){
   c.save();c.translate(hx,hy-r*.36);c.rotate(co*.16);c.scale(u*.82,u*.82);
   if(W.look(g.horde).made.has('bakery')){k.p('M-9 6C-20 -2 -12 -16 -4 -12C0 -22 12 -18 11 -10C20 -10 18 4 9 6Z','#fff8ea',2.8);k.r(-10,3,20,7,2.4,'#fff',2.6)}
   else{k.p('M0 2L-15 -8V11ZM0 2L15 -8V11Z','#ff5f94',2.8);k.o(0,2,4.4,4.8,'#ffd6e2',2.6)}
   c.restore();
  }
  if(b.pal==='gold'&&t)for(let i=0;i<4;i++){const q=(t*1.3+i/4)%1,[a,d]=spot(i*2.2+t*2,r*1.7);spark(c,a,-r*.6+d*.7,7*Math.sin(q*Math.PI),'#fff8c8')}
  if(b.wed){ // Top hat, and tin cans on strings.
   for(let i=0;i<3;i++){const x=-r*(1.6+i*.62),y=r*(.72+(i%2)*.2)-(t?Math.abs(Math.sin(t*17+i*2.1))*r*.4:0);k.p(`M${-r} ${-r*.5}Q${(x-r)/2} ${y-r*.05} ${x} ${y}`,null,3,'#fff3d2');c.save();c.translate(x,y);c.rotate(t?Math.sin(t*13+i*1.7)*.7:0);k.r(-9,-11,18,22,3,'#c9d2e4',3);k.r(-9,-5,18,10,0,['#e0304e','#4f8fd0','#ffb526'][i],0);c.restore()}
   c.save();c.translate(r*.42,-r*1.42);c.rotate(-.14);c.scale(1.2,1.2);k.p('M-13 0L-15 -29H15L13 0Z','#3b2547');k.r(-13.6,-9,27.2,7,0,'#e0304e',0);k.o(0,0,22,5.4,'#3b2547');c.restore();
  }
  if(b.pal==='steve'&&motion){c.globalAlpha=.5;c.strokeStyle='#fff3d2';c.lineWidth=6;for(let i=0;i<5;i++){const y=-r*1.7+i*r*.5;c.beginPath();c.moveTo(-r*1.3-i%2*24,y);c.lineTo(-r*2.6-i%3*30,y);c.stroke()}}
  c.restore();return;
 }
 if(!(b.weep>0||b.lit||b.smoke>0))return;
 c.save();c.translate(b.x,b.y-(b.lift||0));c.lineJoin=c.lineCap='round';const k=kit(c);
 if(b.weep>0&&t)for(const side of [-1,1]){const q=(t*1.7+b.id*.37+(side>0?.5:0))%1;c.globalAlpha=1-q*q;k.o(Math.cos(b.face||0)*r*.5+side*(r*.35+q*r*.8),-r*1.45+q*q*r*1.6,3.4,4.6,'#8fd8ff',1.8)}
 c.globalAlpha=1;
 if(b.lit){const x=-Math.cos(b.face||0)*r*.95;k.flame(x,-r*.62,(.9+.12*(t?Math.sin(t*21+b.id):0))*u);k.flame(x*1.35,-r*.25,.55*u)}
 if(b.smoke>0)for(let i=0;i<3;i++){const q=1-b.smoke/.7;c.globalAlpha=.6*(1-q);k.o(-8+i*8,-r*1.9-q*26-i*4,5+q*6,4+q*5,'#5a4a5c',0)}
 c.restore();
}
root.CKPantryArt={ICONS,KINDS,icon,badge,menu,strip,floor,air,dress,biscuit,kettle,logs,card,pointed};
})(globalThis);
