// The new hens. Facts and the seeded line-up only: no page, no clock, no dice.
// What each of them does on the floor lives in game/foe-acts.js.
(function(root){
'use strict';
// base: the ordinary bird she borrows her Long Night toughness and her weight from.
// cost: what she takes out of a wave's allowance. mind: how many extra hens a helper thinks she is worth.
// most: how many in one wave. gentle: may turn up on Mild. not: kitchens she never visits.
// shell: nobody feeds an egg, so the menus that pad her base bird do not pad her. See bird() in horde.js.
const FOES=Object.freeze({
 balloon:{name:'Balloon hen',article:'a balloon hen',base:'hen',hp:1,speed:58,r:16,cost:2,mind:1,most:4,tier:1,gentle:true,not:['hightea'],tip:'Walls are no use. Pop her over her friends.'},
 thief:{name:'Pie thief',article:'a pie thief',base:'runner',hp:2,speed:176,r:16,cost:2,mind:1,most:3,tier:1,gentle:true,tip:'Bonk her and she drops the lot.'},
 piper:{name:'Piper',article:'a piper',base:'hen',hp:2,speed:64,r:17,cost:3,mind:2,most:2,tier:1,gentle:true,tip:'Her tune makes them quick. Bonk the bag.'},
 egg:{name:'Big egg',article:'a big egg',base:'heavy',hp:4,speed:150,r:21,cost:2,mind:2,most:3,tier:1,gentle:true,shell:true,tip:'Block + Swing boots it back down the lane.'},
 overbaked:{name:'Overbaked hen',article:'an overbaked hen',base:'hen',hp:1,speed:88,r:18,cost:3,mind:2,most:4,tier:2,tip:'Goes bang. Block + Swing boots her back.'},
 goose:{name:'Goose',article:'a goose',base:'heavy',hp:4,speed:56,r:25,cost:4,mind:3,most:2,tier:2,tip:'Hit her while she breathes in.'}
});
const KINDS=Object.keys(FOES);
// debut: the first free wave from each of these brings somebody new, on her own. pick: which table she is drawn from.
// share: how much of the flock may be new hens, in cost points for each bird.
const BILL=Object.freeze([
 Object.freeze({debut:[4,8,12],pick:[1,1,1],share:.24,kinds:1,copies:1}),
 Object.freeze({debut:[3,7,9,12],pick:[1,2,1,1],share:.42,kinds:2,copies:2}),
 Object.freeze({debut:[2,4,7,9,12],pick:[1,2,1,2,1],share:.70,kinds:3,copies:2})
]);
// A first ever watch on Hot or Extra hot meets two, and Mild meets nobody.
const FIRST=Object.freeze([null,Object.freeze({8:'egg',12:'thief'}),Object.freeze({8:'egg',12:'thief'})]);
// Which of them suit a themed wave. Only the ones this crew has met.
const SUITS=Object.freeze({stampede:['thief'],iron:['overbaked'],feathers:['balloon','egg'],march:['piper','goose']});
const deal=(seed,n)=>{let x=(seed^Math.imul(n+1,0x9e3779b1))>>>0;x=Math.imul(x^x>>>16,0x45d9f3b)>>>0;return (x^x>>>15)>>>0};
const shuffled=(list,seed)=>list.map((k,i)=>[deal(seed,i),i,k]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(r=>r[2]);
const LAST=15,THEME=Object.freeze({skittles:'egg'});
const can=(k,spice,kitchen)=>(spice>0||!!FOES[k].gentle)&&!FOES[k].not?.includes(kitchen||'bakehouse');
// Who turns up for the first time tonight: {wave: who}. Fixed for the whole run by the run's own menu seed.
// busy(n) is true for a wave that already has something to teach: a theme or a hen trick.
// taken lists anyone a themed wave brings by the dozen: that wave is her introduction, so she needs no other.
function newcomers(seed,spice,busy,taken=[],kitchen){
 if(seed==null)return FIRST[spice]||{};
 const bill=BILL[spice]||BILL[0],out={};
 const table=[1,2].map(t=>shuffled(KINDS.filter(k=>FOES[k].tier===t&&can(k,spice,kitchen)&&!taken.includes(k)),seed^0x9067+t));
 bill.debut.forEach((from,i)=>{
  let n=from;while(n<LAST&&(n%5===0||out[n]||busy(n)))n++;
  if(n>=LAST)return;
  const who=table[bill.pick[i]-1].shift()||table[0].shift()||table[1].shift();
  if(who)out[n]=who;
 });
 return out;
}
// {order: who} for one wave. plain(order) says what would have hatched there anyway.
function fill({seed,wave,spice,total,mood,kinds,debut,boss,plain}){
 const out={},bill=BILL[spice]||BILL[0],night=wave>LAST,salt=(seed^Math.imul(wave,0x2545f491))>>>0;
 const put=(who,at)=>{for(let d=0;d<total;d++)for(const o of [at+d,at-d])if(o>=0&&o<total&&!out[o]&&plain(o)==='hen'){out[o]=who;return true}return false};
 if(THEME[mood]){for(let o=1;o<total;o+=6)if(plain(o)!=='bundle')out[o]=THEME[mood];return out}
 // How many points this wave can afford. A boss or a theme brings plenty of its own.
 let left=Math.floor(total*(night?Math.min(.7,.45+.01*(wave-LAST)):bill.share)*(debut||boss||mood&&!night?.5:1)),from=0;
 if(debut){ // On her own first, with room to look at her, then a friend. The ones they already know keep to the second half.
  put(debut,2);for(let i=1;i<bill.copies;i++)put(debut,Math.round(total*.45));
  from=.55;
 }
 let pool=shuffled(kinds,salt).slice(0,night?3:wave<11?bill.kinds:Math.min(3,bill.kinds+1));
 if(mood){const own=kinds.filter(k=>SUITS[mood]?.includes(k));pool=night?[...new Set([...own,...pool])].slice(0,3):own}
 const list=[],had={};
 for(let go=true;go;){go=false;for(const k of pool){const f=FOES[k];if(f.cost<=left&&(had[k]||0)<f.most*(night?1+Math.floor((wave-LAST)/12):1)){had[k]=(had[k]||0)+1;left-=f.cost;list.push(k);go=true}}}
 list.forEach((k,i)=>put(k,Math.round((from+(1-from)*(i+.5)/list.length)*total+deal(salt,40+i)%3-1)));
 return out;
}
const api={FOES,KINDS,BILL,FIRST,SUITS,THEME,can,newcomers,fill,deal};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CKFoes=api;
})(globalThis);
