'use strict';
// A phone held upright during a match: the game waits, and there is still a way out.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.CK_SIM_ROOT||path.join(__dirname,'..'),page=fs.readFileSync(path.join(root,'index.html'),'utf8').replaceAll('\r','');
const cut=(from,to='\n}\n')=>{const at=page.indexOf(from);return at<0?'':page.slice(at,page.indexOf(to,at)+to.length);},line=from=>cut(from,'\n');
const SCREENS=['menu','settings','controls','pause','end'];
// The page's own card and its own Pause, with everything around them pretend.
function phone(role=null){
 const els={},$=id=>els[id]??={hidden:true,textContent:'',focus(){}},c={$,SCREENS,touchWanted:true,INPUT:'touch',innerWidth:844,innerHeight:390,G:{},NET:{role,menuOpen:false},paused:false,practice:null,ADVENTURE:null,menuFocus:new Map(),
  missingDevices:()=>[],localMatch:()=>true,clearArenaInput(){},calmCard(){},matchMusic(){},cueMusic(){},syncRareMusic(){}};
 c.showScreen=id=>{for(const k of SCREENS)$(k).hidden=k!==id;};vm.createContext(c);
 vm.runInContext('let rotPaused=false;'+cut('function checkRotate(){',"setPause(true,'keys');\n")+line('function setPause('),c);
 c.showTouch=on=>{c.touchWanted=on;c.checkRotate();};
 return {c,$,turn(upright){[c.innerWidth,c.innerHeight]=upright?[390,844]:[844,390];c.checkRotate();},get card(){return !$('rotate').hidden},get menu(){return !$('pause').hidden}};
}
test('upright, the card has a button that opens the Pause menu, and the clock keeps waiting',()=>{
 const p=phone();p.turn(true);a.ok(p.card&&p.c.paused);
 p.$('rotateMenu').onclick();a.ok(p.menu,'the menu opens');a.equal(p.card,false,'and the card is not in front of it');a.ok(p.c.paused);
 p.c.setPause(false);a.ok(p.card,'Resume while still upright goes back to the card');a.ok(p.c.paused,'and nothing has moved');
 p.turn(false);a.ok(!p.card&&!p.menu&&!p.c.paused,'turning it sideways carries on');
});
test('turning the phone never starts the fight behind a menu',()=>{
 const p=phone();p.turn(true);p.$('rotateMenu').onclick();p.turn(false);a.ok(p.menu&&p.c.paused);p.c.setPause(false);a.equal(p.c.paused,false);
 p.turn(true);p.$('rotateMenu').onclick();p.c.showScreen('settings');p.turn(false);a.ok(p.c.paused,'Options is open');
 const q=phone();q.c.setPause(true);q.turn(true);a.ok(q.menu&&!q.card,'a menu that was already open stays usable');q.turn(false);a.ok(q.menu&&q.c.paused);
});
test('online the menu opens upright as well, and the match is never held up for the others',()=>{
 const p=phone('client');p.turn(true);a.ok(p.card);a.equal(p.c.paused,false);p.$('rotateMenu').onclick();a.ok(p.menu&&!p.card);a.equal(p.c.paused,false);p.c.setPause(false);a.ok(p.card);
});
test('the button is a real one, big enough for a thumb, and nothing asks a mouse to turn round',()=>{
 a.match(page,/<div id="rotate"[\s\S]*?<button id="rotateMenu" class="btn" type="button">Pause menu<\/button><\/div><\/div>/);
 a.ok(+page.match(/\.rot-card \.btn\{min-height:(\d+)px/)[1]>=44);
 const p=phone();p.c.INPUT='kbm';p.turn(true);a.ok(!p.card&&!p.c.paused);
});
