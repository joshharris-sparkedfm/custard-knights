// Mabel's cookbook: the pages about dishes. What you have on the pause screen and the results, and in the
// King's Ledger everything this device has ever tried. Rules in pantry-upgrades.js, icons in pantry-art.js.
(function(root){
'use strict';
const P=root.CKPantry,art=root.CKPantryArt,records=root.CKWatchRecords;
if(!P||!art)return;
const store=()=>{try{return root.localStorage}catch{return null}};
const make=(tag,cls,text)=>{const n=root.document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const book=()=>P.book.read(store());
// Dishes this device has not met yet, each with what it is waiting for.
const locked=()=>P.book.shut(book(),records?.read(store()));
const shut=()=>locked().map(l=>l.id);
// Called when somebody picks a dish. Pot luck counts as itself and as whatever came out of the pot.
function note(got){
 let b=P.book.taste(book(),got.id,got.made?.id);if(got.took&&got.took!==got.id)b=P.book.taste(b,got.took);
 return P.book.keep(store(),b);
}
// What a crew has, best explained: the icon, the name, how far along it is and what it does now.
function list(box,s){
 const own=s?P.owned(s):[],made=s?P.made(s):[],pots=s?.shut?.length?s.shut.filter(id=>!shut().includes(id)).map(id=>P.byId[id]):[];
 box.replaceChildren();box.hidden=!own.length;if(box.hidden)return;
 const row=(id,name,say,cls='',level=0,max=1)=>{
  const li=make('li',cls),words=make('div'),b=make('b','',name);
  if(max>1){const pips=make('i');pips.setAttribute('aria-label','Level '+level+' of '+max);for(let i=0;i<max;i++)pips.append(make('u',i<level?'on':''));b.append(pips)}
  words.append(b,make('span','',say));li.append(art.badge(id,44),words);return li;
 };
 box.append(...made.map(c=>row('star',c.name,c.say,'special')),
  ...own.map(({dish:d,level:l})=>row(d.id,d.name,d.say[l-1]+(d.bad?' '+d.bad:''),d.kind,l,d.max)),
  ...pots.map(d=>row(d.id,'New on the menu: '+d.name,d.say[0],'fresh')));
}
// Just the icons, for the card that asks whether to carry on with a saved watch.
function row(box,s){for(const {dish:d,level:l} of P.owned(s)){const v=art.badge(d.id,34);v.removeAttribute('aria-hidden');v.setAttribute('role','img');v.setAttribute('aria-label',d.name+(l>1?' '+l:''));box.append(v)}}
// The page in the ledger. Tried dishes have names. The rest are shapes, so the page shows how many are left.
function page(){
 const $=id=>root.document.getElementById(id),b=book(),wait=locked(),tried=P.LIST.filter(d=>b.used[d.id]),done=P.COMBOS.filter(c=>b.made[c.id]);
 $('cookCount').textContent=tried.length+' of '+P.LIST.length;$('cookMade').textContent=done.length+' of '+P.COMBOS.length;
 const cell=(d,cls)=>{const li=make('li',cls);li.append(art.badge(d.id,48,!!cls));if(!cls){li.append(make('b','',d.name));li.title=d.say[0]}return li};
 $('cookTried').replaceChildren(...tried.map(d=>cell(d)));
 $('cookBare').replaceChildren(...P.LIST.filter(d=>!b.used[d.id]).map(d=>cell(d,'bare')));
 $('cookBare').setAttribute('aria-label',P.LIST.length-tried.length+' dishes still to try');
 // A special you have half of gives itself away. One you know nothing about stays shut.
 $('cookSpecials').replaceChildren(...P.COMBOS.map(c=>{
  const got=b.made[c.id],li=make('li',got?'':'empty'),pair=make('span','pair'),part=c.of.filter(id=>b.used[id]).length;
  c.of.forEach((id,i)=>{if(i)pair.append('+');pair.append(art.badge(id,30,!got&&!b.used[id]))});
  const words=make('div');words.append(make('b','',got?c.name:'Not made yet'),make('small','',got?c.say:part===c.of.length?'Never '+(c.of.length>2?'all three':'both')+' in one watch. Yet.':part?'Something goes with this.':'No idea.'));
  li.append(pair,words);return li;
 }));
 $('cookLocked').replaceChildren(...wait.map(l=>{const li=make('li');li.append(art.badge(l.id,30,true),make('b','',l.say),make('small','',l.now+' of '+l.need));return li}));
 $('cookLocked').previousElementSibling.hidden=$('cookLocked').hidden=!wait.length;
}
root.CKCookbook={note,shut,locked,list,row,page};
})(globalThis);
