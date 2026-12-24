'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const page=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const named=Object.fromEntries([...page.matchAll(/--([a-z0-9]+):\s*(#[0-9A-Fa-f]{6})/g)].map(m=>[m[1],m[2]]));
const light=hex=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
const ratio=(a,b)=>{const [x,y]=[light(a),light(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
test('Keep playing in the Quit box can be read, whatever the wide screen style or the pointer does to other buttons',()=>{
 const rule=page.match(/#quitDialog #quitCancel\{([^}]*)\}/)?.[1];
 assert.ok(rule,'the button has a rule of its own, strong enough to win');
 const colour=text=>text.replace(/var\(--([a-z0-9]+)\)/g,(_,n)=>named[n]);
 const ink=colour(rule.match(/(?:^|;)color:([^;]+)/)[1]),back=colour(rule.match(/background:([^;]+)/)[1]).match(/#[0-9A-Fa-f]{6}/g);
 assert.ok(back.length);for(const stop of back)assert.ok(ratio(ink,stop)>=4.5,`${ink} on ${stop} is ${ratio(ink,stop).toFixed(2)}`);
 // The look it replaces: the same dark ink on the dark button of the entrance hall.
 assert.ok(ratio(ink,'#2e1521')<1.5);
});
