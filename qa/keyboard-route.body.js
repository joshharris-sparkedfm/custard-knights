(()=>{
 const A=CK.adventure,C=A.campaign,log=[],rideTest={};
 const press=(x,y,attack,block,dash)=>Object.assign(CK.keys,{KeyD:x>0,KeyA:x<0,KeyS:y>0,KeyW:y<0,Space:!!attack,KeyE:!!block,ShiftLeft:!!dash});
 const stills=[];
 const reel=[];
 let pending;
 function play(...args){
  if(!pending)pending=playStage(...args);
  const step=pending.next();if(step.done)pending=null;
  return step.value;
 }
 function* playStage(witness,record=false,share=true,clip=false,cover="alf",truce=false,invite=false){CK.freeze(false);
  const viewed=new Set();
  const r=C.run,p=r.player,g=CK.G(),id=r.quietKind||r.node.id;
  let dx,dy,attack,block,dash,stage=0,jamStrength;
  const dist=q=>Math.hypot(p.x-q.x,p.y-q.y);
  const walk=(q,margin=4)=>{dx=Math.abs(p.x-q.x)>margin?q.x-p.x:0;dy=Math.abs(p.y-q.y)>margin?q.y-p.y:0;};
  const go=(x,y)=>walk({x,y});
  let t=0,eggWait=0,remount=false;
  const rideFrames=[],eggs=[],dashes=[],dashTicks=[];
  function fight(q){
   walk(q,1);
   if(dist(q)<89){
    if(q.campaignTell&&q.campaignWindup>.8&&p.swing<=0){block=true;return;}
    attack=t%12<4;
   }
  }
  // 20 fps from the 60 Hz simulation. Capture only real play reached by the pilot.
  const ranges={opening:[[15,255]],banquet:[[357,777]],puddings:[[15,195]],
   stirling:[[15,255]],steve:[[216,456]],rind:[[1044,1284],[1728,1968]]};
  const clashes={banquet:[[180,420]],puddings:[[18,258]],guard:[[15,315]],rind:[[102,642]]};
  const take=clip&&(clip==='clashes'?clashes:ranges)[id];
  const trace=[],music=[];
  for(;t<6400&&C.run===r&&r.status==='playing';t++){
   if(record&&id==='banquet'&&r.phase>=2&&t%4===0)CK.draw();
   const cue=CK.musicState().cue;
   if(cue!==music.at(-1))music.push(cue);
   dx=dy=0;attack=block=dash=false;
   const foes=g.ents.filter(e=>!e.dead&&!e.human&&e.hp>0).sort((a,b)=>dist(a)-dist(b));
   const enemy=foes[0],phase=r.phase;
   if(t%180===0)trace.push([t,phase,Math.round(p.x),Math.round(p.y),p.hp,enemy?.hp,stage,r.route,r.reflects]);
   if(r.prelude){
    const m=id==='homecoming'&&invite?r.homecoming.rind:null;
    const q=id==='homecoming'&&witness&&!r.homecoming.vow?r.homecoming[witness]:m&&!m.invited?m:id==='homecoming'||(id==='opening'&&!phase)?r.mabel:phase<(id==='opening'?2:1)?{x:id==='opening'?605:cover==='pip'?699:547,y:505}:{x:1130,y:500};
    if(id==='aftermath'&&!phase&&cover==='pip'&&p.x<665)go(710,578);
    else if(q.x>1000&&p.x<747)go(760,568);else walk(q);attack=dist(q)<68&&t%8===4;
   }else if(id==='banquet'){
    if(enemy)fight(enemy);
    else if(phase===0){if(Math.abs(p.y-420)>4)go(660,420);else fight(r.cage);}
    else if(phase===1){
     if(!r.staff.every(s=>s.following||s.rescued))go(550,420);
     else {const first=r.staff.find(s=>!s.rescued);go(first.x+45,420);}
    }else if(phase===2)walk(r.defence);
    else {walk(r.zone);attack=dist(r.zone)<38&&r.pull?.released;}
   }else if(id==='biscuit'){
    if(p.x<470)go(500,440);
    block=g.proj.some(q=>q.vx<0&&dist(q)<75);
   }else if(id==='bridge'){
    const path=[[249,194],[592,194],[455,194],[455,440],[455,192],[771,192],[771,440],[771,192],[1100,192],[1100,440]];
    if(!share){
     // Stay on the dry edge above the optional plate.
     path[1]=[455,194];path[4]=[455,140];path[5]=[771,140];
    }
    const [x,y]=path[stage]||path.at(-1);go(x,y);if(!dx&&!dy&&stage<path.length&&(!share||stage!==1||r.bun.left))stage++;
   }else if((id==='guard'||id==='stirling'&&phase===1)&&truce){
    walk(enemy,12);
    block=enemy.campaignWindup>.65||enemy.swing>0||r.elapsed-(enemy.windRelease??-2)<.28;
   }else if(id==='stirling'&&phase===0)walk(r.tools);
   else if(id==='stirling'&&!enemy)walk(r.zone||r.tools);
   else if(id==='steve'&&!enemy){
    if(r.eggOpened===undefined)fight(r.cage);
    else if(!p.fx.steve){
     const egg=g.pickups.find(q=>q.kind==='steve');
     if(egg&&rideTest.wait&&r.route>0&&!remount){
      if(!eggWait)eggs.push([egg.x,egg.y,r.route,C.objective()]);
      if(++eggWait<31){if(eggWait===27)rideFrames.push('egg');}
      else walk(egg);
     }else if(egg)walk(egg);
    }else{
     if(eggWait)remount=true;
     if(rideTest.wait&&r.route===1&&!remount){
      go(714,423);
      if(p.fx.steve<=2&&!rideFrames.includes('low'))rideFrames.push('low');
     }else{
      const q=r.gates[r.route];walk(q);
      const approach=r.route<2&&dist(q)<106;
      const exit=rideTest.relay&&r.route===2&&dist(q)>150;
      if(((rideTest.wait||rideTest.relay)&&approach||exit)&&p.dashCd<=0&&p.dashT<=0&&!dashes.includes(r.route)){
       dash=true;dashes.push(r.route);dashTicks.push(t);
      }
     }
    }
   }else if(id==='rind'){
    if(phase===3&&jamStrength==null){
     const j=r.finale.jam;jamStrength=g.crateHp[j.r*32+j.c];
    }
    if(phase<2){
     const b=r.boss;
     if(phase===1&&b.step==='stalk'&&foes.length>1)fight(foes.find(q=>q!==b));
     else if(b.step==='exhausted')fight(b);
     else if(b.step==='warn'){go(b.target.x>640?160:1110,440);dash=dist(b.target)<60;}
     else {go(b.x>640?b.x-185:b.x+185,440);}
    }else if(phase===2){if(!r.rescue.freed)fight(r.cage);}
    else if(enemy)fight(enemy);
    else if(r.finale.jammed)fight(r.finale.jam);
    else {walk(r.finale.winch);attack=dist(r.finale.winch)<32&&r.finale.toolsReady&&r.finale.released;}
   }else if(enemy)fight(enemy);
   press(dx,dy,attack,block,dash);CK.adv(1);
   if(id==='steve'&&rideTest.wait){
    if(p.fx.steve&&r.route>0&&!rideFrames.includes('gate-'+r.route))rideFrames.push('gate-'+r.route);
    const label=rideFrames.at(-1);
    if(label&&!viewed.has('test-'+label)&&r.status==='playing'){
     viewed.add('test-'+label);CK.draw();
     CK.freeze(true);
     yield {status:'ride',name:'return-'+label,tick:t,field:CKChapterArt.stats().active,house:p.house};
     CK.freeze(false);
    }
   }
   if(g.campaignInterlude){
    press(0,0);CK.freeze(true);
    const read=()=>JSON.stringify([g.time,g.clock,r.elapsed,r.phaseT,p.hp,p.x,p.y,r.finale.tools.x,r.finale.hold,g.ents.map(e=>[e.x,e.y,e.hp])]);
    const frozen=read();CK.adv(180);
    if(read()!==frozen||r.phase!==3||!g.over)throw Error('Simulation advanced during the rescue film');
    yield {status:'handoff',time:g.time,house:p.house};
    if(g.campaignInterlude||g.over||r!==C.run||read()!==frozen)throw Error('Wrong state after the rescue film');
    CK.freeze(false);
   }
   if(take&&t%3===0&&r.status==='playing'&&take.some(([start,end])=>t>=start&&t<end)){
    CK.draw();
    const source=document.querySelector('#game'),frame=document.createElement('canvas');
    frame.width=1280;frame.height=720;
    frame.getContext('2d').drawImage(source,0,0,1280,720);
    reel.push(frame.toDataURL('image/jpeg',.946).split(',')[1]);
   }
   if(record&&r.status==='playing'){
    // Draw what the pilot reached. Never teleport, spawn, or force the next phase.
    const m=r.homecoming?.rind;
    const note=m?.invited?'invited-'+Math.min(4,Math.floor((r.phaseT-m.start)*1.5)):m?.asked?'keys':id==='opening'&&r.phase===2&&r.steve.theft>.08?'theft-'+Math.min(12,Math.round(r.steve.theft*5)):
     id==='stirling'&&r.phase===2&&r.phaseT>.49&&r.phaseT<3?'paper-'+Math.floor(r.phaseT):id==='guard'&&r.blocks?'clash-'+r.blocks:id==='banquet'&&r.phase===3&&r.hold>.1?'grip-'+Math.floor(r.hold*2):
     id==='banquet'&&r.phase===2&&r.hold>4?'defended':
     id==='puddings'&&r.warnings.some(w=>w.t<w.max*.84)?'warning':
     id==='puddings'&&r.wave===2?'rivals':id==='steve'&&p.fx.steve?'ride-'+r.route:
     id==='rind'&&r.finale?.bowlProgress>.3?'divert':
     id==='rind'&&phase===3&&r.finale?.channelOpen?'open':
     id==='bridge'?'leg-'+stage:id==='stirling'&&r.serviceOpen?'service':
     id==='biscuit'?'return-'+r.reflects:'phase-'+r.phase;
    if(t>19&&!viewed.has(note)){
     viewed.add(note);CK.draw();
     stills.push({name:id+'-'+note,tick:t,field:CKChapterArt.stats().active,house:p.house,
      image:document.querySelector('#game').toDataURL('image/png').split(',')[1]});
    }
   }
  }
  press(0,0);CK.freeze(true);
  const item={id,jamStrength,music,house:p.house,status:r.status,ticks:t,hp:p.hp,phase:r.phase,spoons:r.result?.spoons,reason:r.result?.reason};
  if(!['won','quiet-complete'].includes(r.status))item.trace=trace.slice(-5);
  if(id==='steve'&&(rideTest.wait||rideTest.relay))Object.assign(item,{eggs,dashes,dashTicks,remount,refunds:r.refunds,cage:r.cage.x,gate:r.gates[0].x});
  if(id==='guard'){item.bran=C.save.bran;item.blocks=r.blocks;item.guardHP=r.guard.hp;
   if(truce&&r.status==='won'&&(!r.staged||r.guard.dead||r.guard.hp<5))throw Error('Expected a staged fight '+JSON.stringify(item));}
  if(id==='stirling'){item.whisk=C.save.whisk;item.clashes=r.clashes;
   if(truce&&r.status==='won'&&(!r.persuaded||r.whisk.dead||r.whisk.hp<3))throw Error('Lost Whisk '+JSON.stringify(item));}
  if(id==='rind'&&truce&&!r.finale?.whiskReady)throw Error('Lost Whisk at the sluice');
  if(id==='rind'&&truce&&!r.finale?.branReady)throw Error('Lost Bran at the sluice');
  if(id==='aftermath'){item.cover=C.save.promise;if(item.cover!==cover)throw Error('Wrong bakery choice '+item.cover);}
  log.push(item);return item;
 }
 function next(withFilms){
  const story=document.getElementById('campaignStory'),result=document.getElementById('campaignResult');
  const box=!story.hidden?story:!result.hidden?result:null;
  if(!box)return 'ready';
  const buttons=[...box.querySelectorAll('button')].filter(b=>!b.disabled&&!b.hidden);
  if(!rideTest.skip&&box===result&&log.at(-1).id==='guard'&&!C.save.results.biscuit){
    buttons.find(b=>b.textContent==='Story map').click();
    document.querySelectorAll('.campaign-node')[[...CKCampaign.nodes].findIndex(n=>n.id==='biscuit')].click();
    [...document.querySelectorAll('#campaignMap button')].find(b=>b.textContent==='Play encounter').click();
    return 'Biscuit practice via story map';
  }
  const scene=box.querySelector('canvas.campaign-theatre');
  if(withFilms&&scene){
   if(scene.dataset.playback!=='complete')return 'playing';
   const end=box.querySelector('.campaign-story-actions button:last-child');
   if(!end||end.disabled)throw Error('Unfinished scene');
   const watched={phase:scene.dataset.phase,id:scene.dataset.scene,music:CK.musicState().cue,caption:box.querySelector('.campaign-captions').textContent,end:end.textContent,time:scene.dataset.time};
   end.click();CK.freeze(true);return watched;
  }
  const b=buttons.find(b=>/^(Skip|Continue|Start encounter|Return to story|Next line)/i.test(b.textContent));
  if(!b)throw Error('Actions '+buttons.map(b=>b.textContent));
  b.click();CK.freeze(true);return b.textContent;
 }
 function start(){
  if(Object.keys(C.save.results).length)throw Error('Need clean profile');
  document.getElementById('tAdventure').click();
  const startButton=[...document.querySelectorAll('#campaignMap button')].find(b=>b.textContent==='Begin at the bakery');
  if(!startButton)throw Error('No fresh start action');
  startButton.click();CK.freeze(true);
 }
 return {start,play,next,log,stills,reel,rideTest};
})()
