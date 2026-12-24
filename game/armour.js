/* Live articulated cast. Blender bind space is +Z up, -Y forward.
   One WebGL context and one packed draw per character. Batch all visible actors
   before the existing depth-sorted world pass. No per-frame image readbacks. */
(function(root){
'use strict';
const kit=root.CKArmourKit,parts={},outlines={},locations={},outfits=new Map();
const {sin,cos,PI}=Math,clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
const surface=document.createElement('canvas');
let gl,program,offline=false,fault='',draws=0,batches=0,frames=new WeakMap(),resolution=0;
// A failed draw on a live device has no context-restored event. Only
// retry that class of failure. Missing WebGL and shader errors stay on CPU.
class SubmissionError extends Error{}
const retryDelays=[1000,4000,16000];
let probeAt=Infinity,failures=0,checkUpload=true;
function lost(){
 offline=true;fault='context lost';probeAt=Infinity;
 outfits.clear();frames=new WeakMap();
}
function rejectBatch(error){
 frames=new WeakMap();
 if(gl?.isContextLost?.()){lost();return;}
 offline=true;fault=String(error.message);probeAt=Infinity;
 if(error instanceof SubmissionError){
  // Rebuild only visible outfits on retry. A valid program and vertex
  // buffer survive an index or draw failure.
  for(const entry of outfits.values())gl.deleteBuffer(entry.buffer);
  outfits.clear();
  // An allocation failure can also invalidate draws in the same batch.
  // Consume that batch's pending errors before the next attempt.
  for(let i=0;i<8;i++)if(gl.getError()===gl.NO_ERROR)break;
  if(failures<retryDelays.length)probeAt=Date.now()+retryDelays[failures++];
 }
 console.warn('Knight renderer fallback',fault);
}
const vertex=`#version 300 es
layout(location=0) in vec3 coordinate;
layout(location=1) in vec2 labels;
layout(location=2) in vec3 normal;
layout(location=3) in float occlusion;
out float cavity;
out float altitude;
uniform mat4 joint[19];
uniform float bowPull;
uniform float mounted;
uniform float thrust;
uniform float bird;
uniform vec4 motion;
uniform float pitch;
uniform vec2 lens;
uniform float ink;
centroid out vec3 N;
out vec3 P;
out vec3 local;
flat out int material;
flat out int link;
void main(){
 cavity=occlusion/255.;
 int j=int(labels.y);
 material=int(labels.x);
 vec3 v=coordinate/4096.;
 // String ends stay on the horn tips. Only the nock travels with the
 // shaft, which clears the weapon as the simulated arrow takes over.
 if(j==15){v.z-=max(bowPull,0.)*clamp(1.-abs(v.x)/.823,0.,1.);j=6;}
 if(j==16){v.z-=max(bowPull,0.);j=6;}
 link=j;
 vec3 normalLocal=normal;
 local=v;
 if(j==10&&mounted>0.&&bird==0.){
  // Flexible dock, mane and bridle share the same displacement as the skull.
  float tip=smoothstep(1.,1.65,-v.x);
  v.y+=tip*(.135+.34*motion.y)*sin(motion.x*3.6+v.x*2.3);
  v.z+=tip*motion.y*.17;
  float nod=.028*sin(motion.x*2.1)+motion.z;
  float h=smoothstep(.25,.89,v.x)*smoothstep(-.2,.32,v.z);
  float a=h*nod;
  mat2 tilt=mat2(cos(a),-sin(a),sin(a),cos(a));
  v.xz=vec2(.59,.13)+tilt*(v.xz-vec2(.59,.13));
  normalLocal.xz=tilt*normalLocal.xz;
 }
 if(j==8){
  float u=clamp((1.04-v.z)/.8,0.,1.);
  // A travelling fold lags the shoulders. Apply its inverse transpose
  // to the cloth normal so highlights follow the deforming fabric.
  float phase=motion.x*(3.+1.8*motion.y)+v.x*6.-u*2.3;
  float wave=motion.y*.39+.054*sin(phase)+.062*cos(v.x*11.);
  float slope=u*u*(.324*cos(phase)-.682*sin(v.x*11.));
  float drop=(2.*u*wave-u*u*.1242*cos(phase))/-.8;
  v.y+=u*u*wave;
  normalLocal.x-=slope*normal.y;normalLocal.z-=drop*normal.y;
  v.z+=u*motion.y*(.14+.06*cos(v.x*6.+motion.x*6.));
 }
 if(j==9){float a=max(v.z-1.99,0.);v.x+=a*(.06*sin(motion.x*3.1)+motion.z);v.y+=a*motion.y*.31;}
 mat4 m=joint[j];vec3 p=(m*vec4(v,1.)).xyz;
 if(bowPull>=0.&&(j==3||j==4)){
  // Keep glove and cuff rigid at the grip, and attach the mail sleeve
  // to its pauldron while the shoulders turn across the drawing plane.
  vec4 anchor=vec4(j==3?-.5:.5,0.,1.,1.);
  p+=((joint[0]-m)*anchor).xyz*smoothstep(.68,.97,v.z);
 }
 float c=sqrt(1.-pitch*pitch);
 mat3 camera=mat3(1,0,0, 0,pitch,c, 0,c,-pitch);
 altitude=p.z;
 P=camera*p;
 N=normalize(camera*mat3(m)*normalLocal);
 gl_Position=vec4(P.x/lens.x,(P.y-lens.y)/lens.x,P.z/5.,1.);
 // The contour sits behind the whole bird, so it never draws lines across her.
 if(material==63){gl_Position.xy+=normalize(N.xy+vec2(0.,.0001))*ink;gl_Position.z=ink>0.?.995:9.;}
}`;
const fragment=`#version 300 es
precision highp float;
in float cavity;
in float altitude;
uniform float waterDepth;
uniform vec3 coat;
uniform vec3 accent;
centroid in vec3 N;
in vec3 P;
in vec3 local;
flat in int material;
flat in int link;
uniform float bird;
uniform float mounted;
uniform vec3 team;
uniform vec3 plumage;
uniform vec3 tuft;
uniform vec3 alloy;
uniform float sunset;
uniform float pitch;
uniform float houseFinish;
uniform float field;
uniform float keyLight;
uniform float counterLight;
uniform vec3 skylight;
uniform vec2 pool;
uniform vec4 motion;
out vec4 result;
const vec3 colors[33]=vec3[33](
vec3(.83,.24,.25),vec3(.68,.73,.83),vec3(.43,.51,.65),vec3(.265,.282,.38),vec3(.39,.18,.125),
vec3(1.,.67,.13),vec3(1.,.90,.68),vec3(.95,.58,.14),vec3(.91,.12,.1),vec3(.69,.36,.156),
vec3(.95,.61,.28),vec3(.11,.62,.74),vec3(1.,.93,.8),vec3(.85,.13,.18),vec3(.06,.035,.104),vec3(1.),vec3(.06,.01,.1),
vec3(.33,.143,.157),vec3(.96,.35,.33),vec3(.13,.38,.48),vec3(.76,.43,.184),vec3(.999,.972,.91),
vec3(.301,.216,.37),vec3(.471,.322,.49),vec3(1.,.74,.16),vec3(.046,.031,.104),vec3(.215,.137,.287),
vec3(.98,.50,.12),vec3(.45,.17,.07),vec3(.97,.75,.33),vec3(.27,.49,.18),vec3(.68,.63,.27),vec3(.90,.72,.50));
void main(){
 if(material==63){result=vec4(.135,.055,.125,1.)*.86;return;}
 int m=material;
 bool hen=bird>0.&&(link>=10||mounted==0.);
 vec3 base=m==0?team:m==8?(link==9?tuft:plumage):colors[clamp(m,0,32)];
 if(hen&&m==6)base=coat;
 if(hen&&m==10)base=accent;
 if(m==1&&link!=6)base=alloy;
 if(m==2&&link!=6)base=alloy*vec3(.65,.69,.81);
 if(link==8&&(m==0||m==6)&&motion.w==1.)base=m==6?vec3(.11,.31,.51):vec3(.95,.83,.64);
 if(link==8&&(m==0||m==6)&&motion.w==2.)base=m==6?vec3(.24,.11,.09):vec3(.68,.33,.15);
 // Just past the silhouette, fold the normal back at the edge. Turning it right
 // round lit the far side and left bright specks along a round body and under boots.
 vec3 n=normalize(N);if(n.z>.0)n=n.z<.5&&link!=8?vec3(n.xy,-n.z):-n;
 vec3 V=vec3(0.,0.,-1.),L=normalize(vec3(-.59,.84,-.53));
 float f=max(0.,dot(n,L));
 float rim=pow(1.-max(dot(n,V),0.),3.);
 bool shiny=m==1||m==2||m==7||m==3;
 vec3 cold=vec3(.38,.365,.55);
 vec3 color=base*mix(cold,vec3(1.16,1.06,.93),smoothstep(-.26,.8,dot(n,L)));
 color+=vec3(.116,.046,.029)*max(-n.y,0.);
 if(shiny){
  vec3 R=reflect(-V,n);
  float horizon=smoothstep(-.055,.055,R.y);
  color*=.81+.24*horizon;
  color+=base*(.21*exp(-abs(R.y-.08)*11.));
  float key=pow(max(dot(normalize(L+V),n),0.),m==3?20.:59.);
  color+=vec3(1.,.88,.62)*key*.74;
  color+=vec3(.54,.63,.93)*pow(max(dot(n,normalize(vec3(.82,.47,-.40))),0.),18.)*.52;
  color+=vec3(.42,.31,.24)*smoothstep(.83,.92,abs(R.x))*(.35+.65*f);
  if(link==6&&m!=7)color+=vec3(.28,.34,.42)*(.42+.58*abs(n.x));
 }
 // Crackling. Gold where the light lands, mahogany where it turns away, with
 // blisters that break up the shine and darker patches that caught the heat.
 if(m==27){
  vec3 s=local*27.+1.9*sin(local.yzx*8.);
  n=normalize(n+.17*vec3(cos(s.x)*sin(s.y),cos(s.y)*sin(s.z),cos(s.z)*sin(s.x)));
  vec3 w=local*7.3+1.6*sin(local.yzx*5.1+vec3(0.,2.1,4.2));
  float heat=smoothstep(.16,.62,sin(w.x)*sin(w.y)*sin(w.z)),lit=smoothstep(-.34,.94,dot(n,L));
  color=mix(vec3(.50,.17,.055),vec3(.96,.48,.115),smoothstep(0.,.52,lit));
  color=mix(color,vec3(1.,.73,.29),smoothstep(.50,1.,lit));
  color=mix(color,color*vec3(.76,.49,.32),heat*.62);
  color=mix(color,color*vec3(.66,.38,.22),clamp(cavity*1.45,0.,.9));
  vec3 H=normalize(L+V);float h=max(dot(H,n),0.);
  color+=vec3(1.,.86,.58)*(.78*pow(h,58.)+.20*pow(h,11.));
  color+=vec3(.60,.62,.72)*.42*pow(max(dot(normalize(V+vec3(.74,.55,-.30)),n),0.),44.);
 }
 // Gravy and burnt edges. Dark, and very shiny.
 if(m==28){
  float h=max(dot(normalize(L+V),n),0.);
  color=mix(color,color*vec3(.80,.50,.30),clamp(cavity*1.5,0.,.85));
  color+=vec3(1.,.80,.52)*(.62*pow(h,46.)+.12*pow(h,9.));
 }
 // Distinguish the three orders even with team-dyed tabards. Keep the
 // player's base alloy, weapon, visor and cloth unchanged.
 if(houseFinish>.5&&link!=6&&link<8&&(m==1||m==2||m==3)){
  float edge=pow(1.-clamp(-n.z,0.,1.),1.7);
  vec3 enamel=houseFinish>2.5?vec3(1.,.39,.59):houseFinish>1.5?vec3(.29,.78,.94):vec3(1.,.67,.19);
  color+=enamel*edge*(.26+.24*field);
  if(link==7&&field>.5){
   float brow=smoothstep(1.47,1.51,local.z)*(1.-smoothstep(1.56,1.60,local.z));
   color=mix(color,enamel*(.61+.53*f),brow*.58);
  }
  if(m==3)color=mix(color,enamel*(.51+.69*f)+vec3(.21)*edge,.58);
  if(link==7&&m!=3){
   float band=smoothstep(.975,.998,cos(local.z*38.));
   color=mix(color,enamel*(.62+f*.46),band*.57);
  }
 }
 if(m==14||m==16)color=base;
 else if(m==15)color=vec3(1.,.96,.83);
 else color+=rim*vec3(.8,.47,.2)*max(0.,n.y-.29*n.x);
 float contact=link==0?1.-smoothstep(.7,1.19,local.z):1.;
 if(link==0)color*=.77+.23*contact;
 if(link==1||link==2)color*=.88;
 if(m==14&&link==7)color+=vec3(.095,.052,.114)*(.31+.69*f);
 if(sunset>.5&&m!=14&&m!=16){
  float backlight=pow(clamp(1.+n.z,0.,1.),2.)*smoothstep(-.66,.83,n.y-.42*n.x);
  color*=vec3(1.028,.962,.898);
  color+=vec3(.47,.216,.055)*backlight+vec3(.046,.014,.052)*max(-n.x,0.);
 }
 if(m==21)color=mix(color,min(color,vec3(.86,.79,.73))+.09,.75);
 if(m==22||m==23||m==26){
  float wool=sin(local.x*297.+local.z*177.)*cos(local.y*326.-local.z*361.);
  color+=.016*wool+.072*vec3(.66,.59,1.);
  color+=.22*rim*vec3(.84,.61,.68);
 }
 if(m==24)color=vec3(1.,.658,.093)+max(0.,f)*vec3(.12,.29,.43);
 if(m==25)color=base*(.83+.49*max(n.y,0.));
 // Cool edge from the windows, amber bounce below the visor.
 if(m!=14&&m!=15&&m!=16){
  float sideLight=smoothstep(-.13,.88,n.x+.34*n.y);
  float bounce=smoothstep(.21,.98,-n.y);
  color*=mix(vec3(1.),skylight,.19*(1.-f));
  color+=skylight*(rim*.46+.063)*sideLight;
  color+=vec3(.14,.059,.022)*bounce;
  if(shiny){
   vec3 reflection=reflect(-V,n);
   float panes=1.-smoothstep(.09,.16,abs(abs(reflection.x+.04)-.43));
   panes*=smoothstep(.05,.31,reflection.y)*(1.-smoothstep(.64,.93,reflection.y));
   color+=skylight*panes*.23;
  }
  if(link==8){
   float edge=smoothstep(.18,.23,local.z)*(1.-smoothstep(.23,.26,local.z));
   color+=vec3(.31,.18,.047)*edge;
  }
  // Local occlusion moves with its rigid plate. Give the silhouette
  // enough contrast to stay readable against a sunlit floor.
  // Sunlight from the same shafts drawn across the floor.
  float beam=max(0.,dot(n,normalize(vec3(-.66,.71,-.4))));
  color*=1.+pool.x*(.09+.17*beam);
  color+=mix(vec3(1.,.61,.23),skylight,pool.y)*pool.x*(.16*beam+(shiny?.135:.035)*rim);
  color*=1.-(hen?.40:m==27?.22:.49)*cavity;
  color*=1.-(hen?.12:.47)*rim;
  if(hen&&m!=15&&m!=16){
   // Down is soft. Shade it in broad overlapping scallops, then let the
   // fire catch one side and the moonlit hatches the other.
   if((m==6||m==10)&&(link==10||link==13||link==14)){
    vec2 q=vec2(local.y*6.4,atan(local.x,local.z-.62)*3.4);
    q.y+=.5*mod(floor(q.x),2.);
    vec2 s=fract(q)-vec2(0.,.5);
    float tip=length(vec2(s.x,s.y*1.25)),seen=1.-smoothstep(.16,.42,max(fwidth(q.x),fwidth(q.y)));
    color*=1.+seen*(.05-.17*smoothstep(.60,.80,tip)*(1.-smoothstep(.80,1.02,tip)));
   }
   float glow=pow(clamp(1.+n.z,0.,1.),1.8);
   color+=glow*(vec3(.62,.30,.09)*smoothstep(.1,.9,-n.x+.25*n.y)+vec3(.16,.27,.52)*smoothstep(.15,.95,n.x+.35*n.y));
   color=mix(color,color*vec3(.74,.66,.92),.55*smoothstep(.15,.95,-n.y));
  }
  // A grazing reflection on the lit side of a unit. Keep the shadow
  // side dark between two adjacent helmets, even in warm sunlight.
  if(link!=6&&link<9)color+=field*team*rim*(.075+.22*sideLight);
  // Preserve dyed cloth in the shadow of the cape and between units.
  // Alloy and team edge are independent, even for a custom gold Rice helm.
  if(field>0.&&houseFinish>.5&&(link==8||link==0||link==5)&&m==0){
   float weave=.045*cos(36.*local.x+4.*local.z);
   vec3 dye=base*(.58+.45*f+weave);
   color=mix(color,dye,link==8?.62:.42);
  }
  // In a melee, carry a warm key across the local actor's actual normals.
  // Neighbouring armour keeps its house enamel in softer, indirect light.
  if(keyLight>0.){
   float sky=max(0.,dot(n,normalize(vec3(-.42,.78,.56))));
   color*=1.+.12*keyLight;
   color+=keyLight*vec3(1.,.78,.41)*(.17*sky+.36*rim);
  }else color*=1.+keyLight*.30;
  if(mounted>0.&&bird==0.&&link>=10&&m!=24){
   // Recede the chestnut coat under the brighter enamel of the rider.
   float value=dot(color,vec3(.2126,.7152,.0722));
   color=mix(color,vec3(value),.35)*(.86-.075*cavity);
  }else if(field>.5&&link>=10&&m!=24&&m!=27){
   float value=dot(color,vec3(.2126,.7152,.0722));
   color=mix(color,vec3(value),.13)*(.95-.088*cavity);
  }
  // Portraits use the two rows of the existing texture. Project the hall
  // windows on steel and catch the low candles on the opposite shoulder.
  if(pitch<.3){
   float fresnel=pow(clamp(1.+n.z,0.,1.),1.6);
   float lamp=smoothstep(.05,.87,-n.x+.46*n.y);
   color*=mix(vec3(.91,.875,.93),vec3(1.08,.98,.83),f);
   color+=smoothstep(.1,.62,altitude)*fresnel*mix(vec3(.17,.30,.48),vec3(.95,.51,.16),lamp);
   if(shiny){
    vec3 r=reflect(-V,n);
    float arch=abs(abs(r.x)-.56);
    float skyPane=(1.-smoothstep(.115,.17,arch))*smoothstep(.08,.22,r.y)*(1.-smoothstep(.72,.91,r.y+arch));
    skyPane*=.64+.36*smoothstep(.004,.039,arch);
    float candles=pow(max(0.,dot(r,normalize(vec3(-.58,-.25,-.77)))),52.);
    color+=vec3(.15,.24,.34)*skyPane+vec3(.79,.4,.09)*candles;
    color+=.016*sin(330.*local.z+5.*sin(27.*local.x))*f;
   }else if(m==0||m==8){
    color+=.014*sin(206.*local.x)*cos(178.*local.z);
    color+=vec3(.18,.07,.018)*fresnel;
   }
  }
  vec3 hot=max(color-.87,vec3(0.));
  color=min(color,vec3(.87))+.13*hot/(hot+.13);
 }
 // The steel holds a cold edge until the parry window closes.
 if(counterLight>0.&&shiny&&(link==5||link==6)){
  float strength=counterLight*(link==5?.58:.84);
  color=mix(color,vec3(.08,.70,.98)+color*.28,strength);
 }
 // The parchment has a warm backlight so the embossed letters stay
 // readable while the messenger rocks the seal toward the window.
 if(link==14&&mounted==0.&&bird==0.&&m==6)color=mix(color,vec3(.99,.81,.55),.64);
 if(waterDepth>0.){
  // World height after joints, so a lifted boot or hoof breaks the surface.
  float waterline=waterDepth*(.205+.026*sin(P.x*13.+P.z*5.));
  if(altitude<waterline*.58)discard;
  float fringe=1.-smoothstep(waterline,waterline+.038,altitude);
  color=mix(color,vec3(.14,.51,.62),fringe*.72*waterDepth);
  color+=vec3(.28,.43,.4)*waterDepth*(1.-smoothstep(.0,.026,abs(altitude-waterline)));
 }
 // A player's scarf can be the very colour of the bird, so its folds turn dark at the edge.
 if(bird>0.&&mounted==0.&&link==10&&m==0)color=mix(color,vec3(.135,.055,.125),.85*smoothstep(.5,.72,1.+n.z));
 result=vec4(color,1.);
}`;
const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
// Lowest vertices in Blender bind space. Resolve the support point after
// rotating each foot, so planted toes stay on the same floor at every yaw.
const contact={};
function soles(key,v){
 const pts=contact[key]=[[],[],[],[]],d=new DataView(v.buffer,v.byteOffset,v.byteLength);
 for(let k=0;k<v.length;k+=12){
  const j=v[k+7]-11,z=d.getInt16(k+4,true)/4096;
  if(j<0||j>3||z>(key==='pony'?-1.15:.085))continue;
  pts[j].push(d.getInt16(k,true)/4096,d.getInt16(k+2,true)/4096,z);
 }
}
function plant(m,pts,height){
 let low=Infinity;
 for(let i=0;i<pts.length;i+=3)low=Math.min(low,m[2]*pts[i]+m[6]*pts[i+1]+m[10]*pts[i+2]);
 if(Number.isFinite(low))m[14]=height-low;
}
function readMesh(key){
  const encoded=kit.parts[key];if(!encoded)return null;
  const v=bytes(encoded[0]),idx=new Uint16Array(bytes(encoded[1]).buffer);
  if(key==='pony'||key==='bird_base')soles(key,v);
  const joint=key==='flourKeys'?6:key==='dispatch'||key==='decree'?14:key==='bow_string'||key==='bow_bridle'?15:key==='bow_shaft'||key==='bow_quarrel'?16:key==='coronet'?7:key==='crank'?10:key.startsWith('roll')?11+Number(key[4]):key==='bran'?7:key==='look'?10:key==='legR'?1:key==='legL'?2:key==='right'?3:key==='left'?4:key==='shield'?5:
   /^(held_|forged|blade_|hilt)/.test(key)?6:key.startsWith('cape')?8:key.startsWith('plume')?9:
   /^(helm_|open_|dessert_|angel|grains|beads|rice|comb|toque)/.test(key)?7:0;
  for(let i=7;i<v.length;i+=12)v[i]=v[i]||joint;
  return {v,idx};
}
function initialise(){
 gl=surface.getContext('webgl2',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,powerPreference:'high-performance'});
 if(!gl)throw Error('WebGL 2 unavailable');
 program=gl.createProgram();
 for(const [stage,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(stage);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);sent.clear();
 gl.disable(gl.SCISSOR_TEST);gl.disable(gl.CULL_FACE);
 for(const key of ['joint[0]','bowPull','mounted','thrust','bird','motion','pitch','team','plumage','tuft','alloy','sunset','houseFinish','skylight','pool','field','keyLight','counterLight','waterDepth','lens','ink','coat','accent'])locations[key]=gl.getUniformLocation(program,key);
 const buffers=[];let offset=0;
 for(const key of Object.keys(kit.parts)){
  const {v,idx}=readMesh(key);
  parts[key]=Uint32Array.from(idx,x=>x+offset);buffers.push(v);offset+=v.length/12;
  if(/^(lite|bird)_(?!face)/.test(key)){const line=silhouette(v,idx,key.startsWith('lite')?860:430);outlines[key]=Uint32Array.from(line.idx,x=>x+offset);buffers.push(line.v);offset+=line.v.length/12;}
 }
 const vertices=gl.createBuffer();
 function abortUpload(){
  if(vertices)gl.deleteBuffer(vertices);
  gl.useProgram(null);gl.deleteProgram(program);program=null;
  throw new SubmissionError('Mesh upload failed');
 }
 if(!vertices)abortUpload();
 gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bufferData(gl.ARRAY_BUFFER,offset*12,gl.STATIC_DRAW);
 if(gl.getError()!==gl.NO_ERROR)abortUpload();
 offset=0;for(const data of buffers){gl.bufferSubData(gl.ARRAY_BUFFER,offset,data);offset+=data.length;}
 for(const [slot,size,type,start] of [[0,3,gl.SHORT,0],[1,2,gl.UNSIGNED_BYTE,6],[2,3,gl.BYTE,8],[3,1,gl.UNSIGNED_BYTE,11]]){
  gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,size,type,false,12,start);
 }
 if(gl.getError()!==gl.NO_ERROR)abortUpload();
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
}
surface.addEventListener('webglcontextlost',event=>{event.preventDefault();if(root.location?.protocol==='custard:')console.info('CK_CONTEXT cast lost');lost();});
surface.addEventListener('webglcontextrestored',()=>{if(root.location?.protocol==='custard:')console.info('CK_CONTEXT cast restored');
 outfits.clear();offline=false;program=null;fault='';cpu=null;cpuFault='';retained.length=0;frames=new WeakMap();
 probeAt=Infinity;failures=0;checkUpload=true;
 // The browser hands back a sheet that takes every draw and shows none of them. Sizing it again gives it a real one.
 surface.width=surface.width;
});
// The flock wears lighter copies of the same feathers.
const light={};
const lite=k=>light[k]??=kit.parts[k.replace('bird_','lite_')]?k.replace('bird_','lite_'):k;
// Archers stow the buckler while drawing, then bring it back for a block.
const twoHandBow=e=>e.wpn?.kind==='bow'&&!e.blocking&&!(e.swing>0);
// The new hens of the Oven Watch. "on" goes over a plain hen, "whole" is a bird of her own shape.
const FOE_KIT={balloon:{on:['lite_goggles']},thief:{on:['lite_thief']},piper:{on:['lite_piper']},overbaked:{on:['lite_overbaked']},egg:{whole:['lite_egg_freckles','lite_egg']},goose:{whole:['lite_goose','lite_goose_face']}};
function outfit(e,mount,inspect,flock){
 const foe=mount==='bird'&&FOE_KIT[e.foe];
 // The thief has a sack only while she is off with something in it.
 if(foe)return packed(foe.whole||['lite_base','lite_tail',...foe.on,...(e.foe==='thief'&&e.fo?.step===2?['lite_sack']:[]),'lite_face']);
 if(e.visitor)return packed(['visitor',...(e.load==='bun'?[e.half?'halfBun':'portion']:e.load==='spoon'?['blade_spoon']:[])]);
 if(e.chef!=null)return packed(['cook','cook'+staff[e.chef].name,...(e.parcel?[e.parcel]:[])]);
 if(e.scenery==='relic'||e.scenery==='lodged')return packed(['blade_spoon']);
 if(e.scenery==='kettle'||e.scenery==='dray')return packed(['wheels',e.scenery]);
 if(e.scenery)return packed(e.scenery==='winch'?['winch','crank']:[e.scenery]);
 const k=e.kit||{},clan=e.house,helm=k.helm||'great',unique=helm==='riceGuard'||helm==='roosterCrown';
 // The custard spill is part of the original helm mesh. Rivals use
 // the same armour without that spill, plus their own dessert socket.
 const dessert=clan==='rice'||clan==='angel'?'dessert_'+clan:null;
 const prefix=(k.visor==='open'?'open_':'helm_')+(dessert?'plain_':'');
 const h=prefix+(unique?'great':helm);
 const head=[kit.parts[h]?h:prefix+'great'];
 if(dessert)head.push(dessert);
 if(e.droppedHelm){
  const detail=helm==='riceGuard'?'rice':helm==='roosterCrown'?'comb':'plume_'+(k.plume||'feather');
  return packed([...head,kit.parts[detail]?detail:'plume_feather']);
 }
 const bran=!!e.crossingGuard;
 const arr=bran?['body','left','right','legL','legR','cape','bran','look']:
  e.keyGrip&&!e.marshal?['body','legL','legR','left','right','cape',...head]:
  ['body','edging','legL','legR','left','right','shield','cape',...head,'emb_'+(e.emblem||'star')];
 if(e.cape&&e.cape!=='plain')arr.push('capepat_'+(e.cape==='teaTowel'?'checker':e.cape==='burntToast'?'trim':e.cape));
 if(e.cape==='teaTowel')arr.push('cape_peg');
 if(e.cape==='burntToast')arr.push('cape_butter');
 if(bran){
  if(e.tray!==false)arr.push('tray');
  if(e.rolls===1)arr.push('wholeBun');
  if(e.rolls===2)arr.push('roll0','roll2');
  if(e.rolls===3)arr.push('roll0','roll1','roll2');
 }
 else if(e.marshal)arr.push('coronet');
 else if(helm==='riceGuard')arr.push('rice');
 else if(helm==='roosterCrown')arr.push('comb');
 else if(e.baker)arr.push('toque');
 else arr.push('plume_'+(k.plume||'feather'));
 if(!bran)arr.push(clan==='angel'?'angel':clan==='rice'?'grains':'beads');
 if(e.regimentRole){
  arr.push('mantle_'+clan);
  if(kit.parts['pack_'+e.regimentRole])arr.push('pack_'+e.regimentRole);
 }
 if(e.storeKeys)arr.push('flourKeys');
 const equipped=!(e.keyGrip||e.storeKeys||e.marshal&&released(e)||e.training||bran&&e.storyPose||e.assist!=null||e.ceremony);
 if(equipped&&e.wpn&&kit.parts['held_'+e.wpn.kind]){
  // Keep the glove, never a duplicate of the item just thrown.
  if(!e.emptyGrip)arr.push('held_'+e.wpn.kind);
  if(e.wpn.kind==='crossbow'){
   arr.push('bow_bridle');
   if(e.span==null||e.span>=.86)arr.push('bow_quarrel');
  }
  if(e.wpn.kind==='bow'){
   arr.push('bow_string');
   if(twoHandBow(e)&&!e.reloading)arr.push('bow_shaft');
  }
 }
 else if(equipped){
  const key='blade_'+e.blade;
  if(e.blade!=='spoon'&&kit.parts[key])arr.push('hilt');
  arr.push(kit.parts[key]?key:'forged');
 }
 // The icon baker uses the same meshes, posed by the wardrobe rig.
 if(e.samplePart==='emblem')return packed(['shield','edging','emb_'+e.emblem]);
 if(e.samplePart==='blade')return packed(arr.filter(k=>/^(blade_|hilt|forged)/.test(k)));
 if(e.samplePart==='cape')return packed(arr.filter(k=>k.startsWith('cape')));
 if(e.samplePart==='helm'||e.samplePart==='plume')return packed(arr.filter(k=>head.includes(k)||k.startsWith('plume_')||['comb','rice','angel','grains','beads'].includes(k)));
 if(mount==='pony')arr.push('pony');
 if(mount==='bird'||mount==='steve'){
  if(mount==='bird')arr.length=0;
  else arr.push('rooster_saddle');
  const k=mount==='steve'?'steve':e.chickSkin,cock=k==='rooster'||k==='steve';
  arr.push('bird_base',...(e.broodQueen?[]:[cock?'bird_rtail':'bird_tail']),k==='knight'&&!e.bare?'bird_helm':cock?'bird_crest':'bird_comb');
  if(mount==='bird'&&k==='knight'&&!(e.bare>1))arr.push('bird_plate');
  if(mount==='bird'&&e.kit&&k!=='steve')arr.push('bird_scarf');
  if(k==='custard')arr.push('bird_custard');
  if(e.broodQueen)arr.push('bird_mother');
  if(mount==='bird'&&e.bundle)arr.push('bird_kindling');
  // The face goes last. The contour pass stops before it.
  arr.push(k==='steve'?'bird_stare':'bird_face');
  if(flock)return packed(arr.map(lite));
 }
 if(inspect)inspect(arr);
 if((e.assist!=null||e.rescue||twoHandBow(e))&&!bran)return packed(arr.filter(k=>k!=='shield'&&k!=='edging'&&!k.startsWith('emb_')));
 return packed(arr);
}
// A pale hen on pale stone needs an edge. This makes the shape behind her that
// shows as one. Only its rim is ever seen, so join corners that sit together and
// face the same way. Thin legs keep their two sides because those face apart.
const LINE=63; // The contour is not a colour, so it lives well past the end of the colour list.
// The flock's own line is looser still, because nobody sees her bigger than a thumb.
function silhouette(v,idx,snug=430){
 const view=new DataView(v.buffer,v.byteOffset,v.byteLength),near=new Map(),kept=[],out=[];
 const join=i=>{const at=i*12,cell=o=>Math.round(view.getInt16(at+o,true)/snug),side=o=>view.getInt8(at+o)>0?1:0;
  const key=[v[at+7],cell(0),cell(2),cell(4),side(8),side(9),side(10)].join();
  if(!near.has(key)){near.set(key,kept.length);kept.push(i);}return near.get(key);};
 for(let i=0;i<idx.length;i+=3){const a=join(idx[i]),b=join(idx[i+1]),c=join(idx[i+2]);if(a!==b&&b!==c&&c!==a)out.push(a,b,c);}
 const copy=new Uint8Array(kept.length*12);
 kept.forEach((i,n)=>{copy.set(v.subarray(i*12,i*12+12),n*12);copy[n*12+6]=LINE;});
 return {v:copy,idx:out};
}
function packed(arr){
 if(offline)return arr;
 const id=arr.join('|');
 let entry=outfits.get(id);
 if(entry){outfits.delete(id);outfits.set(id,entry);return entry;}
 const list=arr.map(k=>parts[k]).filter(Boolean);
 // The line round a hen follows her in the same draw. It leaves the face alone.
 if(/_(face|egg)$/.test(arr[arr.length-1]))for(const k of arr)if(outlines[k])list.push(outlines[k]);
 const merged=new Uint32Array(list.reduce((n,d)=>n+d.length,0));let at=0;
 for(const d of list){merged.set(d,at);at+=d.length;}
 const buffer=gl.createBuffer();
 if(!buffer)throw new SubmissionError('Outfit allocation failed');
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,merged,gl.STATIC_DRAW);
 checkUpload=true;
 // One hundred distinct fighters can be visible at once. A smaller LRU
 // evicts every entry on each traversal. Reserve extra slots for UI and props.
 if(outfits.size>=128){const oldest=outfits.keys().next().value;gl.deleteBuffer(outfits.get(oldest).buffer);outfits.delete(oldest);}
 entry={buffer,count:merged.length};outfits.set(id,entry);return entry;
}
// Column major affine matrices. Rotate each plate about its actual socket.
function pose(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){
 const a=cos(rx),b=sin(rx),c=cos(ry),d=sin(ry),u=cos(rz),v=sin(rz);
 return [s*u*c,s*v*c,-s*d,0,s*(u*d*b-v*a),s*(v*d*b+u*a),s*c*b,0,s*(u*d*a+v*b),s*(v*d*a-u*b),s*c*a,0,x,y,z,1];
}
function times(a,b){
 const m=new Float32Array(16);
 for(let i=0;i<16;i+=4)for(let k=0;k<3;k++)m[i+k]=a[k]*b[i]+a[k+4]*b[i+1]+a[k+8]*b[i+2]+a[k+12]*b[i+3];
 m[15]=1;return m;
}
function pivot(parent,x,y,z,rx,ry,rz){
 const m=times(parent,pose(x,y,z,rx,ry,rz));
 // The way back is a plain slide, so only the last column moves.
 for(let k=0;k<3;k++)m[k+12]=m[k]*-x+m[k+4]*-y+m[k+8]*-z+m[k+12];
 return m;
}
// Orient a rigid cuff along the line from the actual shoulder to the
// requested grip, then place the centre of the closed glove on that grip.
function hold(torso,sign,x,y,z){
 const dx=x-torso[12]-sign*.5*torso[0],dy=y-torso[13]-sign*.5*torso[1],dz=z-torso[14]-sign*.5*torso[2];
 const pitch=-Math.atan2(Math.hypot(dx,dy),-dz)+.328;
 const m=pose(x,y,z,pitch,0,Math.atan2(dx,-dy)-sign*.26);
 return times(m,pose(-sign*.62,.15,-.56));
}
// Ease from the resting cuff to the grip solver. A hard switch at the
// first nonzero weight rotates the sleeve even when the hand is stationary.
// Interpolate the shortest relative rotation and keep the grip fixed.
function reachGrip(arm,goal,w,x,y,z,sign=-1){
 if(w>=1)return goal;
 const dot=(i,j)=>arm[i]*goal[j]+arm[i+1]*goal[j+1]+arm[i+2]*goal[j+2];
 const r00=dot(0,0),r11=dot(4,4),r22=dot(8,8);
 let i=dot(8,4)-dot(4,8),j=dot(0,8)-dot(8,0),k=dot(4,0)-dot(0,4),s=1+r00+r11+r22;
 if(s<1e-5){
  // Near half a turn, use the largest diagonal for a stable axis.
  if(r00>=r11&&r00>=r22){s=i;i=1+r00-r11-r22;j=dot(0,4)+dot(4,0);k=dot(0,8)+dot(8,0);}
  else if(r11>=r22){s=j;i=dot(0,4)+dot(4,0);j=1-r00+r11-r22;k=dot(4,8)+dot(8,4);}
  else{s=k;i=dot(0,8)+dot(8,0);j=dot(4,8)+dot(8,4);k=1-r00-r11+r22;}
  if(s<0){s=-s;i=-i;j=-j;k=-k;}
 }
 const f=w/Math.hypot(i,j,k,s);
 i*=f;j*=f;k*=f;s=1-w+s*f;
 const d=2/(i*i+j*j+k*k+s*s);
 const a=times(arm,[1-d*(j*j+k*k),d*(i*j+s*k),d*(i*k-s*j),0,
  d*(i*j-s*k),1-d*(i*i+k*k),d*(j*k+s*i),0,
  d*(i*k+s*j),d*(j*k-s*i),1-d*(i*i+j*j),0,0,0,0,1]);
 for(let n=0;n<3;n++)a[12+n]=(n===0?x:n===1?y:z)-sign*.62*a[n]+.15*a[4+n]-.56*a[8+n];
 return a;
}
const joints=new Float32Array(19*16);
// One rig drives both the GPU and the software z-buffer.
const skin={ride:0,bird:0,pull:-1,t:0,speed:0,sway:0,cloth:0,tight:false,coat:null};
// Half the width of a cell and the height of its centre, in model units. A hen
// is barely half as wide as a knight with his sword out, so she gets a closer view.
function lens(s){return s.tight?[1.56,1.16]:[2.56+.67*(s.wide?1:s.ride),.91+.67*s.ride];}
// Every breed keeps her own coat and trim, on both renderers. Steve is his own
// bird: white, whatever colour the runners are this week.
const breeds={hen:['#fff3dd','#eab676'],steve:['#fff6e6','#edc281'],rooster:['#ea6f2c','#ffb941'],knight:['#ecbd6c','#8a5430'],custard:['#fff3dd','#ffcf3a'],rubber:['#ffd933','#ff9a2c'],golden:['#fa941c','#ffd75e'],queen:['#fff1dc','#c9652c']};
const FOE_COATS={balloon:['#fff3dd','#e8794f'],thief:['#9a97b8','#4a4766'],piper:['#fff3dd','#3f7f63'],overbaked:['#3a2826','#ff8a2e'],egg:['#fff0d2','#c98a4e'],goose:['#ffffff','#aab4c8']};
const breed=(e,mount)=>mount==='steve'?breeds.steve:mount==='bird'&&FOE_COATS[e.foe]||breeds[e.broodQueen?'queen':e.chickSkin]||breeds.hen;
// The shader keeps what it was last told, and a crowd shares most of its settings.
// Send a value only when it is a new one.
const sent=new Map();
function tell(name,v){
 if(sent.get(name)===v)return;
 sent.set(name,v);gl.uniform1f(locations[name],v);
}
function sendRig(t,speed,sway,cloth){
 skin.t=t;skin.speed=speed;skin.sway=sway;skin.cloth=cloth;
 if(offline)return;
 tell('thrust',skin.wide?1:0);
 const [half,eye]=lens(skin);if(sent.get('half')!==half||sent.get('eye')!==eye){sent.set('half',half);sent.set('eye',eye);gl.uniform2f(locations.lens,half,eye);}
 tell('mounted',skin.ride);tell('bird',skin.bird);tell('bowPull',skin.pull);
 gl.uniformMatrix4fv(locations['joint[0]'],false,joints);
 gl.uniform4f(locations.motion,t,speed,sway,cloth);
}
// Where a hat sits, from the same head joint the helm is drawn with. In radii from
// the feet, for the shape in the view, so toppings lean with a dash, a hit or a stun.
function hatSpot(bird,pitch){
 const j=(bird?17:9)*16,up=Math.sqrt(1-pitch*pitch),[y,z]=bird?[-.45,1.66]:[0,1.973];
 const at=i=>joints[j+12+i]+y*joints[j+4+i]+z*joints[j+8+i];
 return {x:1.28*at(0),y:.72-1.28*(pitch*at(1)+up*at(2)),lean:Math.atan2(joints[j+8],pitch*joints[j+9]+up*joints[j+10])};
}
function tumble(e,t){
 // Rotate the very same visor and plume about the crown's centre of mass.
 skin.ride=0;skin.bird=0;
 const fall=clamp(e.z/30),tip=.54*e.rot+.24;
 const drop=times(pose(0,0,1,tip,.67*e.rot,e.rot*.43),pose(0,0,-1.62));
 joints.set(drop,112);joints.set(drop,144);
 
 sendRig(t,fall*.3,0,0);
}
// The marshal throws the real spoon. Only the projectile owns it
// between release and recovery, including on the software path.
function released(e){
 return e.target&&(e.step==='exhausted'||e.step==='warn'&&e.timer<=.18);
}
function castGrip(sidearm,ride,follow){
 return [sidearm?-.87+.56*follow:-.51+.28*follow,
  -(ride?.82:.97)-.115*sin(PI*follow),
  (sidearm?1.05-.17*follow:1.46-.53*follow)+(ride?.31:0)];
}
// Use the same rest saddle and field projection as the rig. Relative to
// the feet, independent of the arena camera and projectile collisions.
function castOrigin(sidearm,angle,r,mount,t=0,e={}){
 const [x,y,z]=castGrip(sidearm,!!mount,0),u=r*1.28;
 const travel=clamp(Math.hypot(e.vx||0,e.vy||0)/155);
 const yaw=PI*.5-angle,gait=(e.walk||0)*(mount==='steve'?1.44:1.17);
 const lift=travel*.049*sin(2*gait);
 let point;
 if(mount==='steve'){
  const base=pose(0,0,lift+.042*travel,.048*travel*cos(gait),.045*sin(t*3+gait),yaw);
  point=times(base,pose(x,y+.055*1.14,z+.966*1.14));
 }else if(mount==='pony'){
  const idle=sin(t*2.76+(Number(e.id)||0)*1.72);
  const base=pose(0,0,1.21+lift+.011*idle*(1-travel),.042*travel*cos(gait),.039*travel*sin(2*gait+.49)+.012*idle,yaw-PI/2);
  point=times(base,pose(-y,x,z+.033*.89));
 }else point=times(pose(0,0,.047*Math.abs(cos(e.walk||0))*travel,0,0,yaw),pose(x,y,z));
 const height=.42*point[13]+Math.sqrt(1-.42*.42)*point[14];
 return {x:u*point[12],y:r*.72-u*height};
}
// Stretch a joint without moving its anchor. Keeps the volume of the bird.
function squash(parent,x,y,z,k){
 const wide=1/Math.sqrt(k);
 return times(parent,[wide,0,0,0,0,wide,0,0,0,0,k,0,x*(1-wide),y*(1-wide),z*(1-k),1]);
}
// A hen has one plan and it shows. Heavy lids while she runs, saucer eyes when
// somebody interrupts, and a bill that opens for both.
const brow=[[-1,-.80],[1,.80]];
function face(e,t,skull,dizzy,peck,wind,prep,run){
 const seed=(Number(e.id)||0)*1.37;
 const shock=clamp(Math.max((e.flash||0)*7.2,(e.stun||0)*3.4,e.shove?1:0,e.startled||0));
 const blink=shock||prep||wind?1:clamp((Math.abs(((t+seed)%2.9)-1.45)-.03)*15);
 // Wide eyes grow away from the skull. A blink closes them on the line of the lid.
 const s=1+.30*shock+.08*wind,lid=Math.max(.12,blink);
 joints.set(times(skull,[s,0,0,0,0,s,0,0,0,0,s*lid,0,0,-.36*(1-s),1.325*(1-s*lid)-.02*shock,1]),64);
 for(const [side,a] of brow){
  const spin=t*11*side+seed,far=dizzy*(e.stun>.12?1:0);
  const out=.391+.437*(s-1)+.016*shock;
  const x=out*sin(a)+.04*far*cos(spin),y=-.40-out*cos(a),z=1.325+.045*far*sin(spin)-.02*shock;
  const p=(1-.36*shock)*Math.min(1,lid+.05);
  joints.set(times(skull,times(pose(x,y,z,0,0,0,p),pose(-.391*sin(a),.40+.391*cos(a),-1.316))),side<0?32:80);
 }
 // Raised brows for a surprise, a hard frown for the wind-up. In a blink they come
 // down and in with the lid, because there is no round eye left to sit on.
 joints.set(times(skull,pose(0,-.03*shock+.060*(1-lid),.115*shock-.035*wind-.03*prep*(1-shock)-.080*(1-lid))),16);
 const gape=.72*shock+.58*wind*(1-shock)+.42*prep+.10*run*(1+sin(t*13+seed))-.05*peck;
 joints.set(pivot(skull,0,-.64,1.18,gape,0,0),48);
}
function animate(e,t,mount,win,beat){
 // Unfold the light-swing anticipation over the enemy's entire warning.
 // Keep the pose as the actual Brawl hit takes over at the same wrist.
 const preparing=!beat&&e.campaignTell&&!(e.stun>0)&&!e.wpn;
 const lead=preparing?ease((e.campaignWindup||0)*1.35):
  beat?.phase==='anticipation'&&e.windRelease!=null?1-ease(beat.el/.06):0;
 if(!beat&&e.campaignTell&&!(e.stun>0)&&!e.wpn){
  beat={phase:'anticipation',kind:'light',el:.06*clamp(e.campaignWindup||0),edge:-1.4};
 }else if(beat?.phase==='anticipation'&&e.windRelease!=null&&beat.kind==='light'){
  beat={...beat,el:.06};
 }
 const cast=e.marshal&&e.step==='warn'&&e.target?clamp(1-e.timer/(e.warnMax||1.15)):0;
 const lift=cast?ease(cast/.67)*(1-ease((.30-e.timer)/.16)):0;
 const throwThrough=e.marshal&&released(e)?(e.step==='warn'?ease((.24-e.timer)/.2):1-ease(((e.recoveryMax||2.8)-e.timer)/.58)):0;
 const ride=mount==='pony'||mount==='steve',bird=mount==='steve'||mount==='bird';
 // Combat applies the lunge instantly. Let the footfall and saddle follow
 // the thrust through anticipation without moving the actor's world position.
 const releasing=beat?.kind==='heavy'&&beat.phase==='anticipation'&&e.releaseCharge>0;
 const held=releasing?1-ease(beat.el/.06):0;
 const impulse=held*(beat?.lunge||0),heading=e.face||0;
 const pace=impulse?Math.hypot((e.vx||0)-impulse*cos(heading),(e.vy||0)-impulse*sin(heading)):Math.hypot(e.vx||0,e.vy||0);
 const travel=bird&&e.state==='rush'?1:clamp(pace/155),gait=(e.walk||0)*(bird?1.44:1.17);
 const hoofLift=travel*.049*sin(2*gait);
 let seat;
 skin.ride=ride?1:0;
 skin.bird=!bird?0:ride?1:e.chickSkin==='golden'?3:e.chickSkin==='rubber'?2:1;
 const speed=ride?0:clamp(pace/145),stride=e.walk||0;
 const phase=sin(stride)*speed,step=cos(stride)*speed;
 const idle=sin(t*2.76+(Number(e.id)||0)*1.72);
 const hit=clamp((e.flash||0)*5+(e.stun||0)*3),rush=e.dashT>0?1:0;
 const bash=beat?.kind==='bash';
 // A planted step leads the shield. The edge stays presented throughout
 // contact. Use simulation seconds so a slower display sees the same stop.
 const pulse=bash?ease((beat.el-.036)/.044)*(1-ease((beat.el-.124)/.056)):0;
 const coil=bash?ease(beat.el/.032)*(1-ease((beat.el-.036)/.034)):0;
 const braceUp=bash?1-ease((beat.el-.127)/.053):0;
 const guard=e.storyGuard??(e.blocking?1:braceUp);
 const back=beat?.phase==='anticipation',follow=beat?.phase==='recovery',p=beat?clamp(back?beat.el/.06:follow?beat.out:beat.p):0;
 const stab=beat?.kind==='stab',heavy=beat?.kind==='heavy';
 // A third cut starts high over the gauntlet and drops through contact.
 // Keep its reach, blade yaw and active frames identical to a light cut.
 const finish=beat?.kind==='light'&&e.cutStep===3;
 const chop=finish?(back?ease(p):follow?-.34*(1-ease(p)):1-1.34*ease(p)):0;
 // Full extension needs the wider cell, even with both feet on the floor.
 skin.wide=!ride&&(stab||finish||e.charge>0||heavy&&(e.releaseCharge>0||e.heavyReach));
 const swingWeight=!beat||bash?0:back?ease(p):follow?1-ease(p):1;
 const drive=stab?swingWeight*(back?.38:follow?.51:.38+.62*ease(Math.min(1,p*2))-.49*ease((p-.5)*2)):0;
 const spin=beat&&!bash&&!stab?(back?-ease(p):follow?1-ease(p):2*ease(p)-1):0;
 const strike=beat&&!back&&!follow?sin(p*PI):0;
 const draw=held?clamp(e.releaseCharge*2.75)*held:clamp((e.charge||0)*2.75);
 const salute=win?.92+.15*sin(t*6):clamp(e.storyRaise||0)*.76;
 const rise=win?.24*Math.max(0,sin(t*5)):0;
 const yaw=PI*.5-(Number.isFinite(e.face)?e.face:PI*.5);
 if(mount==='pony'){
  // The shoulder leads the diagonal pair. Settle the saddle on the
  // supporting side and steady it as the rider lines up a cut.
  const steady=(1-swingWeight)*(1-pulse)*(1-guard);
  const pitch=steady*(.039*travel*sin(2*gait+.49)+.012*idle+.052*rush);
  const roll=steady*.042*travel*cos(gait);
  const base=pose(0,0,1.21+hoofLift+.011*idle*(1-travel),roll,pitch,yaw-PI/2,.89);
  // Bramble faces +X. Return to -Y and remove model scale for the rider.
  seat=times(base,pose(0,0,.033,0,0,PI/2,1/.89));
  joints.set(base,160);
  for(let i=0;i<4;i++){
   const a=gait+(i<2?-.14:PI)+(i%2?PI:0);
   const leg=pivot(base,i<2?-.68:.68,i%2?.28:-.28,-.32,0,-(i<2?.33:.385)*sin(a)*travel,0);
   plant(leg,contact.pony[i],.177*Math.max(0,cos(a))**2*travel);
   joints.set(leg,16*(11+i));
  }
 }else if(bird){
  // The flock uses seconds for recovery. In story poses the director supplies a weight.
  const dizzy=ride?0:ease((e.stun||0)*4),rushBird=e.state==='rush'?1:0;
  const peck=(1-dizzy)*ease(e.peckStrike??e.peck??0),wind=ease(e.peckWind||0);
  const prep=e.state==='tell'?clamp(1-e.timer/1.12):0,squat=ease(prep);
  const beatPhase=2*PI*(prep*2+prep*prep*2.25);
  const flutter=prep?.38+.29*sin(beatPhase)+.31*prep:clamp(e.flutter||0);
  // A driven hen tucks its feet and catches its balance with both wings.
  const airborne=e.shove?sin(PI*clamp(e.shove.age/.30)):0;
  const drop=.15*squat+.10*dizzy+.05*peck-.38*airborne;
  // On foot she waddles, bounces and gives under her own weight. The saddle stays level.
  const waddle=ride?0:Math.min(1,travel*1.45)*(1-dizzy),bounce=waddle*Math.abs(sin(gait));
  const jolt=ride?0:clamp((e.flash||0)*7.2);
  const give=ride?1:1+.19*waddle*(Math.abs(sin(gait))-.55)-.19*squat+.17*airborne+.10*wind-.09*peck+.15*jolt*cos((e.flash||0)*44)+.028*(1-travel)*sin(t*3.1+(Number(e.id)||0));
  const roll=.045*sin(t*3+gait)+.17*dizzy*sin(t*8)+.15*waddle*sin(gait);
  const lean=.048*travel*cos(gait)+.22*peck-.18*wind+.20*dizzy+.115*squat+.14*rushBird-.64*airborne;
  const base=pose(0,0,hoofLift+.042*travel-drop+.17*bounce,lean,roll,yaw,ride?1.14:1.03);
  const high=ride?base:times(base,pose(0,0,.62*(give-1)));
  // Blender sockets keep the eyes, beak, visor and crown rigid through the lunge.
  // Counter-rotate the head on the running cycle to steady the sight line.
  const nod=.046*idle-.095*travel*cos(gait)+.51*peck-.21*wind+.32*dizzy-.19*squat+.07*rushBird;
  const neck=pivot(high,0,-.30,1.10,nod,-roll*.64,.075*idle+.23*dizzy*sin(6*t));
  const skull=times(neck,pose(0,-.105*peck+.06*wind-(ride?.046*travel*sin(gait):.085*waddle*sin(2*gait-.5)),.04*wind));
  // The goose draws herself up to her full height before a honk.
  if(e.foe==='goose'&&wind)for(let i=8;i<11;i++)skull[i]*=1+.16*wind;
  joints.set(skull,17*16);
  joints.set(pivot(high,0,.46,.82,.22*peck-.15*wind+.085*idle+.16*travel*sin(gait-.4)-.26*dizzy+.22*squat,0,.09*sin(t*4)+.16*waddle*sin(gait)),18*16);
  if(ride)seat=times(base,pose(0,.055,.966,0,0,0,1/1.14));
  joints.set(ride?base:squash(base,0,.05,.30,give),160);
  for(let i=0;i<2;i++){
   const a=gait+PI*i,sign=i?1:-1;
   const foot=pivot(base,.2*sign,0,.36,.54*sin(a)*travel,0,-sign*(.42*dizzy+.15*squat+.58*airborne));
   plant(foot,contact.bird_base[i],.12*Math.max(0,cos(a))**2*travel+.48*airborne);
   joints.set(foot,16*(11+i));
   const flare=ride?.14+(.27+.24*sin(2*gait))*travel:
    (.16+(.47+.43*sin(2*gait))*travel+.94*flutter+.69*wind+.42*bounce)*(1-dizzy)-.15*dizzy+1.38*airborne;
   joints.set(pivot(high,sign*.52,.07,.97,-.39*dizzy,-sign*flare,0),16*(13+i));
  }
  // Nobody is riding this one. Her own face uses the joints of his arms.
  if(!ride){skin.pull=-1;face(e,t,skull,dizzy,peck,wind,prep,waddle);sendRig(t,speed,0,0);return;}
 }
 const kneel=clamp(e.kneel||0);
 const rootM=seat||pose(0,0,rise+.047*Math.abs(step)-.06*guard-.083*draw-.162*kneel-.079*throwThrough,0,0,yaw);
 // Lead the cut with the sword shoulder. The shield pulls back as the
 // right hand passes the visor, keeping the hilt clear of the breastplate.
 // High guard on the far side of the arena camera. Lift from the
 // shoulder rather than displacing the weapon from its palm.
 const high=clamp(-sin(e.face||0)*1.45-.36+(ride?.08:0));
 // Recoil is an animation of the shoulder and its linked palm. The
 // simulation owns shot direction and cooldown, even on the last round.
 const weapon=e.wpn?.kind,instructor=twoHandBow(e);
 const release=weapon&&weapon===e.fired?clamp((t-e.firedAt)/.22):1;
 const aimDraw=!instructor?0:release<1?1-ease(release*4):clamp(e.nock??.62);
 const pull=.48*aimDraw;
 const cross=weapon==='crossbow',span=e.span??1;
 // Recoil first, span the string, seat the quarrel, then level the stock.
 const cock=cross?ease((span-.22)/.52):0;
 const reload=cross?ease((span-.08)/.28)*(1-ease((span-.72)/.28)):0;
 // The active sleeve constraint joins each extended gauntlet to the pauldron.
 skin.pull=cross?.46*cock:instructor?pull:e.keyGrip||e.contact||e.training||bash||guard||e.rescue||win||swingWeight?0:-1;
 const thrower=weapon==='bombs'||weapon==='croissant';
 const kick=thrower?0:sin(PI*Math.sqrt(release))*(weapon==='cannon'?1:weapon==='ak47'?.25:.55);
 const free=weapon&&!beat&&!guard;
 const brace=free?e.regrip??1:0;
 // The glove reaches full extension just after the projectile leaves.
 // A low sidearm cast reads differently from an overhand Bomb Bag lob.
 const casting=free&&e.emptyGrip&&!(e.stun>0||e.dashT>0);
 const through=casting?1-ease((e.castAge-.045)/.175):0;
 const sidearm=weapon==='croissant';
 const turnCast=through*(ride?.56:1)*(sidearm?.48:.32);
 if(through)skin.pull=0;
 const shoulder=swingWeight*(stab?.71:.80-.41*spin);
 // A mounted cut must clear the pony's neck. Lift the whole arm from
 // the shoulder and finish in a high guard, keeping the sweep in sync.
 const saddleCut=mount==='pony'&&!weapon&&!stab&&!bash?swingWeight*(.82+.18*spin)*(1-.67*high):0;
 const loose=ride?(1-swingWeight)*(1-pulse)*(1-guard):0;
 const posting=ride?travel*((bird?.064:.044)*sin(gait*2-.37)+.072*loose):0;
 const rebound=loose*(travel*(.018+.044*sin(gait*2-.95))-.061*hit);
 const press=(pulse-.49*coil)*(ride?.55:1);
 // A truce bends from the hips while both boots remain planted.
 const respect=e.bowRespect||0;
 const torso=times(rootM,pose(.024*phase,-.085*drive+.075*kick-.131*press-.09*turnCast,.014*idle-.045*drive-.061*coil+rebound,.29*turnCast+.13*drive+.158*press+posting-.085*kick+.28*kneel+.36*respect-.17*lift+.39*throwThrough+.09*speed+.24*rush-.18*hit+.11*guard,-phase*.055+.042*idle,phase*.115+turnCast+spin*(finish?.74:.54)+shoulder-.47*saddleCut-.29*press-draw*.56-(instructor?.48+.36*aimDraw:0)));
 joints.set(torso);
 for(const sign of [-1,1]){
  let leg;
  if(seat){
   // Keep each sole flat on the footboard. Pull the greave back to the
   // hip above the ankle so the boot stays visible beyond the saddlecloth.
   const board=bird?pose(sign*.706,-.009,.003):pose(sign*.658,-.053,-.178);
   board[8]=-sign*(bird?.77:.65);board[9]=.12;board[10]=bird?1:1.4;
   leg=times(seat,times(board,pose(-sign*.22,.07,.025)));
  }else leg=times(rootM,pose(sign*(guard?.06:0),-phase*.205*sign-.234*sign*kneel-sign*.14*press,.16*Math.max(0,step*sign)+.17*kneel,
   -sign*phase*.29+(sign<0?1.03:0)*kneel,-sign*.025,0));
  joints.set(leg,sign<0?16:32);
 }
 const arm=pivot(torso,-.5,0,1,-.52-.48*brace+.18*reload-.46*aimDraw+kick*.39-(stab?.42*drive:.25*strike)-(.49+.81*high)*swingWeight-1.31*saddleCut-.25*phase-.3*draw-1.62*salute-1.49*lift-.76*throwThrough-.18*guard+.51*press,-.06+.24*hit+.20*draw-.23*press,spin*.42);
 const left=pivot(torso,.5,0,1,-.29-.55*aimDraw+.24*phase-.81*guard-.43*(bash?strike:0),.08,.12-.6*guard);
 let longbow=null;
 if(instructor){
  // Raise the leading fist clear of the breastplate. Cant the stave,
  // leaving the arrow along +Z in the same yaw as the real shot.
  const lift=release<1?1-ease(release):aimDraw;
  const grip=times(rootM,pose(ride?-.27:.165,-.88-.21*lift+.044*kick,1.005+.112*lift+.014*idle+(ride?.34:0)));
  const pitch=PI*.5-.036-(ride?.18:.43)*(1-lift)-.065*kick;
  longbow=times(pose(grip[12],grip[13],grip[14],pitch,0,yaw,1.14),pose(0,0,0,0,0,ride?.73-.10*lift:1.38-.19*lift));
  left.set(hold(torso,1,grip[12],grip[13],grip[14]));
  // After the loose, the fingers follow through beside the cheek.
  const reach=.215+(release<1?.48*(1-ease((release-.30)/.7)):pull);
  const n=i=>longbow[12+i]-longbow[8+i]*reach;
  arm.set(hold(torso,-1,n(0),n(1),n(2)));
 }
 // Let the player see the weapon clear of the plumes when the
 // sword arm is on the far side. Position the glove before the hilt.
 const onPost=!win&&!beat&&!weapon&&!(e.stun>0)?e.watchRaise||0:0;
 const display=Math.max(lead,lift,onPost);
 const side=cos(e.face||0)>.1?1:cos(e.face||0)<-.1?-1:sin(e.face||0)>0?-1:1;
 const victory=win&&!e.wpn&&!beat&&!e.ceremony&&!e.rescue&&e.assist==null;
 const flagSide=sin(yaw)*.55-cos(yaw);
 // A three-quarter cut passes in front of the visor on the near side,
 // and to the outside of the tall crest when the back is to the camera.
 const nearQuarter=ease((cos(yaw)-.35)/.43)*ease((sin(yaw)+.02)/.38);
 const farQuarter=ease((high-.09)/.53)*ease((.10-sin(yaw))/.56);
 if(victory){
  // The glove travels around the outside of the helm before lifting.
  // Keep the two horn tips clear of the bowl throughout the salute.
  const x=1.016*Math.tanh(flagSide*8);
  const z=1.172+.151*sin(t*6)+rise+(seat?seat[14]:0);
  arm.set(hold(torso,-1,x,-.39-.43*(1-Math.abs(x)),z));
 }else if(through){
  const follow=ease(e.castAge/.095);
  const [x,y,z]=castGrip(sidearm,ride,follow);
  const target=times(rootM,pose(x,y,z));
  const point=i=>{
   const palm=arm[12+i]-.62*arm[i]-.15*arm[4+i]+.56*arm[8+i];
   return palm+(target[12+i]-palm)*through;
  };
  const a=point(0),b=point(1),c=point(2);
  arm.set(reachGrip(arm,hold(torso,-1,a,b,c),through,a,b,c));
 }else if(swingWeight&&!weapon&&!e.marshal){
  // Lead with the shoulder, then straighten the elbow. The existing
  // simulation still supplies the blade's yaw and the contact interval.
  const reach=(stab?.34*drive:(heavy&&e.heavyReach?.37:.184)*strike)+.099*swingWeight;
  const liftCut=Math.max(0,chop);
  const reachSide=finish?swingWeight*(.53*high+.21*liftCut):0;
  const extend=times(rootM,pose(-.374+.195*spin-reachSide,-.84-reach-.14*liftCut,.916+.66*chop+.119*strike+.196*high+.32*saddleCut));
  const hand=i=>arm[i+12]-.62*arm[i]-.15*arm[i+4]+.56*arm[i+8];
  const take=i=>{
   const target=hand(i)+(extend[12+i]-hand(i))*swingWeight*(ride?.48:.73);
   const front=i===0?-.64-.53*liftCut:i===1?-.96-.16*liftCut:target;
   const rear=i===0?.82:i===1?.78:target+.167;
   return target+swingWeight*(nearQuarter*(front-target)+farQuarter*(rear-target));
  };
  const x=take(0),y=take(1),z=take(2);
  arm.set(reachGrip(arm,hold(torso,-1,x,y,z),swingWeight,x,y,z));
 }
 // Pull the grip outside the pauldron for a charged cut. The wrist
 // eases into the same sweep on release, including from the saddle.
 if(draw&&!weapon&&!victory){
  const goal=times(rootM,pose(-.982,.50,1.42));
  const palm=i=>arm[i+12]-.62*arm[i]-.15*arm[i+4]+.56*arm[i+8];
  const to=i=>palm(i)*(1-draw)+goal[i+12]*draw;
  const x=to(0),y=to(1),z=to(2);
  arm.set(reachGrip(arm,hold(torso,-1,x,y,z),draw,x,y,z));
 }
 if(display>0){
  const palm=i=>arm[i+12]-.62*arm[i]-.15*arm[i+4]+.56*arm[i+8];
  const x=palm(0),y=palm(1),z=palm(2);
  const px=x+display*(side*(onPost?.80:e.marshal?.88:.78)-x);
  const py=y+display*(-.27-y)*.54;
  const pz=z+display*((onPost?1.12:e.marshal?1.35:1.07)-z);
  const grip=hold(torso,-1,px,py,pz);
  arm.set(onPost?reachGrip(arm,grip,onPost,px,py,pz):grip);
 }
 if(e.hallGuard){
  // The point rests outside the visor. Each knight breathes independently
  // and keeps a bent elbow when the hand comes up for a greeting.
  const lead=e.hallGuard==='lead',greet=lead?(e.storyRaise||0):0;
  const pitch=lead?-.89-.065*idle-.28*greet:-.72-.058*idle;
  arm.set(pivot(torso,-.5,0,1,pitch,0,lead?-.57:e.hallGuard==='left'?-.81:.32));
 }
 if(e.assist!=null){
  // The free hand meets the other actor at the authored contact point.
  const extend=clamp(e.assist),side=e.crossingGuard?-1:1;
  const offered=pivot(torso,side*.5,0,1,-.48-1.04*extend,0,-side*.22*extend);
  const reach=times(offered,pose(0,-.045*extend,-.31*extend));
  // Solve the two palms in the story camera's projection. Keep Z depth for occlusion.
  if(e.contact){
   const p=e.contact;
   const point=k=>reach[k]+.62*side*reach[k-12]-.15*reach[k-8]+.56*reach[k-4];
   reach[12]+=(p.x-point(12))*p.weight;
   reach[14]+=(p.y-.225*point(13)-Math.sqrt(1-.225**2)*point(14))*p.weight/Math.sqrt(1-.225**2);
  }
  if(e.crossingGuard)arm.set(reach);else left.set(reach);
 }
 if(e.ceremony){
  const hand=pivot(torso,-.50,0,1,-1.69+.2*kneel+.32*respect,.29,.79);
  arm.set(hand);
 }
 const receiveKeys=e.keyGrip&&!e.marshal;
 if(e.keyGrip){
  // Both gloves meet at the same projected point in the close-up.
  const p=e.keyGrip,up=Math.sqrt(1-.225**2);
  const hand=receiveKeys?left:arm,sign=receiveKeys?1:-1;
  const palm=i=>hand[i+12]+sign*.62*hand[i]-.15*hand[i+4]+.56*hand[i+8];
  const y=palm(1)+(-.86-palm(1))*p.weight;
  const x=palm(0)+(p.x-palm(0))*p.weight;
  const z=palm(2)+((p.y-.225*y)/up-palm(2))*p.weight;
  hand.set(reachGrip(hand,hold(torso,sign,x,y,z),p.weight,x,y,z,sign));
 }
 joints.set(arm,48);joints.set(left,64);
 const serve=e.serve||0,offer=e.offer||0;
 // A broken guard recoils outwards, then hangs low until the next block
 // is nearly available. Both renderers use this joint and the same grip.
 const lock=clamp((e.guardLock||0)/.8),down=e.storyPose||e.hallGuard||e.training||bash?0:ease(lock/.43);
 const recoil=down*ease((lock-.65)/.28);
 const shield=e.crossingGuard&&e.storyPose?times(torso,pose(.50-.28*guard,-.67-.24*guard-.39*serve-.11*offer,.78+.27*guard+.09*serve+.18*offer,.1+.12*guard-1.67*serve,.06*phase,-.51+.26*guard+.63*serve,1.37)):times(torso,pose(.74-.57*guard+.13*down+.12*recoil,-.38-.48*guard-.56*pulse+.126*coil+.29*recoil,.79+.20*guard+.068*phase+.156*pulse-.092*coil-.24*down,.05+.11*guard-.27*press-.34*down,.075*phase+.55*down,-.47+.42*guard+.21*press-.53*recoil,1.29));
 if(e.hallGuard){
  const leftWing=e.hallGuard==='left';
  shield.set(times(torso,pose(leftWing?.42:.64,-.54,.777+.028*idle,.07,0,leftWing?-.25:-.53,1.29)));
 }
 if(down||e.hallGuard||e.training||bash||e.blocking&&!e.storyPose||e.rolls&&e.crossingGuard){
  // The fist stays locked to the grip, including at full extension.
  joints.set(hold(torso,1,shield[12]+shield[4]*.115,shield[13]+shield[5]*.115,shield[14]+shield[6]*.115),64);
 }
 if(e.assist!=null&&e.crossingGuard){
  const tucked=times(torso,pose(.695,-.24,.658,.23,0,-.97,1.21));
  shield.set(tucked);
 }
 joints.set(shield,80);
 // The child arrives carrying both lunches. Every loaf rides the tray
 // in local space, including during a turn or a seek in the story player.
 if(e.rolls===1&&e.crossingGuard){
  const loaf=times(shield,pose(0,-.234,0,PI/2,0,0,.76));
  if(e.rollFrom){
   const p=e.rollFrom,up=Math.sqrt(1-.225**2);
   loaf[12]+=(p.x-loaf[12])*p.weight;
   loaf[14]+=(p.y-.225*loaf[13]-up*loaf[14])*p.weight/up;
  }
  joints.set(loaf,192);
 }else if(e.rolls&&e.crossingGuard){
  for(let i=0;i<3;i++){
   const spacing=e.rolls===2?.185:.244;
   joints.set(times(shield,pose(0,-.204,(i-1)*spacing,0,0,0,e.rolls===2?1.15:.94)),16*(11+i));
  }
 }
 const gx=arm[12]-.62*arm[0]-.15*arm[4]+.56*arm[8],gy=arm[13]-.62*arm[1]-.15*arm[5]+.56*arm[9],gz=arm[14]-.62*arm[2]-.15*arm[6]+.56*arm[10];
 // The grip follows the palm, the tip sweeps through the active interval and settles.
 // Blend the waiting blade into the strike. By the first active frame
 // its yaw and pitch are entirely controlled by the combat timeline.
 const swing=swingWeight+draw*.5;
 // Present the edge outside the visor in profile. Only the waiting
 // stance changes, the simulated beat takes over at the active frame.
 const steel=!weapon&&(!e.blade||e.blade==='steel');
 // When moving away, open the elbow line laterally so the blade
 // clears the far pauldron and taller helmet ornaments.
 const present=steel?1-ease(-sin(e.face||0)*1.32):0;
 // From a parry, lower the waiting point towards the opponent. A cut
 // takes over the same wrist before contact, irrespective of the bonus.
 const respond=!weapon&&!e.storyPose&&!victory?ease((e.riposte||0)/.20)*(1-guard)*(1-draw):0;
 const restPitch=.46*respond+(ride?.26:.39)+present*(ride?.36:.35)+.068*idle+.105*phase-(.68+.27*present)*salute+(.30-.11*present)*guard-.56*draw-.91*lift-.61*press;
 const readyPitch=ride?.91:1.03;
 const targetPitch=stab?1.51:heavy?.94+.18*strike:readyPitch+.17*strike;
 const cutPitch=restPitch+(targetPitch-restPitch)*swingWeight+(readyPitch-restPitch)*draw*.5-1.29*draw-.46*high*swing-.47*saddleCut;
 // +Z in the blade mesh is the tip. World angles increase clockwise,
 // while Blender yaw increases counter-clockwise. Use the actual sweep.
 const atRest=-.70+.14*respond+.43*present+.10*phase-(steel?.51*nearQuarter-.35*farQuarter:0);
 const aim=stab?.025:-(beat?.edge??0);
 const turn=yaw+atRest*(1-swing)+aim*swingWeight+.56*draw;
 // Raise the point as it passes through the sightline. Maintain the
 // ground-plane azimuth of the authoritative strike, including thrusts.
 const endOn=swing*ease((Math.abs(cos(turn))-.54)/.45);
 const limit=cos(turn)>0?.63:.97;
 const pitched=cutPitch-.56*chop;
 const pitch=Math.max(finish?.18:-Infinity,pitched-endOn*Math.max(0,pitched-limit)+draw*ease((-cos(turn)-.23)/.72)*Math.max(0,-.27-cutPitch));
 // Open the wrist a little at rest so the short spoon clears the horned helm.
 const spoon=e.blade==='spoon'&&!e.wpn;
 let item=pose(gx,gy,gz,pitch,-.38+(stab?.38:.36)*swing-(spoon?.24*(1-swing):0),turn,spoon?1.13:1.04);
 if(victory){
  const fan=Math.tanh(flagSide*8);
  item=pose(gx,gy,gz,.17+.37*Math.abs(fan),0,1.33*fan,spoon?1.13:1.04);
  if(spoon)item=times(item,pose(0,0,0,0,0,1.44*fan));
 }else if(steel&&swing&&!display){
  // Present the broad face of the blade on profile views. Roll along
  // its own spine, preserving the hand, the tip and the swept sector.
  item=times(item,pose(0,0,0,0,0,1.15*sin(turn)*swing));
 }
 if(display>0){
  const bend=(a,b)=>a+Math.atan2(sin(b-a),cos(b-a))*display;
  const raise=bend(pitch,onPost?.52:e.marshal?.64:.86);
  const bearing=bend(turn,side*PI*.5);
  item=pose(gx,gy,gz,raise,(-.38+.36*swing)*(1-display),bearing,spoon?1.13:1.04);
  if(onPost&&steel)item=times(item,pose(0,0,0,0,0,1.15*side*onPost));
  // Roll the bowl toward the lens instead of presenting its thin edge.
  if(spoon)item=times(item,pose(0,0,0,0,0,1.42*side*display));
 }
 if(e.hallGuard){
  const lead=e.hallGuard==='lead',greet=lead?(e.storyRaise||0):0;
  const tilt=lead?-.065-.015*idle+.026*greet:-.057-.014*idle;
  item=pose(gx,gy,gz,.23-.17*greet,tilt,0,spoon?1.13:1.04);
  if(spoon)item=times(item,pose(0,0,0,0,0,-.44));
 }
 // A big swing grows the sword in the hand. Only the arena sets this.
 if(e.bigBlade>1&&!weapon&&!display&&!victory&&!e.hallGuard)item=times(item,pose(0,0,0,0,0,0,e.bigBlade));
 // This Meshy spoon is authored bowl-first at local Z=0, with its
 // handle at +Z. Turn only the held instance around the palm. The
 // table, visitor and planted prop use their own bind transforms.
 if(spoon)item=times(item,pose(0,0,1.23,Math.PI,0,0,1.18));
 if(longbow)item=longbow;
 else if(weapon==='bow'&&guard){
  // Carry the empty stave upright on the outside of the raised shield.
  item=times(pose(gx,gy,gz,1.36,0,yaw-.2,1.04),pose(0,0,0,0,0,1.32));
 }
 else if(cross){
  const tuck=guard||bash;
  const tilt=tuck?.53:PI*.5-.036-.24*kick-.54*reload;
  const axis=pose(gx,gy,gz,tilt,0,yaw-(tuck?.26:0),1.1);
  item=times(axis,pose(0,0,0,0,0,tuck?.98:.14+.62*reload));
 }
 else if(weapon&&brace){
  const elevation=thrower?.68:PI*.5-.036-(weapon==='cannon'?.35:.19)*kick;
  const axis=pose(gx,gy,gz,elevation,0,yaw,1.12);
  const roll=weapon==='croissant'?.45:0;
  item=roll?times(axis,pose(0,0,0,0,0,roll)):axis;
 }
 if(e.rescue){
  // The prop leaves the hand only once it is resting on the floor.
  // Solve it in stage space so changing the stance cannot drag it along.
  const {lay,reach}=e.rescue;
  const x=gx+(-.46-gx)*lay,y=gy+(-1.01-gy)*lay,z=gz+(.086-gz)*lay;
  item=pose(x,y,z,pitch*(1-lay),-.38-(PI*.5-.38)*lay,turn*(1-lay),spoon?1.13:1.04);
  const catchAt=times(rootM,pose(-.31,-.93,.61));
  const grip=(v,i)=>v+reach*(catchAt[12+i]-v);
  joints.set(hold(torso,-1,grip(x,0),grip(y,1),grip(z,2)),48);
  const offered=pivot(torso,.5,0,1,-.43-.78*reach-.3*lay,0,-.14);
  joints.set(times(offered,pose(0,0,-.25*reach)),64);
 }
 if(e.storeKeys){
  const pendulum=e.keyGrip?.swing??(.19*phase+.045*idle);
  const glove=i=>left[12+i]+.62*left[i]-.15*left[4+i]+.56*left[8+i];
  item=receiveKeys?pose(glove(0),glove(1),glove(2),0,pendulum,.18,1.24):pose(gx,gy,gz,0,pendulum,.18,1.24);
 }
 joints.set(item,96);
 const head=pivot(torso,0,0,1.18,.14*kneel+.27*respect+.025*idle+.05*step-.17*hit+.09*draw,-.027*idle,-.39*spin-.76*shoulder-.063*phase-(e.crossingGuard&&!e.storyPose?.44*cos(e.face):0)+(instructor?.44+.33*aimDraw:0)+(e.glance||0));
 if(e.crossingGuard){
  const blink=Math.max(0,1-Math.abs((t+.39)%3.17-1.61)*11);
  const eyes=pose(0,0,1.625*blink*.93);
  eyes[10]=1-blink*.93;joints.set(times(head,eyes),160);
 }
 joints.set(head,112);joints.set(torso,128);joints.set(head,144);
 
 // Shield fittings and chest badges share an export. Keep only the
 // shield joint in frame when baking an individual emblem icon.
 if(e.samplePart==='emblem')joints[12]+=8;
 sendRig(t,ride?travel:speed,mount==='pony'?.067*travel*sin(2*gait):.12*phase+.23*spin,e.cape==='teaTowel'?1:e.cape==='burntToast'?2:0);
}
function rgb(name,color){
 if(color&&sent.get(name)===color)return;
 sent.set(name,color);
 let v=parseInt(String(color).replace('#',''),16);
 if(!Number.isFinite(v))v=0xffc353;
 gl.uniform3f(locations[name],((v>>16)&255)/255,((v>>8)&255)/255,(v&255)/255);
}
// Cooks share the knight projection, colour grading, depth test and context recovery.
// z = 0 is the sole of a clog. Walk phase comes from the simulation, never wall time.
const staff=[
 {name:'Mabel',coat:'#d04c73',skin:'#b97553',hat:-.107,height:1,parcel:'orders'},
 {name:'Alf',coat:'#fbb335',skin:'#ffbe8c',hat:.09,height:.87,parcel:'sack'},
 {name:'Pip',coat:'#16b9ad',skin:'#f1a678',hat:.17,height:.94,parcel:'pail'}
];
function cookPose(e,t){
 const {chef:i,parcel,stride,turn}=e,k=staff[i],cling=e.cling||0;
 const a=sin(stride),lift=1-cos(2*stride),breath=sin(t*2.64+i*1.39);
 const look=sin(t*1.61+i*.83),shift=.028*breath+.054*lift;
 const root=pose(0,0,0,0,0,turn+.046*look);
 const body=times(root,pose(.045*a,0,shift-.08*cling,cling?.24*cling:parcel?.045:.032*lift,.046*a,.094*a));
 joints.set(body);
 for(let s=-1;s<=1;s+=2){
  const step=a*s,up=Math.max(0,-step);
  const foot=times(root,pose(0,.244*step,.119*up,.22*up,0,0));
  joints.set(foot,s<0?16:32);
  const arm=pivot(body,s*.43,0,.91,cling?-.26-1.59*cling:parcel?-(['orders','custardDish','soupDish'].includes(parcel)?.492:.861)+.046*breath:-.77*step-.104*breath,parcel?s*.05:-s*.09,0);
  if(e.loaf){
   const p=e.loaf,up=Math.sqrt(1-.225**2);
   const palm=k=>arm[k+12]+s*.529*arm[k]-.146*arm[k+4]+.56*arm[k+8];
   arm[12]+=(p.x-.12+s*.13-palm(0))*p.weight;
   arm[14]+=(p.y-.123+s*.037-.225*palm(1)-up*palm(2))*p.weight/up;
  }
  joints.set(arm,s<0?48:64);
 }
 // The receipt is clamped between the mitts. Carry both hands up
 // with the same sheet when the witness turns it toward the player.
 if(parcel==='dispatch'){
  const lift=clamp(e.show||0);
  const sheet=times(body,pose(0,-.608-.064*lift,.702+.185*lift+.024*breath,-.28+.185*lift,0,0,.285));
  joints.set(sheet,224);
  for(const s of [-1,1]){
   const arm=pivot(body,s*.43,0,.91,-.96-.66*lift,.013*s,0);
   joints.set(arm,s<0?48:64);
  }
 }
 const head=pivot(body,0,0,1.04,.064*breath-.055*lift-.3*cling,-.047*look-.021*a,.183*look-.089*a);
 joints.set(head,112);
 const blink=clamp((Math.abs(((t+i*.854+1.153)%3.719)-1.85)-.015)*14);
 const eyes=pose();eyes[10]=Math.max(.066,blink);eyes[14]=1.441*(1-eyes[10]);
 joints.set(times(head,eyes),160);
 const smile=pose();smile[10]=1+.28*breath+.52*lift;smile[14]=1.212*(1-smile[10]);
 joints.set(times(head,smile),176);
 const hat=pose(0,0,1.84*(1-k.height));hat[10]=k.height;
 joints.set(times(pivot(head,0,0,1.837,.023*lift,k.hat+.041*a,0),hat),192);
 joints.set(pivot(head,0,.06,1.35,.29*a+.055*look,.1*look,0),208);
 skin.ride=0;skin.bird=0;
 
 sendRig(0,0,0,0);
}
function cook(c,name,x,y,h,stride=0,t=0,task={}){
 const i=staff.findIndex(s=>s.name===name);
 if(i<0||!kit?.parts?.cook)return false;
 const k=staff[i],e={chef:i,stageHeight:h,color:k.coat,parcel:task.dish&&kit.parts[task.dish]?task.dish:task.carry?k.parcel:'',stride:stride||0,
   show:clamp(task.show||0),cling:clamp(task.cling||0),turn:task.turn??(stride?.55:[.26,-.21,-.27][i]),storyPose:h>89};
 if(task.loaf){
  const p=task.loaf,u=h/2.65;
  e.loaf={x:(p.x-x)/u,y:(y-p.y)/u,weight:clamp(p.weight)};
 }
 if(!prepare([e],t,h>89,{mounted:()=>'',winner:()=>false}))return false;
 const f=frames.get(e),unit=h/2.65,side=unit*5.12;
 c.drawImage(f.sheet||surface,f.x,f.y,f.side,f.side,x-side/2,y-unit*3.47,side,side);
 return true;
}
// Film, bridge cameo and review sheet all sample this one puppet.
function visitorPose(e,t){
 const {turn,reach,crouch,walk,load,look}=e;
 const phase=sin(walk),foot=Math.abs(phase),breathe=sin(t*2.55);
 const run=walk?1:0;
 const root=pose(0,0,0,0,0,turn);
 const body=times(root,pose(.052*phase,.048*crouch,.067*foot+.021*breathe-.117*crouch,.09*reach+.12*crouch+.044*run,.053*phase,.055*phase));
 joints.set(body);joints.set(body,128);
 for(let sign=-1;sign<=1;sign+=2){
  const step=sign*phase;
  joints.set(times(root,pose(0,.262*step,Math.max(0,-step)*.124,.16*Math.max(0,-step),0,0)),sign<0?16:32);
  const taking=load==='bun'||load==='spoon'||reach>0;
  const extension=taking?.13+.17*reach:0;
  const z=load==='spoon'?.11:load==='bun'?-.028:0;
  if(load==='spoon'){
   const x=sign*.304;
   const zGrip=1.093+.16*reach-(1.071+x)*Math.tan(.1872-.06*phase);
   joints.set(times(body,pose(x-sign*.516,-.397-.149*reach,zGrip-.835)),sign<0?48:64);
   continue;
  }
  const mitt=times(body,pose(-sign*extension,-(taking?.314+.15*reach:.16*step),z+(taking?.16*reach:.053*breathe)-.049*step,0,0,0));
  joints.set(mitt,sign<0?48:64);
 }
 const nod=.063*breathe+.105*reach+.148*crouch;
 const hood=pivot(body,0,0,1.05,nod,-.11*look+.03*phase,.27*look-.066*phase);
 joints.set(hood,112);
 const blink=clamp((Math.abs(((t+.413)%3.651)-1.74)-.018)*14);
 const eyes=pose(.038*look,0,0);eyes[10]=.065+.935*blink;eyes[14]=1.628*(1-eyes[10]);
 joints.set(times(hood,eyes),160);
 joints.set(pivot(hood,-.094,-.25,2.33,.172*phase+.076*breathe,.18*phase,.09*phase),176);
 const parcel=times(body,pose(0,-.074*reach,.051*reach));
 if(load==='bun'||e.takeFrom){
  // Match the centre of the roll on its saucer in the stage camera.
  // One transform carries both mitts through the pickup and turn.
  if(e.takeFrom){
   const p=e.takeFrom;
   const at=k=>parcel[12+k]-.742*parcel[4+k]+.81*parcel[8+k];
   const up=Math.sqrt(1-.225**2);
   parcel[12]+=(p.x-at(0))*p.weight;
   parcel[14]+=(p.y-.225*at(1)-up*at(2))*p.weight/up;
  }
  for(const s of [-1,1]){
   const mitt=times(parcel,pose(-s*.208,-.49,-.022));
   joints.set(mitt,s<0?48:64);
  }
 }
 // The cut half uses its own centre as the mesh origin. Ease its
 // rotation level as the mitts reach the saucer.
 if(e.half){
  const q=clamp(e.takeFrom?.weight||0);
  const loaf=times(parcel,pose(0,-.742,.81));
  joints.set(pose(loaf[12],loaf[13],loaf[14],0,0,turn*(1-q)+.93*q,1.18),192);
 }else joints.set(parcel,192);
 // Both gloves and the spoon follow one grip line, including during stride.
 const handle=pose(-1.071,-.691-.149*reach,1.093+.16*reach,0,1.758-.06*phase,0,1.22);
 const spoon=times(body,times(handle,pose(0,0,0,0,0,.48)));
 if(e.spoonFrom){
  const p=e.spoonFrom;
  const mid=k=>spoon[12+k]+.872*spoon[8+k];
  const dx=(p.x-mid(0))*p.weight;
  const dz=(p.y-.225*mid(1)-Math.sqrt(1-.225**2)*mid(2))*p.weight/Math.sqrt(1-.225**2);
  spoon[12]+=dx;spoon[14]+=dz;
  for(const base of [48,64]){joints[base+12]+=dx;joints[base+14]+=dz;}
 }
 joints.set(spoon,96);
 skin.ride=0;skin.bird=0;
 
 sendRig(t,.55*run,phase*.04,0);
}
function visitor(c,x,y,h,opts={}){
 if(!kit?.parts?.visitor)return false;
 const e={visitor:true,stageHeight:h,storyPose:true,color:'#504065',turn:-.34,reach:0,crouch:0,walk:0,load:'',look:0,...opts};
 for(const key of ['takeFrom','spoonFrom'])if(opts[key]){
  const {x:tx,y:ty,weight}=opts[key],u=h/2.585;
  e[key]={x:(tx-x)/u,y:(y-ty)/u,weight:clamp(weight)};
 }
 if(!prepare([e],e.t,h>105,{mounted:()=>'',winner:()=>false}))return false;
 const f=frames.get(e),unit=h/2.585,side=unit*5.12;
 c.drawImage(f.sheet||surface,f.x,f.y,f.side,f.side,x-side/2,y-unit*3.47,side,side);
 return true;
}
function stagePose(e){
 const base=pose(0,0,.91/Math.sqrt(1-.225*.225),0,e.angle||0,e.turn||0);
 joints.set(base);
 if(e.scenery==='kettle'||e.scenery==='dray'){
  joints.set(pivot(base,-.925,0,-.59,0,e.spin||0,0),16);
  joints.set(pivot(base,.925,0,-.59,0,e.spin||0,0),32);
 }
 // Anchor the very tip of the same Blender shaft used in the hand.
 if(e.scenery==='tray')joints.set(base,80);
 if(e.scenery==='halfBun')joints.set(base,192);
 if(e.scenery==='dispatch'||e.scenery==='decree')joints.set(base,224);
 if(e.scenery==='lodged'){
  // Pin the bowl to the selected floor point as the handle rocks.
  joints.set(times(base,pose(0,0,-.095)),96);
 }
 if(e.scenery==='bow_shaft')joints.set(times(base,pose(0,0,-.931)),96);
 if(e.scenery==='relic')joints.set(times(base,times(pose(-.872,0,.011,0,1.58,0,1.36),pose(0,0,0,0,0,.48))),96);
 if(e.scenery==='winch')joints.set(times(base,pose(1.22,0,0,e.spin||0,0,0)),160);
 skin.ride=0;skin.bird=0;
 
 sendRig(0,0,0,0);
}
const sceneryKeys=new Set(['halfBun','lodged','stall','slats','fallen','dispatch','decree','trestle','damask','tray','coopBack','coopFront','yolkKey','bow_shaft','pantryDoor','pantryFrame','seventhChair','saucer','relic','cushion','winch','millwheel','counter','plate','dray','kettle','membrane','grating','orders','sack','pail']);
function stage(c,objects){
 if(objects.length>3||objects.some(o=>!sceneryKeys.has(o.scenery)))return false;
 if(!prepare(objects,0,true,{mounted:()=>'',winner:()=>false})){
  // Keep the same blocking while the WebGL context is unavailable.
  const plate=root.CKTournamentArt?.roostReserve;
  const cells=['coopBack','coopFront','yolkKey','dray','tray','bow_shaft'];
  if(plate?.naturalWidth!==1536||!objects.every(o=>cells.includes(o.scenery)))return false;
  for(const o of objects){
   const i=cells.indexOf(o.scenery),side=o.scale*5.12;
   c.save();c.translate(o.x,o.y);c.rotate(o.angle||0);
   c.drawImage(plate,i%3*512,Math.floor(i/3)*512,512,512,-side/2,-side/2,side,side);c.restore();
  }
  return true;
 }
 for(const o of objects){
  const f=frames.get(o),s=o.scale*5.12;
  c.drawImage(f.sheet||surface,f.x,f.y,f.side,f.side,o.x-s/2,o.y-s/2,s,s);
 }
 return true;
}
const sky={ice:'#88dfff',roof:'#afaaff',dungeon:'#ff9563',bog:'#72e6c9',factory:'#ffcd8a',grass:'#badcfe',siege:'#ffb078',brawl:'#abe4ff',ctf:'#81e6db'};
// Sample the gradient in world space so the light stays put under camera motion.
function incident(e,world){
 if(!world?.width||!world.height)return 0;
 const x=(e.lightX??e.x)/world.width,y=(e.lightY??e.y)/world.height;
 if(!Number.isFinite(x+y))return 0;
 if(world.gallery){
  const p=((x*1280-130-32*Math.sin(world.lightTime*.34))*1070+y*800*540)/(1070**2+540**2);
  const dist=Math.min(Math.abs(p-.11),Math.abs(p-.42),Math.abs(p-.78));
  if(world.reflected){
   // Shared with the floor pass, including the current lava cell positions.
   const u=x*1280,v=y*800,pools=world.reflected;
   let strength=0;
   for(let i=0;i<pools.length;i+=5){
    const dx=u-pools[i],dy=v-pools[i+1];
    const q=1-dx*dx*pools[i+2]-dy*dy*pools[i+3];
    if(q>0)strength+=pools[i+4]*q*q;
   }
   return Math.min(1,.98*strength+.66*Math.max(0,1-(dist/.11)**2)**2)-.11;
  }
  const lamp=Math.max(0,Math.min(4,Math.round((x*1280-80)/240)));
  const halo=Math.max(0,1-((x*1280-80-lamp*240)**2+(y*800-126)**2)/120**2);
  return Math.min(1,halo*halo+.91*Math.max(0,1-(dist/.084)**2)**2)-.19;
 }
 const ax=.75*world.width,ay=.54*world.height;
 const p=((x-.12)*world.width*ax+y*world.height*ay)/(ax*ax+ay*ay);
 return .88*Math.max(0,1-((p-.16)/.13)**2,1-((p-.7)/.15)**2)**2-.18;
}
// Each pair of tyres rolls the distance travelled by the cart. The
// isolated pull-back and follow-through share the simulation's hit tick.
function coopPose(e,t,motion){
 // The floor projects local +Y up the screen, opposite to simulation Y.
 const face=e.face||0,heading=Math.atan2(-Math.sin(face)/.42,Math.cos(face))+PI/2;
 // Over it goes, wheels and all. It turns on its bottom edge, so slide it back under its own name as it falls.
 const over=ease(e.tip||0)*1.45,side=sin(heading)<0?-1:1; // Always with its wheels towards the camera.
 const root=over?times(pose(0,0,0,0,0,heading),pose(-side*1.5*sin(over),0,1.1*sin(over),0,side*over,0)):pose(0,0,0,0,0,heading);
 const stalled=e.stun>0,wind=stalled?0:ease(e.peckWind||0),strike=stalled?0:ease(e.peckStrike||0);
 const alarm=stalled||e.windTarget!=null||strike?0:clamp(e.signal||0);
 const dist=(e.walk||0)/.072;
 const roll=motion?dist/(.39*1.28*e.r*.62):0;
 const wobble=motion?.023*sin(roll*3):0;
 const sag=stalled?ease(e.stun/.24):0;
 const body=pivot(root,0,0,.59,.114*sag-.075*wind+.073*strike+wobble,.084*sag,0);
 joints.set(body);
 for(let axle=0;axle<2;axle++){
  const tyre=pivot(root,0,axle?.546:-.546,.39,roll,0,0);
  joints.set(tyre,(1+axle*2)*16);joints.set(tyre,(2+axle*2)*16);
 }
 const ram=times(body,pose(0,.235*wind-.149*strike,.055*wind-.21*sag));
 const head=pivot(ram,0,-.98,1.22,.59*sag-.23*wind+.17*strike,0,0);
 joints.set(head,80);
 joints.set(pivot(head,0,-1.48,1.179,.79*wind+.18*sag,0,0),112);
 const call=Math.max(alarm?motion?sin(PI*alarm):1:0,e.agape||0);
 for(const sign of [-1,1]){
  const lift=call*1.18+.09*wind+.18*strike;
  joints.set(pivot(body,0,0,2.06,0,-sign*lift,0),sign<0?160:176);
 }
 const swing=motion?sin(t*20):0;
 joints.set(pivot(body,0,.819,2.594,-.92*sag+.23*call,0,.42*swing*call,0),192);
 joints.set(pivot(body,0,.166,2.48,.16*wind,.95*call*swing,0),208);
 skin.wide=true;skin.pull=-1;skin.bird=0;skin.ride=0;
 sendRig(0,0,0,0);
}
// The Sunday Roast waddles, squats, leaps like a wrestler off the top rope and
// lands on its belly. Then it rolls over with both drumsticks in the air. The
// leap height is drawn by the arena, so the shadow stays on the floor.
// The body turns freely. The face is a separate set of joints that slides round
// the round breast towards the camera, so it is never out of sight.
const ROAST=1.25,NOWHERE=pose(0,0,0,0,0,0,0);
function lookOut(turn,pitch,most){
 // Camera in body space, then the short way round from the resting face.
 const cy=-Math.sqrt(1-pitch*pitch),y0=-cos(.14),z0=sin(.14);
 const x=turn[1]*cy+turn[2]*pitch,y=turn[5]*cy+turn[6]*pitch,z=turn[9]*cy+turn[10]*pitch;
 let a=y0*z-z0*y,b=z0*x,c=-y0*x;const n=Math.hypot(a,b,c);
 if(n<1e-4)return pose();
 a/=n;b/=n;c/=n;
 const w=Math.min(most,.82*Math.atan2(n,y0*y+z0*z)),k=cos(w),s=sin(w),q=1-k;
 // Lower down the breast is fuller. Ride up over it, and over the string.
 const down=z0*k+(a*y0)*s,out=.15*clamp(.1-down);
 return times(times(pose(0,-out*.8,1.44-out*.4),[k+a*a*q,b*a*q+c*s,c*a*q-b*s,0,a*b*q-c*s,k+b*b*q,c*b*q+a*s,0,a*c*q+b*s,b*c*q-a*s,k+c*c*q,0,0,0,0,1]),pose(0,0,-1.44));
}
function roastPose(e,t,motion,pitch){
 const face=e.face||0,heading=Math.atan2(-Math.sin(face)/.42,Math.cos(face))+PI/2,still=motion?1:0;
 const dx=sin(heading),dy=-cos(heading),side=dx<0?-1:1;
 const beaten=!!e.fed,down=e.stun>0,span=e.stunFor||1.7,lain=beaten?9:down?Math.max(0,span-e.stun):0;
 const tell=e.state==='tell'?ease(clamp(1-(e.timer||0)/(e.windFor||.8))*1.5):0;
 const spring=e.state==='tell'?ease(clamp(1-(e.timer||0)/.16)):0;
 const air=e.state==='air'?clamp(1-(e.timer||0)/(e.airFor||.85)):0,flying=e.state==='air';
 const star=ease(air/.26),dive=ease((air-.66)/.34),spin=e.bounced&&flying?air:0;
 const wind=down?0:ease(e.peckWind||0),strike=down?0:ease(e.peckStrike||0);
 const walk=down||flying?0:1-tell,away=flying||down?1:tell,phase=(e.walk||0)*1.7,step=walk*sin(phase),bob=walk*Math.abs(cos(phase));
 // Splat on its front, over onto its back, and up again in the last third of a second.
 const up=down&&!beaten?1-ease(clamp(e.stun/.34)):0,rolled=ease((lain-.34)/.26);
 const flat=down&&e.flopped?(1-rolled)*(1-up):0,over=down?(e.flopped||beaten?rolled:ease(lain/.2))*(1-up):0;
 // Dinner wobbles. A big one after a landing and a small one for every slice.
 const quake=-still*(down&&e.flopped?Math.exp(-4.4*lain)*cos(lain*31):0),slice=still*clamp((e.flash||0)*7)*sin(t*58);
 const wobble=.20*quake+.055*slice+.022*still*over*sin(t*9);
 const tall=1-.27*tell+.36*spring+.05*walk*cos(2*phase)+(flying?.20*(1-star)+.05*dive:0)-.30*flat*Math.exp(-7*lain)-.08*flat+wobble-.07*strike;
 const wide=1/Math.sqrt(Math.max(.4,tall)),jelly=wobble*.8,shiver=still*tell*(1-spring)*.028*sin(t*47);
 const base=[ROAST*wide*(1+jelly),0,0,0,0,ROAST*wide*(1-jelly),0,0,ROAST*(.05*step+shiver+.10*slice),0,ROAST*tall,0,0,0,0,1];
 // Half turned to the camera at all times. It is a show-off.
 const yaw=.98*dx*(1-away*(1-up)*(.58+.16*over));
 let lean=-.16*tell+.10*spring+(flying?-.10+.42*star+.86*dive:0)+1.18*flat-(beaten?1.02:.98)*over;
 if(spin)lean=.1+1.08*dive;
 const drive=.42*strike-.30*wind,bank=.12*step+shiver+(flying&&!spin?side*(.10+.26*star-.22*dive):0)+spin*side*PI*2+(beaten?-.10:0);
 const height=.62+.82*(flying||down?1:0);
 const sink=-.30*tell*(1-spring)+.07*bob*still+(flying?-.62*dive:0)-.62*flat-.60*over;
 const turn=times(pose(0,0,0,-drive*dy,drive*dx+bank,0),pose(0,0,0,lean,0,yaw));
 const body=times(times(base,times(pose(0,0,height+sink),turn)),pose(0,0,-height));
 joints.set(body,160);
 // On its back the string slips down out of the way of the chin.
 const slip=1-.24*over;
 joints.set(times(times(body,pose(0,0,.90-.20*over)),times([slip,0,0,0,0,slip,0,0,0,0,1,0,0,0,0,1],pose(0,0,-.90))),0);
 // Teeth gritted until it leaps, then a roar all the way down.
 const dizzy=down&&(beaten||lain<span-.42||e.stun>.42)?1:0;
 const jaw=clamp(.10*bob+wind+.9*spring+(flying?1:0)+.55*flat+dizzy*(.55+.2*still*sin(t*7))-strike);
 const scared=spin?1:0,brow=scared*.17+.03*still*sin(t*5)*walk-.035*tell+.08*dizzy,frown=.10*tell+.12*wind+.10*(flying?1:0)-1.15*scared-.85*dizzy;
 const head=times(body,lookOut(turn,pitch,1.2));
 joints.set(head,96);
 joints.set(pivot(head,0,0,1.44,.34*jaw,0,0),112);
 for(const s of [-1,1])joints.set(pivot(pivot(head,0,0,1.44,-brow,0,0),s*.23,-.68,1.79,0,-s*frown,0),s<0?48:64);
 joints.set(dizzy?NOWHERE:pivot(head,0,0,1.44,flying?.09:.03*still*sin(t*3),0,walk*.05*still*sin(t*1.7)),80);
 joints.set(dizzy?head:NOWHERE,16);
 joints.set(dizzy?times(pivot(head,0,0,1.44,.16+.05*still*sin(t*7),0,.05*sin(t*5)*still),pose(0,-.13,0)):jaw>.4?pivot(head,0,0,1.44,-.06,0,0):NOWHERE,32);
 for(const s of [-1,1]){
  // Drumsticks. Stamping, folded, spread like a star, then waving for help.
  const kick=still*over*sin(t*(beaten?3.2:15)+s*1.5)*(beaten?.08:.30),paddle=still*star*(1-dive)*.16*sin(t*24+s);
  const swing=-s*.66*step*still-.62*tell*(1-spring)+.20*star+.35*dive+.42*flat-(beaten?1.80:1.86)*over+kick+paddle;
  const spread=.05+.34*tell*(1-spring)+.62*star-.14*dive+.62*flat+.10*over;
  let hip=pivot(body,s*.45,.05,1.12,swing,-s*spread,s*(beaten?.98:.94)*over);
  if(walk||tell)hip=times(hip,pose(0,0,.15*Math.max(0,s*step)*still+.30*tell*(1-spring)));
  joints.set(hip,s<0?176:192);
  // Arms pump, wind up behind, reach for the rafters, then go out wide.
  const flap=still*(star*(1-dive)*.20*sin(t*24-s)+over*(beaten?.04*sin(t*3):.42*sin(t*13+s*1.9)));
  const raise=walk*(-.72+.10*bob)+.95*wind-.5*strike+tell*(-.55+1.7*spring)+(flying?1.15-.92*star-.10*dive:0)+.02*flat+over*(beaten?-.30:.10)+up*-.7+flap;
  const reach=walk*(.40*s*step+.22)+.9*strike-.5*wind-.85*tell*(1-spring)+.30*dive+.15*flat-.35*over;
  joints.set(pivot(body,s*.70,-.03,1.57,0,-s*raise,-s*reach),s<0?208:224);
 }
 // The gravy boat is only resting there. It comes along a moment later.
 const land=clamp(lain/.42),hop=(flying?.12*star+.30*sin(PI*air)+.26*dive:0)+(down&&e.flopped?.38*(1-land)+.85*sin(PI*land):0)+.03*bob;
 // In a cartwheel it goes its own way, and is there to land on its head.
 const loose=spin?1-dive:0,x=body[8]*2.13*(1-loose)+body[12],y=body[9]*2.13*(1-loose)+body[13],z=(body[10]*2.13+body[14])*(1-loose)+ROAST*(2.5+.35*sin(PI*air))*loose;
 const level=flying||flat?.34:over?.55:.9;
 const seat=times(times(pose(x,y,z+hop*ROAST),pose(0,0,0,level*(lean+drive*-dy),level*(drive*dx+(spin?spin*side*PI*4:bank))+.10*still*sin(phase-.8)*walk+.07+.08*over*still*sin(t*13)+(beaten?.34:0),yaw*.8,ROAST)),pose(0,0,-2.15));
 joints.set(seat,272);
 joints.set(pivot(seat,-.08,.08,2.58,.30*(flying?star:0)-.2*tell+.12*quake,.10*still*sin(t*3.4)-.22*step*still+.3*wobble,0),288);
 skin.wide=true;skin.pull=-1;skin.bird=0;skin.ride=0;
 sendRig(0,0,0,0);
}
// The two bosses too broad for a hen's snug frame.
const broad=e=>!!e.broodBoss&&(e.id==='coop'||e.id==='roast');
function poseActor(e,t,mount,options,far){
   skin.wide=false;skin.brow=null;skin.tight=!far&&mount==='bird'&&!broad(e);
   if(e.id==='coop'&&e.broodBoss){
    coopPose(e,t,options.motion!==false);
    return packed(['siegeCoop']);
   }
   if(e.id==='roast'&&e.broodBoss){
    roastPose(e,t,options.motion!==false,options.detail?.225:.42);
    return packed(['sundayRoast']);
   }
   // On the last shot combat immediately clears inventory. Finish the
   // release on a render-only copy until the next attack starts.
   // The instructor's bow is scripted. Keep it out of pickup inventory.
   let actor=e.campaignRole==='archer'?{...e,wpn:{kind:'bow'}}:!e.wpn&&e.fired&&kit.parts['held_'+e.fired]&&t>=e.firedAt&&t-e.firedAt<.22&&!(e.swing>0)
    ?{...e,wpn:{kind:e.fired}}:e;
   // Draw the equipped blade without dropping the pickup or changing
   // the reload clock. Remote knights use the same authoritative swing.
   if(actor.wpn&&actor.swing>0&&actor.swingKind==='stab')actor={...actor,wpn:null,fired:null};
   if(actor.wpn?.kind==='bow'&&actor.fired==='bow'&&t>=actor.firedAt&&t-actor.firedAt<.22)actor={...actor,reloading:true};
   if(actor.wpn?.kind==='crossbow'&&actor.fired&&t>=actor.firedAt){
    const interval=actor.fireSpan||(actor.fired==='crossbow'?root.CKWeapons.crossbowCycle(actor.wpn.lvl):0);
    const span=interval>0?(t-actor.firedAt)/interval:1;
    if(span<1)actor={...actor,span};
   }
   if(actor.droppedHelm||actor.visitor||actor.chef!=null||actor.scenery)skin.pull=-1;
   // Match the item, not just the cooldown. Picking up a different
   // weapon mid-throw must show its own grip immediately. The last
   // round and the Engineer have a bare hand until the blade returns.
   const age=t-actor.firedAt,kind=actor.wpn?.kind;
   if((kind==='bombs'||kind==='croissant')&&kind===actor.fired&&age>=0){
    const span=e.wpn?Math.max(.4,e.fireSpan||(kind==='bombs'?.6:.9)):.4;
    if(age<span){
     const regrip=ease((age-span+.15)/.15);
     const turn=!actor.blocking&&!(actor.swing>0||actor.stun>0||actor.dashT>0)&&Number.isFinite(e.castAngle)?e.castAngle-actor.face:0;
     const face=turn?actor.face+Math.atan2(sin(turn),cos(turn))*(1-ease((age-.055)/.165)):actor.face;
     actor={...actor,face,castAge:age,emptyGrip:regrip<=0,regrip};
    }
   }
   const entry=outfit(actor,mount,options.inspect,skin.tight&&!e.broodBoss&&!e.kit);
   if(e.droppedHelm)tumble(e,t);else if(e.visitor)visitorPose(e,t);else if(e.chef!=null)cookPose(e,t);else if(e.scenery)stagePose(e);else animate(actor,t,mount,options.winner(e),e.swing>0?options.beat(e):null);
   skin.coat=skin.bird?breed(e,mount):null;
   skin.brow=e.droppedHelm||e.visitor||e.chef!=null||e.scenery?null:hatSpot(mount==='bird',options.detail?.225:.42);
   // The opening's bun uses the tip of Blender mesh cbeak on head joint 17.
   // Project the joint before drawing another actor reuses the pose buffer.
   if(mount==='bird'&&options.beak){
    const j=17*16,tip=i=>joints[j+12+i]-.93*joints[j+4+i]+1.2*joints[j+8+i];
    const pitch=options.beak.pitch;
    options.beak.x=tip(0);
    options.beak.y=-(pitch*tip(1)+Math.sqrt(1-pitch*pitch)*tip(2));
   }
   return entry;
}
let cpu=null,cpuFault='',cpuBatch=0,reuses=0,retryAfter=0;
const retained=[];
// Use spare rows below the regular grid. Keep each actor's original
// slot reserved, so a player's arrival cannot shift cached crowd poses.
// Four couch seats fit beside the separate 258px software boss tile.
const cpuSeat=176,gpuSeat=320;
function partyCells(actors,options,used,side,height=1440){
 if(!options.world||used+side+4>height)return null;
 let cells;
 for(const e of actors){
  if(e.droppedHelm||e.broodBoss||!(options.local?options.local(e):e.human))continue;
  cells??=new Map();
  cells.set(e,{x:2+cells.size*(side+4),y:height-side-2,side});
  if(cells.size===4)break;
 }
 return cells;
}
// Hens are drawn at anything from 60 to 500 pixels. A fixed cell was shrunk to a
// quarter of its pixels by a filter that only reads four, and the edges broke into
// steps. Give each bird a cell just larger than she will appear, on shared shelves.
function flocks(actors,detail,options){
 if(detail)return {rest:actors,flock:[]};
 const rest=[],flock=[];
 for(const e of actors)(options.mounted(e)==='bird'?flock:rest).push(e);
 return {rest,flock};
}
const magnify=1.3,seen=(e,density)=>(e.r||22)*1.28*2*density*(broad(e)?(e.id==='roast'?.87:.62)*lens({wide:true})[0]:magnify*lens({tight:true})[0]);
function flockCells(flock,top,bottom,density){
 const wide=surface.width;
 const order=flock.map((e,i)=>({e,i,size:seen(e,density)})).sort((a,b)=>b.size-a.size||a.i-b.i);
 // A sharp screen has pixels enough. An ordinary one gets a few to spare.
 for(let k=density>1.3?1.02:1.25;k>.04;k*=.92){
  const cells=new Map(),sharp=new Map();let x=0,y=top,shelf=0,fits=true;
  for(const {e,size} of order){
   const side=Math.max(24,Math.min(640,Math.ceil(size*k)));
   if(x+side>wide){x=0;y+=shelf+2;shelf=0;}
   if(y+side>bottom){fits=false;break;}
   cells.set(e,{x,y,side});sharp.set(e,side/size);x+=side+2;shelf=Math.max(shelf,side);
  }
  if(fits)return {cells,sharp,bottom:Math.min(bottom,y+shelf+2)};
 }
 return null;
}
function software(actors,clock,detail,options){
 if(!root.CKCastRaster||!kit?.parts?.body||!actors.length)return false;
 if(cpuFault){
  if(Date.now()<retryAfter)return false;
  cpuFault='';cpu=null;retained.length=0;
 }
 try{
  if(!cpu){
   cpu=root.CKCastRaster.create(readMesh);
   // Ground contact is needed before the first animated mount pose.
   for(const key of ['pony','bird_base'])if(!contact[key])readMesh(key);
  }
  // Reserve the larger software tiles for close-ups. Small props and
  // arena crowds keep their original budgets on the same 1536×1440 sheet.
  const portrait=detail&&actors.some(e=>e.scenery?e.scale>72:!e.stageHeight||e.stageHeight>165);
  const side=Math.min(portrait?512:detail?336:100,Math.floor(1440/Math.ceil(Math.sqrt(actors.length))));
  if(!side)return false;
  const small=!detail&&actors.length<18&&!actors.some(e=>e.broodBoss);
  const target=cpu.surface?cpu.surface(small):cpu.sheet;
  const columns=Math.floor(target.width/side);
  // A boss can be more than twice a knight's height. Pack an extra
  // slot at the bottom right, clear of any reused crowd tiles. Leave
  // a transparent border so filtering never pulls in an old portrait.
  const below=Math.ceil(actors.length/columns)*side;
  const large=!detail&&below+258<=cpu.sheet.height?actors.find(e=>e.broodBoss):null;
  const party=!detail&&partyCells(actors,options,below,cpuSeat,target.height);
  if(party&&target===cpu.sheet)cpu.sheet.getContext('2d').clearRect(0,1440-cpuSeat-4,party.size*(cpuSeat+4),cpuSeat+4);
  if(large)cpu.sheet.getContext('2d').clearRect(cpu.sheet.width-258,cpu.sheet.height-258,258,258);
  const canReuse=!detail&&actors.length>=18&&actors.length<=100&&side===100;
  if(!canReuse)retained.length=0;
  else retained.length=actors.length;
  // Both paths use the same world lights, scene colour and water level.
  const field=!!options.world&&!detail,cool=['ice','bog','ctf'].includes(options.scene);
  const lamp={field,cool,sky:sky[options.scene]||'#b8c0ff',pool:0,key:0};
  cpuBatch++;
  for(let i=0;i<actors.length;i++){
   const e=actors[i],mount=options.mounted(e),hero=party&&party.get(e);
   const hen=!detail&&mount==='bird'&&!e.broodBoss;
   const size=hero?hero.side:e===large?256:hen?Math.min(side,Math.max(56,8*Math.ceil(seen(e,options.density||1.2)/8))):side;
   const x=hero?hero.x:e===large?cpu.sheet.width-size:i%columns*side;
   const y=hero?hero.y:e===large?cpu.sheet.height-size:Math.floor(i/columns)*side;
   const stack=poseActor(e,Number.isFinite(clock)?clock:0,mount,options,detail);
   const phase=actors.length>58?4:actors.length>28||hen?3:2;
   const old=retained[i];
   // Only distant, passive bodies may share their previous pose. Camera
   // position is always current, and action or inventory changes draw now.
   lamp.pool=incident(e,options.world);
   lamp.key=field?e.meleeLight||0:0;
   const safe=canReuse&&!hero&&!e.human&&e.windTarget==null&&!e.peckStrike&&!e.broodBoss&&!e.droppedHelm&&!e.campaignTell&&!e.marshal&&!e.storyRaise&&!e.watchRaise&&!(e.swing>0||e.dashT>0||e.stun>0||e.charge>0||e.flash>0||e.hitLock>0||e.guardLock>0||e.riposte>0)
    &&!(e.fired&&clock-e.firedAt<Math.max(.25,e.fireSpan||0))&&Math.abs(lamp.key)<.05&&e.netId==null&&!options.winner(e);
   const key=safe?[e.id,e.house,e.color,e.kit?.metal,e.regimentBot,options.scene,field,Math.round(lamp.pool*10),Math.round((e.waterDepth||0)*16),e.chickSkin,e.cape,!!e.blocking,Math.round((e.nock||0)*8),stack.join('|')].join(':'):null;
   if(safe&&old&&old.key===key&&Math.abs(old.face-e.face)<.21&&clock>=old.time&&clock-old.time<.083&&(cpuBatch+i)%phase!==0){
    frames.set(e,old.frame);reuses++;continue;
   }
   const shade=e.chef!=null?staff[e.chef].skin:e.house==='angel'?'#ff76a9':e.house==='rice'?'#85d3ff':e.factionSpriteCache?'#c53326':e.color;
   cpu.paint(e,stack,skin,joints,detail,x,y,size,shade,detail||e.broodBoss?0:hero?320:actors.length>28?715:365,lamp,!!hero);
   const frame={sheet:target,x,y,side:size,ride:!!skin.ride,wide:skin.wide,tight:skin.tight,brow:skin.brow};
   frames.set(e,frame);
   if(canReuse)retained[i]=safe?{frame,key,time:clock,face:e.face}:null;
  }
  return true;
 }catch(error){
  retryAfter=Date.now()+3000;cpuFault=String(error.message);frames=new WeakMap();console.warn('CPU cast fallback',cpuFault);return false;
 }
}
function prepare(actors,clock,detail,options){
 frames=new WeakMap();
 if(!actors.length)return false;
 if(offline){
  if(probeAt===Infinity||Date.now()<probeAt)return software(actors,clock,detail,options);
  offline=false;checkUpload=true;probeAt=Infinity;
 }
 try{
  if(!program)initialise();
  if(gl.isContextLost()){lost();return software(actors,clock,detail,options);}
  // Fit the entire cast before the depth-sorted paint pass. Truncating one
  // actor would cause a single-character retry to erase every staged pose.
  // A rider occupies 6.46 units rather than 5.12. Keep the same
  // texel density for small mounted parties without growing the atlas.
  let {rest,flock}=flocks(actors,detail,options),side,columns,rows,used,party,coop;const border=2;
  const grid=()=>{
   const mountedParty=!detail&&rest.length<=56&&rest.some(e=>{
    const mount=options.mounted(e);
    return mount==='pony'||mount==='steve';
   });
   const limit=detail?4:mountedParty?56:100,edge=detail?720:mountedParty?182:144;
   side=edge;columns=detail?2:mountedParty?8:10;rows=detail?2:mountedParty?7:10;
   // Give the charging boss extra pixels without reallocating a GPU surface.
   // The oven's defenders get the same on a sharp screen, where 144 looked soft.
   if(!detail&&rest.length<=36&&(actors.some(e=>e.broodBoss)||flock.length&&rest.length<=12&&options.density>1.3)){
    side=240;columns=6;rows=6;
   }
   // A brawl leaves most of the sheet empty. Rivals get those pixels, so they are as crisp as you are.
   else if(!detail&&!flock.length&&side<240&&rest.length<=24){side=240;columns=6;rows=4;}
   else if(!detail&&!flock.length&&side<192&&rest.length<=40){side=192;columns=8;rows=5;}
   if(rest.length>limit){
    side=Math.min(edge,Math.floor(1440/Math.ceil(Math.sqrt(rest.length))));
    columns=Math.floor(1536/side);rows=Math.floor(1440/side);
   }
   used=side*Math.min(rows,Math.ceil(rest.length/columns));
   party=!detail&&partyCells(rest,options,used,gpuSeat);
   coop=flock.length?flockCells(flock,used+border,surface.height-(party?gpuSeat+4:0),options.density||1.2):null;
  };
  if(!resolution){surface.width=1536;surface.height=1440;}
  grid();
  // No shelf left beside a full army. Everyone shares the plain grid, hens included.
  if(flock.length&&!coop){rest=actors;flock=[];grid();}
  if(side<1)return false;
  resolution||=side;
  // A filtered Canvas draw can sample just beyond the fractional edge of
  // a source rectangle. Clear a narrow border too, so a smaller formation
  // cannot pick up a line of the previous menu portrait or boss batch.
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(0,surface.height-used-border,columns*side+border,used+border);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(coop){gl.scissor(0,surface.height-coop.bottom,surface.width,coop.bottom-used);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);}
  if(party){
   gl.scissor(0,0,party.size*(gpuSeat+4),gpuSeat+4);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  }
  tell('pitch',detail?.225:.42);
  const field=!!options.world&&!detail;
  tell('field',field?1:0);
  rgb('skylight',sky[options.scene]||'#b8c0ff');
  const cast=coop?[...rest.slice(0,columns*rows),...flock]:rest;
  for(let i=0;i<(coop?cast.length:Math.min(cast.length,columns*rows));i++){
   const e=cast[i],hero=coop?.cells.get(e)||party&&party.get(e);
   const x=hero?hero.x:i%columns*side,y=hero?hero.y:Math.floor(i/columns)*side,size=hero?hero.side:side;
   gl.viewport(x,surface.height-size-y,size,size);
   gl.scissor(x,surface.height-size-y,size,size);
   const t=Number.isFinite(clock)?clock:0;
   const mount=options.mounted(e);
   const entry=poseActor(e,t,mount,options,detail||!coop);
   if(skin.bird){rgb('coat',skin.coat[0]);rgb('accent',skin.coat[1]);}
   tell('sunset',e.storyPose?1:0);
   tell('waterDepth',e.waterDepth||0);
   tell('keyLight',field?e.meleeLight||0:0);
   tell('counterLight',field?clamp((e.riposte||0)*5):0);
   const trim=e.visitor||e.scenery||e.chef!=null||e.marshal||e.crossingGuard||e.broodBoss?0:e.house==='angel'?3:e.house==='rice'?2:1;
   tell('houseFinish',trim);
   gl.uniform2f(locations.pool,incident(e,options.world),['ice','bog','ctf'].includes(options.scene)?1:0);
   rgb('team',e.color);const plumage=e.chef!=null?staff[e.chef].skin:e.house==='angel'?'#ff76a9':e.house==='rice'?'#85d3ff':e.factionSpriteCache?'#c53326':e.color;rgb('plumage',plumage);rgb('tuft',e.tuft||plumage);
   rgb('alloy',e.regimentBot&&e.house==='custardia'?'#b78653':e.kit?.metal==='dark'?'#514765':e.kit?.metal==='gold'?'#eca943':'#96a7bc');
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,entry.buffer);
   // Hens are made of closed shells. Their far sides never need shading.
   // The line keeps its weight at every size.
   if(skin.tight!==!!sent.get('cull')){sent.set('cull',skin.tight);gl[skin.tight?'enable':'disable'](gl.CULL_FACE);}
   tell('ink',skin.tight?2*1.35*coop.sharp.get(e)/size:0);
   gl.drawElements(gl.TRIANGLES,entry.count,gl.UNSIGNED_INT,0);
   frames.set(e,{x,y,side:size,ride:mount==='pony'||mount==='steve',wide:skin.wide,tight:skin.tight,brow:skin.brow});draws++;
  }
  gl.disable(gl.SCISSOR_TEST);
  // Validate all newly uploaded outfits together before exposing any
  // of their frames. Cached batches keep the periodic device check.
  if((checkUpload||batches%180===0)&&gl.getError()!==gl.NO_ERROR)throw new SubmissionError('Character render failed');
  checkUpload=false;
  if(failures){fault='';failures=0;cpu=null;cpuFault='';retained.length=0;}
  batches++;return true;
 }catch(error){rejectBatch(error);return software(actors,clock,detail,options);}
}
// Keep depth ordering. Reuse the posed atlas cells as alpha masks, so a
// knight shows through a nearer body only where the two actually overlap.
// Matrices are captured at the blit, after camera, mount and foot placement.
let fight=null,cut=null,reveals=0;
function beginFight(c,locals){
 fight=locals.length?{c,locals,order:[]}:null;
}
function closeBodies(e,other){
 const near=(e.r||22)+(other.r||22);
 return Math.abs(e.x-other.x)<=near*1.82&&Math.abs(e.y-other.y)<=near*2.25;
}
function trackBody(c,e,frame,w,top,r){
 if(e.falling>0||e.droppedHelm||e.chef!=null||e.visitor||e.scenery||e.fx?.ghost)return;
 const mine=fight.locals.includes(e);
 if(!mine&&(!fight.order.length||!fight.locals.some(local=>closeBodies(local,e))))return;
 const pose=c.getTransform().translateSelf(-w/2,top).scaleSelf(w/frame.side);
 fight.order.push({e,frame,mine,pose,w,top,r});
}
// Every covered player gets a row with two places on one cutting sheet: their outline, then
// the piece that shows through. The sheet is painted once a frame, however many are covered.
// Repainting a canvas that has just been shown costs the graphics card a fresh copy each time.
function cuttingSheet(w,h){
 if(!cut){
  const canvas=document.createElement('canvas');
  cut=canvas.getContext('2d');
  if(!cut)return null;
  canvas.width=canvas.height=512;
 }
 if(cut.canvas.width<w)cut.canvas.width=w;
 if(cut.canvas.height<h)cut.canvas.height=h;
 cut.resetTransform();cut.clearRect(0,0,w,h);
 return cut;
}
function onSheet(s,x,y,side,paint){
 s.save();s.setTransform(1,0,0,1,x,y);s.beginPath();s.rect(0,0,side,side);s.clip();paint();s.restore();
}
// Trace a covered player's whole silhouette in their own colour, so the
// body showing through reads as one knight and not as part of the rival.
function outlineBody(s,a){
 const {frame,e}=a,side=frame.side,w=2.6*side/a.w;
 const body=(dx,dy)=>s.drawImage(frame.sheet||surface,frame.x,frame.y,side,side,dx,dy,side,side);
 for(let i=0;i<12;i++)body(Math.cos(i*Math.PI/6)*w,Math.sin(i*Math.PI/6)*w);
 s.globalCompositeOperation='source-in';s.fillStyle=e.color||'#ffd23f';s.fillRect(0,0,side,side);
 s.globalCompositeOperation='destination-out';body(0,0);
}
function endFight(){
 const pass=fight;fight=null;
 if(!pass)return;
 const {order,c}=pass,covered=[];
 for(let i=0;i<order.length-1;i++){
  const a=order[i];
  if(!a.mine)continue;
  const {pose,e}=a,over=[];
  let inverse;
  for(let j=i+1;j<order.length;j++){
   const b=order[j],other=b.e;
   if(!closeBodies(e,other))continue;
   inverse??=pose.inverse();
   const relative=inverse.multiply(b.pose);
   if(!Number.isFinite(relative.a))continue;
   over.push([b.frame,relative]);
  }
  if(over.length)covered.push({a,over});
 }
 if(!covered.length)return;
 const cell=Math.max(...covered.map(v=>Math.ceil(v.a.frame.side)))+2,sheet=cuttingSheet(cell*2,cell*covered.length);
 if(!sheet)return;
 covered.forEach(({a,over},row)=>{
  const {frame}=a,side=frame.side,y=row*cell;
  onSheet(sheet,0,y,side,()=>outlineBody(sheet,a));
  onSheet(sheet,cell,y,side,()=>{
   for(const [f,m] of over){
    sheet.setTransform(m.a,m.b,m.c,m.d,m.e+cell,m.f+y);
    sheet.drawImage(f.sheet||surface,f.x,f.y,f.side,f.side,0,0,f.side,f.side);
   }
   sheet.setTransform(1,0,0,1,cell,y);sheet.globalCompositeOperation='source-in';
   sheet.drawImage(frame.sheet||surface,frame.x,frame.y,side,side,0,0,side,side);
   // Keep the local helm clear but let the rival's face and weapon
   // come through under the cloak. The bottom of the boot stays in depth.
   const foot=(-a.top+a.r*.72)*side/a.w;
   const fall=sheet.createLinearGradient(0,foot-a.r*2.6*side/a.w,0,foot);
   fall.addColorStop(0,'#fff');fall.addColorStop(.63,'#ffffffee');fall.addColorStop(1,'#ffffff30');
   sheet.globalCompositeOperation='destination-in';
   sheet.fillStyle=fall;sheet.fillRect(0,0,side,side);
  });
 });
 covered.forEach(({a},row)=>{
  const side=a.frame.side,y=row*cell;
  c.save();c.setTransform(a.pose);
  c.globalAlpha=.96;c.drawImage(sheet.canvas,0,y,side,side,0,0,side,side);
  c.globalAlpha=.91;c.drawImage(sheet.canvas,cell,y,side,side,0,0,side,side);
  c.restore();reveals++;
 });
}
function draw(c,e,r,flash){
 const frame=frames.get(e);if(!frame)return false;
 // Undo the wider projection without shifting the foot anchor or moving
 // the camera up to saddle height for a knight who is still on foot.
 const {x,y,side}=frame,[half,eye]=lens(frame),u=r*1.28,w=u*half*2,top=r*.72-u*(half+eye);
 if(fight?.c===c)trackBody(c,e,frame,w,top,r);
 c.drawImage(frame.sheet||surface,x,y,side,side,-w/2,top,w,w);
 if(e.flash>0&&flash){c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=.36;c.drawImage(frame.sheet||surface,x,y,side,side,-w/2,top,w,w);c.restore();}
 return true;
}
// A block glances sideways, a timed parry lifts the blade, a broken
// guard sheds copper downwards. The compact still pose avoids a flash.
function shieldSparks(c,kind,x,y,age,seed,still){
 const broken=kind==='guardBreak',parry=kind==='parry';
 const t=still?.064:age+.026,back=Math.max(0,t-.047);
 const n=parry?13:9,gravity=broken?755:540;
 c.save();c.translate(x,y);
 c.globalAlpha=(still?.62:1)*clamp(1-age/.3);c.lineCap='round';
 for(let i=0;i<n;i++){
  const yaw=seed*1.28+i*2.4,speed=170+(i*79)%199;
  const vx=(i%2?-1:1)*speed*(parry?.57:broken?.48:1.28)*(.76+.24*Math.cos(yaw));
  const vy=broken?30+Math.sin(yaw)*106:parry?-speed*(.89+.38*Math.sin(yaw)):-78+Math.sin(yaw)*132;
  c.strokeStyle=broken?(i%3?'#ed7437':'#ffe2a3'):i%3===1?'#fff7ce':parry?'#91e8ff':'#ffac38';
  c.lineWidth=broken?3:i%3===1?1.65:2.45;c.beginPath();
  c.moveTo(vx*back,vy*back+gravity*back*back);c.lineTo(vx*t,vy*t+gravity*t*t);c.stroke();
 }
 c.restore();
}
root.CKArmour={castOrigin,shieldSparks,liveRig:()=>!offline||probeAt!==Infinity&&Date.now()>=probeAt||!!root.CKCastRaster&&(!cpuFault||Date.now()>=retryAfter),visitor,cook,stage,prepare,draw,beginFight,endFight,has:e=>frames.has(e),brow:e=>frames.get(e)?.brow,stats:()=>({renderer:offline?'fallback':program?'webgl2':'cold',fault,draws,batches,reveals,outfits:outfits.size,cpu:cpu?.stats(),cpuFault,reuses})};
})(window);
