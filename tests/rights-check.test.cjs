'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {shipped,hash,check,BLANK,LEDGER}=require('../scripts/rights-check.cjs');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),json=f=>JSON.parse(read(f).replace(/^\uFEFF/,''));
const ledger=json(LEDGER),files=shipped(),entries=ledger.entries,has=f=>entries.find(e=>e.files?.[f]);
// A tiny game with one picture, one page and one honest ledger.
function toy(t,change=()=>{}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ck-rights-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const put=(f,text)=>{const to=path.join(dir,f);fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,text);};
 put('index.html','<p>\n');put('game/pie.webp','pie');put('game/rules.js','one\ntwo\n');
 const row={what:'x',maker:'x',made:'x',terms:'x',proof:'x',ai:'No'};
 const book={gaps:{who:'baker record'},entries:[{id:'pie',...row,files:{'game/pie.webp':hash(path.join(dir,'game/pie.webp'))}},{id:'code',...row,match:['index.html','game/*.js']}]};
 change(put,book);return (opts={})=>check(dir,{ledger:book,address:'hello@example.com',...opts});
}
test('every file that goes out with the game has an entry and no hash has moved',()=>{
 const result=check(root);assert.deepEqual(result.faults,[]);assert.ok(result.files>300,String(result.files));
});
test('the list covers every file the Windows packager names, and the web page as well',()=>{
 const named=[...read('scripts/package.cjs').matchAll(/'([\w./-]+\.(?:html|mp3|webp|png|webmanifest|cjs))'/g)].map(m=>m[1]).filter(f=>!f.startsWith('.')&&fs.existsSync(path.join(root,f)));
 assert.ok(named.length>10);for(const f of named)assert.ok(files.includes(f),f);
 for(const icon of json('app.webmanifest').icons)assert.ok(files.includes(icon.src),icon.src);
 for(const f of fs.readdirSync(path.join(root,'audio','stream')))assert.ok(files.includes('audio/stream/'+f),f);
 assert.ok(files.includes('art/store/exports/app.ico'));
});
test('a new picture, a changed picture, a lost picture and a model hiding as code are all caught',t=>{
 assert.deepEqual(toy(t)().faults,[]);
 assert.match(toy(t,put=>put('game/bun.webp','bun'))().faults.join(),/game\/bun\.webp has no entry/);
 assert.match(toy(t,put=>put('game/pie.webp','a different pie'))().faults.join(),/pie\.webp has changed since pie/);
 assert.match(toy(t,(put,book)=>{book.entries[0].files['game/gone.webp']='0';})().faults.join(),/gone\.webp is in the ledger but not in the game/);
 assert.match(toy(t,put=>put('game/model.js','x'.repeat(3e5)))().faults.join(),/model\.js is too big to be only code/);
 assert.match(toy(t,(put,book)=>{delete book.entries[0].maker;})().faults.join(),/pie does not say: maker/);
 assert.match(toy(t,(put,book)=>{book.entries[1].files={...book.entries[0].files};})().faults.join(),/in two entries/);
});
test('line endings never change a text hash, and always change a picture hash',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ck-rights-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const at=(name,text)=>{const f=path.join(dir,name);fs.writeFileSync(f,text);return hash(f);};
 assert.equal(at('a.css','one\r\ntwo \u2019\r\n'),at('b.css','one\ntwo \u2019\n'));assert.notEqual(at('a.webp','one\r\n'),at('b.webp','one\n'));
});
test('--store also stops on an open gap and on a blank address, and the plain check does not',t=>{
 const open=(put,book)=>{book.entries[0].gaps=['who'];};
 assert.equal(toy(t,open)().ok,true);assert.deepEqual(toy(t,open)({store:true}).gaps.map(g=>g.label),['baker record']);
 assert.equal(toy(t)({store:true}).ok,true);assert.deepEqual(toy(t)({store:true,address:BLANK}).gaps.map(g=>g.id),['contact']);
 assert.match(toy(t,(put,book)=>{book.entries[0].gaps=['nobody'];})().faults.join(),/names a gap that has no label: nobody/);
});
test('all 23 tunes and 33 shouts are there, and each tune sits with its smaller copy',()=>{
 const tunes=entries.filter(e=>e.id.startsWith('tune-'));assert.equal(tunes.length,23);assert.equal(tunes.length,json('audio/tracks.json').length);
 for(const tune of tunes){const names=Object.keys(tune.files);assert.equal(names.length,2,tune.id);assert.ok(names.some(f=>f.startsWith('audio/stream/')),tune.id);}
 const shouts=json('release/voice/herald.json').recordings;assert.equal(shouts.length,33);for(const s of shouts)assert.equal(has(s.file).files[s.file],s.sha256,s.file);
});
test('every community model names its maker and links to its page: 14 props, 3 cooks and a walk',()=>{
 const community=entries.filter(e=>e.community),props=[...json('sprites/community/sources.json'),...json('sprites/community/props-sources.json')],cooks=json('sprites/community/cooks-sources.json').map(c=>c.community);
 assert.deepEqual([props.length,cooks.length,community.length],[14,3,18]);
 for(const p of [...props,...cooks]){const row=community.find(e=>e.source===p.source);assert.ok(row,p.title);assert.equal(row.community,p.author);assert.match(row.terms,/^CC0, as shown/);assert.ok(row.gaps.includes('community-pages'));}
 for(const p of props)assert.ok(has('sprites/community/'+p.sprite)?.community,p.sprite);
});
test('the ledger is honest and private: no email address, no claim that a lawyer has looked',()=>{
 const text=read(LEDGER);assert.doesNotMatch(text,/[\w.]+@[\w-]+\.\w/);assert.match(text,/It is not legal advice, and it does not say that a lawyer has checked anything\. A qualified person must read it before a shop build\./);assert.doesNotMatch(text,/[\u2013\u2014]/);
 for(const e of entries)for(const f of [...(e.usedIn||[])])assert.ok(files.includes(f),e.id+' '+f);
});
// The repository is public. What we cannot show yet is Josh's to answer, so the ledger only labels it.
test('the ledger gives each gap a short plain label and never spells out what is missing',()=>{
 for(const [id,label] of Object.entries(ledger.gaps)){assert.match(label,/^[a-z]+( [a-z]+){1,2}(, [a-z]+ [a-z]+)?$/,id);assert.ok(entries.some(e=>e.gaps?.includes(id)),id);}
 assert.doesNotMatch(read(LEDGER),/\bnobody\b|written down|(link|hash|copy|number)[^."]* was kept|never put in|refused|would not open|not been searched|were not\.|by eye|unproved|depends on the plan/i);
});
test('a picture whose script loads one of our Meshy models says so, and the model lists the picture',()=>{
 const models=entries.filter(e=>e.id.startsWith('model-')).map(e=>({e,stem:{seal:'bakery-seal',toque:'bakery-toque',spoon:'golden-spoon',bell:'supper-bell',gate:'guild-gate'}[e.id.slice(6)]}));
 assert.equal(models.length,5);let seen=0;
 for(const pic of entries.filter(e=>/^(art|data)-/.test(e.id)))for(const script of pic.source.match(/art\/blender\/\w+\.py/g)||[]){
  const text=read(script);
  for(const {e,stem} of models)if(RegExp(stem+"(\\.glb)?'").test(text)){seen++;assert.ok(pic.contains?.includes(e.id),pic.id+' leaves out '+e.id);assert.ok(Object.keys(pic.files).some(f=>e.usedIn.includes(f)),e.id+' leaves out '+pic.id);}
 }
 assert.ok(seen>=17,String(seen));
});
test('the first knight says what its sketch prompts first asked for, and names no other game',()=>{
 const cited=entries.filter(e=>e.proof.includes('art/concepts/gen.py'));assert.deepEqual(cited.map(e=>e.id),['data-knight','data-hero']);
 for(const e of cited)assert.match(e.proof,/originally asked for the look of several known cartoon games\. That wording was changed on 24th December 2026\. The original is in git at b01cc4e\./);
});
test('the picture prompts name no other game',()=>{
 assert.doesNotMatch(read('art/concepts/gen.py'),/(game|style)s? like [A-Z]|in the style of/);
 assert.match(read('art/concepts/gen.py'),/"sticker": "as a clean vector/);
});
