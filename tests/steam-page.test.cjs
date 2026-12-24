'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r\n','\n'),page=read('release/STEAM-PAGE.md'),game=read('index.html');
const part=n=>page.split(/^## /m).find(p=>p.startsWith(n+'. ')),paste=[1,2,6,7].map(n=>part(n).split('\n').filter(l=>l.startsWith('>')).join('\n')).join('\n');
test('the short description fits, and nothing that is pasted makes a promise we cannot keep',()=>{
 const short=part(1).split('\n').find(l=>l.startsWith('>')).slice(2);assert.ok(short.length<=250,String(short.length));
 for(const bad of [/early access/i,/first chapter/i,/deck/i,/full(y)? controller|full pad/i,/famil(y|ies)|kids|child/i,/coming soon|more modes/i,/players (say|love|tested)/i,/any network|from anywhere/i,/massive/i])assert.doesNotMatch(paste,bad);
 assert.doesNotMatch(page,/[\u2013\u2014]|[\w.]+@[\w-]+\.\w/);
});
test('names that may change are not used',()=>{
 for(const bad of [/oven watch/i,/red vs blue/i,/motherclukka/i,/pielimanjaro/i,/angel delight/i,/ak.?47/i,/mcginley/i,/\bnorr\b/i,/oh nae nae/i])assert.doesNotMatch(page,bad);
});
test('every claim in the long description, the features and the answers carries a mark',()=>{
 for(const line of part(2).split('\n').filter(l=>l.startsWith('>')&&l.length>3&&!l.startsWith('> #')&&!/^> The sword|^> Hens want/.test(l)))assert.match(line,/\[14[89]\]/,line);
 for(const line of part(3).split('\n').slice(1).filter(l=>/^\d+\./.test(l)))assert.match(line,/\[14[89]\]`$/,line);
 for(const line of part(8).split('\n').filter(l=>/^\*\*/.test(l)&&!/Deck|use AI|for children/.test(l)))assert.match(line,/\[14[89]\]`$/,line);
});
test('the numbers match the code',()=>{
 const horde=require('../game/horde.js'),block=(name,end)=>game.slice(game.indexOf('const '+name+'={'),game.indexOf(end,game.indexOf('const '+name+'={')));
 assert.equal([...block('MODES','\n};').matchAll(/^ \w+:\{name:/gm)].length,8);assert.equal([...block('MAPS','\n};').matchAll(/^ \w+:\{name:/gm)].length,6);
 assert.equal(horde.LAST,15);assert.equal(horde.NIGHT_LAST,99);assert.equal(horde.SPICES.length,3);assert.equal(Object.keys(horde.BOSSES).length+1,4);assert.equal(horde.ROAST.name,'The Sunday Roast');
 // The Roast wears a gravy boat, marks where it will land, and lies on its back afterwards. The replay ends on the glass.
 assert.match(read('game/armour.js'),/The gravy boat is only resting there/);assert.match(read('game/oven-watch.js'),/Belly flop! Get out of its shadow!/);assert.match(horde.ROAST.warning,/on its back/);assert.match(game,/sticks to the glass[^\n]*\nfunction drawSplat\(/);
 assert.match(game,/title="Insane pressure, precise counters\. Equal health and damage\."/);assert.match(game,/players\.length\+cfg\.players>8/);
 for(const title of ['Bee Botherer','Own Worst Enemy'])assert.ok(read('game/silly-awards.js').includes(title),title);
 for(const weapon of ['Bow','Bomb Bag','Custard Cannon','Crossbow','Returning Croissant'])assert.ok(game.includes('<strong>'+weapon+'</strong>'),weapon);
 assert.ok(game.includes("'fish'"));assert.equal([...read('game/campaign.js').matchAll(/^  \{id:'\w+',title:/gm)].length,8);assert.equal([...read('game/cup.js').match(/const rounds=\[.*\]/)[0].matchAll(/mode:/g)].length,3);
});
test('the AI answer agrees with the ledger',()=>{
 const ledger=JSON.parse(read('release/RIGHTS-LEDGER.json')),ai=part(7);
 assert.match(ai,/Fourteen props, three kitchen characters/);assert.equal(ledger.counts.communityModels.props,14);assert.equal(ledger.counts.communityModels.cooks,3);
 assert.match(ai,/five more there ourselves/);assert.equal(ledger.entries.filter(e=>e.id.startsWith('model-')).length,5);
 assert.match(ai,/Three short story films/);assert.equal(ledger.entries.filter(e=>e.id.startsWith('film-')).length,3);
 for(const tool of ['Suno','ElevenLabs','Meshy','Higgsfield'])assert.ok(ai.includes(tool),tool);
});
test('the old store notes point here first',()=>{
 for(const f of ['STEAM-HANDOFF','STORE-FIELDS','LAUNCH-STATUS','PRICING-AND-OWNERSHIP'])assert.match(read('release/'+f+'.md').split('\n')[0],/^> \*\*Out of date\. Use this instead:\*\* \[[^\]]+\]\((STEAM-PAGE\.md|RIGHTS-LEDGER\.json)\)/,f);
});
