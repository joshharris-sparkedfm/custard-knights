'use strict';
// Where the thumb controls of an arena match really are, read from the stylesheet, so no test keeps its own copy.
const fs=require('node:fs'),path=require('node:path'),root=process.env.CK_SIM_ROOT||path.join(__dirname,'..');
const css=fs.readFileSync(path.join(root,'game/thumb-pad.css'),'utf8'),page=fs.readFileSync(path.join(root,'index.html'),'utf8');
// The last rule that sets it wins, as in a browser.
function sizes(id){
 const out={};
 for(const [,who,body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))if(who.replace(/\/\*[\s\S]*?\*\//g,'').split(',').some(s=>s.trim()==='#'+id))for(const [,k,v] of body.matchAll(/(?:^|[;\s])(width|height|right|left|bottom|font-size):\s*(-?[\d.]+)px/g))out[k]=+v;
 for(const [,k,v] of (page.match(new RegExp('^#'+id+'\\{([^}]*)\\}','m'))?.[1]||'').matchAll(/(left|bottom):(-?[\d.]+)px/g))out[k]=+v;
 return out;
}
const BUTTONS=['bSwing','bBlock','bDash','bShout'],shrunk=+(css.match(/^#joy\{transform:scale\(([\d.]+)\)\}/m)?.[1]||1);
// [middle x, middle y, radius] on a stage of w by h, buttons first and the resting stick last.
function pads(w,h,stick){
 const ring=sizes('joy'),mid=ring.width/2;
 return [...BUTTONS.map(id=>{const q=sizes(id);return [w-q.right-q.width/2,h-q.bottom-q.height/2,q.width/2]}),[ring.left+mid,h-ring.bottom-mid,stick??mid*shrunk]];
}
module.exports={pads,sizes,BUTTONS};
