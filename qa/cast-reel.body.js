async()=>{
 const hall=new Image();hall.src='game/great-hall.webp';await hall.decode();
 const cv=document.createElement('canvas');cv.width=1280;cv.height=720;
 const c=cv.getContext('2d'),names=['Custard Knights','Rice Pudding','Angel Delight'];
 const houses=['custardia','rice','angel'],tones=['#e14731','#519bd5','#e45488'];
 const fade=c.createLinearGradient(0,430,0,685);fade.addColorStop(0,'#160e2700');fade.addColorStop(1,'#130b21f4');
 const text=(s,x,y,color,font)=>{c.font=font;c.fillStyle=color;c.textAlign='center';c.fillText(s,x,y)};
 return index=>{
  const t=index/15;const g=CK.G(),prev=g.clock;g.clock=t;
  c.drawImage(hall,0,0,1280,720);c.fillStyle='#210f295f';c.fillRect(0,0,1280,720);
  c.fillStyle=fade;c.fillRect(0,430,1280,290);
  c.fillStyle='#1c1028de';c.fillRect(0,0,1280,79);
  text('CUSTARD KNIGHTS     /     BETA 28     /     3D ANIMATION STUDY',640,48,'#ffde98','900 21px Nunito');
  for(let j=0;j<3;j++){
   const angle=Math.PI/2+(t<3?t/3*Math.PI*2:0);
   const e=CK.mkKnight({id:3+j,hero:1,face:angle,house:houses[j],color:tones[j],emblem:['star','moon','heart'][j],cape:['trim','stripes','stars'][j],kit:{helm:['great','sallet','crest'][j],plume:['feather','brush','flame'][j],metal:j===1?'dark':'steel',visor:j===1?'open':'closed'}});
   if(t<3){e.walk=t*9;e.vx=160;}
   if(t>3&&t<4)e.blocking=true;
   if(t>=4&&t<5){e.swingKind='heavy';e.swingDur=.4;e.swing=(5-t)*.4}
   if(t>=5&&t<5.5)e.stun=(5.5-t)*.58;
   const x=240+400*j;
   c.save();c.translate(x,478);c.scale(4.66,4.66);CK.withCtx(c,()=>CK.drawKnight(e));c.restore();
   text(names[j],x,615,'#ffde92','40px "Lilita One"');
  }
  text(t<3?'Turn and stride':t<4?'Guard':t<5?'Heavy swing · slowed for review':t<5.5?'Recoil':'Return to idle',640,676,'#f2d8bd','800 23px Nunito');
  g.clock=prev;return cv.toDataURL('image/jpeg',.95).split(',')[1];
 };
}
