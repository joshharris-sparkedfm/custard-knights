'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),qr=require('../vendor/qrcode.js'),{grid}=require('../game/scan-to-join.js');
const finder=['1111111','1000001','1011101','1011101','1011101','1000001','1111111'];
test('the join square has a clear border and the three corners a camera looks for',()=>{
 const g=grid('https://example.test/custard-knights/?join=AB2CD',qr),on=new Set(g.dark.map(([x,y])=>x+','+y)),n=g.size-8;
 assert.ok((n-17)%4===0&&n>=25&&n<=45,'small enough to scan across a room');
 for(const [x,y] of g.dark)assert.ok(x>=4&&y>=4&&x<4+n&&y<4+n);
 for(const [ox,oy] of [[4,4],[4+n-7,4],[4,4+n-7]])for(let y=0;y<7;y++)for(let x=0;x<7;x++)assert.equal(on.has((ox+x)+','+(oy+y)),finder[y][x]==='1');
});
test('a different room makes a different square',()=>{
 const a=grid('https://example.test/?join=AAAAA',qr).dark.join(),b=grid('https://example.test/?join=AAAAB',qr).dark.join();assert.notEqual(a,b);
});
test('the library ships with its licence, and the lobby still has a code to type',()=>{
 assert.match(fs.readFileSync(path.join(root,'vendor/qrcode-LICENSE.txt'),'utf8'),/MIT License/);
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 for(const id of ['lobbyCode','lobbyScan','lobbyLeave','lobbyCopy'])assert.equal(html.split(`id="${id}"`).length,2,id);
});
