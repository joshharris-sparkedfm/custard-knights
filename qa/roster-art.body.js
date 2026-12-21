// Executed in the isolated renderer by qa/animation-review.cjs --roster.
(async()=>{
 const sheets=window.CK_SPRITES;
 if(!await CK.sprLoadVisors())throw Error('Missing visor sheets');
 CK.begin({humans:0});CK.sprites(true);CK.G().clock=1;
 const counts={},roster=document.createElement('canvas');
 roster.width=1480;roster.height=1130;
 const c=roster.getContext('2d');
 c.fillStyle='#271b39';c.fillRect(0,0,1480,1130);
 const label=(text,x,y)=>{c.fillStyle='#fff7e0';c.font='21px "Lilita One"';c.fillText(text,x,y);};
 await document.fonts.ready;
 for(const [name,total] of Object.entries({knight:85,knightOpen:85,hero:6,heroOpen:6,chicken:30})){
  const sheet=sheets[name],items=name==='chicken'?sheet.chicks:sheet.helms;
  if(Object.keys(items).length!==6)throw Error(name+' roster changed');
  counts[name]=0;
  for(const [kind,item] of Object.entries(items)){
   const layer=item.base,image=new Image();image.src=layer.u;await image.decode();
   if(layer.r.length!==total)throw Error(name+'/'+kind+' frame count');
   for(const [x,y,w,h,dx,dy] of layer.r){
    if(!(x>=0&&y>=0&&w>0&&h>0&&x+w<=image.width&&y+h<=image.height&&dx>=0&&dy>=0&&dx+w<=sheet.cell&&dy+h<=sheet.cell))
     throw Error(name+'/'+kind+' invalid atlas rectangle');
    counts[name]++;
   }
  }
 }
 const helms=Object.keys(sheets.knight.helms),plumes=Object.keys(sheets.knight.plumes);
 const faces=[Math.PI/2,Math.PI/4,0,-Math.PI/4,-Math.PI/2,Math.PI];
 const states=[['Rest',{}],['Run',{walk:1.4,vx:100}],['Guard',{blocking:true}],['Hit',{stun:.2}],['Victory',{pose:'steveStrut',collectionPreview:true}],['Mounted',{fx:{steve:3}}]];
 label('Custard Knights   /   Closed and open visors',30,38);
 for(let i=0;i<6;i++){
  label(helms[i],240+i*220,83);
  for(let j=0;j<6;j++){
   if(!i)label(states[j][0],25,174+j*139);
   for(let side=0;side<2;side++){
    const x=245+i*220+side*90,y=182+j*139;
    const e=CK.mkKnight({id:i+1,face:faces[j],kit:{helm:helms[i],plume:plumes[i%5],metal:['steel','dark','gold'][i%3],visor:side?'open':'closed'},color:['#ff5a4e','#2ec4b6','#ff8fb1'][i%3],...states[j][1]});
    CK.G().over=j===4;CK.G().winners=j===4?[e]:[];
    CK.withCtx(c,()=>{c.save();c.translate(x,y);if(j===5)c.scale(.69,.69);CK.drawKnight(e);c.restore();});
   }
  }
 }
 CK.G().over=false;
 label('Flock',25,1045);
 const skins=Object.keys(sheets.chicken.chicks);
 const chickens=skins.map((chickSkin,i)=>CK.mkKnight({id:i+1,chick:true,chickSkin,face:.5,walk:1,vx:100}));
 for(const e of chickens)CK.withCtx(c,()=>{c.save();c.translate(-200,-200);CK.drawKnight(e);c.restore();});
 await Promise.all(Object.values(sheets.chicken.chicks).map(async item=>{const img=new Image();img.src=item.base.u;await img.decode();}));
 await new Promise(r=>setTimeout(r,150));
 chickens.forEach((e,i)=>{label(e.chickSkin,240+i*220,1090);CK.withCtx(c,()=>{c.save();c.translate(280+i*220,1045);c.scale(1.4,1.4);CK.drawKnight(e);c.restore();});});
 return {counts,png:roster.toDataURL().split(',')[1]};
})()
