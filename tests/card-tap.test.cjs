'use strict';
// On a phone you can tap one of Mabel's cards to take it, and you never take one by accident.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.CK_SIM_ROOT||path.join(__dirname,'..');process.env.CK_ROOT??=root;
const {kitchen}=require('./pantry-kit.cjs'),{pads}=require('./phone-pads.cjs');
const page=fs.readFileSync(path.join(root,'index.html'),'utf8').replaceAll('\r','');
const cut=(from,to='\n}\n')=>{const at=page.indexOf(from);return at<0?'':page.slice(at,page.indexOf(to,at)+to.length);};
function menu(time=28){const K=kitchen({wave:3,build:true});delete K.s.picks[3];K.s.time=time;K.cards=K.H.recipes(K.s);a.equal(K.cards.length,3);return K;}
const taken=K=>JSON.stringify([K.s.picks[3],K.s.dishes,K.s.wood,K.s.message,K.s.served]);
// The real page code for a finger on the glass, over a real kitchen.
function glass(K,more={}){
 const on={},stage={getBoundingClientRect:()=>({left:16,top:8}),addEventListener:(k,f)=>on[k]=f},c={$:()=>stage,G:K.G,NET:{role:null},paused:false,INPUT:'touch',touchWanted:true,touchSeat:()=>1,visibleScreen:()=>null,watchGame:K.world.__watch,
  scale:.4675,offX:107,offY:0,stW:812,stH:374,now:5000,...more};c.performance={now:()=>c.now};vm.createContext(c);
 vm.runInContext(cut('function thumbsOn(){','}\n')+cut('const THUMB_PADS=',';\n')+cut('const tapsCards=',"tapEnd,true);\n"),c);
 const at=(x,y)=>({clientX:16+c.offX+c.scale*x,clientY:8+c.offY+c.scale*y,pointerType:'touch',pointerId:1,target:{closest:()=>null}});
 return {c,down:(x,y,e)=>on.pointerdown({...at(x,y),...e}),up:(x,y,e)=>on.pointerup({...at(x,y),type:'pointerup',...e}),
  tap(x,y,{ms=90,dx=0,...e}={}){this.down(x,y,e);c.now+=ms;this.up(x+dx/c.scale,y,e);return K.s.picks[3];}};
}
test('a tap takes a card exactly as a swing at it does',()=>{
 for(const i of [0,1,2]){
  const S=menu(),card=S.cards[i];S.at(card.x,card.y+30);S.watchSwing();const swung=taken(S);a.ok(S.s.picks[3],'the swing took it');
  const T=menu();T.at(200,600);a.equal(T.cards[i].id,card.id,'the same three cards');glass(T).tap(T.cards[i].x+40,T.cards[i].y-50);a.equal(taken(T),swung);
 }
});
test('nothing is taken by accident',()=>{
 const K=menu(),[card]=K.cards,{x,y}=card,g=glass(K),none=(what,...tap)=>a.equal(g.tap(...tap),undefined,what);
 none('beside the cards',x,y+190);none('a long press',x,y,{ms:600});none('a slide',x,y,{dx:40});none('a mouse',x,y,{pointerType:'mouse'});
 none('a button',x,y,{target:{closest:()=>({})}});
 g.down(x,y);g.c.now+=80;g.up(K.cards[1].x,K.cards[1].y);a.equal(K.s.picks[3],undefined,'down on one and up on another');
 g.down(x,y,{pointerId:1});g.up(x,y,{pointerId:2});a.equal(K.s.picks[3],undefined,'somebody else’s finger');
 for(const [k,v] of [['paused',true],['visibleScreen',()=>({})],['INPUT','pad'],['touchSeat',()=>0]]){const was=g.c[k];g.c[k]=v;none(k,x,y);g.c[k]=was;}
 K.me.dead=true;none('knocked out',x,y);K.me.dead=false;K.s.phase='attack';none('in a fight',x,y);K.s.phase='build';
 a.ok(g.tap(x,y),'and then a real tap works');
});
test('a card cannot be tapped in the first moments, or by a finger that was already down',()=>{
 const K=menu(30),[card]=K.cards,g=glass(K);
 for(const t of [30,29.7,29.41]){K.s.time=t;a.equal(g.tap(card.x,card.y),undefined,(30-t).toFixed(2)+' s in');}
 g.down(card.x,card.y);K.s.time=28.9;g.c.now+=100;g.up(card.x,card.y);a.equal(K.s.picks[3],undefined,'down before they had landed');
 a.ok(g.tap(card.x,card.y));
});
test('the resting stick and the buttons are not card, wherever the cards lie',()=>{
 const K=menu(),g=glass(K),[card]=K.cards;
 for(const [px,py] of pads(812,374)){g.c.offX=px-g.c.scale*card.x;g.c.offY=py-g.c.scale*card.y;a.equal(g.tap(card.x,card.y),undefined);}
});
test('the words say tap only where a tap works, and what everybody reads fits every device',()=>{
 const K=menu(),said=taps=>{const out=[],c=new Proxy({},{get:(o,k)=>k in o?o[k]:v=>{if(k==='fillText')out.push(v);return k==='measureText'?{width:9}:{addColorStop(){}}},set:(o,k,v)=>{o[k]=v;return true}});K.world.CKMatchRibbon=require('../game/match-ribbon.js');K.W.hud(c,K.G,{taps});return out.join('|');};
 a.match(said(true),/Tap a card/);a.match(said(false),/Swing at a card/);
 const guest=glass(K,{NET:{role:'client'}});a.equal(vm.runInContext('tapsCards()',guest.c),false);a.equal(guest.tap(K.cards[0].x,K.cards[0].y),undefined);
 a.equal(vm.runInContext('tapsCards()',glass(K).c),true);
 const rules=fs.readFileSync(path.join(root,'game/oven-watch.js'),'utf8');a.match(rules,/Mabel has the menu out\. Pick a card\./);
});
