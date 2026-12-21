'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Battle = require('../game/mass-battle.js');
const Wire = require('../game/mass-battle-wire.js');
const copy = obj => JSON.parse(JSON.stringify(obj));

test('wire deltas reconstruct exact core snapshots across all modes, roles and periodic baselines', () => {
  for (const mode of ['brawl', 'ctf', 'siege']) {
    const state = Battle.create({ mode, teamSize: 50, seed: 612 });
    Battle.join(state, { id: 'person', name: 'Human', role: 'ranger' });
    const encoder = Wire.createEncoder(), decoder = Wire.createDecoder();
    let fulls = 0, deltas = 0, encodedBytes = 0, fullBytes = 0;
    for (let i = 0; i < 210; i++) {
      Battle.step(state, .05, { person: { moveX: 1, moveY: 0, aimX: 1, aimY: 0, attack: true, ability: i % 20 === 0 } });
      const expected = Battle.snapshot(state), message = encoder.encode(expected);
      if (message.type === 'snapshot') fulls++; else deltas++;
      encodedBytes += JSON.stringify(message).length;
      fullBytes += JSON.stringify(expected).length;
      const actual = decoder.apply(copy(message));
      assert.equal(JSON.stringify(actual), JSON.stringify(expected), `${mode} frame ${i} lossless reconstruction`);
      // A caller modifying its rendered state cannot corrupt the decoder baseline.
      actual.players[0].hp = -999;
    }
    assert.equal(fulls, 2);
    assert.equal(deltas, 208);
    assert.ok(encodedBytes < fullBytes * .55, `${mode} steady-state wire saves at least 45%`);
  }
});

test('new joins/reconnects use canonical full baseline then ordered roster deltas', () => {
  const state = Battle.create({ teamSize: 4 }), encoder = Wire.createEncoder(), original = Wire.createDecoder();
  original.apply(encoder.encode(Battle.snapshot(state)));
  Battle.join(state, { id: 'new', role: 'support' });
  const newClient = Wire.createDecoder();
  assert.equal(newClient.apply(encoder.full()).players.some(p => p.humanId === 'new'), false);
  const joined = encoder.encode(Battle.snapshot(state));
  assert.deepEqual(newClient.apply(joined), original.apply(joined));
  Battle.leave(state, 'new');
  const disconnected = encoder.encode(Battle.snapshot(state));
  assert.deepEqual(newClient.apply(disconnected), copy(Battle.snapshot(state)));
  newClient.reset();
  assert.equal(newClient.apply(disconnected), null);
  assert.deepEqual(newClient.apply(encoder.full()), copy(Battle.snapshot(state)));
});

test('missing, duplicate and malformed deltas preserve baseline until explicit full recovery', () => {
  const state = Battle.create({ teamSize: 4 }), encoder = Wire.createEncoder(), decoder = Wire.createDecoder();
  const first = encoder.encode(Battle.snapshot(state));
  decoder.apply(first);
  Battle.step(state, .05, {}); const missed = encoder.encode(Battle.snapshot(state));
  Battle.step(state, .05, {}); const afterGap = encoder.encode(Battle.snapshot(state));
  assert.equal(decoder.apply(afterGap), null);
  assert.deepEqual(decoder.apply(encoder.full()), copy(Battle.snapshot(state)));
  assert.equal(decoder.apply(afterGap), null);
  assert.equal(decoder.apply(missed), null);
  Battle.step(state, .05, {}); const next = encoder.encode(Battle.snapshot(state));
  for (const bad of [
    { ...next, wire: 2 }, { ...next, base: -1 }, { ...next, seq: Infinity },
    { ...next, patch: { p: [[-1, 0, 'bad']], t: [] } },
    { ...next, patch: { p: [[0, '__proto__', {}]], t: [] } },
    { ...next, patch: { p: [[0, 6, Infinity]], t: [] } },
    { ...next, patch: { p: [[0, 6, 1, 6, 2]], t: [] } },
    { ...next, patch: { p: Array.from({ length: 101 }, () => [0, 6, 2]), t: [] } },
    { ...next, patch: { p: [], t: [[15, Array(161).fill([])]] } },
    { ...next, patch: { p: [], t: [[12, []]] } },
  ]) assert.equal(decoder.apply(bad), null);
  assert.deepEqual(decoder.apply(next), copy(Battle.snapshot(state)), 'bad messages did not damage baseline');
  assert.equal({}.polluted, undefined);
});

test('unsupported/full malformed state fails closed, legacy full snapshots remain readable', () => {
  const state = Battle.snapshot(Battle.create({ teamSize: 4 })), decoder = Wire.createDecoder();
  assert.deepEqual(decoder.apply({ type: 'snapshot', state }), copy(state));
  assert.equal(decoder.apply({ type: 'snapshot', wire: 2, seq: 1, state }), null);
  assert.equal(decoder.apply({ type: 'snapshot', state: { ...state, version: 99 } }), null);
  assert.equal(decoder.apply({ type: 'snapshot', state: { ...state, players: [] } }), null);
  assert.equal(decoder.apply({ type: 'snapshot', state: { ...state, projectiles: Array(161).fill({}) } }), null);
  assert.equal(decoder.apply({ type: 'snapshot', state: { ...state, world: { width: 1e20, height: 10, obstacles: [] } } }), null);
});

