'use strict';
// The page's own code and rules for the results stage, the ledger, the mode
// cards and getting about by keyboard, run with the smallest stand-ins they accept.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replaceAll('\r',''),page=read('index.html');
const between=(from,to)=>{const i=page.indexOf(from),j=page.indexOf(to,i);a.ok(i>=0&&j>i,from);return page.slice(i,j)};

// Boxes measured in the page, before any scrolling. '=' stays put while the rest scrolls, '*' is a list to choose from.
const SETUP={
 '932x430':'Back 826 22 71 40|knight 105 75 260 48|pudding 371 75 260 48|angel 637 75 260 48|ffa 105 130 193 59|teams 305 130 193 59|lks 504 130 193 59|kotp 703 130 193 59|heist 105 195 193 59|race 305 195 193 59|flags 504 195 193 59|hotpie 703 195 193 59|courtyard 105 289 108 91|frost 219 289 108 91|factory 333 289 108 91|dungeon 447 289 108 91|roof 561 289 108 91|bog 675 289 108 91|random 789 289 108 91|classic 105 387 321 40|roomier 433 387 464 40|1 25 456 84 40|2 115 456 36 40|3 157 456 36 40|4 199 456 36 40|easy 246 456 89 40|medium 341 456 115 40|hard 246 502 95 40|steve 347 502 109 40|simple 466 456 100 40|normal 572 456 104 40|insane 466 502 210 40|90s 686 456 210 40|180s 686 502 102 40|300s 795 502 102 40|off 25 590 103 40|on 135 590 101 40|=start 25 364 872 46',
 '1000x500':'Back 892 22 71 40|knight 107 75 281 48|pudding 394 75 281 48|angel 682 75 281 48|ffa 107 130 210 60|teams 323 130 210 60|lks 538 130 210 60|kotp 754 130 210 60|heist 107 196 210 60|race 323 196 210 60|flags 538 196 210 60|hotpie 754 196 210 60|courtyard 107 291 117 97|frost 230 291 117 97|factory 353 291 117 97|dungeon 476 291 117 97|roof 600 291 117 97|bog 723 291 117 97|random 846 291 117 97|classic 107 395 354 40|roomier 467 395 496 40|1 27 464 88 40|2 121 464 40 40|3 167 464 40 40|4 213 464 40 40|easy 264 464 62 40|medium 331 464 88 40|hard 425 464 65 40|steve 264 510 227 40|simple 500 464 108 40|normal 614 464 112 40|insane 500 510 227 40|90s 737 464 115 40|180s 858 464 105 40|300s 737 510 227 40|off 27 598 111 40|on 144 598 109 40|=start 27 434 936 46'
};
function keys(screen,boxes,high){
 const doc={activeElement:null};let down=0;
 const els=boxes.split('|').map(line=>{
  const [,mark,name,...n]=line.match(/^([=*]?)(\S+) (\d+) (\d+) (\d+) (\d+)$/),[left,top0,width,height]=n.map(Number),top=()=>top0-(mark==='='?0:down);
  const el={name,tagName:mark==='*'?'SELECT':'BUTTON',options:[],parentElement:null,getBoundingClientRect:()=>({left,top:top(),width,height,right:left+width,bottom:top()+height}),focus(){doc.activeElement=el},
   scrollIntoView(){if(mark!=='='){if(top()<8)down+=top()-8;if(top()+height>high-70)down+=top()+height-high+70}},matches:q=>mark==='*'&&/select/.test(q),closest:()=>null};return el});
 const c={document:doc,visibleScreen:()=>({id:screen}),menuControls:()=>els,clamp:(v,x,y)=>Math.max(x,Math.min(y,v))};vm.createContext(c);vm.runInContext(between('function menuNav(','\nfunction menuActivate'),c);
 const press=(from,k,at)=>{doc.activeElement=els.find(e=>e.name===from);if(at)down+=doc.activeElement.getBoundingClientRect().top-at;c.menuNav(...{D:[0,1],U:[0,-1],L:[-1,0],R:[1,0]}[k]);return doc.activeElement.name};
 return {press,missed(from){const seen=new Set([from]);for(const n of seen)for(const k of 'RLDU')seen.add(press(n,k));return els.map(e=>e.name).filter(n=>!seen.has(n))}};
}
test('on a wide phone the arrows and a pad reach everything in Custom setup, Roomier too',()=>{
 for(const [size,boxes] of Object.entries(SETUP)){
  const k=keys('setup',boxes,+size.split('x')[1]);a.deepEqual(k.missed('ffa'),[],size);
  // Two buttons side by side are one press apart, however wide they are.
  a.equal(k.press('classic','R'),'roomier',size);a.equal(k.press('roomier','L'),'classic',size);a.equal(k.press('bog','D'),'roomier',size);a.equal(k.press('courtyard','D'),'classic',size);
  a.equal(k.press('ffa','R'),'teams');a.equal(k.press('ffa','D'),'heist');a.equal(k.press('4','R'),'easy',size);a.equal(k.press('easy','R'),'medium',size);
  // Scrolled by hand until the row sits under the big Start button, right still means right.
  const under=+boxes.match(/=start \d+ (\d+)/)[1];a.equal(k.press('4','R',under),'easy',size);
 }
});
