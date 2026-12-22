'use strict';
// The words name you as "you", and name the controls that are in your hands.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.CK_SIM_ROOT||path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r','');
const page=read('index.html'),cut=(from,to='\n}\n')=>{const at=page.indexOf(from);assert.ok(at>=0,from);return page.slice(at,page.indexOf(to,at)+to.length);};

test('a bounty on you says "you" in the middle of the sentence, and still names everyone else',()=>{
 const says=name=>{
  let banner;const who={name,human:name==='You'?1:0,score:3,deaths:0};
  const c={G:{ents:[who]},MAYHEM:{bounty:{title:'BOUNTY!',dur:9}},CKWarnings:{mayhemKind:()=>''},TOM:'',alive:()=>true,isMine:e=>e.name==='You',tip(){},say(){},pick:a=>a[0],feed(){},logEv(){},showBanner:b=>{banner=b}};
  vm.runInNewContext(cut('const nm=','\n')+cut('function startMayhem(')+";startMayhem('bounty')",c);return banner.sub;
 };
 assert.equal(says('You'),'Three points to whoever bonks you');assert.equal(says('Lady Bug'),'Three points to whoever bonks Lady Bug');
});
test('Bonk of the Match says "you" as well',()=>{
 const B=require(path.join(root,'game/bonk-replay.js')),line=victim=>B.judge({t:10,by:'Ann',victim,byHuman:false,victimHuman:victim==='You',src:'sword',power:300,left:90}).line;
 assert.equal(line('You'),'Ann on you');assert.equal(line('Bob'),'Ann on Bob');
});
test('no notice or tidings puts a capital You inside a sentence',()=>{
 const loose=[...page.matchAll(/[a-z,] \$\{(?:[abe]|who|al\[0\]|owner)\.name\}/g)].map(m=>page.slice(m.index-40,m.index+20));
 assert.deepEqual(loose,[]);
});

test('the last tab on the Films screen has a word short enough for a phone',()=>{
 const first=read('game/cinema.js').match(/select\.add\(new Option\('([^']+)',''\)\)/)[1];
 assert.ok(first.length<=7,first);assert.match(page,/id="cinemaScene" aria-label="All films and story scenes"/);
});

// The Faction Front screen, with a stand-in for the thumb buttons.
const kit=fs.readFileSync(path.join(__dirname,'mass-battle-private-ui.test.cjs'),'utf8').replaceAll('\r',''),from=kit.indexOf('function harness(');
const THUMBS="globalThis.CKThumbPad={create:(d,h,o)=>{let on=false;return {wake(v){if(on===v)return;on=v;o.onWake?.(v)},get active(){return on},show(){},reset(){},label(){},ready(){},move:()=>({x:0,y:0}),down:()=>false}}};\n";
const front=(device,role='vanguard')=>{
 const h=new Function('source','Core','assert','vm','require',kit.slice(from,kit.indexOf('\n}\n',from)+3)+'return harness;')(THUMBS+read('game/mass-battle-ui.js'),require('../game/mass-battle.js'),assert,vm,require)(undefined,true,{device:()=>device});
 const roleSelect=h.nodes.find(n=>n.attributes['aria-label']==='Role')||h.nodes.find(n=>n.tagName==='SELECT'&&/Vanguard/.test(n.textContent)),shell=h.nodes.find(n=>n.className==='ck-battle');
 h.setup.querySelectorAll=()=>[];
 return {...h,shell,line:()=>h.nodes.find(n=>/ \u00b7 {2}\d+s {2}\u00b7 /.test(n.text||'')).text,
  menu(){h.api.qa.startPractice({mode:'ctf',teamSize:4,role});h.api.qa.readInput();h.button('Menu').onclick();return h.modal.textContent;},
  shown:()=>{const seen=n=>n.hidden?'':(n.text||'')+n.children.map(seen).join(' ');return seen(h.setup);}};
};
const pad=(...down)=>({index:0,id:'p',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:down.includes(i)}))});
test('the role line names the button you would press',()=>{
 assert.match(front('touch').line(),/^Bash button /);assert.match(front('kbm').line(),/^Q /);assert.match(front('pad').line(),/^Y /);
});
test('it changes when you pick up something else',()=>{
 const h=front('touch');h.pads.push(pad());h.api.qa.readInput();h.api.qa.readInput();assert.match(h.line(),/^Bash button /,'a controller on the sofa says nothing');
 h.pads[0]=pad(13);h.api.qa.readInput();assert.match(h.line(),/^Y /);
 h.shell.listeners.pointerdown({pointerType:'mouse'});assert.match(h.line(),/^Q /);
});
test('the Battle menu lists what is in your hands and nothing else',()=>{
 const touch=front('touch').menu();assert.match(touch,/Left thumb moves and aims\. Right thumb: Swing, Dash, Block and Bash\./);assert.doesNotMatch(touch,/Keyboard|Q ability|Y ability|RB|LB/);assert.match(touch,/bots? · Touch/);
 assert.match(front('touch','support').menu(),/Block and Heal\./);
 const keys=front('kbm').menu();assert.match(keys,/Q ability/);assert.doesNotMatch(keys,/Y ability|thumb/);
 const h=front('pad');h.pads.push(pad());const text=h.menu();assert.match(text,/Y ability/);assert.doesNotMatch(text,/Q ability|thumb/);
});
test('Controls & tactics explains the thumbs on a phone and the keys and pad elsewhere',()=>{
 const touch=front('touch').shown();assert.match(touch,/Left thumb moves and aims/);assert.doesNotMatch(touch,/Gamepad|Keyboard & mouse|gamepad is required|Esc opens/);
 const keys=front('kbm').shown();assert.match(keys,/Keyboard & mouse/);assert.match(keys,/Gamepad/);assert.doesNotMatch(keys,/Left thumb|gamepad is required/);
});

