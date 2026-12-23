// Synthetic sessions. The page cannot reach a real peer via this socket.
const assert=require('node:assert/strict');
module.exports=async({send,run,snap,sleep,errors})=>{
 const old=process.argv.includes('--record-only'),small=process.argv.includes('--small');
 await send('Emulation.setDeviceMetricsOverride',{width:small?800:1280,height:small?600:720,deviceScaleFactor:1,mobile:false});
 await run(`(()=>{
  window.WebSocket=class {
   constructor(){window.peer=this;this.readyState=1;this.sent=[]}
   send(str){this.sent.push(JSON.parse(str).type)}
   receive(data){this.onmessage({data:JSON.stringify(data)})}
   close(){this.readyState=3}
   drop(){this.close();this.onclose?.()}
  };
  CK.toMenu();CK.massBattle().open();
  window.hall=document.querySelector('.ck-battle-setup');
  window.modal=document.querySelector('.ck-battle-modal');
  window.clickText=(box,t)=>[...box.querySelectorAll('button')].find(n=>n.textContent===t).click();
  window.joinTest=()=>{
   hall.querySelector('[data-pick=size] [data-piece="4"]').click();
   hall.querySelector('.ck-battle-friends').open=hall.querySelector('.ck-battle-online').open=true;
   const select=hall.querySelector('[aria-label="Online playlist"]');
   select.value='ranked';select.dispatchEvent(new Event('change'));
   hall.querySelector('[aria-label="Player access key"]').value='fixture';
   hall.querySelector('input[type=url]').value='ws://localhost:8787';
   clickText(hall,'Find private ladder match');
   peer.onopen();
   peer.receive({type:'welcome',houses:['angel','rice'],protocol:1,ranked:true,sessionId:'local-test',room:'test'});
   const s=CKMassBattle.create({teamSize:4,mode:'ctf'});
   CKMassBattle.join(s,{id:'other',name:'Visitor'});CKMassBattle.join(s,{id:'local-test',name:'Host'});
   window.line=CKMassBattle.snapshot(s);
   const me=s.players.find(p=>p.humanId==='local-test');
   if(me.service){me.service.returns=2;me.service.escort=37;s.status='finished';window.reportRows=CKMassBattle.serviceRows(s);}
   peer.receive({type:'snapshot',state:line});
  };
  window.whistle=test=>{
   line.status='finished';line.winner='custardia';line.finishReason='flags';line.scores.custardia=3;
   const service=test==='confirmed'?window.reportRows:test==='quiet'?[['bad']]:undefined;
   peer.receive({type:'snapshot',state:line,service});peer.sent.length=0;
  };
 })()`);
 for(const test of ['immediate','confirmed','quiet']){
  await run('joinTest()');await sleep(400);
  await run("whistle("+JSON.stringify(test)+");"+(test==='immediate'?"peer.drop();":"")+"0");
  await sleep(700);
  if(test==='confirmed')await run("peer.receive({type:'rating',ranked:true,room:'test',eligible:true,changes:{before:1000,after:991,delta:-9}});peer.drop();0");
  if(test==='quiet')await sleep(6200);
  // The Herald finishes his line before the result comes up.
  for(let i=0;i<40&&!await run("!modal.hidden&&!!modal.querySelector('.ck-triumph')");i++)await sleep(100);
  await sleep(140);
  const row=await run(`(()=>{
   const text=modal.textContent,c=modal.querySelector('.ck-battle-card'),r=c.getBoundingClientRect();
   return {fits:r.top>=0&&r.bottom<=innerHeight&&c.scrollHeight<=c.clientHeight+1,late:text.includes('host has not reported'),result:!!modal.querySelector('.ck-triumph'),inputs:peer.sent.filter(x=>x==='input').length,
    service:modal.querySelector('.ck-triumph .ck-service')?.textContent,
    saved:text.includes('Rating saved'),pending:text.includes('Rating result unconfirmed'),
    interrupted:text.includes('Connection interrupted'),winner:modal.querySelector('h2')?.textContent,
    score:modal.querySelector('.ck-verdict')?.textContent,side:line.players.find(e=>e.humanId==='local-test').team};
  })()`);
  console.log(test,JSON.stringify(row));await snap(test);
  if(!old){
   assert.ok(row.result&&!row.interrupted&&row.fits,JSON.stringify(row));
   assert.equal(row.service,test==='confirmed'?'2 flags returned  ·  37s escorting':undefined);
   assert.equal(row.inputs,0);assert.equal(row.winner,'Angel Delight wins');
   assert.equal(row.saved,test==='confirmed');
   assert.equal(row.pending,test==='immediate');
   assert.equal(row.score,'Flags · Angel 3  –  0 Rice');
   assert.equal(row.late,test==='quiet');
   if(test==='quiet'){
    // A stale replay cannot reopen a finished battle. The host can
    // still confirm a late rating and update the private records.
    await run(`peer.receive({type:'snapshot',state:{...line,status:'playing',winner:null}});
     peer.receive({type:'rating',ranked:true,room:'test',eligible:true,changes:{before:1100,after:1094,delta:-6}});
     peer.receive({type:'leaderboard',ranked:true,mode:'ctf',teamSize:4,entries:[{name:'Visitor',rating:1234,matches:8}]});0`);
    await sleep(250);
    assert.deepEqual(await run("[CK.massBattle().snapshot().status,modal.textContent.includes('1094'),modal.textContent.includes('Visitor · 1234'),peer.sent.includes('input')]"),['finished',true,true,false]);
    await snap('late');
   }
  }
  await run("clickText(modal,'Choose another battle')");
 }
 assert.deepEqual(errors,[]);
};
