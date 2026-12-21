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
