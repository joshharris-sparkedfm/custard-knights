'use strict';
// The sticker card, the two ledger pages, the pictures, and the places in the page that call them.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const F=require('../game/finds.js'),P=require('../game/progression.js'),C=require('../game/collection.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replaceAll('\r',''),page=read('index.html'),css=read('game/finds.css');
const part=(from,to)=>{const at=page.indexOf(from);a.ok(at>=0,'missing '+from);const end=page.indexOf(to,at);a.ok(end>at,'missing '+to);return page.slice(at,end)};

// Just enough of a page, and a canvas that writes down what was drawn on it.
function dom(){
 const doc={activeElement:null,made:0};
 class Node{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.parent=null;this.dataset={};this.attrs={};this.words='';this.hidden=false;this.style={setProperty(){}};this.className='';this.log=[];const me=this;
   this.classList={add:n=>{me.className=(me.className+' '+n).trim()},contains:n=>me.className.split(' ').includes(n)}}
  put(list,at=this.children.length){for(const n of list){const k=typeof n==='string'?Object.assign(new Node('#text'),{words:n}):n;k.remove();k.parent=this;this.children.splice(at++,0,k)}}
  append(...l){this.put(l)} prepend(...l){this.put(l,0)} after(...l){this.parent.put(l,this.parent.children.indexOf(this)+1)}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(k=>k!==this);this.parent=null}
  replaceChildren(...l){for(const k of this.children)k.parent=null;this.children=[];this.put(l)}
  set textContent(t){this.children=[];this.words=String(t)} get textContent(){return this.words+this.children.map(k=>k.textContent).join('')}
  setAttribute(k,v){this.attrs[k]=v} getAttribute(k){return this.attrs[k]??null}
  all(){return this.children.flatMap(k=>[k,...k.all()])}
  is(q){const [,tag,cls,at]=q.match(/^(\w*)(?:\.([\w-]+))?(\[aria-pressed=true\])?$/);return (!tag||this.tagName===tag.toUpperCase())&&(!cls||this.classList.contains(cls))&&(!at||this.attrs['aria-pressed']==='true')}
  querySelectorAll(q){const steps=q.split(' ');return this.all().filter(n=>{if(!n.is(steps.at(-1)))return false;let up=n.parent;for(const s of steps.slice(0,-1).reverse()){while(up&&!up.is(s))up=up.parent;if(!up)return false;up=up.parent}return true})}
  querySelector(q){return this.querySelectorAll(q)[0]||null}
  focus(){doc.activeElement=this} click(){this.onclick()}
  getContext(){const me=this;return this.ctx||=new Proxy({},{get:(t,k)=>typeof k!=='string'?undefined:k in t?t[k]:(...l)=>{me.log.push([k,...l.map(x=>x instanceof Node?'canvas':x?.d||x)])},set:(t,k,v)=>{t[k]=v;me.log.push([k,v]);return true}})}
 }
 const ids={};doc.createElement=t=>{const n=new Node(t);if(t==='canvas')(doc.canvases||=[]).push(n);return n};doc.getElementById=id=>ids[id]||=new Node('div');return doc;
}
function load(o={}){
 const document=dom(),root={document,CKFinds:F,console:{error:e=>{throw e}},Path2D:class{constructor(d){this.d=d}},Math};root.globalThis=root;vm.createContext(root);
 for(const f of ['finds-art','finds-ui'])vm.runInContext(read('game/'+f+'.js'),root,{filename:f});
 const box={},w={root,document,$:document.getElementById,state:F.normalize(o.state),coins:o.coins||0,prog:P.normalize({earned:o.coins||0}),heard:[],worn:[],focused:0,box,storage:{getItem:k=>box[k]??null,setItem(k,v){if(o.full)throw Error('full');box[k]=v}},g:null};
 w.ui=root.CKFindsUI.mount({get:()=>w.state,set:s=>{const k=F.keep(w.storage,s);w.state=k.state;return k.saved},game:()=>w.g,mine:()=>w.g.ents.filter(e=>e.human),sofa:()=>w.g?.ents.filter(e=>e.human).length>1,coins:()=>w.prog.earned,dry:()=>!P.next(w.prog),still:()=>!!o.still,focus:()=>{w.focused++},
  tip:(id,coins)=>{const r=F.tip(P,w.prog,id,coins);if(r.applied)w.prog=r.progress;return r},prizeName:x=>x.join(' '),seat:e=>e.human,wear:(n,l)=>w.worn.push([n,l.id]),wearing:l=>w.worn.some(x=>x[1]===l.id),sfx:s=>w.heard.push(s)});
 w.$('endFinds').hidden=true;w.$('endReward').hidden=true;return w;
}
const kd=(byId,victimId,src='sword',o={})=>({t:0,byId,victimId,self:byId===victimId,src,sky:false,...o});
const knight=(id,human=0,o={})=>({id,human,name:human?['Sam','Priya','Jo','Lee'][human-1]:'Bot '+id,score:0,deaths:0,...o});
const game=(id,o={})=>({roundId:id,mode:'none',ents:[knight(0,1),...[1,2,3,4,5,6,7].map(i=>knight(i))],deeds:[],...o});
const play=(w,g)=>{w.g=g;w.ui.round();return w.$('endFinds')};
const sticker=l=>l.querySelectorAll('.find').map(n=>n.querySelector('b').textContent);

test('every sticker has a picture, none is blank, no two are alike, and every look has one too',()=>{
 const w=load(),A=w.root.CKFindsArt,seen=new Map();a.deepEqual(Object.keys(A.PICTURES).sort(),F.STICKERS.map(s=>s.id).sort());
 const drawn=make=>{w.document.canvases=[];make();const art=w.document.canvases.find(v=>v.log.some(l=>l[0]==='fill'||l[0]==='stroke'));return art?art.log:[]};
 for(const s of F.STICKERS){const log=drawn(()=>A.sticker(s.id,84)),ink=log.filter(l=>l[0]==='fill'||l[0]==='stroke').length,key=JSON.stringify(log);a.ok(ink>=10,s.id+' is nearly blank');a.ok(!seen.has(key),s.id+' looks like '+seen.get(key));seen.set(key,s.id)}
 for(const [id,[kind,value]] of Object.entries(F.LOOKS)){const key=JSON.stringify(drawn(()=>A.look(kind,value,44)));a.ok(key.length>200&&!seen.has(key),id);seen.set(key,id)}
 const one=A.sticker('went-floor',56),two=A.sticker('went-floor',56);a.notEqual(one,two,'two places can show the same sticker');a.equal(one.width,112);a.ok(A.sticker('went-floor',56,{bare:true}).width);a.ok(A.bun(26).width);
});
