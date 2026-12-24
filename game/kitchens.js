// Every fixed place a Horde kitchen needs. Plain data: a save only ever keeps the id.
// Three gates each, gate 1 for the boss, and six plots in the order wall, wall, cannon, trap, trap, trap.
// Never write a bare 240, 440 or 1130 anywhere again: ask the kitchen.
(function(root){
'use strict';
const right=(name,y,post,rest)=>({name,x:1201,y,board:null,side:1158,way:[-1,0],spread:[0,12],legs:[{to:[391,y],till:[1,0,439]}],post,step:[32,0],rest,ward:[380,y-100,9999,y+100]});
// HOW HARD EACH KITCHEN IS. These are the numbers to turn, all in one place. Change one here and nothing else needs to change.
// The Bakehouse is not in the list because it must never change: it takes its numbers from the rules everybody shares.
const KNOBS={
 hightea:{
  pace:.8,       // How fast hens walk, against the Bakehouse. Lower is easier.
  stride:.6,     // How fast a boss walks, against the Bakehouse. The roof is short, so 1 would be on the oven in no time.
  once:true,     // The Siege Coop's three rolls hurt the oven once, not three times.
  burst:0,       // How far in from the gate hens sprint on Hot and Extra hot. 0 is never: they float in instead.
  // Seconds to the first gust, from one gust to the next, of warning and of blowing. Then how hard it pushes a knight, each kind of hen, a hen still
  // floating down and a charging boss. "rest" is seconds before a bonk on the weathercock works again, and "cock" is where it stands.
  wind:{first:6,gap:13,warn:1.5,blow:3.2,knight:120,hen:46,runner:60,heavy:18,chute:190,boss:110,rest:6,cock:[800,330]},
  chute:{hen:3,runner:2.4,heavy:2,boss:3.4,high:95,reach:.55} // Seconds each one takes to float down. Longer is easier. "high" is only how high she looks, and "reach" is how many seconds from the floor a sword can touch her.
 },
 shoulder:{
  pace:.68,stride:.45,once:true,burst:271, // As above. The ice is slow going for hens because three gates are close to the oven.
  dash:.9,       // Seconds a boss charges for. The Bakehouse has .5: on ice it goes further.
  // How well a hen grips (lower skids more) and how many times longer a shoved one slides. Then a beaten hen: how long and how fast she goes, how many she
  // knocks over, how long a chain gets and how many slide at once. "coast" is how far a boss slides on after a charge.
  ice:{grip:2.4,slip:3,glide:1.2,speed:430,knocks:3,links:4,most:10,coast:140},
  // The ham: how hard a swing sends it, how soon it stops and how well it bounces. The speeds at which it hurts a hen, dazes a boss and bowls a knight over.
  // Harm to a hen, harm to a boss, seconds a boss is dazed and seconds before it can happen to a boss again. The rest is where it sits and how big it is.
  ham:{push:620,drag:.55,bounce:.85,hurts:160,dazes:300,bowls:220,hit:2,boss:3,stun:.8,rest:4,at:[640,610],r:34,box:[74,1206,160,726],oven:92}
 }
};
const LIST={
 bakehouse:{
  id:'bakehouse',name:'The Bakehouse',line:'Three gates, one oven, no manners.',cooks:[[126,303],[341,165],[812,166]],open:0,
  oven:[206,440],bell:[272,604],
  sites:[{kind:'wall',x:510,y:240,face:[1,0]},{kind:'wall',x:510,y:640,face:[1,0]},{kind:'cannon',x:401,y:440},{kind:'trap',x:683,y:440},{kind:'trap',x:817,y:240},{kind:'trap',x:817,y:640}],
  gates:[right('top',240,[470,240],[[622,240],[622,240],[550,240],[622,240]]),right('middle',440,[470,440],[[622,440],[622,440],[550,440],[622,440]]),right('bottom',640,[470,640],[[622,640],[622,640],[550,640],[622,640]])],
  boss:[1154,440],starts:[[584,360],[742,360],[584,554],[742,554]],respawn:[[300,320],[300,395],[300,470],[300,545]],
  look:[1,0,762],close:[1,0,510],burst:271,throwAt:301,born:111,stride:1,brood:[142],
  honey:[[640,240],[640,440],[640,640]],pals:[300,340,100,330,520],steve:[[-70,240,0],[-70,440,0],[-70,640,0]],
  gold:{from:[[1190,240],[1190,440],[1190,640]],spots:[[900,260],[620,600],[420,300],[760,440],[980,650],[540,420]],exit:[1240,440]}
 },
 hightea:{
  id:'hightea',name:'High Tea',line:'The bakery is on the roof. So are the hens.',cooks:[[860,690],[330,165],[960,165]],open:0,trick:'wind',floor:'roof',music:'roof',
  oven:[640,640],bell:[500,664],
  sites:[{kind:'wall',x:440,y:508,face:[-.835,-.551]},{kind:'wall',x:840,y:508,face:[.835,-.551]},{kind:'cannon',x:640,y:500},{kind:'trap',x:640,y:352},{kind:'trap',x:300,y:416},{kind:'trap',x:980,y:416}],
  gates:[
   {name:'left',x:170,y:330,board:[170,212],sideAt:[170,330],way:[.835,.551],spread:[26,8],legs:[],post:[400,450],step:[14,10],rest:[[430,420],[430,420],[430,420],[430,420]],ward:[0,150,430,560]},
   {name:'top',x:640,y:205,board:[486,184],quiet:true,way:[0,1],spread:[26,8],legs:[],post:[640,410],step:[22,0],rest:[[560,390],[600,390],[680,390],[720,390]],ward:[470,121,810,470]},
   {name:'right',x:1110,y:330,board:[1110,212],sideAt:[1110,330],way:[-.835,.551],spread:[26,8],legs:[],post:[880,450],step:[-14,10],rest:[[850,420],[850,420],[850,420],[850,420]],ward:[850,150,9999,560]}],
  sides:['left','right'],boss:[640,215],starts:[[540,400],[740,400],[520,560],[760,560]],respawn:[[560,700],[610,712],[670,712],[720,700]],
  shelf:{x:640,y:270,gap:234,w:222,h:236,logs:{x:240,y:580}},aside:[[360,690],[980,600]],brood:[142,14],look:430,close:250,throwAt:90,born:60,
  honey:[[372,462],[640,420],[908,462]],pals:[470,560,60,800,600],steve:[[60,257,.584],[640,60,1.571],[1220,257,2.558]],
  gold:{from:[[170,330],[640,205],[1110,330]],spots:[[300,300],[900,300],[480,430],[980,520],[640,420],[330,560]],exit:[640,140]},
  ...KNOBS.hightea
 },
 shoulder:{
  id:'shoulder',name:'The Cold Shoulder',line:'Nobody can stop. Including the ham.',cooks:[[520,196],[760,196],[1130,690]],open:5,trick:'ice',floor:'ice',music:'frost',keysUp:true,
  oven:[640,440],bell:[800,290],
  sites:[{kind:'wall',x:430,y:440,face:[-1,0]},{kind:'wall',x:850,y:440,face:[1,0]},{kind:'cannon',x:640,y:300},{kind:'trap',x:300,y:337},{kind:'trap',x:1010,y:440},{kind:'trap',x:300,y:543}],
  gates:[
   {name:'top left',x:79,y:270,board:[262,196],side:122,way:[1,0],spread:[0,12],legs:[],post:[470,372],step:[-14,0],rest:[[470,340],[470,340],[470,340],[470,340]],ward:[0,150,560,430]},
   {name:'right',x:1201,y:440,board:[1030,318],side:1158,way:[-1,0],spread:[0,12],legs:[],post:[810,440],step:[14,0],rest:[[800,440],[800,440],[800,440],[800,440]],ward:[720,300,9999,580]},
   {name:'bottom left',x:79,y:610,board:[238,674],quiet:true,side:122,way:[1,0],spread:[0,12],legs:[],post:[470,508],step:[-14,0],rest:[[470,480],[470,480],[470,480],[470,480]],ward:[0,450,560,740]}],
  sides:['left','right'],about:[[640,250],[640,630]],boss:[1154,440],starts:[[520,360],[760,360],[520,554],[760,554]],respawn:[[540,600],[600,620],[680,620],[740,600]],
  shelf:{x:640,y:636,gap:234,w:222,h:236,logs:{x:1060,y:560}},aside:[[470,372],[810,372]],brood:[142,14],look:400,close:250,throwAt:230,born:111,
  honey:[[330,355],[960,440],[330,525]],pals:[560,330,55,740,380],steve:[[-70,300,.18],[1350,440,3.1416],[-70,580,-.18]],
  gold:{from:[[122,270],[1158,440],[122,610]],spots:[[300,240],[900,600],[420,620],[1000,300],[520,250],[820,640]],exit:[1240,440]},
  ...KNOBS.shoulder
 }
};
const of=id=>Object.hasOwn(LIST,id||'')?LIST[id]:LIST.bakehouse;
const has=id=>typeof id==='string'&&Object.hasOwn(LIST,id);
const go=(k,b,v)=>Array.isArray(v)?b.x*v[0]+b.y*v[1]<v[2]:Math.hypot(b.x-k.x,b.y-k.y)<v;
// How far a hen has come in from her own gate, along the way it points.
const gone=(k,b)=>{const g=k.gates[b.lane??1];return (b.x-g.x)*g.way[0]+(b.y-g.y)*g.way[1]};
// Too high for anything on the floor to reach: still well up under her bloomers, or hanging from a balloon.
// A hopping hen does not count. She sets off pies in the Bakehouse today and must go on doing it.
const aloft=b=>(b.chute||0)>KNOBS.hightea.chute.reach||b.foe==='balloon'&&(b.lift||0)>20;
// The Siege Coop rolls three times without stopping. With the oven by the wall that was three goes at the crew. With the oven in the
// middle of the floor it was three goes at the oven, nine points in two seconds, from a standing start right beside it.
// Where the table says once, it has to run into the oven to count, and only the first of the three does any harm.
const rams=(k,b,oven)=>!k.once||(oven.x-b.x)*Math.cos(b.face)+(oven.y-b.y)*Math.sin(b.face)>0;
const scorch=(k,b)=>{if(!k.once)return true;if(b.bumped===b.turns)return false;b.bumped=b.turns;return true};
// Which way is back to the gate, bent a little by where she stood on the pie.
const back=(k,b,p)=>{const g=k.gates[b.lane??1],bend=Math.min(40,Math.max(-40,((b.y-p.y)*-g.way[0]+(b.x-p.x)*g.way[1])*.4));return Math.atan2(-g.way[1]*200+bend*-g.way[0],-g.way[0]*200+bend*g.way[1])};
root.CKKitchens={LIST,IDS:Object.keys(LIST),of,has,gone,back,aloft,rams,scorch,within:(s,k,b,v)=>go(s.oven,b,v)};
})(globalThis);
