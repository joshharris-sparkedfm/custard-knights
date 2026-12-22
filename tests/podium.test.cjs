const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),P=require('../game/podium.js');
const page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replaceAll('\r','');
const knight=(name,score=0,o={})=>({name,score,deaths:0,...o}),names=list=>list.map(m=>m.e.name+(m.won?'*':'')).join(' ');
const slice=(from,to)=>{const i=page.indexOf(from),j=page.indexOf(to,i);a.ok(i>=0&&j>i,from);return page.slice(i,j)};

test('when you lose, the real winner is on the stage with you beside them',()=>{
 const me=knight('You',8),bot=knight('Sir Render',9);
 a.equal(names(P.cast([me],[bot])),'Sir Render* You');
 const [winner,loser]=P.places(P.cast([me],[bot]));
 a.ok(Math.abs(winner.x-400)<20,'the winner has the middle');a.ok(loser.size<winner.size*.75,'the loser is smaller');a.ok(Math.abs(loser.x-winner.x)>200,'and to one side');
});
test('a win, a draw and a menu picture still show just your own knights',()=>{
 const one=knight('P1',5),two=knight('P2',3);
 a.equal(names(P.cast([one],[one])),'P1*');a.equal(names(P.cast([one,two],[])),'P1 P2');a.equal(names(P.cast([one,two],[two,one])),'P1* P2*');
 a.deepEqual(P.places(P.cast([one],[one])),[{x:400,y:478,size:3.85}]);
});
test('on a shared screen the player who won goes in the middle, whatever their seat',()=>{
 const [p1,p2,p3]=[knight('P1',2),knight('P2',9),knight('P3',4)];
 a.equal(names(P.cast([p1,p2,p3],[p2])),'P2* P1 P3');
 // Team mates who are bots stay out of it when somebody here won.
 a.equal(names(P.cast([p1,p2],[p2,knight('Earl Grey',20)])),'P2* P1');
});
test('a winning team sends its best three, and four sulking friends leave room for one',()=>{
 const blue=[knight('Low',1),knight('Best',12),knight('Tied',7,{deaths:4}),knight('Tidy',7,{deaths:1})],here=['P1','P2','P3','P4'].map(n=>knight(n));
 a.equal(names(P.cast(here.slice(0,1),blue)),'Best* Tidy* Tied* P1');a.equal(names(P.cast(here,blue)),'Best* P1 P2 P3 P4');
});
test('everybody fits on the stage, winners always larger and always nearest the middle',()=>{
 for(let won=1;won<=4;won++)for(let lost=0;lost<=4;lost++){
  if(won+lost>5||lost&&won>3)continue;if(!lost&&won>4)continue;
  const list=[...Array(won).fill({won:true}),...Array(lost).fill({won:false})],spots=P.places(list);
  a.equal(spots.length,list.length);
  for(const s of spots){a.ok(s.x-s.size*40>=20&&s.x+s.size*40<=780,won+'/'+lost+' sideways '+s.x);a.ok(s.y-s.size*110>0,won+'/'+lost+' cloud above the top');a.ok(s.y+s.size*10<540,won+'/'+lost+' below the step '+s.y);
   // Both boots on the carpet, not out among the candles.
   for(const boot of [-13,13])a.ok(Math.hypot((s.x+boot*s.size-400)/262,(s.y-485)/84)<1,won+'/'+lost+' boot off the dais at '+s.x+','+s.y)}
  const mid=i=>Math.abs(spots[i].x-400),W=list.map((m,i)=>i).filter(i=>list[i].won),L=list.map((m,i)=>i).filter(i=>!list[i].won);
  for(const i of L)for(const j of W)a.ok(spots[i].size<spots[j].size&&mid(i)>mid(j)-1,won+'/'+lost);
 }
});
test('the sulk keeps still when motion is off, and looks up now and then when it is on',()=>{
 const at=(t,still)=>JSON.stringify(P.sulk(t,0,1,still));
 for(const t of [0,1,2.9,3.4,7])a.equal(at(t,true),at(0,true));
 const bows=[];for(let t=0;t<5.4;t+=.1)bows.push(P.sulk(t,0,1,false).bow);
 a.ok(Math.max(...bows)>.9,'head down');a.ok(Math.min(...bows)<.5,'then a look across');
 const drops=(t,still)=>{const out=[],c=new Proxy({},{get:(o,k)=>k==='ellipse'?(...v)=>out.push(v.map(n=>n.toFixed(2)).join()):k in o?o[k]:()=>{},set:(o,k,v)=>(o[k]=v,true)});P.cloud(c,0,0,1,t,still);return out.join('|')};
 a.equal(drops(1,true),drops(4.3,true));a.notEqual(drops(1,false),drops(1.4,false));
});

