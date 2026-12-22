/* Chapter map and accessible, skippable animated story presentation. */
(function(root){
 'use strict';
 function mount(options){
  const campaign=options.campaign,C=root.CKCampaign,doc=options.document||document;
  const style=doc.createElement('style');style.textContent=`
  #campaignMap,#campaignStory,#campaignResult{z-index:12;background:rgba(20,12,34,.95)}
  .campaign-panel{width:min(1040px,96%);max-width:96%;min-width:0;margin:auto;gap:10px;overflow-x:hidden}
  .campaign-panel h2{margin:0;color:var(--custard);font:32px 'Lilita One',Impact,sans-serif}
  .campaign-panel p{margin:0;line-height:1.4}.campaign-world{position:relative;min-width:0;max-width:100%;height:310px;border:3px solid var(--ink);border-radius:18px;background:radial-gradient(ellipse at 22% 62%,#526d49,#293347 64%,#352147);overflow:auto}.campaign-route{position:relative;min-width:620px;width:100%;height:100%}.campaign-scroll-hint{display:none}
  .campaign-world svg{position:absolute;inset:0;width:100%;height:100%}.campaign-node{position:absolute;transform:translate(-50%,-50%);width:92px;padding:6px 3px;font:800 13px Nunito,sans-serif;color:#fff7e0;background:#3D2B57;border:3px solid #221733;border-radius:12px;cursor:pointer}
  .campaign-node b{display:block;font-size:21px}.campaign-node.completed{background:#245b52}.campaign-node[aria-pressed=true]{outline:3px solid #FFD23F;outline-offset:3px}.campaign-node:disabled{background:var(--ink);color:var(--muted);border-color:var(--plum3);cursor:default}.campaign-brief{background:#221733;padding:12px;border-radius:12px;min-height:110px}.campaign-brief h3{margin:0 0 7px;color:#FFD23F}.campaign-spoons{margin:8px 0;padding-left:24px;font-size:14px}.campaign-spoons li{padding:2px 0}.campaign-dialogue{padding:18px 12px;background:#221733;border-radius:12px;font-size:18px;min-height:100px}.campaign-story-actions{display:flex;gap:8px;flex-wrap:wrap}.campaign-next{color:#2EC4B6;font-weight:800}.campaign-save-warning{color:#FF8FB1;font-weight:800}
  #campaignHUD:not([data-quiet=true]){width:max-content;max-width:min(86%,800px);top:clamp(42px,7.6vh,94px);line-height:1.25}
  #campaignHUD[data-heading]:before{content:attr(data-heading);display:block;font:clamp(16px,2.45vh,28px)/1.1 'Lilita One',sans-serif;color:#ffd23f;margin-bottom:2px}
  #campaignHUD[data-note]:after{content:attr(data-note);display:block;margin-top:2px;color:#ffd2a8;font-size:.93em}
  #campaignHUD{position:absolute;top:82px;left:50%;transform:translateX(-50%);max-width:80%;pointer-events:none;z-index:2;background:#221733e6;border:2px solid #FFD23F;border-radius:10px;padding:6px 12px;text-align:center;font-weight:900;font-size:14px;color:#FFF7E0}
  #campaignHUD[data-route=true]{max-width:90%;font-size:12px;line-height:1.25}#campaignHUD[data-quiet=true]{top:48px;max-width:90%;padding:4px 10px;font-size:14px;line-height:1.25;white-space:nowrap}
  #campaignHUD:not([data-quiet=true]){border:1px solid #d79655;color:#fff1dc;background:linear-gradient(#432328fa,#21141cf7);box-shadow:inset 0 1px #ffdf8e60,0 3px 8px #160b1666}
  #campaignHUD[data-heading]:before{color:#ffdc93}
  #campaignHUD:not([data-quiet=true]){transition:opacity .15s}
  #campaignHUD[data-behind]:not([data-quiet=true]){opacity:.24}
  @media(min-width:760px) and (min-height:456px){
   #campaignHUD:not([data-quiet=true]){top:clamp(6px,1.1vh,14px);max-width:min(64vw,100vh,820px);padding:7px 15px}
   #campaignHUD:not([data-quiet=true]):not([data-heading]){padding:11px 18px}
  }
  /* A phone has one short strip for this, between the clock and Pause. News takes the place of the count. */
  @media not all and (min-width:760px) and (min-height:456px){
   #campaignHUD:not([data-quiet=true]):not([data-duel=true]){top:max(5px,env(safe-area-inset-top));left:calc(50% + 12px);max-width:calc(100% - 232px);padding:3px 12px 4px;font-size:13px;line-height:1.2}
   #campaignHUD[data-heading]:not([data-quiet=true]):before{font-size:16px;margin-bottom:0}
   #campaignHUD[data-note]:not([data-quiet=true]):after{font-size:13px;margin-top:1px}
   #campaignHUD[data-heading] .story-count{display:none}
  }
  @media(max-width:600px) and (orientation:portrait){#campaignHUD:not([data-quiet=true]):not([data-duel=true]){top:44px;left:50%;max-width:94%}}
  .campaign-factions{font-size:13px}.campaign-factions p{margin:6px 0}.campaign-panel .btn{min-height:42px}
  .campaign-theatre{display:block;box-sizing:border-box;width:100%;max-height:46vh;aspect-ratio:1000/560;object-fit:contain;background:#291c31;border:2px solid #775b70;border-radius:12px}.campaign-captions{min-height:72px;padding:10px 14px;background:#221733;border-radius:10px}.campaign-captions{border-left:5px solid var(--custard)}
  .campaign-captions[data-voice="Mabel"]{border-color:var(--pink)}
  .campaign-captions[data-voice="Pip"],.campaign-captions[data-voice="Sir Stirling"]{border-color:var(--teal)}
  .campaign-captions[data-voice="Bran"],.campaign-captions[data-voice="Bran’s son"],.campaign-captions[data-voice="Marshal Rind"]{border-color:#aacbf3}
  .campaign-captions strong{display:block;color:#FFD23F;margin-bottom:3px}.campaign-timeline{display:flex;align-items:center;gap:10px;min-width:0}.campaign-timeline input{min-width:0;flex:1;accent-color:#FFD23F}.campaign-timeline output{font-variant-numeric:tabular-nums;white-space:nowrap;font-size:13px}.campaign-scene-status{font-size:13px;color:#C9B9E6}.campaign-story-meta{font-size:13px}.campaign-story-meta .campaign-spoons{font-size:12px;margin:3px 0}.campaign-story-actions .btn:disabled{opacity:.5;cursor:default}
  @media(max-height:640px){#campaignStory .campaign-panel{gap:7px;padding:12px}.campaign-theatre{max-height:35vh}.campaign-captions{min-height:58px;font-size:14px}.campaign-story-meta .campaign-spoons{display:flex;flex-wrap:wrap;gap:0 24px}}
  #campaignMap{background:radial-gradient(ellipse at 50% 40%,#503357ce,#150e25f5)}
  #campaignMap .campaign-panel{background:linear-gradient(150deg,#49325f,#281c3d 67%);border-color:#a88170}
  .campaign-world{border:2px solid #b88c69;box-shadow:0 4px #1b122c;background:#332845}
  .campaign-route{background:linear-gradient(180deg,#42295044,#2115319c),url('game/custardia-valley.png') center bottom / cover no-repeat,linear-gradient(#785474,#e59c76 60%,#729565)}
  .campaign-route svg{filter:drop-shadow(0 2px 1px #28152e)}
  .campaign-node{border:2px solid #b39089;box-shadow:0 4px #221733,0 6px 12px #160e2566;line-height:1.2}
  .campaign-node:disabled{border-color:#7d647b;background:#30213f;color:#e1d2df}
  .campaign-node b{font:23px 'Lilita One',Impact,sans-serif;color:#ffd680;margin-bottom:3px}
  .campaign-node:disabled b{color:#bc9eb1}
  .campaign-node[aria-pressed=true]{background:#83394c;outline:2px solid #ffdb72;border-color:#ffdb72;z-index:1}
  .campaign-node:not(:disabled):hover,.campaign-node:focus-visible{box-shadow:0 0 0 5px #fff0cc;z-index:2}
  .campaign-brief{border:1px solid #775572;border-left:5px solid #f7bf54;padding:12px 18px}
  .campaign-brief h3{font:23px 'Lilita One',Impact,sans-serif}
  .campaign-brief .btn{margin-top:3px}
  @media(min-width:900px){.campaign-spoons{display:flex;flex-wrap:wrap;gap:6px 38px;margin:12px 0}}
  @media(max-width:650px){.campaign-world{height:270px}.campaign-node{width:65px;font-size:10px}.campaign-node b{font-size:17px}.campaign-panel{padding:12px}.campaign-panel h2{font-size:25px}.campaign-scroll-hint{display:block;font-size:12px;color:#C9B9E6}#campaignHUD{font-size:12px;max-width:92%;top:74px}#campaignHUD[data-quiet=true]{top:48px;font-size:12px}}
  #campaignMap .campaign-panel{gap:8px;width:min(1170px,96%);padding:18px 24px 24px}
  #campaignMap .campaign-panel>.campaign-story-actions:first-child{align-items:center;justify-content:space-between}
  #campaignMap .campaign-panel>.campaign-story-actions:first-child .btn{flex:0 0 auto;padding:7px 15px;font-size:16px}
  #campaignMap .campaign-world{height:clamp(196px,29vh,277px)}
  #campaignMap .campaign-route{min-width:620px;background-position:center 70%}
  #campaignMap .campaign-node{width:clamp(68px,8.8vw,96px);padding:4px 2px;font-size:12px}
  #campaignMap .campaign-node b{font-size:18px;margin-bottom:0}
  .chapter-still{float:left;display:block;width:30%;max-width:288px;aspect-ratio:16/9;border:2px solid #d5a76c;border-radius:10px;margin:0 18px 10px 0;box-shadow:0 4px #170d24}
  #campaignMap .campaign-brief{display:flow-root;text-align:left}
  #campaignMap .campaign-brief .btn{font-size:15px;padding:8px 12px}
  #campaignMap .campaign-spoons{font-size:14px;gap:3px 29px;list-style-position:inside;padding:0;margin:8px 0}
  #campaignMap .campaign-node div{color:#f4ce83;font-size:11px}
  #campaignMap .campaign-brief h3{margin-bottom:3px}
  #campaignMap .campaign-brief p{font-size:15px}
  @media(max-width:710px){#campaignMap .campaign-scroll-hint{display:block;font-size:12px}#campaignMap .campaign-panel{padding:15px 10px}}
  @media(min-width:711px){#campaignMap .campaign-brief{padding:10px 14px}#campaignMap .campaign-spoons{display:flex;flex-wrap:wrap}#campaignMap .campaign-brief .btn{margin-right:6px}}
  @media(max-width:600px){.chapter-still{width:42%;margin:0 10px 6px 0}#campaignMap .campaign-spoons{clear:both}}
  `;doc.head.appendChild(style);
  const host=options.host||doc.getElementById('stage')||doc.body;
  function el(tag,text,className){const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;if(className)e.className=className;return e;}
  function screen(id){const e=el('div',undefined,'overlay');e.id=id;e.hidden=true;const p=el('section',undefined,'panel wide campaign-panel');p.setAttribute('aria-label','The Seventh Place');e.appendChild(p);host.appendChild(e);return {e,p};}
  const map=screen('campaignMap'),story=screen('campaignStory'),result=screen('campaignResult'),hud=el('div');hud.id='campaignHUD';hud.hidden=true;hud.setAttribute('aria-live','polite');host.appendChild(hud);
  let selected=campaign.save.selected,dialogueIndex=0,lastHud='',scene=null,presentationSerial=0,nameTip=null;
  const view=doc.defaultView||root;
  const speech=el('div',undefined,'campaign-play-speech');speech.id='campaignSpeech';speech.hidden=true;speech.setAttribute('aria-live','polite');host.appendChild(speech);
  style.textContent+=`#campaignSpeech{position:absolute;bottom:24px;left:50%;transform:translateX(-50%);width:min(760px,78%);padding:10px 16px;border:2px solid #e5bf68;border-radius:14px;background:#221733ed;color:#fff2cf;font-size:16px;font-weight:800;z-index:3;pointer-events:none;line-height:1.4}body[data-input=touch] #campaignSpeech{bottom:6px;width:clamp(240px,calc(100% - 392px),455px);padding:7px 12px;font-size:15px;line-height:1.25}@media(max-width:650px){#campaignSpeech{font-size:12px;width:64%;padding:6px 8px}}`;
  const pausePanel=doc.querySelector('#pause .panel'),quietSkip=button('Skip bakery opening',()=>options.skipQuiet?.()),quietReplay=button('Replay bakery opening',()=>campaign.run?.quietKind==='homecoming'?options.replayHomecoming?.():campaign.run?.quietKind==='aftermath'?options.aftermath?.():options.opening?.());
  quietSkip.id='campaignQuietSkip';quietReplay.id='campaignQuietReplay';quietSkip.hidden=quietReplay.hidden=true;pausePanel?.append(quietSkip,quietReplay);
  function cancelSceneFrame(){if(scene&&scene.raf){view.cancelAnimationFrame(scene.raf);scene.raf=0;}if(scene)scene.last=null;}
  function stopScene(){cancelSceneFrame();scene=null;presentationSerial++;}
  function sceneVisibility(){cancelSceneFrame();if(scene&&!doc.hidden&&!scene.paused&&!scene.complete)scene.schedule();}
  doc.addEventListener('visibilitychange',sceneVisibility);
  function button(label,action,back=false){const b=el('button',label,'btn');b.type='button';b.onclick=action;if(back)b.dataset.back='true';return b;}
  function show(s){if(s!==story)stopScene();[map,story,result].forEach(x=>x.e.hidden=x!==s);hud.hidden=true;speech.hidden=true;quietSkip.hidden=quietReplay.hidden=true;const b=s.p.querySelector('.campaign-node[aria-pressed="true"]')||s.p.querySelector('button:not(:disabled)');if(b)b.focus();}
  function close(){stopScene();[map,story,result].forEach(x=>x.e.hidden=true);hud.hidden=true;speech.hidden=true;quietSkip.hidden=quietReplay.hidden=true;}
  function saveWarning(p){if(campaign.saveError)p.appendChild(el('p','Progress is available this session. Your browser could not save it; keep this game open to retain it.','campaign-save-warning'));}
  // The gallery owns playback. Chapter navigation uses one stable,
  // spoiler-free Blender composition at every size and motion setting.
  const chapters={
   banquet:['The Uninvited Guest','The king counts six guests. Mum lays seven plates. Guard the Golden Spoon until midnight and you’ll earn your spurs.'],
   puddings:['The Last Oven','Rice Pudding’s siege bowl is turning towards the only bakery that still serves both sides. Your family is inside.'],
   guard:['The Borrowed Shield','Rind has Bran’s boy. Two sentries have orders to watch Bran. Give them a fight they’ll swear they saw.'],
   biscuit:['The Biscuit Test','The keeper will teach you to turn an arrow back on its owner. The biscuit was meant to be your reward. Now it’s the target.'],
   bridge:['Half a Bun','A small, wet footprint on the bridge. Someone has walked this whole way barefoot. You still have one bun.'],
   stirling:['The Millers’ Price','Sir Stirling has orders to burn his own mill. He’s brought you a cart full of tools. Keep it moving.'],
   steve:['A Very Bad Horse','The gates are barred to soldiers. Steve is a chicken. Dash through the bells to recharge your dash.'],
   rind:['The Seventh Place','Bran is behind bars. Rind has the keys. In the sluice, a small pair of hands is holding back a river.']
  };
  const plates={banquet:'place',puddings:'stage-bakery',guard:'great-hall',biscuit:'field-biscuit',bridge:'crossing',stirling:'field-stirling',steve:'field-steve',rind:'stage-locks'};
  function plate(id){
   const img=el('img',undefined,'folio-plate');
   img.onerror=()=>{img.onerror=null;img.src='game/'+plates[id]+'.webp';};
   img.src='game/chapter-'+id+'.webp';img.alt='';
   return img;
  }
  function open(id,adjusting=false){
   root.CKChapterArt?.warm?.('bakery');options.onOpen&&options.onOpen();close();
   selected=id&&campaign.unlocked(id)?id:campaign.unlocked(campaign.save.selected)?campaign.save.selected:(campaign.next()||C.nodes[0]).id;
   campaign.select(selected);
   const n=C.byId[selected],owned=campaign.save.results[selected],checkpoint=campaign.save.checkpoint;
   const first=n.id==='banquet'&&!owned&&!checkpoint&&options.opening;
   const p=map.p;p.replaceChildren();
   if(p.style)p.style.setProperty?.('--back',"url('game/chapter-"+n.id+".webp')");
   const heading=el('div',undefined,'folio-head');
   heading.appendChild(el('h2','The Seventh Place'));
   if(root.CKWatchFilms){const films=button('Watch cinematics',()=>root.CKWatchFilms(films));heading.appendChild(films);}
   heading.appendChild(button('Back to menu',()=>{close();options.onExit&&options.onExit();},true));
   const content=el('div',undefined,'folio'),left=el('div'),shot=el('div',undefined,'folio-scene');
   shot.appendChild(plate(n.id));
   left.className='chapter-hero';
   const caption=el('div',undefined,'folio-caption');
   caption.append(el('small','Custard Knights  /  '+(n.optional?'Side quest':'Chapter '+(C.nodes.indexOf(n)+1))),el('h3',chapters[n.id][0]));
   left.append(shot,caption);
   const play=button(first?'Begin at the bakery':checkpoint?.id===n.id?'Continue: '+C.checkpointLabel(checkpoint):'Play encounter',()=>first?options.opening():brief(n.id,true));
   play.className='btn folio-play';
   left.append(el('p',owned?.spoons[0]?chapterOutcome(n.id):chapters[n.id][1],'campaign-story-hook'),play);
   const list=el('div',undefined,'folio-list');list.appendChild(el('small','Chapters'));
   C.nodes.forEach((row,i)=>{
    const done=campaign.save.results[row.id]?.spoons?.[0],unlocked=campaign.unlocked(row.id);
    const b=button('',()=>{if(selected===row.id)play.click();else open(row.id);});
    b.className='campaign-node'+(done?' completed':'');
    b.setAttribute('aria-label',(i+1)+'. '+chapters[row.id][0]+(row.optional?', optional':'')+(done?', complete':unlocked?', playable':', locked'));
    b.setAttribute('aria-pressed',String(row.id===selected));b.disabled=!unlocked;
    b.append(plate(row.id),el('b',done?'✓':String(i+1).padStart(2,'0')),el('span',chapters[row.id][0]));
    if(row.optional)b.appendChild(el('small','Side'));
    if(!unlocked){const lock=el('i',undefined,'folio-lock');lock.setAttribute('aria-hidden','true');b.appendChild(lock);}
    b.addEventListener?.('focus',()=>b.scrollIntoView?.({block:'nearest',inline:'nearest'}));
    list.appendChild(b);
   });
   content.append(left,list);
   const foot=el('div',undefined,'folio-foot'),extra=el('div',undefined,'folio-more');extra.hidden=true;
   const settings=el('div',undefined,'folio-settings');settings.hidden=!adjusting;
   const adjust=button('Difficulty  ·  '+C.difficulties[campaign.save.difficulty].label+(campaign.save.assist?'  +  Assistance':''),()=>{
    settings.hidden=!settings.hidden;adjust.setAttribute('aria-expanded',String(!settings.hidden));
    if(!settings.hidden)settings.scrollIntoView?.({block:'nearest'});
   });
   adjust.setAttribute('aria-expanded',String(adjusting));
   foot.append(adjust,el('small',C.nodes.filter(node=>campaign.save.results[node.id]?.spoons?.[0]).length+' of '+C.nodes.length+' chapters complete'));
   for(const [key,profile] of Object.entries(C.difficulties)){
    const b=button(profile.label,()=>{campaign.difficulty(key);open(selected,true);});
    b.setAttribute('aria-pressed',String(campaign.save.difficulty===key));settings.appendChild(b);
   }
   const assistance=button(campaign.save.assist?'Assistance on':'Assistance off',()=>{campaign.assist(!campaign.save.assist);open(selected,true);});
   assistance.setAttribute('aria-pressed',String(campaign.save.assist));settings.appendChild(assistance);
   const toggle=button('Chapter details',()=>{
    extra.hidden=!extra.hidden;toggle.setAttribute('aria-expanded',String(!extra.hidden));toggle.textContent=extra.hidden?'Chapter details':'Close details';
    if(!extra.hidden)extra.scrollIntoView?.({block:'nearest'});
   });
   toggle.className='btn more-toggle';toggle.setAttribute('aria-expanded','false');foot.appendChild(toggle);
   extra.appendChild(el('p',n.objective));
   const spoons=el('ol',undefined,'campaign-spoons');
   n.spoons.forEach((text,i)=>spoons.appendChild(el('li',(owned?.spoons[i]?'✓ ':'')+text)));extra.appendChild(spoons);
   if(n.id==='banquet'&&options.opening){
    extra.appendChild(button(first?'Skip bakery opening':'Replay bakery opening',()=>first?options.start(n.id,true):options.opening()));
    if(owned?.spoons[0])extra.appendChild(button('Replay return to the bakery',()=>options.aftermath?.()));
   }
   if(owned?.spoons[0])extra.appendChild(button(n.id==='rind'?'Replay encounter from beginning':'Replay from beginning',()=>brief(n.id,false)));
   if(n.id==='rind'&&owned?.spoons[0]&&options.startFinale){
    extra.appendChild(el('p','Spoons earned in earlier versions stay earned.','campaign-brief'));
    extra.appendChild(button('Visit the saved bakery',()=>options.homecoming?.()));
    extra.appendChild(button('Replay finale',()=>{close();options.startFinale();hud.hidden=false;refresh();}));
   }
   if(n.id==='puddings'&&owned?.spoons?.[0])extra.appendChild(button('Read the receipt',()=>storyCard(n.outro,()=>open(n.id),'Return to map',n.id,'outro')));
   extra.appendChild(button('Replay opening scene',()=>storyCard(n.dialogue,()=>open(n.id),'Return to map',n.id,'intro')));
   extra.appendChild(el('p','Assistance: more hearts, slower arrows, longer warnings and tougher puddings. All three spoons still count.'+(owned?.assisted?' Completed with assistance.':'')));
   p.append(heading,content,foot,settings,extra);saveWarning(p);show(map);p.scrollTop=0;
   if(adjusting)(settings.querySelector('[aria-pressed=true]')||adjust).focus();
   else play.focus({preventScroll:true});
  }
  function storyCard(lines,done,endLabel='Start encounter',id=selected,phase='intro',vow){
   root.CKChapterArt?.warm?.(phase==='homecoming'||phase==='keys'?'bakery':id);
   stopScene();
   let currentMusic=Symbol();
   const score=t=>{
    const track=root.CKCinema?.storyMusic(id,phase,t);
    if(currentMusic!==track){currentMusic=track;options.sceneMusic?.(id,phase,t);}
   };
   score(0);dialogueIndex=0;story.p.replaceChildren();const title=el('h2',chapters[id]?.[0]||C.byId[id].title);
   const chapter=C.nodes.indexOf(C.byId[id])+1;
   title.dataset.chapter=C.byId[id].optional?'Side quest':'Chapter '+String(chapter).padStart(2,'0');
   story.p.appendChild(title);
   story.e.style?.setProperty?.('--film',"url('game/chapter-"+id+".webp')");
   const serial=presentationSerial;let used=false;const proceed=()=>{if(used||serial!==presentationSerial)return;used=true;stopScene();done();};
   const biscuit=!!campaign.save.results.biscuit?.spoons[0],supper=C.supper(campaign.save),scenes=root.CKStoryScenes,total=scenes&&scenes.duration(id,phase);
   if(!total){const line=el('p',lines[0]||'','campaign-dialogue');story.p.appendChild(line);const row=el('div',undefined,'campaign-story-actions');const advance=button(lines.length>1?'Next line':endLabel,()=>{dialogueIndex++;if(dialogueIndex>=lines.length){proceed();return;}line.textContent=lines[dialogueIndex];advance.textContent=dialogueIndex===lines.length-1?endLabel:'Next line';});row.appendChild(advance);row.appendChild(button('Skip story',proceed));story.p.appendChild(row);story.p.appendChild(button('Back to map',()=>open(selected),true));show(story);return;}
   const canvas=el('canvas',undefined,'campaign-theatre');canvas.width=1000;canvas.height=560;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',C.byId[id].title+' · '+(phase==='outro'?'aftermath':phase==='disruption'?'banquet disruption':phase==='consequence'?'consequence':phase==='finale'?'sluice approach':phase==='homecoming'?'saved bakery':phase==='keys'?'The flour keys':'opening scene'));canvas.dataset.scene=id;canvas.dataset.phase=phase;story.p.appendChild(canvas);
   const captions=el('div',undefined,'campaign-captions'),speaker=el('strong'),subtitle=el('span');captions.setAttribute('aria-live','polite');captions.setAttribute('aria-atomic','true');captions.append(speaker,subtitle);story.p.appendChild(captions);
   const timeline=el('div',undefined,'campaign-timeline'),seek=el('input'),time=el('output');seek.type='range';seek.min='0';seek.max=String(total);seek.step='.1';seek.value='0';seek.setAttribute('aria-label','Scene time');timeline.append(seek,time);story.p.appendChild(timeline);
   const status=el('p',undefined,'campaign-scene-status'),row=el('div',undefined,'campaign-story-actions');story.p.appendChild(status);
   const picture=scenes.createPicture(canvas,phase==='homecoming'?'banquet':id);
   const s={id,phase,time:0,paused:false,complete:false,last:null,raf:0,schedule:null};scene=s;
   // One gold button moves the story on: line by line, then into the chapter.
   // It is always there and always has the focus, so Enter or a tap never pauses.
   const cueAt=t=>scenes.captions(id,phase,Math.min(t,total-.001),campaign.save.sharedBun,vow,supper,biscuit);
   const lastLine=()=>!(cueAt(s.time)?.end<total-.05);
   const next=()=>{
    if(scene!==s)return;if(s.complete||lastLine()){proceed();return;}
    cancelSceneFrame();s.time=cueAt(s.time).end;s.paused=false;paint();s.schedule();
   };
   const finish=button('Next',next);finish.dataset.next='true';
   // Pause, Replay and the slider hand the focus straight back. Only a scene paused
   // from the keys or a pad keeps it, so the same button starts it again.
   const pause=button('Pause scene',ev=>{if(scene!==s)return;s.paused=!s.paused;cancelSceneFrame();paint();if(!s.paused)s.schedule();if(!s.paused||ev?.detail)finish.focus();});
   // A click on the picture takes the focus away. Give it back, so Enter still works.
   canvas.onclick=captions.onclick=()=>{next();if(scene===s)finish.focus();};
   const replay=button('Replay scene',()=>{if(scene!==s)return;cancelSceneFrame();picture.restart();s.time=0;s.paused=false;s.complete=false;paint();s.schedule();finish.focus();});
   row.append(pause,replay,button('Skip story',proceed),finish);story.p.appendChild(row);story.p.appendChild(button('Back to map',()=>open(selected),true));
   const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
   function paint(){if(scene!==s)return;score(s.time);const live=picture.present(()=>scenes.render(canvas,s.time,{id,phase,vow,supper,biscuit,sharedBun:!!campaign.save.sharedBun,drawKnight:options.drawStoryKnight,drawSteve:options.drawSteve,reducedMotion:options.reducedMotion?.()}));const cue=cueAt(s.time);if(cue&&(subtitle.textContent!==cue.text||speaker.textContent!==cue.speaker)){captions.dataset.voice=cue.speaker;speaker.textContent=cue.speaker;subtitle.textContent=cue.text;}s.complete=s.time>=total;seek.value=String(s.time);seek.setAttribute('aria-valuetext',clock(s.time)+' of '+clock(total));time.value=clock(s.time)+' / '+clock(total);
    seek.style?.setProperty?.('--played',(100*s.time/total).toFixed(2)+'%');canvas.dataset.time=s.time.toFixed(3);canvas.dataset.playback=s.complete?'complete':s.paused?'paused':'playing';const last=lastLine();finish.textContent=last?endLabel:'Next';row.dataset.last=String(last);pause.disabled=s.complete;pause.textContent=s.paused?'Resume scene':'Pause scene';
    // Skip and the end button now do the same thing, so one of them goes.
    if(s.complete&&doc.activeElement===pause||last&&doc.activeElement===row.children?.[2])finish.focus();
    status.textContent=s.complete?'Scene complete. Choose '+endLabel.toLowerCase()+' when you are ready.':s.paused?'Scene paused.':live?'Animated story · subtitles on':'Illustrated story · subtitles on';}
   function frame(stamp){s.raf=0;if(scene!==s||story.e.hidden||doc.hidden||s.paused||s.complete){s.last=null;return;}if(s.last!==null)s.time=Math.min(total,s.time+Math.max(0,Math.min(.1,(stamp-s.last)/1000)));s.last=stamp;paint();if(!s.complete)s.schedule();}
   s.schedule=()=>{if(scene===s&&!s.raf&&!s.paused&&!s.complete&&!doc.hidden&&!story.e.hidden)s.raf=view.requestAnimationFrame(frame);};
   canvas.oncontextlost=()=>{if(scene===s&&!story.e.hidden)picture.lost();};
   canvas.oncontextrestored=()=>{
    if(scene!==s||story.e.hidden)return;
    picture.restored();paint();s.schedule();
   };
   seek.oninput=()=>{if(scene!==s)return;cancelSceneFrame();s.time=Math.max(0,Math.min(total,Number(seek.value)||0));paint();s.schedule();};
   seek.onpointerup=()=>finish.focus();
   // The arrow keys still move the slider, so Enter has to be heard from there too.
   seek.onkeydown=ev=>{if(ev.key!=='Enter'&&ev.key!==' '||ev.repeat)return;ev.preventDefault();next();if(scene===s)finish.focus();};
   show(story);paint();finish.focus();s.schedule();
  }
  function startEncounter(id,resume){close();options.start(id,resume);hud.hidden=false;refresh();}
  function disruption(done){selected='banquet';storyCard(['Pip: He’s jammed the Spoon in the door! We’re stuck!'],done,'Help the cooks','banquet','intro');}
  function consequence(r){selected=r.id;const destination=r.next?C.byId[r.next]:null;storyCard([r.outro[0]+(destination?' Next: '+destination.objective:' Return to the story map to replay encounters.')],()=>destination?(['guard','bridge'].includes(destination.id)&&!campaign.save.results?.[destination.id]?.spoons?.[0]?brief(destination.id,false):startEncounter(destination.id,false)):open(r.id),destination?'Continue to '+destination.title:'Return to story map',r.id,'consequence');story.p.appendChild(el('p',destination?'Next destination: '+destination.title+' · '+destination.objective:'Return to the story map. Encounter and scene replays remain available.','campaign-next'));}
  function continueResult(r){if(['puddings','guard','biscuit'].includes(r.id)){consequence(r);return;}storyCard(r.outro,()=>r.next?brief(r.next,false):open(r.id),r.next?'Continue to '+C.byId[r.next].title:'Return to story map',r.id,'outro');}
  function brief(id,resume=true){root.CKChapterArt?.warm?.(id);selected=id;campaign.select(id);const n=C.byId[id];storyCard(n.dialogue,()=>startEncounter(id,resume),'Start encounter',id,resume&&id==='rind'&&campaign.save.checkpoint?.id==='rind'&&campaign.save.checkpoint.phase===3?'finale':'intro');const meta=el('div',undefined,'campaign-story-meta'),ol=el('ol',undefined,'campaign-spoons');n.spoons.forEach(s=>ol.appendChild(el('li',s)));meta.appendChild(el('p',n.objective));meta.appendChild(ol);const cp=campaign.save.checkpoint;if(resume&&cp&&cp.id===id)meta.appendChild(el('p','Continue at '+C.checkpointLabel(cp)+'. Health is restored when you retry.','campaign-next'));story.p.appendChild(meta);}
  function handoff(done){
   selected='rind';
   storyCard(['Pip: The tools are here. Free the winch!','Rind: Give me your hand, Bran.'],done,'Take the winch','rind','finale');
  }
  function diversion(done){
   selected='rind';
   storyCard(C.byId.rind.outro,done,'Walk home','rind','outro');
  }
  function homecomingHook(done,hasResult=false,vow,invited=false){
   if(invited){
    const lines=root.CKStoryScenes?.scenes?.rind?.keys?.cues.map(q=>q.speaker+': '+q.text);
    storyCard(lines||['Rind: Both keys. I’ll open the flour store at dawn.'],()=>homecomingHook(done,hasResult,vow),'Join the others','rind','keys');
    return;
   }
   const meal=C.supper(campaign.save),lines=meal?[meal.speaker+': '+meal.text]:[];
   lines.push('Recruit: The Golden Spoon. Bent right where the door came down.','Pip: He wasn’t shutting us in. He was holding it open.','Mabel: That bend is why I’ve still got a daughter.');
   if(vow==='spoon')lines.push('Pip: Shall I get Alf to straighten it?','Recruit: Leave it. He earned that bend.');
   else if(vow==='bridge')lines.push('Recruit: I’ll walk your boy across at dawn, Bran.','Bran: He’s packed two lunches.','Recruit: Tell him his knight likes the burnt bits.');
   else if(vow==='tray')lines.push('Sir Stirling: Six cooks signed. One thumbprint in jam.','Pip: Mine. Kneel, please.','Mabel: Rise, Knight of the Seventh Tray.');
   else lines.push('Mabel: Rise, Knight of the Seventh Tray.');
   lines.push('Pip: Where shall I put the thief?','Mabel: Beside me. Nobody eats under the table here.','Guest: Will you be here tomorrow?','Pip: I’m on mornings. Save me half.');
   storyCard(lines,done,hasResult?'See encounter result':'Return to story map','rind','homecoming',vow);
  }
  function chapterOutcome(id){
   return {
    banquet:'Pip is safe. The king has taken your name off tomorrow’s honours list.',
    puddings:(C.supper(campaign.save)?.result||'The ovens held.')+' The receipt for thirty sacks bears Rind’s seal.',
    guard:campaign.save.bran==='staged'?'The sentries bought the act. Bran will take the sluice guard off your hands.':campaign.save.bran==='hurt'?'Bran left you the crossing. His shoulder is hurt. You’ll have to face the sluice guard.':'Bran left you the crossing. He’s gone back for his son.',
    biscuit:'One biscuit for Bran’s boy. If Steve gets away, the crumbs will bring him back to your last gate once.',
    bridge:campaign.save.sharedBun?'A small hand reached through the railings for your bun.':'The mill is silent. You can hear the tapping from here.',
    stirling:campaign.save.whisk==='joined'?'Stirling tore up the order. Captain Whisk will get the tools to the winch ahead of you.':campaign.save.whisk==='beaten'?'Stirling tore up the order. Whisk has gone. The cooks must bring the tools.':'The millers have their tools. The mill still stands.',
    steve:'You found Bran’s shield. A trail of crumbs leads down to the lock.',
    rind:campaign.save.sharedBun?'Pip has a new neighbour at supper. Mabel sets seven places every night now.':'At dusk the seventh place is set. This time the king leaves it alone.'
   }[id];
  }
  function ended(r,unlocks=[]){close();result.p.replaceChildren();result.p.dataset.resultReceipt=r.receipt||'';result.p.dataset.lost=String(!r.won);const n=C.byId[r.id];const banner=el('div',undefined,'result-banner');banner.appendChild(plate(n.id));result.p.appendChild(banner);

   result.p.appendChild(el('small',r.won?'Chapter complete':'Regroup','folio-kicker'));result.p.appendChild(el('h2',chapters[n.id][0]));result.p.appendChild(el('p',r.won?chapterOutcome(n.id):r.reason||n.tip,'result-echo'));const list=el('ol',undefined,'campaign-spoons');const saved=campaign.save.results[r.id];
   const ledger=el('details',undefined,'result-ledger');
   const tally=el('summary'),marks=el('span',undefined,'spoon-set');
   marks.setAttribute('aria-hidden','true');
   for(let i=0;i<3;i++)marks.appendChild(el('i',undefined,saved?.spoons?.[i]?'earned':'empty'));
   tally.append(marks,el('span',(saved?.spoons||[]).filter(Boolean).length+' of 3 spoons'+(r.won&&r.added.length?'  ·  '+r.added.length+' new':'')+'  ·  Objectives'));
   ledger.appendChild(tally);n.spoons.forEach((s,i)=>list.appendChild(el('li',(saved&&saved.spoons[i]?'✓ ':'')+s)));ledger.appendChild(list);if(r.won)result.p.appendChild(ledger);if(r.assisted&&r.won)result.p.appendChild(el('p','Won with assistance.','note'));if(r.won)saveWarning(result.p);
   if(r.won){if(r.id==='rind'&&options.homecoming)result.p.appendChild(button('Continue: Story map',()=>open('rind')));else if(r.id==='banquet'&&options.aftermath)result.p.appendChild(button('Continue: Return to the bakery',()=>storyCard(r.outro,()=>options.aftermath(),'Return to the bakery','banquet','outro')));else result.p.appendChild(button(r.next?'Continue: '+C.byId[r.next].title:'Continue: Story map',()=>continueResult(r)));const replay=el('details',undefined,'result-ledger');replay.appendChild(el('summary','Replay options'));result.p.appendChild(replay);if(r.id==='rind'&&options.homecoming)replay.appendChild(button('Visit the saved bakery',()=>options.homecoming()));replay.appendChild(button('Replay aftermath scene',()=>storyCard(r.outro,()=>open(r.next||r.id),'Open story map',r.id,'outro')));replay.appendChild(button('Replay for spoons',()=>brief(r.id,false)));}else{
    // After a loss the tip comes first, then the ways to try again. The spoons can wait.
    const tip=el('p',undefined,'note');nameTip=()=>{tip.textContent=r.id==='puddings'&&r.assisted?r.help<4?'Next try: tougher puddings and slower raiders.':'Your puddings are as tough as they get. '+n.tip:campaign.named(r.reason==='You were bonked.'&&n.bonked||n.tip);};nameTip();result.p.appendChild(tip);
    if(r.checkpoint)result.p.appendChild(el('p','Saved checkpoint: '+C.checkpointLabel(r.checkpoint)+'. Health is restored when you retry.','campaign-next'));result.p.appendChild(button(r.checkpoint?'Retry: '+C.checkpointLabel(r.checkpoint):'Retry now',()=>{close();options.start(r.id,true);hud.hidden=false;refresh();}));if(!r.assisted)result.p.appendChild(button('Retry with assistance',()=>{campaign.assist(true);close();options.start(r.id,true);hud.hidden=false;refresh();}));
    result.p.appendChild(ledger);saveWarning(result.p);
   }
   result.p.appendChild(button('Story map',()=>open(r.next||r.id),true));show(result);if(!result.e.hidden&&result.p.dataset.resultReceipt===(r.receipt||''))options.resultPresented?.(r,result.p,[...unlocks]);
  }
  function refresh(){const r=campaign.run;if(!r||r.status!=='playing'||r.g?.campaignInterlude){hud.hidden=true;speech.hidden=true;quietSkip.hidden=quietReplay.hidden=true;return;}const quiet=!!r.prelude,paused=options.isPaused?.();quietSkip.hidden=quietReplay.hidden=!quiet;quietSkip.textContent=r.quietKind==='homecoming'?'Skip homecoming':r.quietKind==='aftermath'?'Skip to Protect the Puddings':'Skip bakery opening';quietReplay.textContent=r.quietKind==='homecoming'?'Replay homecoming':r.quietKind==='aftermath'?'Replay return to the bakery':'Replay bakery opening';speech.hidden=!quiet||!!paused;if(quiet)speech.textContent=r.speech;hud.dataset.quiet=String(quiet);hud.dataset.route=String(!quiet&&['puddings','steve','rind'].includes(r.node.id));const text=quiet?campaign.objective()+' · '+(options.interactLabel?.()||'Swing'):campaign.objective();const rival=!quiet&&(r.guard||(r.phase===1&&r.whisk));
   if(rival){
    const count=r.guard?r.blocks:r.clashes;
    const key=[text,r.player.hp,rival.hp,count].join('|');
    if(key!==lastHud){
     hud.dataset.duel='true';
     const side=(name,actor,colour)=>{
      const box=el('div',name,'duel-health'),max=actor.campaignMaxHp;
      const pips=el('span');pips.setAttribute('aria-label',actor.hp+' of '+max+' health');
      for(let i=0;i<max;i++)pips.appendChild(el('i',undefined,i<actor.hp?colour:'empty'));
      box.appendChild(pips);return box;
     };
     const strip=el('div',undefined,'duel-strip');
     strip.append(side('You',r.player,'custard'),el('b',campaign.named('Block')+' '+count+' / 3'),side(r.guard?'Bran':'Captain Whisk',rival,r.guard?'rice':'angel'));
     hud.replaceChildren(strip,el('span',r.guard?'Wait for his spoon to lift, or bonk him out':'Block her swings, or bonk her out','duel-task'));
     lastHud=key;
    }
   }else if(text!==lastHud||hud.dataset.duel){
    delete hud.dataset.duel;hud.replaceChildren(el('span',text,'story-count'));lastHud=text;
   }
   const message=!quiet&&r.g?.banner;
   // One panel holds both the timed scene announcement and the live counter.
   if(message?.title){
    if(hud.dataset.heading!==message.title)hud.dataset.heading=message.title;
    if(message.sub){if(hud.dataset.note!==message.sub)hud.dataset.note=message.sub;}
    else delete hud.dataset.note;
   }else{delete hud.dataset.heading;delete hud.dataset.note;}
   hud.hidden=!!paused;}
  return {open,close,brief,disruption,handoff,diversion,homecomingHook,ended,refresh,controlsChanged(){nameTip?.();},screens:['campaignMap','campaignStory','campaignResult'],destroy(){close();doc.removeEventListener('visibilitychange',sceneVisibility);[map.e,story.e,result.e,hud,speech,quietSkip,quietReplay,style].forEach(e=>e.remove());}};
 }
 root.CKCampaignUI={mount};
})(typeof globalThis!=='undefined'?globalThis:this);
