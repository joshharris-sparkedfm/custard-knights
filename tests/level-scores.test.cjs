'use strict';
// The shipped final whistle, fed finished matches. Title, line, board, stage and evening count must all agree.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../game/sofa-tally.js');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r',''),lines=source.split('\n');
const part=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);assert.ok(a>=0&&b>a,'missing '+from+' to '+to);return source.slice(a,b);};
const fn=name=>lines.find(l=>l.startsWith('function '+name+'('));
function node(id=''){
 const lit=new Set(),kids=[];let html='';
 return {id,hidden:true,textContent:'',children:kids,lit,style:{},focus(){},querySelector:()=>null,querySelectorAll:()=>[],setAttribute(){},appendChild:k=>kids.push(k),
  classList:{add:k=>lit.add(k),remove:k=>lit.delete(k),contains:k=>lit.has(k),toggle:(k,on)=>on?lit.add(k):lit.delete(k)},
  set innerHTML(v){html=v;kids.length=0;for(const m of v.matchAll(/<span[^>]*>([^<]*)<\/span>/g))kids.push({textContent:m[1]});},get innerHTML(){return html;}};
}
function whistle(mode,knights,extra={}){
 const all=new Map(),$=id=>all.get(id)||all.set(id,node(id)).get(id),none=()=>{},plates=[],px=new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true}),events=[],music=[];
 const G={mode,over:false,log:[],deeds:[],roundId:'r',map:{name:'Custard Bog'},ents:knights.map((k,id)=>({id,human:0,name:'Bot '+id,score:0,deaths:0,lives:3,kit:{},r:14,...k})),...extra.G};
 G.small=G.ents.length<8;for(const id of ['endCast','pauseCast'])Object.assign($(id),{width:800,height:640,getContext:()=>px});
 const c={findsUI:{round(){}},CKCollectionArt:{bend(){},calm:()=>false,act(){}},$,G,calmCard(){},CKCookbook:{list(){}},CKSofaTally:T,CKPodium:require('../game/podium.js'),sulkCloud:{},CKTournamentArt:{marker(){}},youLabel:e=>'P'+e.human,NET:{role:null},SCREENS:[],SET:{},CUP:null,PROG:{},practice:null,sfxMixer:null,KV:1,ctx:null,onlineRecovery:{stopWatch:none},heraldStage:{rest:none},menuFocus:new Set(),location:{search:'?qa'},performance:{now:()=>5000},
  document:{createElement:()=>node()},queueMicrotask:none,isMine:e=>!!e.human&&!e.netId,isTeams:m=>['teams','heist','flags'].includes(m),mkKnight:k=>({r:14,...k}),stageNames:(_,cast,at,y)=>plates.push([Array.from(cast,p=>p.plate).join(),at.length,y]),
  MODES:{[mode]:{name:mode}},CKProgress:{apply:()=>({applied:false})},productEvent:(n,d)=>events.push(d.result),cueMusic:m=>music.push(m),heraldResult(){},quietHall:()=>true,liveCast:()=>false,...extra.c};
 for(const name of ['clearArenaInput','endRareEvent','clearBanner','showTouch','broadcast','othersFirst','grantMatch','writeLedger','showBonk','finishCupRound','showCollectionReward','standings','focusScreen','carpetShadow','drawKnight'])c[name]=none;
 vm.createContext(c);
 vm.runInContext(lines.filter(l=>/^const (some|raceRank|LIVES_MODES)=/.test(l)).join('\n')+'\nvar honoursCast=[],honoursStart=0,honoursFrame=-1;'+fn('sofa')+part('let sofaTally=null;','// Titles are handed out').replace('let ','var ')+
  part('function finalResults(','function grantMatch(')+part('function endMatch(','\n// Wave 15 is a full win')+';var offerNight=()=>{};'+part('function prepareHonours(','function drawBakehouse(')+part('function drawHonours(','function drawCollectionPodiums('),c);
 if(extra.tally)c.sofaTally=extra.tally;
 c.endMatch();
 return {c,title:$('endTitle').textContent,sub:$('endSub').textContent,line:$('sofaLine').hidden?null:$('sofaLine').textContent,board:$('board').children.map(li=>li.children[0].textContent+' '+li.children[2].textContent),
  winners:Array.from(G.winners,e=>e.name),why:$('endSub').lit.has('why'),lit:$('end').lit.has('lit'),cheering:Array.from(c.honoursCast).filter(k=>k.honour).map(k=>k.plate),plates,result:events[0],music:music[0],pay:Array.from(c.finalResults(G.ents.slice().sort(vm.runInContext('finalOrder',c)(mode))),r=>r.coins),tally:c.sofaTally};
}
const amy={human:1,name:'Player 1'},ben={human:2,name:'Player 2'};
test('level on everything is a draw everywhere, and nobody gets a win',()=>{
 const r=whistle('ffa',[{...amy,score:4,deaths:4},{...ben,score:4,deaths:4}]);
 assert.equal(r.title,'It’s a draw!');assert.equal(r.sub,'Player 1 and Player 2 are level on everything. Rematch?');
 assert.deepEqual(r.board,['1 Player 1','1 Player 2']);assert.deepEqual(r.winners,[]);assert.equal(r.result,'draw');
 assert.match(r.line,/^One draw tonight and nobody ahead\./);assert.deepEqual(r.tally.wins,{});assert.equal(r.tally.draws,1);
 assert.equal(r.lit,true,'a draw between friends is still a party');assert.deepEqual(r.cheering,['Player 1','Player 2']);assert.equal(r.music,'victory');
 assert.equal(r.pay[0],r.pay[1],'both are paid the same');
});
test('a level score split by knockouts says so, and every part names the same winner',()=>{
 const r=whistle('ffa',[{...amy,score:4,deaths:5},{...ben,score:4,deaths:2}]);
 assert.equal(r.title,'Player 2 wins!');assert.equal(r.sub,'Player 2 rules the sofa. Level with Player 1 on 4 KOs, but bonked less.');
 assert.deepEqual(r.board,['1 Player 2','2 Player 1']);assert.deepEqual(r.winners,['Player 2']);assert.deepEqual(r.cheering,['Player 2']);assert.match(r.line,/^Wins tonight: one for Player 2\./);
 assert.equal(whistle('ffa',[{...amy,score:1,deaths:0},{...ben,score:1,deaths:2}]).sub,'Player 1 rules the sofa. Level with Player 2 on 1 KO, but bonked less.');
 assert.equal(whistle('kotp',[{...amy,score:23,deaths:1},{...ben,score:23,deaths:2}]).sub,'Player 1 rules the sofa. Level with Player 2 on 23 points, but bonked less.');
 assert.equal(whistle('ffa',[{...amy,score:5,deaths:9},{...ben,score:4,deaths:2}]).sub,'Player 1 rules the sofa.','a plain win needs no reason');
 assert.equal(r.why,true);assert.equal(whistle('ffa',[{...amy,score:4,deaths:4},{...ben,score:4,deaths:4}]).why,true);assert.equal(whistle('ffa',[{...amy,score:5,deaths:9},{...ben,score:4,deaths:2}]).why,false);
 assert.equal(source.match(/\.tag:not\(\.why\)/g)?.length,2,'a phone hides this line only when it explains nothing');
});
test('Last Knight Standing: lives, then KOs, then times bonked',()=>{
 const run=(a,b)=>whistle('lks',[{...amy,...a},{...ben,...b}]);
 assert.equal(run({lives:2,score:1,deaths:1},{lives:2,score:1,deaths:1}).title,'It’s a draw!');
 const more=run({lives:2,score:1,deaths:1},{lives:2,score:3,deaths:1});
 assert.equal(more.title,'Player 2 wins!','nobody is the last one standing while two still stand');assert.equal(more.sub,'Player 2 rules the sofa. Level with Player 1 on 2 lives, but 3 KOs to 1.');
 const last=run({lives:1,score:0,deaths:2},{lives:0,chick:true,score:2,deaths:3});assert.equal(last.title,'Player 1 is the last knight standing!');assert.equal(last.sub,'Player 1 rules the sofa.');
});
test('bots never share a draw with people, except in a duel',()=>{
 const crowd=whistle('ffa',[{score:4,deaths:4},{...amy,score:4,deaths:4},{...ben,score:1},{score:0}]);
 assert.equal(crowd.title,'Player 1 wins!');assert.deepEqual(crowd.board.slice(0,2),['1 Player 1','2 Bot 0']);assert.match(crowd.line,/^Wins tonight: one for Player 1\./);
 const both=whistle('ffa',[{score:4,deaths:4},{...amy,score:4,deaths:4},{...ben,score:4,deaths:4}]);assert.equal(both.title,'It’s a draw!');assert.deepEqual(both.board,['1 Player 1','1 Player 2','3 Bot 0']);
 const duel=whistle('lks',[{human:1,name:'You'},{name:'Sir Loin'}],{G:{duel:true}});assert.equal(duel.title,'It’s a draw!');assert.equal(duel.sub,'You and Sir Loin are level on everything. Rematch?');assert.equal(duel.line,null);assert.equal(duel.lit,true);
 const bots=whistle('ffa',[{...amy,score:1},{score:4},{score:4}]);assert.equal(bots.title,'Bot 1 wins!','two bots level is not worth a rematch');
});
test('behind a bot, the best on the sofa is named with a reason, or both are when level',()=>{
 const level=whistle('ffa',[{...amy,score:3,deaths:1},{...ben,score:3,deaths:1},{score:6}]);assert.equal(level.title,'Bot 2 wins!');assert.equal(level.sub,'Best on the sofa: Player 1 and Player 2, level in 2nd.');assert.doesNotMatch(level.line,/Wins tonight|draw/);
 assert.equal(whistle('ffa',[{...amy,score:3,deaths:4},{...ben,score:3,deaths:1},{score:6}]).sub,'Best on the sofa: Player 2 in 2nd. Level with Player 1 on 3 KOs, but bonked less.');
});
test('two people level behind a bot have the same number, and the next one counts on from there',()=>{
 const r=whistle('ffa',[{...amy,score:3,deaths:1},{...ben,score:3,deaths:1},{score:9},{score:8},{score:1}]);
 assert.equal(r.sub,'Best on the sofa: Player 1 and Player 2, level in 3rd.');assert.deepEqual(r.board,['1 Bot 2','2 Bot 3','3 Player 1','3 Player 2','5 Bot 4']);assert.equal(r.pay[0],r.pay[1],'and both are paid the same');
 const low=whistle('ffa',[{...amy,score:5},{...ben,score:2},{human:3,name:'Cat',score:2}]);assert.deepEqual(low.board,['1 Player 1','2 Player 2','2 Cat']);
 const away=whistle('ffa',[{...amy,score:3},{human:2,name:'Far',netId:'x',score:3},{score:9}]);assert.match(away.sub,/^You finished #2 /);assert.deepEqual(away.board,['1 Bot 2','2 Player 1','2 Far']);
 const far=whistle('ffa',[{human:1,name:'Far',netId:'x',score:3},{human:2,name:'You',score:3},{score:9}]);assert.match(far.sub,/^You finished #2 /,'the line and the list agree on both screens');assert.deepEqual(far.board,['1 Bot 2','2 Far','2 You']);
 const race=whistle('race',[{...amy,finished:20,laps:4},{...ben,finished:20,laps:4}]);assert.deepEqual(race.board,['1 Player 1','2 Player 2'],'a race always has a first over the line');
});
test('in Hot Pie whoever was out last is ahead, on the line, the stage and the list, as in the Cup',()=>{
 const out=(k,outAt,o={})=>({...k,chick:true,lives:0,deaths:3,outAt,...o});
 const bot=whistle('hotpie',[out(amy,20),out(ben,50),{lives:2}]);assert.equal(bot.title,'Bot 2 survived the hot pie!');
 assert.equal(bot.sub,'Best on the sofa: Player 2 in 2nd. Lasted longer than Player 1.');assert.deepEqual(bot.board,['1 Bot 2','2 Player 2','3 Player 1']);
 // Nobody survived: only the two caught in the last bang share the win.
 const bang=whistle('hotpie',[out(amy,20,{score:3}),out(ben,50),out({human:3,name:'Cat'},50)]);
 assert.equal(bang.title,'It’s a draw!');assert.equal(bang.sub,'Player 2 and Cat are level on everything. Rematch?');assert.deepEqual(bang.board,['1 Player 2','1 Cat','3 Player 1']);assert.deepEqual(bang.cheering,['Player 2','Cat']);
 const last=whistle('hotpie',[out(amy,50),out(ben,20)]);assert.equal(last.sub,'Player 1 rules the sofa. Lasted longer than Player 2.');assert.deepEqual(last.winners,['Player 1']);
 const kos=whistle('hotpie',[out(amy,50),out(ben,50,{score:2}),{lives:1}]);assert.equal(kos.sub,'Best on the sofa: Player 2 in 2nd. Out like Player 1, but 2 KOs to 0.');
 // Last Knight Standing still goes by KOs, however long anyone lasted.
 assert.deepEqual(whistle('lks',[out(amy,50),out(ben,20,{score:2}),{lives:1}]).board,['1 Bot 2','2 Player 2','3 Player 1']);
 // The same finish gets the same places in a Cup.
 const Cup=require('../game/cup.js'),four=[out(amy,20,{score:3}),out(ben,50),out({human:3,name:'Cat'},50,{score:1}),{human:4,name:'Dot',lives:1}],cup=Cup.create('c',four.map(e=>({key:e.name,name:e.name})));
 cup.round=2;Cup.finish(cup,'r',four.map(e=>({...e,key:e.name,out:e.outAt})));assert.deepEqual(whistle('hotpie',four).board,cup.history[0].points.map(p=>p.place+' '+p.key));
});
test('online, everybody is told who was out last',()=>{
 const sent=source.match(/G\.mode==='hotpie'&&G\.hot\?(\{hot:.*?:0\)\})/)[1],host={G:{hot:{holder:null,t:1,max:2},ents:[{chick:true,outAt:20.004},{chick:true,outAt:50.126},{outAt:0}]},r1:v=>v};
 const md=JSON.parse(JSON.stringify(vm.runInNewContext('('+sent+')',host))),guest={s:{md},G:{hot:{},ents:[{},{},{}]}};
 vm.runInNewContext(lines.find(l=>l.startsWith(' if(s.md&&s.md.hot&&G.hot)')),guest);assert.deepEqual(guest.G.ents.map(e=>e.outAt),[20,50.13,0]);
});
test('a race goes to whoever got further, and a dead heat between teams is one draw',()=>{
 assert.equal(whistle('race',[{...amy,laps:2,cp:1},{...ben,laps:2,cp:3}]).title,'Player 2 wins the race!');
 assert.equal(whistle('race',[{...amy,laps:2,cp:3},{...ben,laps:2,cp:3}]).title,'It’s a draw!');
 const heat=whistle('teams',[{...amy,team:'red',score:3},{...ben,team:'blue',score:3}]);assert.equal(heat.title,'Dead heat!');assert.match(heat.line,/^One draw tonight/);
 assert.equal(heat.sub,'Red 3, Blue 3 KOs on Custard Bog. Rematch?');assert.deepEqual(heat.board,['1 Player 1','1 Player 2']);assert.equal(heat.lit,true);assert.equal(heat.cheering.length,2);assert.equal(heat.result,'draw');assert.equal(heat.pay[0],heat.pay[1]);
 const bumps=whistle('teams',[{...amy,team:'red',score:3,deaths:5},{...ben,team:'blue',score:3,deaths:3}]);assert.deepEqual(bumps.board,['1 Player 2','1 Player 1'],'one a side, a dead heat has no second place');
 const four=whistle('teams',[{...amy,team:'red',score:1},{team:'red',score:4},{...ben,team:'blue',score:2},{team:'blue',score:3}]);assert.deepEqual(four.board,['1 Bot 1','2 Bot 3','3 Player 2','4 Player 1'],'with bots about, the board still ranks each knight');assert.equal(four.cheering.length,2);
 const pals=whistle('teams',[{...amy,team:'red',score:1},{...ben,team:'red',score:2},{team:'blue',score:3},{team:'blue',score:0}]);assert.equal(pals.title,'Dead heat!');assert.equal(pals.lit,false,'friends on one side did not beat anybody');assert.doesNotMatch(pals.sub,/Rematch/);
});
test('the count carries on from match to match, and only the final whistle adds to it',()=>{
 const one=whistle('ffa',[{...amy,score:2},{...ben,score:1}]);assert.equal(one.tally.rounds,1);
 const two=whistle('ffa',[{...amy,score:2},{...ben,score:5}],{tally:one.tally});assert.equal(two.tally.rounds,2);assert.match(two.line,/^Level tonight, one win each\./);
 const three=whistle('ffa',[{...amy,score:2},{...ben,score:2}],{tally:two.tally});assert.match(three.line,/^Level tonight, one win each and one draw\./);
});
test('the people on the results stage have their names painted under them',()=>{
 const pair=whistle('ffa',[{...amy,score:2},{...ben,score:1}]);assert.deepEqual(pair.plates.map(p=>[p[0],p[1],p[2].length]),[['Player 1,Player 2',2,2]]);
 const four=whistle('ffa',[amy,ben,{human:3,name:'Cat'},{human:4,name:'Dot'}].map((k,i)=>({...k,score:i})));assert.deepEqual(four.plates.map(p=>[p[0],p[1],p[2].length]),[['Dot,Player 1,Player 2,Cat',4,4]],'the winner leads, everyone is named');
});
test('the evening line is on the Cup screen between rounds too, once each time',()=>{
 const run=(status,people)=>{
  const after=[],$=()=>({hidden:false,classList:{toggle(){}},querySelector:q=>q==='.cupLead'?{after:p=>after.push([p.className,p.textContent])}:null}),none=()=>{};
  const c={$,document:{createElement:()=>({})},CUP:{status,players:[]},sofaTally:T.record(null,{people:[{seat:1,name:'Amy'},{seat:2,name:'Ben'}],winners:[1]}),CKSofaTally:T,findsUI:{again(){}},cupLocalKeys:()=>people,cupRover:null,cupCalm:0,performance:{now:()=>0},musicCue:null,showScreen:none,cueMusic:none,cupUI:{render:none},CKCup:{winners:()=>[]},cupKey:none,honoursCast:[],G:{ents:[]},drawHonours:none,showCollectionReward:none};
  vm.createContext(c);vm.runInContext(part('function showCup(){','\nfunction syncCup('),c);c.showCup();return after;
 };
 for(const status of ['between','complete'])assert.deepEqual(run(status,['local:1','local:2']),[['sofaLine','Wins tonight: one for Amy. Nobody has bonked anybody. Suspiciously polite.']],status);
 assert.deepEqual(run('between',['local:1']),[],'nobody to compare with');
});
test('online, the reason is told from your side',()=>{
 const far=k=>({...k,netId:'far'}),me=k=>({...k,name:'You'});
 const lost=whistle('ffa',[far({...amy,score:4,deaths:1}),me({...ben,score:4,deaths:3})]);assert.equal(lost.title,'Player 1 wins!');assert.equal(lost.sub,'You finished #2 with 4 KOs on Custard Bog. Level with Player 1 on 4 KOs, but bonked more often.');
 const won=whistle('lks',[far({...amy,lives:2,score:1}),me({...ben,lives:2,score:3})]);assert.equal(won.title,'You win!');assert.match(won.sub,/ Level with Player 1 on 2 lives, but 3 KOs to 1\.$/);
 assert.match(whistle('lks',[far({...amy,lives:2,score:3}),me({...ben,lives:2,score:1})]).sub,/ Level with Player 1 on 2 lives, but 1 KO to 3\.$/);
 const tie=whistle('ffa',[far({...amy,score:4}),me({...ben,score:4})]);assert.equal(tie.sub,'You and Player 1 are level on everything. Rematch?');
});
