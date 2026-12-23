const {test}=require('node:test'),assert=require('node:assert/strict'),C=require('../game/collection.js'),P=require('../game/progression.js');
const event=(id,extra={})=>({roundId:id,participated:true,...extra});
const store=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};};
test('visor choice survives presets without adding combat fields or altering legacy outfits',()=>{const old={helm:'great',plume:'feather',metal:'steel',emblem:'star'};assert.deepEqual(C.cleanOutfit(old),old);for(const visor of ['open','closed']){const p=C.savePreset({},1,{...old,visor,damage:500}).presets[1];assert.equal(p.visor,visor);assert.equal(p.damage,undefined);assert.equal(C.normalize(JSON.parse(JSON.stringify({presets:[null,p]}))).presets[1].visor,visor);}assert.equal(C.cleanOutfit({...old,visor:'laser'}).visor,'closed');});
test('backups preserve independent visor choices for all four local players',()=>{const source=store(),target=store();for(let n=1;n<=4;n++)source.setItem('ck-profile'+(n===1?'':n),JSON.stringify({helm:'great',plume:'feather',metal:'steel',emblem:'star',visor:n%2?'open':'closed'}));C.importBackup(target,C.exportBackup(source));for(let n=1;n<=4;n++)assert.equal(JSON.parse(target.getItem('ck-profile'+(n===1?'':n))).visor,n%2?'open':'closed');});
test('six concrete signature items with a deterministic route each',()=>{assert.equal(C.items.length,6);assert.deepEqual(C.items.map(i=>i.kind),['cape','cape','blade','helm','helm','pose']);assert.ok(C.items.every(i=>i.goal>0));});
test('first completion offers one choice; duplicate seats/results cannot advance twice',()=>{let s=C.normalize();assert.equal(C.choose(s,'tea-towel').choice,null);s=C.apply(s,event('first')).state;s=C.choose(s,'tea-towel');assert.deepEqual(s.owned,['tea-towel']);assert.equal(C.choose(s,'burnt-toast').choice,'tea-towel');assert.equal(C.apply(s,event('first')).applied,false);assert.equal(C.apply(s,event('spectator',{participated:false})).applied,false);assert.equal(s.completed,1);});
test('goal switches preserve partial progress without awarding past rounds retroactively',()=>{let s=C.pin({},'golden-whisk');s=C.apply(s,event('a')).state;s=C.pin(s,'rooster-crown');s=C.apply(s,event('b')).state;assert.equal(s.progress['golden-whisk'],1);assert.equal(s.progress['rooster-crown'],1);s=C.pin(s,'golden-whisk');for(let i=0;i<7;i++)s=C.apply(s,event('whisk'+i)).state;assert.ok(C.owns(s,'blade','goldenWhisk'));assert.equal(s.progress['rooster-crown'],1);});
test('published story milestones unlock without pinning or duplicate awards',()=>{let r=C.apply({},event('chapter',{milestones:['rice-chapter','steve-rescue']}));assert.deepEqual(r.unlocked,['rice-guard','steve-strut']);r=C.apply(r.state,event('cup',{milestones:['cup-complete']}));assert.deepEqual(r.unlocked,[]);assert.equal(r.state.milestones.length,3);});
test('pure collection awards do not touch legacy ownership or combat properties',()=>{const legacy=P.normalize({earned:250,matches:9,wins:2,unlocked:['blade:fish']}),original=JSON.stringify(legacy);const e={...event('combat'),hp:3,reach:68,damage:1,speed:210};const copy=JSON.stringify(e);C.apply(legacy,e);assert.equal(JSON.stringify(legacy),original);assert.equal(JSON.stringify(e),copy);});
test('three presets persist only appearance fields, never combat',()=>{let s=C.savePreset({},0,{helm:'riceGuard',cape:'teaTowel',pose:'steveStrut',damage:999,hp:99});assert.deepEqual(s.presets[0],{helm:'riceGuard',cape:'teaTowel',pose:'steveStrut'});assert.equal(s.presets.length,3);assert.deepEqual(C.savePreset(s,3,{helm:'great'}),s);});
test('backup restores goals and outfits while retaining existing legacy earned items',()=>{const source=store(),target=store();let state=C.pin({},'golden-whisk');state=C.apply(state,event('one')).state;source.setItem('ck-collection',JSON.stringify(state));source.setItem('ck-progress',JSON.stringify(P.normalize({earned:100,matches:4,wins:1,unlocked:['blade:wooden']})));source.setItem('ck-profile',JSON.stringify({helm:'great',plume:'feather',metal:'gold',emblem:'star',color:'#FF5A4E'}));target.setItem('ck-progress',JSON.stringify(P.normalize({earned:400,matches:12,wins:2,unlocked:['blade:fish']})));C.importBackup(target,C.exportBackup(source));const p=JSON.parse(target.getItem('ck-progress'));assert.equal(p.earned,400);assert.ok(p.unlocked.includes('blade:fish'));assert.ok(p.unlocked.includes('blade:wooden'));assert.equal(JSON.parse(target.getItem('ck-collection')).progress['golden-whisk'],1);assert.equal(C.apply(JSON.parse(target.getItem('ck-collection')),event('one')).applied,false);});
test('malformed backup validates every section before writing',()=>{const s=store();s.setItem('ck-progress','{"earned":40}');const bad={format:'custard-knights-wardrobe',version:1,saves:{'ck-progress':{earned:999,matches:1,wins:1,unlocked:[]},'ck-collection':{version:1,completed:1,owned:['unknown']}}};assert.throws(()=>C.importBackup(s,JSON.stringify(bad)));assert.equal(s.getItem('ck-progress'),'{"earned":40}');for(const data of ['null','[]','not json',JSON.stringify({...bad,version:999})])assert.throws(()=>C.importBackup(s,data));});
test('all goals unlock in their published round counts',()=>{for(const item of C.items){let s=C.pin({},item.id);for(let i=0;i<item.goal;i++)s=C.apply(s,event(item.id+i)).state;assert.ok(C.owns(s,item.kind,item.value));assert.equal(s.completed,item.goal);}});
test('costume drawing and strut transform never mutate combat entities',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),sandbox={};vm.runInNewContext(fs.readFileSync(require.resolve('../game/collection-art.js'),'utf8'),sandbox);const A=sandbox.CKCollectionArt;
 for(const item of C.items){const commands=[],ctx=new Proxy({},{get:(_o,k)=>typeof k==='string'?((...v)=>commands.push([k,...v])):undefined,set:()=>true});const e={id:1,face:Math.PI/2,kit:{helm:'great'},cape:'plain',blade:'steel',pose:'plain',hp:3,reach:68,damage:1,speed:210};if(item.kind==='helm')e.kit.helm=item.value;else e[item.kind]=item.value;Object.freeze(e.kit);Object.freeze(e);const before=JSON.stringify(e);A.drawBack(ctx,e,22,1);A.drawFront(ctx,e,22,1,{results:true});A.pose(ctx,e,22,1,true);if(item.kind==='blade')A.drawWhisk(ctx,43,8);assert.equal(JSON.stringify(e),before);assert.ok(commands.length>0,item.id+' produces actual drawing/pose commands');}
});
test('progress backup merges campaign spoons and checkpoint without losing either device progress',()=>{
 const Campaign=require('../game/campaign.js'),source=store(),target=store();const results=Object.fromEntries(['banquet','puddings','guard','bridge','stirling','steve'].map(id=>[id,{spoons:[true,false,false]}]));
 source.setItem('ck-campaign-v1',JSON.stringify(Campaign.normalize({results,checkpoint:{id:'rind',phase:1}})));target.setItem('ck-campaign-v1',JSON.stringify(Campaign.normalize({results:{banquet:{spoons:[true,true,false]}}})));
 C.importBackup(target,C.exportBackup(source));const combined=JSON.parse(target.getItem('ck-campaign-v1'));assert.deepEqual(combined.results.banquet.spoons,[true,true,false]);assert.equal(combined.checkpoint.id,'rind');assert.equal(combined.checkpoint.phase,1);
});

