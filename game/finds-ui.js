// The Big Book of Bonks on screen: the card after a round, two pages in the King's Ledger, and a line on the front page.
// The page hands in everything this needs. Nothing here changes a fight.
(function(root){'use strict';
const F=root.CKFinds,doc=root.document;
const KIND={tuft:'New plume colour',color:'New cloth colour',pose:'New victory pose'},PLAIN={tuft:'plume colour',color:'cloth colour',pose:'victory pose'};
// A machine we know nothing about must still get its results, so a picture that will not draw is left out.
const picture=(what,...rest)=>{try{const v=root.CKFindsArt[what](...rest);v.setAttribute('aria-hidden','true');return v}catch(e){root.console?.error?.(e);return doc.createElement('i')}};
function make(tag,cls='',text=''){const n=doc.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n}
function button(text,fn,cls='btn'){const b=make('button',cls,text);b.type='button';b.onclick=fn;return b}
function bar(row){const p=make('progress');p.max=row.need;p.value=row.now;p.setAttribute('aria-label',row.say);return p}
const many=(n,one)=>n.toLocaleString('en-GB')+' '+one+(n===1?'':'s');
function mount(a){
 const $=id=>doc.getElementById(id);
 let card=null,tale=null,open='',said={};
 const people=()=>{const l=a.sofa()?a.mine().slice(0,4).map(e=>({seat:a.seat(e),name:e.name})):[];return l.length>1?l:[{seat:1,name:''}]};
 const save=r=>{if(r.applied)a.set(r.state);return r};

 /* ---- The card ---- */
 function find(s,i){
  const row=make('div','find'),words=make('div');row.append(picture('sticker',s.id,84),words);if(i)row.classList.add('second');
  words.append(make('small','','New in the book'),make('b','',s.name),make('p','',s.joke));if(s.by)words.append(make('small','by','Found by '+s.by));
  return row;
 }
 function clothes(c,box){
  const row=make('div','find-look'),look=c.looks[0],words=make('div'),more=c.looks.length-1;
  words.append(make('small','',KIND[look.kind]),make('b','',look.name+' is yours.'));
  if(more)words.append(make('p','','And '+more+' more in the Wardrobe.'));
  row.append(picture('look',look.kind,look.value,44),words);
  const wear=make('div','wear'),suits=make('p','suits',c.worn);suits.setAttribute('role','status');
  for(const p of c.people)if(!c.done.includes(p.seat))wear.append(button(p.name?p.name+': wear\u00a0it':'Wear it',()=>{
   a.wear(p.seat,look);c.done.push(p.seat);c.worn=p.name?'Suits you, '+p.name+'.':'Suits you.';a.sfx('pickup');draw(box,c);a.focus?.(box);
  }));
  wear.style.setProperty('--n',wear.children.length);
  // The first costume has its own buttons, and only one question is asked at a time.
  row.append(wear,make('p','waits','It is in the Wardrobe.'),suits);return row;
 }
 function draw(box,c){
  box.replaceChildren();box.className='finds-card'+(c.landed||a.still?.()?'':' lands');box.hidden=!c.stickers.length&&!c.looks.length&&!c.line&&!c.pay;c.landed=true;
  if(c.pay)box.append(make('p','pay',c.pay));
  if(c.stickers.length){const l=make('div','finds-new');l.append(...c.stickers.map(find));box.append(l)}
  if(c.looks.length)box.append(clothes(c,box));
  if(c.line)box.append(make('p','nearly',c.line));
 }
 const counts=g=>!!g&&!g.practice&&!g.campaign&&!g.demo&&!g.firstFight,hens=e=>Math.max(0,e.score-(e.hensCounted||0));
 const fresh=(r,o)=>({stickers:r.stickers,looks:r.looks,people:people(),done:[],worn:'',landed:false,...o});
 function round(){
  const g=a.game(),box=$('endFinds');card=null;box.hidden=true;box.replaceChildren();
  if(!counts(g)||g.horde?.night&&g.horde.completed<=15)return;
  const s=g.horde,mine=a.mine();
  const facts={id:g.roundId,kind:s?'horde':'arena',mode:g.mode,others:g.ents.length-1,
   deeds:g.deeds||[],level:(g.level||[]).some(e=>mine.includes(e)),
   mine:mine.map(e=>({id:e.id,name:e.name,score:e.score,chick:!!e.chick,laps:e.laps||0,work:e.work||0,deaths:e.deaths||0,
    // How many were out before them. Only Hot Pie asks.
    outlasted:g.mode==='hotpie'?g.ents.filter(o=>o!==e&&o.chick&&(!e.chick||(o.outAt||0)<(e.outAt||0))).length:0,
    side:e.team?g.ents.filter(o=>o.team===e.team).reduce((n,o)=>n+o.score,0):0,
    hens:s?hens(e):0})),
   watch:s&&{completed:s.completed,near:!!s.near,roast:[5,10].filter(n=>root.CKHorde?.guest(s,n)),wood:Object.values(s.picks||{}).filter(x=>x==='wood').length}};
  // The Long Night carries the count on under a new round id.
  if(s)for(const e of mine)e.hensCounted=e.score;
  const r=save(F.round(a.get(),facts,a.coins()));if(!r.applied)return;
  const got=r.stickers.length||r.looks.length,next=got?null:F.nearest(r.state,a.coins(),1,a.dry?.())[0];
  card=fresh(r,{line:next?'Nearly there: '+next.say:''});draw(box,card);
  if(got&&!/Unlocked/.test($('endReward').hidden?'':$('endReward').textContent))a.sfx('unlock');
 }
 // The coins of a Horde that would not save came in at the second try. What they buy joins the card already up.
 function late(){
  // Whatever the first try could not write goes in now as well, prizes or no prizes.
  const r=F.claim(a.get(),a.coins());a.set(r.state);if(!r.applied)return;
  if(!card)card=fresh(r,{line:''});else{card.looks=[...card.looks,...r.looks];card.line=''}
  draw($('endFinds'),card);
 }
 // A Cup shows its results somewhere else, and draws them again whenever somebody is ready.
 function again(panel){
  if(!panel||!card||!card.stickers.length&&!card.looks.length)return;
  let box=panel.querySelector('.finds-card');if(!box){box=make('div');panel.prepend(box)}draw(box,card);
 }
 // A break in a watch. Its hens go in the book now, and the save says so.
 function held(g){if(!counts(g))return;const mine=a.mine(),n=mine.reduce((n,e)=>n+hens(e),0);for(const e of mine)e.hensCounted=e.score;if(n)a.set(F.bonked(a.get(),n))}

 /* ---- Story ---- */
 function story(r,saved){
  tale=null;if(!r?.receipt)return;
  const id='finds:'+r.receipt,s=save(F.story(a.get(),{id,chapter:r.id,won:!!r.won},saved,a.coins()));if(!s.applied)return;
  const paid=a.tip(id,s.coins),got=paid.got||[];
  tale=fresh(s,{line:'',pay:paid.applied?'+'+many(paid.coins,'Custard Coin')+(got.length?' · Unlocked '+got.map(a.prizeName).join(', '):''):''});
  if(s.stickers.length||s.looks.length||got.length)a.sfx('unlock');
 }
 function storyCard(panel){
  if(!panel)return;const old=panel.querySelector('.finds-card');if(!tale){old?.remove();return}
  const box=old||make('div');draw(box,tale);
  // Under the button that carries on, so that one keeps the focus.
  if(!old){const go=[...panel.children].find(n=>n.tagName==='BUTTON');if(go)go.after(box);else panel.append(box)}
 }

 /* ---- Two pages at the back of the King's Ledger ---- */
 // A guest is told who bonked whom and with what, but not that anybody left over the wall.
 const HOSTED=new Set(['went-wall','did-traffic']);
 const wearing=look=>!!a.wearing?.(look);
 function prize([at,id],p){
  const s=a.get(),look=F.look(id),mine=s.kept.includes(id),li=make('li',mine?'mine':''),words=make('div');
  words.append(make('b','',(mine?'':'Any '+at+': ')+look.name),make('small','',PLAIN[look.kind]));li.append(picture('look',look.kind,look.value,42),words);
  if(!mine)li.append(make('span','',Math.min(at,F.count(s,p.id))+' of '+at));
  else if(wearing(look))li.append(make('span','','Wearing it'));
  else li.append(button('Wear it',()=>{a.wear(1,look);a.sfx('pickup');sheet();$('findsBook').querySelector('.finds-tabs [aria-pressed=true]')?.focus()}));
  return li;
 }
 function sheet(){
  const s=a.get(),p=F.PAGES.find(x=>x.id===open),box=$('findsBook');
  for(const b of box.querySelectorAll('.finds-tabs button'))b.setAttribute('aria-pressed',String(b.dataset.page===open));
  const all=F.STICKERS.filter(x=>x.page===open),here=box.querySelector('.finds-sheet');here.replaceChildren();
  here.append(make('p','note',p.note));
  const list=make('ul','finds-grid');
  for(const x of all){
   const got=s.got[x.id],li=make('li',got?said[x.id]?'fresh':'':'bare'),words=make('div');li.append(picture('sticker',x.id,56,{bare:!got}),words);
   if(got){const b=make('b','',x.name);words.append(b,make('p','',x.joke));if(got.n>1)words.append(make('small','times','×'+got.n.toLocaleString('en-GB')))}
   else words.append(make('p','',x.nudge+(HOSTED.has(x.id)?' Online, this one only counts if you host.':'')));
   list.append(li);
  }
  const prizes=make('ul','finds-prizes');prizes.append(...p.prizes.map(x=>prize(x,p)));here.append(list,prizes);
 }
 function book(){
  const s=a.get(),box=$('findsBook'),head=make('h3','','The Big Book of Bonks '),tabs=make('div','finds-tabs');
  head.append(make('small','',Object.keys(s.got).length+' of '+F.STICKERS.length));
  const has=id=>s.fresh.some(x=>F.byId[x].page===id),near=F.PAGES.map(p=>{const n=F.count(s,p.id),next=p.prizes.find(x=>n<x[0]);return {id:p.id,k:next?n/next[0]:-1}}).sort((x,y)=>y.k-x.k)[0];
  open=(F.PAGES.find(p=>has(p.id))||near).id;said=Object.fromEntries(s.fresh.map(id=>[id,true]));
  for(const p of F.PAGES){
   const b=button(p.name,()=>{open=p.id;sheet()},'');b.dataset.page=p.id;
   if(has(p.id)){b.classList.add('new');b.append(make('span','sr',', something new'))}
   tabs.append(b);
  }
  box.replaceChildren(head);const [n,m]=s.found;
  if(n||m)box.append(make('p','finds-sofa','Found down the back of the sofa: '+[n&&many(n,'sticker'),m&&many(m,'prize')].filter(Boolean).join(' and ')+' from before there was a book.'));
  box.append(tabs,make('div','finds-sheet'));sheet();
 }
 function soon(){
  const s=a.get(),coins=a.coins(),dry=!!a.dry?.(),box=$('findsNext'),list=make('ul','finds-near');
  for(const row of F.nearest(s,coins,3,dry)){
   const li=make('li'),words=make('div');words.append(make('b','',row.say),bar(row));
   li.append(row.look?picture('look',row.look.kind,row.look.value,42):picture('sticker',row.id,42,{bare:true}),words);list.append(li);
  }
  box.replaceChildren();if(list.children.length)box.append(make('h3','','Coming up'),list);
  const head=make('h3','','The shelf ');head.append(make('small','',many(coins,'Custard Coin')));box.append(head);
  if(!F.open(coins,dry)){box.append(make('p','note','Twelve more prizes, once the first eighteen are yours. It opens at '+F.TRACK_END+' Custard Coins, or sooner. '+(F.TRACK_END-coins)+' to go.'));return}
  const next=F.next(coins,dry),shelf=make('ul','finds-shelf');
  if(next){const p=make('p','finds-step',next.name+', a '+PLAIN[next.kind]+', in '+many(next.left,'coin')+'.');p.append(bar({now:next.now,need:next.need,say:next.name}));box.append(p)}
  for(const [id] of F.SHELF){const look=F.look(id),mine=s.kept.includes(id),li=make('li',mine?'mine':''),pic=picture('look',look.kind,look.value,48);li.append(pic,make('span','sr',mine?look.name+', yours':'A prize still on the shelf'));if(mine)li.title=look.name;shelf.append(li)}
  box.append(shelf);
  if(!next){const n=F.buns(coins),row=make('div','finds-buns');box.append(make('p','finds-step','Buns baked in your honour: '+n.toLocaleString('en-GB')+'. One for every '+F.BUN+' coins.'));for(let i=0;i<Math.min(24,n);i++)row.append(picture('bun',26));box.append(row)}
 }
 function page(){save(F.claim(a.get(),a.coins()));book();soon();a.set(F.looked(a.get()))}

 /* ---- One line on the front page, worked out again only when something has changed ---- */
 let last=[],line='';
 function plate(el){
  const s=a.get(),coins=a.coins();
  if(last[0]!==s||last[1]!==coins){
   last=[s,coins];const [n,m]=s.found,row=F.nearest(s,coins,1,a.dry?.())[0];
   line=n+m?'New in the King’s Ledger: '+[n&&many(n,'sticker'),m&&many(m,'prize')].filter(Boolean).join(' and '):row&&row.now/row.need>=.5?row.say:'';
  }
  el.hidden=!line;if(line&&el.textContent!==line)el.textContent=line;
 }
 function catchUp(saved,more=false){save(F.catchUp(a.get(),saved,a.coins(),more))}
 return {round,late,again,held,story,storyCard,page,plate,catchUp};
}
root.CKFindsUI={mount};
})(globalThis);
