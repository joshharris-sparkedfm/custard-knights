() => {
 const rig=window.auditRig,g=CK.cosmeticGrid();
 rig.init();
 const gl=rig.gl(),P=gl.getParameter(gl.CURRENT_PROGRAM);
 const model=gl.createVertexArray();
 // The original attributes are stored on the default VAO.
 function target(width,height,depth){
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
  function texture(format,attachment){
   const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
   gl.texStorage2D(gl.TEXTURE_2D,1,format,width,height);
   for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,gl.TEXTURE_2D,t,0);
   return t;
  }
  const c=texture(depth?gl.RGBA8:gl.RGBA16UI,gl.COLOR_ATTACHMENT0),d=depth?texture(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT):null;
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Audit framebuffer unavailable');
  return {f,c,d};
 }
 const scratch=target(64,64,true),atlas=target(4096,4096,true),summary=target(128,32,false);
 const proc=gl.createProgram();
 function shader(kind,s){
  const h=gl.createShader(kind);gl.shaderSource(h,s);gl.compileShader(h);
  if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));
  gl.attachShader(proc,h);
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`);
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 precision highp int;
 uniform highp sampler2D depths;
 uniform highp sampler2D paint;
 uniform int startAt;
 uniform bool compare;
 layout(location=0) out uvec4 counts;
 ivec2 origin(int n){return ivec2((n%64)*64,4096-64-(n/64)*64);}
 void main(){
  int j=int(gl_FragCoord.x)+128*int(gl_FragCoord.y);
  int i=compare?(j*9269+8411)%1182720:startAt+j;
  int k=i/35840*104;
  ivec2 head=origin(k+i/448%80),base=origin(k+80+i/56%8);
  ivec2 badge=origin(k+88+i%8),blade=origin(k+96+i/8%7),mount=origin(k+103);
  uint area=0u,hat=0u,sword=0u,border=0u,diff=0u;
  float light=0.;
  for(int y=0;y<64;y++)for(int x=0;x<64;x++){
   ivec2 p=ivec2(x,y);
   float a=texelFetch(depths,base+p,0).r,b=texelFetch(depths,head+p,0).r;
   float c=texelFetch(depths,badge+p,0).r,d=texelFetch(depths,blade+p,0).r;
   float e=texelFetch(depths,mount+p,0).r;
   float hit=min(e,min(min(a,b),min(c,d)));
   if(hit>=1.){
    if(compare&&texelFetch(paint,origin(3432+j)+p,0).a>.5)diff++;
    continue;
   }
   ivec2 tile=hit==e?mount:hit==d?blade:hit==c?badge:hit==b?head:base;
   vec4 col=texelFetch(paint,tile+p,0);
   if(compare&&any(greaterThan(abs(col-texelFetch(paint,origin(3432+j)+p,0)),vec4(.012))))diff++;
   area++;if(hit==b&&hit!=e)hat++;if(hit==d&&hit!=e)sword++;
   if(x==0||x==63||y==0||y==63)border=1u;
   light+=dot(col.rgb,vec3(.2126,.7152,.0722));
  }
  counts=uvec4(area,hat,sword,compare?diff:border*256u+uint(light*255./max(1.,float(area))));
 }`);
 gl.linkProgram(proc);if(!gl.getProgramParameter(proc,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(proc));
 const pixels=new Uint16Array(4096*4);
 function read(offset,reference,rows){
  gl.uniform1i(gl.getUniformLocation(proc,'startAt'),offset);
  gl.uniform1i(gl.getUniformLocation(proc,'compare'),+reference);
  gl.viewport(0,0,128,rows);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.readPixels(0,0,128,rows,gl.RGBA_INTEGER,gl.UNSIGNED_SHORT,pixels);
  const error=gl.getError();if(error||gl.isContextLost())throw Error('GPU readback '+error);
 }
 function build({house,mount,reverse,skin,victory,role}){
  gl.bindVertexArray(null);gl.useProgram(P);gl.disable(gl.DITHER);gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,atlas.f);
  const actors=[];
  function make(p,h=0,c=0,b=0,m=0,testGroup=null){
   const e=CK.mkKnight({id:1,house,face:reverse?4.22:1.18,color:g.color[p%11],
    kit:{helm:g.helm[Math.floor(h/10)],visor:g.visor[Math.floor(h/5)%2],plume:g.plume[h%5],metal:g.metal[Math.floor(p/11)]},
    cape:g.cape[c],blade:g.blade[b],emblem:g.emblem[m]});
   if(role){e.regimentRole=role;e.factionSpriteCache=true;}
   e.chickSkin=skin;e.testGroup=testGroup;e.walk=.65;e.vx=reverse?105:0;
   actors.push(e);
  }
  for(let p=0;p<33;p++){
   for(let h=0;h<80;h++)make(p,h,0,0,0,0);
   for(let c=0;c<8;c++)make(p,0,c,0,0,1);
   for(let m=0;m<8;m++)make(p,0,0,0,m,2);
   for(let b=0;b<7;b++)make(p,0,0,b,0,3);
   make(p,0,0,0,0,4);
  }
  for(let j=0;j<128;j++){
   const i=(j*9269+8411)%1182720;
   make(Math.floor(i/35840),Math.floor(i/448)%80,Math.floor(i/56)%8,Math.floor(i/8)%7,i%8);
  }
  if(!rig.prepare(actors,1,false,{scratch:scratch.f,dest:atlas.f,mounted:()=>mount,winner:()=>victory}))throw Error('prepare '+JSON.stringify(rig.stats()));
  gl.bindFramebuffer(gl.FRAMEBUFFER,summary.f);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(model);gl.useProgram(proc);
  for(const [i,name,t] of [[0,'paint',atlas.c],[1,'depths',atlas.d]]){
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(gl.getUniformLocation(proc,name),i);
  }
  read(0,true,1);
  let diff=0,max=0;for(let j=0;j<128;j++){
   if(!pixels[j*4])throw Error('empty render');
   diff+=pixels[j*4+3];max=Math.max(max,pixels[j*4+3]);
  }
  return {references:128,diff,max};
 }
 function scan(start,n){
  const r={checked:0,minimum:4096,maximum:0,minLight:255,maxLight:0,missingHead:0,hiddenWeapon:0,cropped:0,invalid:0,examples:[]};
  for(let i=0;i<n;i+=4096){
   const size=Math.min(n-i,4096);read(start+i,false,Math.ceil(size/128));
   for(let j=0;j<size;j++){
    const area=pixels[j*4],head=pixels[j*4+1],blade=pixels[j*4+2],l=pixels[j*4+3],light=l%256;
    r.checked++;r.minimum=Math.min(r.minimum,area);r.maximum=Math.max(r.maximum,area);
    r.minLight=Math.min(r.minLight,light);r.maxLight=Math.max(r.maxLight,light);
    if(!head)r.missingHead++;if(!blade){r.hiddenWeapon++;if(r.examples.length<3)r.examples.push({i:start+i+j,blade:Math.floor((start+i+j)/8)%7,emblem:(start+i+j)%8});}if(l>=256)r.cropped++;
    if(area<140||area>2200||light<30||light>235||!head||l>=256){
     r.invalid++;if(r.examples.length<3)r.examples.push({index:start+i+j,area,head,blade,light,border:l>=256});
    }
   }
  }
  return r;
 }
 return {build,scan};
}