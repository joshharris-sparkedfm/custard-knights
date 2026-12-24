/* Isolated faction battles. The host owns this state; clients submit intentions only. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CKMassBattle = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const TEAMS = ['custardia', 'rice'], respawnSeconds = 5;
  // The arena and the field use the same sword data, movement and sweep.
  const swords = {light:{dur:.22,arc:2.8,a0:-1.4,reachM:1,dmg:1,kb:420,cd:.55,hitCd:.36,lunge:150},heavy:{dur:.3,arc:2.8,a0:-1.4,reachM:1.15,dmg:1,kb:820,cd:.7,hitCd:.5,lunge:240,guardBreak:true},stab:{dur:.18,arc:1.2,a0:-.6,reachM:1.5,dmg:1,kb:600,cd:.55,hitCd:.4,lunge:320},bash:{dur:.18,arc:1.0,a0:-.5,reachM:1.05,dmg:0,kb:650,cd:.5,hitCd:.5,lunge:200,guardBreak:true}};
  for (const spec of Object.values(swords)) Object.freeze(spec);
  const combat = Object.freeze({
    contact, contactOrder, offerReturn, sendBomb, flyBomb, swords: Object.freeze(swords), speed: 235, acceleration: 14, reach: 46,
    dashSpeed: 680, dashTime: .16, dashCooldown: .95, thrust: .12,
    shield: 1, parry: .12, guard: 1.5, guardLock: .8, bashCooldown: 1.2, edge: .06,
    fullDraw: .35, reachBonus: 1.3, finishPush: 700, riposteTime: 1.5,
    // Spend on the first accepted melee contact in sweep order. Reflections,
    // props and missed attacks never reach this point.
    takeCounter(p) {
      if (!(p.riposte > 1e-8)) return false;
      p.riposte = 0;
      return true;
    },
    // A player can answer a clean hit during its impact pause. Keep just
    // that next tap until the first legal frame. Misses keep the short buffer.
    followUp(p, cooldown) {
      if (!(p.cutLanded && p.combo > 0)) return .2;
      return Math.max(.2, Math.min(cooldown, swords.light.hitCd) + 1 / 60);
    },
    // A fresh press commits one blade strike. The trigger is spent until
    // release, even if a stun, guard or cooldown prevents the strike.
    landingBlade(p, press, held, dash, landed, cancel) {
      if (!held) p.waitForTrigger = false;
      if (cancel || !(dash || landed)) p.landingBlade = false;
      else if (press) {
        p.landingBlade = true;
        p.waitForTrigger = true;
      }
      return p.landingBlade && landed && !dash;
    },
    // Spend the last hit at windup. A missed swing therefore breaks the
    // chain. Only the first damaging contact can prime the next swing.
    beginCut(p, kind, now) {
      const age = now - p.comboT;
      const prior = age >= 0 && age < .8 ? p.combo || 0 : 0;
      p.cutStep = kind === 'light' ? prior + 1 : 0;
      p.combo = 0;
      p.cutLanded = false;
    },
    landCut(p, now) {
      if (!p.cutStep || p.cutLanded) return false;
      p.cutLanded = true;
      p.combo = p.cutStep === 3 ? 0 : p.cutStep;
      p.comboT = now;
      return true;
    },
    pace: (swing, block, charge) => (swing ? .6 : 1) * (block ? .45 : 1) * (charge ? .4 : 1),
    sweep: (spec, progress) => spec.arc * (1 - Math.pow(1 - progress, 3)),
  });
  const ROLES = {
    vanguard: { hp: 130, damage: 20, cooldown: 9 },
    ranger: { hp: 85, damage: 15, cooldown: 8 },
    engineer: { hp: 110, damage: 18, cooldown: 12 },
    support: { hp: 95, damage: 15, cooldown: 10 }
  };
  for (const role of Object.values(ROLES)) Object.assign(role,{speed:combat.speed,reach:combat.reach});
  const bombFuse = .72;
  const SWINGS = {arrow: { windup: .26, active: .04, recovery: .50, arc: .10 }};
  for (const [kind, spec] of Object.entries(swords)) {
    SWINGS[kind] = { ...spec, windup: combat.edge, active: spec.dur - 2 * combat.edge, recovery: combat.edge };
  }
  // Difficulty changes decisions, not health, movement, damage, range or cooldowns.
  const DIFFICULTIES = Object.freeze({
    easy: Object.freeze({ label: 'Easy', reaction: .50, jitter: .12, aimError: .24, lead: .05, guard: .15, heavy: .12, ability: .45, dash: .12, coordination: .15, humanPressure: 1 }),
    medium: Object.freeze({ label: 'Medium', reaction: .30, jitter: .08, aimError: .13, lead: .30, guard: .40, heavy: .25, ability: .72, dash: .30, coordination: .45, humanPressure: 2 }),
    hard: Object.freeze({ label: 'Hard', reaction: .18, jitter: .05, aimError: .065, lead: .65, guard: .68, heavy: .40, ability: .92, dash: .55, coordination: .75, humanPressure: 3 }),
    steve: Object.freeze({ label: 'STEVE (insane)', reaction: .10, jitter: .025, aimError: .025, lead: .88, guard: .88, heavy: .52, ability: 1, dash: .78, coordination: 1, humanPressure: 4 })
  });
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const number = (n, fallback) => typeof n === 'number' && Number.isFinite(n) ? n : fallback;
  const other = team => team === 'custardia' ? 'rice' : 'custardia';
  const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const facing = (a, b, arc) => Math.cos(a.angle) * (b.x - a.x) + Math.sin(a.angle) * (b.y - a.y) >= Math.sqrt(dist2(a, b)) * Math.cos(arc);
  function random(s) { let x = s._rng; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; s._rng = x >>> 0; return s._rng / 4294967296; }
  function roleFor(slot) { return ['vanguard', 'ranger', 'engineer', 'support', 'vanguard'][slot % 5]; }
  function castle(s, team) { return s.castles.find(c => c.team === team); }
  function flag(s, team) { return s.flags.find(f => f.team === team); }
  // Terrain is derived from the mode on the host, renderer and minimap alike.
  // Crossings stay open even when a squad chooses to wade.
  const fields = {
    brawl:{name:'Bramley Fair',lanes:[430,900,1370],rivers:[],road:86,tip:'The three paved lanes give a speed boost on the way to the market.'},
    ctf:{name:'Three Mills Ford',lanes:[330,900,1470],rivers:[1600],half:178,road:84,tip:'Cross at any of three bridges for speed. Wading through the river slows you down.'},
    siege:{name:'The Twin Locks',lanes:[430,900,1370],rivers:[930,2270],half:110,road:77,tip:'Use the drawbridges to cross both moats. Control the centre to press the attack.'}
  };
  // Keep the movement footprints and painted landmarks together.
  for(const [mode,f] of Object.entries(fields)){
    const locks=mode==='siege',fair=mode==='brawl',props=[];
    for(const side of [0,1])for(const y of [f.lanes[0],f.lanes[2]]){
      const put=(i,x,h,w,r)=>props.push(Object.freeze({i,x:side?3200-x:x,y:y+(y<900?h:-h),w,r}));
      for(const x of [612,1080,1340]){
        if(locks&&x===1080)continue;
        put(locks?6:fair?(x===612?10:2):x===1340?4:3,x,locks?201:fair?218:264,x===1340?197:160,locks?46:54);
      }
      if(!locks)put(fair?5:10,850,fair?216:254,155,54);
      if(locks)put(7,785,208,117,44);
    }
    f.props=Object.freeze(props);
  }
  for(const f of Object.values(fields)){Object.freeze(f.lanes);Object.freeze(f.rivers);Object.freeze(f);}
  Object.freeze(fields);
  function terrain(mode,x,y){
    const f=fields[mode];
    if(!f)return 1;
    const lane=Math.min(Math.abs(y-f.lanes[0]),Math.abs(y-900),Math.abs(y-f.lanes[2]))<=f.road;
    if(!f.rivers.length)return lane&&x>420&&x<2780&&Math.hypot(x-1600,y-900)>285?1.08:1;
    for(const cx of f.rivers)if(Math.abs(cx-x)<=f.half)return lane?1.14:.71;
    return 1;
  }
  // The front edge of each Blender terrace sits 222 units from the edge.
  // Leave a fighter's 14-unit radius between their feet and the masonry.
  const sideline=236;
  // Match-only service, independent of score, rewards and ladder points.
  // Freeze the same slot order as the final snapshot for a compact optional
  // result message. Never include these counters in live combat frames.
  const deeds=['repairs','siege','captures','returns','escort','square','healing','bells','parries'];
  function freshService(){return Object.fromEntries(deeds.map(k=>[k,0]));}
  function serviceRows(s){
    if(s?.status!=='finished')return;
    return s.players.map(p=>[p.id,...deeds.map(k=>{
      const n=p.service[k];
      return k==='escort'||k==='square'?Math.floor(n+1e-7):Math.round(n);
    })]);
  }
  function readService(s,rows){
    const out=new Map();
    if(s.status!=='finished'||!Array.isArray(rows)||rows.length!==s.players.length||rows.length>100)return out;
    for(const [i,row] of rows.entries()){
      if(!Array.isArray(row)||row.length!==deeds.length+1||row[0]!==s.players[i].id||
         !row.slice(1).every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000))return new Map();
      out.set(row[0],Object.fromEntries(deeds.map((k,j)=>[k,row[j+1]])));
    }
    return out;
  }
  function spawn(s, p) {
    const spec = ROLES[p.role];
    // Reserve the keep silhouette, its nameplate and the space over the gate.
    // Use two random draws per slot, including on a bot-to-player handover.
    const lane=p.slot%3,file=Math.floor(p.slot/3);
    let depth,side;
    if(lane===1){
      const front=s.teamSize===50?5:s.teamSize===20?3:0;
      if(file<front){
        depth=468;
        side=[0,-72,72,-144,144][file];
      }else{
        const n=file-front;
        depth=s.teamSize===4?280:421-Math.floor(n/2)*62;
        side=n%2?-230:230;
      }
    }else{
      const ranks=Math.ceil(Math.ceil((s.teamSize-lane)/3)/5);
      depth=174+(file%5)*65;
      side=(Math.floor(file/5)-(ranks-1)/2)*69;
    }
    const offset=depth+random(s)*8-4;
    p.x=p.team==='custardia'?offset:3200-offset;
    p.y=clamp(fields[s.mode].lanes[lane]+side+random(s)*8-4,sideline,s.world.height-sideline);
    p.angle = p.team === 'custardia' ? 0 : Math.PI; p.vx = 0; p.vy = 0;
    p.maxHp = spec.hp; p.hp = spec.hp; p.alive = true; p.respawn = 0;
    p.heavyBuffer = p.attackCd = p.bashCd = p.thrust = p.buffer = p.guardLock = p.charge = p.dashBuffer = 0;
    p.combo = p.cutStep = p.riposte = 0;
    p.stamina = 100; p.stun = 0; p.protection = 2.5; p.attack = null; p._skillAfter = null;
    p.triggerDown = p.waitForTrigger = p.landingBlade = false;
    p.guarding = false; p.dashing = false; p.dashTime = 0; p.dashCooldown = 0;
    p.abilityCooldown = 0; p.guardTime = 0; p.aiTimer = 0; p._ai = {}; p._aiTarget = null; p._intent = null;
  }
  // The simulation has two sides. A room binds the sides to two distinct
  // houses once. Old hosts can omit this and keep the original match.
  const houses=Object.freeze({
    custardia:Object.freeze({id:'custardia',name:'Custard Knights',short:'Custard',color:'#ffd376',icon:'◆'}),
    rice:Object.freeze({id:'rice',name:'Rice Pudding',short:'Rice',color:'#89d9ff',icon:'●'}),
    angel:Object.freeze({id:'angel',name:'Angel Delight',short:'Angel',color:'#ff98b7',icon:'✦'})
  });
  function matchup(a,b){
    if(typeof a!=='string'||!Object.hasOwn(houses,a))a='custardia';
    if(typeof b!=='string'||!Object.hasOwn(houses,b)||a===b)b=a==='custardia'?'rice':'custardia';
    return [a,b];
  }
  function create(options) {
    options = options || {};
    const size = [4, 20, 50].includes(options.teamSize) ? options.teamSize : 4;
    const mode = ['brawl', 'ctf', 'siege'].includes(options.mode) ? options.mode : 'brawl';
    const duration = clamp(number(options.duration, 600), 30, 3600);
    const legacyRating = number(options.rating, 1000);
    const difficulty = Object.hasOwn(DIFFICULTIES, options.difficulty) ? options.difficulty : options.difficulty === undefined && typeof options.rating === 'number' ? legacyRating <= 900 ? 'easy' : legacyRating < 1500 ? 'medium' : legacyRating < 2100 ? 'hard' : 'steve' : 'medium';
    const s = { version: 1, mode, teamSize: size, difficulty, duration, time: duration, elapsed: 0,
      status: 'playing', winner: null, finishReason: null, scores: { custardia: 0, rice: 0 },
      scoreLimit: mode === 'ctf' ? FLAGS : Math.max(60, size * 12),
      world: { width: 3200, height: 1800, obstacles: [] },
      control: { x: 1600, y: 900, radius: 190, progress: 0, owner: null, tick: 0 },
      bell: { x:1600, y:fields[mode].lanes[0], radius:112, lane:0, left:26,
        progress:0, owner:null, contested:false, turns:0 },
      delivery:null, standoff:0, hens:null, players: [], flags: [], castles: [], projectiles: [], effects: [],
      _rng: (number(options.seed, 12345) >>> 0) || 12345, _nextId: 0, _baseBotRating: clamp(legacyRating, 500, 2500) };
    for (const team of TEAMS) {
      s.castles.push({ team, x: team === 'custardia' ? 260 : 2940, y: 900, radius: 110,
        hp: keepHealth[size], maxHp: keepHealth[size], supplies:Math.round(keepHealth[size]*.28) });
      // Pull the flag stands clear of the wide respawn ranks in army battles.
      const offset=mode==='ctf' ? (size===50?780:size===20?620:420) : 420;
      const x = team === 'custardia' ? offset : 3200-offset;
      s.flags.push({ team, x, y: 900, homeX: x, homeY: 900, carrier: null, dropped: false, returnTimer: 0 });
      for (let slot = 0; slot < size; slot++) {
        const p = { id: (team === 'custardia' ? 'c-' : 'r-') + slot, slot, team,
          humanId: null, name: team === 'custardia' ? 'Custard ' + (slot + 1) : 'Rice ' + (slot + 1),
          bot: true, role: roleFor(slot), visor: 'closed', rating: s._baseBotRating, kills: 0, deaths: 0, score: 0, service: freshService() };
        spawn(s, p); s.players.push(p);
      }
    }
    return s;
  }
  function balanceBots(s) {
    const humans = s.players.filter(p => !p.bot);
    const mean = humans.length ? humans.reduce((sum, p) => sum + p.rating, 0) / humans.length : s._baseBotRating;
    for (const team of TEAMS) {
      const members = s.players.filter(p => p.team === team), bots = members.filter(p => p.bot);
      const humanTotal = members.filter(p => !p.bot).reduce((sum, p) => sum + p.rating, 0);
      const target = bots.length ? clamp((mean * s.teamSize - humanTotal) / bots.length, mean - 250, mean + 250) : mean;
      for (const p of bots) p.rating = clamp(Math.round(target), 500, 2500);
    }
  }
  function join(s, person) {
    if (!person || typeof person.id !== 'string' || !person.id.length || person.id.length > 80) return { ok: false, error: 'Invalid participant ID' };
    const existing = s.players.find(p => p.humanId === person.id);
    if (existing) return { ok: true, id: person.id, team: existing.team, slot: existing.id };
    if (s.status !== 'playing') return { ok: false, error: 'Match has ended' };
    const available = s.players.filter(p => p.bot);
    if (!available.length) return { ok: false, error: 'Match is full' };
    const rating = clamp(number(person.rating, 1000), 500, 2500);
    const counts = {}, totals = {};
    for (const team of TEAMS) {
      const hs = s.players.filter(p => p.team === team && !p.bot);
      counts[team] = hs.length; totals[team] = hs.reduce((sum, p) => sum + p.rating, 0);
    }
    let team = counts.custardia < counts.rice ? 'custardia' : counts.rice < counts.custardia ? 'rice' :
      Math.abs(totals.custardia + rating - totals.rice) <= Math.abs(totals.rice + rating - totals.custardia) ? 'custardia' : 'rice';
    // Preserve an active flag run whenever the assigned team has another
    // free slot. The last bot still yields its slot and drops the flag in place.
    const p = available.find(q => q.team === team && !hasFlag(s,q)) ||
      available.find(q => q.team === team) || available[0];
    dropFlag(s, p); s.projectiles = s.projectiles.filter(shot => shot.owner !== p.id); p.bot = false; p.humanId = person.id;
    p.name = String(person.name || 'Knight').replace(/[\x00-\x1f\x7f<>]/g, '').slice(0, 24) || 'Knight';
    p.rating = rating; p.service = freshService(); p.kills = 0; p.deaths = 0; p.score = 0; p.visor = person.visor === 'open' ? 'open' : 'closed';
    if (Object.hasOwn(ROLES, person.role)) p.role = person.role;
    spawn(s, p); balanceBots(s);
    return { ok: true, id: person.id, team: p.team, slot: p.id };
  }
  function leave(s, id) {
    const p = s.players.find(p => p.humanId === id);
    if (!p) return false;
    dropFlag(s, p); s.projectiles = s.projectiles.filter(shot => shot.owner !== p.id); p.bot = true; p.humanId = null; p.name = (p.team === 'custardia' ? 'Custard ' : 'Rice ') + (p.slot + 1);
    p.role = roleFor(p.slot); p.visor = 'closed'; p.service = freshService(); p.kills = 0; p.deaths = 0; p.score = 0;
    spawn(s, p); balanceBots(s); return true;
  }
  function effect(s, kind, x, y, radius, team, life) {
    if (s.effects.length < 96) s.effects.push({ id: ++s._nextId, kind, x, y, radius, team, life: life || .3 });
  }
  function dropFlag(s, p) {
    for (const f of s.flags) if (f.carrier === p.id) { f.carrier = null; f.x = p.x; f.y = p.y; f.dropped = true; f.returnTimer = 20; }
  }
  function resetFlag(f) { f.x = f.homeX; f.y = f.homeY; f.carrier = null; f.dropped = false; f.returnTimer = 0; }
  // A battle should outlast the walk to it. Bots alone take three to four minutes
  // over each of these, and in half of the flag battles the lead changes hands.
  const FLAGS = 7, keepHealth = Object.freeze({ 4: 2200, 20: 4200, 50: 2400 });
  function finish(s, winner, reason) { if (s.status === 'playing') { s.status = 'finished'; s.winner = winner; s.finishReason = reason; } }
  function hasFlag(s,p){
    return s.mode==='ctf' && (s.flags[0].carrier===p.id||s.flags[1].carrier===p.id);
  }
  function escorted(s,p){
    if(s.mode!=='ctf'||!hasFlag(s,p))return false;
    return s.players.some(q=>q!==p&&q.team===p.team&&q.alive&&dist2(p,q)<=160*160);
  }
  function blocks(target, attacker, directional) {
    if (!target.guarding || target.stamina <= 0) return false;
    // The tip can already be beside the shield by the time a tick samples it.
    // For arrows, face the incoming path. Explosions still use their centre.
    if (attacker.kind === 'arrow') return -Math.cos(target.angle - attacker.angle) >= Math.cos(combat.shield);
    return !directional || facing(target, attacker, combat.shield);
  }
  function breakGuard(s,p){
    if(p.guardLock>0)return;
    p.guardLock=combat.guardLock;p.stamina=0;p.guarding=false;
    effect(s,'guardBreak',p.x+16*Math.cos(p.angle),p.y+16*Math.sin(p.angle),28,p.team);
  }
  function damage(s, target, amount, attacker, directional, extraStun, sword, guarded) {
    if (!target.alive || target.protection > 0 || target.team === attacker.team) return false;
    if (s._pendingHits) { s._pendingHits.push({ target, amount, attacker, directional, extraStun, sword, guarded }); return true; }
    if (sword && target.dashTime > .06) return false;
    const blocked = guarded ?? blocks(target, attacker, directional);
    if (blocked && sword?.guardBreak) {
      breakGuard(s,target);
    } else if (blocked) {
      if (sword) attacker.combo = 0;
      if (target.guardTime < combat.parry && attacker.id && attacker.alive) {
        const angle = Math.atan2(attacker.y-target.y,attacker.x-target.x);
        attacker.vx=Math.cos(angle)*260;attacker.vy=Math.sin(angle)*260;
        attacker.stun = Math.max(attacker.stun, .5); attacker.attack = null;
        target.service.parries++;
        if (sword) target.riposte = combat.riposteTime;
        target.stamina = Math.min(100, target.stamina + 50 / combat.guard); effect(s, 'parry', target.x+16*Math.cos(angle), target.y+16*Math.sin(angle), 40, target.team); return false;
      }
      if (sword) {
        target.stamina = Math.max(0, target.stamina - 35 / combat.guard);
        attacker.attackCd = .6;
        if (!target.stamina) breakGuard(s,target);
        const dx=target.x-attacker.x,dy=target.y-attacker.y,d=Math.hypot(dx,dy)||1;
        attacker.vx-=200*dx/d;attacker.vy-=200*dy/d;
        target.vx+=100*dx/d;target.vy+=100*dy/d;
        effect(s,'block',target.x-16*dx/d,target.y-16*dy/d,24,target.team);
        return false;
      }
      target.stamina = Math.max(0, target.stamina - amount * 1.1); amount *= .30;
      if (target.stamina <= 0) { target.guarding = false; target.stun = .45; }
    }
    const counter = sword && combat.takeCounter(attacker);
    if (sword) {
      attacker.attackCd = Math.min(attacker.attackCd, sword.hitCd);
      if (!sword.dmg || counter) {
        const angle = Math.atan2(target.y-attacker.y,target.x-attacker.x);
        const third = sword === SWINGS.light && attacker.cutStep === 3;
        const push = (counter ? 1.5 : 1) * Math.max(sword.kb, third ? combat.finishPush : 0);
        target.vx += Math.cos(angle)*push; target.vy += Math.sin(angle)*push;
        if (counter && !sword.dmg && !blocked) effect(s,'riposte',target.x,target.y,24,attacker.team);
      }
      if (!sword.dmg) {
        target.stun = .22;
        return true;
      }
    }
    // These hits were gathered before any player was interrupted.
    // Award the same displacement in either seat order, never extra HP damage.
    let impact = counter ? 'riposte' : 'hit';
    if (sword === SWINGS.light) {
      const first = combat.landCut(attacker, s.elapsed);
      if (attacker.cutStep === 3 && !counter) {
        const angle = Math.atan2(target.y-attacker.y,target.x-attacker.x);
        target.vx += Math.cos(angle)*combat.finishPush;
        target.vy += Math.sin(angle)*combat.finishPush;
        if (first) impact = 'finish';
      }
    }
    const protectedRunner=escorted(s,target);
    if(protectedRunner)amount*=.75;
    target.hp = Math.max(0, target.hp - amount); target.stun = Math.max(target.stun, extraStun || (protectedRunner ? .04 : .10));
    if(!(blocked&&sword?.guardBreak))effect(s, impact, target.x, target.y, 24, attacker.team);
    if (target.hp <= 0) {
      target.alive = false; target.deaths++; target.respawn = respawnSeconds; target.attack = null; target.guarding = false; target.dashing = false;
      dropFlag(s, target);
      const owner = attacker.owner ? s.players.find(p => p.id === attacker.owner) : attacker;
      target._by = owner?.id || null; // for this machine's captions, never sent
      if (owner && owner.team === attacker.team) { owner.kills++; owner.score += 100; }
      if (s.mode !== 'ctf') s.scores[attacker.team]++;
      effect(s, 'defeat', target.x, target.y, 45, attacker.team, .6);
    }
    return true;
  }
  function castleDamage(s, c, amount, p) {
    if (s.mode !== 'siege' || c.team === p.team || c.hp <= 0) return;
    amount *= s.control.owner === p.team ? 1.3 : 1;
    if(s.teamSize===4)amount*=.77;
    p.service.siege+=Math.min(c.hp,amount);
    c.hp = Math.max(0, c.hp - amount); p.score += Math.round(amount);
    effect(s, 'siege', c.x, c.y, c.radius, p.team);
  }
  function projectile(s, p, kind, powered) {
    if (s.projectiles.length >= 160) return;
    const bomb = kind === 'bomb';
    s.projectiles.push({ id: ++s._nextId, owner: p.id, team: p.team, kind,
      x: p.x + Math.cos(p.angle) * 25, y: p.y + Math.sin(p.angle) * 25,
      angle: p.angle, speed: bomb ? 300 : 680, radius: bomb ? 9 : 5,
      life: bomb ? bombFuse : .9, damage: bomb ? 33 : powered ? 35 : 16, powered: !!powered, hit: [] });
  }
  function startAttack(p, now, kind, releaseCharge = 0) {
    combat.beginCut(p, kind, now);
    const spec = SWINGS[kind];
    p.protection = p.buffer = p.heavyBuffer = p.charge = p.thrust = 0;
    p.landingBlade = false;
    p.guarding = false;
    p.attackCd = spec.cd || 0;
    if (kind === 'bash') p.bashCd = combat.bashCooldown;
    p.vx += Math.cos(p.angle) * (spec.lunge || 0);
    p.vy += Math.sin(p.angle) * (spec.lunge || 0);
    p.attack = { kind, time: 0, angle: p.angle, hit: [], fired: false, phase: 'windup', progress: 0 };
    if (p.cutStep === 3) p.attack.finish = 1;
    if (releaseCharge > 0) p.attack.releaseCharge = releaseCharge;
  }
  // A single tick can cross several shoulders. Measure where the leading
  // edge first enters each silhouette. A close graze outside the arc
  // still counts for wide cuts, after any direct contacts.
  function contact(dx, dy, radius, reach, start, swept, close) {
    const d = Math.hypot(dx,dy);
    if (d > reach + radius) return null;
    const theta = Math.atan2(dy,dx) - start;
    const offset = Math.atan2(Math.sin(theta), Math.cos(theta));
    const padding = Math.asin(Math.min(1,radius/Math.max(1,d)));
    if (offset >= -padding && offset <= swept + padding)
      return { entry: Math.max(0,offset-padding), d };
    return d <= close && close > 0 ? { entry: Math.PI*2, d } : null;
  }
  function contactOrder(a,b) {
    return a.entry-b.entry || a.d-b.d || Number(b.guarded)-Number(a.guarded) ||
      (a.target && b.target ? Number(a.target.id>b.target.id)-Number(a.target.id<b.target.id) : 0);
  }
  // Both games gather shield contacts before moving the bomb. Only
  // one shield can claim it, even if both players act on the same tick.
  function offerReturn(b,p,angle,reach,start,swept,blocked) {
    if (b.returned) return;
    const dx=b.x-p.x,dy=b.y-p.y;
    const hit=contact(dx,dy,9,reach,start,swept,0);
    if (!hit) return;
    const bid={...hit,target:p,angle,guarded:false};
    if (b.bid && contactOrder(bid,b.bid)>=0) return;
    const n=Math.ceil(hit.d/5);
    for (let i=1;i<=n;i++) if (blocked(p.x+dx*i/n,p.y+dy*i/n)) return;
    b.bid=bid;
  }
  function sendBomb(b,now,life,blocked) {
    const {target,angle}=b.bid;
    delete b.bid;
    const speed=560,limit=speed*Math.min(.34,life);
    const dx=Math.cos(angle),dy=Math.sin(angle);
    let distance=0;
    while (distance<limit) {
      const next=Math.min(limit,distance+4);
      if (blocked(b.x+dx*next,b.y+dy*next)) break;
      distance=next;
    }
    b.returned=true;
    b.angle=angle;
    b.hop={start:now,duration:distance/speed,x:b.x,y:b.y};
    b.tx=b.x+dx*distance;b.ty=b.y+dy*distance;
    return target;
  }
  function flyBomb(b,now) {
    const h=b.hop,k=h.duration?clamp((now-h.start)/h.duration,0,1):1;
    b.x=h.x+(b.tx-h.x)*k;b.y=h.y+(b.ty-h.y)*k;
    b.z=k>=1?0:Math.sin(Math.PI*k)*110*h.duration;
  }
  function fieldWall(s,x,y) {
    return x<9||y<9||x>s.world.width-9||y>s.world.height-9||
      fields[s.mode].props.some(p=>(x-p.x)**2+(y-p.y)**2<(p.r+9)**2);
  }
  function queueCut(s,p,a,spec) {
    const charged = a.kind === 'heavy' && a.releaseCharge >= combat.fullDraw;
    const reach = combat.reach * spec.reachM * (charged ? combat.reachBonus : 1);
    const swept = combat.sweep(spec,a.progress),start=a.angle+spec.a0;
    const wide = a.kind !== 'bash' && a.kind !== 'stab';
    if (spec===SWINGS.bash) for (const b of s.projectiles) {
      // Never catch a shot in the tick in which it is created.
      if (b.kind==='bomb'&&b.life>0&&b.life<bombFuse&&b.team!==p.team)
        offerReturn(b,p,a.angle,reach,start,swept,(x,y)=>fieldWall(s,x,y));
    }
    const contacts=[];
    for (const q of s.players) {
      if (!q.alive || q.team===p.team || q.protection>0 || q.dashTime>.06 || a.hit.includes(q.id)) continue;
      const hit=contact(q.x-p.x,q.y-p.y,15,reach,start,swept,wide?36:0);
      if (hit) contacts.push({...hit,target:q,guarded:!q._abilityRequested&&blocks(q,p,true)});
    }
    if (s.mode==='siege' && spec.dmg) for (const c of s.castles) {
      if (c.team===p.team || a.hit.includes(c.team)) continue;
      const hit=contact(c.x-p.x,c.y-p.y,c.radius+15,reach,start,swept,wide?c.radius+36:0);
      if (hit) contacts.push({...hit,castle:c,guarded:false});
    }
    // Decide which contacts survive before damage changes a guard or
    // kills a participant. Opposing cuts still trade on the same tick.
    for (const hit of contacts.sort(contactOrder)) {
      if (hit.castle) {
        a.hit.push(hit.castle.team);
        s._pendingHits.push({castle:hit.castle,amount:a.kind==='heavy'?29:15,attacker:p});
        continue;
      }
      a.hit.push(hit.target.id);
      const amount=ROLES[p.role].damage*(a.kind==='heavy'?1.8:1);
      damage(s,hit.target,amount,p,true,0,spec,hit.guarded);
      if (hit.guarded && !spec.guardBreak) {
        a.phase='recovery';a.time=spec.dur-.04;
        a.phaseProgress=1-.04/spec.recovery;a.progress=a.time/spec.dur;
        p.attackCd=.6;
        break;
      }
    }
  }
  function ability(s, p) {
    if (p.abilityCooldown > 0 || p.stun > 0 || p.attack || p.dashing) return;
    p.abilityCooldown = ROLES[p.role].cooldown; p.protection = 0; p.guarding = false;
    if (p.role === 'ranger') projectile(s, p, 'arrow', true);
    if (p.role === 'engineer') {
      projectile(s, p, 'bomb', false);
      const home = castle(s, p.team);
      if (dist2(p, home) < 240 ** 2 && s.mode === 'siege') { const restored = Math.max(0,Math.min(55,home.supplies,home.maxHp-home.hp)); home.hp += restored; home.supplies-=restored; p.service.repairs+=restored; p.score += Math.round(restored * .5); effect(s, 'repair', home.x, home.y, 110, p.team, .7); }
    }
    if (p.role === 'support') {
      for (const q of s.players) if (q.alive && q.team === p.team && dist2(p, q) < 180 ** 2) { const restored = Math.min(32, q.maxHp - q.hp); q.hp += restored; if (q !== p) {p.service.healing+=restored; p.score += Math.round(restored * .5);} }
      effect(s, 'heal', p.x, p.y, 180, p.team, .7);
    }
    if (p.role === 'vanguard') {
      for (const q of s.players) if (q.alive && q.team !== p.team && dist2(p, q) < 110 ** 2 && facing(p, q, .8)) {
        damage(s, q, 12, p, true, .55);
      }
      effect(s, 'bash', p.x + Math.cos(p.angle) * 55, p.y + Math.sin(p.angle) * 55, 55, p.team);
    }
  }
  function advanceAttack(s, p, dt) {
    const a = p.attack;
    if (!a) return;
    const spec = SWINGS[a.kind]; a.time += dt;
    a.phase = a.time < spec.windup ? 'windup' : a.time < spec.windup + spec.active ? 'active' : 'recovery';
    a.phaseProgress = clamp(a.phase === 'windup' ? a.time / spec.windup : a.phase === 'active' ? (a.time - spec.windup) / spec.active : (a.time - spec.windup - spec.active) / spec.recovery, 0, 1);
    a.progress = clamp(a.time / (spec.windup + spec.active + spec.recovery), 0, 1);
    if (a.phase === 'active') {
      if (a.kind === 'arrow') { if (!a.fired) { projectile(s, p, 'arrow', false); a.fired = true; } }
      else queueCut(s,p,a,spec);
    }
    if (a.progress >= 1) p.attack = null;
  }
  function cleanInput(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    let x = clamp(number(raw.moveX, 0), -1, 1), y = clamp(number(raw.moveY, 0), -1, 1);
    const len = Math.hypot(x, y); if (len > 1) { x /= len; y /= len; }
    return { moveX: x, moveY: y, aimX: clamp(number(raw.aimX, 0), -1, 1), aimY: clamp(number(raw.aimY, 0), -1, 1),
      triggerDown: raw.triggerDown === true, triggerRestarted:raw.triggerRestarted===true,
      charging: raw.charging === true, attack: raw.attack === true, heavy: raw.heavy === true, guard: raw.guard === true, dash: raw.dash === true,
      ability: raw.ability === true, role: Object.hasOwn(ROLES, raw.role) ? raw.role : null };
  }
  function crossing(field,p,target,dx) {
    if (Math.abs(dx)<=100) return null;
    const dir=Math.sign(dx);
    for(let i=0;i<field.rivers.length;i++){
      const cx=field.rivers[i],approach=(cx-p.x)*dir;
      if(approach< -field.half||approach>580||(target.x-cx)*dir<0)continue;
      let lane=field.lanes[0],best=Infinity;
      for(let j=0;j<3;j++){
        const y=field.lanes[j],cost=Math.abs(p.y-y)+.18*Math.abs(target.y-y);
        if(cost<best){best=cost;lane=y;}
      }
      const drift=((p.slot%5)-2)*16;
      return {x:dir,y:clamp((lane+drift-p.y)/Math.max(50,approach-field.half),-1.45,1.45)};
    }
    return null;
  }
  function avoidProp(props,p,mx,my) {
    for(let j=0;j<props.length;j++){
      const b=props[j],x=b.x-p.x,y=b.y-p.y;
      if(Math.abs(x)>155||Math.abs(y)>155)continue;
      const along=x*mx+y*my,cross=x*my-y*mx;
      if(along>0&&along<=148&&Math.abs(cross)<=b.r+25)return cross>=0?1:-1;
    }
    return 0;
  }
  function botInput(s, p, dt) {
    p.aiTimer -= dt;
    if (p.aiTimer > 0) return p._ai;
    const profile = DIFFICULTIES[s.difficulty] || DIFFICULTIES.medium;
    const ratingScale = clamp(1 - (p.rating - 1000) / 6000, .75, 1.12);
    p.aiTimer = profile.reaction * ratingScale + random(s) * profile.jitter;
    const {target,enemy,goal,carrying,runner,engage,distance}=assignment(s,p,profile);
    const bell=s.bell;
    let dx = target.x - p.x, dy = target.y - p.y, d = Math.hypot(dx, dy) || 1;
    let mx = dx / d, my = dy / d;
    // Objective squads retain flank routes instead of becoming endless centre fights.
    if (goal!=='flank' && (!engage||carrying) && Math.abs(dx) > (runner || carrying ? 420 : 850) && (runner || carrying || Math.abs(p.x - 1600) > 650)) {
      const roads=fields[s.mode].lanes;
      // Split siege runners by slot. On the ford, use the flank nearest
      // the runner so neither side gets an opening detour across the map.
      const northFlank = s.mode==='ctf' ? p.y<900 : p.slot%4===1;
      const lane = goal==='bell' ? bell.y : carrying ? roads[p.y<900?0:2] :
        runner ? roads[northFlank?0:2] : roads[p.slot%3];
      my = clamp((lane - p.y) / 230, -1, 1); const length = Math.hypot(mx, my); mx /= length; my /= length;
    }
    const bridge=!engage&&crossing(fields[s.mode],p,target,dx);
    if(goal==='flank'&&Math.abs(dx)>85){
      // Follow the captured road, even if the nearest bridge is in the centre.
      const side=Math.sign(dx),align=clamp((target.y-p.y)/110,-1.8,1.8);
      mx=side/Math.hypot(1,align);my=align/Math.hypot(1,align);
    }
    else if(bridge){mx=bridge.x;my=bridge.y;}
    const reach = ROLES[p.role].reach;
    const stop = goal==='bell' ? 38 : target === s.control ? 70 : goal === 'support' ? 120 : goal === 'escort' ? 35 : target.radius ? target.radius + reach * .7 : target === enemy && p.role === 'ranger' ? 350 : target === enemy ? reach * .68 : 10;
    if (d < stop) { mx = 0; my = 0; }
    if (target === enemy && p.role === 'ranger' && d < 210) { mx = -dx / d; my = -dy / d; }
    const combat = engage ? enemy : target;
    let aimDx = combat.x - p.x, aimDy = combat.y - p.y;
    const aimDistance = Math.hypot(aimDx, aimDy) || 1;
    if (p.role === 'ranger' && engage) {
      const lead = Math.min(.75, .26 + aimDistance / 680) * profile.lead;
      aimDx += number(enemy.vx, 0) * lead; aimDy += number(enemy.vy, 0) * lead;
    }
    let aimAngle = Math.atan2(aimDy, aimDx) + (random(s) * 2 - 1) * profile.aimError * ratingScale;
    const attackThreat = engage && enemy.attack && enemy.attack.phase !== 'recovery' && aimDistance < 150 && facing(enemy, p, 1.5);
    let arrowThreat = null;
    if (profile.coordination >= .4) for (const shot of s.projectiles) {
      if (shot.team === p.team || shot.kind !== 'arrow' || dist2(shot, p) > 220 ** 2) continue;
      const along = (p.x - shot.x) * Math.cos(shot.angle) + (p.y - shot.y) * Math.sin(shot.angle);
      const across = Math.abs((p.x - shot.x) * Math.sin(shot.angle) - (p.y - shot.y) * Math.cos(shot.angle));
      if (along > 0 && across < 40) { arrowThreat = shot; break; }
    }
    const threat = attackThreat || arrowThreat;
    const guard = !!(threat && p.stamina >= 20 && random(s) < profile.guard);
    if (guard && arrowThreat) aimAngle = Math.atan2(arrowThreat.y - p.y, arrowThreat.x - p.x);
    const wantsAttack = engage && aimDistance < (p.role === 'ranger' ? 570 : reach + 26) || target.team && target.maxHp && target.team !== p.team && d < target.radius + reach;
    const opening = engage && (enemy.stun > .2 || enemy.guarding || enemy.attack && enemy.attack.phase === 'recovery');
    const heavy = !!(wantsAttack && !guard && (p.role !== 'ranger' || aimDistance < 80) && random(s) < profile.heavy * (opening ? 1.35 : .65));
    const needsHeal = p.role === 'support' && s.players.some(q => q.team === p.team && q.alive && q.hp < q.maxHp - 25 && dist2(p, q) < 180 ** 2);
    const repair = goal === 'repair' && d < 240;
    const useAbility = !!(p.abilityCooldown <= 0 && (needsHeal || repair || p.role === 'engineer' && (engage && aimDistance < 330 || goal === 'assault' && d < 340) || p.role === 'ranger' && engage || p.role === 'vanguard' && engage && aimDistance < 100) && random(s) < profile.ability);
    let dash = false;
    if(carrying&&p.dashCooldown<=0&&d>320&&!guard)dash=true;
    if (!p.attack && !carrying && p.dashCooldown <= 0 && !guard && random(s) < profile.dash) {
      if (threat && profile.coordination >= .4) {
        // Move across the incoming line, rather than dashing deeper into the attack.
        const sign = p.slot % 2 ? 1 : -1; mx = -Math.sin(aimAngle) * sign; my = Math.cos(aimAngle) * sign; dash = true;
      } else if (engage && aimDistance > 160 && aimDistance < 280 && p.role === 'vanguard') dash = true;
    }
    if (!dash && !guard && target === enemy && profile.coordination >= .7 && p.role !== 'ranger' && d < 160 && !p.attack) {
      const side = p.slot % 2 ? 1 : -1;
      mx += -Math.sin(aimAngle) * side * .35; my += Math.cos(aimAngle) * side * .35;
    }
    if(!engage&&(mx||my)){
      const turn=avoidProp(fields[s.mode].props,p,mx,my),tmp=mx;
      mx-=turn*my;my+=turn*tmp;
    }
    const movementLength = Math.hypot(mx, my); if (movementLength > 1) { mx /= movementLength; my /= movementLength; }
    p._intent = goal; p._aiTarget = engage ? enemy.id : null;
    p._ai = { moveX: mx, moveY: my, aimX: Math.cos(aimAngle), aimY: Math.sin(aimAngle),
      attack: !!(wantsAttack && !heavy && !guard && !useAbility), heavy: heavy && !useAbility, guard, dash,
      ability: useAbility };
    return p._ai;
  }
  function nearestOpponent(s,p,profile){
    let enemy=null,distance=Infinity,priority=Infinity;
    for (const q of s.players) if (q.alive && q.team !== p.team && q.protection <= 0) {
      const d = dist2(p, q);
      // A soft pressure budget limits dogpiles on humans without granting immunity:
      // a bot still defends itself against a human who comes within melee range.
      if (!q.bot && d > 135 ** 2) {
        let assigned = 0;
        for (const mate of s.players) if (mate !== p && mate.bot && mate.alive && mate.team === p.team && mate._aiTarget === q.id && dist2(mate, q) < 650 ** 2) assigned++;
        if (assigned >= profile.humanPressure) continue;
      }
      const carrier = hasFlag(s,q);
      const score = Math.sqrt(d) - profile.coordination * (carrier ? 180 : (1 - q.hp / q.maxHp) * 70);
      if (score < priority) { priority = score; distance = d; enemy = q; }
    }
    return {enemy,distance};
  }
  // The bell squad takes the side road once per capture. Their route
  // ends beyond the enemy bridge (or behind the square in the market).
  // No AI steering or speed overrides for human players.
  function muster(s,p,goal){
    const b=s.bell;
    if(!p.bot||p.slot%5!==2||b.owner!==p.team||p._crossed===b.turns||
       !['control','capture','assault'].includes(goal))return null;
    const dir=p.team==='custardia'?1:-1;
    const x=1600+dir*(s.mode==='siege'?834:s.mode==='ctf'?288:245);
    const y=b.y+((Math.floor(p.slot/5)%3)-1)*26;
    if((x-p.x)*dir<30||Math.abs(p.x-x)<72&&Math.abs(p.y-y)<73){
      p._crossed=b.turns;
      return null;
    }
    return {x,y};
  }
  function assignment(s,p,profile){
    let target = s.control, goal = 'control';
    const carrying = hasFlag(s,p);
    const runner = s.mode !== 'brawl' && (s.teamSize >= 20 ? p.slot % 2 === 1 : p.slot % 4 === 3);
    const {enemy,distance}=nearestOpponent(s,p,profile);
    if (s.mode === 'ctf') {
      const home = flag(s, p.team), away = flag(s, other(p.team));
      const thief = home.carrier ? s.players.find(q => q.id === home.carrier) : null;
      const escort = away.carrier ? s.players.find(q => q.id === away.carrier) : null;
      // In a 100-player stand-off, leave one squad to escort and send
      // the other two after the missing flag. Nearby allies always help.
      // Smaller armies do the same once a stand-off has set in.
      const recoverSquad=escort&&(s.teamSize===50||s.standoff>standoff.storm) ? p.slot%3!==1 : p.slot%3===0;
      if (carrying) {
        // Return to the socket even in a stand-off. The home flag moves with
        // its thief, so following it would pull both carriers into a duel.
        target={x:home.homeX,y:home.homeY}; goal='return';
      }
      else if ((thief || home.dropped) && (recoverSquad || dist2(p, thief || home) < 500 ** 2)) {
        target = thief || home; goal = thief ? 'intercept' : 'recover';
      } else if (escort && (p.slot % 3 !== 0 || p.role === 'support')) {
        const side = p.slot % 2 ? 1 : -1;
        const rank = Math.floor(p.slot/2)%4;
        const lead = (p.team==='custardia'?-1:1)*(95-rank*52);
        target = {x:clamp(escort.x+lead,30,3170),y:clamp(escort.y+side*(65+rank*21),30,1770)};
        goal = 'escort';
      } else { target = away; goal = 'capture'; }
    } else if (s.mode === 'siege') {
      target = p.slot % 5 === 0 && s.control.owner !== p.team ? s.control : castle(s, other(p.team));
      goal = target === s.control ? 'control' : 'assault';
      const home = castle(s, p.team);
      if (p.role === 'engineer' && home.supplies>0 && home.hp < home.maxHp * (.72 + profile.coordination * .20) && (p.slot % 2 === 0 || home.hp < home.maxHp * .35)) {
        target = home; goal = 'repair';
      }
    }
    // A small detachment goes for supplies. Never pull carriers, escorts or defenders away.
    const bell=s.bell;
    if (!bell.owner && p.slot%5===2 && !carrying && ['control','capture','assault'].includes(goal)) {
      target=bell; goal='bell';
    }
    if (p.role === 'support' && goal!=='bell' && !carrying && !runner && goal !== 'recover') {
      const injured = s.players.filter(q => q !== p && q.team === p.team && q.alive && q.hp < q.maxHp - 28 && dist2(p, q) < 600 ** 2)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || dist2(p, a) - dist2(p, b))[0];
      if (injured) { target = injured; goal = 'support'; }
    }
    const march=muster(s,p,goal);
    if(march){target=march;goal='flank';}
    const engage = !carrying && enemy && distance < (runner || ['flank','bell', 'repair', 'escort', 'support', 'recover'].includes(goal) ? 150 : p.role === 'ranger' ? 530 : 330) ** 2;
    if (engage && !runner && !carrying && !['flank', 'bell', 'repair', 'escort', 'support', 'recover', 'intercept'].includes(goal)) { target = enemy; goal = 'engage'; }
    return {target,enemy,goal,carrying,runner,engage,distance};
  }
  function movePlayer(s, p, input, dt) {
    p._abilityRequested = false;
    if (!p.alive || p.stun > 0 || input.guard || input.dash || p.dashing) p._skillAfter = null;
    if (!p.alive) {
      if (input.role) p.role = input.role;
      p.respawn = Math.max(0, p.respawn - dt); if (p.respawn <= 0) spawn(s, p); return;
    }
    p.stun = Math.max(0, p.stun - dt); p.protection = Math.max(0, p.protection - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt * (s.bell.owner===p.team ? 1.5 : 1)); p.abilityCooldown = Math.max(0, p.abilityCooldown - dt);
    for (const timer of ['attackCd','guardLock','riposte','bashCd','thrust','buffer','dashBuffer','heavyBuffer']) p[timer] = Math.max(0,p[timer]-dt);
    const ranger = p.role === 'ranger' && !p.bot;
    const press = input.attack && (!p.triggerDown || input.triggerRestarted);
    if (input.triggerRestarted) input.triggerRestarted = false;
    p.triggerDown = !!(input.attack || input.triggerDown);
    if (p.stun > 0) {
      p.thrust = 0; p.landingBlade = false;
      if (ranger) p.waitForTrigger = p.triggerDown;
      p.combo = 0; p.guarding = p.dashing = false; p.dashTime = p.buffer = p.heavyBuffer = p.charge = p.dashBuffer = 0; p.attack = null;
      p.vx *= 1-6*dt; p.vy *= 1-6*dt;
      p.x = clamp(p.x+p.vx*dt,30,s.world.width-30); p.y = clamp(p.y+p.vy*dt,30,s.world.height-30);
      return;
    }
    if (!p.attack && Math.hypot(input.aimX || 0, input.aimY || 0) > .05) p.angle = Math.atan2(input.aimY, input.aimX);
    const wasGuard = p.guarding;
    p.guarding = !!input.guard && !p.attack && !p.dashing && !p.guardLock && !p.charge;
    p.guardTime = p.guarding && wasGuard ? p.guardTime+dt : 0;
    p.stamina = clamp(p.stamina + (p.guarding ? -1 : 1)*100*dt/combat.guard,0,100);
    if (p.guarding && !p.stamina) breakGuard(s,p);
    if (input.dash) p.dashBuffer=.15;
    if (p.dashBuffer && !p.charge && p.dashCooldown <= 0) {
      p.dashBuffer=0; p.guarding=false;
      p.dashTime = combat.dashTime; p.dashCooldown = combat.dashCooldown;
      const len = Math.hypot(input.moveX,input.moveY);
      p.vx = (len > .1 ? input.moveX/len : Math.cos(p.angle))*combat.dashSpeed;
      p.vy = (len > .1 ? input.moveY/len : Math.sin(p.angle))*combat.dashSpeed;
    }
    p.dashing = p.dashTime > 0;
    const carrying = hasFlag(s,p);
    const speed = combat.speed * terrain(s.mode,p.x,p.y) * (carrying ? (escorted(s,p)?1.08:.94) : 1) * combat.pace(p.attack,p.guarding,p.charge);
    const f = p.dashing ? 0 : Math.min(1,combat.acceleration*dt);
    p.vx += (input.moveX*speed-p.vx)*f; p.vy += (input.moveY*speed-p.vy)*f;
    p.dashTime = Math.max(0,p.dashTime-dt);
    if (p.dashing && !p.dashTime) { p.thrust=combat.thrust; p.dashing=false; }
    // Tie one press to this exact attack. Only a naturally completed
    // recovery can hand it off to the next tick, before held fire resumes.
    if (p._skillAfter && p._skillAfter !== p.attack && p._skillAfter.progress < 1) p._skillAfter = null;
    if (!p.bot && input.ability && p.attack && p.abilityCooldown <= 0 && !input.guard && !input.dash && !p.dashing) p._skillAfter = p.attack;
    p._abilityRequested = !!(input.ability || p._skillAfter?.progress === 1) && p.abilityCooldown <= 0 && !p.attack && !p.dashing;
    if (!p.attack) p._skillAfter = null;
    // A release can arrive a few ticks before the host finishes recovery.
    // Remember it once, without shortening cooldowns or firing through a cancel.
    if (p.guarding || p.dashing || input.ability) p.heavyBuffer = 0;
    else if (input.heavy) p.heavyBuffer = .2;
    // A guard cancels a queued cut or arrow even during recovery. A new
    // attack with a raised shield still goes straight to the bash below.
    const interrupted = input.guard || p._abilityRequested || input.ability;
    const stab = ranger && combat.landingBlade(p, press, p.triggerDown, p.dashing,
      p.thrust > 0, interrupted);
    if (interrupted || ranger && (p.landingBlade || p.waitForTrigger)) p.buffer=0;
    else if (input.attack) p.buffer=p.role==='ranger'||p.bot||p.dashing ? .2 : combat.followUp(p,p.attackCd);
    else if (p.dashing) p.buffer=Math.min(.2,p.buffer);
    const ready = !p.attack && p.attackCd<=1e-7 && !p.guarding && !p.dashing && !p._abilityRequested;
    const held = p.charge;
    p.charge = input.charging && ready ? Math.min(1,p.charge+dt) : 0;
    if (input.attack && p.guarding && !p.bashCd && !p._abilityRequested) startAttack(p,s.elapsed,'bash');
    else if (ready && p.heavyBuffer) startAttack(p,s.elapsed,'heavy',held);
    else if (ready && stab) startAttack(p,s.elapsed,'stab');
    else if (ready && p.buffer && !p.charge) startAttack(p,s.elapsed,p.thrust && !ranger ? 'stab' : p.role==='ranger' ? 'arrow' : 'light');
    p.x = clamp(p.x+p.vx*dt,30,s.world.width-30); p.y = clamp(p.y+p.vy*dt,30,s.world.height-30);
  }
  function arrowContacts(s, shot) {
    let contacts;
    for (const q of s.players) if (q.alive && q.team !== shot.team && !shot.hit.includes(q.id) && dist2(q, shot) < 24 ** 2) {
      (contacts ||= []).push(q);
    }
    if (!contacts) return shot;
    // Resolve the closest contact along the flight path first, independent of roster order.
    if (contacts.length > 1) {
      const dx = Math.cos(shot.angle), dy = Math.sin(shot.angle);
      contacts.sort((a, b) => (a.x - b.x) * dx + (a.y - b.y) * dy || a.slot - b.slot);
    }
    for (const q of contacts) {
      if (!shot.returned && q.protection <= 0 && q.guardTime < combat.parry && blocks(q, shot, true)) {
        q.service.parries++;
        effect(s, 'parry', q.x-16*Math.cos(shot.angle), q.y-16*Math.sin(shot.angle), 40, q.team);
        // A piercing hit already queued this tick still belongs to the shooter.
        // Replace the flight in its slot, keeping its ID, remaining life and hits.
        return { ...shot, returned: true, owner: q.id, team: q.team, angle: q.angle };
      }
      shot.hit.push(q.id); damage(s, q, shot.damage, shot, true);
      if (!shot.powered || shot.hit.length >= 2) { shot.life = 0; break; }
    }
    return shot;
  }
  function advanceProjectiles(s, dt) {
    for (let i = 0; i < s.projectiles.length; i++) {
      const shot = s.projectiles[i];
      if (shot.bid) {
        const defender=sendBomb(shot,-shot.life,shot.life,(x,y)=>fieldWall(s,x,y));
        shot.owner=defender.id;shot.team=defender.team;
        effect(s,'volley',shot.x,shot.y,28,shot.team);
      }
      shot.life-=dt;
      if (shot.hop) flyBomb(shot,-shot.life);
      else {
        shot.x+=Math.cos(shot.angle)*shot.speed*dt;
        shot.y+=Math.sin(shot.angle)*shot.speed*dt;
      }
      if (shot.kind === 'bomb') {
        if (shot.life <= 0) {
          for (const q of s.players) if (q.alive && q.team !== shot.team && dist2(q, shot) < 120 ** 2) damage(s, q, shot.damage, shot, true);
          const owner = s.players.find(p => p.id === shot.owner);
          if (owner) for (const c of s.castles) if (dist2(c, shot) < (c.radius + 90) ** 2) castleDamage(s, c, 22, owner);
          effect(s, 'blast', shot.x, shot.y, 120, shot.team, .5);
        }
      } else {
        s.projectiles[i] = arrowContacts(s, shot);
        if (s.projectiles[i] === shot && shot.life > 0) for (const c of s.castles) if (c.team !== shot.team && dist2(c, shot) < c.radius ** 2) {
          const owner = s.players.find(p => p.id === shot.owner); if (owner) castleDamage(s, c, 6, owner); shot.life = 0; break;
        }
      }
      if (shot.x < 0 || shot.y < 0 || shot.x > s.world.width || shot.y > s.world.height) shot.life = 0;
    }
    s.projectiles = s.projectiles.filter(p => p.life > 0);
  }
  // A four-second uncontested hold opens the bakery for one team. The
  // next bell always moves to the opposite lane, even after a stalemate.
  function supperBell(s,dt) {
    const b=s.bell;
    b.left=Math.max(0,b.left-dt);
    if(b.left<1e-7){
      b.lane=2-b.lane; b.y=fields[s.mode].lanes[b.lane]; b.turns++;
      b.left=26; b.owner=null; b.progress=0; b.contested=false;
      return;
    }
    if(b.owner)return;
    let gold=false,rice=false;
    for(const p of s.players){
      if(!p.alive||dist2(p,b)>b.radius*b.radius)continue;
      if(p.team==='custardia')gold=true;else rice=true;
    }
    b.contested=gold&&rice;
    if(b.contested)return;
    if(!gold&&!rice){
      b.progress=Math.sign(b.progress)*Math.max(0,Math.abs(b.progress)-dt/6);
      return;
    }
    b.progress=clamp(b.progress+(gold?dt:-dt)/4,-1,1);
    if(Math.abs(b.progress)<.9999999)return;
    b.owner=gold?'custardia':'rice'; b.progress=gold?1:-1; b.left=12;
    for(const p of s.players){
      if(p.team!==b.owner||!p.alive)continue;
      p.hp=Math.min(p.maxHp,p.hp+18);
      if(dist2(p,b)<=b.radius*b.radius){p.score+=50;p.service.bells++;}
    }
    if(s.mode==='siege'){
      const keep=castle(s,b.owner);
      keep.supplies=Math.min(Math.round(keep.maxHp*.28),keep.supplies+Math.round(keep.maxHp*.035));
    }
    effect(s,'heal',b.x,b.y,b.radius,b.owner,1);
  }
  // A full army can screen both bridges indefinitely. Only its second
  // half accelerates delivery and only while a faction controls the square.
  function deliveryInterval(s){return s.teamSize===50&&s.elapsed>=240?8:12;}
  function updateSquare(s,dt){
    const control = s.control;
    const counts = { custardia: 0, rice: 0 };
    for (const p of s.players) if (p.alive && dist2(p, control) <= control.radius ** 2) counts[p.team]++;
    const delta = counts.custardia - counts.rice;
    if (delta) control.progress = clamp(control.progress + Math.sign(delta) * dt / 6 * Math.min(3, Math.abs(delta)), -1, 1);
    if (control.progress >= 1) control.owner = 'custardia';
    else if (control.progress <= -1) control.owner = 'rice';
    else if (control.owner === 'custardia' && control.progress < .01 || control.owner === 'rice' && control.progress > -.01) control.owner = null;
    if(control.owner)for(const p of s.players){
      if(p.alive&&p.team===control.owner&&dist2(p,control)<=control.radius**2)p.service.square+=dt;
    }
    if (s.mode === 'brawl' && control.owner) {
      control.tick += dt; if (control.tick >= 5) { control.tick -= 5; s.scores[control.owner]++; }
    } else if(s.mode==='siege'&&control.owner){
      // Holding the bakery square powers a pie delivery. A launched pie
      // finishes its flight even if the defenders retake the square.
      control.tick+=dt;
      if(control.tick>=deliveryInterval(s)-1e-7){
        control.tick=0;
        s.delivery={team:control.owner,left:2};
      }
    } else control.tick = 0;
    if(s.delivery){
      s.delivery.left-=dt;
      if(s.delivery.left<=0){
        const base=castle(s,other(s.delivery.team));
        base.hp=Math.max(0,base.hp-Math.round(base.maxHp*(s.teamSize===50 ? .165 : .09)));
        effect(s,'siege',base.x,base.y,base.radius*1.6,s.delivery.team,1);
        s.delivery=null;
      }
    }
  }
  // With both flags away from home nobody can score, and an army that hides its
  // prize in a crowd can keep it that way for minutes. Nearly every fair scrap
  // is settled in 15 seconds. After that both armies storm, and at 25 the hens
  // have both flags off both sides on the same tick. They drop them together
  // on the middle bridge, the same run for everybody.
  // The carrier's name travels in the ordinary flag record, so older clients cope.
  const standoff=Object.freeze({storm:15,hens:25,trip:3.2,carrier:'hen'});
  function fetchFlags(s,dt){
    const h=s.hens,u=clamp((h.t+=dt)/standoff.trip,0,1),k=u*u*(3-2*u);
    s.flags.forEach((f,i)=>{
      // Side by side across the bridge, so neither army has the shorter reach.
      const to=i?926:874,from=h.from[i];
      f.x=from.x+(1600-from.x)*k;f.y=from.y+(to-from.y)*k;
      if(u<1)return;
      f.x=1600;f.y=to;f.carrier=null;f.dropped=true;f.returnTimer=20;
      effect(s,'hens',f.x,f.y,60,f.team,.9);
    });
    if(u>=1)s.hens=null;
  }
  function watchStandoff(s,dt){
    s.standoff=s.flags.every(f=>f.carrier||f.dropped)?s.standoff+dt:0;
    if(s.standoff<standoff.hens-1e-7)return;
    s.standoff=0;s.hens={t:0,from:s.flags.map(f=>({x:f.x,y:f.y}))};
    for(const f of s.flags){f.carrier=standoff.carrier;f.dropped=false;f.returnTimer=0;effect(s,'hens',f.x,f.y,60,f.team,.9);}
  }
  function advanceFlags(s,dt){
    if(s.hens){fetchFlags(s,dt);return;}
    watchStandoff(s,dt);
    if(s.hens)return;
    // Settle both stands before scoring either run. A same-tick return
    // permits a capture, and a same-tick theft blocks it on either team.
    let returning=null;
    for (const f of s.flags) {
      if (f.carrier) {
        const p = s.players.find(p => p.id === f.carrier);
        if (!p || !p.alive) { f.carrier = null; f.dropped = true; f.returnTimer = 20; continue; }
        for(const q of s.players)if(q!==p&&q.alive&&q.team===p.team&&dist2(p,q)<=160**2)q.service.escort+=dt;
        f.x = p.x; f.y = p.y;
        const home = flag(s, p.team);
        if ((p.x - home.homeX) ** 2 + (p.y - home.homeY) ** 2 < 65 ** 2) {
          // With both flags carried neither side can score.
          if(returning)return;
          returning={p,f,home};
        }
      } else {
        if (f.dropped) { f.returnTimer -= dt; if (f.returnTimer <= 0) resetFlag(f); }
        const nearby = s.players.filter(p => p.alive && dist2(p, f) < 43 ** 2);
        // A defender touching a dropped flag wins a simultaneous recovery/pickup.
        const defender = nearby.find(p => p.team === f.team);
        if (f.dropped && defender) { defender.score += 75; defender.service.returns++; resetFlag(f); }
        else { const p = nearby.find(p => p.team !== f.team); if (p) { f.carrier = p.id; f.dropped = false; f.returnTimer = 0; p.protection = 0; p.dashCooldown=0; } }
      }
    }
    if(returning&&!returning.home.carrier&&!returning.home.dropped){
      const {p,f}=returning;
      s.scores[p.team]++;p.score+=500;p.service.captures++;
      effect(s,'capture',p.x,p.y,100,p.team,1);resetFlag(f);
    }
  }
  function objectives(s, dt) {
    supperBell(s,dt);
    if(s.mode==='ctf')advanceFlags(s,dt);
    else updateSquare(s,dt);
    if (s.mode === 'siege') {
      const cDown = castle(s, 'custardia').hp <= 0, rDown = castle(s, 'rice').hp <= 0;
      if (cDown || rDown) finish(s, cDown && rDown ? 'draw' : cDown ? 'rice' : 'custardia', 'castle');
    } else {
      const cWon = s.scores.custardia >= s.scoreLimit, rWon = s.scores.rice >= s.scoreLimit;
      if (cWon || rWon) finish(s, cWon && rWon ? 'draw' : cWon ? 'custardia' : 'rice', s.mode === 'ctf' ? 'flags' : 'score');
    }
    if (s.time <= 0) {
      let difference = s.scores.custardia - s.scores.rice;
      if (s.mode === 'siege') difference = castle(s, 'custardia').hp - castle(s, 'rice').hp || difference;
      finish(s, difference === 0 ? 'draw' : difference > 0 ? 'custardia' : 'rice', 'time');
    }
  }
  function separate(s) {
    const ps = s.players;
    for (let i = 0; i < ps.length; i++) if (ps[i].alive) for (let j = i + 1; j < ps.length; j++) if (ps[j].alive) {
      const a = ps[i], b = ps[j], dx = b.x - a.x;
      if(dx>=28||dx<=-28)continue;
      const dy=b.y-a.y, d2=dx*dx+dy*dy;
      if (d2 >= 28 ** 2) continue;
      const d = Math.sqrt(d2), ux = d > .001 ? dx / d : a.id < b.id ? 1 : -1, uy = d > .001 ? dy / d : 0, push = (28 - d) * .32;
      a.x = clamp(a.x - ux * push, 30, s.world.width - 30); b.x = clamp(b.x + ux * push, 30, s.world.width - 30);
      a.y = clamp(a.y - uy * push, 30, s.world.height - 30); b.y = clamp(b.y + uy * push, 30, s.world.height - 30);
    }
  }
  function clearFootprints(s){
    const props=fields[s.mode].props;
    for(let i=0;i<s.players.length;i++){
      const p=s.players[i];if(!p.alive)continue;
      // Resolve after all movement, including knockback and crowd separation.
      p.y=clamp(p.y,sideline,s.world.height-sideline);
      for(let j=0;j<props.length;j++){
        const b=props[j],x=p.x-b.x,r=b.r+14;
        if(Math.abs(x)>=r)continue;
        const y=p.y-b.y;
        if(Math.abs(y)>=r)continue;
        const d=Math.sqrt(x*x+y*y);
        if(d<r){p.x=b.x+(d?x/d:1)*r;p.y=b.y+(d?y/d:0)*r;}
      }
    }
  }
  function step(s, delta, inputs) {
    if (!s || s.status !== 'playing') return s;
    let remaining = clamp(number(delta, 0), 0, .1);
    if (!remaining) return s;
    inputs = inputs && typeof inputs === 'object' ? inputs : {};
    const humanInputs = new Map();
    for (const p of s.players) if (!p.bot) humanInputs.set(p.id, cleanInput(Object.hasOwn(inputs, p.humanId) ? inputs[p.humanId] : null));
    while (remaining > 1e-7 && s.status === 'playing') {
      const dt = Math.min(remaining, 1 / 60, s.time); remaining -= dt;
      s.elapsed += dt; s.time = Math.max(0, s.duration - s.elapsed);
      // Everyone reads the same positions, guards and attack phases for this
      // tick. Moving a human first used to give later bots a frame of warning.
      for (const p of s.players) if (p.bot) botInput(s, p, dt);
      for (const p of s.players) movePlayer(s, p, p.bot ? p._ai : humanInputs.get(p.id), dt);
      separate(s);
      clearFootprints(s);
      // Resolve simultaneous contacts together, so roster order cannot cancel the
      // opposing faction's attack before it receives its turn to simulate.
      s._pendingHits = [];
      for (const p of s.players) if (p.alive) { if (p._abilityRequested) ability(s, p); advanceAttack(s, p, dt); }
      advanceProjectiles(s, dt);
      const hits = s._pendingHits; s._pendingHits = null;
      for (const hit of hits) {
        if (hit.castle) castleDamage(s,hit.castle,hit.amount,hit.attacker);
        else damage(s, hit.target, hit.amount, hit.attacker, hit.directional, hit.extraStun, hit.sword, hit.guarded);
      }
      objectives(s, dt);
      for (const e of s.effects) e.life -= dt;
      s.effects = s.effects.filter(e => e.life > 0);
    }
    return s;
  }
  function snapshot(s) {
    return { version: s.version, mode: s.mode, teamSize: s.teamSize, difficulty: s.difficulty, duration: s.duration,
      time: s.time, elapsed: s.elapsed, status: s.status, winner: s.winner, finishReason: s.finishReason,
      scores: { ...s.scores }, scoreLimit: s.scoreLimit,
      world: { width: s.world.width, height: s.world.height, obstacles: [] }, control: { ...s.control }, bell: { ...s.bell }, delivery:s.delivery?{...s.delivery}:null,
      players: s.players.map(p => ({ id: p.id, humanId: p.humanId, name: p.name, bot: p.bot, team: p.team, role: p.role, visor: p.visor,
        x: p.x, y: p.y, vx: p.vx, vy: p.vy, angle: p.angle, hp: p.hp, maxHp: p.maxHp, alive: p.alive, respawn: p.respawn,
        charge: p.charge, stamina: p.stamina, guardLock: Math.round(p.guardLock*100)/100, riposte: Math.round(p.riposte*100)/100, stun: p.stun, protection: p.protection, guarding: p.guarding, dashing: p.dashing,
        abilityCooldown: p.abilityCooldown, dashCooldown: p.dashCooldown, kills: p.kills, deaths: p.deaths, score: p.score,
        attack: p.attack ? { kind: p.attack.kind, phase: p.attack.phase, phaseProgress: p.attack.phaseProgress, progress: p.attack.progress, angle: p.attack.angle,
          elapsed: p.attack.time, windup: SWINGS[p.attack.kind].windup, active: SWINGS[p.attack.kind].active,
          recovery: SWINGS[p.attack.kind].recovery,
          ...(p.attack.finish ? {finish:1} : {}),
          ...(p.attack.releaseCharge ? {releaseCharge:p.attack.releaseCharge} : {}) } : null })),
      flags: s.flags.map(f => ({ ...f })), castles: s.castles.map(c => ({ ...c })),
      projectiles: s.projectiles.map(p => ({ id: p.id, team: p.team, x: p.x, y: p.y, angle: p.angle, kind: p.kind, radius: p.radius, ...(p.hop?{z:Math.round(p.z)}:{}) })),
      effects: s.effects.map(e => ({ ...e })) };
  }
  // Keep deadlines on the original time grid even when a frame or timer is late.
  // Stale inputs are never replayed after a pause.
  function inputClock(hz) {
    if (!(hz > 0 && Number.isFinite(hz))) throw new RangeError('Invalid input rate');
    const period = 1000 / hz;
    let next = null, missed = 0;
    return {
      reset(now) { next = now; missed = 0; },
      due(now) {
        if (next == null) next = now;
        if (now + 0.001 < next) return false;
        const skipped = Math.floor((now + 0.001 - next) / period);
        missed += skipped;
        next += (1 + skipped) * period;
        return true;
      },
      wait(now) { return Math.max(0, next - now); },
      get missed() { return missed; }
    };
  }
  return Object.freeze({ inputClock, combat, standoff, serviceRows, readService, respawnSeconds, houses, matchup, fields, terrain, escorted, deliveryInterval, create, join, leave, step, snapshot, difficulties: DIFFICULTIES, roles: Object.freeze(ROLES), swings: Object.freeze(SWINGS) });
});
