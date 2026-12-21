function(){
 const cv=document.getElementById('game');
 let seed=4,dead=0;
 function step(fn){
  const rng=Math.random;
  try{
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   return fn();
  }finally{Math.random=rng}
 }
 function move(n,watch){
  CK.freeze(false);
  try{
   step(()=>{
    const g=CK.G();
    for(let i=0;i<n;i++){
     const p=g.ents.find(e=>e.human===1);
     const a=!watch&&p&&!p.dead?CK.botInput(p,1/60):{};
     Object.assign(CK.keys,{KeyW:a.my<-.28,KeyS:a.my>.28,KeyA:a.mx<-.28,KeyD:a.mx>.28,Space:!!a.atk,KeyE:!!a.block,ShiftLeft:!!a.dash});
     CK.adv(1);
    }
   });
  }finally{CK.freeze(true)}
 }
 return {
  start(options,s){
   seed=s;dead=0;
   step(()=>CK.begin(options));move(249,false);CK.draw();
  },
  watch(wave){
   seed=717;dead=0;
   CK.toMenu();document.getElementById('quickHorde').click();CK.freeze(true);
   const g=CK.G(),s=g.horde;
   s.wave=wave;s.time=.03;s.seed=136;
   for(const site of [s.sites[2],s.sites[0],s.sites[1]])CKHorde.build(s,site);
   g.ents[0].human=0;
   move(150,true);CK.draw();
   if(!s.boss)throw Error('No boss on '+wave);
  },
  rehearse(options,seeds){
   return seeds.map(n=>{
    this.start(options,n);
    const g=CK.G(),p=g.ents.find(e=>e.human===1);
    let alive=0,moving=0,clear=0,fighting=0;
    for(let i=0;i<180;i++){
     move(2,false);
     if(!p.dead){
      alive++;
      if(Math.hypot(p.vx,p.vy)>30)moving++;
      if(p.x>170&&p.x<g.grid[0].length*40-170&&p.y>220&&p.y<680)clear++;
      if(p.swing>0||p.blocking||p.dashT>0||p.carry)fighting++;
     }
    }
    return {n,alive,moving,clear,fighting,score:alive*4+moving*.3+clear+fighting*.5};
   }).sort((a,b)=>b.score-a.score);
  },
  frame(watch){
   move(2,watch);
   if(CK.G().ents[0].dead)dead++;
   CK.draw();return cv.toDataURL('image/jpeg',.95).split(',')[1];
  },
  stats(){
   const g=CK.G();
   return {mode:g.mode,map:g.mapKey,boss:g.horde?.boss?.name,width:cv.width,height:cv.height,dead,clock:g.clock};
  }
 };
}