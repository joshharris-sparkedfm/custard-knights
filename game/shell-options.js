/* 'This PC' in Settings, and a word on the menu when a save needs one. Only the
   Windows app has window.CKShell, so on the web page this file does nothing. */
(root=>{
 'use strict';
 const shell=root.CKShell;if(!shell)return;
 const doc=root.document,$=id=>doc.getElementById(id);
 function make(tag,props={},...inside){const el=doc.createElement(tag);const {style,...rest}=props;Object.assign(el,rest);if(style)el.style.cssText=style;el.append(...inside);return el;}
 const th=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
 // 'today at 10:24', 'yesterday at 19:02', '23rd December at 08:00'
 function when(iso,now=new Date()){
  const d=new Date(iso);if(!iso||isNaN(d))return '';
  const day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime(),days=Math.round((day(now)-day(d))/864e5);
  const time=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  return (days===0?'today':days===1?'yesterday':th(d.getDate())+' '+d.toLocaleDateString('en-GB',{month:'long'})+(d.getFullYear()===now.getFullYear()?'':' '+d.getFullYear()))+' at '+time;
 }
 const WORDS={
  older:s=>['An older save stepped in',`Your newest save could not be read, so this is the one from ${when(s.savedAt)}. Nothing in the save folder has been thrown away.`],
  damaged:()=>['Your save cannot be read','Every copy of your progress on this PC is damaged, so this is a fresh start. The damaged files are still in the save folder. Keep them safe.'],
  newer:()=>['This save is from a newer game','Update Custard Knights to carry on with it. This version leaves that save alone, so what you win here will not be added to it.'],
  locked:()=>['Your save is busy','Another program has hold of your save file, so it could not be read. Quit, wait a minute and start the game again. The file has not been changed.'],
  stuck:()=>['Your save file is not being written','The disk may be full, or the save folder may be locked. The game still remembers your progress, but it has no spare copy until this is put right.']
 };
 const line=s=>WORDS[s.notice]?WORDS[s.notice](s).join('. '):s.savedAt?`Your progress is also kept in a file on this PC, last written ${when(s.savedAt)}.`:'Your progress will also be kept in a file on this PC.';

 const full=make('input',{type:'checkbox',id:'cFull'}),saved=make('p',{className:'note',id:'pcSaved'}),said=make('p',{className:'note',id:'pcSaid'});
 said.setAttribute('role','status');
 const button=(id,text,go)=>make('button',{id,type:'button',className:'btn',textContent:text,onclick:go});
 const open=which=>shell.open(which).then(ok=>{said.textContent=ok?'':'Windows could not open that folder.';});
 // One short row under the two columns, sharing their widths. One column on a narrow window.
 const half='display:flex;flex-direction:column;gap:8px';
 const part=make('section',{id:'thisPC',style:'grid-column:1/-1;display:grid;grid-template-columns:subgrid;gap:8px normal;margin-top:-22px'},
  make('h3',{textContent:'This PC',style:'grid-column:1/-1'}),
  make('div',{style:half},make('label',{className:'check'},full,' Full screen (F11 does the same)'),saved),
  make('div',{style:half},make('div',{className:'row'},button('pcCrashes','Open crash folder',()=>open('crashes'))),
   make('p',{className:'note',textContent:'If the game falls over, it writes down why in there. Nothing is sent to anyone.'}),said));
 $('settings')?.querySelector('.tuning')?.append(part);

 async function refresh(){
  const info=await shell.info();if(!info)return null;
  full.checked=info.fullscreen;saved.textContent=line(info.save);return info;
 }
 full.addEventListener('change',async()=>{full.checked=!!await shell.fullscreen(full.checked);});
 // F11 and the window's own buttons change it too.
 root.addEventListener('resize',()=>{if(!$('settings').hidden)refresh();});
 if($('settings'))new root.MutationObserver(()=>{if(!$('settings').hidden){said.textContent='';refresh();}}).observe($('settings'),{attributes:true,attributeFilter:['hidden']});

 // A save that needs a word gets one, on the menu and never in a match, once each time the game is opened.
 const told=new Set(),shown=el=>el&&!el.hidden;
 function tell(save){
  const [title,text]=WORDS[save.notice](save),before=doc.activeElement,under=['menu','firstLaunch'].map($).filter(shown);
  const box=make('div',{id:'saveNotice',className:'overlay',style:'z-index:31;background:rgba(20,12,34,.9)'});
  for(const [k,v] of [['role','alertdialog'],['aria-modal','true'],['aria-labelledby','saveNoticeTitle'],['aria-describedby','saveNoticeText']])box.setAttribute(k,v);
  const close=()=>{under.forEach(el=>{el.inert=false;});box.remove();before?.focus?.();};
  const done=button('saveNoticeDone','Carry on',close);done.className='btn big';done.style.cssText='background:linear-gradient(#ffe68b,var(--custard));color:var(--ink)';done.setAttribute('data-back','');
  box.append(make('section',{className:'panel route-panel'},make('h2',{id:'saveNoticeTitle',textContent:title}),make('p',{id:'saveNoticeText',className:'tag',textContent:text}),
   make('div',{className:'row'},done,button('saveNoticeOpen','Open save folder',()=>shell.open('saves')))));
  under.forEach(el=>{el.inert=true;});$('menu').parentElement.append(box);done.focus();
 }
 async function look(){
  const home=shown($('menu'))||shown($('firstLaunch')),busy=[...doc.querySelectorAll('[aria-modal=true]')].some(shown);
  if(!home||busy||doc.hidden)return;
  const info=await shell.info(),notice=info?.save?.notice;
  if(!WORDS[notice]||told.has(notice)||!shown($('menu'))&&!shown($('firstLaunch'))||$('saveNotice'))return;
  told.add(notice);tell(info.save);
 }
 root.addEventListener('load',()=>{refresh();look();root.setInterval(look,5000);});
 root.CKShellOptions={when,line};
})(globalThis);
