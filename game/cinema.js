// A read-only player. It never launches an encounter or writes a save.
(function(root){
 // Story cards and their gallery replays share the same arrangement.
 function storyMusic(id,phase,t=0){
  if(phase==='homecoming')return t>=24.5?'credits':t<3?'bakery':t<8?'half-bun':t<9.5?null:'bakery';
  if(phase==='keys')return 'half-bun';
  if(phase==='finale')return 'half-bun';
  if(id==='stirling')return 'mills';
  if(id==='steve')return phase==='intro'?'thief':'race';
  if(phase==='disruption'||id==='puddings')return 'thief';
  if(id==='bridge'||id==='guard'&&phase!=='intro')return 'half-bun';
  if(id==='guard')return 'rice';
  return id==='rind'?'winch':'bakery';
 }
 function mount(host){
  const art=root.CKTournamentArt,stories=root.CKStoryScenes;
  const node=id=>document.getElementById(id),screen=node('cinema'),canvas=node('cinemaFrame');
  const toggle=node('cinemaPlay'),seek=node('cinemaSeek'),select=node('cinemaScene'),line=node('cinemaLine');
  const clips=[
   {title:'The Golden Spoon',film:art.theft,duration:5,music:'thief'},
   {title:'Halfway',film:art.halfway,duration:5,music:'half-bun'},
   {title:'The doorstep',film:art.return,duration:5,music:'half-bun'},
   {title:'One more place · Ending spoiler',film:art.supper,duration:5,music:'credits'}
  ];
  const picture=stories.createPicture(canvas,'banquet');
  const buttons=['cinemaTheft','cinemaBridge','cinemaReturn','cinemaSupper'];
  const titles=['The banquet','Pudding stands','Bran’s crossing','Biscuit range','The broken bridge','The tool cart','Steve’s escape','Marshal Rind'];
  Object.entries(stories.scenes).forEach(([id,phases],i)=>{
   for(const [phase,s] of Object.entries(phases))clips.push({title:titles[i]+' · '+phase,id,phase,duration:s.duration,music:storyMusic(id,phase)});
  });
  select.add(new Option('More story scenes…',''));
  for(const clip of clips.slice(buttons.length))select.add(new Option(clip.title,String(select.length)));
  let currentMusic;
 let source=null,returnTo=null,generation=0,clip,t=0,playing=false,ready=false,frame=0,last=null,still=false;
  function stop(){cancelAnimationFrame(frame);frame=0;last=null;}
  function paint(){
   if(!ready)return;
   const music=clip.film?clip.music:storyMusic(clip.id,clip.phase,t);
   if(currentMusic!==music)host.music(currentMusic=music);
   const progress=t/clip.duration;
   if(clip.film){
    picture.present(()=>{
     const c=canvas.getContext('2d');
     c.save();
     try{c.scale(.96,540/560);return art.closeup(c,progress,clip.film,still);}
     finally{c.restore();}
    });
    line.textContent=clip.film===art.return?(t<2.5?'Pip  ·  You gave him a whole bun.':'Recruit  ·  He saved my half.'):clip.film===art.halfway?(t<2.5?'Bran  ·  She came halfway.':'Bran  ·  I kept the tray. Rind got half the bread.'):clip.film===art.supper?(t<2.5?'Pip  ·  Even the thief?':'Mabel  ·  Nobody eats under the table here.'):'Recruit  ·  The pudding skin stole the Golden Spoon!';
   }else{
    picture.present(()=>stories.render(canvas,t,{id:clip.id,phase:clip.phase,drawKnight:art.drawKnight,drawSteve:art.drawSteve,reducedMotion:still}));
    const q=stories.captions(clip.id,clip.phase,Math.min(clip.duration-.001,t));
    line.textContent=q.speaker+'  ·  '+q.text;
   }
   seek.value=t;node('cinemaTime').textContent=(canvas.dataset.picture==='still'?'Still · ':'')+t.toFixed(1)+' / '+clip.duration+'s';
   toggle.textContent=t>=clip.duration?'Replay':playing?'Pause':still?'Play motion':'Play';
  }
  function tick(stamp){
   frame=0;
   if(!playing||screen.hidden||document.hidden)return;
   if(last!==null)t=Math.min(clip.duration,t+Math.min(.1,(stamp-last)/1000));
   last=stamp;playing=t<clip.duration;paint();
   if(playing)frame=requestAnimationFrame(tick);
  }
  function run(on){stop();playing=on;paint();if(on)frame=requestAnimationFrame(tick);}
  // Keep subtitles and the playhead independent of the picture.
  canvas.addEventListener('contextlost',()=>picture.lost());
  canvas.addEventListener('contextrestored',()=>{
   picture.restored();
   if(ready&&!screen.hidden)paint();
  });
  async function choose(index){
   const serial=++generation;stop();playing=false;ready=false;t=0;
   still=host.reduced();clip=clips[index];select.selectedIndex=Math.max(0,index-buttons.length+1);
   for(const [i,id] of buttons.entries())node(id).setAttribute('aria-pressed',String(i===index));
   seek.value=0;seek.max=clip.duration;seek.disabled=toggle.disabled=true;
   line.textContent='Preparing the scene…';node('cinemaTime').textContent='';
   picture.restart(clip.phase==='homecoming'?'banquet':clip.id||['banquet','bridge','guard','banquet'][index]);
   try{
    if(clip.film)await art.prepareFilm(clip.film);
    else{
     const pages=[art.company,art.inlays,art.lantern,art.props,art.cast,art.valley,art.court];
     const film=clip.id==='banquet'&&clip.phase!=='outro'?art.theft:
      clip.id==='guard'&&clip.phase!=='intro'?art.halfway:clip.phase==='homecoming'?art.supper:null;
     await Promise.all([...pages.map(art.filmImage),film&&art.prepareFilm(film)]);
    }
   }catch{
    // Even a missing film page must leave the dialogue playable.
    if(serial!==generation)return;
    picture.fallback();
   }
   if(serial!==generation)return;
   ready=true;seek.disabled=toggle.disabled=false;currentMusic=undefined;run(!still);
  }
  function open(button){
   if(!screen.hidden)return;
   source=button.closest('.overlay');returnTo=button;
   source.hidden=true;screen.hidden=false;
   node('cinemaTheft').focus();choose(0);
  }
  function close(){
   if(screen.hidden)return;
   generation++;stop();playing=ready=false;screen.hidden=true;source.hidden=false;
   host.music(source.id==='menu'?'menu':'bakery');returnTo.focus();
  }
  buttons.forEach((id,i)=>{node(id).onclick=()=>choose(i)});
  select.onchange=()=>{if(select.selectedIndex)choose(select.selectedIndex+buttons.length-1);else select.selectedIndex=Math.max(0,clips.indexOf(clip)-buttons.length+1);};
  toggle.onclick=()=>{if(!ready)return;if(t===clip.duration){t=0;picture.restart();}still=false;run(!playing);};
  seek.oninput=()=>{if(!ready)return;t=Number(seek.value);run(false);};
  node('cinemaBack').setAttribute('data-back','');node('cinemaBack').onclick=close;
  node('tCinema').onclick=e=>open(e.currentTarget);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)run(false);});
  return {open,close};
 }
 root.CKCinema={mount,storyMusic};
})(window);