test('decoder copies every mutable snapshot branch and isolates caller and packet changes', () => {
  const encoder = Wire.createEncoder(), decoder = Wire.createDecoder();
  const state = Battle.snapshot(Battle.create({ mode: 'ctf', teamSize: 4 }));
  state.players[0].attack = { kind: 'light', phase: 'windup', elapsed: 0 };
  state.projectiles = [{ id: 1, team: 'rice', x: 1, y: 2, angle: 0, kind: 'arrow', radius: 3 }];
  state.effects = [{ id: 1, kind: 'heal', x: 1, y: 2, radius: 3, team: null, life: 1 }];
  const full = encoder.encode(state), expected = copy(state), rendered = decoder.apply(full);
  const corrupt = snapshot => {
    snapshot.players[0].attack.elapsed = 999;
    snapshot.players[1].hp = -100;
    snapshot.world.width = 1;
    snapshot.world.obstacles.push({ x: 1 });
    snapshot.scores.rice = 999;
    snapshot.control.x = -1;
    snapshot.flags[0].x = -1;
    snapshot.castles[0].hp = -1;
    snapshot.projectiles[0].x = -1;
    snapshot.effects[0].life = -1;
  };
  corrupt(rendered); corrupt(full.state);
  const next = decoder.apply(encoder.encode(state));
  assert.deepEqual(next, expected);
  corrupt(next);
  assert.deepEqual(decoder.apply(encoder.encode(state)), expected);
});

test('decoder retains JSON optional-field and signed-zero compatibility', () => {
  const state = Battle.snapshot(Battle.create({ teamSize: 4 }));
  state.difficulty = undefined;
  state.players[0].visor = undefined;
  state.players[0].x = -0;
  state.players[0].attack = { kind: 'light', phase: 'windup', elapsed: -0, angle: undefined };
  state.control.progress = -0;
  const decoder = Wire.createDecoder();
  const actual = decoder.apply({ type: 'snapshot', state });
  assert.deepEqual(actual, copy(state));
  assert.equal(Object.hasOwn(actual, 'difficulty'), false);
  assert.equal(Object.hasOwn(actual.players[0], 'visor'), false);
  assert.equal(Object.hasOwn(actual.players[0].attack, 'angle'), false);
  assert.equal(Object.is(actual.players[0].x, -0), false);
  assert.equal(Object.is(actual.players[0].attack.elapsed, -0), false);
});

test('invalid final patch fields cannot mutate an earlier valid baseline branch', () => {
  const state = Battle.snapshot(Battle.create({ teamSize: 4 })), encoder = Wire.createEncoder(), decoder = Wire.createDecoder();
  const full = encoder.encode(state); decoder.apply(full);
  const valid = encoder.encode(state);
  const malformed = { ...valid, patch: { p: [[0, 25, ['light', 'windup', 0, 0, 0, 0, .1, .1, .2]], [1, 6, Infinity]], t: [] } };
  assert.equal(decoder.apply(malformed), null);
  assert.deepEqual(decoder.apply(valid), copy(state));
});

test('supper bell and siege delivery survive delta reconstruction and reject invalid shapes',()=>{
 const s=Battle.create({mode:'siege'}),enc=Wire.createEncoder(),dec=Wire.createDecoder();
 const snap=()=>Battle.snapshot(s);
 const legacy=snap();delete legacy.bell;delete legacy.delivery;assert.ok(Wire.validate(legacy));
 const first=dec.apply(enc.encode(snap()));first.bell.progress=8;
 s.delivery={team:'rice',left:1};s.bell.lane=2;s.bell.y=1370;
 const view=dec.apply(enc.encode(snap()));assert.deepEqual(view.delivery,s.delivery);assert.equal(view.bell.progress,0);
 view.delivery.left=90;s.bell.progress=.75;
 assert.equal(dec.apply(enc.encode(snap())).delivery.left,1);
 s.delivery=null;assert.equal(dec.apply(enc.encode(snap())).delivery,null);
 for(const obj of [{...snap(),delivery:{team:'rice',left:99}},{...snap(),bell:{...s.bell,contested:3}},{...snap(),bell:{...s.bell,owner:'bogus'}}])assert.equal(Wire.validate(obj),false);
});
test('appearance codes are bounded, complete and independent of combat',()=>{
 const style={helm:'riceGuard',plume:'brush',metal:'dark',emblem:'sun',cape:'burntToast',blade:'goldenWhisk'};
 assert.equal(Wire.packLook({...style,damage:999,role:'ranger',color:'malformed'}),'742776');
 assert.deepEqual(Wire.unpackLook('742776'),style);
 assert.ok(Object.isFrozen(Wire.unpackLook('742776')));
 assert.equal(Wire.packLook({kit:{metal:'gold'},house:'rice',helm:'unknown'}),'001000');
 for(const bad of [null,[],42,{},'','0000000','00000','00000\n','000007','003000','850000','123456','__proto__'])assert.equal(Wire.unpackLook(bad),null);
 assert.equal(Wire.readLooks([['name','000000'],['invalid','999999'],[null,'000000'],['long'.repeat(30),'000000']]).size,1);
 assert.equal(Wire.readLooks(Array(101).fill(['over','000000'])).size,0);
});
test('every clothing combination has one stable six-digit code',()=>{
 const seen=new Set();
 for(let i=0;i<53760;i++){
  let n=i;
  const code=[8,5,3,8,8,7].map(radix=>{const digit=n%radix;n=Math.floor(n/radix);return digit}).join('');
  assert.equal(Wire.packLook(Wire.unpackLook(code)),code);seen.add(code);
 }
 assert.equal(seen.size,53760);
});