test('house choices survive wardrobe saves, presets and transfers for four local players',()=>{
 const source=store(),target=store(),kit={helm:'great',metal:'steel',emblem:'star',plume:'mohawk'};
 const houses=['rice','angel','custardia','rice'],keys=['ck-profile','ck-profile2','ck-profile3','ck-profile4'];
 let s=C.normalize({});
 keys.forEach((key,i)=>{
  const p={...kit,house:houses[i]};
  source.setItem(key,JSON.stringify(p));
  if(i<3)s=C.savePreset(s,i,p);
 });
 source.setItem('ck-collection',JSON.stringify(s));
 C.importBackup(target,C.exportBackup(source));
 assert.deepEqual(keys.map(k=>JSON.parse(target.getItem(k)).house),houses);
 assert.deepEqual(JSON.parse(target.getItem('ck-collection')).presets.map(p=>p.house),houses.slice(0,3));
 const old=store();
 old.setItem(keys[0],JSON.stringify({...kit,metal:'gold'}));
 C.importBackup(target,C.exportBackup(old));
 assert.deepEqual(JSON.parse(target.getItem(keys[0])),{...kit,metal:'gold',house:'rice'});
 const before=C.exportBackup(target);
 source.setItem(keys[3],JSON.stringify({...kit,house:'unknown'}));
 assert.throws(()=>C.importBackup(target,C.exportBackup(source)),/Invalid outfit/);
 assert.equal(C.exportBackup(target),before);
 assert.deepEqual(C.cleanOutfit({...kit,house:'unknown'}),kit);
});
test('every round after the first choice counts towards a goal nobody had to pin',()=>{
 assert.equal(C.aim({}).pinned,'steve-strut');
 let s=C.choose(C.apply(C.aim({}),event('one')).state,'tea-towel');
 for(let i=0;i<40;i++)s=C.apply(C.aim(s),event('auto'+i)).state;
 assert.deepEqual([...s.owned].sort(),C.items.map(i=>i.id).sort());assert.equal(C.aim(s).pinned,null);
});
test('a goal the player pinned is never swapped for another',()=>{assert.equal(C.aim(C.pin({},'rooster-crown')).pinned,'rooster-crown')});
test('keeping the look you have is remembered, and the first costume waits in the Wardrobe',()=>{
 const make=()=>{const n={children:[],textContent:'',append(...k){n.children.push(...k);},replaceChildren(...k){n.children=[...k];}};return n;};
 const c={document:{createElement:make}};c.CKCollection=require('../game/collection.js');c.globalThis=c;
 require('node:vm').runInNewContext(require('node:fs').readFileSync(require('node:path').join(__dirname,'../game/collection-ui.js'),'utf8'),c);
 const state={completed:1},a={getState:()=>state,setState(){throw Error('nothing was chosen');},getProfile:()=>({}),saveProfile(){throw Error('nothing was worn');}},box=make();
 const words=()=>box.children.map(n=>n.textContent);
 c.CKCollectionUI.reward(box,a);assert.equal(words()[0],'Choose your first costume');
 box.children.find(n=>n.textContent==='Keep current look').onclick();assert.deepEqual(words(),['It will be waiting in the Wardrobe.']);
 c.CKCollectionUI.reward(box,a);assert.deepEqual(words(),[],'the next results do not ask again');
 // Something earned later is still offered, and turning that down is only for that one.
 const item=c.CKCollection.items[3],won={...a,getState:()=>({completed:5,choice:c.CKCollection.items[0].id,owned:[item.id]})};
 for(let i=0;i<2;i++){c.CKCollectionUI.reward(box,won,[item.id]);assert.equal(words()[0],'New costume earned');box.children.at(-1).onclick();assert.deepEqual(words(),[]);}
});
