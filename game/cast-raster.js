/* Depth-buffered CPU path for a missing or interrupted WebGL device.
   Uses the live Blender meshes, attachment matrices and animation clock.
   Each tile owns its depth buffer. Transparent pixels never cover a neighbour. */
(function(root){
'use strict';
const {min,max,abs,cos,sin,sqrt,floor,ceil}=Math;
const clamp=x=>max(0,min(1,x));
function ease(x){x=clamp(x);return x*x*(3-2*x);}
const colours=['d43d40','adb9d4','6e82a6','444861','632e20','ffab21','ffe6ad','f29424','e81f19','b05c28','f29c47','1c9ebd','ffedcc','d9212e','0f091b','fff5d3','0f0319','542429','f55954','21617a','c26e2f','fff8e8','4d375e','784e7d','ffbd29','0c081b','372346'];
const parse=s=>parseInt(String(s||'ebad42').replace('#',''),16);
// Narrow figures occupy only a few dozen pixels. Cluster vertices within
// each material and bone, keeping the rig and full-resolution contact data.
// Never collapse the string, the shaft or a weapon into the hand.
function simplify(data,spacing){
 const a=new Int16Array(data.v.buffer,data.v.byteOffset,data.v.byteLength/2),b=new Int8Array(data.v.buffer,data.v.byteOffset,data.v.byteLength);
 const groups=[],cells=new Map(),map=new Uint16Array(b.length/12);
 for(let i=0,j=0;i<b.length;i+=12,j+=6){
  // Three signed 10-bit cells plus the two 8-bit labels fit exactly
  // in a Number. Spacing >= 96 keeps even Int16 extrema in range.
  const id=(((b[i+6]*256+b[i+7])*1024+Math.round(a[j]/spacing))*1024+Math.round(a[j+1]/spacing))*1024+Math.round(a[j+2]/spacing);
  let k=cells.get(id);
  if(k==null){k=groups.length;cells.set(id,k);groups.push([0,0,0,b[i+6],b[i+7],0,0,0,0,0]);}
  const v=groups[k];v[0]+=a[j];v[1]+=a[j+1];v[2]+=a[j+2];v[5]+=b[i+8];v[6]+=b[i+9];v[7]+=b[i+10];v[8]+=data.v[i+11];v[9]++;
  map[i/12]=k;
 }
 const v=new Uint8Array(groups.length*12),coords=new Int16Array(v.buffer);
 for(let i=0;i<groups.length;i++){
  const g=groups[i],j=i*12,n=g[9];
  for(let k=0;k<3;k++)coords[i*6+k]=Math.round(g[k]/n);
  v[j+6]=g[3];v[j+7]=g[4];
  for(let k=0;k<3;k++)v[j+8+k]=Math.round(g[5+k]/n);
  v[j+11]=Math.round(g[8]/n);
 }
 const idx=[];
 for(let i=0;i<data.idx.length;i+=3){
  const p=map[data.idx[i]],q=map[data.idx[i+1]],r=map[data.idx[i+2]];
  if(p!==q&&q!==r&&p!==r)idx.push(p,q,r);
 }
 return idx.length?{v,idx:new Uint16Array(idx)}:data;
}
function create(fetchMesh){
 const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d',{willReadFrequently:true});
 sheet.width=1536;sheet.height=1440;
 const meshes=new Map(),tiles=new Map(),palette=colours.map(parse);
 let length=0,points,buffer,depth,w,half,unit,eye,slope,projected,skin,actor,joints;
 let triangles=0,casts=0,water=0,lamp,lightR,lightG,lightB;
 function mesh(key,lod){
  const id=key+':'+lod;
  if(!meshes.has(id)){
   let data=fetchMesh(key);
   if(data&&lod&&data.idx.length>330&&!key.startsWith('bow_')){
    // Keep the grip, arrow and cutting edges at a finer spacing.
    const cell=/^(held_|blade_|forged|hilt)/.test(key)?110:lod;
    data=simplify(data,cell);
   }
   if(!data)return null;
   const n=data.v.length/12;
   if(n>length){length=n;points=new Float32Array(n*6);}
   meshes.set(id,{v:new Int16Array(data.v.buffer,data.v.byteOffset,data.v.byteLength/2),b:new Int8Array(data.v.buffer,data.v.byteOffset,data.v.byteLength),idx:data.idx});
  }
  return meshes.get(id);
 }
 function project(m){
  const {v,b}=m,mat=joints,angle=skin.t,move=skin.speed;
  for(let i=0,k=0;i<b.length;i+=12,k+=6){
   let x=v[k]/4096,y=v[k+1]/4096,z=v[k+2]/4096;
   const material=b[i+6];let link=b[i+7];
   if(link===15||link===16){
    z-=max(0,skin.pull)*(link===15?clamp(1-abs(x)/.823):1);link=6;
   }else if(link===8){
    const u=clamp((1.04-z)/.8);
    y+=u*u*(move*.39+.054*sin(angle*(3+1.8*move)+x*6-u*2.3)+.062*cos(x*11));
    z+=u*move*(.14+.06*cos(x*6+angle*6));
   }else if(link===9){
    const a=max(z-1.99,0);x+=a*(.06*sin(angle*3.1)+skin.sway);y+=a*move*.31;
   }else if(link===10&&skin.ride&&!skin.bird){
    const tip=ease((-x-1)/.65);
    y+=tip*(.135+.34*move)*sin(angle*3.6+x*2.3);z+=tip*move*.17;
    const pitch=ease((x-.25)/.64)*ease((z+.2)/.52)*(.028*sin(angle*2.1)+skin.sway);
    const dx=x-.59,dz=z-.13;
    x=.59+dx*cos(pitch)+dz*sin(pitch);z=.13-dx*sin(pitch)+dz*cos(pitch);
   }
   const j=16*link;
   let X=mat[j]*x+mat[j+4]*y+mat[j+8]*z+mat[j+12];
   let Y=mat[j+1]*x+mat[j+5]*y+mat[j+9]*z+mat[j+13];
   let Z=mat[j+2]*x+mat[j+6]*y+mat[j+10]*z+mat[j+14];
   if(skin.pull>=0&&(link===3||link===4)){
    const side=link===3?-.5:.5,f=ease((z-.68)/.29);
    X+=((mat[0]-mat[j])*side+mat[8]-mat[j+8]+mat[12]-mat[j+12])*f;
    Y+=((mat[1]-mat[j+1])*side+mat[9]-mat[j+9]+mat[13]-mat[j+13])*f;
    Z+=((mat[2]-mat[j+2])*side+mat[10]-mat[j+10]+mat[14]-mat[j+14])*f;
   }
   points[k]=half+X*unit;points[k+1]=half+(eye-Y*slope-Z*projected)*unit;
   points[k+2]=Y*projected-Z*slope;
   const a=b[i+8],d=b[i+9],h=b[i+10];
   let nx=mat[j]*a+mat[j+4]*d+mat[j+8]*h;
   const ny0=mat[j+1]*a+mat[j+5]*d+mat[j+9]*h,nz0=mat[j+2]*a+mat[j+6]*d+mat[j+10]*h;
   let ny=ny0*slope+nz0*projected,nz=ny0*projected-nz0*slope;
   const norm=(nz>0?-1:1)/(sqrt(nx*nx+ny*ny+nz*nz)||1);
   nx*=norm;ny*=norm;nz*=norm;
   const metal=material===1||material===2||material===3||material===7;
   const f=ease((-.51*nx+.727*ny-.46*nz+.26)/1.06),rim=(1+nz)**2;
   const occ=1-.49*(b[i+11]&255)/255;
   const fill=occ*(1-.32*rim)*(link===1||link===2?.88:1)*(1+lamp.key*(lamp.key>0?.12:.30))*(1+lamp.pool*(.09+.17*f));
   let colour=palette[material]??0x694236,shine=0;
   if(material===6&&skin.bird&&link>=10)colour=skin.bird===3?0xfd9423:skin.bird===2?0xffd933:0xfbe8cb;
   if(link===8&&skin.cloth)colour=skin.cloth===1?(material===6?0x1c4f82:0xf2d4a3):(material===6?0x3d1c17:0xad5426);
   if(metal){
    const spec=max(0,-.302*nx+.428*ny-.852*nz);
    const glint=max(0,.8*nx+.458*ny-.39*nz);
    const s2=spec*spec,s4=s2*s2,s8=s4*s4,s16=s8*s8,g2=glint*glint,g4=g2*g2;
    shine=190*s16*s16*s8+87*g4*g4*g4*g2+35*max(0,1-abs(-2*nz*ny-.08)*3.1)+(link===6&&material!==7?50:0);
   }
   if(metal&&link===7&&actor.house){
    const band=ease((cos(z*38)-.975)/.023);
    shine+=35*band;
   }
   const warm=actor.storyPose?rim*max(0,ny-.42*nx+.5):0;
   const edge=actor.house&&link<8&&link!==6&&metal?(lamp.field?96:62)*rim:0;
   const cool=(rim*.46+.063)*ease((nx+.34*ny+.13)/1.01);
   const light=cool-.11*(1-f)+lamp.pool*(.16*f+rim*(metal?.135:.035));
   const sun=max(0,lamp.key)*(43*max(0,-.4*nx+.747*ny+.534*nz)+92*rim);
   const lit=material===14||material===15||material===16||material===24;
   const visor=material===2&&link!==6?.67:1;
   const down=max(-ny,0),top=rim*max(0,ny-.29*nx);
   points[k+3]=lit?colour>>16:fill*((colour>>16)*visor*(.379+.80*f)+shine+down*46+warm*111+top*149+edge*(actor.house==='rice'?.29:1)+lightR*light+sun);
   points[k+4]=lit?(colour>>8)&255:fill*(((colour>>8)&255)*visor*(.372+.69*f)+shine*.9+down*23+warm*51+top*94+edge*(actor.house==='angel'?.39:.72)+lightG*light+sun*.78);
   points[k+5]=lit?colour&255:fill*((colour&255)*visor*(.54+.42*f)+shine*.83+down*13+warm*19+top*59+edge*(actor.house==='custardia'?.19:actor.house==='angel'?.59:.94)+lightB*light+sun*.41);
   if(skin.ride&&!skin.bird&&link>=10&&material!==24){
    const grey=.2126*points[k+3]+.7152*points[k+4]+.0722*points[k+5];
    for(let channel=3;channel<=5;channel++)points[k+channel]=(.65*points[k+channel]+.35*grey)*.86;
   }
   if(link===14&&!skin.ride&&!skin.bird&&material===6){
    points[k+3]=.36*points[k+3]+162;points[k+4]=.36*points[k+4]+132;points[k+5]=.36*points[k+5]+90;
   }
  }
 }
 // Interpolate colour and depth in the orthographic camera's screen space.
 function raster(idx){
  const p=points,limit=w-1;
  triangles+=idx.length/3;
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i]*6,b=idx[i+1]*6,c=idx[i+2]*6;
   const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],cx=p[c],cy=p[c+1];
   const x0=max(0,ceil(min(ax,bx,cx)-.5)),x1=min(limit,floor(max(ax,bx,cx)-.5));
   if(x0>x1)continue;
   const y0=max(0,ceil(min(ay,by,cy)-.5)),y1=min(limit,floor(max(ay,by,cy)-.5));
   if(y0>y1)continue;
   const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
   if(abs(det)<.00001)continue;
   const du=(cy-ay)/det,dv=(ay-by)/det,su=(ax-cx)/det,sv=(bx-ax)/det;
   for(let y=y0;y<=y1;y++){
    let u=(x0+.5-ax)*du+(y+.5-ay)*su,v=(x0+.5-ax)*dv+(y+.5-ay)*sv;
    for(let x=x0,q=y*w+x0;x<=x1;x++,q++,u+=du,v+=dv){
     const r=1-u-v;
     if(r<-.00001||u<-.00001||v<-.00001)continue;
     const z=p[a+2]*r+p[b+2]*u+p[c+2]*v;
     if(z>=depth[q])continue;
     let blend=0,spark=0;
     if(water>0){
      // Recover post-joint altitude from screen height and depth using
      // the inverse camera rotation. Only wet fragments pay for the wave.
      const altitude=(eye+(half-y-.5)/unit)*projected-z*slope;
      if(altitude<.231*water+.038){
       const line=water*(.205+.026*sin((x+.5-half)*13/unit+z*5));
       if(altitude<line*.58)continue;
       blend=(1-ease((altitude-line)/.038))*.72*water;
       spark=water*(1-ease(abs(altitude-line)/.026));
      }
     }
     depth[q]=z;
     const off=q*4;
     buffer[off]=p[a+3]*r+p[b+3]*u+p[c+3]*v;
     buffer[off+1]=p[a+4]*r+p[b+4]*u+p[c+4]*v;
     buffer[off+2]=p[a+5]*r+p[b+5]*u+p[c+5]*v;
     if(blend||spark){
      buffer[off]=buffer[off]*(1-blend)+36*blend+71*spark;
      buffer[off+1]=buffer[off+1]*(1-blend)+130*blend+110*spark;
      buffer[off+2]=buffer[off+2]*(1-blend)+158*blend+102*spark;
     }
     buffer[off+3]=255;
    }
   }
  }
 }
 function paint(e,parts,pose,mat,detail,x,y,size,skinTone,lod,lighting){
  lamp=lighting;water=e.waterDepth||0;
  const sky=parse(lamp.sky);
  lightR=sky>>16;lightG=sky>>8&255;lightB=sky&255;
  if(!tiles.has(size)){
   if(tiles.size>=4)tiles.clear();
   tiles.set(size,{image:ctx.createImageData(size,size),depth:new Float32Array(size*size)});
  }
  const tile=tiles.get(size);
  buffer=tile.image.data;depth=tile.depth;buffer.fill(0);depth.fill(Infinity);
  skin=pose;actor=e;joints=mat;w=size;half=size*.5;unit=half/(2.56+.67*(skin.wide?1:skin.ride));
  eye=.91+.67*skin.ride;slope=detail?.225:.42;projected=sqrt(1-slope*slope);
  palette[0]=parse(e.color);palette[8]=parse(skinTone);
  const metal=e.regimentBot&&e.house==='custardia'?0xb78653:e.kit?.metal==='dark'?0x514765:e.kit?.metal==='gold'?0xeca943:0x96a7bc;
  for(const key of parts){
   const m=mesh(key,lod);if(!m)continue;
   palette[1]=palette[2]=key.startsWith('blade_')||key==='forged'||key.startsWith('held_')?0xadb9d4:metal;
   project(m);raster(m.idx);
  }
  ctx.putImageData(tile.image,x,y);casts++;actor=null;
 }
 return {sheet,paint,stats:()=>({casts,triangles,meshes:meshes.size})};
}
root.CKCastRaster={create};
})(window);
