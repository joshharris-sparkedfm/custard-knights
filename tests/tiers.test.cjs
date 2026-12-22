'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),P=require('../game/progression.js');
const row=(coins,o={})=>[{id:0,mode:'ffa',won:false,coins,...o}];
test('the page and the tier rules hold the same eighteen prizes',()=>{
 const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),list=JSON.parse(html.match(/TRACK=(\[\[.*?\]\])/)[1].replaceAll("'",'"'));
 a.deepEqual(list.map(x=>x.join(':')),P.track);
});
test('a tier never pays out a prize that was already won',()=>{
 let p=P.apply(null,'w',row(8,{won:true})).progress;a.deepEqual(p.unlocked,['blade:wooden']);
 const r=P.apply(P.apply(p,'x',row(20)).progress,'y',row(30));
 a.equal(r.after,2);a.deepEqual(r.got,[['chick','rooster']]);
});
test('all eighteen prizes arrive once each, with something at every tier until they run out',()=>{
 let p=P.apply(null,'first',row(0,{won:true})).progress;const seen=new Set(p.unlocked);
 for(let i=0;i<18;i++){const r=P.apply(p,'r'+i,row(25));p=r.progress;for(const x of r.got.map(x=>x.join(':'))){a.ok(!seen.has(x),x+' paid twice');seen.add(x)}if(i<17)a.ok(r.got.length,'tier '+(i+1)+' was empty')}
 a.equal(seen.size,18);
});
test('a prize won early survives saving and loading',()=>{
 const p=P.normalize(JSON.parse(JSON.stringify({unlocked:['chick:custard','blade:excalibur']})));a.deepEqual(p.unlocked,['chick:custard']);
});
test('the next prize on show is the one the next tier pays, whatever was won early',()=>{
 let seed=7;const rnd=n=>(seed=seed*16807%2147483647)%n;
 for(let i=0;i<400;i++){
  const p=P.normalize({earned:rnd(460),unlocked:P.track.filter(()=>rnd(3)===0)}),n=P.next(p);
  if(!n){a.ok(P.track.every((x,j)=>j<Math.floor(p.earned/25)||p.unlocked.includes(x)));continue;}
  a.ok(n.coins>=1&&n.coins<=25&&n.towards+n.coins===n.cost);
  a.deepEqual(P.apply(p,'short'+i,row(n.coins-1)).got,[],'one coin short pays nothing');
  a.deepEqual(P.apply(p,'there'+i,row(n.coins)).got,[n.prize],'the coins on show buy the prize on show');
 }
});
test('the results and the Wardrobe name the same next prize',()=>{
 const html=fs.readFileSync(process.env.CK_PAGE||path.join(__dirname,'..','index.html'),'utf8').replace(/\r/g,''),line=s=>{const l=html.split('\n').find(l=>l.startsWith(s));a.ok(l,s);return l;};
 const track=JSON.parse(html.match(/TRACK=(\[\[.*?\]\])/)[1].replaceAll("'",'"')),names=[line('const COLOR_NAMES='),html.split('\n').find(l=>l.startsWith('const prizeName='))||'',line('const NICE=')].join('\n');
 const ward=html.split('\n').find(l=>l.includes("$('wardProg').textContent=")),from=html.indexOf(' const pinned=CKCollection.items.find(i=>i.id===COLLECTION.pinned'),end=html.slice(from,html.indexOf("\n $('endReward').hidden=false",from));
 const show=(earned,unlocked)=>{
  const PROG=P.normalize({earned,unlocked}),els={};const $=id=>els[id]||={span:{},progress:{},querySelector(q){return this[q]}};
  new Function('$','PROG','CKProgress','TRACK','TIER_COST','tierOf','owned','CKCollection','COLLECTION','got','CKLedger',names+"\nconst nm2=typeof prizeName==='function'?prizeName:it=>(COLOR_NAMES[it[1]]||NICE[it[1]]||it[1])+' '+it[0];\n"+ward+'\n{'+end+'}')(
   $,PROG,P,track,25,()=>Math.min(18,Math.floor(PROG.earned/25)),(k,v)=>{const i=track.findIndex(t=>t[0]===k&&t[1]===v);return i>=0&&i<Math.floor(PROG.earned/25)||PROG.unlocked.includes(k+':'+v);},{items:[]},{pinned:null,owned:[],progress:{}},[],require('../game/ledger.js'));
  return {wardrobe:els.wardProg.textContent,results:els.nextUnlock?.span.textContent,bar:els.nextUnlock?.progress};
 };
 const r=show(48,['blade:wooden']);
 a.match(r.results,/^2 coins to Rooster chicken$/);a.match(r.wardrobe,/ 2 more coins unlock Rooster chicken\.$/);a.deepEqual([r.bar.value,r.bar.max],[23,25]);
 const one=show(174,[]);a.equal(one.results,'1 coin to Rubber chicken');a.match(one.wardrobe,/ 1 more coin unlocks Rubber chicken\.$/);
 a.match(show(79,[]).wardrobe,/ 21 more coins unlock Lilac colour\.$/);
 a.match(show(450,[]).wardrobe,/Everything on the track is yours/);
});
