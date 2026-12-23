/* Guild dioramas. Orthographic Z-up mesh renderer, with a software depth buffer for
   machines running without GPU acceleration. No texture readback in the game loop. */
(function(root){
'use strict';
const colours={
 grass:'ca8462 ffe1a1 442742 b6274a f06b40 f7af38 fff6aa 21695c 95b943 633446 4aa291 ffb761',
 roof:'c36046 fac77f 49263a 246478 48a3a5 e4983a fff2ab 246052 769e49 562b3a 71b3bc ffc384',
 bog:'467778 a5c591 212240 703160 d44c64 da8c39 f9f391 125059 5eab73 362544 64cbb6 ffe258',
 ice:'6990c5 d2f4ff 363364 57599f 8d9cdc f3b965 fff9bb 407993 b8e7eb 43416a 68c5ee e2ffff',
 dungeon:'76506a b47873 231732 8f234b e7492f da863a fff19a 493258 a44954 371b38 ec643f ffc43d',
 factory:'795160 c18365 32233d 25566c 3c8c91 d88440 fff698 395554 718368 442941 aca2a5 e49452'
};
const keys=Object.keys(root.CKGuildKit),meshes={},cache=new Map();
const S=114,tw=S*3,th=S*4,columns=4;
let gl,program,buf,failed=false,bakes=0,reason='',gpuCanvas;
let terrainChanged=()=>{};
function onTerrainChange(fn){terrainChanged=fn;}
const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a;};
function unpack(key){
 if(!meshes[key]){
  const data=Uint8Array.from(atob(root.CKGuildKit[key]),ch=>ch.charCodeAt(0));
  meshes[key]={data,p:new Int16Array(data.buffer),n:new Int8Array(data.buffer)};
 }
 return meshes[key];
}
const vert=`#version 300 es
layout(location=0) in vec4 xyzMat;
layout(location=1) in vec3 normal;
uniform vec3 pigments[12];
uniform float pitch;
uniform float wind;
out vec3 colour;
void main(){
 vec3 p=xyzMat.xyz/4096.;
 int m=int(xyzMat.w);
 vec3 n=normal/126.;
 if(wind>0.){
  float bend=sin(p.x*5.-wind)*max(0.,p.x)*smoothstep(2.19,2.41,p.z);
  p.y+=.126*bend;
  p.z+=.088*bend;
  n.z+=.10*bend;
 }
 float key=dot(n,vec3(-.51,-.38,.77));
 float sky=max(n.z,0.);
 float lit=(key>.52? .99:key>.05? .85: .62)+.115*sky;
 vec3 bounce=vec3(.075,.037,.116)*(1.-sky);
 float rim=smoothstep(.5,.95,dot(n,vec3(-.81,.36,.46)));
 vec3 c=pigments[m]*lit+bounce+vec3(.32,.18,.055)*rim;
 if(m==5)c+=vec3(.21,.17,.08)*sky;
 if(wind>0.)c+=vec3(.22,.09,.018)*(.62+.36*sin(wind*1.4))*max(0.,1.-abs(p.z-.79)*1.8);
 if(m==6)c=vec3(1.,.96,.66);
 colour=c*min(1.,.73+max(p.z,0.)*.82);
 gl_Position=vec4(p.x/1.5,(p.y*.78+p.z*pitch-.98)/2.,(p.y-.65*p.z)/4.,1.);
}`;
const frag=`#version 300 es
precision highp float;
in vec3 colour;
out vec4 result;
void main(){result=vec4(colour,1.);}`;
function init(){
 // Restoring the existing canvas keeps an old context from disabling
 // a newer one and avoids accumulating GPU surfaces on repeat losses.
 if(!gpuCanvas){
  gpuCanvas=canvas(columns*tw,Math.ceil(keys.length/columns)*th);
  gpuCanvas.addEventListener('webglcontextlost',event=>{
   event.preventDefault();failed=true;reason='GPU context lost';
   if(root.location?.protocol==='custard:')console.info('CK_CONTEXT scenery lost');
  });
  gpuCanvas.addEventListener('webglcontextrestored',()=>{
   program=null;buf=null;lastKey=null;failed=false;reason='';
   // As with the knights: the sheet comes back blank for good unless it is sized again.
   gpuCanvas.width=gpuCanvas.width;cache.clear();terrainChanged();
   if(root.location?.protocol==='custard:')console.info('CK_CONTEXT scenery restored');
  });
 }
 gl=gpuCanvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,powerPreference:'low-power'});
 if(!gl)throw Error('WebGL 2 unavailable');
 program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.SHORT,false,12,0);
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,false,12,8);
}
function gpu(c,pal){
 if(!program)init();
 if(gl.isContextLost())throw Error('Lost WebGL');
 gl.uniform1f(gl.getUniformLocation(program,'wind'),0);
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform3fv(gl.getUniformLocation(program,'pigments[0]'),pal);
 gl.uniform1f(gl.getUniformLocation(program,'pitch'),.985);
 keys.forEach((key,i)=>{
  const {data}=unpack(key);
  gl.viewport(i%columns*tw,gpuCanvas.height-(1+Math.floor(i/columns))*th,tw,th);
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/12);
 });
 if(gl.getError()!==gl.NO_ERROR)throw Error('Geometry upload failed');
 c.drawImage(gpuCanvas,0,0);
}
function software(c,pal){
 const depth=new Float32Array(tw*th);
 keys.forEach((key,index)=>{
  const {p,n}=unpack(key),img=c.createImageData(tw,th),out=img.data;
  depth.fill(Infinity);
  function point(i){
   const y=p[i+1]/4096,z=p[i+2]/4096;
   return [tw*.5+p[i]*S/4096,(2.98-y*.78-z*.985)*S,y-.65*z,z];
  }
  for(let i=0;i<p.length;i+=18){
   const [a,b,d,h]=point(i),[e,f,g,j]=point(i+6),[k,l,o,q]=point(i+12);
   const det=(e-a)*(l-b)-(f-b)*(k-a);if(Math.abs(det)<.001)continue;
   const x1=Math.min(tw-1,Math.ceil(Math.max(a,e,k))),y1=Math.min(th-1,Math.ceil(Math.max(b,f,l)));
   const m=p[i+3],s=i*2+8,nx=n[s]/126,ny=n[s+1]/126,nz=n[s+2]/126;
   const keyLight=-.51*nx-.38*ny+.77*nz,sky=Math.max(0,nz),lit=(keyLight>.52?.99:keyLight>.05?.85:.62)+.115*sky;
   const rim=Math.min(1,Math.max(0,(-.81*nx+.36*ny+.46*nz-.5)/.45));
   const rgb=[0,1,2].map(v=>255*(m===6?[1,.96,.66][v]:pal[m*3+v]*lit+[.075,.037,.116][v]*(1-sky)+[.32,.18,.055][v]*rim+(m===5?[.21,.17,.08][v]*sky:0)));
   const x0=Math.max(0,Math.floor(Math.min(a,e,k)));
   for(let y=Math.max(0,Math.floor(Math.min(b,f,l)));y<=y1;y++)for(let x=x0;x<=x1;x++){
    const u=((x+.5-a)*(l-b)-(y+.5-b)*(k-a))/det,v=((y+.5-b)*(e-a)-(x+.5-a)*(f-b))/det;
    if(u<0||v<0||u+v>1)continue;
    const z=d+(g-d)*u+(o-d)*v,t=y*tw+x;if(z>=depth[t])continue;
    depth[t]=z;
    const gain=Math.min(1,.73+.82*(h+(j-h)*u+(q-h)*v));
    for(let r=0;r<3;r++)out[t*4+r]=rgb[r]*gain;out[t*4+3]=255;
   }
  }
  c.putImageData(img,index%columns*tw,Math.floor(index/columns)*th);
 });
}
function atlas(theme){
 theme=colours[theme]?theme:'grass';
 const old=cache.get(theme);
 if(old&&!old.getContext('2d').isContextLost?.())return old;
 if(old)cache.delete(theme);
 const pal=colours[theme].split(' ').flatMap(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255));
 const a=canvas(columns*tw,Math.ceil(keys.length/columns)*th),c=a.getContext('2d');
 if(!failed)try{gpu(c,pal);}catch(e){failed=true;reason=String(e.message);}
 if(failed)software(c,pal);
 // Ink silhouette is shared by all material sets. Keep the depth and bevels inside.
 const ink=canvas(a.width,a.height),s=ink.getContext('2d');s.drawImage(a,0,0);s.globalCompositeOperation='source-in';
 s.fillStyle='#2b183c';s.fillRect(0,0,a.width,a.height);c.globalCompositeOperation='destination-over';
 for(const [x,y] of [[-3,0],[3,0],[0,-2],[0,4]])c.drawImage(ink,x,y);
 c.globalCompositeOperation='source-over';
 if(cache.size>=3)cache.delete(cache.keys().next().value);
 // A restored 2D canvas retains its dimensions but loses the atlas.
 // Ignore late signals from a surface already replaced for this theme.
 const expire=()=>{
  if(cache.get(theme)!==a)return;
  cache.delete(theme);terrainChanged();
 };
 a.oncontextlost=expire;a.oncontextrestored=expire;
 cache.set(theme,a);bakes++;return a;
}
function model(c,theme,key,x,y,w,h=w){
 const i=keys.indexOf(key);
 c.drawImage(atlas(theme),i%columns*tw,Math.floor(i/columns)*th,tw,th,x-w*1.5,y-2.98*h,3*w,4*h);
}
function wall(c,theme,t,col,row,cols,rows,size,top,lip){
 const x=(col+.5)*size,y=top+(row+.5)*size,edge=!row||row===rows-1||!col||col===cols-1;
 const accent={ice:'crystal',dungeon:'kiln',factory:'kiln',bog:'pine',roof:'spire',grass:'belfry'}[theme];
 let shape=t==='h'?'hedge':edge?((row===0||row===rows-1?col:row)%4===1?'pier':'wall'):(col+row)%3===1?accent:'pier';
 const tall=['spire','belfry','pine'].includes(shape);
 const depth=(size+lip-1.5)/size;
 const sy=depth/(tall?2.32:shape==='hedge'?1.33:shape==='crystal'||shape==='kiln'?1.59:shape==='wall'?1.61:1.675);
 c.save();c.beginPath();c.rect(x-size*.72,y-size*.5-lip,1.44*size,size+lip);c.clip();
 model(c,theme,shape,x,y+size*(.5-sy*.39),size*1.025,size*sy);c.restore();
}
function glow(c,x,y,r,colour='#ffbc5188'){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,colour);g.addColorStop(1,'#ff952300');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function skyline(c,key,w,top,t){
 c.save();c.beginPath();c.rect(0,0,w,top+t*.42);c.clip();
 const haze=c.createLinearGradient(0,0,0,top);
 haze.addColorStop(0,'#24173caa');haze.addColorStop(1,key==='ice'?'#88d8ff88':'#fbad6060');c.fillStyle=haze;c.fillRect(0,0,w,top);
 for(let i=0;i<17;i++){
  const x=(i+.25)*w/17;
  model(c,key,i%4===2?'standard':key==='factory'?'kiln':'pine',x,top+t*.17,t*(.93+(i*7%5)*.18),t*(.71+(i%3)*.12));
 }
 for(const f of [.25,.75]){
  const x=f*w;
  model(c,key,'guild',x,top+t*.12,t*1.09,t*.97);
  glow(c,x,top*.7,top*.77);
 }
 c.restore();
}
// One small moving standard, redrawn from the mesh at film cadence. Its canvas
// is shared by all instances. The static atlas stays available through context loss.
let banner,lastKey='',draws=0;
function standard(c,key,x,y,size,time){
 const tick=Math.floor(time*12),id=key+' '+tick;
 if(!time||failed||!program||gl.isContextLost())return model(c,key,'standard',x,y,size);
 if(!banner){
  banner=canvas(168,224);
  banner.oncontextlost=banner.oncontextrestored=()=>{lastKey=null};
 }
 if(banner.getContext('2d').isContextLost?.())return model(c,key,'standard',x,y,size);
 if(id!==lastKey){
  const pal=(colours[key]||colours.grass).split(' ').flatMap(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255));
  const w=banner.width,h=banner.height,b=banner.getContext('2d'),{data}=unpack('standard');
  gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,w,h);gl.viewport(0,0,w,h);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform3fv(gl.getUniformLocation(program,'pigments[0]'),pal);
  gl.uniform1f(gl.getUniformLocation(program,'pitch'),.952);
  gl.uniform1f(gl.getUniformLocation(program,'wind'),1+tick/3);
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);
  gl.drawArrays(gl.TRIANGLES,0,data.length/12);
  gl.disable(gl.SCISSOR_TEST);
  b.clearRect(0,0,w,h);b.drawImage(gpuCanvas,0,gpuCanvas.height-h,w,h,0,0,w,h);
  draws++;lastKey=id;
 }
 c.drawImage(banner,x-size*1.5,y-2.98*size,size*3,size*4);
}
root.CKGilded={model,wall,skyline,glow,standard,onTerrainChange,stats:()=>({renderer:failed?'software':program?'webgl2':'cold',reason,bakes,draws,models:keys.length,atlases:cache.size})};
})(window);
