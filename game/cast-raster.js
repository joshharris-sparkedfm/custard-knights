/* Depth-buffered CPU path for a missing or interrupted WebGL device.
   Uses the live Blender meshes, attachment matrices and animation clock.
   Each tile owns its depth buffer. Transparent pixels never cover a neighbour. */
(function(root){
'use strict';
const {min,max,abs,cos,sin,sqrt,floor,ceil}=Math;
const clamp=x=>max(0,min(1,x));
function ease(x){x=clamp(x);return x*x*(3-2*x);}
const colours=['d43d40','adb9d4','6e82a6','444861','632e20','ffab21','ffe6ad','f29424','e81f19','b05c28','f29c47','1c9ebd','ffedcc','d9212e','0f091b','fff5d3','0f0319','542429','f55954','21617a','c26e2f','fff8e8','4d375e','784e7d','ffbd29','0c081b','372346','ea701a','732b12','f7bf54','457d2e','ada145','e6b880'];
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
 const sheet=document.createElement('canvas'),main=sheet.getContext('2d',{willReadFrequently:true});
 sheet.width=1536;sheet.height=1440;
 // A short party needs at most two rows of 100px cells and a 180px
 // player row. Avoid copying the full army sheet after each canvas draw.
 let arena,ctx=main;
 function surface(small){
  if(!small){ctx=main;return sheet;}
  if(!arena){
   const canvas=document.createElement('canvas');
   canvas.width=1000;canvas.height=384;
   const context=canvas.getContext('2d',{willReadFrequently:true});
   if(!context){ctx=main;return sheet;}
   arena={canvas,context};
  }
  ctx=arena.context;
  return arena.canvas;
 }
 const meshes=new Map(),tiles=new Map(),palette=colours.map(parse);
 let length=0,points,buffer,depth,w,half,unit,eye,slope,projected,skin,actor,joints;
 let triangles=0,casts=0,water=0,lamp,lightR,lightG,lightB,coat=0,trim=0,tuft=0;
 function mesh(key,lod){
  const id=key+':'+lod;
  if(!meshes.has(id)){
   let data=fetchMesh(key);
   if(data&&lod&&data.idx.length>330&&!key.startsWith('bow_')){
    // Keep the grip, arrow and cutting edges at a finer spacing.
    const cell=/^(held_|blade_|forged|hilt)/.test(key)?110:key.endsWith('_face')?170:lod;
    data=simplify(data,cell);
   }
   if(!data)return null;
   const n=data.v.length/12;
   if(n>length){length=n;points=new Float32Array(n*6);}
   meshes.set(id,{v:new Int16Array(data.v.buffer,data.v.byteOffset,data.v.byteLength/2),b:new Int8Array(data.v.buffer,data.v.byteOffset,data.v.byteLength),idx:data.idx});
  }
  return meshes.get(id);
 }
 const finishes={custardia:[1,.67,.19],rice:[.29,.78,.94],angel:[1,.39,.59]};
 let enamel=null;
 // The high-detail path samples the same window, candle, enamel and
 // velvet response as the hall shader, once per vertex. No per-pixel
 // lighting or extra passes are needed on the software depth buffer.
 function shoulder(v){
  if(v<=222)return v;
  return 222+33*(v-222)/(v-189);
 }
 function portrait(k,m,link,colour,nx,ny,nz,z,height,occ,shiny){
  if(m===14||m===15||m===16){
   const visor=m===14&&link===7?(.31+.69*max(0,-.51*nx+.727*ny-.46*nz)):0;
   points[k+3]=m===15?255:(colour>>16)+24*visor;
   points[k+4]=m===15?245:(colour>>8&255)+13*visor;
   points[k+5]=m===15?212:(colour&255)+29*visor;
   return;
  }
  const dot=-.51*nx+.727*ny-.46*nz,f=max(0,dot),key=ease((dot+.26)/1.06);
  const grazing=clamp(1+nz),square=grazing*grazing,rim=square*grazing,down=max(-ny,0);
  const rx=-2*nx*nz,ry=-2*ny*nz;
  const br=(colour>>16)*(m===2&&link!==6?.65:1);
  const bg=(colour>>8&255)*(m===2&&link!==6?.69:1);
  const bb=(colour&255)*(m===2&&link!==6?.81:1);
  let red=br*(.38+.78*key)+30*down;
  let green=bg*(.365+.695*key)+12*down;
  let blue=bb*(.55+.38*key)+7*down;
  if(shiny){
   const horizon=.81+.24*ease((ry+.055)/.11);
   const line=.21*max(0,1-abs(ry-.08)*5);
   const s=max(0,-.3*nx+.426*ny-.853*nz),s2=s*s,s4=s2*s2,s8=s4*s4,s16=s8*s8;
   const spec=m===3?s16*s4:s16*s16*s16*s8*s4;
   const g=max(0,.797*nx+.457*ny-.389*nz),g2=g*g,g4=g2*g2,g8=g4*g4;
   const sky=g8*g8*g2,side=ease((abs(rx)-.83)/.09)*(.35+.65*f);
   const blade=link===6&&m!==7?.42+.58*abs(nx):0;
   red=red*horizon+br*line+189*spec+72*sky+107*side+71*blade;
   green=green*horizon+bg*line+166*spec+84*sky+79*side+87*blade;
   blue=blue*horizon+bb*line+117*spec+123*sky+61*side+107*blade;
   if(enamel&&m!==7&&link<8&&link!==6){
    const edge=square*65,band=link===7&&m!==3?.57*ease((cos(z*38)-.975)/.023):0;
    const weight=m===3?.58:band,shine=edge*(1-weight)+255*weight*(m===3?.51+.69*f:.62+.46*f);
    red=red*(1-weight)+enamel[0]*shine;
    green=green*(1-weight)+enamel[1]*shine;
    blue=blue*(1-weight)+enamel[2]*shine;
   }
  }
  const top=rim*max(0,ny-.29*nx);
  red+=204*top;green+=120*top;blue+=51*top;
  const contact=link===0?1-.23*ease((z-.7)/.49):link===1||link===2?.88:1;
  red*=contact;green*=contact;blue*=contact;
  if(actor.storyPose){
   const back=square*ease((ny-.42*nx+.66)/1.49),left=max(0,-nx);
   red=1.028*red+120*back+12*left;
   green=.962*green+55*back+4*left;
   blue=.898*blue+14*back+13*left;
  }
  if(m===22||m===23||m===26){
   red+=12+47*rim;green+=11+34*rim;blue+=18+38*rim;
  }else if(m===24){red=255+31*f;green=168+74*f;blue=24+110*f;}
  else if(m===25){const face=.83+.49*max(0,ny);red=br*face;green=bg*face;blue=bb*face;}
  const panes=shiny?(1-ease((abs(abs(rx+.04)-.43)-.09)/.07))*ease((ry-.05)/.26)*(1-ease((ry-.64)/.29)):0;
  const cool=(rim*.46+.063)*ease((nx+.34*ny+.13)/1.01)+panes*.23;
  const bounce=ease((-ny-.21)/.77),dusk=.19*(1-f),fill=occ*(1-.47*rim);
  red=(red*(1-dusk*(1-lightR/255))+lightR*cool+36*bounce)*fill*(.91+.17*f);
  green=(green*(1-dusk*(1-lightG/255))+lightG*cool+15*bounce)*fill*(.875+.105*f);
  blue=(blue*(1-dusk*(1-lightB/255))+lightB*cool+6*bounce)*fill*(.93-.1*f);
  const halo=ease((height-.1)/.52)*grazing*sqrt(grazing),warm=ease((-nx+.46*ny-.05)/.82);
  red+=halo*(43+199*warm);green+=halo*(77+53*warm);blue+=halo*(122-81*warm);
  if(shiny){
   const d=abs(abs(rx)-.56),window=(1-ease((d-.115)/.055))*ease((ry-.08)/.14)*(1-ease((ry+d-.72)/.19))*(.64+.36*ease((d-.004)/.035));
   const v=max(0,-.582*rx-.251*ry-.773*(1-2*nz*nz)),v2=v*v,v4=v2*v2,v8=v4*v4,v16=v8*v8,candle=v16*v16*v16*v4;
   red+=38*window+201*candle;green+=61*window+102*candle;blue+=87*window+23*candle;
  }
  points[k+3]=shoulder(red);points[k+4]=shoulder(green);points[k+5]=shoulder(blue);
 }
 // Where the crackling caught the heat. Broader than the shader's, to survive a colour
 // per corner. It never moves, so work it out once.
 function scorch(m){
  if(m.burnt)return m.burnt;
  const {v,b}=m,out=m.burnt=new Float32Array(b.length/12);
  for(let i=0,k=0;i<b.length;i+=12,k+=6){
   const x=v[k]/4096,y=v[k+1]/4096,z=v[k+2]/4096;
   const hot=sin(x*7.3+1.6*sin(y*5.1))*sin(y*7.3+1.6*sin(z*5.1+2.1))*sin(z*7.3+1.6*sin(x*5.1+4.2));
   out[i/12]=min(.9,(b[i+11]&255)/176+.85*ease((hot-.03)/.36));
  }
  return out;
 }
 function project(m){
  const {v,b}=m,mat=joints,angle=skin.t,move=skin.speed,out=points;
  // These vary by fighter, never by vertex. Keep the order of operations
  // on the normals and colour channels identical to the portrait path.
  const house=actor.house,story=actor.storyPose,field=lamp.field,pool=lamp.pool;
  const counter=field?clamp((actor.riposte||0)*5):0;
  const keyGain=1+lamp.key*(lamp.key>0?.12:.30),keySun=max(0,lamp.key);
  const edgeR=house==='rice'?.29:1,edgeG=house==='angel'?.39:.72;
  const edgeB=house==='custardia'?.19:house==='angel'?.59:.94;
  const horse=skin.ride&&!skin.bird,pull=skin.pull,sway=skin.sway;
  for(let i=0,k=0;i<b.length;i+=12,k+=6){
   let x=v[k]/4096,y=v[k+1]/4096,z=v[k+2]/4096;
   const material=b[i+6];let link=b[i+7];
   if(link===15||link===16){
    z-=max(0,pull)*(link===15?clamp(1-abs(x)/.823):1);link=6;
   }else if(link===8){
    const u=clamp((1.04-z)/.8);
    y+=u*u*(move*.39+.054*sin(angle*(3+1.8*move)+x*6-u*2.3)+.062*cos(x*11));
    z+=u*move*(.14+.06*cos(x*6+angle*6));
   }else if(link===9){
    const a=max(z-1.99,0);x+=a*(.06*sin(angle*3.1)+sway);y+=a*move*.31;
   }else if(link===10&&horse){
    const tip=ease((-x-1)/.65);
    y+=tip*(.135+.34*move)*sin(angle*3.6+x*2.3);z+=tip*move*.17;
    const pitch=ease((x-.25)/.64)*ease((z+.2)/.52)*(.028*sin(angle*2.1)+sway);
    const dx=x-.59,dz=z-.13;
    x=.59+dx*cos(pitch)+dz*sin(pitch);z=.13-dx*sin(pitch)+dz*cos(pitch);
   }
   const j=16*link;
   let X=mat[j]*x+mat[j+4]*y+mat[j+8]*z+mat[j+12];
   let Y=mat[j+1]*x+mat[j+5]*y+mat[j+9]*z+mat[j+13];
   let Z=mat[j+2]*x+mat[j+6]*y+mat[j+10]*z+mat[j+14];
   if(pull>=0&&(link===3||link===4)){
    const side=link===3?-.5:.5,f=ease((z-.68)/.29);
    X+=((mat[0]-mat[j])*side+mat[8]-mat[j+8]+mat[12]-mat[j+12])*f;
    Y+=((mat[1]-mat[j+1])*side+mat[9]-mat[j+9]+mat[13]-mat[j+13])*f;
    Z+=((mat[2]-mat[j+2])*side+mat[10]-mat[j+10]+mat[14]-mat[j+14])*f;
   }
   out[k]=half+X*unit;out[k+1]=half+(eye-Y*slope-Z*projected)*unit;
   out[k+2]=Y*projected-Z*slope;
   const a=b[i+8],d=b[i+9],h=b[i+10];
   let nx=mat[j]*a+mat[j+4]*d+mat[j+8]*h;
   const ny0=mat[j+1]*a+mat[j+5]*d+mat[j+9]*h,nz0=mat[j+2]*a+mat[j+6]*d+mat[j+10]*h;
   let ny=ny0*slope+nz0*projected,nz=ny0*projected-nz0*slope;
   const hen=skin.bird&&(link>=10||!skin.ride),size=sqrt(nx*nx+ny*ny+nz*nz)||1;
   // Fold a normal that has just passed the silhouette back at the edge, or it is
   // lit from behind and sparkles. A cape is one sheet, so its back is a real back.
   if(link!==8&&nz>0&&nz<size*.5)nz=-nz;
   const norm=(nz>0?-1:1)/size;
   nx*=norm;ny*=norm;nz*=norm;
   const metal=material===1||material===2||material===3||material===7;
   const occ=1-.49*(b[i+11]&255)/255;
   let colour=(material===8&&link===9?tuft:palette[material])??0x694236,shine=0;
   if(hen&&material===6)colour=coat;else if(hen&&material===10)colour=trim;
   if(link===8&&(material===0||material===6)&&skin.cloth)colour=skin.cloth===1?(material===6?0x1c4f82:0xf2d4a3):(material===6?0x3d1c17:0xad5426);
   if(slope===.225&&!(horse&&link>=10)&&link!==14){
    portrait(k,material,link,colour,nx,ny,nz,z,Z,occ,metal);
    continue;
   }
   const f=ease((-.51*nx+.727*ny-.46*nz+.26)/1.06),rim=(1+nz)**2;
   const fill=occ*(1-(hen?.10:.32)*rim)*(link===1||link===2?.88:1)*keyGain*(1+pool*(.09+.17*f));
   if(metal){
    const spec=max(0,-.302*nx+.428*ny-.852*nz);
    const glint=max(0,.8*nx+.458*ny-.39*nz);
    const s2=spec*spec,s4=s2*s2,s8=s4*s4,s16=s8*s8,g2=glint*glint,g4=g2*g2;
    shine=190*s16*s16*s8+87*g4*g4*g4*g2+35*max(0,1-abs(-2*nz*ny-.08)*3.1)+(link===6&&material!==7?50:0);
   }
   // Crackling and gravy keep their wet highlight on the software path too.
   if(material===27||material===28){
    const spec=max(0,-.302*nx+.428*ny-.852*nz),s4=spec*spec*spec*spec,s8=s4*s4;
    shine=(material===27?150:120)*s8*s8*s8*s8+(material===27?40:24)*s8;
   }
   if(metal&&link===7&&house){
    const band=ease((cos(z*38)-.975)/.023);
    shine+=35*band;
   }
   const warm=story?rim*max(0,ny-.42*nx+.5):0;
   const edge=house&&link<8&&link!==6&&metal?(field?96:62)*rim:0;
   const cool=(rim*.46+.063)*ease((nx+.34*ny+.13)/1.01);
   const light=cool-.11*(1-f)+pool*(.16*f+rim*(metal?.135:.035));
   const sun=keySun*(43*max(0,-.4*nx+.747*ny+.534*nz)+92*rim);
   const lit=material===14||material===15||material===16||material===24;
   const visor=material===2&&link!==6?.67:1;
   const down=max(-ny,0),top=rim*max(0,ny-.29*nx);
   out[k+3]=lit?colour>>16:fill*((colour>>16)*visor*(.379+.80*f)+shine+down*46+warm*111+top*149+edge*edgeR+lightR*light+sun);
   out[k+4]=lit?(colour>>8)&255:fill*(((colour>>8)&255)*visor*(.372+.69*f)+shine*.9+down*23+warm*51+top*94+edge*edgeG+lightG*light+sun*.78);
   out[k+5]=lit?colour&255:fill*((colour&255)*visor*(.54+.42*f)+shine*.83+down*13+warm*19+top*59+edge*edgeB+lightB*light+sun*.41);
   // The same mahogany to gold as the shader, once per vertex.
   if(material===27){
    const low=ease(f/.52),high=ease((f-.5)/.5),burnt=scorch(m)[i/12],keep=1-.12*rim;
    out[k+3]=keep*(1-.34*burnt)*(128+117*low+10*high)+shine;
    out[k+4]=keep*(1-.62*burnt)*(43+79*low+64*high)+shine*.86;
    out[k+5]=keep*(1-.78*burnt)*(14+15*low+45*high)+shine*.58;
   }
   if(hen&&!lit){
    // Fire on one side, moonlit hatches on the other, shade underneath.
    const glow=rim*sqrt(max(0,1+nz)),fire=glow*ease((.25*ny-nx-.1)/.8),moon=glow*ease((nx+.35*ny-.15)/.8),low=.5*ease((-ny-.15)/.8);
    out[k+3]=(out[k+3]+130*fire+36*moon)*(1-.26*low);out[k+4]=(out[k+4]+63*fire+60*moon)*(1-.34*low);out[k+5]=(out[k+5]+19*fire+112*moon)*(1-.08*low);
    // The same dark edge on a player's scarf as the shader.
    if(link===10&&material===0&&!skin.ride){const dark=.85*ease((nz+.5)/.22);out[k+3]+=dark*(34-out[k+3]);out[k+4]+=dark*(14-out[k+4]);out[k+5]+=dark*(32-out[k+5]);}
   }
   // Match the house enamel and dyed cloth on the live arena models.
   // Sample folds at the undeformed vertex, so the weave moves with it.
   if(field&&enamel){
    if(link===7&&metal&&material!==7&&z>1.47&&z<1.60){
     const brow=ease((z-1.47)/.04)*(1-ease((z-1.56)/.04))*.58;
     const tint=255*(.61+.53*f)*fill;
     for(let c=0;c<3;c++)out[k+3+c]+=brow*(tint*enamel[c]-out[k+3+c]);
    }
    if((link===8||link===0||link===5)&&material===0){
     const dye=.58+.45*f+.045*cos(36*x+4*z),weight=link===8?.62:.42;
     out[k+3]+=weight*((colour>>16)*dye-out[k+3]);
     out[k+4]+=weight*((colour>>8&255)*dye-out[k+4]);
     out[k+5]+=weight*((colour&255)*dye-out[k+5]);
    }
   }
   // Compress hot specular reflections before interpolating across a
   // face, matching the highlight curve of the arena fragment shader.
   if(metal){
    out[k+3]=shoulder(out[k+3]);
    out[k+4]=shoulder(out[k+4]);
    out[k+5]=shoulder(out[k+5]);
    if(counter>0&&(link===5||link===6)){
     const strength=counter*(link===5?.58:.84),keep=1-.72*strength;
     out[k+3]=out[k+3]*keep+.08*strength;
     out[k+4]=out[k+4]*keep+.70*strength;
     out[k+5]=out[k+5]*keep+.98*strength;
    }
   }
   if(horse&&link>=10&&material!==24){
    const grey=.2126*out[k+3]+.7152*out[k+4]+.0722*out[k+5];
    for(let channel=3;channel<=5;channel++)out[k+channel]=(.65*out[k+channel]+.35*grey)*.86;
   }
   if(link===14&&!skin.ride&&!skin.bird&&material===6){
    out[k+3]=.36*out[k+3]+162;out[k+4]=.36*out[k+4]+132;out[k+5]=.36*out[k+5]+90;
   }
  }
 }
 // Interpolate colour and depth in the orthographic camera's screen space.
 function raster(idx,shell){
  const p=points,limit=w-1,zBuffer=depth,pixels=buffer,stride=w,wet=water;
  triangles+=idx.length/3;
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i]*6,b=idx[i+1]*6,c=idx[i+2]*6;
   const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],cx=p[c],cy=p[c+1];
   const x0=max(0,ceil(min(ax,bx,cx)-.5)),x1=min(limit,floor(max(ax,bx,cx)-.5));
   if(x0>x1)continue;
   const y0=max(0,ceil(min(ay,by,cy)-.5)),y1=min(limit,floor(max(ay,by,cy)-.5));
   if(y0>y1)continue;
   const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
   // Every hen part is a closed shell, so her far side is never worth filling.
   if(abs(det)<.00001||shell&&det>0)continue;
   const du=(cy-ay)/det,dv=(ay-by)/det,su=(ax-cx)/det,sv=(bx-ax)/det;
   const az=p[a+2],bz=p[b+2],cz=p[c+2];
   const ar=p[a+3],br=p[b+3],cr=p[c+3];
   const ag=p[a+4],bg=p[b+4],cg=p[c+4];
   const ab=p[a+5],bb=p[b+5],cb=p[c+5];
   for(let y=y0;y<=y1;y++){
    let covered=false;
    let u=(x0+.5-ax)*du+(y+.5-ay)*su,v=(x0+.5-ax)*dv+(y+.5-ay)*sv;
    for(let x=x0,q=y*stride+x0;x<=x1;x++,q++,u+=du,v+=dv){
     const r=1-u-v;
     // A triangle covers a single interval on this row. Keep stepping
     // from the original left edge to preserve barycentric rounding.
     if(r<-.00001||u<-.00001||v<-.00001){
      if(covered)break;
      continue;
     }
     covered=true;
     const z=az*r+bz*u+cz*v;
     if(z>=zBuffer[q])continue;
     let blend=0,spark=0;
     if(wet>0){
      // Recover post-joint altitude from screen height and depth using
      // the inverse camera rotation. Only wet fragments pay for the wave.
      const altitude=(eye+(half-y-.5)/unit)*projected-z*slope;
      if(altitude<.231*wet+.038){
       const line=wet*(.205+.026*sin((x+.5-half)*13/unit+z*5));
       if(altitude<line*.58)continue;
       blend=(1-ease((altitude-line)/.038))*.72*wet;
       spark=wet*(1-ease(abs(altitude-line)/.026));
      }
     }
     zBuffer[q]=z;
     const off=q*4;
     pixels[off]=ar*r+br*u+cr*v;
     pixels[off+1]=ag*r+bg*u+cg*v;
     pixels[off+2]=ab*r+bb*u+cb*v;
     if(blend||spark){
      pixels[off]=pixels[off]*(1-blend)+36*blend+71*spark;
      pixels[off+1]=pixels[off+1]*(1-blend)+130*blend+110*spark;
      pixels[off+2]=pixels[off+2]*(1-blend)+158*blend+102*spark;
     }
     pixels[off+3]=255;
    }
   }
  }
 }
 // Hens are pale and so is the floor. Rule a soft dark line round the outside,
 // one pixel wide, so she reads without any antialiasing from the device.
 function contour(){
  const d=depth,far=Infinity;
  for(let y=1;y<w-1;y++)for(let p=y*w+1,last=p+w-2;p<last;p++){
   if(d[p]!==far)continue;
   const side=(d[p-1]!==far)+(d[p+1]!==far)+(d[p-w]!==far)+(d[p+w]!==far);
   const n=side||(d[p-w-1]!==far||d[p-w+1]!==far||d[p+w-1]!==far||d[p+w+1]!==far?.45:0);
   if(!n)continue;
   const off=p*4;
   buffer[off]=34;buffer[off+1]=14;buffer[off+2]=32;buffer[off+3]=min(235,n<1?105:165+35*n);
  }
 }
 // Only soften silhouette transitions. The depth buffer is immutable
 // here, so coverage cannot spread to neighbouring pixels in this pass.
 function feather(){
  for(let y=1;y<w-1;y++)for(let p=y*w+1,last=p+w-2;p<last;p++){
   const inside=depth[p]!==Infinity;
   if(inside===(depth[p-1]!==Infinity)&&inside===(depth[p+1]!==Infinity)&&
    inside===(depth[p-w]!==Infinity)&&inside===(depth[p+w]!==Infinity))continue;
   const a=depth[p-1]!==Infinity,b=depth[p+1]!==Infinity,d=depth[p-w]!==Infinity,h=depth[p+w]!==Infinity;
   const n=a+b+d+h,off=p*4;
   if(!inside){
    const near=(a?p-1:b?p+1:d?p-w:p+w)*4;
    buffer[off]=buffer[near];buffer[off+1]=buffer[near+1];buffer[off+2]=buffer[near+2];
   }
   buffer[off+3]=(inside?115:0)+35*n;
  }
 }
 function paint(e,parts,pose,mat,detail,x,y,size,skinTone,lod,lighting,player=false){
  lamp=lighting;water=e.waterDepth||0;
  enamel=e.visitor||e.scenery||e.chef!=null||e.marshal||e.crossingGuard||e.broodBoss?null:finishes[e.house]||finishes.custardia;
  const sky=parse(lamp.sky);
  lightR=sky>>16;lightG=sky>>8&255;lightB=sky&255;
  if(!tiles.has(size)){
   if(tiles.size>=4)tiles.clear();
   tiles.set(size,{image:ctx.createImageData(size,size),depth:new Float32Array(size*size)});
  }
  const tile=tiles.get(size);
  buffer=tile.image.data;depth=tile.depth;buffer.fill(0);depth.fill(Infinity);
  skin=pose;actor=e;joints=mat;w=size;half=size*.5;unit=half/(skin.tight?1.56:2.56+.67*(skin.wide?1:skin.ride));
  eye=skin.tight?1.16:.91+.67*skin.ride;slope=detail?.225:.42;projected=sqrt(1-slope*slope);
  coat=skin.coat?parse(skin.coat[0]):0;trim=skin.coat?parse(skin.coat[1]):0;
  palette[0]=parse(e.color);palette[8]=parse(skinTone);tuft=parse(e.tuft||skinTone);
  const metal=e.regimentBot&&e.house==='custardia'?0xb78653:e.kit?.metal==='dark'?0x514765:e.kit?.metal==='gold'?0xeca943:0x96a7bc;
  for(const key of parts){
   // Clustering the two sides of a thin blade or cape can weld their
   // opposite normals together. Keep those surfaces intact up close.
   const exact=player&&/^(forged|blade_|cape)/.test(key);
   const m=mesh(key,exact?0:lod);if(!m)continue;
   palette[1]=palette[2]=key.startsWith('blade_')||key==='forged'||key.startsWith('held_')?0xadb9d4:metal;
   project(m);raster(m.idx,/^(bird|lite)_/.test(key));
  }
  if(skin.tight)contour();else if(player||detail&&size>336)feather();
  ctx.putImageData(tile.image,x,y);casts++;actor=null;
 }
 return {sheet,surface,paint,stats:()=>({casts,triangles,meshes:meshes.size})};
}
root.CKCastRaster={create};
})(window);
