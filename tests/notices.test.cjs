'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const vendor=path.join(__dirname,'..','vendor'),read=f=>fs.readFileSync(path.join(vendor,f),'utf8').replaceAll('\r\n','\n'),all=read('THIRD-PARTY-NOTICES.txt');
const licences=fs.readdirSync(vendor).filter(f=>/(LICENSE|NOTICES)\.txt$/.test(f)&&f!=='THIRD-PARTY-NOTICES.txt');
test('the notices hold every licence in the vendor folder, word for word',()=>{
 assert.ok(licences.length>=5);for(const f of licences)assert.ok(all.includes(read(f).trim()),f);
});
test("each licence's own copyright line is there",()=>{
 for(const line of ['Copyright (c) 2011 Juan Montoreano','Copyright 2014 The Nunito Project Authors','Copyright (c) 2015 Michelle Bu and Eric Zhang','Copyright 2019 The MessagePack Community.','Copyright (c) 2014 Arnout Kazemier','Copyright (c) 2012 Eric Zhang','Copyright (c) 2014, The WebRTC project authors','Copyright (c) 2018, The adapter.js project authors','Copyright (c) 2017 Philipp Hancke','Copyright (c) 2009 Kazuhiko Arase','Copyright (c) 2013-2020 GitHub Inc.'])assert.ok(all.includes(line),line);
});
test('players read the notices, so the first lines say only what the list is',()=>{
 assert.match(all,/^[^=]*This list was put together from the licence files that came with each part\.\n\n  1\. Lilita One/);assert.doesNotMatch(all.split('=====')[0],/check|qualified|lawyer|legal/i);
});
test('every font and library in the vendor folder is named, and so are Electron and Chromium',()=>{
 for(const f of fs.readdirSync(vendor).filter(f=>/\.(woff2|js)$/.test(f))){
  const stem=f.replace(/-latin.*|\.min\.js|\.js/,'');assert.ok(all.includes('vendor/'+stem),f);
 }
 assert.match(all,/beside\nCustard Knights\.exe/);for(const f of ['LICENSE ','LICENSES.chromium.html'])assert.ok(all.includes(f),f);
});
test('ws is left out because the packager really does leave it out',()=>{
 const pack=fs.readFileSync(path.join(__dirname,'..','scripts','package.cjs'),'utf8');
 assert.match(all,/ws, which is not in the game/);assert.doesNotMatch(pack,/node_modules'/);assert.match(pack,/for\(const directory of \['sprites','vendor','game','audio'\]\)/);
 assert.match(pack,/JSON\.stringify\(\{name:pkg\.name[^}]*\}/);assert.doesNotMatch(pack,/dependencies:pkg/);
});