test('a released sword preserves its exact draw through baseline and delta snapshots', () => {
  for (const [mode, ticks] of [['brawl', 2], ['ctf', 10], ['siege', 41]]) {
    const s = Battle.create({mode, teamSize: 4, seed: 5});
    Battle.join(s, {id: 'p1', name: 'Lead', role: 'vanguard'});
    const p = s.players.find(p => p.humanId === 'p1');
    const encoder = Wire.createEncoder(), decoder = Wire.createDecoder();
    const frame = () => decoder.apply(copy(encoder.encode(Battle.snapshot(s))));
    for (let i=0; i<ticks; i++) Battle.step(s, 1/60, {p1:{charging:true}});
    const held = p.charge;
    assert.ok(Math.abs(held-ticks/60)<1e-6);
    assert.equal(frame().players.find(q => q.id===p.id).charge, held);
    Battle.step(s, 1/60, {p1:{heavy:true}});
    assert.equal(p.charge, 0);
    const delta = frame();
    assert.deepEqual(delta, copy(Battle.snapshot(s)));
    const actor = delta.players.find(q => q.id===p.id);
    assert.equal(actor.attack.kind,'heavy');
    assert.equal(actor.attack.phase,'windup');
    assert.equal(actor.attack.releaseCharge, held);
    assert.deepEqual(Wire.createDecoder().apply(copy(encoder.full())), delta);
    for (const invalid of [-1,1.01,Infinity,'1',null]) {
      actor.attack.releaseCharge = invalid;
      assert.equal(Wire.validate(delta), false);
    }
    actor.attack.releaseCharge = held;
    actor.attack.kind = 'light';
    assert.equal(Wire.validate(delta), false);
    delete actor.attack.releaseCharge;
    assert.equal(Wire.validate(delta), true);
    Battle.step(s, .05, {});
    assert.equal(p.attack.phase,'active');
    for (let i=0; i<8; i++) Battle.step(s, .1, {});
    Battle.step(s, 1/60, {p1:{attack:true}});
    const next = frame().players.find(q => q.id===p.id);
    assert.equal(next.attack.kind, 'light');
    assert.equal(next.attack.releaseCharge, undefined);
  }
});

test('a ready and then spent counter survives field deltas and rejects impossible durations',()=>{
 const s=Battle.create({mode:'siege',teamSize:50,seed:24});
 const encoder=Wire.createEncoder(),decoder=Wire.createDecoder();
 for(const t of [0,1.5,.82,0]){
  s.players[99].riposte=t;
  const frame=Battle.snapshot(s);
  assert.equal(decoder.apply(copy(encoder.encode(frame))).players[99].riposte,t);
  for(const bad of [-1,1.51,null,'1',NaN]){
   frame.players[99].riposte=bad;assert.equal(Wire.validate(frame),false);
  }
 }
});

test('a returned bomb gains and loses height on the same stream as ordinary ground shots',()=>{
  const s=Battle.create({teamSize:4}),enc=Wire.createEncoder(),dec=Wire.createDecoder();
  const bomb={id:1,team:'rice',x:400,y:650,angle:0,radius:9,kind:'bomb'};
  const arrow={...bomb,id:2,kind:'arrow',radius:5};
  for(const z of [undefined,21,37,0,null]){
    const f=Battle.snapshot(s);
    f.projectiles=z===null?[arrow]:[z===undefined?bomb:{...bomb,team:'custardia',z},arrow];
    assert.deepEqual(dec.apply(copy(enc.encode(f))).projectiles,f.projectiles);
  }
  for(const bad of [{...arrow,z:1},{...bomb,z:-1},{...bomb,z:39},{...bomb,z:NaN}])
    assert.equal(Wire.validate({...Battle.snapshot(s),projectiles:[bad]}),false);
});
