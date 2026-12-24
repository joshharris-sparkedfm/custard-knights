'use strict';
// Large text for older eyes, and How to Play controls as short rows.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Preferences=require('../game/preferences.js'),Controls=require('../game/controls.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replaceAll('\r','');
const page=read('index.html'),css=read('game/gallery.css'),lines=page.split('\n');
const line=start=>lines.find(l=>l.startsWith(start))||'';
const block=start=>{const at=page.indexOf(start);return at<0?'':page.slice(at,page.indexOf('\n}',at)+2);};

test('only Normal and Large can come back from a save, and an old save is Normal',()=>{
 for(const [saved,text] of [[{text:'large'},'large'],[{text:'normal'},'normal'],[{text:'huge'},'normal'],[{text:3},'normal'],[{},'normal']])assert.equal(Preferences.settings(saved).text,text);
});

test('Options has one button for each size, and a press shows, applies and saves it',()=>{
 const group=page.slice(page.indexOf('id="textSize"'),page.indexOf('</div>',page.indexOf('id="textSize"')));
 assert.deepEqual([...group.matchAll(/<button[^>]*type="button"[^>]*data-v="(\w+)"/g)].map(m=>m[1]),['normal','large']);
 const buttons=['normal','large'].map(v=>({dataset:{v},attrs:{},setAttribute(k,x){this.attrs[k]=x;},scrollIntoView(){}})),body={dataset:{}};let saved=0;
 const c={SET:{text:'large'},document:{body},$:id=>{assert.equal(id,'textSize');return{querySelectorAll:()=>buttons};},saveSet:()=>saved++};
 vm.createContext(c);vm.runInContext([line('function applyTextSize('),line("for(const b of $('textSize')"),line('applyTextSize();')].join('\n'),c);
 const shown=()=>[body.dataset.text,...buttons.map(b=>b.attrs['aria-pressed'])];
 assert.deepEqual(shown(),['large','false','true'],'a saved Large is there from the first screen');assert.equal(saved,0);
 buttons[0].onclick();assert.deepEqual(shown(),[undefined,'true','false']);assert.deepEqual([c.SET.text,saved],['normal',1]);
 buttons[1].onclick();assert.deepEqual(shown(),['large','false','true']);assert.deepEqual([c.SET.text,saved],['large',2]);
});

