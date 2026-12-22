window.CKCupUI={mount({root,localKeys,isHost,canLeave=()=>false,canReplay=()=>true,onLeave,keysFor=()=>null,onReady,onNext,onExit,onReplay,mapName,mapThumb}){
 const view=document.createElement('div');view.id='cupResults';view.className='overlay';view.hidden=true;
 const panel=document.createElement('div');panel.className='panel wide honours';view.append(panel);root.append(view);
 const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const button=(text,fn)=>{const b=make('button',text,'btn');b.type='button';b.onclick=fn;return b;};
 function render(state){
  if(!state){view.hidden=true;return;}
  const focus=document.activeElement?.dataset.cupFocus,led=document.activeElement?.dataset.led!==undefined;
  panel.replaceChildren();
  const done=state.status==='complete',winnerKeys=CKCup.winners(state),mine=localKeys(),order=CKCup.standings(state);
  const names=keys=>state.players.filter(p=>keys.includes(p.key)).map(p=>p.name).join(' & ');
  const leaders=order.filter(p=>p.points===order[0].points);
  const intro=done?names(winnerKeys)+(winnerKeys.length>1?' share the trophy.':(names(winnerKeys)==='You'?' take the trophy.':' takes the trophy.')):
   leaders.length===1?order[0].name+(order[0].name==='You'?' lead with ':' leads with ')+order[0].points+(order[0].points===1?' point.':' points.'):
    leaders.length+' knights share the lead.';
  const ledger=make('div',undefined,'ledger'),nextRound=make('section',undefined,'cupRight');
  view.classList.toggle('complete',done);view.classList.toggle('solo',!!state.solo);
  panel.append(ledger,nextRound);
  ledger.append(make('div','Custard Cup · '+CKCup.rounds[state.round].name,'billing'),
   make('h2',done?(winnerKeys.length===1?'Cup champion':'Cup champions'):'Round '+(state.round+1)+' of 3 done'),make('p',intro,'cupLead'));
  const last=state.history.at(-1);
  const table=make('table'),head=make('tr');table.setAttribute('aria-label','Cup standings');
  for(const t of ['Knight','Round','Total',...(state.solo?[]:['Ready'])])head.append(make('th',t));
  table.append(head);
  for(const p of order){
   const row=make('tr'),points=last?.points.find(r=>r.key===p.key);
   row.classList.toggle('mine',mine.includes(p.key));row.dataset.key=p.key;
   row.append(make('td',p.name+(p.connected?'':' · left')),make('td',points?'+'+points.points:'—'),make('td',String(p.points)));
   if(!state.solo){
    const status=make('td',done?'—':!p.connected?'Seat vacant':p.away?'Away':state.ready[p.key]?'Ready!':'Choosing…');
    if(p.connected&&mine.includes(p.key)&&!p.peer&&canLeave()){
     const leave=button('Leave seat',()=>onLeave(p.key));leave.dataset.cupFocus=p.key+'-leave';status.append(leave);
    }
    row.append(status);
   }
   table.append(row);
  }
  ledger.append(table);
  if(order.length>4){
   const expand=button('Full standings',()=>{
    const full=table.classList.toggle('all');
    expand.textContent=full?'Show leaders':'Full standings';
    expand.setAttribute('aria-expanded',String(full));
   });
   expand.classList.add('fullTable');expand.setAttribute('aria-expanded','false');ledger.append(expand);
  }
  if(!done)ledger.append(make('p',state.solo?'Beat the same seven rivals across all three rounds. First place earns 7 points, second 6 and so on. Ties share a place.':'First place earns '+Math.min(7,state.players.length)+', and every place after that one fewer. Bots never score.','note'));
  if(last?.mode==='hotpie')ledger.append(make('p','Hot Pie places whoever lasted longest first.','note'));
  if(last?.awards.length){
   ledger.append(make('h3','Mischief awards'));
   for(const a of last.awards)ledger.append(make('p',a.title+' · '+names(a.keys)+' · '+a.value+' '+a.unit,'note'));
  }
  const stage=make('div',undefined,'rostrum'),c=make('canvas');c.id='cupCast';c.width=800;c.height=600;
  c.setAttribute('aria-label',done?'Cup winners':'Your Cup knights');stage.append(c);
  if(done)nextRound.append(stage);
  else{
   const choices=CKCup.options(state),locals=state.players.filter(p=>p.connected&&!p.away&&mine.includes(p.key));
   nextRound.append(make('div','Up next · Round '+(state.round+2)+' of 3','billing'),make('h3',choices[0].name),
    make('p',state.solo?'Pick the arena, then ready up.':'Vote for an arena, then ready up. The first arena wins a tied vote.','note'));
   const previews=make('div',undefined,'cupMaps');
   for(const choice of choices){const img=mapThumb(choice.map);img.setAttribute('aria-label',mapName(choice.map));previews.append(img);}
   nextRound.append(previews);
   for(const p of locals){
    const row=make('div',undefined,'field');
    const keys=keysFor(p.key);row.classList.toggle('shared',locals.length>1);
    if(!state.solo){
     const who=make('b',p.name);row.append(who);
     if(keys){
      const hint=make('span',undefined,'cupKeys');
      hint.append(make('kbd',keys[0]),make('kbd',keys[1]),' Vote ',make('kbd',keys[2]),' Ready');who.append(hint);
     }
    }
    const actions=make('div',undefined,'row');
    choices.forEach((choice,i)=>{
     // Pressing the arena you already chose changes nothing, so it keeps you ready.
     const b=button(mapName(choice.map),()=>onReady(p.key,i,!!state.ready[p.key]&&(state.votes[p.key]||0)===i));
     b.setAttribute('aria-pressed',String((state.votes[p.key]||0)===i));b.dataset.cupFocus=p.key+'-vote-'+i;actions.append(b);
    });
    const ready=button(state.ready[p.key]?'You’re in!':'Ready!',()=>onReady(p.key,state.votes[p.key]||0,!state.ready[p.key]));
    ready.classList.add('cupReady');ready.setAttribute('aria-pressed',String(!!state.ready[p.key]));
    ready.dataset.cupFocus=p.key+'-ready';actions.append(ready);row.append(actions);nextRound.append(row);
   }
   if(!locals.length)nextRound.append(make('p',isHost()?'No local seats remain in this Cup. Vacant seats can join the next Cup.':'You joined after this Cup began. You can join the next Cup.','note'));
   if(!state.players.some(p=>p.connected))nextRound.append(make('p','Every Cup entrant has left. Leave Cup to return to the room.','note'));
  }
  const prize=make('div');prize.id='cupPrizes';nextRound.append(prize);
  const actions=make('div',undefined,'row podiumActions');
  if(isHost()){
   const next=button(done?'Play another Cup':'Start round '+(state.round+2),done?onReplay:onNext);next.classList.add('big');
   next.disabled=done?!canReplay():!CKCup.canAdvance(state);next.dataset.cupFocus='next';actions.append(next);
   if(!done&&!next.disabled)for(const [kind,key]of [['kbm','Enter'],['pad','A']]){
    const cap=make('kbd',key);cap.dataset.in=kind;cap.setAttribute('aria-hidden','true');next.append(cap);
   }
  }
  const exit=button('Leave Cup',onExit);exit.dataset.back='';actions.append(exit);panel.append(actions);
  view.hidden=false;
  const restore=[...panel.querySelectorAll('[data-cup-focus]')].find(b=>b.dataset.cupFocus===focus);
  // Everyone is in: the highlight moves from the votes to the button that starts the round.
  const start=panel.querySelector('[data-cup-focus=next]:enabled');
  if(!done&&start&&(led||/-(vote-\d|ready)$/.test(focus||''))){
   start.dataset.led='';start.onblur=()=>{delete start.dataset.led;};start.focus();
  }else if(restore&&!restore.disabled)restore.focus();
 }
 return {render,hide:()=>{view.hidden=true;},view};
}};
