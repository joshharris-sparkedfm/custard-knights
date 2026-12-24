/* Faction front: isolated presentation/input layer for CKMassBattle and its server. */
(function(root){
 'use strict';

 const ROLES={vanguard:['Vanguard','Sword and shield. Lead the push; your ability bashes enemies in front of you.'],ranger:['Ranger','Hold Swing to fire arrows. Tap Swing during a dash to draw your blade on landing. Power shot fires a stronger arrow.'],engineer:['Engineer','Throw a bomb or repair your castle with your ability. Block + Swing bats an enemy bomb away. The fuse keeps burning.'],support:['Support','Stay with your squad. Your ability heals nearby allies; your sword still matters.']};
 const MODES={brawl:['Faction brawl','Fight as one army. Defeats and holding the central square score for your faction. Stay together and protect your support.'],ctf:['Capture the flag','Steal the enemy flag and carry it home. Your own flag must be home to score. First to 7 wins.'],siege:['Castle siege','Hold the centre for 12 seconds to launch a giant pie at their keep. Engineers spend stores to repair the keep. Ring the bell to restock. In 50v50 the charge drops to 8s after minute four.']};
 const DIFFICULTIES={easy:['Easy','Slower reactions and forgiving aim. Learn your role and find your footing.'],medium:['Medium','Balanced reactions, aim and teamwork. A fair fight for most knights.'],hard:['Hard','Faster decisions, sharper aim and stronger coordination. Protect each other.'],steve:['STEVE (insane)','Relentless decisions, sharp aim and coordinated pressure. No extra health or damage, and no faster movement or cooldowns.']};
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 // Consume each snapshot id once, even when local sound is already busy.
 // The nearest decisive contact takes priority over incidental crowd hits.
 function chooseEffect(snap,me,heard,last){
  let best=null,rank=Infinity;
  for(const e of snap.effects||[]){
   if(heard.has(e.id))continue;
   heard.add(e.id);
   const distance=Math.hypot(e.x-me.x,e.y-me.y);
   if(distance>=650&&e.kind!=='capture')continue;
   const decisive=distance<=124&&(e.kind==='guardBreak'||e.kind==='parry'||e.kind==='riposte'||e.kind==='volley');
   if(!decisive&&snap.elapsed-last<=.075)continue;
   const key=distance-(decisive?150:0);
   if(key<rank){rank=key;best={e,distance};}
  }
  if(heard.size>512){
   heard.clear();
   for(const e of snap.effects||[])heard.add(e.id);
  }
  return best;
 }
 function connect(options){
  options=options||{};const doc=options.document||document,host=doc.body,Core=root.CKMassBattle;
  let TEAM={custardia:Core.houses.custardia,rice:Core.houses.rice},houseInput,rivalInput;
  function factions(a,b){
   const pair=Core.matchup(a,b);
   TEAM={custardia:Core.houses[pair[0]],rice:Core.houses[pair[1]]};
  }
  if(!Core)throw new Error('CKMassBattle must load before CKMassBattleUI.connect');
  function el(tag,text,cls){const n=doc.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
  const shell=el('section',null,'ck-battle');shell.hidden=true;shell.setAttribute('aria-label','Faction Front');host.appendChild(shell);
  const controls=root.CKControls,blade=controls.swordInput();
  let binds=controls.battleBindings(options.controls?.()||controls.fresh());
  const keyGuide=el('span'),padGuide=el('p',null,'ck-battle-help');
  // The words name what is in your hands: the keys, a controller or the buttons on the glass.
  const thumbSkill={vanguard:'Bash',ranger:'Shot',engineer:'Bomb',support:'Heal'};
  const menuKeys=el('p',null,'ck-battle-help'),touchNotes=el('div'),deskNotes=el('div');
  let hand='keys',briefing=()=>{};
  function using(kind){
   if(kind!=='touch')thumbs?.wake(false);
   if(hand===kind)return;
   hand=kind;briefing();sayKeys();
  }
  shell.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')using('keys');},true);
  function sayKeys(){
   const role=localPlayer()?.role||roleSelect.value;
   menuKeys.textContent=(hand==='touch'?'Left thumb moves and aims. Right thumb: Swing, Dash, Block and '+thumbSkill[role]:hand==='pad'?binds.padHelp:binds.keyboardHelp)
    +(role==='ranger'?'. Hold Swing to keep firing arrows.':'. Hold Swing and release after recovery for a heavy.');
   touchNotes.hidden=hand!=='touch';deskNotes.hidden=hand==='touch';
  }
  function describeBindings(){
   binds=controls.battleBindings(options.controls?.()||controls.fresh());
   keyGuide.textContent=controls.describe(binds.kb)+' · '+controls.label(binds.skill)+' ability. Aim and swing with the mouse. Right click to block. ';
   padGuide.textContent='Left stick or D-pad to move · right stick to aim · '+binds.padHelp+'. Hold Swing to keep firing arrows as a Ranger. With a sword, release after recovery for a heavy strike.';
   canvas.setAttribute('aria-label','Faction battle. '+keyGuide.textContent+'Escape opens the battle menu.');
   controlHelp.dataset.device='';guide(false);
  }
  const canvas=el('canvas',null,'ck-battle-canvas');canvas.tabIndex=0;shell.appendChild(canvas);const ctx=canvas.getContext('2d');
  const hud=el('div',null,'ck-battle-hud'),controllerStatus=el('span','Keyboard + mouse','ck-battle-controller'),score=el('div',null,'ck-battle-score'),tools=el('div',null,'ck-battle-tools');hud.append(controllerStatus,score,tools);shell.appendChild(hud);
  const objective=el('div',null,'ck-battle-objective'),bottom=el('div',null,'ck-battle-bottom'),vitals=el('div',null,'ck-battle-vitals'),controlHelp=el('div',binds.keyboardHelp,'ck-battle-help');bottom.append(vitals,controlHelp);shell.append(objective,bottom);
  const setup=el('div',null,'ck-battle-setup'),sheet=el('div',null,'ck-battle-sheet');setup.appendChild(sheet);shell.appendChild(setup);
  const modal=el('div',null,'ck-battle-modal');modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');shell.appendChild(modal);
  const pauseBanner=el('div',null,'ck-battle-ranked-pause');pauseBanner.hidden=true;pauseBanner.setAttribute('role','status');pauseBanner.setAttribute('aria-live','polite');shell.appendChild(pauseBanner);
  let captureMode=false;let opened=false,state=null,snap=null,localId='local',socket=null,epoch=0,seq=0,online=false,connected=false,raf=0,last=0,acc=0,sendClock=Core.inputClock(30),hudAt=0,lastPacket=0,disconnected='',modalKind='',returnFocus=null,endedShown=false;
  let viewW=1280,viewH=720,dpr=1,camera={x:1600,y:900},aim={x:1,y:0},pointer={x:0,y:0,active:false},keys=new Set(),mouseAttack=false,mouseGuard=false,padPrev=[],padNavAt=0,lastPlayer=null;
  let calm; // One question to the browser about motion, not one a frame.
  let aimSource='move',pointerSerial=0,seenPointerSerial=0,padAimX=0,padAimY=0,padAimActive=false,padIndex=null,inputSuspended=false;const blockedPadButtons=new Set();
  let modeSelect,sizeSelect,roleSelect,difficultySelect,nameInput,urlInput,roomInput,playlistSelect,accessInput,cancelBtn,playlistHelp,modeText,roleText,status,startBtn,onlineBtn,roomName='';
  let connectionPhase='idle',connectionTimer=0,queueTimer=0,queuePacketAt=0,ranked=false,playerProfile=null,profileNotice='',ratingResult=null,ratingBox=null,activeMode='',activeTeamSize=0,leaderboardLoaded=false;
  let serverLeaderboard=[],leaderboardBox=null,lateRecords=false;
  let reconnectConfig=null,canReconnect=false,rankedPause=null,pauseSummary=null;
  let productRound=null,productAttempt=null;
  const mountKeys=()=>options.rideBindings?.()||{key:'KeyR',button:10,help:'R or left stick click'};
  const rideHelp=el('span');
  const career=root.CKCareer,saveKey='ck.front.honours.1',record=el('div',null,'ck-battle-help');
  let honours,award,stored=true;
  if(career){
   loadHonours();
  }
  // Read again before a battle is added, because another tab may have won one.
  function loadHonours(){try{honours=career.read(JSON.parse(root.localStorage.getItem(saveKey)))}catch{honours=career.read();stored=false}}
  function displayHonours(house=houseInput?.value){
   if(!honours)return;
   const badge=career.badge(honours),banner=career.banner(honours,house);
   const task=banner?(banner.next?banner.won.length+'/3 pennants · Next reward · '+banner.next:banner.title):badge.task;
   record.style.setProperty('--rank',badge.trim);
   record.style.setProperty('--progress',(badge.progress*100)+'%');
   record.replaceChildren(el('strong',badge.name+' · '+honours.xp+' XP · '+honours.wins+(honours.wins===1?' win':' wins')+(stored?'':' · Session only')),
    el('div',badge.goal+' · '+honours.seals.length+'/3 seals'),el('div',task));
  }
  function houseStandards(slot,house){
   if(!career)return;
   const banner=career.banner(honours,house);
   if(!banner)return;
   slot.replaceChildren();
   slot.dataset.house=house;
   const note=Core.houses[house].name+' · '+banner.won.length+'/3 pennants. '+banner.goal+(banner.next?' · Next reward · '+banner.next:' · Honour guard unlocked');
   slot.setAttribute('role','img');slot.setAttribute('aria-label',note);slot.title=note;
   for(const mode of Object.keys(MODES)){
    const ribbon=el('span');ribbon.dataset.piece=mode;
    ribbon.dataset.earned=String(banner.won.includes(mode));slot.appendChild(ribbon);
   }
  }
  function earnHonours(me){
   if(career&&stored)loadHonours();
   award=career?.finish(honours,productRound,snap,me,TEAM[me.team]?.id);
   if(!award)return;
   honours=award.data;
   try{root.localStorage.setItem(saveKey,JSON.stringify(honours));stored=true}catch{stored=false}
   displayHonours();
  }
  const report=(name,fields)=>{try{options.onProductEvent?.(name,fields);}catch(_){}};
  const productToken=()=>{try{return root.crypto.randomUUID();}catch(_){return 'local-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}};
  function finishProductJoin(name,reason){if(!productAttempt)return;const attempt=productAttempt;productAttempt=null;report(name,{...attempt,...(reason?{reason}:{})});}
  function startProductRound(){const me=localPlayer();if(!me||me.bot||!snap||snap.status!=='playing')return;if(productRound&&!productRound.complete)return;award=null;productRound={roundId:productToken(),format:'faction',mode:snap.mode,difficulty:snap.difficulty||'medium',humanCount:snap.players.filter(p=>!p.bot).length,botCount:snap.players.filter(p=>p.bot).length,online,joinedLate:!!(online&&snap.elapsed>1)};report('round_started',{...productRound});}
  function productAction(cmd,pad){if(!productRound||productRound.complete||productRound.action||!snap||snap.status!=='playing'||!localPlayer()?.alive)return;const action=cmd.attack||cmd.heavy?'attack':cmd.dash?'dash':cmd.guard?'block':cmd.ability?'interact':Math.hypot(cmd.moveX||0,cmd.moveY||0)>.18?'move':null;if(!action)return;productRound.action=true;const padUsed=pad&&(Math.hypot(pad.axes[0]||0,pad.axes[1]||0)>.18||[0,1,2,6,7].some(i=>pad.buttons[i]?.pressed));report('first_meaningful_action',{roundId:productRound.roundId,format:'faction',action,input:padUsed?'gamepad':'keyboard'});}
  function finishProductRound(){if(!productRound||productRound.complete)return;const me=localPlayer();if(!me)return;productRound.complete=true;earnHonours(me);const {action,complete,...fields}=productRound;report('round_completed',{...fields,result:snap.winner==='draw'?'draw':snap.winner===me.team?'win':'loss'});}
  const mapCanvas=el('canvas'),mini=el('canvas'),shadows=el('canvas'),radar=el('canvas');let mapKey='';
  const fieldReady=root.CKRenderer.watch([canvas,mapCanvas,mini],()=>{mapKey=''});
  function button(text,fn,primary){const b=el('button',text,primary?'ck-primary':'');b.type='button';b.onclick=fn;return b;}
  function field(label,n){const l=el('label',label);l.appendChild(n);return l;}
  function select(items,value){const s=el('select');for(const [v,label] of items){const o=el('option',label);o.value=v;s.appendChild(o);}s.value=value;return s;}
  // The answer to Join appears under Join, and on the screen.
  function setStatus(s,error){const home=statusHome();if(home&&status.parentElement!==home)home.appendChild(status);status.textContent=s;status.classList.toggle('ck-battle-danger',!!error);if(s&&opened&&!setup.hidden)status.scrollIntoView?.({block:'nearest'});}
  let inspectKit=()=>{},showPreview=()=>{},chooseHouse=()=>{},resetDrawers=()=>{},showFriends=()=>{},statusHome=()=>null;
  const pieceSteps=new WeakMap();
  function buildSetup(){
   sheet.replaceChildren();
   const heading=el('header',null,'ck-front-heading'),kicker=el('div',null,'ck-front-brand');
   kicker.append(el('div','THE GREAT PUDDING WAR','ck-battle-eyebrow'),el('h1','Faction Front'));
   heading.appendChild(kicker);sheet.appendChild(heading);
   if(career){record.className='ck-front-record';heading.appendChild(record);displayHonours()}
   const notes=el('details',null,'ck-front-notes');
   notes.appendChild(el('summary','Controls & tactics'));
   const grid=el('div',null,'ck-battle-grid'),left=el('div',null,'ck-battle-card'),right=el('div',null,'ck-battle-card');grid.append(left,right);
   const fields=el('div',null,'ck-battle-fields');modeSelect=select(Object.entries(MODES).map(([v,a])=>[v,a[0]]),'ctf');sizeSelect=select([['4','4 vs 4 · skirmish'],['20','20 vs 20 · warband'],['50','50 vs 50 · grand battle']],'20');roleSelect=select(Object.entries(ROLES).map(([v,a])=>[v,a[0]]),'vanguard');difficultySelect=select(Object.entries(DIFFICULTIES).map(([value,description])=>[value,description[0]]),'medium');fields.append(field('Battle mode',modeSelect),field('Army size',sizeSelect),field('Your role',roleSelect),field('Bot difficulty',difficultySelect));const choices=Object.values(Core.houses).map(h=>[h.id,h.name]);
   houseInput=select(choices,'custardia');rivalInput=select(choices,'rice');
   function syncHouses(){
    const [a,b]=Core.matchup(houseInput.value,rivalInput.value);
    for(const opt of rivalInput.options||[])opt.disabled=opt.value===a;
    rivalInput.value=b;
   }
   houseInput.onchange=syncHouses;syncHouses();
   fields.append(field('Your faction',houseInput),field('Rival faction',rivalInput));
   left.appendChild(fields);const difficultyHelp=el('p',null,'ck-battle-help');difficultyHelp.setAttribute('aria-live','polite');difficultySelect.onchange=()=>difficultyHelp.textContent=DIFFICULTIES[difficultySelect.value][1]+' Difficulty changes bot decisions, not player rankings.';difficultySelect.onchange();
   modeText=el('p',null,'ck-battle-mode');roleText=el('p',null,'ck-battle-role');modeSelect.onchange=()=>modeText.textContent=MODES[modeSelect.value][1];roleSelect.onchange=()=>roleText.textContent=ROLES[roleSelect.value][1];modeSelect.onchange();roleSelect.onchange();
   nameInput=el('input');nameInput.value='Knight';nameInput.maxLength=24;nameInput.autocomplete='off';const nameField=field('Knight name',nameInput);nameField.className='ck-front-name';startBtn=button('Play with bots',startLocal,true);const actions=el('div',null,'ck-battle-actions');actions.append(startBtn,button('Back to main menu',close));
   const match=el('div',null,'ck-front-pair'),home=el('span'),away=el('span');
   match.append(home,el('i','VS'),away);right.appendChild(match);
   const preview=el('canvas',null,'ck-field-preview'),title=el('h2'),tip=el('p',null,'ck-field-tip');
   preview.width=800;preview.height=450;preview.getContext('2d',{willReadFrequently:true});
   const view=el('div',null,'ck-front-map');
   const caption=el('div',null,'ck-front-caption');
   const armies=el('span');caption.append(title,armies);
   view.appendChild(preview);right.append(view,caption,modeText);
   // Keep the network and local launcher reading one set of form values.
   // Each visible group has one Tab stop. Arrows change the highlighted piece.
   const racks=[],rolePieces=[],kit={vanguard:'Bash enemies in front of you.',
    ranger:'Power shot. Hold Swing for regular arrows.',
    engineer:'Bomb. Stand by your keep to repair it too.',
    support:'Heal yourself and nearby allies.'};
   const matchOrders={
    brawl:'Hold the central square. Every knockout adds to your score.',
    ctf:'Bring their flag to your stand. Recover your own flag to score.',
    siege:'Hold the centre for 12 seconds to launch a pie at their keep.'
   };
   function rack(key,caption,selectInput,options){
    const row=el('div',null,'ck-muster'),group=el('div',null,'ck-muster-options');
    row.dataset.pick=key;
    group.setAttribute('role','radiogroup');group.setAttribute('aria-label',caption);
    if(key!=='mode')row.appendChild(el('span',caption,'ck-muster-label'));
    row.appendChild(group);
    const pieces=options.map(([id,text,description])=>{
     const piece=button(text,()=>{
      if(piece.disabled)return;
      if(selectInput===rivalInput&&id===houseInput.value){
       const next=rivalInput.value;rivalInput.value=id;houseInput.value=next;
       houseInput.dispatchEvent(new Event('change',{bubbles:true}));
      }else if(selectInput===houseInput&&id===rivalInput.value)rivalInput.value=houseInput.value;
      selectInput.value=id;selectInput.dispatchEvent(new Event('change',{bubbles:true}));
     });
     piece.dataset.piece=id;piece.setAttribute('role','radio');
     if(key==='mode'&&career){
      const caption=el('span',text,'ck-mode-name'),note=el('small');
      caption.appendChild(note);piece.replaceChildren(caption);
      modeNotes.set(id,{piece,note,text});
     }
     if(description){piece.title=description;piece.setAttribute('aria-label',description)}
     if(key==='role')rolePieces.push(piece);
     group.appendChild(piece);return piece;
    });
    function sync(){
     for(const p of pieces){
      const checked=p.dataset.piece===selectInput.value;
      if(selectInput===rivalInput){
       const swap=p.dataset.piece===houseInput.value;
       const other=Core.houses[p.dataset.piece];
       p.dataset.swap=String(swap);
       p.textContent=swap?'Swap':other.short;
       p.title=swap?'Swap sides with '+Core.houses[rivalInput.value].name:other.name;
       p.setAttribute('aria-label',p.title);
      }
      p.tabIndex=checked?0:-1;
      p.setAttribute('aria-checked',String(checked));
     }
    }
    for(const p of pieces){
     const step=dir=>{
      const usable=pieces.filter(item=>!item.disabled);
      const next=usable[(usable.indexOf(p)+dir+usable.length)%usable.length];
      next.click();next.focus();
     };
     pieceSteps.set(p,step);
     p.addEventListener('keydown',e=>{
      const dir={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];
      if(!dir||e.altKey||e.ctrlKey||e.metaKey)return;
      e.preventDefault();step(dir);
     });
    }
    racks.push(sync);
    selectInput.addEventListener('change',sync);sync();
    return row;
   }
   const muster=el('div',null,'ck-muster-kit');
   const banners=Object.values(Core.houses).map(h=>[h.id,h.short,h.name]);
   const modeNotes=new Map();
   const campaigns=rack('mode','Battle mode',modeSelect,Object.entries(MODES).map(([id,a])=>[id,a[0]]));
   const supplies=el('div',null,'ck-muster-orders');
   const tactic=el('span',null,'ck-muster-tactic');
   const skirmish=rack('size','Army size',sizeSelect,[['4','4 v 4'],['20','20 v 20'],['50','50 v 50']]);
   const bots=rack('bots','Bot skill',difficultySelect,[['easy','Easy'],['medium','Medium'],['hard','Hard'],['steve','Insane','Steve · Insane difficulty']]);
   const formation=rack('role','Your role',roleSelect,Object.entries(ROLES).map(([id,r])=>[id,r[0]]));
   // Use the local outfit path shared with battle. Only the selected
   // knight turns, then the four canvases hold their final poses at rest.
   let party=[],fitting='',began=0,lastPose=0,refreshAll=true;
   const stance={vanguard:1.23,ranger:2.29,engineer:-.64,support:3.79};
   // A single draw on a newly mounted canvas produced blank cards in
   // the Windows compositor despite reading back intact pixels. Publish
   // each miniature as an image and reuse one staging surface.
   let studio;
   function plate(){
    studio=el('canvas');studio.width=studio.height=240;
    studio.addEventListener('contextrestored',()=>{fitting='';});
   }
   const portraits=rolePieces.map(piece=>{
    const role=piece.dataset.piece,hero=el('img'),life=el('small',Core.roles[role].hp+' HP');
    hero.alt='';hero.hidden=true;hero.draggable=false;
    piece.replaceChildren(hero,el('span',ROLES[role][0]),life);
    piece.title=ROLES[role][1];
    return {role,hero,piece};
   });
   function tokens(){
    fitting='';began=null;party=[];
    for(const {hero,piece} of portraits){
     hero.hidden=true;piece.classList.toggle('ck-fitted',false);
    }
   }
   function paintKit(now){
    const rig=root.CKArmour,house=houseInput.value,role=roleSelect.value,key=house+'/'+role;
    if(!rig?.prepare||!options.makeActor||doc.hidden)return;
    if(key!==fitting){
     refreshAll=!fitting||!fitting.startsWith(house+'/')||began!==null||portraits.some(({hero})=>hero.hidden);
     fitting=key;began=now;lastPose=-Infinity;
     party=portraits.map(({role},i)=>options.makeActor({role,id:'tailor-'+i,local:true,house,team:'custardia',teamColor:Core.houses[house].color,x:0,y:0,vx:0,vy:0,guarding:role==='vanguard',angle:stance[role],elapsed:0,alive:true}));
    }
    if(began===null||now-lastPose<78)return;
    lastPose=now;
    const still=(typeof options.reducedFlash==='function'?options.reducedFlash():options.reducedFlash)||root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const turn=still?1:Math.min(1,(now-began)/1430);
    const chosen=party.find(e=>e.regimentRole===role);
    chosen.face=stance[role]+(turn===1?0:Math.PI*(1-Math.cos(turn*Math.PI)));
    const cast=refreshAll?party:[chosen];
    const staged=rig.prepare(cast,turn===1?0:turn,true,{motion:false,mounted:()=>'',winner:()=>false});
    for(const [i,{hero,piece}] of portraits.entries()){
     if(staged&&!cast.includes(party[i]))continue;
     const c=studio.getContext('2d',{willReadFrequently:true});
     c.setTransform(1,0,0,1,120,180);c.clearRect(-120,-180,240,240);
     hero.hidden=!staged||!rig.draw(c,party[i],59,false);
     if(!hero.hidden){
      const frame=studio.toDataURL();
      if(frame==='data:,')throw new Error('Portrait unavailable');
      hero.src=frame;
     }
     piece.classList.toggle('ck-fitted',!hero.hidden);
    }
    refreshAll=false;
    if(turn===1||!staged)began=null;
   };
   muster.append(rack('house','Your house',houseInput,banners),rack('rival','Rival',rivalInput,banners),
    formation,roleText,skirmish,bots);
   fields.hidden=true;
   left.append(muster,nameField,actions);
   // Tab order follows the heading, battle type, kit, launch and drawers.
   sheet.append(campaigns,grid);
   const standards=el('div',null,'ck-standards');
   if(career)heading.appendChild(standards);
   const supplyNote=el('span','Hold the bell for 4s to heal allies and rally a flank.');
   supplies.append(tactic,supplyNote);right.appendChild(supplies);
   modeText.setAttribute('aria-live','polite');
   roleText.setAttribute('aria-live','polite');
   function updateBrief(){
    for(const sync of racks)sync();
    displayHonours();
    houseStandards(standards,houseInput.value);
    const banner=career?.banner(honours,houseInput.value);
    if(banner)for(const [id,{piece,note,text}] of modeNotes){
     const won=banner.won.includes(id),first=!honours.seals.includes(id);
     piece.dataset.pennant=won?'won':'open';
     note.textContent=won?'Pennant won':first?'New seal +25 XP':'Win for pennant';
     const goal=won?'Pennant won':('Win for '+banner.next);
     piece.title=goal+(first?' · Complete for a seal and 25 bonus XP':'');
     piece.setAttribute('aria-label',text+' · '+piece.title);
    }
    const m=modeSelect.value;
    const role=roleSelect.value;
    roleText.textContent=(hand==='touch'?thumbSkill[role]+' button':controls.label(hand==='pad'?binds.pad.shout[0]:binds.skill))+'  ·  '+Core.roles[role].cooldown+'s  ·  '+(role==='engineer'&&m!=='siege'?'Bomb a group of enemies.':kit[role]);
    modeText.textContent=matchOrders[m];
    tactic.textContent=m==='ctf'?'Escort the carrier to reduce incoming damage by 25%.':m==='siege'?'Engineers can repair a damaged keep.':'Paved lanes give your knights an 8% speed boost.';
    if(m==='siege'&&sizeSelect.value==='50')tactic.textContent='After four minutes the launch takes just 8 seconds.';
   }
   for(const input of [roleSelect,sizeSelect])input.addEventListener('change',updateBrief);
   updateBrief();briefing=updateBrief;
   function showSize(){armies.textContent=sizeSelect.value+' vs '+sizeSelect.value;}
   sizeSelect.addEventListener('change',showSize);showSize();
   let paintMap;
   function chart(){
    if(!paintMap||!opened||setup.hidden||!root.CKTournamentArt)return;
    paintMap(()=>{
     if(!preview.getContext('2d')?.drawImage)return;
     root.CKFactionArt.overview(preview,modeSelect.value,[houseInput.value,rivalInput.value]);
    });
   }
   function refreshPreview(){
    const m=modeSelect.value,f=Core.fields[m];showSize();updateBrief();
    for(const [tag,key] of [[home,houseInput.value],[away,rivalInput.value]]){
     const h=Core.houses[key];if(!h)continue;
     tag.dataset.house=key;tag.textContent=h.name;
    }
    view.dataset.mode=m;
    title.textContent=f.name;tip.textContent=f.tip+' Hold the supper bell alone or with allies for 4s. Heal the team by 18, recharge dashes faster and send a squad along the lit lane for 12s.'+(m==='ctf'?' Nearby escorts cut flag carrier damage by 25%.':'');
    preview.setAttribute('aria-label',f.name+' map');
    chart();
   }
   showPreview=()=>{
    // A failed miniature must never stop the input and network loop.
    // Limit retries to the cards and keep the token fallback for this visit.
    view.replaceChildren(preview);
    paintMap=root.CKRenderer.frameGuard('front-map',()=>{
     preview.width=800;
     requestAnimationFrame(()=>{if(opened&&!setup.hidden)chart();});
    },()=>view.replaceChildren()); // Keep the baked CSS field beneath the canvas.
    const cards=root.CKRenderer.frameGuard('front-kit',()=>{tokens();plate();},tokens);
    fitting='';studio=null;
    inspectKit=now=>cards(()=>{if(!studio)plate();paintKit(now);});
    refreshPreview();
    requestAnimationFrame(()=>{if(opened&&!setup.hidden)refreshPreview();});
   };
   chooseHouse=dx=>{
    const n=houseInput.options.length;
    houseInput.selectedIndex=(houseInput.selectedIndex+n+dx)%n;
    houseInput.dispatchEvent(new Event('change',{bubbles:true}));
   };
   preview.addEventListener('contextrestored',chart);
   for(const selector of [modeSelect,houseInput,rivalInput])selector.addEventListener('change',refreshPreview);
   for(const sheet of [root.CKFactionArt.eaves,root.CKFactionArt.mantle,root.CKFactionArt.district,...Object.values(root.CKFactionArt.previews||{})])
    if(sheet&&!sheet.complete)sheet.addEventListener('load',refreshPreview,{once:true});
   if(root.CKTournamentArt?.court){
    if(root.CKTournamentArt.court.naturalWidth)refreshPreview();
    else root.CKTournamentArt.court.addEventListener('load',refreshPreview,{once:true});
   }
   const extra=el('div',null,'ck-front-drawers');sheet.appendChild(extra);
   // What works today comes first. The battle server is for whoever runs one.
   const friends=el('details',null,'ck-battle-friends');friends.appendChild(el('summary','Play with friends'));
   const share=button('Share a Quick Brawl',()=>{close();options.onFriends();});
   if(options.onFriends)friends.append(share,el('p','Up to 4 of you on one screen, or 8 online with a room code.','ck-battle-help'));
   friends.append(el('p','Battles this big have no room codes yet. One of you has to run a battle server and give the others its address.','ck-battle-help'));
   const details=el('details',null,'ck-battle-online');friends.appendChild(details);details.appendChild(el('summary','I have a battle server address'));details.appendChild(el('p','Hosts choose both factions. Existing rooms and ranked play assign teams. Private ladder matches require full human teams and a host account.','ck-battle-help'));details.append(el('p','Practice results stay in this battle. Private ladder ratings belong to your host’s server and account, with separate records for each mode and army size.','ck-battle-help'));urlInput=el('input');urlInput.type='url';urlInput.value=options.serverUrl||'';urlInput.placeholder='wss://';urlInput.spellcheck=false;urlInput.setAttribute('aria-label','Battle server WebSocket address');roomInput=el('input');roomInput.placeholder='Leave blank to find a battle';roomInput.maxLength=40;roomInput.autocomplete='off';
   playlistSelect=select([['casual','Casual with bots'],['ranked','Private test ladder (human only)']],'casual');playlistSelect.setAttribute('aria-label','Online playlist');accessInput=el('input');accessInput.type='password';accessInput.setAttribute('aria-label','Player access key');accessInput.autocomplete='off';accessInput.spellcheck=false;accessInput.maxLength=512;accessInput.placeholder='Supplied privately by your host';accessInput.setAttribute('aria-describedby','ck-battle-access-help');const accessHelp=el('p','Your host supplies this optional key privately. A key is required for the private test ladder. It stays in memory until you leave Faction Front; never put it in an address, room code or invite.','ck-battle-help');accessHelp.id='ck-battle-access-help';playlistHelp=el('p',null,'ck-battle-help');playlistHelp.setAttribute('aria-live','polite');
   details.append(el('p','Use the same battle server as your friends. Large online battles still require network and player load testing.','ck-battle-help'),field('Server address',urlInput),field('Online playlist',playlistSelect),playlistHelp,field('Player access key (optional)',accessInput),accessHelp,field('Room code (optional)',roomInput));onlineBtn=button('Join online battle',startOnline);cancelBtn=button('Cancel search',cancelOnline);cancelBtn.hidden=true;const onlineActions=el('div',null,'ck-battle-actions');onlineActions.append(onlineBtn,cancelBtn);details.appendChild(onlineActions);extra.append(friends,notes);
   resetDrawers=()=>{friends.open=false;details.open=false;notes.open=false;};
   showFriends=()=>{friends.open=true;share.focus();};
   statusHome=()=>friends.open&&details.open?details:sheet;
   for(const [panel,other] of [[friends,notes],[notes,friends]]){
    panel.addEventListener('toggle',()=>{
     if(!panel.open)return;
     other.open=false;
     if(!setup.hidden&&opened)panel.scrollIntoView?.({block:'nearest'});
    });
   }
   playlistSelect.onchange=()=>{if(connectionPhase!=='idle'&&!setup.hidden)cancelOnline();clearRanking();const ladder=playlistSelect.value==='ranked';roomInput.disabled=ladder;playlistHelp.textContent=ladder?'Host-issued accounts only. Wait for full human teams; no room codes or bot fill. These are private test ratings, not Steam or public rankings.':'Join anonymously or use your host-issued key. Empty seats are filled by bots; casual games do not change ratings.';onlineBtn.textContent=ladder?'Find private ladder match':'Join online battle';};playlistSelect.onchange();
   for(const control of [modeSelect,sizeSelect,urlInput,accessInput])control.addEventListener('change',()=>{if(connectionPhase!=='idle'&&!setup.hidden)cancelOnline();clearRanking();});
   const movement=el('p',null,'ck-battle-help');movement.appendChild(keyGuide);
   movement.appendChild(rideHelp);
   touchNotes.append(el('h3','Touch'),el('p','Left thumb moves and aims. Right thumb has Swing, Dash, Block and your ability: Bash for a Vanguard, Shot for a Ranger, Bomb for an Engineer and Heal for a Support. Hold Swing to keep firing arrows as a Ranger. With a sword, release after recovery for a heavy strike. You respawn after defeat.','ck-battle-help'));
   deskNotes.append(el('p','In setup, press LB or RB to switch your faction. Use the D-pad to move through the options, A to confirm and B to go back.','ck-battle-help'),el('h3','Keyboard & mouse'),movement,el('h3','Gamepad'),padGuide,el('p','Tab opens the scoreboard. Esc opens the battle menu. You respawn after defeat.','ck-battle-help'));
   notes.append(tip,difficultyHelp,touchNotes,deskNotes);
   status=el('p','','ck-battle-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');sheet.appendChild(status);
  }
  tools.append(button('Scoreboard',()=>showModal('score')),button('Menu',()=>showModal('pause')));buildSetup();
  function resetPointer(){pendingTaps.delete('Mouse0');pendingTaps.delete('Mouse2');mouseAttack=false;mouseGuard=false;pointer.active=false;if(aimSource==='mouse')aimSource='move';}
  // Hold short presses only until the next local step or network send.
  // On a phone the same battle is played with a stick and four buttons.
  const thumbs=root.CKThumbPad?.create(doc,shell,{buttons:{atk:'Swing',dash:'Dash',block:'Block',skill:'Bash'},onTap:k=>pendingTaps.add('Thumb:'+k),onWake:on=>{if(on)using('touch');}});
  if(root.matchMedia?.('(pointer:coarse)').matches)thumbs?.wake(true);
  const pendingTaps=new Set(),held=code=>keys.has(code)||pendingTaps.has(code);
  // If controller access is denied, follow the normal disconnect path.
  // Keep the getter, call and enumeration inside the same guard as in Quick Brawl.
  function gamepads(){
   try{return Array.from(root.navigator?.getGamepads?.()||[]);}
   catch{return [];}
  }
  function resetInput(){
   thumbs?.reset();blade.reset();pendingTaps.clear();keys.clear();resetPointer();
   const me=!online&&state?.players.find(p=>p.humanId===localId);
   if(me){
    me.buffer=me.dashBuffer=me.heavyBuffer=me.charge=0;
    me._skillAfter=null;
   }
   const p=gamepads().find(p=>p&&p.index===padIndex);
   for(let i=0;i<16;i++)if(p?.buttons[i]?.pressed)blockedPadButtons.add(i);
  }
  function visibilityChanged(){if(doc.hidden)awaitRest=true;resetInput();}
  function loseFocus(){inputSuspended=true;awaitRest=true;resetInput();}function regainFocus(){inputSuspended=false;}
  function clearRanking(){lateRecords=false;ranked=false;playerProfile=null;profileNotice='';ratingResult=null;serverLeaderboard=[];leaderboardLoaded=false;ratingBox=null;leaderboardBox=null;reconnectConfig=null;canReconnect=false;rankedPause=null;pauseSummary=null;pauseBanner.hidden=true;}
  function clearConnectionTimers(){clearTimeout(connectionTimer);clearInterval(queueTimer);connectionTimer=queueTimer=0;}
  function disconnect(deliberate=true){finishProductJoin('join_failed','cancelled');epoch++;clearConnectionTimers();connectionPhase='idle';if(deliberate){reconnectConfig=null;canReconnect=false;}rankedPause=null;pauseBanner.hidden=true;if(cancelBtn)cancelBtn.hidden=true;if(onlineBtn)onlineBtn.disabled=false;if(socket){const old=socket;socket=null;old.onopen=old.onmessage=old.onclose=old.onerror=null;try{if(deliberate&&old.readyState===1)old.send(JSON.stringify({type:'leave'}));}catch(_){}try{old.close();}catch(_){}}connected=false;}
  function transmit(packet){
   if(socket?.readyState!==1)return false;
   try{socket.send(JSON.stringify(packet));return true;}
   catch(_){connectionLost('Could not send to the battle server. Check your connection and try again.',true);return false;}
  }
  function connectionLost(message,recoverable){
   // A terminal snapshot remains the result even if the host closes
   // before our next frame. Keep any confirmed rating and scoreboard.
   if(online&&snap?.status==='finished'&&connectionPhase==='battle'){
    disconnect();resetInput();renderRating();renderLeaderboard();return;
   }
   finishProductJoin('join_failed','network');const retry=!!(recoverable&&ranked&&reconnectConfig&&snap&&snap.status==='playing');disconnect(!recoverable);canReconnect=retry;setStatus(message,true);if(setup.hidden){disconnected=message;resetInput();showModal('connection');}}
  function renderRankedPause(){let message='';if(rankedPause&&ranked&&connected){if(rankedPause.paused){const seconds=Math.max(0,Math.ceil((rankedPause.until-performance.now())/1000));message=`Private ladder paused · ${rankedPause.missing} player${rankedPause.missing===1?'':'s'} reconnecting · ${seconds}s grace remaining. The match resumes when everyone returns; an expired grace period forfeits the match.`;}else if(performance.now()<rankedPause.until)message='All players returned. Private ladder battle resumed.';}if(!message&&waitingForField())message='Waiting for the battlefield to catch up…';
   if(pauseBanner.textContent!==message)pauseBanner.textContent=message;pauseBanner.hidden=!message;if(pauseSummary){pauseSummary.textContent=message;pauseSummary.hidden=!message;}}
  function cancelOnline(){disconnect();online=false;state=snap=null;clearRanking();setStatus('Online search cancelled.');onlineBtn.focus();}
  function open(from){if(opened)return;padRemoved=awaitRest=false;padNote=null;describeBindings();const holding=options.device?.()||(thumbs?.active?'touch':'keys');if(holding==='touch')thumbs?.wake(true);using(holding==='touch'||holding==='pad'?holding:'keys');sayKeys();rideHelp.textContent=mountKeys().help+' to ride or dismount.';returnFocus=doc.activeElement;const pad=gamepads().find(p=>p&&p.connected&&p.mapping==='standard');padIndex=pad?pad.index:null;padId=pad?.id||'';padPrev=pad?pad.buttons.map(b=>!!b?.pressed):[];opened=true;shell.hidden=false;setup.hidden=false;hud.hidden=bottom.hidden=objective.hidden=true;modal.hidden=true;options.onEnter&&options.onEnter();resize();last=0;raf=requestAnimationFrame(frame);resetDrawers();setStatus('');showPreview();startBtn.focus({preventScroll:true});setup.scrollTop=0;if(from==='friends')showFriends();}
  function close(){accessInput.value='';if(!opened)return;opened=false;disconnect();clearRanking();cancelAnimationFrame(raf);releaseField();resetInput();state=snap=null;shell.hidden=true;modal.hidden=true;modalKind='';options.onExit&&options.onExit();if(returnFocus&&returnFocus.isConnected)returnFocus.focus();}
  function releaseField(){
   ceremony=null;root.CKFactionArt.leave?.();mapKey='';
   // A full terrain canvas alone holds 22 MiB. Return its backing store
   // alongside the decoded image when leaving or returning to setup.
   radarKey='';for(const surface of [canvas,mapCanvas,mini,shadows,radar]){
    if(surface.width>1)surface.width=1;
    if(surface.height>1)surface.height=1;
   }
  }
  let skillKey=null;
  function guide(pad,charged=false,touch=false){
   const role=localPlayer()?.role||roleSelect.value;
   const full=charged&&localPlayer()?.charge>=Core.combat.fullDraw;
   const key=full?'full':charged?'charged':(touch?'touch':pad?'pad':'keys')+role;
   if(controlHelp.dataset.device===key)return;
   controlHelp.dataset.device=key;skillKey=null;
   if(charged){controlHelp.textContent=full?'Full reach · Release Swing':'Release Swing for a heavy strike';return;}
   const profile=pad?binds.pad:binds.kb;
   const shortcut=action=>controls.label(profile[action][0]).replace(/^(Left|Right) Shift$/,'Shift');
   // The arena has a button for this one. The Front does not, so say it before anybody goes looking. Thumbs can read their own buttons.
   const big=role==='ranger'?[]:[['Hold '+(touch?'Swing':shortcut('atk')),'Big swing']],skill=[pad?shortcut('shout'):controls.label(binds.skill),skills[role]||'Ability'];
   const entries=touch?big:[[shortcut('atk'),'Swing'],...big,[shortcut('dash'),'Dash'],[shortcut('block'),'Block'],skill];
   controlHelp.replaceChildren(...entries.map(([key,name],i)=>{
    const item=el('span'),cap=el('kbd',key);
    if(entries[i]===skill){skillKey=cap;cap.className='ck-ability-key';}
    item.append(cap,el('span',name));return item;
   }));
  }
  let guideUntil=0,preferPad=false;
  function enterBattle(){
   resize();root.CKFactionArt.landscape?.(snap.mode||modeSelect.value);
   ceremony=null;guideUntil=performance.now()+4000;preferPad=hand==='pad';guide(preferPad);controlHelp.hidden=false;
   const mode=snap.mode||modeSelect.value;
   options.onMusic?.(mode==='siege'?'siege':mode==='ctf'?'mills':houseCue(localPlayer()?.team,false));
   hits?.reset();captureMode=false;setup.hidden=true;hud.hidden=bottom.hidden=objective.hidden=false;modal.hidden=true;modalKind='';endedShown=false;whistle=0;heraldSeen=null;disconnected='';mapKey='';acc=0;lastPlayer=null;drawCache.clear();heardEffects.clear();effectSoundAt=-1;const me=localPlayer();if(me){camera={x:me.x,y:me.y};aim={x:Math.cos(me.angle||0),y:Math.sin(me.angle||0)};}aimSource='move';padAimActive=false;resetInput();canvas.focus();if(me&&!me.bot){finishProductJoin('join_succeeded');startProductRound();}else finishProductJoin('join_failed','invalid');}
  function selectedVisor(){const profile=options.profile?options.profile():null;return profile&&(profile.visor==='open'||profile.kit&&profile.kit.visor==='open')?'open':'closed';}
  function startLocal(){disconnect();factions(houseInput.value,rivalInput.value);clearRanking();productRound=null;online=false;localId='local';try{state=Core.create({mode:modeSelect.value,teamSize:+sizeSelect.value,seed:Date.now()>>>0,difficulty:difficultySelect.value});const joined=Core.join(state,{id:localId,name:nameInput.value.trim()||'Knight',role:roleSelect.value,visor:selectedVisor()});if(joined&&joined.ok===false)throw new Error(joined.error||'Could not join the battle.');snap=Core.snapshot(state);enterBattle();}catch(e){setStatus('Could not start: '+e.message,true);}}
  function startOnline(recover){
   const recovery=recover===true&&canReconnect?reconnectConfig:null;if(recover===true&&!recovery)return;
   const wantsRanked=!!recovery||playlistSelect.value==='ranked',accessToken=recovery?recovery.accessToken:accessInput.value.trim();if(wantsRanked&&!accessToken){accessInput.focus();setStatus('The private test ladder requires a player access key from your host.',true);return;}
   if(!recovery&&!urlInput.value.trim()){urlInput.focus();setStatus('Ask whoever runs the battle server for its address, and put it in the first box.',true);return;}
   let address;try{address=new URL(recovery?recovery.address:urlInput.value.trim());if(!['ws:','wss:'].includes(address.protocol)||address.username||address.password||address.search||address.hash)throw Error();if(root.location&&root.location.protocol==='https:'&&address.protocol!=='wss:')throw Error('secure');if(accessToken&&address.protocol!=='wss:'&&!['localhost','127.0.0.1','[::1]'].includes(address.hostname))throw Error('key');}catch(e){setStatus(e.message==='secure'?'This secure page needs a wss:// battle server.':e.message==='key'?'Protect your player key: use wss:// for a remote battle server. ws:// is allowed only on this computer.':'Enter a ws:// or wss:// battle server address without passwords, query parameters or fragments.',true);return;}
   if(recovery)disconnect(false);else{disconnect();clearRanking();productRound=null;state=snap=null;localId='';activeMode=modeSelect.value;activeTeamSize=+sizeSelect.value;}online=true;decoder=root.CKMassBattleWire?root.CKMassBattleWire.createDecoder():null;resyncRequested=false;lastResync=-Infinity;wireActive=false;networkStats.full=networkStats.delta=networkStats.resync=0;const attempt=epoch;connectionPhase='connecting';onlineBtn.disabled=true;cancelBtn.hidden=!!recovery;setStatus(recovery?'Reconnecting to your reserved battle…':'Connecting to battle server…');
   productAttempt={attemptId:productToken(),format:'faction',mode:activeMode,online:true,reconnect:!!recovery};report('join_attempt',{...productAttempt});
   // Scoped to this socket so late frames cannot dress the next room.
   let looks=new Map(),riders=new Set();
   const joinPacket=recovery?{...recovery.join,accessToken,resumeRoom:recovery.room}:{type:'join',ranked:wantsRanked,house:houseInput.value,rival:rivalInput.value,difficulty:difficultySelect.value,...(accessToken?{accessToken}:{}),...(decoder?{wire:1}:{}),...(!wantsRanked&&roomInput.value.trim()?{room:roomInput.value.trim()}:{}),mode:activeMode,teamSize:activeTeamSize,name:nameInput.value.trim()||'Knight',role:roleSelect.value,visor:selectedVisor(),look:root.CKMassBattleWire?.packLook?.(options.profile?.())};
   if(wantsRanked&&!recovery){const join={...joinPacket};delete join.accessToken;reconnectConfig={address:address.href,accessToken,join,room:''};}
   if(recovery){disconnected='Reconnecting to your reserved battle…';showModal('connection');}
   try{socket=new WebSocket(address.href);}catch(e){connectionLost('Could not connect to the battle server.',!!recovery);return;}
   const ws=socket;const fail=(message,recoverable=false)=>connectionLost(message,recoverable);
   connectionTimer=setTimeout(()=>{if(attempt===epoch)fail('The server did not respond. Check the address and that the server is running.',!!recovery);},12000);
   ws.onopen=()=>{if(attempt!==epoch)return;transmit(joinPacket);delete joinPacket.accessToken;};
   ws.onmessage=event=>{if(attempt!==epoch)return;let data;try{data=JSON.parse(event.data);}catch(_){return;}
    if(!data||typeof data!=='object')return;
    if(data.type==='queue'){if(recovery){fail('Your previous battle is no longer available to reconnect. Choose another battle.');return;}if(!wantsRanked||data.ranked!==true||!['connecting','queued'].includes(connectionPhase)||data.mode!==activeMode||data.teamSize!==activeTeamSize)return;clearTimeout(connectionTimer);connectionPhase='queued';queuePacketAt=performance.now();cancelBtn.textContent='Cancel search';const waiting=Math.max(0,Number(data.waiting)||0),required=Math.max(2,Number(data.required)||activeTeamSize*2);setStatus(`Private test ladder · ${waiting} / ${required} players ready · ${MODES[activeMode][0]} · ${activeTeamSize} vs ${activeTeamSize}. Waiting for full human teams…`);if(!queueTimer)queueTimer=setInterval(()=>{if(attempt!==epoch)return;if(performance.now()-queuePacketAt>20000){fail('The ladder queue stopped responding. Try joining again.');return;}if(ws.readyState===1)transmit({type:'ping'});},5000);}
    else if(data.type==='pong'){if(connectionPhase==='queued')queuePacketAt=performance.now();}
    else if(data.type==='welcome'){if(!['connecting','queued'].includes(connectionPhase))return;factions(data.houses?.[0],data.houses?.[1]);if(data.protocol!==1){fail('This server uses a different battle protocol. Update the game and server together.');return;}if(wantsRanked&&data.ranked!==true){fail('This server did not confirm a private ladder match. Ask your host to enable the private test ladder.');return;}if(recovery&&(data.room!==recovery.room||(data.sessionId||data.playerId)!==localId)){fail('The server could not restore your reserved battle. Choose another battle.');return;}clearConnectionTimers();connectionPhase='welcome';connected=true;sendClock.reset(performance.now());ranked=data.ranked===true;playerProfile=ranked&&data.profile?data.profile:null;localId=data.sessionId||data.playerId;roomName=data.room||'';if(ranked&&reconnectConfig)reconnectConfig.room=roomName;lastPacket=performance.now();setStatus('Connected. Waiting for the battlefield…');connectionTimer=setTimeout(()=>{if(attempt===epoch&&connectionPhase==='welcome')fail('The server did not send a battlefield. Try joining again.',!!recovery);},12000);}
    else if(data.type==='snapshot'||data.type==='delta'){
     if(!['welcome','battle'].includes(connectionPhase)||snap?.status==='finished')return;let incoming=null;try{incoming=decoder?decoder.apply(data):data.type==='snapshot'?data.state:null;}catch(_){}if(!incoming&&data.type==='delta'){wireActive=!!decoder&&data.wire===1;requestSnapshot(performance.now());return;}if(!validSnapshot(incoming)){fail('The server sent an incompatible battlefield. Update the game and server together.');return;}if(data.type==='snapshot'){
      wireActive=!!decoder&&data.wire===1;networkStats.full++;
     }else networkStats.delta++;
     if(resyncRequested||performance.now()-lastPacket>900)drawCache.clear();
     if(data.riders!==undefined)riders=new Set(Array.isArray(data.riders)&&data.riders.length<=100?data.riders.filter(id=>typeof id==='string'&&id.length<=128):[]);
     if(data.looks!==undefined)looks=root.CKMassBattleWire?.readLooks?.(data.looks)||new Map();
     for(const player of incoming.players){
      const kit=player.bot?null:looks.get(player.humanId);
      if(!player.bot&&riders.has(player.humanId))player.riding=true;
      else if(Object.hasOwn(player,'riding'))delete player.riding;
      if(kit)player.appearance=kit;
      else if(Object.hasOwn(player,'appearance'))delete player.appearance;
     }
     if(incoming.status==='finished')service=Core.readService(incoming,data.service);
     resyncRequested=false;snap=incoming;
     if(snap.status==='finished'){rankedPause=null;renderRankedPause();}lastPacket=performance.now();if(!pauseBanner.hidden&&!rankedPause)renderRankedPause();if(connectionPhase==='welcome'){connectionPhase='battle';canReconnect=false;clearConnectionTimers();onlineBtn.disabled=false;cancelBtn.hidden=true;enterBattle();}}
    else if(data.type==='ranked_pause'){if(!ranked||data.room!==roomName||snap&&snap.status==='finished'||!['welcome','battle'].includes(connectionPhase)||typeof data.paused!=='boolean')return;rankedPause={paused:data.paused,missing:Math.max(1,Number(data.missingCount)||1),until:performance.now()+(data.paused?Math.max(0,Number(data.remainingSeconds)||0)*1000:4000)};resetInput();renderRankedPause();}
    else if(data.type==='rating'){if(!ranked||data.ranked!==true||(Object.hasOwn(data,'room')&&data.room!==roomName)||!['welcome','battle'].includes(connectionPhase))return;ratingResult=data;playerProfile=data.profile||(data.eligible===true?null:playerProfile);profileNotice='';renderRating();if(socket&&socket.readyState===1)requestLeaderboard();}
    else if(data.type==='error'){const message=data.message||data.error||'The server could not join this battle.';if(data.code==='RATING_UNAVAILABLE'||data.code==='RATING_PROFILE_UNAVAILABLE'){if(!ranked||(Object.hasOwn(data,'room')&&data.room!==roomName)||!['welcome','battle'].includes(connectionPhase))return;if(data.code==='RATING_PROFILE_UNAVAILABLE'){playerProfile=null;profileNotice=message;}else ratingResult={eligible:false,reason:message};renderRating();}else fail(message);}
    else if(data.type==='leaderboard'){if(!['welcome','battle'].includes(connectionPhase)||(data.ranked===true)!==ranked||(ranked&&(data.mode!==activeMode||data.teamSize!==activeTeamSize)))return;serverLeaderboard=Array.isArray(data.entries)?data.entries:[];leaderboardLoaded=true;renderLeaderboard();}
   };
   ws.onerror=()=>{if(attempt!==epoch)return;fail('Could not reach the server. Check the address, firewall and server status.',true);};
   ws.onclose=()=>{if(attempt!==epoch)return;fail('The connection to the battle server closed. Reconnect promptly if your private ladder match is still in progress.',true);};
  }
  function validSnapshot(s){const finite=(o,fields)=>o&&fields.every(k=>Number.isFinite(o[k]));return s&&s.version===1&&(s.difficulty===undefined||Object.hasOwn(DIFFICULTIES,s.difficulty))&&Object.hasOwn(MODES,s.mode)&&['playing','finished'].includes(s.status)&&finite(s.world,['width','height'])&&s.world.width>0&&s.world.width<=5000&&s.world.height>0&&s.world.height<=3000&&Array.isArray(s.players)&&s.players.length<=100&&s.players.every(p=>p&&Object.hasOwn(TEAM,p.team)&&Object.hasOwn(ROLES,p.role)&&finite(p,['x','y','angle','hp','maxHp'])&&p.maxHp>0)&&['flags','castles','projectiles','effects'].every(k=>Array.isArray(s[k])&&s[k].length<=256&&s[k].every(o=>finite(o,['x','y'])&&(!o.team||Object.hasOwn(TEAM,o.team))));}
  let decoder=null,resyncRequested=false,lastResync=-Infinity,wireActive=false;
  function requestSnapshot(now){
   if(!wireActive||socket?.readyState!==1||now-lastResync<1000)return;
   lastResync=now;resyncRequested=true;networkStats.resync++;
   transmit({type:'resync'});
  }
  function waitingForField(){
   return online&&connected&&connectionPhase==='battle'&&snap?.status==='playing'&&!rankedPause?.paused&&performance.now()-lastPacket>900;
  }
  const networkStats={full:0,delta:0,resync:0};const drawCache=new Map(),heardEffects=new Set();let effectSoundAt=-1;
  // What your own blows did, worked out on this screen alone. Without the file the battle plays as before.
  const hits=root.CKFrontHits?.create({Core,canvas:()=>el('canvas'),ko:root.CKHerald?.SPLATS});let drawnBack='';
  function profileText(profile){const matches=Number(profile.matches)||0;return `${Number(profile.rating)||0} rating${profile.provisional?' · provisional':''} · ${matches} ${matches===1?'match':'matches'} · ${Number(profile.wins)||0} W / ${Number(profile.losses)||0} L / ${Number(profile.draws)||0} D`;}
  function renderRating(){if(!ratingBox)return;
   if(modalKind==='result')ratingBox.replaceChildren(el('strong','Private ladder'));
   else ratingBox.replaceChildren(el('h3','Your private ladder record'),el('p',`${MODES[activeMode][0]} · ${activeTeamSize} vs ${activeTeamSize}`,'ck-battle-help'));
   if(playerProfile)ratingBox.appendChild(el('p',profileText(playerProfile),'ck-battle-profile'));else if(modalKind!=='result'||profileNotice)ratingBox.appendChild(el('p',profileNotice||(ratingResult&&ratingResult.eligible===true?'Your updated profile is temporarily unavailable. The saved rating result is shown below.':'Your host has not supplied a rating profile.'),'ck-battle-help'));if(ratingResult){const change=ratingResult.changes||ratingResult;if(ratingResult.eligible===true&&['before','after','delta'].every(k=>Number.isFinite(change[k])))ratingBox.appendChild(el('p',`Rating saved: ${change.before} → ${change.after} (${change.delta>=0?'+':''}${change.delta}).`,'ck-battle-notice'));else ratingBox.appendChild(el('p',`No rating awarded: ${({participant_left:'A player left before the match ended.',participant_disconnected:'A player disconnected before the match ended.',credential_revoked:'A player’s access key was revoked.',server_shutdown:'The host shut down before the match ended.',match_removed:'The match ended without a completed result.'}[ratingResult.reason]||ratingResult.reason||'This match was not eligible.')}`,'ck-battle-notice'));}else if(snap&&snap.status==='finished')ratingBox.appendChild(el('p',connected&&!disconnected?(lateRecords?'Rating unconfirmed · The host has not reported the result yet.':'Waiting for the server to confirm the rating result…'):'Rating result unconfirmed: the connection closed before confirmation.','ck-battle-help'));}
  function requestLeaderboard(){if(socket&&socket.readyState===1)transmit({type:'leaderboard',ranked,mode:activeMode,teamSize:activeTeamSize});}
  function renderLeaderboard(){if(!leaderboardBox)return;leaderboardBox.replaceChildren(el('h3',ranked?'Private test ladder':'Server session results · unranked'),el('p',ranked?`${MODES[activeMode][0]} · ${activeTeamSize} vs ${activeTeamSize} · Records on this host only. Provisional ratings need more completed matches.`:'Temporary server records, not a competitive ladder. Bot-filled matches count participation only.','ck-battle-help'));if(!leaderboardLoaded){leaderboardBox.appendChild(el('p',connected?(lateRecords?'The host has not returned these records yet.':'Loading server records…'):'Server records unavailable offline.','ck-battle-help'));return;}if(!serverLeaderboard.length){leaderboardBox.appendChild(el('p',ranked?'No completed private ladder matches in this playlist yet.':'No completed session results on this server yet.','ck-battle-help'));return;}for(const e of serverLeaderboard.slice(0,12))leaderboardBox.appendChild(el('p',ranked?`${e.name||'Knight'} · ${profileText(e)}`:`${e.name||'Knight'} · ${Number(e.matches)||0} matches · ${Number(e.wins)||0} all-human wins · ${Number(e.score)||0} score`,'ck-battle-help'));}
  function backToSetup(){releaseField();options.onMusic?.('custardia');disconnect();clearRanking();state=snap=null;setup.hidden=false;modal.hidden=true;modalKind='';hud.hidden=bottom.hidden=objective.hidden=true;resetInput();setStatus('');resetDrawers();showPreview();startBtn.focus({preventScroll:true});setup.scrollTop=0;}
  function localPlayer(){if(!snap)return null;return snap.players.find(p=>p.humanId===localId||p.id===localId)||null;}
  let ceremony=null;
  function salute(now){
   if(!ceremony||modal.hidden||modalKind!=='result'||!ceremony.canvas.isConnected)return;
   const quiet=typeof options.reducedFlash==='function'?options.reducedFlash():options.reducedFlash;
   const {canvas,cast,guard,pair}=ceremony;
   if(now-ceremony.last<50||quiet&&ceremony.last>0)return;
   const t=quiet?1.4:ceremony.start==null?0:(now-ceremony.start)/1000;
   const ease=x=>{const u=clamp(x,0,1);return u*u*(3-2*u)};
   for(const [i,e] of cast.entries()){
    if(pair){
     const delay=i?.18:0,turn=ease((t-.12)/.47);
     const bow=ease((t-.5-delay)/.56)*(1-ease((t-1.61-delay)/.74));
     e.face=Math.PI/2+(i?1:-1)*(.29+.43*turn+.036*Math.sin(2*t));
     e.bowRespect=e.honour?0:bow;
    }else e.face=1.44+(i===1?-.44:i===2?.44:0)+.13*Math.sin(t*1.5+i);
   }
   const rig=root.CKArmour,c=canvas.getContext('2d');
   if(!c||c.isContextLost?.()||!rig?.prepare(cast,t,true,{mounted:()=>'',winner:e=>e.honour}))return;
   if(!cast.every(e=>rig.has(e)))return;
   if(ceremony.start==null)ceremony.start=now;
   c.clearRect(0,0,720,540);
   for(let i=cast.length-1;i>=0;i--){
    const x=pair?(i?510:210):i===0?360:i===1?172:548;
    const y=pair?450:i===0?449:409;
    const r=pair?(cast[i].honour?78:72):i?58:guard?82:88;
    c.save();c.translate(x,y);
    const soft=c.createRadialGradient(0,0,1,0,0,r*1.78);
    soft.addColorStop(0,'#13091ee0');soft.addColorStop(1,'#190b2000');
    c.save();c.scale(1,.32);c.fillStyle=soft;c.fillRect(-2*r,-2*r,4*r,4*r);c.restore();
    c.translate(0,-r*.73);rig.draw(c,cast[i],r,false);c.restore();
   }
   ceremony.last=now;canvas.hidden=false;canvas.parentElement.classList.add('present');
  }
  let service=new Map();
  function showService(parent,player,limit){
   const d=service.get(player.id);
   if(!d)return;
   const items=[];
   function count(n,one,many){if(n)items.push(n+' '+(n===1?one:many));}
   if(d.repairs)items.push(d.repairs+' HP repaired');
   if(d.siege)items.push(d.siege+' siege damage');
   count(d.captures,'flag captured','flags captured');
   count(d.returns,'flag returned','flags returned');
   if(d.escort)items.push(d.escort+'s escorting');
   if(d.square)items.push(d.square+'s on the square');
   if(d.healing)items.push(d.healing+' HP healed');
   count(d.bells,'bell taken','bells taken');
   count(d.parries,'parry','parries');
   if(items.length)parent.appendChild(el('div',items.slice(0,limit).join('  ·  '),'ck-service'));
  }
  function trophy(card){
   const me=localPlayer(),winner=TEAM[snap.winner],own=TEAM[me?.team];
   card.dataset.result=winner?.id||'draw';
   const lead=el('div',null,'ck-triumph');
   const cast=el('div',null,'ck-triumph-crest');
   cast.dataset.house=winner?.id||'draw';
   ceremony=null;
   if(me&&own&&options.makeActor&&root.CKArmour){
    const won=me.team===snap.winner;
    const guard=won&&career?.banner(honours,own.id)?.won.length===3;
    const opponent=snap.players.filter(p=>p.team!==me.team&&TEAM[p.team])
      .sort((a,b)=>b.score-a.score||b.kills-a.kills)[0];
    const pair=!won&&!!opponent;
    const canvas=el('canvas');canvas.width=720;canvas.height=540;canvas.hidden=true;
    const members=pair?[me,opponent]:[me];
    if(guard)members.push(...snap.players.filter(p=>p!==me&&p.team===me.team).slice(0,2));
    const models=members.map((p,i)=>{
     const side=TEAM[p.team],honour=p.team===snap.winner&&(!won||i===0);
     const actor=options.makeActor({...p,local:p===me,teamColor:side.color,house:side.id,elapsed:0,
      vx:0,vy:0,angle:1.4,riding:false,dashing:false,guarding:false,charge:0,attack:null,stun:0,abilityCooldown:0});
     return {...actor,walk:0,fx:{},wpn:null,fired:null,hero:1,regimentBot:false,honour,ceremony:pair&&!honour};
    });
    const label=won?own.name+(guard?' with the honour guard':' victory salute'):
     winner?own.name+' bow to '+winner.name:own.name+' and '+TEAM[opponent?.team]?.name+' exchange bows';
    canvas.setAttribute('aria-label',label);
    canvas.addEventListener('contextrestored',()=>{
     if(ceremony?.canvas===canvas)ceremony.last=-Infinity;
    });
    cast.appendChild(canvas);
    const portrait=root.CKRenderer.frameGuard('front-salute',()=>{
     canvas.width=720;ceremony.last=-Infinity;
    },()=>{
     canvas.hidden=true;cast.classList.remove('present');ceremony=null;
    });
    ceremony={canvas,cast:models,guard,pair,start:null,last:-Infinity,portrait};
   }
   const notes=el('div'),line=el('div',(MODES[snap.mode]?.[0]||'Battle')+'   ·   '+(snap.players.length/2)+' v '+(snap.players.length/2),'ck-triumph-mode');
   notes.appendChild(line);
   const verdict=career?.verdict(snap,TEAM);
   if(verdict)notes.appendChild(el('div',verdict,'ck-verdict'));
   if(me&&own){
    const feats=el('strong','You · '+own.short+' · '+(me.kills||0)+' KO · '+(me.score||0)+(me.score===1?' point':' points'));
    const banners=el('div',null,'ck-standards');
    houseStandards(banners,own.id);
    notes.appendChild(feats);
    showService(notes,me,2);
    notes.appendChild(banners);
    if(career){
     const banner=career.banner(honours,own.id);
     const title=award?.honour?'Earned '+award.honour:banner.next?banner.won.length+'/3 house pennants':banner.title;
     notes.appendChild(el('div',title,'ck-triumph-goal'));
     if(award?.honour)notes.appendChild(el('div',banner.reward+' unlocked','ck-triumph-prize'));
     if(banner.next){
      const goal=banner.won.includes(snap.mode)?banner.nextMode:snap.mode;
      notes.appendChild(el('div','Win '+MODES[goal][0]+' for '+banner.next,'ck-triumph-next'));
     }
    }
   }
   lead.append(cast,notes);card.appendChild(lead);
  }
  // The final attack often lands on the first frame of the results.
  // Ignore those presses, including native Space repeats. A new input
  // after the salute can still activate the focused rematch directly.
  let saluteUntil=0;
  const saluting=()=>modalKind==='result'&&performance.now()<saluteUntil;
  function showModal(kind){if(!snap)return;
   saluteUntil=kind==='result'?performance.now()+700:0;
   resetInput();leaderboardBox=ratingBox=pauseSummary=null;modalKind=kind;modal.hidden=false;modal.replaceChildren();const card=el('div',null,'ck-battle-card');modal.appendChild(card);const finished=snap.status==='finished';const title=kind==='controller'?'Battle paused':kind==='score'?'Battle scoreboard':kind==='connection'?'Connection interrupted':finished?(snap.winner==='draw'?'An honourable draw':(TEAM[snap.winner]||{name:'The victors'}).name+' wins'):'Battle menu';card.appendChild(el('h2',title));modal.setAttribute('aria-label',title);
   if(finished&&!online)service=Core.readService(snap,Core.serviceRows(state));
   if(finished&&kind==='result')trophy(card);
   if(finished&&award)card.appendChild(el('p',award.line+(stored?'':' · Session only'),'ck-battle-help'));
   if(kind==='controller'){
    padNote=el('p','','ck-battle-notice');padNote.setAttribute('role','status');card.appendChild(padNote);
   }else if(kind==='connection')card.appendChild(el('p',disconnected||'Waiting for the server.','ck-battle-danger'));
   else if(finished){
    if(snap.finishReason==='forfeit')card.appendChild(el('p','The battle ended by forfeit because a player did not return before their reconnect grace expired. Their faction forfeited the match.'));
    else if(online&&kind!=='result')card.appendChild(el('p','The battle is complete. Start another to change role, mode or army size.'));
   }
   else card.appendChild(el('p',online?(ranked?'The private ladder pauses during reconnect grace and resumes when everyone returns.':'The online battle continues while this menu is open.'):'Bot practice is paused while this menu is open.','ck-battle-help'));
   let results;myRow=null;
   if(kind==='score'||finished){if(!finished||!ranked)card.appendChild(el('p',online?(ranked?'Private test ladder · the server confirms rating eligibility when the battle ends.':'This battle’s scores. Casual online play is unranked; no competitive rating is awarded.'):'Bot practice · these scores do not affect online rankings.','ck-battle-help'));const wrap=el('div',null,'ck-battle-table-wrap'),table=el('table',null,'ck-battle-table'),head=el('thead'),tr=el('tr');['Knight','Faction','Role','K / D','Score'].forEach(t=>tr.appendChild(el('th',t)));head.appendChild(tr);table.appendChild(head);const body=el('tbody');[...snap.players].sort((a,b)=>(b.score||0)-(a.score||0)).forEach((p,i)=>{const row=el('tr');row.dataset.local=String(p===localPlayer());if(p===localPlayer())myRow=row;const faction=TEAM[p.team]||TEAM.custardia;[`${i+1}.  ${p.bot?root.CKFrontNews?.called(p,faction.id)||p.name:p.name||p.id}${p.bot?' · bot':p===localPlayer()?' · you':' · player'}`,faction.icon+' '+faction.name,(ROLES[p.role]||[p.role])[0],`${p.kills||0} / ${p.deaths||0}`,String(p.score||0)].forEach(s=>row.appendChild(el('td',s)));
     if(finished)showService(row.firstElementChild,p);
     body.appendChild(row);
    });
    table.appendChild(body);wrap.appendChild(table);
    if(finished&&kind==='result'){
     results=el('details',null,'ck-result-table');
     results.append(el('summary',online?'Full scoreboard and server records':'Full scoreboard'),wrap);card.appendChild(results);
     results.addEventListener('toggle',showMyRow);
    }else card.appendChild(wrap);
   }
   if(online&&ranked){pauseSummary=el('p',null,'ck-battle-notice');pauseSummary.setAttribute('aria-live','polite');card.appendChild(pauseSummary);renderRankedPause();ratingBox=el('section',null,'ck-battle-rating');ratingBox.setAttribute('aria-live','polite');card.appendChild(ratingBox);renderRating();}
   if(online&&(kind==='score'||finished)){leaderboardBox=el('section',null,'ck-battle-ladder');(results||card).appendChild(leaderboardBox);renderLeaderboard();requestLeaderboard();}
   if(kind==='pause'||kind==='score')card.appendChild(el('p',sessionLine(),'ck-battle-help'));
   if(kind==='pause')card.append(el('p',MODES[snap.mode||modeSelect.value][1]),el('p','Hold the supper bell for 4 seconds. Your army heals, dashes recharge faster and a squad follows the lit road for 12 seconds.','ck-battle-help'),menuKeys);
   if(kind==='pause')sayKeys();
   const actions=el('div',null,'ck-battle-actions');if(kind==='connection'&&!finished&&canReconnect&&reconnectConfig){const retry=button('Reconnect to battle',()=>startOnline(true),true);retry.disabled=connectionPhase==='connecting'||connectionPhase==='welcome';actions.appendChild(retry);card.appendChild(el('p','Reconnect with your private key to reclaim your reserved knight before the host’s grace period expires.','ck-battle-help'));}if(!finished&&kind!=='connection')actions.appendChild(button('Resume battle',hideModal,true));if(finished&&!online&&kind==='result'){
    actions.appendChild(button('Play again',startLocal,true));
    const banner=career?.banner(honours,TEAM[localPlayer()?.team]?.id);
    if(banner?.nextMode&&banner.won.includes(snap.mode)){
     const next=banner.nextMode;
     const pursue=button('Play '+MODES[next][0],()=>{
      modeSelect.value=next;
      modeSelect.dispatchEvent(new Event('change',{bubbles:true}));
      startLocal();
     });
     pursue.dataset.nextMode=next;
     pursue.title='Win for '+banner.next;
     actions.appendChild(pursue);actions.className+=' ck-continue-front';
     actions.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
      if(moveResultFocus(event.key==='ArrowLeft'||event.key==='ArrowRight'))event.preventDefault();
     });
    }
   }
   if(kind==='result')actions.addEventListener('click',event=>{
    if(saluting()){event.preventDefault();event.stopImmediatePropagation();}
   },true);
   actions.append(button('Choose another battle',backToSetup),button('Back to main menu',close));card.appendChild(actions);Array.from(actions.children).find(b=>b.tagName==='BUTTON'&&!b.disabled).focus();
   showMyRow();
  }
  // Open the table at your own line, with a few rivals either side of it.
  let myRow=null;
  function scoreTable(){return modal.hidden||modalKind!=='score'?null:myRow?.closest?.('.ck-battle-table-wrap');}
  function showMyRow(){
   const box=myRow?.closest?.('.ck-battle-table-wrap');if(!box?.clientHeight)return;
   const row=myRow.getBoundingClientRect(),frame=box.getBoundingClientRect();
   box.scrollTop+=row.top-frame.top-(frame.height-row.height)/2;
  }
  function moveResultFocus(horizontal){
   if(modalKind!=='result')return false;
   const grid=doc.activeElement?.closest?.('.ck-continue-front');
   if(!grid)return false;
   const i=Array.from(grid.children).indexOf(doc.activeElement);
   if(i<0)return false;
   grid.children[i^(horizontal?1:2)].focus();
   return true;
  }
  function hideModal(){modal.hidden=true;modalKind='';resetInput();canvas.focus();}
  function focusedUI(){return !setup.hidden||!modal.hidden;}
  function uiControls(box){return Array.from(box.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary')).filter(n=>{const closed=n.closest('details:not([open])');return (!pieceSteps.has(n)||n.tabIndex===0)&&n.getClientRects().length&&(!closed||n.tagName==='SUMMARY'&&n.parentElement===closed&&!closed.parentElement.closest('details:not([open])'));});}
  let padRemoved=false,awaitRest=false,padNote=null,padId='';
  function padDeparted(event){
   // A replacement can reuse the same index before we poll again.
   if(opened&&event.gamepad.index===padIndex)padRemoved=true;
  }
  function readPad(now){
   const pads=gamepads().filter(p=>p&&p.connected&&p.mapping==='standard');
   let p=pads.find(p=>p.index===padIndex);
   // A missed disconnect event can leave the old index occupied by
   // another device. Treat a different model like a normal handover.
   if(!p||padRemoved||(p.id||'')!==padId){
    const lost=padIndex!==null;
    if(lost){
     for(const code of pendingTaps)if(code.startsWith('Pad'))pendingTaps.delete(code);
     blade.reset();awaitRest=true;
    }
    padRemoved=false;p=pads[0];padPrev=[];blockedPadButtons.clear();padAimActive=false;
    if(aimSource==='pad')aimSource='move';
    padIndex=p?p.index:null;padId=p?.id||'';
    // First connection at a menu can itself require a button press.
    // Don't treat that wake-up press as a rematch or a confirmation.
    if(p&&focusedUI())awaitRest=true;
    if(lost&&!online&&!focusedUI()&&snap?.status==='playing')showModal('controller');
   }
   const b=p?p.buttons.map(x=>!!x?.pressed):[];
   if(inputSuspended||doc.hidden){padPrev=b;awaitRest=true;return null;}
   if(p&&awaitRest){
    // Swapping pads must not dismiss a dialog, move focus, or fire an attack.
    padPrev=b;
    awaitRest=b.some(Boolean)||p.axes.slice(0,4).some(a=>Math.abs(a)>.18);
   }
   if(modalKind==='controller'&&padNote){
    label(padNote,!p?'Controller disconnected. Reconnect it or resume with the keyboard.':
     awaitRest?'Release the buttons and centre both sticks.':'Controller ready. Press A to select.');
   }
   label(controllerStatus,hand==='touch'?'Touch':!p?'Keyboard + mouse':awaitRest?'Release controller inputs':'Controller connected');
   if(!p||awaitRest)return null;
   if(focusedUI()){
    if(b.some((on,i)=>on&&!padPrev[i]))using('pad');
    if(!setup.hidden&&modal.hidden){
     const step=Number(b[5]&&!padPrev[5])-Number(b[4]&&!padPrev[4]);
     if(step)chooseHouse(step);
    }
    const tilt=p.axes[3]||0,table=scoreTable();if(table&&Math.abs(tilt)>.25)table.scrollTop+=tilt*14;
    const box=!modal.hidden?modal:setup;const elems=uiControls(box);let index=elems.indexOf(doc.activeElement);const dy=(b[13]?1:0)-(b[12]?1:0)||(Math.abs(p.axes[1])>.65?Math.sign(p.axes[1]):0),dx=(b[15]?1:0)-(b[14]?1:0)||(Math.abs(p.axes[0])>.65?Math.sign(p.axes[0]):0);if(now-padNavAt>190&&(dy||dx)){padNavAt=now;const focus=doc.activeElement;if(moveResultFocus(!!dx)){padPrev=b;return p;}else if(dx&&pieceSteps.has(focus))pieceSteps.get(focus)(dx);else if(dx&&focus&&focus.tagName==='SELECT'){let next=focus.selectedIndex;
     for(let tries=0;tries<focus.options.length;tries++){
      next=(next+dx+focus.options.length)%focus.options.length;
      if(!focus.options[next].disabled){focus.selectedIndex=next;break;}
     }
     focus.dispatchEvent(new Event('change'));}else if(elems.length){index=(index+(dy||dx)+elems.length)%elems.length;elems[index].focus();}}
    // Confirm may replace the result card with setup synchronously.
    // Never dispatch Back into the destination on the same sample.
    if(b[0]&&!padPrev[0]&&!saluting()&&doc.activeElement&&doc.activeElement!==canvas){
     const focus=doc.activeElement;
     if(focus.tagName==='SUMMARY')focus.parentElement.open=!focus.parentElement.open;
     else if(focus.tagName==='BUTTON')focus.click();
    }else if(b[1]&&!padPrev[1]){if(!setup.hidden)dismissSetup();else if(!modal.hidden&&modalKind!=='connection'&&snap.status!=='finished')hideModal();}}
   else if(b[9]&&!padPrev[9])showModal('pause');else if(!inputSuspended&&!doc.hidden&&!disconnected&&!rankedPause?.paused){
    // Poll at display rate and retain rising edges until a simulation or
    // network tick consumes them. Holding a button still works as usual.
    for(let i=0;i<b.length;i++){
     if(!b[i])blockedPadButtons.delete(i);
     else if(!padPrev[i]&&!blockedPadButtons.has(i))pendingTaps.add('Pad'+i);
    }
    const ride=mountKeys().button;if(ride!==null&&b[ride]&&!padPrev[ride]&&!blockedPadButtons.has(ride))options.toggleRide?.();}padPrev=b;return p;
  }
  function pointerPoint(){return {x:camera.x+(pointer.x-viewW/2)/zoom(),y:camera.y+(pointer.y-viewH/2)/zoom()};}
  function input(pad){const n0=Math.hypot(aim.x,aim.y)||1;thumbs?.show(!focusedUI()&&!inputSuspended&&!disconnected&&!rankedPause?.paused&&snap?.status==='playing');if(focusedUI()||inputSuspended||doc.hidden||disconnected||rankedPause&&rankedPause.paused)return {moveX:0,moveY:0,aimX:aim.x/n0,aimY:aim.y/n0};
   const dead=v=>Math.abs(v||0)>.18?v:0;const key=a=>binds.kb[a].some(held);let mx=+key('right')-key('left'),my=+key('down')-key('up');const keyboardMove=Math.hypot(mx,my)>.1,player=localPlayer(),right=pad?root.CKInputAim.stick(pad.axes[2],pad.axes[3]):null,padMoved=right&&(!padAimActive||Math.hypot((pad.axes[2]||0)-padAimX,(pad.axes[3]||0)-padAimY)>.015);
   if(pad&&Math.hypot(dead(pad.axes[0]),dead(pad.axes[1]))>.1){mx=dead(pad.axes[0]);my=dead(pad.axes[1]);}
   const pointerChanged=pointer.active&&pointerSerial!==seenPointerSerial;if(pointerChanged){aimSource='mouse';seenPointerSerial=pointerSerial;}
   else if(padMoved){aimSource='pad';pointer.active=false;}
   else if(aimSource==='pad'&&keyboardMove&&!right&&(!pad||Math.hypot(dead(pad.axes[0]),dead(pad.axes[1]))<.1))aimSource='move';
   if(aimSource==='pad'&&right)aim={x:right.x,y:right.y};
   else if(aimSource==='mouse'&&pointer.active&&player){const p=pointerPoint(),x=p.x-player.x,y=p.y-player.y;if(Math.hypot(x,y)>4)aim={x,y};}
   else if(aimSource==='move'&&Math.hypot(mx,my)>.1)aim={x:mx,y:my};
   padAimActive=!!right;if(padMoved||pointerChanged||aimSource==='pad'||!right){padAimX=pad?.axes[2]||0;padAimY=pad?.axes[3]||0;}const n=Math.hypot(aim.x,aim.y)||1;for(const i of blockedPadButtons)if(!pad?.buttons[i]?.pressed)blockedPadButtons.delete(i);const press=i=>!blockedPadButtons.has(i)&&(!!pad?.buttons[i]?.pressed||pendingTaps.has('Pad'+i));
   const action=a=>binds.pad[a].some(press);
   if(pad){
    const dx=+press(15)-press(14),dy=+press(13)-press(12);
    if(dx||dy){mx=dx;my=dy;if(aimSource==='move')aim={x:mx,y:my};}
   }
   const thumb=thumbs?.active?thumbs.move():null,tapped=k=>!!thumb&&(thumbs.down(k)||pendingTaps.has('Thumb:'+k));
   if(thumb&&Math.hypot(thumb.x,thumb.y)>0){mx=thumb.x;my=thumb.y;aimSource='move';aim={x:mx,y:my};}
   const len=Math.hypot(aim.x,aim.y)||1;
   // The last active device owns the prompt. An idle connected pad
   // must not mask the keyboard profile.
   const keyboardAction=keyboardMove||mouseAttack||mouseGuard||key('atk')||key('dash')||key('block')||held(binds.skill);
   const padAction=pad&&(Math.hypot(mx,my)>.18||padMoved||action('atk')||action('dash')||action('block')||action('shout'));
   if(thumbs?.active&&(keyboardAction||padAction))thumbs.wake(false);
   if(thumb&&player){thumbs.label('skill',thumbSkill[player.role]||'Skill');thumbs.ready('skill',!(player.abilityCooldown>0));thumbs.label('atk',hits&&blade.ready(player)?'Let go!':'Swing');}
   const oldPad=preferPad;
   if(!pad||keyboardAction||pointerChanged)preferPad=false;
   else if(padAction)preferPad=true;
   if(!thumbs?.active)using(preferPad?'pad':'keys');
   const now=performance.now();
   if(preferPad!==oldPad)guideUntil=now+3000;
   // Walking off to the fight does not mean you have read it. Using your hands does.
   else if((keyboardAction||padAction)&&(mouseAttack||mouseGuard||['atk','dash','block'].some(k=>key(k)||action(k))||held(binds.skill)||action('shout')))guideUntil=Math.min(guideUntil,now+1450);
   const canRelease=blade.ready(player),touch=!!thumbs?.active;
   guide(preferPad,canRelease&&!touch,touch);
   const hide=!player?.alive||(touch?player.role==='ranger'||now>guideUntil:!canRelease&&now>guideUntil);
   if(controlHelp.hidden!==hide)controlHelp.hidden=hide;
   return {moveX:mx,moveY:my,aimX:aim.x/len,aimY:aim.y/len,attack:mouseAttack||pendingTaps.has('Mouse0')||key('atk')||action('atk')||tapped('atk'),heavy:false,guard:mouseGuard||pendingTaps.has('Mouse2')||key('block')||action('block')||tapped('block'),dash:key('dash')||action('dash')||tapped('dash'),ability:held(binds.skill)||action('shout')||tapped('skill')};
  }
  function dismissSetup(){
   const drawer=Array.from(setup.querySelectorAll('details[open]')).pop();
   if(!drawer){close();return;}
   drawer.open=false;drawer.querySelector('summary')?.focus({preventScroll:true});setup.scrollTop=0;
  }
  function onKey(e){if(!opened)return;
   if(modalKind==='result'&&['Space','Enter','NumpadEnter'].includes(e.code)&&(saluting()||e.repeat)){
    if(e.type==='keyup')keys.delete(e.code);
    e.preventDefault();e.stopImmediatePropagation();return;
   }
   const typing=e.target&&['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName);if(e.type==='keyup'){keys.delete(e.code);return;}if(!typing)using('keys');if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!setup.hidden)dismissSetup();else if(modal.hidden)showModal('pause');else if(modalKind!=='connection'&&snap.status!=='finished')hideModal();return;}if(typing&&e.code!=='Tab')return;
   const table=scoreTable(),page={ArrowUp:-1,ArrowDown:1,PageUp:-7,PageDown:7}[e.code];
   if(table&&page){table.scrollTop+=page*44;e.preventDefault();e.stopImmediatePropagation();return;}
   if(!focusedUI()&&e.code===mountKeys().key&&!e.ctrlKey&&!e.metaKey&&!e.altKey){if(!e.repeat)options.toggleRide?.();e.preventDefault();return;}if(e.code==='Tab'&&setup.hidden&&modal.hidden){e.preventDefault();e.stopImmediatePropagation();showModal('score');return;}if(!focusedUI()&&!e.metaKey&&!e.altKey&&binds.codes.has(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&!inputSuspended&&!doc.hidden&&!disconnected)pendingTaps.add(e.code);keys.add(e.code);return;}if(e.code==='Tab'&&focusedUI()){const box=modal.hidden?setup:modal;const list=uiControls(box);const first=list[0],end=list[list.length-1];if(e.shiftKey&&doc.activeElement===first){e.preventDefault();end.focus();}else if(!e.shiftKey&&doc.activeElement===end){e.preventDefault();first.focus();}}}
  doc.addEventListener('keydown',onKey,true);doc.addEventListener('keyup',onKey,true);root.addEventListener('gamepaddisconnected',padDeparted);root.addEventListener('blur',loseFocus);root.addEventListener('focus',regainFocus);doc.addEventListener('visibilitychange',visibilityChanged);
  function pointerAim(e){if(focusedUI()||inputSuspended||e.pointerType==='touch')return;const r=canvas.getBoundingClientRect();pointer={x:(e.clientX-r.left)*viewW/r.width,y:(e.clientY-r.top)*viewH/r.height,active:true};pointerSerial++;}
  canvas.addEventListener('pointermove',pointerAim);canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;if(focusedUI()||inputSuspended||doc.hidden||disconnected||rankedPause?.paused)return;pointerAim(e);canvas.focus();if(e.button===0||e.button===2)pendingTaps.add('Mouse'+e.button);if(e.button===0)mouseAttack=true;if(e.button===2)mouseGuard=true;e.preventDefault();});const releaseMouse=e=>{if(e.button===0)mouseAttack=false;if(e.button===2)mouseGuard=false;};root.addEventListener('pointerup',releaseMouse);canvas.addEventListener('pointerleave',resetPointer);canvas.addEventListener('pointercancel',resetPointer);canvas.addEventListener('contextmenu',e=>e.preventDefault());
  let low=null,lowFor=0,roof=[],roofAt=NaN;
  function resize(event){if(!opened||!snap)return;low=null;roofAt=wallsAt=NaN;viewW=shell.clientWidth||innerWidth;viewH=shell.clientHeight||innerHeight;
   if(viewW>=960&&vitals.parentNode!==hud)hud.append(objective,vitals);
   if(viewW<960&&vitals.parentNode!==bottom){shell.append(objective);bottom.prepend(vitals);}
   dpr=Math.min(root.devicePixelRatio||1,2);
   const width=Math.round(viewW*dpr),height=Math.round(viewH*dpr);
   if(canvas.width===width&&canvas.height===height)return;
   root.CKRenderer.fitSurface(canvas,width,height);
   // A backing-store resize clears the entire field, even during a freeze.
   if(event&&setup.hidden)paintFrame(()=>draw(0));
  }
  root.addEventListener('resize',resize);function zoom(){return viewW<800?.72:viewW<1120?.82:.9;}
  const paintFrame=root.CKRenderer.frameGuard('front',()=>{ctx.reset?.();mapCanvas.getContext('2d')?.reset?.();mapKey='';});
  const frame=root.CKRenderer.protectLoop('front',advanceFrame);
  function advanceFrame(now){if(!opened)return;const dt=Math.min(.1,last?(now-last)/1000:0);last=now;
   // A pad click can close this screen synchronously. Never restart its
   // frame loop after close, even when the hall reopens it immediately.
   const current=raf,pad=readPad(now);
   if(!opened||raf!==current)return;
   if(!setup.hidden&&modal.hidden)inspectKit(now);if(captureMode&&!online){raf=requestAnimationFrame(frame);return;}if(snap){let cmd=input(pad);if(!online&&state&&modal.hidden){acc=Math.min(acc+dt,.12);while(acc>=1/60){productAction(cmd,pad);Core.step(state,1/60,{[localId]:blade.sample(cmd,state.elapsed,state.players.find(p=>p.humanId===localId))});acc-=1/60;if(pendingTaps.size){pendingTaps.clear();if(acc>=1/60)cmd=input(pad);}}snap=Core.snapshot(state);}else if(online&&snap.status==='playing'&&socket&&socket.readyState===1&&connected&&sendClock.due(now)){if(transmit({type:'input',seq:++seq,ride:!!options.isRiding?.(),...blade.sample(cmd,now/1000,localPlayer())})){pendingTaps.clear();productAction(cmd,pad);}}if(waitingForField()&&now-lastPacket<6000)requestSnapshot(now);if(online&&connected&&now-lastPacket>6000&&!disconnected){
      if(snap.status==='playing')connectionLost('The server has stopped sending updates. Reconnect to try restoring your battle.',true);
      else if(!lateRecords){
       // Private hosts can confirm a rating after the simulation stops.
       lateRecords=true;renderRating();renderLeaderboard();
      }
     }watchHits(dt);dispatchEffects();watchHerald(dt);if(!paintFrame(()=>{
     // Keep the final battlefield on the existing surface. Only the
     // podium actors need a new pose while the results card is open.
     if(snap.status!=='finished'||!endedShown||modal.hidden||!mapKey)drawHeld(dt);
     ceremony?.portrait(()=>salute(now));
    }))return;if(now-hudAt>160){refreshHUD();hudAt=now;}if(snap.status==='finished'&&!endedShown&&(now>=whistle||!modal.hidden)){endedShown=true;options.onMusic?.(houseCue(snap.winner,true));finishProductRound();showModal('result');}}raf=requestAnimationFrame(frame);}
  // The server owns the score. The Herald only watches your own two numbers move,
  // and the news compares one picture of the field with the next.
  let heraldTally=null,heraldSeen=null,news=null,whistle=0;
  const fellTo=id=>online?undefined:state?.players.find(p=>p.id===id)?._by;
  // Your own blows come first and at full volume, in place of the battle's own noise for them.
  function watchHits(dt){
   const me=localPlayer();if(!hits||!me)return;
   const open=modal.hidden,{sound,quiet}=hits.update(snap,me,fellTo);for(const id of quiet)heardEffects.add(id);
   const draw=me.alive&&snap.status==='playing'&&blade.ready(me)?me.charge>=Core.combat.fullDraw?'full':'ready':'';
   if(draw&&draw!==drawnBack)sound.push([draw,.8]);drawnBack=draw;
   if(open&&options.onEffect)for(const [kind,volume] of sound)options.onEffect({kind},{distance:0,localPlayer:me,volume});
   if(online||open)hits.tick(dt);
  }
  // A big blow stops the picture for a moment. The battle itself never waits.
  let heldAs='';
  function drawHeld(dt){
   const now=snap;if(!hits)return draw(dt);
   const still=hits.held?viewW+'/'+viewH+'/'+dpr:'';if(still&&still===heldAs&&mapKey)return;heldAs=still;
   snap=hits.view(now);try{draw(still?0:dt);}finally{snap=now;}
  }
  function watchHerald(dt){
   const me=localPlayer(),herald=options.herald;if(!herald||!me)return;
   const News=root.CKFrontNews;let called=0;
   const seen=heraldSeen,now={id:me.id,kills:me.kills||0,deaths:me.deaths||0,at:snap.elapsed||0};heraldSeen=now;
   if(!seen||seen.id!==now.id||now.kills<seen.kills||now.deaths<seen.deaths||now.at<seen.at){heraldTally=root.CKHerald.tally('front');news=News?.reader(Core.standoff,team=>TEAM[team].id);news?.read(snap,me);herald.clear();if(now.at<2&&snap.status!=='finished')herald.offer({call:'gravy',by:'news',tint:'#ffd75a'});return;}
   for(let n=seen.kills;n<Math.min(now.kills,seen.kills+12);n++)for(const x of heraldTally.fell(me.id,null,now.at)){called++;herald.offer({...x,hush:!root.CKHerald.spoken(x.call,snap.players.length>=80)});}
   if(now.deaths>seen.deaths)heraldTally.fell(null,me.id,now.at);
   for(const x of news?.read(snap,me,fellTo)||[]){
    if(x.call==='bonk'){if(called||hits?.spoke)continue;x.text=root.CKHerald.SPLATS[x.turn%root.CKHerald.SPLATS.length];}
    x.tint=x.about?TEAM[x.about].color:'#ffd75a';
    // The last shout gets a breath of its own before the results cover it.
    if(herald.offer(x)&&snap.status==='finished')whistle=performance.now()+1700;
   }
   if(online||modal.hidden)herald.tick(dt);
  }
  function dispatchEffects(){
   if(!options.onEffect||!snap||!modal.hidden)return;
   const me=localPlayer();if(!me)return;
   const hit=chooseEffect(snap,me,heardEffects,effectSoundAt);
   if(hit){
    effectSoundAt=snap.elapsed;
    options.onEffect(hit.e,{distance:hit.distance,localPlayer:me,volume:clamp(1-hit.distance/800,.12,.8)*(hits?.loud?.45:1)});
   }
  }
  // Keep these nodes alive across frames. Updating the clock must not
  // rebuild the whole score panel or invalidate controls in the same frame.
  const a=el('span',null,'ck-custardia'),b=el('span',null,'ck-rice');
  const clock=el('strong',null,'ck-battle-clock'),scoreA=el('b'),scoreB=el('b');
  const lead=el('div',null,'ck-front-progress'),bars=[el('span'),el('span')];
  lead.setAttribute('aria-hidden','true');lead.append(...bars);
  score.append(a,scoreA,clock,scoreB,b,lead);
  const order=el('strong'),detail=el('span');
  objective.append(order,detail);
  const skills={vanguard:'Bash',ranger:'Power shot',engineer:'Bomb',support:'Heal'};
  const portrait=el('i',null,'ck-unit-icon'),roleTitle=el('span'),cooldown=el('span'),health=el('span'),guard=el('span');
  const hpFill=el('i'),guardFill=el('i'),hpBar=el('div',null,'ck-hp-track'),guardBar=el('div',null,'ck-guard-track');
  hpBar.append(hpFill,health);guardBar.append(guardFill,guard);
  vitals.append(portrait,roleTitle,cooldown,hpBar,guardBar);
  function label(node,value){if(node.textContent!==value)node.textContent=value}
  function meter(node,value){
   const number=Math.round(1000*clamp(value,0,1))/10;
   if(node._last!==number){node.style.width=number+'%';node._last=number;}
  }
  function sessionLine(){
   const people=snap.players.filter(p=>!p.bot).length,bots=snap.players.length-people;
   return [online?(ranked?'Private test ladder':'Online · '+roomName):'Bot practice',
    people+' player'+(people===1?'':'s'),bots?bots+' '+DIFFICULTIES[snap.difficulty||'medium'][0].toLowerCase()+(bots===1?' bot':' bots'):'No bots',controllerStatus.textContent].join(' · ');
  }
  function refreshHUD(){
   renderRankedPause();
   const me=localPlayer(),scores=snap.scores||{},mode=snap.mode||modeSelect.value;
   const keep=team=>snap.castles?.find(k=>k.team===team);
   const seconds=Math.max(0,Math.ceil(snap.time||0));
   label(clock,Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'));
   const total=(scores.custardia||0)+(scores.rice||0);
   const ratio=mode==='ctf'?(total?scores.custardia/total:.5):.5+.5*clamp(snap.control?.progress||0,-1,1);
   for(const side of ['custardia','rice']){
    const first=side==='custardia',name=first?a:b,num=first?scoreA:scoreB,bar=bars[first?0:1],team=TEAM[side],castle=keep(side);
    if(name.dataset.house!==team.id){
     name.dataset.house=team.id;name.style.color=bar.style.backgroundColor=team.color;label(name,team.short);
    }
    const fraction=mode==='siege'?(castle?castle.hp/castle.maxHp:0):first?ratio:1-ratio;
    meter(bar,mode==='siege'?fraction/2:fraction);
    label(num,mode==='siege'?Math.ceil(fraction*100)+'%':String(scores[side]||0));
   }
   if(me){
    lastPlayer=me;
    if(!me.alive&&!controlHelp.hidden)controlHelp.hidden=true;
    const house=TEAM[me.team];
    if(portrait.dataset.house!==house.id){
     portrait.dataset.house=house.id;
     vitals.style.setProperty('--side',house.color);
     vitals.setAttribute('aria-label',house.name);
     portrait.title=house.name;
    }
    const returning=!me.alive;
    vitals.classList.toggle('returning',returning);
    bottom.classList.toggle('returning',returning);
    label(roleTitle,ROLES[me.role][0]);
    const charge=me.alive?Math.round(100*clamp(1-(me.abilityCooldown||0)/Core.roles[me.role].cooldown,0,1)):0;
    if(cooldown._charge!==charge){
     cooldown._charge=charge;
     cooldown.style.setProperty('--ready',charge+'%');
    }
    label(cooldown,me.alive?skills[me.role]+' '+(me.abilityCooldown>0?Math.ceil(me.abilityCooldown)+'s':'ready'):(me.kills||0)+' KO');
    if(skillKey&&skillKey._charge!==charge){
     skillKey.style.setProperty('--ready',charge+'%');skillKey._charge=charge;
    }
    const low=me.alive&&me.hp<=me.maxHp*.25;
    hpBar.classList.toggle('critical',low);
    label(health,me.alive?(low?'Low · ':'')+Math.ceil(me.hp)+' / '+me.maxHp+' health':house.name);
    label(guard,me.alive?me.guardLock>0?'Guard down':me.riposte>0?'Riposte':Math.round(me.stamina||0)+' guard':'');
    meter(hpFill,me.alive?me.hp/me.maxHp:0);meter(guardFill,me.alive?me.stamina/100:0);
   }
   let {title,message:sub}=fieldOrder(mode,me);
   if(me?.alive){
    const speed=Core.terrain(mode,me.x,me.y);
    if(speed!==1&&mode!=='ctf')sub+=speed<1?' · Wading −29%':mode==='brawl'?' · Paving +8%':' · Bridge +14%';
   }
   label(order,title);label(detail,sub);
  }
  function circle(c,x,y,r,fill,stroke,width){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width||2;c.stroke();}}
  function groundMarks(c,x,y,r,color){
   // Recessed corner stones match the brass course on the bridge.
   c.save();c.translate(x,y);c.scale(r/190,r/190);
   for(let i=0;i<4;i++){
    c.rotate(Math.PI/2);
    c.save();c.translate(0,-188);
    for(const [dy,tint] of [[3,'#3d263e'],[0,'#ae7956'],[-1,'#ffdf96']]){
     c.fillStyle=tint;c.fillRect(-45,dy,90,dy<0?1:4);
    }
    c.translate(0,2);c.rotate(Math.PI/4);c.fillStyle='#56394b';c.fillRect(-9,-9,18,18);
    c.fillStyle='#ffdc99';c.fillRect(-7,-7,14,14);c.fillStyle=color;c.fillRect(-5,-5,10,10);
    c.restore();
   }
   c.restore();
  }
  function castle(c,b){const color=TEAM[b.team].color,gold=TEAM[b.team].id==='custardia';c.save();c.translate(b.x,b.y);const round=(x,y,w,h,r,fill,stroke)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=5;c.stroke();}};
   c.fillStyle='#17232955';c.beginPath();c.ellipse(12,83,166,92,0,0,Math.PI*2);c.fill();
   if(!root.CKFactionArt.keep(c,TEAM[b.team].id,0,127,380)&&!CKTournamentArt.model(c,gold?0:1,0,127,344)){
   round(-128,-103,256,226,20,gold?'#927951':'#687f81','#283138');round(-103,-121,206,227,12,gold?'#dbc699':'#bdcfca','#283138');
   c.save();c.beginPath();c.rect(-99,-117,198,215);c.clip();c.strokeStyle=gold?'#a5916c':'#8aa6a2';c.lineWidth=2;for(let row=0;row<7;row++){const y=-115+row*32;c.beginPath();c.moveTo(-100,y);c.lineTo(100,y);c.stroke();for(let col=0;col<5;col++){const x=-126+col*52+(row%2?26:0);c.beginPath();c.moveTo(x,y);c.lineTo(x,y+32);c.stroke();}}c.restore();
   for(const x of [-129,85]){round(x,-133,44,263,13,gold?'#c7ae81':'#a7bfbc','#283138');round(x+6,-126,9,245,4,gold?'#e6d1a6':'#d4e4d9');for(let i=0;i<3;i++)round(x-3+i*18,-150,15,28,3,gold?'#e3cea5':'#d2e1d5','#283138');round(x+13,-82,18,42,8,'#283138');c.fillStyle=gold?'#796544':'#526c6e';c.fillRect(x+16,-75,4,29);}
   for(const x of [-91,-56,-21,14,49,84])round(x,-144,22,30,4,gold?'#e4cfa6':'#d2e1d5','#283138');
   c.fillStyle='#263039';c.beginPath();c.arc(0,39,40,Math.PI,0);c.lineTo(40,111);c.lineTo(-40,111);c.closePath();c.fill();c.strokeStyle=gold?'#846640':'#597877';c.lineWidth=5;c.stroke();c.strokeStyle='#958065';c.lineWidth=4;for(let x=-26;x<=26;x+=13){c.beginPath();c.moveTo(x,13);c.lineTo(x,110);c.stroke();}c.strokeStyle='#c1aa80';c.beginPath();c.moveTo(-32,70);c.lineTo(32,70);c.stroke();
   c.strokeStyle='#493e34';c.lineWidth=5;c.beginPath();c.moveTo(0,-153);c.lineTo(0,-228);c.stroke();c.fillStyle=color;c.strokeStyle='#283138';c.lineWidth=3;c.beginPath();c.moveTo(3,-228);c.bezierCurveTo(22,-243,47,-213,67,-226);c.lineTo(64,-184);c.bezierCurveTo(44,-173,22,-201,3,-189);c.closePath();c.fill();c.stroke();c.fillStyle='#293440';c.font='bold 18px Nunito,sans-serif';c.textAlign='center';c.fillText(TEAM[b.team].icon,29,-205);
   for(const x of [-72,56]){c.fillStyle=color;c.beginPath();c.moveTo(x,-97);c.lineTo(x+16,-97);c.lineTo(x+16,-47);c.lineTo(x+8,-37);c.lineTo(x,-47);c.closePath();c.fill();}
   }
   const tier=localPlayer()?.team===b.team?honours?.honours?.[TEAM[b.team].id]?.length||0:0;
   if(tier){
    const speed=typeof options.reducedFlash==='function'?options.reducedFlash():options.reducedFlash;
    const t=speed?0:snap.elapsed||0;
    for(const side of [-1,1]){
     root.CKFactionArt.beacon(c,TEAM[b.team].id,side*139,103,90,t);
     if(tier>1)CKTournamentArt.standard(c,TEAM[b.team].id,side*130,-103,88,t);
    }
   }
   if(!root.CKFactionArt.mantle?.naturalWidth&&TEAM[b.team].id==='angel')CKTournamentArt.standard(c,'angel',-12,-126,91,snap.elapsed||0);
   round(-101,145,202,14,5,'#17222c');round(-98,148,196*clamp(b.hp/b.maxHp,0,1),8,3,color);c.fillStyle='#fff3d3';c.font='bold 17px Nunito,sans-serif';c.textAlign='center';c.fillText(TEAM[b.team].name,0,185);c.restore();}
  function bakeMap(){
   const w=snap.world||{width:3200,height:1800},mode=snap.mode||modeSelect.value;
   const houses=[TEAM.custardia.id,TEAM.rice.id];
   const key=[mode,...houses,root.CKFactionArt.landscape?.(mode)?.naturalWidth||root.CKFactionArt.available?.(mode)?.naturalWidth,root.CKFactionArt.bastions?.naturalWidth,root.CKFactionArt.galleryReady?.(),root.CKFactionArt.mantle?.naturalWidth,root.CKFactionArt.district?.naturalWidth,root.CKRenderer.paving.naturalWidth,CKTournamentArt.seal.naturalWidth,CKTournamentArt.court.naturalWidth,CKTournamentArt.harvest?.naturalWidth,CKTournamentArt.lantern?.naturalWidth,CKTournamentArt.vale?.naturalWidth,CKTournamentArt.inlays?.naturalWidth,w.width,w.height].join('/');
   if(key===mapKey)return;
   root.CKRenderer.fitSurface(mapCanvas,w.width,w.height);
   const terrain=mapCanvas.getContext('2d');
   terrain.setTransform(1,0,0,1,0,0);terrain.clearRect(0,0,w.width,w.height);
   root.CKFactionArt.field(terrain,mode,Core.fields[mode],CKTournamentArt,root.CKRenderer,houses);
   root.CKRenderer.light(terrain,w.width,w.height,mode);
   root.CKRenderer.fitSurface(mini,256,144);
   const mc=mini.getContext('2d');mc.drawImage(mapCanvas,0,0,256,144);
   mc.fillStyle='#23173370';mc.fillRect(0,0,256,144);
   mapKey=key;
  }
  // One shared mask for the whole rank. Overlapping shadows have the
  // same opacity as a single one and always sit underneath other actors.
  function sundown(models,z,crew){
   const rig=root.CKArmour;
   if((!models.size&&!crew.length)||!rig?.has||!rig.draw)return;
   const scale=Math.min(.58,900/viewW,600/viewH);
   const w=Math.ceil(viewW*scale),h=Math.ceil(viewH*scale);
   if(shadows.width!==w)shadows.width=w;
   if(shadows.height!==h)shadows.height=h;
   const c=shadows.getContext('2d');
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
   const k=scale*z;
   let used=false;
   for(const [p,body] of models){
    if(!body||!rig.has(body))continue;
    const pos=drawCache.get(p.id);
    if(!pos)continue;
    const lean=p.dashing?.65:1;
    c.setTransform(k,0,-.79*k*lean,-.42*k*lean,w*.5+k*(pos.x-camera.x),h*.5+k*(pos.y-camera.y));
    c.globalAlpha=1-(body.waterDepth||0)*.84;
    rig.draw(c,body,body.r*1.12,false);
    used=true;
   }
   c.globalAlpha=1;
   for(const cook of crew)if(rig.has(cook)){
    c.setTransform(k,0,-.79*k,-.42*k,w*.5+k*(cook.x-camera.x),h*.5+k*(cook.y-camera.y));
    rig.draw(c,cook,cook.size);used=true;
   }
   c.setTransform(1,0,0,1,0,0);
   if(!used)return;
   c.globalCompositeOperation='source-in';c.fillStyle='#210e30';c.fillRect(0,0,w,h);
   c.globalCompositeOperation='source-over';
   ctx.save();ctx.globalAlpha=.32;
   ctx.drawImage(shadows,camera.x-w/(2*k),camera.y-h/(2*k),w/k,h/k);ctx.restore();
  }
  const shieldEffect=e=>e.kind==='block'||e.kind==='parry'||e.kind==='guardBreak'||e.kind==='volley';
  function draw(dt){
   if(!fieldReady())return;
   bakeMap();const me=localPlayer()||lastPlayer,w=snap.world||{width:3200,height:1800},z=zoom();if(me){const t=1-Math.exp(-dt*12);camera.x+=(me.x-camera.x)*t;camera.y+=(me.y-camera.y)*t;}camera.x=clamp(camera.x,Math.min(w.width/2,viewW/2/z),Math.max(w.width/2,w.width-viewW/2/z));camera.y=clamp(camera.y,Math.min(w.height/2,viewH/2/z),Math.max(w.height/2,w.height-viewH/2/z));ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#24362d';ctx.fillRect(0,0,viewW,viewH);ctx.save();ctx.translate(viewW/2,viewH/2);jolt();ctx.scale(z,z);ctx.translate(-camera.x,-camera.y);ctx.drawImage(mapCanvas,0,0);
   const still=(typeof options.reducedFlash==='function'?options.reducedFlash():options.reducedFlash)||(calm??=root.matchMedia?.('(prefers-reduced-motion: reduce)'))?.matches;
   const hush=!!still||!!options.herald?.still?.(),time=still?0:snap.elapsed||0,mode=snap.mode||modeSelect.value;
   root.CKFactionArt.life(ctx,mode,Core.fields[mode],CKTournamentArt,time);
   root.CKFactionArt.rally(ctx,snap.bell,mode,time,TEAM);
   root.CKFactionArt.supper(ctx,snap.bell,time,TEAM,CKTournamentArt);
   if(snap.control&&(snap.mode||modeSelect.value)!=='ctf'){const cp=snap.control,color=cp.owner?TEAM[cp.owner].color:'#eee1b2';groundMarks(ctx,cp.x,cp.y,cp.radius,color);
    if(cp.owner){
     ctx.save();ctx.globalAlpha=.76;
     const house=TEAM[cp.owner].id;
     CKTournamentArt.inlay(ctx,house==='rice'?3:house==='angel'?2:1,cp.x,cp.y,158,121);ctx.restore();
    }
   }
   const rocking=hits?.rocking;(snap.castles||[]).forEach(b=>{if(!rocking)return castle(ctx,b);ctx.save();hits.nudge(ctx,'wall/'+b.team,hush);castle(ctx,b);ctx.restore();});for(const f of snap.flags||[]){if((snap.mode||modeSelect.value)!=='ctf')break;const color=TEAM[f.team].color;groundMarks(ctx,f.homeX,f.homeY,43,color);
    if(f.carrier||f.dropped){
     ctx.save();ctx.globalAlpha=.72;CKTournamentArt.inlay(ctx,TEAM[f.team].id==='rice'?3:TEAM[f.team].id==='angel'?2:1,f.homeX,f.homeY,62,46);ctx.restore();
    }
    if(!f.carrier&&!CKTournamentArt.standard(ctx,TEAM[f.team].id,f.x,f.y,f.dropped?76:98,time)){ctx.strokeStyle='#f8e4b4';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(f.x,f.y+8);ctx.lineTo(f.x,f.y-54);ctx.stroke();ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(f.x,f.y-55);ctx.lineTo(f.x+35,f.y-42);ctx.lineTo(f.x,f.y-28);ctx.fill();}}
   for(const e of snap.effects||[]){
    if(shieldEffect(e))continue;
    if(e.kind==='hens'){feathers(e,still);continue;}
    const a=clamp((e.life||0)*2,0,1);ctx.globalAlpha=a;const tint=e.kind==='heal'?'#a7eea6':e.team?TEAM[e.team].color:'#ffc784';
    for(let i=0;i<6;i++){
     ctx.save();ctx.translate(e.x,e.y);ctx.rotate(i*1.0472+.31);ctx.fillStyle=tint;
     ctx.fillRect(-1,-(8+11*(1-a)),2,5*a);ctx.restore();
    }
    ctx.globalAlpha=1;}
   // Who a caption must never cover: your knight with his label, then the hens.
   const span=(top,bottom)=>({top:(top-camera.y)*z+viewH/2,bottom:(bottom-camera.y)*z+viewH/2});let seen=[null];
   const actors=[];let myTop=-65;const visible=snap.players.filter(p=>p.alive&&Math.abs(p.x-camera.x)<viewW/2/z+100&&Math.abs(p.y-camera.y)<viewH/2/z+120).sort((a,b)=>a.y-b.y);
   // Position actors once, then use the same sample for warnings and bodies.
   const live=new Set();
   for(const p of visible){
    live.add(p.id);
    let pos=drawCache.get(p.id);
    if(!pos||!(online||hits?.settling)||Math.hypot(p.x-pos.x,p.y-pos.y)>300)pos={x:p.x,y:p.y};
    else{
     const f=1-Math.exp(-dt*(p===me?38:22));
     pos.x+=(p.x-pos.x)*f;pos.y+=(p.y-pos.y)*f;
    }
    drawCache.set(p.id,pos);
   }
   for(const id of drawCache.keys())if(!live.has(id))drawCache.delete(id);
   // The camera follows one knight. Paint that knight last so a crossing
   // crowd never erases the local pose or leaves a transparent double image.
   const mine=visible.indexOf(me);
   if(mine>=0&&mine<visible.length-1)visible.push(...visible.splice(mine,1));
   const models=new Map(),flown=hits?.ghosts(snap.players)||[];
   hits?.under(ctx,{s:snap,me,at:me&&drawCache.get(me.id),charge:me?.alive&&blade.ready(me)?me.charge:0,calm:hush});
   if(options.makeActor){
    for(const p of visible)models.set(p,options.makeActor({...p,...drawCache.get(p.id),charge:p===me?(blade.ready(p)?p.charge:0):p.charge||0,teamColor:TEAM[p.team].color,house:TEAM[p.team].id,local:p===me,elapsed:snap.elapsed}));
    if(me?.alive&&models.has(me)){
     const here=drawCache.get(me.id);
     let pressure=0;
     for(const [p,body] of models){
      if(p===me||!body)continue;
      const pos=drawCache.get(p.id);
      const near=clamp((158-Math.hypot(pos.x-here.x,pos.y-here.y))/112,0,1);
      body.meleeLight=-near;
      pressure=Math.max(pressure,near);
     }
     if(models.get(me))models.get(me).meleeLight=.2+.8*pressure;
    }
    for(const [p,body] of models){
     if(!body)continue;
     const {x,y}=drawCache.get(p.id);
     body.waterDepth=root.CKFactionArt.waterDepth(Core.fields[mode],x,y);
    }
    hits?.dress(models);
    for(const g of flown)models.set(g,options.makeActor({...g,teamColor:TEAM[g.team].color,house:TEAM[g.team].id,local:false,elapsed:snap.elapsed}));
    const cast=[...models.values()];
    const capacity=cast.length<=56?56:100;
    const crew=root.CKFactionArt.attendants(mode,time,camera,viewW/2/z,viewH/2/z)
     .slice(0,Math.max(0,capacity-cast.length));
    options.stageActors?.(cast.concat(crew),snap.elapsed||0,mode,w);
    sundown(models,z,crew);
    for(const cook of crew){
     const rig=root.CKArmour;
     if(!rig?.has(cook))continue;
     ctx.save();ctx.translate(cook.x,cook.y);
     rig.draw(ctx,cook,cook.size);ctx.restore();
    }
   }
   for(const p of visible){const color=TEAM[p.team].color;const drawn=drawCache.get(p.id);ctx.save();ctx.translate(drawn.x,drawn.y);if(rocking)hits.nudge(ctx,p.id,hush);
    const depth=models.get(p)?.waterDepth;
    if(depth)root.CKFactionArt.wake(ctx,p,depth,time,!!p.riding);
    if(mode==='ctf'){
     const carried=snap.flags.find(f=>f.carrier===p.id);
     if(carried)CKTournamentArt.standard(ctx,TEAM[carried.team].id,carried.team==='rice'?-13:13,-6,82,time);
    }
    let head=-55;if(options.renderKnight)head=options.renderKnight(ctx,{...p,actor:models.get(p),x:0,y:0,teamColor:color,local:p===me,elapsed:snap.elapsed})??-55;else{circle(ctx,0,-8,17,'#bfc2b6','#252434',3);ctx.fillStyle='#252434';ctx.fillRect(-12,-11,24,5);ctx.strokeStyle='#fff2c8';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(Math.cos(p.angle)*15,Math.sin(p.angle)*15);ctx.lineTo(Math.cos(p.angle)*43,Math.sin(p.angle)*43);ctx.stroke();}
    if(depth)root.CKFactionArt.foam(ctx,depth,time,!!p.riding);
    if(p===me)myTop=head;
    actors.push({p,x:drawn.x,y:drawn.y,top:drawn.y+head,local:p===me,index:snap.players.indexOf(p),
     carrier:mode==='ctf'&&snap.flags.some(f=>f.carrier===p.id)});
    ctx.restore();
   }
   for(const g of flown){
    ctx.save();if(hits.soar(ctx,g.ghost,hush))options.renderKnight?.(ctx,{...g,actor:models.get(g),x:0,y:0,teamColor:TEAM[g.team].color,local:false,elapsed:snap.elapsed});ctx.restore();
   }
   if(mode==='ctf')henRun(time);
   for(const e of snap.effects||[])if(shieldEffect(e)){
    // Two blades can meet one guard on the same tick. Show the break
    // once while preserving the block records for both contacts.
    if(e.kind==='block'&&snap.effects.some(f=>f.kind==='guardBreak'&&f.team===e.team&&f.life===e.life&&Math.hypot(e.x-f.x,e.y-f.y)<22))continue;
    root.CKArmour?.shieldSparks?.(ctx,e.kind==='volley'?'parry':e.kind,e.x,e.y-20,clamp(.30-e.life,0,.30),e.id,still);
   }
   for(const {actor,bar,barY,badge,name,flag,flagBelow} of root.CKFactionArt.labels(actors,snap.players.length<=16)){
    const {p,x,top}=actor,color=TEAM[p.team].color;
    if(bar&&!hits?.show.chips.has(p.id)){
     const width=actor.local?58:42;
     CKTournamentArt.health(ctx,x,barY,width,p.hp/p.maxHp,actor.local&&p.hp<=p.maxHp*.25?'#ff7256':color,actor.local?4:0);
     root.CKChapterArt?.status(ctx,x,barY,width,p.protection,false,p.charge);
    }
    if(badge)root.CKChapterArt?.status(ctx,x+10,top-10,0,p.protection,false,0);
    if(name){
     ctx.save();ctx.textAlign='center';ctx.font='bold 14px Nunito,sans-serif';ctx.strokeStyle='#251832';ctx.lineWidth=3;
     ctx.strokeText(p.name||'Knight',x,top-17,98);ctx.fillStyle='#fff4d7';ctx.fillText(p.name||'Knight',x,top-17,98);
     ctx.restore();
    }
    if(flag)CKTournamentArt.marker(ctx,x,flagBelow?actor.y+49:top-26,'FLAG',color,flagBelow);
   }
   const own=me?.alive&&drawCache.get(me.id);
   hits?.over(ctx,{s:snap,me,at:me&&drawCache.get(me.id),mine:own&&{left:own.x-34,right:own.x+34,top:own.y+myTop-50,bottom:own.y+myTop+2},spot:id=>{const a=actors.find(a=>a.p.id===id);return a&&{x:a.x,top:a.top};},colour:id=>TEAM[snap.players.find(p=>p.id===id)?.team]?.color||'#fff',calm:hush});
   let mineAt=null;
   if(me?.alive){
    const pos=drawCache.get(me.id)||me;
    const flag=(snap.flags||[]).some(f=>f.carrier===me.id);
    const top=(pos.y-camera.y+myTop-23)*z+viewH/2,tag=flag?(Core.escorted(snap,me)?'ESCORTED':'FLAG'):'YOU';
    // Below him at the top rail, and on a small screen where he stands so high that a box at the top hides it.
    const labelBelow=tagLow(top<151&&pos.y<camera.y&&camera.y<=viewH/2/z+1,(pos.x-camera.x)*z+viewW/2,top-24*z,top+3*z,tag.length*5*z,dt);
    seen=[span(pos.y+myTop-(labelBelow?14:50),pos.y+(labelBelow?58:30))];
    const mid=(pos.x-camera.x)*z+viewW/2,half=Math.max(34*z,tag.length*5*z);mineAt={...seen[0],left:mid-half,right:mid+half};
    CKTournamentArt.marker(ctx,pos.x,labelBelow?pos.y+63:pos.y+myTop-23,tag,honours?career.badge(honours).trim:TEAM[me.team].color,labelBelow);
   }
   for(const p of snap.projectiles||[]){
    if(options.renderProjectile?.(ctx,p,TEAM[p.team].color,snap.elapsed))continue;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle||0);if(p.kind==='bomb'){circle(ctx,0,0,7,'#202336',TEAM[p.team].color,2);}else{ctx.strokeStyle=TEAM[p.team].color;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(10,0);ctx.lineTo(4,-4);ctx.moveTo(10,0);ctx.lineTo(4,4);ctx.stroke();}ctx.restore();}if(snap.delivery){
    const u=1-snap.delivery.left/2,dir=snap.delivery.team==='custardia'?-1:1;
    const x=1600-dir*1340*u;
    ctx.save();ctx.translate(x,840-270*Math.sin(Math.PI*u));ctx.rotate(.45*Math.sin(6*u));
    if(!CKTournamentArt.feast(ctx,0,0,0,175))CKTournamentArt.piece(ctx,7,0,0,154);
    ctx.restore();
   }
   ctx.restore();drawObjectiveMarkers(me);layMinimap(w,me);
   if(me&&!me.alive&&snap.status==='playing'&&me.respawn>0){
    const compact=viewW<600,margin=compact?10:18,mapWidth=minimapWidth();
    const between=thumbs?.active,width=Math.min(448,viewW-(between?380:mapWidth+32+margin));
    const tip=fieldOrder(snap.mode||modeSelect.value,me).title;
    const by=snap.players.find(p=>p.id===fellTo(me.id));
    const title=(by?(root.CKFrontNews?.called(by,TEAM[by.team].id)||by.name)+' got you  \u00b7  b':'B')+'ack in '+Math.ceil(me.respawn)+'s';
    CKTournamentArt.knockout(ctx,between?(viewW-width)/2:margin,viewH-76,width,compact||by?title:TEAM[me.team].short+'  \u00b7  '+title,tip,1-me.respawn/Core.respawnSeconds);
   }
   const shout=options.herald?.live;
   if(mode==='ctf')for(const f of snap.flags)if(f.carrier===Core.standoff.carrier&&Math.abs(f.x-camera.x)*z<viewW*.4)seen.push(span(f.y-105,f.y+22));
   if(shout)announce(shout,me,still||options.herald.still(),dt,seen);
   if(hits?.show.word)hits.top(ctx,{view:{x:camera.x,y:camera.y,z,W:viewW,H:viewH},scale:viewH<520?.74:viewW<900?.84:1,dpr,you:mineAt,walls:hitWalls(me,shout),calm:hush});
  }
  // Everything a word about your own blow has to keep off: the notices, the map, the thumb buttons and the caption.
  let walls=[],wallsAt=NaN;
  function hitWalls(me,shout){
   const now=performance.now(),mapWidth=minimapWidth(),mapHeight=mapWidth*9/16,mapY=thumbs?.active?(snap.bell?133:104):viewH-mapHeight-25;
   if(!(now-wallsAt<400)){
    wallsAt=now;walls=[score,objective,tools,vitals,controlHelp,pauseBanner,...(thumbs?.active&&shell.querySelectorAll?.('.ck-thumb,.ck-thumb-ring')||[])].filter(n=>!n.hidden&&n.getClientRects().length).map(n=>n.getBoundingClientRect());
   }
   const list=[...walls,{left:viewW-mapWidth-24,right:viewW,top:mapY-(snap.bell?59:28),bottom:mapY+mapHeight+8}];
   if(shout?.y!==undefined)list.push({left:0,right:viewW,top:shout.y-shout.half-2,bottom:shout.y+shout.half+2});
   if(bearing)list.push(bearing);if(!me?.alive)list.push({left:0,right:viewW,top:viewH-82,bottom:viewH});
   return list;
  }
  // Which side his label is on. It moves only when the other side has been right
  // for a moment, so a step or a dash never makes it jump. The boxes are measured
  // now and then, because their words change.
  function tagLow(rail,x,top,bottom,half,dt){
   const now=performance.now();
   if(!(now-roofAt<400)){roofAt=now;roof=[score,objective].filter(n=>!n.hidden&&n.getClientRects().length).map(n=>n.getBoundingClientRect());}
   const spare=low?12:-5,want=rail||roof.some(r=>x+half+spare/2>r.left&&x-half-spare/2<r.right&&bottom+spare>r.top&&top-spare<r.bottom);
   lowFor=want===low?0:lowFor+dt;
   if(low===null||lowFor>.3){low=want;lowFor=0;}
   return low;
  }
  // The caption keeps under the score and off your knight. It gets out of the
  // way if he runs into it, and stays clear of the map and the thumb controls.
  function announce(shout,me,calm,dt,[you,...others]){
   const small=viewW<900||viewH<520,scale=small?(viewH<520?(root.CKHerald.NEWS[shout.call]?.loud?.58:.52):.72):1,H=root.CKHerald;
   if(!shout.room){
    const edge=(n,side)=>{const r=!n.hidden&&n.getClientRects().length?n.getBoundingClientRect():null;return r?r[side]:side==='bottom'?0:viewH;};
    shout.room={top:Math.max(edge(score,'bottom'),edge(objective,'bottom'),0)+10,bottom:Math.min(edge(bottom,'top'),viewH)-(viewH<340?4:10),art:new Map()};
    if(shout.call==='hens')shout.room.hens=true;
   }
   const pos=me?.alive&&(drawCache.get(me.id)||me);
   const clear=H.settle(shout,{scale,calm,dt,you,others,like:small?viewH*.3:viewH*.25,top:shout.room.top,bottom:shout.room.bottom});
   if(!calm&&root.CKHerald.NEWS[shout.call]?.loud)celebrate(shout,pos);
   if(clear)H.paint(ctx,shout,{x:viewW/2,y:shout.y,scale,width:viewW*(!thumbs?.active?.8:viewW>viewH?.57:.92),big:'"Lilita One", Impact, sans-serif',small:'Nunito, "Trebuchet MS", sans-serif',still:calm,phone:!!thumbs?.active,icon:emblem});
  }
  // A picture beside the words: the flag in question, a pie, the bell or a hen.
  function emblem(c,kind,x,y,size,item){
   const art=item.room.art,w=Math.ceil(size*dpr);let plate=art.get(kind);
   if(!plate){
    plate=el('canvas');plate.width=plate.height=w;art.set(kind,plate);
    const p=plate.getContext('2d');p.setTransform(w/100,0,0,w/100,0,0);
    if(kind==='flag')CKTournamentArt.standard(p,TEAM[item.flag].id,item.flag==='rice'&&TEAM.rice.id==='rice'?74:26,94,98,0);
    else if(kind==='pie'){if(!CKTournamentArt.feast(p,0,50,50,100))CKTournamentArt.piece(p,7,50,50,96);}
    else if(kind==='bell')CKTournamentArt.piece(p,0,50,50,96);
    else if(kind==='hen')CKTournamentArt.drawSteve?.(p,48,80,0,.86,false,{face:.5,flutter:.5});
   }
   c.drawImage(plate,x-size/2,y-size/2,size,size);
  }
  function jolt(){
   const x=options.herald?.live,power=x&&root.CKHerald.NEWS[x.call]?.loud&&!options.herald.still()&&modal.hidden?Math.max(0,.38-x.t)*30*(options.herald.shake?.()??1):0;
   if(power)ctx.translate(power*Math.sin(x.t*97),power*.7*Math.cos(x.t*79));
   // Your own blow gives the view one push the way it went.
   const kick=modal.hidden&&!options.herald?.still?.()&&!calm?.matches&&hits?.show.kick;
   if(kick){const k=kick.size*(options.herald?.shake?.()??1)*(1-kick.t/.22)**2*Math.cos(kick.t*38);ctx.translate(kick.x*k/kick.size,kick.y*k/kick.size);}
  }
  function celebrate(x,you){
   const spec=root.CKHerald.NEWS[x.call],fade=Math.max(0,1-x.t/.9);
   if(fade){
    ctx.save();ctx.globalAlpha=.5*fade;
    for(const side of [0,1]){
     const at=side?viewW:0,g=ctx.createLinearGradient(at,0,side?viewW-170:170,0);
     g.addColorStop(0,x.tint);g.addColorStop(1,x.tint+'00');ctx.fillStyle=g;ctx.fillRect(side?viewW-170:0,0,170,viewH);
    }
    ctx.restore();
   }
   if(!spec.cheer&&!x.room.hens)return;
   // Crumbs, custard and ribbon for a goal. Feathers for the hens.
   const mid=you?(you.x-camera.x)*zoom()+viewW/2:-999,count=viewW<900?30:54;
   ctx.save();
   for(let i=0;i<count;i++){
    const seed=i*.618034%1,late=(i*.377%1)*.35,t=x.t-late;if(t<0)continue;
    const px=viewW*seed+26*Math.sin(t*3+i),py=-20+t*(230+170*(i*.271%1))*(viewH/620);
    if(py>viewH*.8||Math.abs(px-mid)<70)continue;
    ctx.globalAlpha=Math.min(1,Math.max(0,(viewH*.8-py)/90),Math.max(0,x.max-x.t)*3);
    ctx.save();ctx.translate(px,py);ctx.rotate(i+t*(i%2?4:-3.4));
    if(x.room.hens)plume(ctx,9);
    else if(i%3){ctx.fillStyle=[x.tint,'#fff4d2','#ff8fb1'][i%7%3];ctx.fillRect(-5,-3,10,6*Math.abs(Math.cos(t*7+i))+1);}
    else{ctx.fillStyle='#ffd23f';ctx.strokeStyle='#8a5312';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,4.5,0,7);ctx.moveTo(0,0);ctx.fill();ctx.stroke();}
    ctx.restore();
   }
   ctx.restore();
  }
  function plume(c,size){
   c.fillStyle='#fffaf0';c.strokeStyle='#b98f73';c.lineWidth=1;
   c.beginPath();c.moveTo(0,-size);c.quadraticCurveTo(size*.62,-size*.1,0,size);c.quadraticCurveTo(-size*.62,-size*.1,0,-size);c.fill();c.stroke();
   c.beginPath();c.moveTo(0,-size*.7);c.lineTo(0,size*1.25);c.stroke();
  }
  function feathers(e,still){
   const t=.9-clamp(e.life||0,0,.9);
   for(let i=0;i<(still?5:12);i++){
    const a=i*2.4+e.id,r=(still?22:14+130*t*(.5+(i*.37%1)))*(1-.35*t);
    ctx.save();ctx.globalAlpha=clamp(e.life*2,0,1);ctx.translate(e.x+Math.cos(a)*r,e.y-24+Math.sin(a)*r*.6+36*t*t);ctx.rotate(a+(still?0:t*3));plume(ctx,8);ctx.restore();
   }
  }
  // Each hen has a flag in her beak and is running for the middle of the field.
  function henRun(time){
   for(const f of snap.flags){
    if(f.carrier!==Core.standoff.carrier)continue;
    const face=f.x>1600?Math.PI-.3:.3,tip=CKTournamentArt.drawSteve?.(ctx,f.x,f.y+10,time,1.25,true,{face,flutter:.55,carry:true});
    CKTournamentArt.standard(ctx,TEAM[f.team].id,tip?.x??f.x+(f.x>1600?-46:46),(tip?.y??f.y-30)+22,86,time);
   }
  }
  function aimCue(){const me=localPlayer();if(!me?.alive||focusedUI()||inputSuspended||doc.hidden||disconnected||rankedPause?.paused||aimSource==='move')return null;const n=Math.hypot(aim.x,aim.y)||1,p=aimSource==='mouse'&&pointer.active?pointerPoint():{x:me.x+aim.x/n*150,y:me.y+aim.y/n*150};return {...p,source:aimSource};}
  function houseCue(side,won){
   const house=TEAM[side]?.id;
   return house==='angel'?'mills':house==='custardia'||house==='rice'?house:won&&house?'victory':'courtyard';
  }
  function fieldOrder(mode,me){
   if(mode==='ctf')return flagTask(me)||{title:MODES.ctf[0],message:'Bring their flag back to your stand'};
   if(mode==='siege')return root.CKFactionArt.siegeTask(snap,me,Core.deliveryInterval(snap));
   const owner=snap.control?.owner;
   return {title:!owner?'Take the central square':owner===me?.team?'Defend the central square':'Retake the central square',
    message:'Knockouts also score'};
  }
  function flagTask(me){
   return me&&root.CKFactionArt.flagTask(snap.flags,me,Core.escorted(snap,me));
  }
  let bearing=null;
  function drawObjectiveMarkers(me){
   bearing=null;if(!me?.alive)return;
   const mode=snap.mode||modeSelect.value;
   const target=mode==='ctf'?flagTask(me):mode==='siege'?
    root.CKFactionArt.siegeTask(snap,me,Core.deliveryInterval(snap)):
    snap.control&&{...snap.control,team:me.team,label:'CENTRE'};
   if(!target)return;
   const dx=(target.x-camera.x)*zoom(),dy=(target.y-camera.y)*zoom();
   const a=Math.atan2(dy,dx),xLimit=Math.max(32,viewW/2-96);
   const inset=dy<0?(viewW<960?164:120):(viewW<960?208:132);
   const yLimit=Math.max(32,viewH/2-inset);
   const k=Math.min(xLimit/Math.max(1,Math.abs(dx)),yLimit/Math.max(1,Math.abs(dy)));
   if(k>=1)return;
   const px=viewW/2+dx*k;
   let py=viewH/2+dy*k;
   // Keep the bearing badge above the bell timer and the minimap.
   const mapWidth=minimapWidth();
   if(px>viewW-mapWidth-106)py=thumbs?.active?Math.max(py,mapWidth*9/16+150):Math.min(py,viewH-mapWidth*9/16-150);
   const color=TEAM[target.team||me.team].color;
   ctx.save();ctx.translate(px,py);ctx.rotate(a);ctx.fillStyle=color;
   ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(-5,-9);ctx.lineTo(-5,9);ctx.closePath();
   ctx.lineWidth=3;ctx.strokeStyle='#241617';ctx.stroke();ctx.fill();ctx.restore();
   ctx.save();ctx.font='bold 14px Nunito,sans-serif';ctx.textAlign='center';
   const label=target.label,width=Math.min(166,ctx.measureText(label).width+18);
   const centre=clamp(px,width/2+8,viewW-width/2-8);bearing={left:centre-width/2,right:centre+width/2,top:py-16,bottom:py+38};
   ctx.fillStyle='#2c181cf5';ctx.beginPath();ctx.roundRect(centre-width/2,py+14,width,24,6);ctx.fill();
   ctx.fillStyle=color;ctx.fillText(label,centre,py+31,width-14);ctx.restore();
  }
  // Keep the bell header and map below the knight at the south rail.
  // Camera scale changes twice, independently of the HTML layout.
  function minimapWidth(){return thumbs?.active&&viewH<520?118:viewW<800?140:viewW<1120?172:208;}
  // The little map is painted on a sheet of its own twenty times a second and laid down every frame.
  // A knight crosses less than half a pixel of it in that time.
  let radarTurn=0,radarKey='';
  function layMinimap(w,me){
   const width=minimapWidth(),height=width*w.height/w.width,x=viewW-width-16,y=thumbs?.active?(snap.bell?133:104):viewH-height-25,head=snap.bell?57:26;
   const left=Math.floor((x-9)*dpr)/dpr,top=Math.floor((y-head-3)*dpr)/dpr,wide=Math.ceil((width+20)*dpr),high=Math.ceil((height+head+14)*dpr),key=[left,top,wide,high,!!snap.bell].join();
   if(key!==radarKey||++radarTurn>2){
    const c=radar.getContext('2d');radarTurn=0;if(key!==radarKey){radar.width=wide;radar.height=high;radarKey=key;}
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,wide,high);c.setTransform(dpr,0,0,dpr,-left*dpr,-top*dpr);drawMinimap(w,me,c);
   }
   ctx.drawImage(radar,left,top,wide/dpr,high/dpr);
  }
  function drawMinimap(w,me,ctx){
   const width=minimapWidth(),height=width*w.height/w.width,x=viewW-width-16,y=thumbs?.active?(snap.bell?133:104):viewH-height-25;
   const sx=width/w.width,sy=height/w.height,mode=snap.mode||modeSelect.value,bell=snap.bell;
   const head=bell?57:26;
   ctx.save();ctx.fillStyle='#24161bf7';ctx.beginPath();ctx.roundRect(x-6,y-head,width+12,height+head+6,10);
   ctx.fill();ctx.strokeStyle='#d39355';ctx.lineWidth=2;ctx.stroke();
   ctx.fillStyle='#eee4cd';ctx.font='bold 13px Nunito,sans-serif';ctx.textAlign='left';
   ctx.fillText(Core.fields[mode].name.toUpperCase(),x+3,y-7,width-6);
   if(bell){
    const edge=bell.lane?'South':'North',hue=bell.owner?TEAM[bell.owner].color:'#ffe291';
    const label=bell.owner?edge+(me?.team===bell.owner?' · Rally':' · Enemy rush'):edge+(bell.contested?' · Tied':' bell');
    ctx.fillStyle=hue;ctx.font='16px "Lilita One",sans-serif';
    ctx.fillText(label,x+3,y-36,width-46);ctx.textAlign='right';
    ctx.fillText(Math.ceil(bell.left)+'s',x+width-3,y-36,36);
    ctx.fillStyle='#69433b';ctx.fillRect(x-5,y-29,width+10,3);
    ctx.fillStyle=hue;ctx.fillRect(x-5,y-29,(width+10)*Math.abs(bell.progress),3);
   }
   ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip();
   ctx.drawImage(mini,x,y,width,height);
   const vw=viewW/zoom()*sx,vh=viewH/zoom()*sy;
   const left=x+camera.x*sx-vw/2,top=y+camera.y*sy-vh/2;
   ctx.fillStyle='#fff4cc14';ctx.fillRect(left,top,vw,vh);
   ctx.strokeStyle='#fff2c89c';ctx.lineWidth=1.2;ctx.strokeRect(left,top,vw,vh);
   for(const b of snap.castles||[]){
    ctx.fillStyle=TEAM[b.team].color;ctx.fillRect(x+b.x*sx-5,y+b.y*sy-6,10,12);
   }
   for(const p of snap.players){
    if(!p.alive||p.id===me?.id)continue;
    circle(ctx,x+p.x*sx,y+p.y*sy,p.bot?1.6:2.2,TEAM[p.team].color);
   }
   if(mode==='ctf'){
    for(const f of snap.flags||[]){
     const fx=x+f.x*sx,fy=y+f.y*sy;
     ctx.fillStyle='#281820';ctx.fillRect(fx-2,fy-10,11,8);
     ctx.fillStyle=TEAM[f.team].color;ctx.fillRect(fx-1,fy-9,2,13);ctx.fillRect(fx,fy-9,8,6);
    }
   }else if(snap.control){
    const c=snap.control;
    circle(ctx,x+c.x*sx,y+c.y*sy,6,null,c.owner?TEAM[c.owner].color:'#eee1b2',2);
   }
   if(bell){
    const bx=x+bell.x*sx,by=y+bell.y*sy;
    if(bell.owner){
     const dir=bell.owner==='custardia'?1:-1,reach=width*.275;
     ctx.fillStyle=TEAM[bell.owner].color;ctx.fillRect(bx-reach,by-1.5,reach*2,3);
     CKTournamentArt.standard(ctx,TEAM[bell.owner].id,bx+dir*reach,by+2,28,0);
    }
    CKTournamentArt.piece(ctx,0,bx,by,22);
   }
   // Always draw our heading above the crowd, even under a carried standard.
   if(me?.alive){
    ctx.translate(clamp(x+me.x*sx,x+6,x+width-6),clamp(y+me.y*sy,y+6,y+height-6));
    ctx.rotate(me.angle||0);ctx.fillStyle='#fffef4';ctx.strokeStyle='#1f0e12';ctx.lineWidth=3;ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-5);ctx.lineTo(-3,0);ctx.lineTo(-5,5);ctx.closePath();
    ctx.stroke();ctx.fill();
   }
   ctx.restore();
  }
  const api={open,close,active:()=>opened,snapshot:()=>snap,destroy(){close();shell.remove();doc.removeEventListener('keydown',onKey,true);doc.removeEventListener('keyup',onKey,true);root.removeEventListener('gamepaddisconnected',padDeparted);root.removeEventListener('blur',loseFocus);root.removeEventListener('focus',regainFocus);doc.removeEventListener('visibilitychange',visibilityChanged);root.removeEventListener('pointerup',releaseMouse);root.removeEventListener('resize',resize);}};
  if(root.location&&/[?&]qa(?:=1)?(?:&|$)/.test(root.location.search))api.qa={captureMode(value){if(online||!state)return false;captureMode=!!value;return true;},captureStep(delta,inputs){if(online||!state||!captureMode)return false;let remaining=clamp(Number(delta)||0,0,1);while(remaining>1e-7){const dt=Math.min(remaining,1/60);Core.step(state,dt,inputs||{});remaining-=dt;}snap=Core.snapshot(state);draw(clamp(Number(delta)||0,0,1));refreshHUD();return true;},networkStats:()=>({...networkStats}),practiceState:()=>online?null:state,startPractice(config){if(!opened)open();config=config||{};if(config.mode)modeSelect.value=config.mode;if(config.teamSize)sizeSelect.value=String(config.teamSize);if(config.role)roleSelect.value=config.role;if(config.difficulty&&Object.hasOwn(DIFFICULTIES,config.difficulty))difficultySelect.value=config.difficulty;difficultySelect.onchange();modeSelect.onchange();roleSelect.onchange();startLocal();}};
  if(api.qa)Object.assign(api.qa,{readInput:()=>input(readPad(performance.now())),aimState:()=>({source:aimSource,x:aim.x,y:aim.y,padIndex,camera:{...camera},zoom:zoom(),mapWidth:minimapWidth(),width:viewW,height:viewH}),aimCue});
  return api;
 }
 root.CKMassBattleUI={connect,chooseEffect};
})(typeof globalThis!=='undefined'?globalThis:this);
