// Which kitchen? Three pictures, one press. It builds its own screen, so the page only has to say where it goes.
(function(root){
'use strict';
const Z=root.CKKitchens,LAST='ck-oven-kitchen',menu=root.CKKitchenMenu={};
let screen=null,cards=[],pick=null,dealt={};
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
const remember=id=>{try{localStorage.setItem(LAST,id)}catch{}};
menu.last=()=>{try{const id=localStorage.getItem(LAST);return Z.has(id)?id:'bakehouse'}catch{return'bakehouse'}};
// A kitchen opens for good once anybody on this device has held that many waves, anywhere, at any heat.
menu.open=(id,table)=>Z.of(id).open<=root.CKWatchRecords.furthest(table);
// The kitchen this watch has just opened, if it has.
menu.opened=r=>r?.applied?Z.IDS.find(id=>Z.LIST[id].open>r.from&&Z.LIST[id].open<=r.to):undefined;
menu.mount=function(before){
 screen=make('div','overlay');screen.id='kitchens';screen.hidden=true;
 const box=make('section'),head=make('div','kitchenHead'),title=make('h2','','Which kitchen?'),back=make('button','btn','Back'),row=make('div','kitchenRow');
 title.id='kitchensTitle';box.setAttribute('aria-labelledby',title.id);back.type='button';back.setAttribute('data-back','');
 // The same three heats as everywhere else. From the front page this is where you choose one.
 const heat=make('div','heat'),row3=make('div','seg');row3.dataset.k='spice';row3.setAttribute('role','group');row3.setAttribute('aria-label','How hot');
 for(const [v,name] of ['Mild','Hot','Extra hot'].entries()){const b=make('button','',name);b.type='button';b.dataset.v=String(v);row3.append(b)}
 heat.append(make('span','heatSays'),row3);head.append(title,heat,back);
 cards=Z.IDS.map(id=>{
  const k=Z.LIST[id],b=make('button','kitchenCard'),words=make('span','kitchenWords');b.type='button';b.dataset.kitchen=id;
  words.append(make('b','',k.name),make('small','kitchenLine',k.line),make('small','kitchenMark'));b.append(make('i','kitchenView'),make('em','kitchenNew','New'),words);
  b.addEventListener('click',()=>{
   if(b.getAttribute('aria-disabled')==='true'){b.classList.remove('stuck');void b.offsetWidth;b.classList.add('stuck');return}
   remember(id);pick?.(id);
  });
  row.append(b);return b;
 });
 box.append(head,row);screen.append(box);before.before(screen);return screen;
};
// Fill the cards in for this heat and this crew. Hands back the one the cursor should start on.
menu.deal=function({spice=0,people=1,saves={},pick:then}){
 const R=root.CKWatchRecords,table=R.read(localStorage),seat=Math.min(4,Math.max(1,people))-1;pick=then;dealt={people,saves,pick:then};
 screen.classList.add('dealt'); // The pictures are only fetched once somebody gets this far.
 for(const b of cards){
  const id=b.dataset.kitchen,k=Z.LIST[id],open=menu.open(id,table),best=R.rows(table,spice,id)[seat].wave,run=open&&saves[id]?.state.wave,been=[0,1,2].some(n=>R.rows(table,n,id).some(r=>r.wave));
  b.setAttribute('aria-disabled',String(!open));b.classList.toggle('fresh',open&&!been&&!run&&id!=='bakehouse');b.classList.toggle('kept',!!run);b.querySelector('.kitchenNew').textContent=run?'Saved: wave '+run:'New';
  b.querySelector('.kitchenMark').textContent=!open?'Get past wave '+k.open+' in any kitchen.':best?(people>1?'Your best with '+['','two','three','four'][seat]:'Your best')+': wave '+best:'';
 }
 const last=menu.last();return cards.find(b=>b.dataset.kitchen===last&&b.getAttribute('aria-disabled')!=='true')||cards[0];
};
menu.heat=spice=>menu.deal({...dealt,spice});
menu.remember=id=>remember(id||'bakehouse');
})(globalThis);
