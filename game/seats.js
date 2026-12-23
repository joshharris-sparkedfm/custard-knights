// Up to four people share one screen. Each seat gets a look and a floor ring that nobody mixes up.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKSeats=api;})(typeof self==='undefined'?this:self,()=>{
 const LOOKS=[
  {house:'angel',helm:'horned',plume:'mohawk',metal:'steel',emblem:'heart',color:'#2EC4B6'},
  {house:'rice',helm:'kettle',plume:'brush',metal:'gold',emblem:'bolt',color:'#FFD23F'},
  {house:'custardia',helm:'crest',plume:'twin',metal:'dark',emblem:'moon',color:'#9B7BFF'},
  {house:'custardia',helm:'barbute',plume:'flame',metal:'steel',emblem:'pie',color:'#FF8FB1'},
  {house:'custardia',helm:'sallet',plume:'feather',metal:'steel',emblem:'sun',color:'#9BE564'}
 ];
 const rgb=hex=>[1,3,5].map(i=>parseInt(String(hex).slice(i,i+2),16));
 const apart=(a,b)=>{const p=rgb(a),q=rgb(b);return Math.hypot(...p.map((v,i)=>v-q[i]));};
 // Used by a seat until its player picks a look of their own. It keeps away from everybody sat before it.
 function look(seat,earlier=[]){
  if(seat<2)return {};
  const mine=(seat-2)%LOOKS.length,order=LOOKS.map((_,i)=>LOOKS[(mine+i)%LOOKS.length]);
  const fresh=key=>order.map(l=>l[key]).find(v=>!earlier.some(e=>e[key]===v))||order[0][key];
  const color=order.map(l=>l.color).find(v=>earlier.every(e=>apart(v,e.color)>110))||fresh('color');
  return {...order[0],house:fresh('house'),helm:fresh('helm'),plume:fresh('plume'),emblem:fresh('emblem'),color};
 }
 // One solid line, long dashes, two thin lines, a row of dots. They read without any colour at all.
 const RINGS=['solid','dashes','double','dots'],INKS=[null,'#9BE564','#FFD23F','#E9DCFF'];
 const ring=seat=>RINGS[(Math.max(1,seat)-1)%RINGS.length];
 // Each is as near as it can be to the colour that seat showed: green for teal, yellow for yellow, lilac for purple.
 // On a team the ring says who you are, and the tunic and health bar say whose side you are on.
 const ink=(seat,color,teams)=>teams&&INKS[(Math.max(1,seat)-1)%INKS.length]||color;
 function paint(c,seat,x,y,w,h,color,line=2.8){
  const kind=ring(seat),round=Math.PI*(3*(w+h)-Math.sqrt((3*w+h)*(w+3*h)));
  const oval=(rx,ry)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);};
  c.save();c.setLineDash([]);
  if(kind==='double'){
   for(const gap of [line*1.35,-line*1.35]){oval(w+gap,h+gap*.7);c.lineWidth=line*1.75;c.strokeStyle='#1b1022b0';c.stroke();c.lineWidth=line*.85;c.strokeStyle=color;c.stroke();}
   c.restore();return kind;
  }
  oval(w,h);
  if(kind==='solid'){c.lineWidth=line*1.96;c.strokeStyle='#1b1022b0';c.stroke();c.lineWidth=line;c.strokeStyle=color;c.stroke();c.restore();return kind;}
  const n=kind==='dots'?14:6,step=round/n;
  if(kind==='dots')c.lineCap='round';
  // The gaps stay clear, or the dark edge would close them up again.
  const on=kind==='dots'?.01:step*.62;
  c.setLineDash([on,step-on]);c.lineWidth=line*(kind==='dots'?2.5:2.2);c.strokeStyle='#1b1022d0';c.stroke();
  c.lineWidth=line*(kind==='dots'?1.6:1.3);c.strokeStyle=color;c.stroke();c.restore();return kind;
 }
 return {LOOKS,look,ring,ink,paint,apart};
});