const Cup=require('../game/cup.js');
test('playing the Cup alone you are You at the table, as you are in the arena',()=>{
 const entrants=({seats=1,role=null,sofa=null,name=''}={})=>{
  const c={NET:{role,players:[{}]},SEATS:sofa,cfg:{players:seats},CUP:null,cupRules:null,crypto:{randomUUID:()=>'x'},CKCup:Cup,missingDevices:()=>[],firstFightFinish(){},prepareArenaSeats(){},lobbyMsg(){},runCupRound(){},localName:n=>n===1?name:''};
  vm.runInNewContext(cut('function localSeatNumbers(','\n')+cut('function startCup(')+';startCup(true)',c);return Array.from(c.CUP.players,p=>p.name);
 };
 assert.deepEqual(entrants(),['You']);assert.deepEqual(entrants({name:'Mabel'}),['Mabel'],'a name you chose stays');
 assert.deepEqual(entrants({seats:2}),['Player 1','Player 2']);assert.deepEqual(entrants({role:'host'}),['Player 1'],'friends online need to know which one');
 assert.deepEqual(entrants({seats:2,sofa:[{},{}]}),['Player 1','Player 2']);
});
test('and the Cup talks to you properly',()=>{
 const made=[];class El{constructor(t){this.tag=t;this.kids=[];this.dataset={};this.style={};this.classList={toggle(){},add(){}};made.push(this);}append(...k){this.kids.push(...k)}replaceChildren(...k){this.kids=k}setAttribute(){}get text(){return (this.textContent||'')+this.kids.map(k=>k.text||'').join(' ');}focus(){}contains(){return false}querySelector(){return null}querySelectorAll(){return []}getContext(){return null}}
 const document={createElement:t=>new El(t),activeElement:null},window={},host=new El('main');
 vm.runInNewContext(read('game/cup-ui.js'),{window,document,CKCup:Cup,console,queueMicrotask(){},requestAnimationFrame(){}});
 const ui=window.CKCupUI.mount({root:host,localKeys:()=>['local:1'],isHost:()=>true,onLeave(){},onReady(){},onNext(){},onExit(){},onReplay(){},mapName:m=>m,mapThumb:()=>new El('img')});
 const lead=name=>{const s=Cup.create('c',[{key:'local:1',name,seat:1},{key:'local:2',name:'Bob',seat:2}]);const out=[];
  for(const r of ['a','b','c']){s.roundId=r;s.matchId=r;Cup.finish(s,r,[{key:'local:1',score:9,deaths:0,lives:3},{key:'local:2',score:1,deaths:0,lives:3}]);ui.render?ui.render(s):ui.show(s);out.push(made.filter(e=>e.className==='cupLead').at(-1).textContent);if(s.status==='between'){Cup.ready(s,'local:1',0);Cup.ready(s,'local:2',0);Cup.advance(s);}}
  return out;};
 const mine=lead('You'),theirs=lead('Mabel');
 assert.match(mine[0],/^You lead with 2 points\.$/);assert.equal(mine[2],'You take the trophy.');assert.match(theirs[0],/^Mabel leads with /);assert.equal(theirs[2],'Mabel takes the trophy.');
});

test('the story tells you which button to press, as it is written on the button',()=>{
 const line=read('game/campaign-ui.js').match(/s\.complete\?('Scene complete[^:]+):/)[1],say=endLabel=>new Function('endLabel','return '+line)(endLabel);
 assert.equal(say('Help the cooks'),'Scene complete. Press “Help the cooks” when you are ready.');
});
test('leaving practice talks about your match settings, not couch seats',()=>{
 const note=cut('id="practiceResult"','practiceLeave');assert.match(note,/match settings and players are just as you left them/);assert.doesNotMatch(note,/preserved|couch seats/);
});