// Run the page's own prepareHonours with the smallest stand-ins it accepts.
function stage({ents,winners,horde=null,result=true,me=null}){
 const nodes={},node=id=>nodes[id]??={hidden:false,textContent:'',classes:new Set(),attr:{},children:[],classList:{toggle(k,on){on?nodes[id].classes.add(k):nodes[id].classes.delete(k)},remove(k){nodes[id].classes.delete(k)}},setAttribute(k,v){this.attr[k]=v},querySelector:()=>null};
 const c={$:node,G:{ents,winners,horde,mode:'ffa',map:{name:'Castle Courtyard'}},isMine:e=>me===null?!!e.human:e.id===me,youLabel:e=>me===null&&ents.filter(x=>x.human).length>1?'P'+e.human:'YOU',
  MODES:{ffa:{name:'Free-for-all',desc:''}},LIVES_MODES:new Set(),CKHorde:{RECIPES:[],spice:()=>({name:'Hot'})},watchMark:()=>0,standings(){},practice:null,performance:{now:()=>0},drawHonours(){},CKPodium:P,mkKnight:o=>o,honoursCast:[],honoursStart:0,honoursFrame:0};
 vm.createContext(c);vm.runInContext(slice('function prepareHonours(','\nfunction drawBakehouse'),c);c.prepareHonours(result);
 return {cast:c.honoursCast,lit:nodes[result?'end':'pause'].classes.has('lit'),label:nodes[result?'endCast':'pauseCast'].attr['aria-label']};
}
const ent=(id,name,human=0)=>({id,name,human,score:0,deaths:0,kit:{}});
test('the page puts the winner on the stage and only lights it for a win at this screen',()=>{
 const ents=[ent(0,'You',1),ent(1,'Sir Render')],lost=stage({ents,winners:[ents[1]]}),won=stage({ents,winners:[ents[0]]});
 a.equal(lost.lit,false);a.deepEqual(lost.cast.map(k=>[k.honour,!!k.sulk,k.tag,k.seat]),[[true,false,'',0],[false,true,'YOU',1]]);a.match(lost.label,/Sir Render on the winner.s step\. You sulking/);
 a.equal(won.lit,true);a.deepEqual(won.cast.map(k=>[k.honour,!!k.sulk,k.tag]),[[true,false,'']]);a.equal(won.label,'Your knights');
});
test('online, the guest looks for their own knight and not for a human',()=>{
 const ents=[ent(0,'Host',1),ent(1,'Bot'),ent(2,'Guest',2)],lost=stage({ents,winners:[ents[0]],me:2}),won=stage({ents,winners:[ents[2]],me:2});
 a.equal(lost.lit,false);a.deepEqual(lost.cast.map(k=>[!!k.sulk,k.tag]),[[false,''],[true,'YOU']]);a.match(lost.label,/^Host on/);
 a.equal(won.lit,true);a.equal(won.cast.length,1);
});
test('the pause menu and the Horde never bring in a stranger',()=>{
 const ents=[ent(0,'You',1),ent(1,'Bot')],horde={phase:'fight',wave:3,completed:2,kills:4,builds:1,oven:{hp:3,max:9},picks:{},spice:0};
 a.equal(stage({ents,winners:[ents[1]],result:false}).cast.length,1);
 const cold=stage({ents,winners:[],horde});a.equal(cold.lit,false);a.equal(cold.cast.length,1);a.ok(!cold.cast[0].sulk);
});
test('a costume chosen on the results dresses your knight, never the winner',()=>{
 a.match(slice("if(panel.id==='endPrizes')adapters.onChange","CKCollectionUI.reward("),/honoursCast\.find\(k=>k\.seat===1\)/);
});
test('a sofa split across both teams is told whose knight won, to match the picture',()=>{
 const [p1,p2,p3]=['Player 1','Player 2','Player 3'].map(n=>knight(n)),bot=knight('Sir Prize');
 a.equal(P.sides([p1,p2],[p2,bot]),' Player 2 takes the pie.');a.equal(P.sides([p1,p2,p3],[p1,p3]),' Player 1 and Player 3 take the pie.');
 a.equal(P.sides([p1,p2],[p1,p2,bot]),' Your side takes the pie.');a.equal(P.sides([p1],[bot]),' Not your side this time.');a.equal(P.sides([p1,p2],[]),'');
 // Whoever the words name is whoever stands on the step.
 for(const won of [[p2,bot],[p1,p3],[p1]]){const step=P.cast([p1,p2,p3],won).filter(m=>m.won).map(m=>m.e.name);for(const n of step)a.ok(P.sides([p1,p2,p3],won).includes(n));}
 const line=page.split('\n').find(l=>l.startsWith(' if(isTeams(m)){ let rs=0,bs=0;')&&l.includes('sub='));
 const say=(ents,m='teams')=>{const c={isTeams:()=>true,m,G:{ents,winners:ents.filter(e=>e.team==='red'),map:{name:'Frosty Keep'}},isMine:e=>!!e.human,CKPodium:P,CKLedger:require('../game/ledger.js'),title:'',sub:''};vm.createContext(c);vm.runInContext(line+'\nelse 0;',c);return c.sub};
 a.equal(say([{...p1,human:1,team:'blue',score:0},{...p2,human:2,team:'red',score:2}]),'Red 2, Blue 0 KOs on Frosty Keep. Player 2 takes the pie.');
 a.equal(say([{...p1,human:1,team:'blue',score:1},{...bot,team:'red',score:2}]),'Red 2, Blue 1 KO on Frosty Keep. Not your side this time.');
 a.equal(say([{...p1,human:1,team:'blue',score:1},{...bot,team:'red',score:2}],'heist'),'Red 2, Blue 1 pie on Frosty Keep. Not your side this time.');
});
test('two people on one sofa are told who won by name',()=>{
 const code=slice(' const solo=G.ents','if(LIVES_MODES.has(m)) title=');
 a.match(code,/G\.ents\.filter\(isMine\)\.length<2/);
 const title=(humans)=>{const w={name:'Player 2',human:2},c={w,G:{ents:[w,...Array(humans-1).fill({human:1})]},isMine:e=>!!e.human};vm.createContext(c);
  vm.runInContext(code.split('\n')[0]+"\nvar title="+code.match(/title=(yours[^;]+);/)[1],c);return c.title};
 a.equal(title(1),'You win!');a.equal(title(2),'Player 2 wins!');
});
test('the line under the headline counts one KO and says who it means',()=>{
 const from=page.indexOf('const n=CKLedger.plural,who='),line=page.slice(from,page.indexOf('\n',from)).replace(/ \}$/,'');a.ok(from>0);
 const say=(m,me,solo=true)=>new Function('CKLedger','LIVES_MODES','sorted','me','m','G','solo','let sub;'+line+';return sub')(require('../game/ledger.js'),new Set(['lks','hotpie']),[{},me],me,m,{map:{name:'Frosty Keep'}},solo);
 a.equal(say('ffa',{score:1}),'You finished #2 with 1 KO on Frosty Keep.');a.equal(say('ffa',{score:2}),'You finished #2 with 2 KOs on Frosty Keep.');
 a.equal(say('lks',{score:1}),'You finished #2 with 1 KO.');a.equal(say('kotp',{score:1}),'You finished #2 with 1 point on the pie.');
 a.equal(say('race',{laps:1}),'You finished #2, 1 lap done.');a.equal(say('race',{laps:0}),'You finished #2, 0 laps done.');
 a.equal(say('ffa',{score:0,name:'Player 1'},false),'Player 1 finished #2 with 0 KOs on Frosty Keep.','a sofa has more than one You');
});
