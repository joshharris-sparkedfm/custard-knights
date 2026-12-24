'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const pack=require('../scripts/package.cjs');
function folder(t,files){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ck-win-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));for(const f of files){fs.mkdirSync(path.dirname(path.join(dir,f)),{recursive:true});fs.writeFileSync(path.join(dir,f),f);}return dir;}
test('only the English language files are shipped, and a build without them stops',t=>{
 const dir=folder(t,['locales/en-US.pak','locales/en-GB.pak','locales/de.pak','locales/pt-BR.pak','locales/en-US_FEMININE.pak','locales/notes.txt']);
 assert.equal(pack.trimLanguages(dir),3);assert.deepEqual(fs.readdirSync(path.join(dir,'locales')).sort(),['en-GB.pak','en-US.pak','notes.txt']);
 assert.throws(()=>pack.trimLanguages(folder(t,['locales/de.pak','locales/en-GB.pak'])),/en-US\.pak/);
});
