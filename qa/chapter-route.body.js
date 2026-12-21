(()=>{
 const A=CK.adventure,C=A.campaign;
 const state=()=>C.run;
 const check=(x,msg)=>{if(!x)throw Error(msg)};
 const pos=(e,x,y)=>Object.assign(e,{x,y,vx:0,vy:0,falling:0,stun:0,inv:0,protect:0,slip:0,hitLock:0});
 const step=n=>{CK.freeze(false);CK.adv(n);CK.freeze(true)};
 const bonk=(e,n)=>{e.inv=e.protect=e.hitLock=e.dashT=0;CK.hurt(e,CK.G().ents[0],n,{src:'heavy',kb:0})};
 const clear=()=>{for(const e of CK.G().ents.slice(1))if(!e.dead)bonk(e,99)};
 const stand=target=>pos(CK.G().ents[0],target.x,target.y);
 const cut=target=>{
  const p=CK.G().ents[0];pos(p,target.x-54,target.y);p.face=0;
  for(let i=0;i<3;i++){p.atkCd=p.swing=p.hitLock=0;CK.startSwing(p,'light');CK.doHit(p,.12)}
 };
 function touch(t){stand(t);A.playerInput({atk:false});A.playerInput({atk:true});step(1);}
 function skipFilm(phase){
  const selector='#campaignStory:not([hidden])';
  check(document.querySelector(selector+' canvas')?.dataset.phase===phase,'Expected '+phase+' film');
  const skip=Array.from(document.querySelectorAll(selector+' .campaign-story-actions button')).find(b=>b.textContent==='Skip story');
  check(skip,'Missing film skip');skip.click();CK.freeze(true);
 }
 const start=id=>{
  CK.freeze(true);
  if(id==='opening'){check(Object.keys(C.save.results).length===0,'Expected fresh save');A.opening()}
  else if(id==='aftermath')A.aftermath();
  else if(id==='homecoming')skipFilm('outro');
  else {check(C.unlocked(id),'Locked: '+id);A.launch(id,false)}
  CK.freeze(true);step(3);
  const r=state();check((r.quietKind||r.node.id)===id,'Wrong chapter '+id);
  return [id,r.status,r.phase];
 };
 const play=id=>{
  const g=CK.G(),r=state(),p=g.ents[0];
  switch(id){
   case 'opening':touch(r.mabel);touch({x:605,y:505});step(152);touch({x:1130,y:500});break;
   case 'aftermath':touch({x:605,y:505});step(186);touch({x:1130,y:500});break;
   case 'banquet':
    clear();cut(r.cage);step(2);
    for(let i=0;i<1900&&r.phase===1;i++){const s=r.staff.find(s=>!s.rescued);pos(p,s.x+60,s.y);step(1)}
    clear();stand(r.defence);step(365);stand(r.zone);step(3);CK.keys.Space=true;step(185);CK.keys.Space=false;break;
   case 'puddings':clear();step(2);clear();step(2);break;
   case 'guard':clear();step(2);break;
   case 'biscuit':
    pos(p,500,440);pos(r.archer,840,440);
    for(let i=0;i<5;i++){
     Object.assign(p,{guard:1.5,guardLock:0,inv:0,protect:0,hitLock:0,face:0,blocking:true});
     CK.keys.KeyE=true;g.proj=[{k:'arrow',x:p.x+30,y:p.y,vx:-390,vy:0,owner:r.archer,life:4,r:6,hit:[]}];
     step(2);CK.keys.KeyE=false;
    }break;
   case 'bridge':
    clear();stand(r.bun);step(38);check(r.bun.left,"Bun left at bridge");
    for(const t of r.gates){stand(t);step(1)}step(186);break;
   case 'stirling':
    for(let i=0;i<400&&r.phase===0;i++){stand(r.tools);step(1)}
    clear();step(3);clear();stand(r.zone);step(490);break;
   case 'steve':
    clear();cut(r.cage);stand(r.cage);step(2);
    for(const t of r.gates){stand(t);step(1)}break;
   case 'rind':
    bonk(r.boss,4);step(2);bonk(r.boss,99);step(2);check(r.phase===2,'Rescue not reached');break;
   case 'rescue':
    cut(r.cage);step(320);check(r.phase===3,'Winch not reached');break;
   case 'winch':
    check(g.campaignInterlude&&g.over,"Missing rescue film");
    skipFilm('finale');
    check(!g.campaignInterlude&&!g.over,"Winch still suspended");
    clear();cut(r.finale.jam);step(190);stand(r.finale.winch);step(3);
    CK.keys.Space=true;step(245);CK.keys.Space=false;step(128);break;
   case 'homecoming':touch(r.mabel);break;
  }
  return {status:r.status,phase:r.phase,reflections:r.reflects,route:r.route,won:Object.keys(C.save.results).filter(k=>C.save.results[k].spoons[0]),shared:C.save.sharedBun};
 };
 return {start,play};
})()
