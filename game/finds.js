// The Big Book of Bonks: daft things that happened, and the clothes they bring.
// Everything here only ever goes up. Nothing expires, and no look changes a fight.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKFinds=api;})(globalThis,()=>{
 'use strict';
 // Challenges hand some of the old coin prizes out early, so those can run dry any time from DRY to TRACK_END.
 const KEY='ck-finds-1',RARE=.15,DRY=300,TRACK_END=450,BUN=100,CAP=1e7;
 const PAGES=[
  {id:"went",name:"How You Went",note:"Things that happened to you. The worse you play, the faster it fills.",prizes:[[3,"beetroot"],[6,"scone"]]},
  {id:"did",name:"What You Got Up To",note:"Things you did to somebody else.",prizes:[[3,"radish"],[6,"teapot"]]},
  {id:"house",name:"House Specials",note:"One for each kind of match. None of them needs a win.",prizes:[[3,"piccalilli"],[6,"coldtea"]]},
  {id:"oven",name:"The Hen Problem",note:"The Horde.",prizes:[[3,"clotted"],[6,"floursack"]]},
  {id:"story",name:"Story Time",note:"The adventure.",prizes:[[3,"blackcurrant"],[6,"brownsauce"]]}
 ];
 // id, name, the nudge before, the joke after, how it is earned, how likely in one round (only used to put the rarest first)
 const STICKERS=[
  ["went-floor","The Floor Stopped","Look down. Too late.","There was a floor. Then there wasn’t.","Fall in a pit.",0.44],
  ["went-myself","Nobody Touched Me","You will need nobody’s help.","All your own work.","Knock yourself out.",0.68],
  ["went-overdone","Slightly Overdone","Warm. Warmer.","Crisp outside. Cross inside.","Get knocked out by lava.",0.08],
  ["went-pecked","Pecked to Bits","Never trust a bird.","Beaten by poultry. It happens.","Get knocked out by chickens.",0.21],
  ["went-stung","Stung in the Visor","Something is buzzing.","The visor was open. That was the mistake.","Get knocked out by bees.",0.37],
  ["went-wall","Gone Over the Wall","Up, up and out.","Nobody saw where you landed.","Get bonked clean out of the arena.",0.92],
  ["went-usual","Usual Table, Sir?","Somebody has it in for you.","Same knight. Four times. Order something else.","Be knocked out by the same rival four times in one match.",0.57],
  ["went-rain","Light Rain, Heavy Rocks","Check the weather.","The forecast said showers.","Get flattened by a meteor.",0.12],
  ["went-english","The Full English","Seven ways to go, one match.","A bit of everything, and all of it hurt.","Be knocked out seven different ways in one match.",0.41],
  ["did-step","Mind Your Step","A pit is only funny with somebody in it.","You did say mind your step. Afterwards.","Knock somebody into a pit.",0.33],
  ["did-bogof","Buy One, Get One Bonked","Two heads, one swing.","Limited to one per household.","Knock out two at the same moment.",0.24],
  ["did-everyone","Something for Everyone","Leave nobody out.","Nobody can say you had favourites.","Knock out every rival at least once in one match.",0.3],
  ["did-bees","Not My Bees","Pick up the buzzing box.","Whose bees? Never seen them before.","Knock somebody out with bees.",0.22],
  ["did-hens","Release the Hens","A chicken with your name on it.","They were restless. You were bored.","Knock somebody out with chickens.",0.11],
  ["did-traffic","Air Traffic Control","Four departures.","Four departures. No arrivals.","Send four knights over the wall in one match.",0.12],
  ["did-back","Straight Back at You","They just got you. Quick.","Three seconds is a long time to hold a grudge.","Knock out the knight who knocked you out, within three seconds of coming back.",0.33],
  ["did-finally","And Finally","Wait for the whistle.","The last bonk is the one they remember.","Land the last knockout of a match.",0.12],
  ["did-drawer","Every Drawer in the Kitchen","Six different things to hit them with.","If it was not nailed down, you threw it.","Knock knights out six different ways in one match.",0.25],
  ["house-eight","Eight Is Plenty","Free-for-all. Eight will do.","Nine would be showing off.","Score eight in a Free-for-all.",0.98],
  ["house-bit","Did My Bit","Two sides. Yours needs four.","Four for the team. Put it on the fridge.","Score four for your side in a team match.",1],
  ["house-poultry","Poultry and Proud","Last Knight Standing, after you stop standing.","Out of lives. Full of feathers.","Finish Last Knight Standing as a chicken.",1],
  ["house-seat","Warm Seat","Sit on the pie. Stay there.","Fifteen seconds on a hot pie. No regrets.","Score fifteen in King of the Pie.",0.88],
  ["house-crumbs","Crumbs All the Way Home","Get one home. Anyone will do.","They will find you. You left a trail.","Be on a side that brings a pie home in Pie Heist.",0.88],
  ["house-technically","Finished, Technically","Get round. Once will do.","One lap. The others did more. You did it better.","Complete a lap of a Chicken Race.",1],
  ["house-borrow","Just Borrowing It","Their flag looks lonely.","You were always going to give it back.","Score a point in Flag Frenzy.",1],
  ["house-eyebrows","Eyebrows Intact","Do not be holding it.","Half the table is a bit shorter now.","Outlast half the table in Hot Pie.",0.49],
  ["oven-pilot","Pilot Light","Three waves will do.","Small flame. Big ideas.","Hold wave 3.",1],
  ["oven-peck","Peck Order","See the sergeant.","He outranked you. He did not outswing you.","See off Sergeant Peck on wave 5.",0.95],
  ["oven-coop","Coop de Grace","Something large is rolling this way.","It was a shed. You beat a shed.","See off the Siege Coop on wave 10.",0.8],
  ["oven-mother","Mother’s Day","She would like a word.","You did not send a card.","See off Motherclukka on wave 15.",0.55],
  ["oven-fine","Cutting It Fine","How low can it go?","It was still warm. That counts.","Hold a wave with the oven on five health or less.",0.2],
  ["oven-diy","Bit of DIY","Hammers are for hitting wood too.","Ten jobs. Six of them level.","Do ten jobs in one watch: build, mend or bring wood.",0.6],
  ["oven-fell","Everybody Fell Over","Get up. Fall down. Hold on.","Ten times on the floor. The oven never noticed.","Be knocked out ten times in a watch and still hold wave 10.",0.35],
  ["oven-pillow","Enough for a Pillow","Keep the feathers.","Lumpy, but yours.","Beat 150 hens. Counts across every watch.",0.05],
  ["oven-duvet","Enough for a Duvet","Keep more feathers.","King size, naturally.","Beat 1,000 hens. Counts across every watch.",0.05],
  ["oven-wood","I’ll Just Have the Wood","No thank you, Mabel.","She put it in a bag for later.","Take wood instead of a dish three times in one watch.",0.12],
  ["story-back","Out the Back Way","Leave through the food.","Everybody out. One pie missing.","Finish chapter one.",0.05],
  ["story-acting","Shocking Acting","Let Bran hit your shield.","The sentries clapped.","Fool the sentries with Bran.",0.05],
  ["story-bun","Crumbs for Two","Somebody small is hungry.","He gave you the bigger half. It was not bigger.","Stop on the bridge and share your bun.",0.05],
  ["story-whisk","Whisk Management","Show her the tools.","She tore up the order and kept the pen.","Win Captain Whisk over instead of beating her.",0.05],
  ["story-horse","Technically a Horse","Break one lock.","He has opinions about hay.","Let Steve out.",0.05],
  ["story-sit","Everybody Sit Down","There is one place left.","Seven spoons. Seven chairs. Nobody guarding anything.","Finish the Story.",0.05],
  ["story-third","Third Time Lucky","Lose first. Lose again.","You were getting it wrong on purpose. Obviously.","Finish a chapter that took you three goes or more.",0.05],
  ["story-spoons","A Drawer of Spoons","Twelve would fill it.","It does not shut any more.","Collect twelve Story spoons.",0.05]
 ].map(([id,name,nudge,joke,earn,odds])=>({id,page:id.split('-')[0],name,nudge,joke,earn,odds}));
 const LOOKS={
  beetroot:["tuft","#8E2A5B","Beetroot"],
  marmalade:["tuft","#F0861C","Marmalade"],
  gooseberry:["tuft","#B4CF5E","Gooseberry"],
  radish:["tuft","#E23B6D","Radish"],
  burntsugar:["tuft","#8A4B1F","Burnt Sugar"],
  clotted:["tuft","#FFF1CF","Clotted Cream"],
  piccalilli:["tuft","#D6BE1C","Piccalilli"],
  bluecheese:["tuft","#8FB4D0","Blue Cheese"],
  salmon:["tuft","#FA9A84","Tinned Salmon"],
  blackcurrant:["tuft","#4C2C70","Blackcurrant"],
  brownsauce:["tuft","#5B3222","Brown Sauce"],
  chimney:["tuft","#2B2831","Chimney Black"],
  oatmeal:["color","#E4D2AF","Oatmeal"],
  damson:["color","#7A3F73","Damson"],
  sage:["color","#8DA98A","Sage"],
  coldtea:["color","#8B5E3C","Cold Tea"],
  teapot:["pose","teapot","The Teapot"],
  floursack:["pose","floursack","The Sack of Flour"],
  jelly:["pose","jelly","The Wobbly Jelly"],
  scone:["pose","scone","The Dropped Scone"],
  toaster:["pose","toaster","The Toaster"],
  bow:["pose","bow","The Very Small Bow"]
 };
 const SHELF=[["bow",510],["marmalade",570],["oatmeal",630],["gooseberry",690],["toaster",750],["salmon",810],["damson",870],["bluecheese",930],["jelly",990],["burntsugar",1050],["sage",1110],["chimney",1170]];
 const byId=Object.fromEntries(STICKERS.map(s=>[s.id,s])),pageOf=Object.fromEntries(PAGES.map(p=>[p.id,p]));
 const byValue=Object.fromEntries(Object.entries(LOOKS).map(([id,[kind,value]])=>[kind+':'+value,id]));
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},whole=v=>Number.isInteger(v)&&v>=0?Math.min(v,CAP):0,list=v=>Array.isArray(v)?v:[];
 const text=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,'').slice(0,n):'',three=v=>[0,1,2].map(i=>list(v)[i]===true);
 function normalize(raw){
  raw=obj(raw);const got={},story={};
  for(const s of STICKERS){const g=obj(raw.got)[s.id];if(whole(g?.n))got[s.id]={n:whole(g.n),by:text(g.by,14)}}
  for(const [k,v] of Object.entries(obj(raw.story)).slice(0,20))if(/^[a-z]{1,20}$/.test(k))story[k]=three(v);
  return {v:1,got,story,hens:whole(raw.hens),caught:raw.caught===true,found:[0,1].map(i=>whole(list(raw.found)[i])),
   kept:[...new Set(list(raw.kept).filter(id=>Object.hasOwn(LOOKS,id)))],fresh:[...new Set(list(raw.fresh).filter(id=>got[id]))],
   seen:[...new Set(list(raw.seen).filter(x=>typeof x==='string'&&x&&x.length<=100))].slice(-60)};
 }
 const read=storage=>{try{return normalize(JSON.parse(storage.getItem(KEY)))}catch{return normalize(null)}};
 const write=(storage,s)=>{try{storage.setItem(KEY,JSON.stringify(normalize(s)));return true}catch{return false}};
 // Another tab may have been playing too. Join what it saved, but trust this one about what has been looked at.
 const keep=(storage,s)=>{const both={...merge(read(storage),s),fresh:s.fresh,found:s.found};return {state:both,saved:write(storage,both)}};
 // Two saves of the same household: keep the better of everything.
 function merge(a,b){
  a=normalize(a);b=normalize(b);const got={...a.got};
  for(const [id,g] of Object.entries(b.got))if(!got[id]||g.n>got[id].n)got[id]=g;
  const story={...a.story};for(const [k,v] of Object.entries(b.story))story[k]=three(story[k]).map((x,i)=>x||v[i]);
  return normalize({got,story,hens:Math.max(a.hens,b.hens),caught:a.caught||b.caught,found:a.found.map((n,i)=>Math.max(n,b.found[i])),kept:[...a.kept,...b.kept],fresh:[...a.fresh,...b.fresh],seen:[...a.seen,...b.seen]});
 }

 /* ---- What counts. f is one finished round:
    {id,kind:'arena'|'horde',mode,mine:[{id,name,score,chick,laps,outlasted:how many were out before them,side:their team's score,work,hens,deaths}],others:how many rivals,level:bool,
     deeds:[{t,byId,victimId,self,src,sky}],watch:{completed,near,wood,roast:[waves the Sunday Roast took]}}
    A test hands back the name of whoever did it, or nothing. ---- */
 const fell=(...src)=>(f,p)=>f.deeds.some(d=>d.victimId===p.id&&src.includes(d.src)),hit=(...src)=>(f,p)=>out(f,p).some(d=>src.includes(d.src));
 const down=(f,p)=>f.deeds.filter(d=>d.victimId===p.id),out=(f,p)=>f.deeds.filter(d=>d.byId===p.id&&d.victimId!==p.id&&!d.self);
 const ways=l=>new Set(l.map(d=>d.src)).size,most=l=>Math.max(0,...Object.values(l.reduce((o,d)=>(o[d.byId]=(o[d.byId]||0)+1,o),{})));
 const mode=(id,ok)=>(f,p)=>f.mode===id&&ok(p,f);
 const ARENA={
  'went-floor':fell('pit'),'went-overdone':fell('lava'),'went-pecked':fell('chickens','peck'),'went-stung':fell('bees'),'went-rain':fell('meteor'),
  'went-myself':(f,p)=>down(f,p).some(d=>d.self),'went-wall':(f,p)=>down(f,p).some(d=>d.sky),
  'went-usual':(f,p)=>most(down(f,p).filter(d=>d.byId>=0&&!d.self))>=4,'went-english':(f,p)=>ways(down(f,p))>=7,
  'did-step':hit('pit'),'did-bees':hit('bees'),'did-hens':hit('chickens'),
  'did-bogof':(f,p)=>out(f,p).some((d,i,a)=>a[i+1]&&a[i+1].t-d.t<=.15&&a[i+1].victimId!==d.victimId),
  'did-everyone':(f,p)=>f.others>=4&&!['teams','flags','heist'].includes(f.mode)&&new Set(out(f,p).map(d=>d.victimId)).size>=f.others,
  'did-traffic':(f,p)=>out(f,p).filter(d=>d.sky).length>=4,
  // 1.8 seconds on the floor, then three to settle it.
  'did-back':(f,p)=>down(f,p).some(d=>d.byId>=0&&!d.self&&out(f,p).some(e=>e.victimId===d.byId&&e.t>d.t&&e.t-d.t<=4.8)),
  'did-finally':(f,p)=>{const d=f.deeds.at(-1);return !!d&&!d.self&&d.byId===p.id},'did-drawer':(f,p)=>ways(out(f,p))>=6,
  'house-eight':mode('ffa',p=>p.score>=8),'house-bit':mode('teams',p=>p.score>=4),'house-poultry':mode('lks',p=>!!p.chick),'house-seat':mode('kotp',p=>p.score>=15),
  'house-crumbs':mode('heist',p=>p.side>=1),'house-technically':mode('race',p=>p.laps>=1),'house-borrow':mode('flags',p=>p.score>=1),'house-eyebrows':mode('hotpie',(p,f)=>p.outlasted>=f.others/2)
 };
 const held=n=>f=>f.watch.completed>=n,beaten=n=>f=>held(n)(f)&&!list(f.watch.roast).includes(n); // Some nights the Sunday Roast has the sergeant's place, or the coop's.
 const HORDE={
  'oven-pilot':held(3),'oven-peck':beaten(5),'oven-coop':beaten(10),'oven-mother':held(15),
  'oven-fine':f=>!!f.watch.near,'oven-wood':f=>f.watch.wood>=3,'oven-diy':(f,p)=>p.work>=10,'oven-fell':(f,p)=>p.deaths>=10&&f.watch.completed>=10,
  'oven-pillow':(f,p,s)=>s.hens>=150,'oven-duvet':(f,p,s)=>s.hens>=1000
 };
 // Added up over many watches, so passing the mark again means nothing.
 const COUNTED=new Set(['oven-pillow','oven-duvet']);
 const done=(save,id)=>!!obj(save.results)[id]?.spoons?.[0],CHAPTERS=['banquet','puddings','guard','bridge','stirling','steve','rind'];
 const STORY={
  'story-back':v=>done(v,'banquet'),'story-acting':v=>v.bran==='staged','story-bun':v=>v.sharedBun===true,'story-whisk':v=>v.whisk==='joined',
  'story-horse':v=>done(v,'steve'),'story-sit':v=>CHAPTERS.every(id=>done(v,id)),
  'story-third':v=>Object.values(obj(v.results)).some(r=>r?.spoons?.[0]&&r.attempts>=3),
  'story-spoons':v=>Object.values(obj(v.results)).reduce((n,r)=>n+list(r?.spoons).filter(x=>x===true).length,0)>=12
 };
 const RULES={...ARENA,...HORDE,...STORY};

 // Put the new ones in the book, rarest first: one a round, so each gets its moment, and a second only if
 // it is so rare that it might not come again. The rest are not lost. They happen again.
 function paste(s,ready,all=false){
  const fresh=[];for(const r of ready)if(s.got[r.id])s.got[r.id].n=whole(s.got[r.id].n+1);
  for(const r of ready.filter(r=>!s.got[r.id]).sort((a,b)=>byId[a.id].odds-byId[b.id].odds||a.id.localeCompare(b.id)).filter((r,i)=>all||!i||i<2&&byId[r.id].odds<RARE)){s.got[r.id]={n:1,by:text(r.by,14)};s.fresh.push(r.id);fresh.push({...byId[r.id],by:s.got[r.id].by})}
  return fresh;
 }
 const count=(s,page)=>STICKERS.filter(x=>x.page===page&&s.got[x.id]).length;
 // Clothes that are due and not yet in the wardrobe. Once kept, always kept.
 function settle(s,coins){
  const due=[];for(const p of PAGES)for(const [at,id] of p.prizes)if(count(s,p.id)>=at)due.push(id);
  for(const [id,at] of SHELF)if(coins>=at)due.push(id);
  const fresh=due.filter(id=>!s.kept.includes(id));s.kept.push(...fresh);return fresh.map(look);
 }
 const look=id=>({id,kind:LOOKS[id][0],value:LOOKS[id][1],name:LOOKS[id][2]});
 const nothing=s=>({state:s,applied:false,stickers:[],looks:[]});
 const known=(s,id)=>typeof id!=='string'||!id||id.length>100||s.seen.includes(id);
 function round(raw,f,coins=0){
  const s=normalize(raw);if(known(s,f?.id)||!list(f.mine).length)return nothing(s);
  s.seen.push(f.id);const horde=f.kind==='horde',rules=horde?HORDE:ARENA,ready=[];f={others:0,...f,deeds:list(f.deeds)};
  if(horde)s.hens=whole(s.hens+f.mine.reduce((n,p)=>n+whole(p.hens),0));
  for(const [id,ok] of Object.entries(rules)){if(COUNTED.has(id)&&s.got[id])continue;const p=f.mine.find(p=>ok(f,p,s));if(p)ready.push({id,by:f.mine.length>1?p.name:''})}
  if(!horde&&f.level&&byId['sofa-level'])ready.push({id:'sofa-level'});
  return {state:s,applied:true,stickers:paste(s,ready),looks:settle(s,coins)};
 }
 // Hens go in at every break of a watch, so one that changes hands or is never finished still counts.
 const bonked=(raw,n)=>{const s=normalize(raw);s.hens=whole(s.hens+whole(n));return s};
 // One Story chapter. Works out its pay from what is new, so a replayed receipt can never pay twice.
 function pay(s,id,won,spoons){const had=three(s.story[id]);return !won?3:(had[0]?10:25)+5*[1,2].filter(i=>spoons[i]&&!had[i]).length}
 function story(raw,{id,chapter,won},save,coins=0){
  const s=normalize(raw);if(known(s,id))return {...nothing(s),coins:0};
  s.seen.push(id);const spoons=three(obj(obj(save).results)[chapter]?.spoons),due=pay(s,chapter,won===true,spoons);
  s.story[chapter]=three(s.story[chapter]).map((x,i)=>x||spoons[i]);
  return {state:s,applied:true,coins:due,stickers:paste(s,tales(save).filter(r=>!s.got[r.id])),looks:settle(s,coins+due)};
 }
 const tales=save=>Object.keys(STORY).filter(id=>STORY[id](obj(save))).map(id=>({id}));
 // Coins can also arrive another way: a Horde result saved late, or a save from before the shelf. What they bought is still yours.
 function claim(raw,coins=0){const s=normalize(raw),looks=settle(s,coins);return {...nothing(s),applied:!!looks.length,looks}}
 // The first time this book is opened on an old save: Story is remembered, coins already earned buy what they can, and nothing is paid twice.
 // A backup brought home is an old save too, so it asks again.
 function catchUp(raw,save,coins=0,again=false){
  const s=normalize(raw);if(s.caught&&!again)return claim(s,coins);
  s.caught=true;for(const [k,r] of Object.entries(obj(obj(save).results)))s.story[k]=three(s.story[k]).map((x,i)=>x||three(r?.spoons)[i]);
  const stickers=paste(s,tales(save).filter(r=>!s.got[r.id]),true),looks=settle(s,coins);
  s.found=[s.found[0]+stickers.length,s.found[1]+looks.length];return {state:s,applied:true,stickers,looks};
 }

 // null: not one of ours, so the page's own rules decide.
 const owns=(s,kind,value)=>{const id=byValue[kind+':'+value];return id?s.kept.includes(id):null};
 const name=(kind,value)=>{const id=byValue[kind+':'+value];return id?LOOKS[id][2]:''};
 function how(kind,value,coins=0){
  const id=byValue[kind+':'+value];if(!id)return '';const step=SHELF.find(x=>x[0]===id);
  if(step)return plural(Math.max(1,step[1]-coins),'more Custard Coin');
  const p=PAGES.find(p=>p.prizes.some(x=>x[1]===id));return 'any '+p.prizes.find(x=>x[1]===id)[0]+' stickers on '+p.name;
 }
 const plural=(n,one)=>n.toLocaleString('en-GB')+' '+one+(n===1?'':'s');
 // dry: the old coin prizes are all yours already, however few coins it took.
 const open=(coins,dry)=>coins>=TRACK_END||dry===true;
 const next=(coins,dry)=>{const i=SHELF.findIndex(x=>coins<x[1]);if(i<0||!open(coins,dry))return null;const from=i?SHELF[i-1][1]:DRY,need=SHELF[i][1]-from;return {...look(SHELF[i][0]),left:SHELF[i][1]-coins,now:Math.max(0,coins-from),need}};
 const buns=coins=>Math.max(0,Math.floor((coins-SHELF.at(-1)[1])/BUN));
 // The things closest to happening, nearest first.
 function nearest(s,coins=0,most=3,dry=false){
  const rows=[];
  for(const p of PAGES){const n=count(s,p.id),prize=p.prizes.find(x=>n<x[0]);if(prize){const left=prize[0]-n;rows.push({page:p.id,now:n,need:prize[0],look:look(prize[1]),say:plural(left,'more sticker')+' on '+p.name+': '+LOOKS[prize[1]][2]})}}
  const step=next(coins,dry);if(step)rows.push({now:step.now,need:step.need,look:look(step.id),say:plural(step.left,'more coin')+': '+step.name});
  for(const [id,need] of [['oven-pillow',150],['oven-duvet',1000]])if(s.hens&&!s.got[id]){rows.push({page:'oven',id,now:Math.min(s.hens,need),need,say:byId[id].name+': '+s.hens.toLocaleString('en-GB')+' of '+need.toLocaleString('en-GB')+' hens'});break}
  return rows.sort((a,b)=>b.now/b.need-a.now/a.need).slice(0,most);
 }
 const looked=raw=>{const s=normalize(raw);s.fresh=[];s.found=[0,0];return s};
 // Story pays through the same purse as everything else, without counting as a match.
 function tip(progress,raw,id,coins){const r=progress.apply(raw,id,[{id:0,mode:'ffa',won:false,coins}]);if(r.applied)r.progress.matches--;return r}
 return {KEY,PAGES,STICKERS,LOOKS,SHELF,RULES,TRACK_END,BUN,byId,normalize,read,write,keep,merge,round,bonked,story,claim,catchUp,owns,open,how,name,next,buns,nearest,count,look,looked,tip};
});