test('Large reaches every menu, the practice prompts and the story panel',()=>{
 const rule=css.match(/body\[data-text=large\] :is\(([^{]*)\)\{zoom:var\(--big\)\}/);
 assert.ok(rule);for(const part of ['.overlay>:not([aria-hidden=true])','#practiceHud','#campaignHUD','.rot-card'])assert.ok(rule[1].includes(part),part);
 assert.match(css,/body\[data-text=large\] \.deviceRecovery\{zoom:var\(--big\)/);
 const big=Number(css.match(/--big:([\d.]+)/)[1]);assert.equal(big,Number(page.match(/const BIG_TEXT=([\d.]+)/)[1]),'menus and tips grow by the same step');
 // A width in vw is multiplied by the zoom, so more than 100/1.2 would run off the screen.
 for(const l of css.split('\n').filter(l=>l.includes('body[data-text=large]')))for(const m of l.matchAll(/([\d.]+)vw/g))assert.ok(Number(m[1])*big<=100,l);
});

function hud(text){
 const at=[];const c={SET:{text},ctx:{translate:(x,y)=>at.push(['move',x,y]),scale:(x,y)=>at.push(['scale',x,y])}};
 vm.createContext(c);vm.runInContext(line('const BIG_TEXT=')+'\n'+line('function enlarge('),c);return{at,enlarge:(x,y)=>vm.runInContext('enlarge('+x+','+y+')',c)};
}
test('tips in a match grow around their own spot in Large and are untouched in Normal',()=>{
 const small=hud('normal');assert.equal(small.enlarge(640,700),1);assert.deepEqual(small.at,[]);
 const large=hud('large');assert.equal(large.enlarge(640,700),1.2);assert.deepEqual(large.at,[['move',640,700],['scale',1.2,1.2],['move',-640,-700]]);
});
test('tips at the foot of a phone stay between the stick and Dash in both sizes',()=>{
 const foot=(text,INPUT,width,height)=>{const stW=width-32,stH=height-16,hudS=Math.min(stW/1280,stH/(INPUT==='touch'?560:800));
  const c={SET:{text},INPUT,HUD_W:1280,stW,hudS};vm.createContext(c);vm.runInContext(line('const BIG_TEXT=')+'\n'+block('function footTip('),c);
  return wide=>{const {x,k}=vm.runInContext('footTip('+wide+')',c),off=(stW-1280*hudS)/2;return{left:16+off+(x-wide*k/2)*hudS,right:16+off+(x+wide*k/2)*hudS,x,k};};};
 for(const [w,h] of [[568,320],[667,375],[844,390],[932,430]])for(const text of ['normal','large'])for(const wide of [464,500,558,680]){
  const at=foot(text,'touch',w,h)(wide);assert.ok(at.left>=162&&at.right<=w-202+.01,[w,text,wide,at.left,at.right]+'');
 }
 assert.equal(foot('large','touch',844,390)(500).k,1.2);assert.equal(foot('normal','touch',844,390)(500).k,1);
 const desk=foot('large','kbm',1440,900)(680);assert.deepEqual([desk.x,desk.k],[640,1.2]);assert.equal(foot('normal','kbm',1440,900)(558).k,1);
});
test('every kind of tip in a match uses the size setting',()=>{
 for(const name of ['card','drawKeyBar','drawNotice','drawBanter','knockoutRibbon'])assert.match(block('function '+name+'('),/enlarge\(/,name);
});

function sheets(edit){
 const CONTROLS=Controls.fresh();edit?.(CONTROLS);
 const c={CKControls:Controls,CONTROLS,esc:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')};vm.createContext(c);
 vm.runInContext([line('function keyRows('),line('function keyNames('),line('function moveNames('),block('function controlSheets('),'out=controlSheets()'].join('\n'),c);
 return Object.fromEntries(Object.entries(c.out).map(([kind,html])=>[kind,Object.fromEntries([...html.matchAll(/<section><h3>(.*?)<\/h3>(.*?)<\/section>/g)].map(s=>[s[1],[...s[2].matchAll(/<p><span>(.*?)<\/span><b>(.*?)<\/b><\/p>/g)].map(r=>[r[1],...[...r[2].matchAll(/<(?:kbd|i)>(.*?)<\/(?:kbd|i)>/g)].map(k=>k[1])])]))]));
}
test('How to Play lists one action to a row, for keys, a controller and touch',()=>{
 const s=sheets(),acts=['Move','Swing','Big swing','Dash','Block','Shout'];
 assert.deepEqual(Object.keys(s.kbm),['Keyboard: just you','Keyboard: Player 1 of 2','Keyboard: Player 2 of 2']);
 assert.deepEqual(Object.keys(s.pad),['Controller','In menus'],'four pads set the same way need one list');assert.deepEqual(Object.keys(s.touch),['Touch']);
 for(const rows of [...Object.values(s.kbm),s.pad.Controller,s.touch.Touch]){for(const a of acts)assert.equal(rows.filter(r=>r[0]===a).length,1,a);for(const r of rows)assert.ok(r.length>1&&r.join(' ').length<48,r.join(' '));}
 assert.deepEqual(s.kbm['Keyboard: just you'][0],['Move','W','A','S','D','Arrow keys']);
 assert.deepEqual(s.kbm['Keyboard: Player 2 of 2'].slice(0,2),[['Move','Arrow keys'],['Swing','J']]);
 assert.deepEqual(s.touch.Touch.map(r=>r[1]),['Stick','Swing','Hold Swing, then let go','Dash','Block','OI!','Pause']);
 for(const kind of ['kbm','pad','touch'])assert.match(page,new RegExp('<div class="ctlrow[^"]*" data-in="'+kind+'"></div>'));
});
test('the rows follow changed keys, and a pad with its own buttons gets its own list',()=>{
 const s=sheets(c=>{c.keyboard.solo.atk=['KeyQ'];c.keyboard.kb2.dash=['KeyU'];c.pads[1].atk=[11];});
 const row=(rows,what)=>rows.find(r=>r[0]===what).slice(1);
 assert.deepEqual(row(s.kbm['Keyboard: just you'],'Swing'),['Left click','Q']);assert.deepEqual(row(s.kbm['Keyboard: Player 2 of 2'],'Dash'),['U']);
 assert.deepEqual(Object.keys(s.pad),['Controllers 1, 3, 4','Controller 2','In menus']);assert.deepEqual(row(s.pad['Controller 2'],'Swing'),['R3']);
});
test('the rows are filled each time How to Play opens',()=>{
 assert.match(line('function showScreen('),/id==='howto'\)refreshControlHelp\(\)/);
 const boxes={},c={swordChargeHelp:()=>'',$:()=>null,CKControls:Controls,CONTROLS:Controls.fresh(),controlSheets:()=>({kbm:'K',pad:'P',touch:'T'}),document:{querySelector:q=>boxes[q]||={}}};
 vm.createContext(c);vm.runInContext(line('function refreshControlHelp(')+'\nrefreshControlHelp()',c);
 assert.deepEqual(Object.entries(boxes).map(([q,b])=>[q,b.innerHTML]),[['#howto [data-in="kbm"]','K'],['#howto [data-in="pad"]','P'],['#howto [data-in="touch"]','T']]);
});
test('the line beside your name on the results wraps in its own column, and cannot reach your score',()=>{
 // Names and titles share the one column that gives way (minmax(0,1fr)); the scores after it do not.
 const sheet=read('game/ledger.css'),rule=q=>{const at=sheet.indexOf(q+'{');assert.ok(at>=0,q);return sheet.slice(at+q.length+1,sheet.indexOf('}',at));};
 const cell=rule('#end #board li>span:nth-child(3)'),line=rule('#end #board li .silly');
 assert.match(cell,/display:flex;flex-wrap:wrap/);assert.match(cell,/min-width:0/);
 assert.match(line,/min-width:0/);assert.doesNotMatch(line,/nowrap/);
 for(const row of read('game/honours.css').match(/#end #board li\{[^}]*grid-template-columns:[^;}]*/g))assert.match(row,/minmax\(0,1fr\) auto auto$/);
});
test('on a short screen the gold Story button stays in view at both text sizes',()=>{
 const short=read('game/thumb-pad.css').split('@media(max-height:480px){').at(-1),card=short.match(/#campaignMap \.chapter-hero\{[^}]*?height:calc\(100vh\/var\(--big,1\) - (\d+)px\)/);
 assert.ok(card,'the card is measured in enlarged pixels, or it grows past the screen');
 // The card starts below the panel edge, its padding and the title row, and ends with the button.
 for(const big of [1,1.2])for(const high of [360,375,390,430])assert.ok(8+62*big+(high/big-card[1])*big<=high-8,high+' at '+big);
 assert.match(short,/#campaignMap \.folio-head h2\{width:auto/,'the title shares its row with Back to menu');
 // At 568x320 the enlarged title pushed Back to menu onto a second row, and Play off the screen.
 const narrow=short.split('@media(max-height:480px) and (max-width:660px){')[1]||'';assert.match(narrow,/body\[data-text=large\] #campaignMap \.folio-head\{[^}]*flex-wrap:nowrap/);
 const title=+narrow.match(/folio-head h2\{font-size:(\d+)px/)[1],least=+short.match(/body\[data-text=large\] #campaignMap \.chapter-hero\{min-height:(\d+)px/)[1];
 assert.ok(title<=18,'the title leaves room for both buttons');assert.ok(8+62*1.2+Math.max(least,320/1.2-card[1])*1.2<=320-8,'and Play is on screen at 320 high');
});
