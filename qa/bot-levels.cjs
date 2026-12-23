'use strict';
// How hard is each difficulty? Plays whole rounds in Node, without a browser.
//   node qa/bot-levels.cjs [rounds] [levels] [players] [first seed] [key=value ...]
//   node qa/bot-levels.cjs 40 steve,hard masher,skilled 2001 mode=ffa root=../older-copy
// Players: masher, rhythm, hider, dasher, clumsy, skilled (see tests/arena-sim.cjs) or bots.
const {open,round}=require('../tests/arena-sim.cjs');
const [rounds=20,levels='easy,medium,hard,steve',players='masher,skilled,bots',first=1,...more]=process.argv.slice(2);
const {root,...options}=Object.fromEntries(more.map(x=>x.split('=')));
for(const k of ['length','knights'])if(options[k])options[k]=+options[k];
if(options.tune)options.tune=JSON.parse(options.tune);
const arena=open(root),mean=(l,f)=>l.reduce((n,x)=>n+f(x),0)/l.length;
for(const diff of levels.split(','))for(const player of players.split(',')){
 const all=Array.from({length:+rounds},(_,i)=>round(arena,{...options,seed:+first+i,diff,player:player==='bots'?null:player}));
 const line=[diff.padEnd(7),player.padEnd(8),'rounds '+all.length,'knockouts a minute '+mean(all,x=>x.perMinute).toFixed(1)];
 if(player!=='bots')line.push(`wins ${all.filter(x=>x.place===1).length}`,'place '+mean(all,x=>x.place).toFixed(2),'KOs '+mean(all,x=>x.score).toFixed(1),'deaths '+mean(all,x=>x.deaths).toFixed(1),'best rival '+mean(all,x=>x.best).toFixed(1),`${(100*mean(all,x=>x.gang)).toFixed(1)}% of the time with three on them`);
 console.log(line.join('   '));
}
