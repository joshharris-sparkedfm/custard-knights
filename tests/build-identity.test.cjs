const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
test('In-game version and diagnostics identify the Windows build',()=>{
 const {version}=require('../package.json');
 const lock=require('../package-lock.json');
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 assert.equal(html.match(/const gameVersion=['"]([^'"]+)['"]/u)?.[1],version);
 assert.equal(lock.version,version);
 assert.equal(lock.packages[''].version,version);
});
test('The window is named after the game and its build, with no long dash, and the acceptance check agrees',()=>{
 const read=f=>fs.readFileSync(require.resolve('../desktop/'+f),'utf8'),title=read('main.cjs').match(/title:(`[^`]+`)/)[1];
 assert.equal(title,'`Custard Knights ${app.getVersion()}`');
 assert.ok(read('acceptance.cjs').includes('win.getTitle()!=='+title));
 for(const f of ['main.cjs','acceptance.cjs','recovery.cjs','menu.cjs','crashes.cjs','bridge.cjs'])assert.doesNotMatch(read(f),/[\u2013\u2014]/,f);
});
