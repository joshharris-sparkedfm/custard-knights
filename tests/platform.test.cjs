'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {open,saveFolder,NONE}=require('../desktop/platform.cjs'),root=path.join(__dirname,'..');
function with_(t,text){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ck-shop-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));if(text!=null)fs.writeFileSync(path.join(dir,'steam.json'),text);return dir;}
const calls=['unlock','stat','presence','keyboard','userId','pump','close'];
test('with no steam.json every call is a harmless no, and nothing is written down',t=>{
 const said=[],door=open({resources:with_(t),log:(...a)=>said.push(a)});assert.equal(door.live,false);assert.equal(door.name,'none');assert.deepEqual(said,[]);
 for(const call of calls)assert.ok(!door[call]('X',1),call);assert.equal(saveFolder(door),'local');
 assert.doesNotThrow(()=>open({resources:path.join(root,'no','such','folder')}));
});
test('even with steam.json this build stays shut, and says why',t=>{
 for(const text of ['{"appId":1234567}','{"appId":480}','{"appId":"nonsense"}','{broken','[]','null']){
  const said=[],door=open({resources:with_(t,text),log:(...a)=>said.push(a.join(' '))});assert.equal(door.live,false,text);for(const call of calls)assert.ok(!door[call]('X'),text+call);
  if(/\d{3}/.test(text))assert.equal(said.length,1);
 }
});
test('a shop’s user number picks the save folder, and nothing else can',()=>{
 const as=id=>saveFolder({...NONE,userId:()=>id});assert.equal(as('76561198000000000'),'76561198000000000');
 for(const bad of [null,'','..','../../x','12','abc','1'.repeat(40),'765611\\x'])assert.equal(as(bad),'local',String(bad));
});
test('no Steam library, DLL or number comes with the game',()=>{
 const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')),lock=fs.readFileSync(path.join(root,'package-lock.json'),'utf8'),stage=fs.readFileSync(path.join(root,'scripts','package.cjs'),'utf8');
 assert.doesNotMatch(JSON.stringify(pkg)+lock,/steamworks|greenworks/i);assert.doesNotMatch(stage,/steam_appid|steam_api|steam\.json/);
 for(const at of ['.','desktop'])for(const f of fs.readdirSync(path.join(root,at)))assert.doesNotMatch(f,/steam_appid|steam_api|^steam\.json$/i);
 for(const f of fs.readdirSync(path.join(root,'desktop')).filter(f=>f.endsWith('.cjs')))for(const [,name] of fs.readFileSync(path.join(root,'desktop',f),'utf8').matchAll(/require\('([^'.][^']*)'\)/g))assert.ok(name==='electron'||name.startsWith('node:'),f+' needs '+name);
});
