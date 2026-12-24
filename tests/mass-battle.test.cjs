'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const battle = require('../game/mass-battle.js');

function seconds(state, count, inputs = {}) {
  for (let i = 0; i < Math.ceil(count * 60); i++) battle.step(state, 1 / 60, inputs);
}
function fixture(mode = 'brawl') {
  const s = battle.create({ mode, teamSize: 4, seed: 11 });
  for (const p of s.players) {
    p.bot = false; p.humanId = p.id; p.alive = false; p.respawn = 999; p.protection = 0;
  }
  const a = s.players[0], b = s.players[4];
  Object.assign(a, { alive: true, x: 1000, y: 900, angle: 0, protection: 0 });
  Object.assign(b, { alive: true, x: 1070, y: 900, angle: Math.PI, protection: 0 });
  return { s, a, b };
}

test('all advertised sizes and modes produce complete stable faction rosters', () => {
  for (const teamSize of [4, 20, 50]) for (const mode of ['brawl', 'ctf', 'siege']) {
    const s = battle.create({ teamSize, mode });
    assert.equal(s.players.length, teamSize * 2);
    assert.equal(new Set(s.players.map(p => p.id)).size, teamSize * 2);
    assert.equal(s.players.filter(p => p.team === 'custardia').length, teamSize);
    assert.ok(s.players.every(p => p.bot && p.alive && p.hp > 0));
    assert.equal(s.castles.length, 2); assert.equal(s.flags.length, 2);
  }
});

test('four named profiles preserve combat stats and legacy numeric practice selection', () => {
  for (const difficulty of ['easy', 'medium', 'hard', 'steve']) for (const mode of ['brawl', 'ctf', 'siege']) for (const teamSize of [4, 20, 50]) {
    const s = battle.create({ difficulty, mode, teamSize });
    assert.equal(s.difficulty, difficulty); assert.equal(battle.snapshot(s).difficulty, difficulty);
    assert.ok(s.players.every(p => p.hp === battle.roles[p.role].hp));
    assert.equal(s.players.length, teamSize * 2);
  }
  assert.equal(battle.create().difficulty, 'medium');
  assert.equal(battle.create({ difficulty: '__proto__' }).difficulty, 'medium');
  for (const [rating, expected] of [[800, 'easy'], [1200, 'medium'], [1600, 'hard'], [2300, 'steve']]) assert.equal(battle.create({ rating }).difficulty, expected);
});

test('harder profiles make faster, more precise decisions without stat bonuses', () => {
  const timings = [], errors = [];
  for (const difficulty of ['easy', 'medium', 'hard', 'steve']) {
    const { s, a, b } = fixture(); s.difficulty = difficulty; a.bot = true; a.role = 'ranger'; b.x = 1400;
    battle.step(s, 1 / 60); timings.push(a.aiTimer); errors.push(Math.abs(Math.atan2(a._ai.aimY, a._ai.aimX)));
    assert.equal(a.maxHp, 130); assert.equal(b.maxHp, 130); // No difficulty touches the initialized health.
  }
  for (let i = 1; i < 4; i++) { assert.ok(timings[i] < timings[i - 1]); assert.ok(errors[i] < errors[i - 1]); }
});

test('every bot role actually uses its ready ability instead of starving behind attacks', () => {
  for (const role of ['vanguard', 'ranger', 'engineer', 'support']) {
    const { s, a } = fixture('siege'); s.difficulty = 'steve'; a.role = role; a.bot = true; a.hp = 50;
    battle.step(s, 1 / 60);
    assert.ok(a.abilityCooldown > 0, role + ' must execute the ability');
    assert.equal(a.attack, null, 'Ready ability gets priority over ordinary attacks');
  }
  const { s, a } = fixture();
  battle.step(s, 1 / 60, { [a.id]: { attack: true, ability: true, aimX: 1 } });
  assert.ok(a.abilityCooldown > 0); assert.equal(a.attack, null);
});

test('CTF bots recover, intercept, escort and return instead of pursuing only kills', () => {
  const f = fixture('ctf'); f.a.bot = true; f.s.difficulty = 'steve'; f.b.x = 2500;
  f.s.flags[0].dropped = true; f.s.flags[0].x = 800; f.s.flags[0].returnTimer = 10;
  battle.step(f.s, 1 / 60); assert.equal(f.a._intent, 'recover');
  f.s.flags[0].dropped = false; f.s.flags[0].carrier = f.b.id; f.a.aiTimer = 0;
  battle.step(f.s, 1 / 60); assert.equal(f.a._intent, 'intercept');
  f.s.flags[0].carrier = null; f.s.flags[1].carrier = f.a.id; f.a.aiTimer = 0;
  battle.step(f.s, 1 / 60); assert.equal(f.a._intent, 'return');
  const escort = f.s.players[1]; Object.assign(escort, { bot: true, alive: true, protection: 0, x: 1150, y: 950, aiTimer: 0 });
  battle.step(f.s, 1 / 60); assert.equal(escort._intent, 'escort');
});

test('siege engineer defends and repairs; support follows a wounded squadmate', () => {
  const f = fixture('siege'); f.a.bot = true; f.a.role = 'engineer'; f.s.difficulty = 'steve'; f.s.castles[0].hp = 200;
  f.a.x = f.s.castles[0].x + 170; f.a.y = 900; f.b.x = 2500;
  battle.step(f.s, 1 / 60); assert.equal(f.a._intent, 'repair'); assert.equal(f.s.castles[0].hp, 255);
  const q = fixture(); q.a.bot = true; q.a.role = 'support'; q.s.difficulty = 'hard'; q.b.x = 2500;
  const mate = q.s.players[1]; Object.assign(mate, { alive: true, x: 1200, y: 900, hp: 30, protection: 0 });
  battle.step(q.s, 1 / 60); assert.equal(q.a._intent, 'support'); assert.ok(q.a.vx > 0);
});

test('human pressure budgets prevent ranged dogpiles without changing human health', () => {
  for (const difficulty of ['easy', 'medium', 'hard', 'steve']) {
    const s = battle.create({ teamSize: 20, difficulty, seed: 31 });
    const human = s.players.find(p => p.team === 'rice');
    for (const p of s.players) { p.alive = p.team === 'custardia' || p === human; p.respawn = 999; p.protection = 0; p.x = p === human ? 1350 : 1000; p.y = 900; p.role = 'ranger'; }
    human.bot = false; human.humanId = 'human';
    battle.step(s, 1 / 60);
    const targeting = s.players.filter(p => p.bot && p._aiTarget === human.id).length;
    assert.ok(targeting > 0 && targeting <= battle.difficulties[difficulty].humanPressure);
    assert.equal(human.hp, human.maxHp);
  }
});

test('STEVE can time a parry and use a dash to close an opening', () => {
  let parries = 0, dashes = 0, heavies = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const f = fixture(); f.s._rng = seed; f.s.difficulty = 'steve'; f.a.bot = true; f.a.abilityCooldown = 99;
    f.b.x=f.a.x+56; f.b.attack = { kind: 'light', time: .08, angle: Math.PI, hit: [], fired: false, phase: 'windup', progress: .1 };
    seconds(f.s, .14); if (f.s.effects.some(e => e.kind === 'parry')) parries++;
    const d = fixture(); d.s._rng = seed; d.s.difficulty = 'steve'; d.a.bot = true; d.a.abilityCooldown = 99; d.b.x = d.a.x + 230;
    battle.step(d.s, 1 / 60); if (d.a.dashing) dashes++;
    const h = fixture(); h.s._rng = seed; h.s.difficulty = 'steve'; h.a.bot = true; h.a.abilityCooldown = 99; h.b.guarding = true;
    battle.step(h.s, 1 / 60); if (h.a.attack && h.a.attack.kind === 'heavy') heavies++;
  }
  assert.ok(parries > 0); assert.ok(dashes > 0); assert.ok(heavies > 0);
});

test('projectile-aware bot turns its guard toward incoming arrows', () => {
  let guarded = 0, missed = 0;
  for(let seed=1;seed<=32;seed++){
    const f = fixture(); f.s._rng = seed; f.s.difficulty = 'steve'; f.a.bot = true; f.a.abilityCooldown = 99; f.b.x = 2500;
    f.s.projectiles.push({ id: 900, owner: f.b.id, team: f.b.team, kind: 'arrow', x: f.a.x + 160, y: f.a.y, angle: Math.PI, speed: 680, radius: 5, life: .8, damage: 16, powered: false, hit: [] });
    battle.step(f.s, 1 / 60);
    if(!f.a._ai.guard){missed++;continue;}
    guarded++;assert.ok(f.a._ai.aimX > .99);
    // Isolate the selected guard through impact; decision probability is checked separately.
    f.a.aiTimer=.4;seconds(f.s,.3);assert.ok(f.a.hp > f.a.maxHp - 16);
  }
  assert.ok(guarded>0);assert.ok(missed>0,'STEVE must retain its non-perfect guard probability');
});

test('support and repair score only useful restoration; self-healing cannot farm support points', () => {
  const f = fixture(); f.a.role = 'support'; f.a.hp = 50; f.b.x = 2500;
  const ally = f.s.players[1]; Object.assign(ally, { alive: true, x: 1080, y: 900, hp: 70, maxHp: 85, protection: 0 });
  battle.step(f.s, 1 / 60, { [f.a.id]: { ability: true } }); assert.equal(f.a.score, 8);
  f.a.abilityCooldown = 0;
  battle.step(f.s, 1 / 60, { [f.a.id]: { ability: true } }); assert.equal(f.a.score, 8);
  const g = fixture('siege'); g.a.role = 'engineer'; g.a.x = g.s.castles[0].x + 150; g.s.castles[0].hp -= 10;
  battle.step(g.s, 1 / 60, { [g.a.id]: { ability: true } }); assert.equal(g.a.score, 5);
});

test('human joins balance human counts and trusted ratings; leave refills exact slot', () => {
  const s = battle.create({ teamSize: 4 });
  const ids = s.players.map(p => p.id);
  for (let i = 0; i < 8; i++) {
    assert.equal(battle.join(s, { id: 'human-' + i, name: '<Alice>', rating: 700 + i * 200 }).ok, true);
    const c = s.players.filter(p => !p.bot && p.team === 'custardia').length;
    const r = s.players.filter(p => !p.bot && p.team === 'rice').length;
    assert.ok(Math.abs(c - r) <= 1);
  }
  assert.equal(battle.join(s, { id: 'ninth' }).ok, false);
  const slot = s.players.find(p => p.humanId === 'human-0').id;
  assert.equal(battle.leave(s, 'human-0'), true);
  assert.equal(s.players.find(p => p.id === slot).bot, true);
  assert.deepEqual(s.players.map(p => p.id), ids);
  assert.equal(battle.join(s, { id: 'replacement', rating: NaN }).slot, slot);
  assert.equal(battle.join(s, { id: 'replacement' }).slot, slot);
  assert.equal(s.players[0].name.includes('<'), false);
});

test('bot ratings adapt to humans without accepting them from input packets', () => {
  const s = battle.create({ teamSize: 20 });
  battle.join(s, { id: 'a', rating: 1800 }); battle.join(s, { id: 'b', rating: 1200 });
  const totals = ['custardia', 'rice'].map(t => s.players.filter(p => p.team === t).reduce((n, p) => n + p.rating, 0));
  assert.ok(Math.abs(totals[0] - totals[1]) < 20);
  const rating = s.players.find(p => p.humanId === 'a').rating;
  battle.step(s, .1, { a: { rating: 2500, hp: 9999, team: 'rice' } });
  assert.equal(s.players.find(p => p.humanId === 'a').rating, rating);
});

test('independent saved visors are sanitized, snapshotted and reset on bot refill', () => {
  const s = battle.create({ teamSize: 4 });
  const a = battle.join(s, { id: 'open-human', visor: 'open' });
  const b = battle.join(s, { id: 'closed-human', visor: 'closed' });
  const c = battle.join(s, { id: 'invalid-human', visor: { malicious: 'open' } });
  const snapshot = battle.snapshot(s);
  assert.equal(snapshot.players.find(p => p.id === a.slot).visor, 'open');
  assert.equal(snapshot.players.find(p => p.id === b.slot).visor, 'closed');
  assert.equal(snapshot.players.find(p => p.id === c.slot).visor, 'closed');
  battle.step(s, .1, { 'closed-human': { visor: 'open' } });
  assert.equal(s.players.find(p => p.id === b.slot).visor, 'closed');
  battle.leave(s, 'open-human'); assert.equal(s.players.find(p => p.id === a.slot).visor, 'closed');
});

test('seeded simulation is repeatable and snapshots cannot mutate live state', () => {
  const a = battle.create({ mode: 'ctf', teamSize: 20, seed: 801 });
  const b = battle.create({ mode: 'ctf', teamSize: 20, seed: 801 });
  seconds(a, 12); seconds(b, 12);
  assert.deepEqual(battle.snapshot(a), battle.snapshot(b));
  const view = battle.snapshot(a); view.players[0].hp = -100; view.castles[0].hp = 0; view.scores.rice = 999;
  assert.notEqual(a.players[0].hp, -100); assert.ok(a.castles[0].hp > 0); assert.notEqual(a.scores.rice, 999);
  assert.equal('_rng' in view, false); assert.equal('rating' in view.players[0], false);
});

test('hostile input and long frame stalls cannot teleport or poison simulation', () => {
  const { s, a } = fixture(); const x = a.x, y = a.y;
  battle.step(s, Infinity, { [a.id]: { moveX: Infinity, aimY: NaN } });
  assert.equal(s.elapsed, 0);
  battle.step(s, 50, { [a.id]: { moveX: 999, moveY: -999, aimX: Infinity, aimY: NaN, dash: 'yes' } });
  assert.ok(s.elapsed <= .100001);
  assert.ok(Math.hypot(a.x - x, a.y - y) < 20);
  assert.ok(Number.isFinite(a.angle));
  const previous = a.x; battle.step(s, -1); assert.equal(a.x, previous);
});

test('light attack has visible windup, one directional hit, and recovery', () => {
  const { s, a, b } = fixture();
  const behind = s.players[5]; Object.assign(behind, { alive: true, x: 930, y: 900, protection: 0 });
  const hp = b.hp;
  seconds(s, .05, { [a.id]: { attack: true, aimX: 1 } });
  assert.equal(b.hp, hp); assert.equal(a.attack.phase, 'windup');
  seconds(s, .13, {});
  assert.equal(b.hp, hp - battle.roles.vanguard.damage);
  assert.equal(behind.hp, behind.maxHp);
  assert.equal(a.attack.phase, 'recovery');
  seconds(s, .22); assert.equal(a.attack, null);
});

test('heavy has longer active time and finite forward arc', () => {
  const { s, a, b } = fixture(); const hp = b.hp;
  const rear = s.players[5]; Object.assign(rear, { alive: true, x: 940, y: 900, protection: 0 });
  seconds(s, .05, { [a.id]: { heavy: true, aimX: 1 } }); assert.equal(b.hp, hp);
  seconds(s, .3); assert.equal(b.hp, hp - 36); assert.equal(rear.hp, rear.maxHp);
});

test('same-tick opposing swings trade instead of favouring roster order', () => {
  for (const reverse of [false, true]) {
    const { s, a, b } = fixture(); if (reverse) s.players.reverse();
    seconds(s, .20, { [a.id]: { attack: true, aimX: 1 }, [b.id]: { attack: true, aimX: -1 } });
    assert.equal(a.hp, a.maxHp - 20); assert.equal(b.hp, b.maxHp - 20);
  }
});

test('front guard stops damage while rear guard does not', () => {
  const front = fixture();
  seconds(front.s, .2, { [front.b.id]: { guard: true, aimX: -1 } });
  seconds(front.s, .35, { [front.a.id]: { attack: true, aimX: 1 }, [front.b.id]: { guard: true, aimX: -1 } });
  assert.equal(front.b.hp, front.b.maxHp);
  const rear = fixture();
  seconds(rear.s, .2, { [rear.b.id]: { guard: true, aimX: 1 } });
  seconds(rear.s, .35, { [rear.a.id]: { attack: true, aimX: 1 }, [rear.b.id]: { guard: true, aimX: 1 } });
  assert.equal(rear.b.hp, rear.b.maxHp - 20);
});

test('timed parry interrupts attacker and stun blocks dash', () => {
  const { s, a, b } = fixture();
  seconds(s, .10, { [a.id]: { attack: true, aimX: 1 } });
  seconds(s, .09, { [b.id]: { guard: true, aimX: -1 } });
  assert.equal(b.hp, b.maxHp); assert.ok(a.stun > 0); assert.equal(a.attack, null);
  const x = a.x; seconds(s, .08, { [a.id]: { moveX: 1, dash: true } });
  assert.ok(a.x < x, "parry pushes back and suppresses dash"); assert.equal(a.dashing, false);
});

test('empty guard meter does not disable ordinary attacks or a ready dash', () => {
  const a = fixture(); a.a.stamina = 0;
  battle.step(a.s, 1 / 60, { [a.a.id]: { heavy: true, aimX: 1 } });
  assert.equal(a.a.attack.kind, 'heavy');
  const b = fixture(); b.a.stamina = 0; const x = b.a.x;
  battle.step(b.s, 1 / 60, { [b.a.id]: { dash: true, moveX: 1 } });
  assert.ok(b.a.x > x); assert.equal(b.a.dashing, true);
});

test('vanguard bash only damages and stuns its frontal cone', () => {
  const { s, a, b } = fixture();
  const rear = s.players[5]; Object.assign(rear, { alive: true, x: 930, y: 900, protection: 0 });
  battle.step(s, 1 / 60, { [a.id]: { ability: true, aimX: 1 } });
  assert.equal(b.hp, b.maxHp - 12); assert.ok(b.stun > .4);
  assert.equal(rear.hp, rear.maxHp); assert.ok(a.abilityCooldown > 8);
});

test('support heals allies only and cannot spam cooldown; engineer repairs own castle', () => {
  const { s, a, b } = fixture('siege'); a.role = 'support'; a.hp = 50; b.hp = 50;
  battle.step(s, 1 / 60, { [a.id]: { ability: true } });
  assert.equal(a.hp, 82); assert.equal(b.hp, 50);
  battle.step(s, 1 / 60, { [a.id]: { ability: true } }); assert.equal(a.hp, 82);
  a.role = 'engineer'; a.abilityCooldown = 0; a.x = s.castles[0].x; a.y = 900;
  s.castles[0].hp -= 100; const hp = s.castles[0].hp;
  battle.step(s, 1 / 60, { [a.id]: { ability: true, aimX: 1 } });
  assert.equal(s.castles[0].hp, hp + 55); assert.equal(s.projectiles[0].kind, 'bomb');
});

test('ranger uses bounded projectiles and kills award only once', () => {
  const { s, a, b } = fixture(); a.role = 'ranger'; b.x = 1200; b.hp = 10;
  seconds(s, 1, { [a.id]: { attack: true, aimX: 1 } });
  assert.equal(b.alive, false); assert.equal(a.kills, 1); assert.equal(b.deaths, 1); assert.equal(s.scores.custardia, 1);
  seconds(s, 1, { [a.id]: { attack: true, aimX: 1 } }); assert.equal(a.kills, 1);
});

function incomingArrow({ s, a, b }, options = {}) {
  const arrow = { id: ++s._nextId, owner: a.id, team: a.team, kind: 'arrow',
    x: b.x - 30, y: b.y, angle: 0, speed: 680, radius: 5, life: .6,
    damage: 16, powered: false, hit: [], ...options };
  s.projectiles.push(arrow);
  return arrow;
}

test('held guard checks the flight direction even on glancing arrows between ticks', () => {
  for (const distance of [36, 40, 44]) for (const aimX of [-1, 1]) {
    const f = fixture(), { s, b } = f;
    const input = { [b.id]: { guard: true, aimX } };
    seconds(s, .2, input);
    incomingArrow(f, { x: b.x - distance, y: b.y + 18 });
    seconds(s, .1, input);
    assert.equal(b.hp, b.maxHp - (aimX < 0 ? 16 * .3 : 16));
    assert.equal(s.projectiles.length, 0);
  }
});

test('a timed shield aims the arrow with its remaining flight budget and a compatible delta', () => {
  const wire = require('../game/mass-battle-wire.js');
  const encoder = wire.createEncoder(), decoder = wire.createDecoder();
  const f = fixture(), { s, b } = f;
  const before = incomingArrow(f, { life: .03 });
  assert.ok(decoder.apply(encoder.encode(battle.snapshot(s))));
  battle.step(s, 1 / 60, { [b.id]: { guard: true, aimX: -1, aimY: 1 } });
  const [arrow] = s.projectiles;
  assert.equal(b.hp, b.maxHp);
  assert.equal(b.service.parries,1);
  assert.equal(arrow.angle, 3 * Math.PI / 4);
  assert.equal(arrow.owner, b.id);
  assert.equal(arrow.team, b.team);
  assert.equal(arrow.life, .03 - 1 / 60);
  assert.deepEqual([arrow.id, arrow.speed, arrow.damage, arrow.powered], [before.id, 680, 16, false]);
  assert.equal(s.effects.filter(e => e.kind === 'parry').length, 1);
  const snap = battle.snapshot(s), packet = encoder.encode(snap);
  assert.equal(packet.type, 'delta');
  assert.deepEqual(decoder.apply(packet).projectiles, snap.projectiles);
  battle.step(s, 1 / 60);
  assert.equal(s.projectiles.length, 0);
});

test('fresh guard cannot return rear shots, spawn-protected shots or blasts', () => {
  for (const kind of ['rear', 'protected', 'bomb']) {
    const f = fixture(), { s, b } = f;
    if (kind === 'protected') b.protection = 1;
    if (kind === 'bomb') incomingArrow(f, { kind: 'bomb', life: .01, damage: 33 });
    else incomingArrow(f);
    battle.step(s, 1 / 60, { [b.id]: { guard: true, aimX: kind === 'rear' ? 1 : -1 } });
    assert.equal(s.projectiles.length, 0);
    assert.equal(s.effects.some(e => e.kind === 'parry'), false);
    assert.equal(b.hp, b.maxHp - (kind === 'protected' ? 0 : kind === 'rear' ? 16 : 33 * .3));
  }
});

test('a returned arrow can be blocked again but cannot bounce twice', () => {
  const f = fixture(), { s, a, b } = f;
  incomingArrow(f);
  seconds(s, .1, { [a.id]: { guard: true, aimX: 1 }, [b.id]: { guard: true, aimX: -1 } });
  assert.equal(b.hp, b.maxHp);
  assert.equal(a.hp, a.maxHp - 16 * .3);
  assert.equal(s.projectiles.length, 0);
  assert.equal(s.effects.filter(e => e.kind === 'parry').length, 1);
});

test('a power shot hitting and turning in one tick credits both owners and keeps its pierce cap', () => {
  for (const reverse of [false, true]) {
    const f = fixture(), { s, a, b } = f;
    const first = s.players[5];
    Object.assign(first, { alive: true, x: b.x - 6, y: b.y + 30, hp: 10 });
    a.hp = 10;
    incomingArrow(f, { x: b.x - 20, y: b.y + 15, damage: 35, powered: true });
    if (reverse) s.players.reverse();
    battle.step(s, 1 / 60, { [b.id]: { guard: true, aimX: -1 } });
    assert.equal(first.alive, false);
    assert.equal(a.kills, 1);
    assert.equal(b.hp, b.maxHp);
    assert.deepEqual(s.projectiles[0].hit, [first.id]);
    seconds(s, .1);
    assert.equal(a.alive, false);
    assert.equal(b.kills, 1);
    assert.equal(s.projectiles.length, 0);
    assert.deepEqual(s.scores, { custardia: 1, rice: 1 });
  }
});

test('death respawns with protection and role may change only during respawn', () => {
  const { s, a, b } = fixture(); b.hp = 1;
  seconds(s, .4, { [a.id]: { attack: true, aimX: 1 }, [b.id]: { role: 'ranger' } });
  assert.equal(b.alive, false); assert.equal(b.role, 'ranger');
  seconds(s, 5.1); assert.equal(b.alive, true); assert.equal(b.maxHp, 85); assert.ok(b.protection > 2);
  battle.step(s, 1 / 60, { [b.id]: { role: 'engineer' } }); assert.equal(b.role, 'ranger');
});

test('CTF requires own flag home, captures score, and victory freezes simulation', () => {
  const { s, a, b } = fixture('ctf'); b.alive = false;
  const own = s.flags[0], enemy = s.flags[1];
  for (let capture = 0; capture < s.scoreLimit; capture++) {
    a.x = enemy.homeX; a.y = enemy.homeY; battle.step(s, 1 / 60);
    assert.equal(enemy.carrier, a.id);
    a.x = own.homeX; a.y = own.homeY;
    if (!capture) {
      own.dropped = true; own.x = 800; own.returnTimer = 10;
      battle.step(s, 1 / 60); assert.equal(s.scores.custardia, 0);
      own.dropped = false; own.x = own.homeX;
    }
    battle.step(s, 1 / 60); assert.equal(s.scores.custardia, capture + 1);
  }
  assert.equal(a.service.captures,s.scoreLimit);
  assert.equal(s.winner, 'custardia'); assert.equal(s.finishReason, 'flags');
  const elapsed = s.elapsed; seconds(s, 1); assert.equal(s.elapsed, elapsed);
});

test('dropped flag defender recovery wins a simultaneous enemy pickup', () => {
  const { s, a, b } = fixture('ctf'); const f = s.flags[0];
  f.dropped = true; f.x = 1000; f.y = 900; f.returnTimer = 10;
  a.x = 980; b.x = 1020;
  battle.step(s, 1 / 60); assert.equal(f.carrier, null); assert.equal(f.x, f.homeX); assert.equal(f.dropped, false);
});

test('leaving flag carrier drops objective, removes old shots, and fills a bot', () => {
  const s = battle.create({ mode: 'ctf' }); const result = battle.join(s, { id: 'human' });
  const p = s.players.find(p => p.id === result.slot); p.x = 1600; p.y = 900;
  s.flags[1].carrier = p.id;
  s.projectiles.push({ owner: p.id });
  battle.leave(s, 'human'); assert.equal(s.flags[1].carrier, null); assert.equal(s.flags[1].x, 1600);
  assert.equal(s.flags[1].dropped, true); assert.equal(s.projectiles.length, 0); assert.equal(p.bot, true);
});

test('siege forward strikes destroy castles; central control rewards ownership', () => {
  const { s, a, b } = fixture('siege'); b.alive = false;
  const c = s.castles[1]; a.x = c.x - c.radius - 60; a.y = c.y; c.hp = 10;
  seconds(s, .4, { [a.id]: { attack: true, aimX: 1 } });
  assert.equal(c.hp, 0); assert.equal(s.winner, 'custardia'); assert.equal(s.finishReason, 'castle');
  const f = fixture(); f.b.alive = false; f.a.x = 1600; f.a.y = 900;
  seconds(f.s, 12); assert.equal(f.s.control.owner, 'custardia'); assert.ok(f.s.scores.custardia > 0);
});

test('time expiry resolves score, siege castle health, and ties honestly', () => {
  for (const mode of ['brawl', 'ctf', 'siege']) {
    const { s } = fixture(mode); s.elapsed = s.duration - .02; s.time = .02;
    seconds(s, .1); assert.equal(s.status, 'finished'); assert.equal(s.winner, 'draw');
  }
  const { s } = fixture('siege'); s.castles[1].hp -= 1; s.elapsed = s.duration - .02; s.time = .02;
  seconds(s, .1); assert.equal(s.winner, 'custardia');
});

test('simultaneous objective thresholds resolve as draws for either roster order', () => {
  const a = fixture('brawl'); a.s.scores.custardia = a.s.scoreLimit; a.s.scores.rice = a.s.scoreLimit;
  battle.step(a.s, 1 / 60); assert.equal(a.s.winner, 'draw');
  const b = fixture('siege'); b.s.castles.forEach(c => { c.hp = 0; });
  battle.step(b.s, 1 / 60); assert.equal(b.s.winner, 'draw');
});

test('100-participant bots pursue objectives with bounded finite state', () => {
  for (const mode of ['brawl', 'ctf', 'siege']) {
    const s = battle.create({ teamSize: 50, mode, seed: 199 });
    seconds(s, 35);
    assert.ok(s.players.some(p => p.kills > 0));
    assert.ok(s.players.every(p => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.hp)));
    assert.ok(s.projectiles.length <= 160); assert.ok(s.effects.length <= 96);
    assert.equal(s.players.length, 100);
  }
});

test('a battle outlasts the walk to it at every size, and the words give the target the game uses', () => {
  const core=(mode,teamSize)=>battle.create({mode,teamSize});
  for (const size of [4, 20, 50]) {
    assert.equal(core('ctf', size).scoreLimit, 7); assert.equal(core('brawl', size).scoreLimit, Math.max(60, size * 12));
    const keep = core('siege', size).castles[0]; assert.equal(keep.hp, keep.maxHp); assert.ok(keep.maxHp >= 2200); assert.equal(keep.supplies, Math.round(keep.maxHp * .28));
  }
  const words = require('fs').readFileSync(require('path').join(__dirname, '../game/mass-battle-ui.js'), 'utf8');
  assert.equal(Number(words.match(/carry it home\.[^']*First to (\d+) wins/)[1]), core('ctf', 20).scoreLimit);
  // The very battles that used to be over in 48 to 77 seconds and 19 to 87.
  for (const [mode, middle] of [['ctf', 150], ['siege', 170], ['brawl', 170]]) for (const size of [4, 20]) {
    const secs = [11, 7930, 15849].map(seed => { const s = battle.create({ mode, teamSize: size, difficulty: 'medium', seed }); while (s.status === 'playing') battle.step(s, 1 / 30, {}); assert.notEqual(s.finishReason, 'time'); return s.elapsed; }).sort((a, b) => a - b);
    assert.ok(secs[1] >= middle && secs[1] <= 330, mode + ' ' + size + ': ' + secs.map(Math.round)); assert.ok(secs[0] > 80, mode + ' ' + size + ' shortest ' + secs[0]);
  }
});

test('50v50 objective squads complete flag captures and castle assaults', () => {
  for (const mode of ['ctf', 'siege']) {
    const s = battle.create({ teamSize: 50, mode, seed: 123, duration: 600 });
    seconds(s, 600.1);
    assert.equal(s.status, 'finished', mode + ' must make objective progress, not only fight in the centre');
    if (mode === 'ctf') assert.ok(s.scores.custardia + s.scores.rice > 0);
    else assert.ok(s.castles.some(c => c.hp < c.maxHp));
  }
});

test('each field uses arena acceleration, dash timing, landing stab and shield bash',()=>{
 const rules=battle.combat;
 for (const mode of ['ctf','siege','brawl']) {
  const {s,a,b}=fixture(mode);b.alive=false;
  const at=cmd=>battle.step(s,1/60,{[a.id]:{aimX:1,...cmd}});
  const floor=battle.terrain(mode,a.x,a.y);
  at({moveX:1});assert.ok(Math.abs(a.vx-235*floor*14/60)<.001);
  at({dash:true,moveX:1});assert.equal(a.vx,680);assert.equal(a.dashCooldown,.95);
  for(let i=1;i<10;i++)at({});
  at({attack:true});assert.equal(a.attack.kind,'stab');
  assert.equal(battle.swings.stab.windup,.06);
  seconds(s,.7);
  at({attack:true,guard:true});assert.equal(a.attack.kind,'bash');
  assert.equal(a.abilityCooldown,0);assert.equal(a.bashCd,1.2);
  assert.equal(require('../game/mass-battle-wire.js').validate(battle.snapshot(s)),true);
  for(const [kind,spec] of Object.entries(rules.swords)){
   const swing=battle.swings[kind];
   assert.ok(Math.abs(swing.windup+swing.active+swing.recovery-spec.dur)<1e-7);
  }
 }
});
test('a shield bash breaks an established guard and shoves without removing health',()=>{
 const {s,a,b}=fixture();b.x=a.x+51;
 const shield={[b.id]:{guard:true,aimX:-1}};
 seconds(s,.3,shield);seconds(s,.12,{...shield,[a.id]:{attack:true,guard:true,aimX:1}});
 assert.ok(b.guardLock>0 && !b.guarding);assert.equal(b.hp,b.maxHp);assert.ok(b.vx>0);
});

test('release a few packets early waits for recovery and executes once',()=>{
 const {s,a,b}=fixture(); b.alive=false;
 battle.step(s,1/60,{[a.id]:{attack:true}});
 seconds(s,.45);
 battle.step(s,1/60,{[a.id]:{heavy:true}});
 assert.equal(a.attack,null);
 seconds(s,.12);
 assert.equal(a.attack.kind,'heavy');
 seconds(s,.9);
 assert.equal(a.attack,null);
});

// Check every legal frame of a normal attack. The ability should follow the
// current cut or arrow exactly once without cutting its recovery short.
test('a skill tap during an attack survives until recovery, including a repeated bow shot',()=>{
 const packets=require('../server/battle-input.cjs');
 for(const role of Object.keys(battle.roles)){
  const spec=battle.swings[role==='ranger'?'arrow':'light'];
  const steps=Math.ceil((spec.windup+spec.active+spec.recovery)*60-1e-7);
  for(const transport of ['local','server'])for(let phase=1;phase<steps;phase++){
   const {s,a,b}=fixture();
   b.alive=false;a.role=role;
   const inputs=new Map();
   let first=0;
   for(let i=0;i<steps+10;i++){
    const press={attack:role==='ranger'||i===0,ability:i===phase};
    let sample={[a.id]:press};
    if(transport==='server'){
     packets.queue(inputs,a.id,press);
     if(i===phase)packets.queue(inputs,a.id,{attack:press.attack,ability:false});
     sample=packets.consume(inputs);
    }
    battle.step(s,1/60,sample);
    if(!first&&a.abilityCooldown>0)first=i;
   }
   assert(first>=steps&&first<=steps+1,role+' '+transport+' tap '+phase+' fired '+first+' expected '+steps);
   assert(a.abilityCooldown>battle.roles[role].cooldown-.2);
   if(role==='ranger'){
    assert.equal(s.projectiles.filter(p=>p.powered).length,1);
    assert.equal(a.attack?.kind,'arrow');
   }
  }
 }
});

test('queued skills respect cooldown, guard, dash, stun, death and seat replacement',()=>{
 for(const cancel of ['cooldown','guard','dash','stun','death','seat']){
  const {s,a,b}=fixture();
  b.alive=false;a.role='ranger';
  const tick=cmd=>battle.step(s,1/60,{[a.id]:cmd});
  tick({attack:true});
  if(cancel==='cooldown')a.abilityCooldown=.2;
  tick({ability:true});
  if(cancel==='stun')a.stun=.1;
  if(cancel==='death'){a.alive=false;a.respawn=.1;}
  if(cancel==='seat'){
   battle.leave(s,a.id);
   battle.join(s,{id:'next',role:'ranger'});
   assert.equal(a.humanId,'next');
  }
  tick({guard:cancel==='guard',dash:cancel==='dash'});
  seconds(s,1);
  assert.equal(a.abilityCooldown,0,cancel);
  assert(!s.projectiles.some(p=>p.powered),cancel);
 }
});

test('only a full draw carries the heavy beyond its ordinary swing radius',()=>{
 for(const mode of ['ctf','siege','brawl'])for(const [charge,gap,lands] of [[.34,75,false],[.35,75,true],[1,84,false],[.15,67,true]]){
  const {s,a,b}=fixture(mode);a.charge=charge;
  for(let i=0;i<12;i++){
   Object.assign(a,{x:1000,y:900,vx:0,vy:0});
   Object.assign(b,{x:1000+gap,y:900,vx:0,vy:0});
   battle.step(s,1/60,{[a.id]:{aimX:1,heavy:i===0}});
  }
  assert.equal(a.attack.releaseCharge,charge);
  assert.equal(b.hp<b.maxHp,lands,[mode,charge,gap].join(' '));
 }
});
test('a ranger can lower a shield without spending a queued arrow or repeating a bash',()=>{
 const {s,a,b}=fixture();b.alive=false;a.role='ranger';
 const blade=require('../game/controls.js').swordInput(),actions=[];
 function play(attack,guard,n){
  while(n-->0){
   const previous=a.attack;
   battle.step(s,1/60,{[a.id]:blade.sample({attack,guard},s.elapsed,a)});
   if(a.attack&&a.attack!==previous)actions.push(a.attack.kind);
  }
 }
 play(true,false,44);play(true,true,2);play(true,false,54);
 assert.deepEqual(actions,['arrow']);
 play(false,true,1);play(true,true,83);play(true,false,60);
 assert.deepEqual(actions,['arrow','bash']);
 play(false,false,1);play(true,false,1);
 assert.deepEqual(actions,['arrow','bash','arrow']);
});
test('tapping dash, block or skill while drawing does not spend the sword or queue a second cut',()=>{
 const {queue,consume}=require('../server/battle-input.cjs');
 for(const role of ['vanguard','engineer','support'])for(const key of ['dash','guard','ability']){
  const {s,a,b}=fixture();b.alive=false;a.role=role;
  const blade=require('../game/controls.js').swordInput(),pending=new Map(),attacks=[];
  for(let tick=0;tick<128;tick++){
   if(tick%2===0)queue(pending,a.id,blade.sample({attack:tick<72,[key]:tick===60},s.elapsed,a));
   const last=a.attack;battle.step(s,1/60,consume(pending));
   if(a.attack&&last!==a.attack)attacks.push([a.attack.kind,a.attack.releaseCharge>=.35]);
   assert.equal(a.dashCooldown,0);assert.equal(a.abilityCooldown,0);
  }
  assert.deepEqual(attacks,[['light',false],['heavy',true]]);
 }
});

test('a shield stops the rest of a cut in sweep order in every field mode',()=>{
 const wire=require('../game/mass-battle-wire.js');
 for(const mode of ['brawl','ctf','siege'])for(const reverse of [false,true]){
  for(const kind of ['block','parry','rear','early','late','heavy']){
   const {s,a}=fixture(mode),[b,c]=reverse?[s.players[5],s.players[4]]:s.players.slice(4,6);
   a.role='vanguard';
   Object.assign(b,{alive:true,x:1041,y:867,guarding:kind!=='parry',guardTime:kind==='parry'?0:.3});
   Object.assign(c,{alive:true,x:kind==='early'?1009:1044,y:kind==='early'?850:kind==='late'?946:927});
   const aim=kind==='rear'?1:-1;
   for(let i=0;i<11;i++)battle.step(s,1/60,{
    [a.id]:{[kind==='heavy'?'heavy':'attack']:i===0,aimX:1},
    [b.id]:{guard:true,aimX:aim*.78,aimY:-aim*.62}
   });
   const context=[mode,kind,reverse].join(' ');
   assert.equal(b.maxHp-b.hp,kind==='heavy'?36:kind==='rear'?20:0,context);
   assert.equal(c.maxHp-c.hp,kind==='heavy'?36:['rear','early'].includes(kind)?20:0,context);
   if(kind==='parry')assert.ok(a.stun>0&&s.effects.some(e=>e.kind==='parry'));
   if(kind==='block')assert.ok(a.vy>0&&s.effects.some(e=>e.kind==='block'));
   assert.equal(wire.validate(battle.snapshot(s)),true);
  }
 }
});
test('a defended keep takes a hit only if the sword reaches the wall before the shield',()=>{
 for(const first of [true,false]){
  const {s,a,b}=fixture('siege'),keep=s.castles[1],hp=keep.hp;
  a.x=keep.x-165;
  Object.assign(b,{x:a.x+27,y:a.y+(first?-44:32),guarding:true,guardTime:.4});
  for(let i=0;i<11;i++)battle.step(s,1/60,{
   [a.id]:{attack:i===0,aimX:1},[b.id]:{guard:true,aimX:-.6,aimY:first?.8:-.8}
  });
  assert.ok(Math.abs((hp-keep.hp)-(first?0:15*.77))<1e-6);
  assert.ok(s.effects.some(e=>e.kind==='block'));
 }
});

test('two simultaneous cuts see the same guard even if one breaks it',()=>{
 for(const breaker of ['heavy','light'])for(const reverse of [false,true]){
  const {s,b}=fixture(),[a,d]=reverse?[s.players[1],s.players[0]]:s.players;
  for(const p of [a,d])Object.assign(p,{alive:true,x:1000,y:p===a?884:916,angle:0,role:'vanguard'});
  Object.assign(b,{x:1040,y:890,guarding:true,guardTime:.3,stamina:24});
  for(let i=0;i<8;i++)battle.step(s,1/60,{
   [a.id]:{[breaker==='heavy'?'heavy':'attack']:i===0,aimX:1},
   [d.id]:{attack:i===0,aimX:1},[b.id]:{guard:true,aimX:-1}
  });
  assert.equal(b.maxHp-b.hp,breaker==='heavy'?36:0);
  assert.ok(b.guardLock>0);
  assert.equal(s.effects.filter(e=>e.kind==='block').length,breaker==='heavy'?1:2);
 }
});

test('service credits actual HP restored to allies and keeps, no self-healing or overkill',()=>{
 const {s,a,b}=fixture('siege'),ally=s.players[1];
 Object.assign(ally,{alive:true,x:970,y:870,hp:ally.maxHp-17});
 a.role='support';a.hp-=5;
 battle.step(s,1/60,{[a.id]:{ability:true}});
 assert.equal(a.service.healing,17);assert.equal(a.hp,a.maxHp);
 const home=s.castles[0],away=s.castles[1];
 home.hp-=30;home.supplies=7;
 a.role='engineer';a.abilityCooldown=0;a.x=home.x+165;
 battle.step(s,1/60,{[a.id]:{ability:true}});
 assert.equal(a.service.repairs,7);
 away.hp=4;a.x=away.x-165;
 seconds(s,.3,{[a.id]:{heavy:true,aimX:1}});
 assert.equal(a.service.siege,4);assert.equal(b.service.siege,0);
 const end=battle.snapshot(s),rows=battle.serviceRows(s);
 assert.equal(battle.readService(end,rows).get(a.id).siege,4);
 assert.ok(!Object.hasOwn(end.players[0],'service'));
 for(const bad of [null,[],rows.slice().reverse(),...[-1,'1',null,1e8,Infinity,1.9].map(v=>[[a.id,v,...rows[0].slice(2)],...rows.slice(1)])]){
  assert.equal(battle.readService(end,bad).size,0);
 }
});
test('only living escorts within guard range earn time, and their counters survive respawn but never a change of seat',()=>{
 const {s,a}=fixture('ctf'),helper=s.players[1];
 Object.assign(helper,{alive:true,x:890,y:900});
 s.flags[1].carrier=a.id;
 seconds(s,1);helper.x=740;seconds(s,1);
 assert.ok(Math.abs(helper.service.escort-1)<1e-6);
 assert.equal(a.service.escort,0);
 helper.alive=false;helper.respawn=.05;seconds(s,.2);
 assert.ok(helper.alive&&helper.service.escort>.9);
 assert.equal(battle.serviceRows(s),undefined);
 battle.leave(s,helper.id);assert.equal(helper.service.escort,0);
 helper.service.bells=1;
 const join=battle.join(s,{id:'arrival',team:helper.team});
 assert.equal(join.slot,helper.id);assert.equal(helper.service.bells,0);
});

test('a cut spends the chain at windup and can bank only one hit',()=>{
 const {beginCut,landCut}=battle.combat,p={};
 beginCut(p,'light',0);
 assert.equal(landCut(p,.07),true);
 assert.equal(landCut(p,.09),false);
 assert.equal(p.combo,1);
 beginCut(p,'light',.4);landCut(p,.47);
 beginCut(p,'light',1.28);
 assert.equal(p.cutStep,1,'too late');
 landCut(p,1.34);
 beginCut(p,'light',1.7);
 beginCut(p,'light',2.27);
 assert.equal(p.cutStep,1,'miss');
 for(const kind of ['stab','bash','heavy','arrow']){
  landCut(p,2.34);beginCut(p,kind,2.5);
  assert.equal(landCut(p,2.56),false);
  beginCut(p,'light',2.7);assert.equal(p.cutStep,1);
 }
});

for(const mode of ['brawl','ctf','siege'])test(mode+' third light moves a knight once without bonus damage and replicates the lift',()=>{
 const {s,a,b}=fixture(mode),Wire=require('../game/mass-battle-wire.js');
 const send=Wire.createEncoder(),receive=Wire.createDecoder();
 a.role='vanguard';b.hp=b.maxHp=130;
 receive.apply(send.encode(battle.snapshot(s)));
 for(let i=1;i<=4;i++){
  Object.assign(a,{x:1000,y:900,vx:0,vy:0});
  Object.assign(b,{x:1050,y:900,vx:0,vy:0});
  seconds(s,1/60,{[a.id]:{attack:true,aimX:1}});
  const snap=battle.snapshot(s);
  const view=receive.apply(JSON.parse(JSON.stringify(send.encode(snap))));
  assert.equal(view.players[0].attack.finish,i===3?1:undefined);
  if(i===3){
   snap.players[0].attack.kind='heavy';assert.equal(Wire.validate(snap),false);
   snap.players[0].attack.kind='light';snap.players[0].attack.finish=2;assert.equal(Wire.validate(snap),false);
  }
  seconds(s,4/60);
  assert.equal(b.hp,130-20*i);
  assert.equal(b.vx>450,i===3);
  assert.equal(s.effects.filter(e=>e.kind==='finish').length,i===3?1:0);
  seconds(s,.4);
 }
});

test('a shield stops the third cut without banking another finisher',()=>{
 for(const guardTime of [0,.4]){
  const {s,a,b}=fixture();
  Object.assign(a,{combo:2,comboT:0});
  Object.assign(b,{x:1050,guarding:true,guardTime});
  const guard={[b.id]:{guard:true,aimX:-1}};
  seconds(s,1/60,{...guard,[a.id]:{attack:true,aimX:1}});seconds(s,.1,guard);
  assert.equal(b.hp,b.maxHp);
  assert.equal(a.combo,0);
  assert.ok(s.effects.some(e=>e.kind===(guardTime?'block':'parry')));
  assert.ok(!s.effects.some(e=>e.kind==='finish'));
 }
});

test('a player chasing a moving sword target can tap just after each hit without skipping recovery',()=>{
 for(const mode of ['brawl','ctf','siege']){
  const {s,a,b}=fixture(mode);
  a.role='vanguard';b.hp=b.maxHp=130;b.x=1050;
  const blade=require('../game/controls.js').swordInput(),starts=[],landed=[];
  let prev=null;
  for(let tick=0;tick<86;tick++){
   const before=b.hp;
   const press=tick===0||landed.some(n=>tick===n+3);
   const cmd=blade.sample({attack:press,moveX:1,aimX:1},s.elapsed,a);
   battle.step(s,1/60,{[a.id]:cmd,[b.id]:{moveX:.46,aimX:-1}});
   if(a.attack&&a.attack!==prev)starts.push(tick);
   if(b.hp<before)landed.push(tick);
   prev=a.attack;
  }
  assert.ok(a.x>1050&&b.x>1100);
  assert.deepEqual(starts,[0,25,50],mode);
  assert.deepEqual(landed,[3,28,53],mode);
  assert.equal(b.hp,70);
 }
});

test('an early follow-up is a single tap and respects guard, stagger and misses',()=>{
 for(const action of ['block','stun','miss','double']){
  const {s,a,b}=fixture();
  a.role='vanguard';b.x=action==='miss'?1200:1050;
  const starts=[];
  for(let tick=0;tick<55;tick++){
   if(tick===11&&action==='stun')a.stun=.14;
   const prev=a.attack;
   battle.step(s,1/60,{[a.id]:{attack:tick===0||tick===6||action==='double'&&tick===10,guard:action==='block'&&tick===11,aimX:1}});
   if(a.attack&&a.attack!==prev)starts.push(tick);
  }
  assert.deepEqual(starts,action==='double'?[0,25]:[0],action);
 }
});

test('a deliberate landing thrust draws one blade in every field with local or sparse input',()=>{
 const {queue,consume}=require('../server/battle-input.cjs');
 for(const mode of ['brawl','siege','ctf'])for(const cadence of [1,3])for(const press of [0,6,12,21]){
  const {s,a,b}=fixture(mode);a.role='ranger';b.alive=false;
  const sample=require('../game/controls.js').swordInput(),pending=new Map(),attacks=[];
  for(let tick=0;tick<80;tick++){
   const old=a.attack;
   const cmd={aimX:1,dash:tick===0,attack:tick>=press&&tick<69};
   if(cadence>1&&tick%cadence===0)queue(pending,a.id,sample.sample(cmd,s.elapsed,a));
   battle.step(s,1/60,cadence===1?{[a.id]:sample.sample(cmd,s.elapsed,a)}:consume(pending));
   if(a.attack&&a.attack!==old)attacks.push([a.attack.kind,tick]);
   if(press<20)assert.equal(s.projectiles.length,0);
  }
  if(press<20)assert.deepEqual(attacks,[['stab',Math.max(9,press)]]);
  else assert.equal(attacks[0][0],'arrow');
 }
});
test('an archer holding fire across a dash resumes arrows without drawing a blade',()=>{
 const {queue,consume}=require('../server/battle-input.cjs');
 for(const cadence of [1,2,3,4]){
  const {s,a,b}=fixture();a.role='ranger';b.alive=false;
  const inputs=new Map(),actions=[];
  for(let tick=0;tick<91;tick++){
   const old=a.attack,cmd={attack:true,aimX:1,dash:tick===44||tick===45&&cadence===3};
   if(tick%cadence===0)queue(inputs,a.id,cmd);
   battle.step(s,1/60,consume(inputs));
   if(a.attack&&a.attack!==old)actions.push(a.attack.kind);
  }
  assert.deepEqual(actions,['arrow','arrow']);
 }
});
test('a fresh press after a thrust fires again, but stun and guard cancel a waiting stab',()=>{
 for(const stop of ['release','stun','guard','bash','skill']){
  const {s,a,b}=fixture('siege');a.role='ranger';b.alive=false;
  const starts=[];
  for(let tick=0;tick<58;tick++){
   if(stop==='stun'&&tick===5)a.stun=.15;
   const old=a.attack;
   const cmd={aimX:1,dash:tick===0,attack:tick===2||tick===43&&stop==='release'||tick===12&&stop==='bash',
    guard:tick===5&&stop==='guard'||tick===12&&stop==='bash',ability:tick===10&&stop==='skill'};
   if(stop==='bash'||stop==='skill')cmd.attack=tick===12&&stop==='bash'||tick===10&&stop==='skill';
   battle.step(s,1/60,{[a.id]:cmd});
   if(a.attack&&old!==a.attack)starts.push(a.attack.kind);
  }
  assert.deepEqual(starts,stop==='release'?['stab','arrow']:stop==='bash'?['bash']:[],stop);
  if(stop==='skill')assert.ok(a.abilityCooldown>0);
 }
});

test('a release and a new tap delivered together during the dodge count once',()=>{
 const {queue,consume}=require('../server/battle-input.cjs');
 const {s,a,b}=fixture('ctf');b.alive=false;a.role='ranger';
 const inputs=new Map(),starts=[];
 for(let tick=0;tick<90;tick+=2){
  const prior=a.attack;
  if(tick===48)queue(inputs,a.id,{attack:false});
  queue(inputs,a.id,{attack:true,aimX:1,dash:tick===44});
  battle.step(s,1/30,consume(inputs));
  if(a.attack&&a.attack!==prior)starts.push(a.attack.kind);
 }
 assert.deepEqual(starts,['arrow','stab']);
});

test('a broken guard reaches the delayed viewer once, even on a zero-damage shove',()=>{
 const wire=require('../game/mass-battle-wire.js');
 for(const mode of ['ctf','brawl','siege'])for(const kind of ['heavy','bash']){
  const {s,a,b}=fixture(mode),encode=wire.createEncoder(),decode=wire.createDecoder();
  b.x=a.x+51;a.role='vanguard';
  const shield={[b.id]:{guard:true,aimX:-1}};
  seconds(s,.3,shield);
  assert.ok(decode.apply(encode.encode(battle.snapshot(s))));
  seconds(s,.12,{...shield,[a.id]:kind==='bash'?{attack:true,guard:true,aimX:1}:{heavy:true,aimX:1}});
  const delta=JSON.parse(JSON.stringify(encode.encode(battle.snapshot(s))));
  const guest=decode.apply(delta),p=guest.players.find(p=>p.id===b.id);
  assert.ok(p.guardLock>0&&p.guardLock<=.8&&!p.guarding);
  assert.equal(p.maxHp-p.hp,kind==='heavy'?36:0);
  assert.deepEqual(guest.effects.map(e=>e.kind),['guardBreak']);
  assert.equal(guest.effects[0].team,b.team);
  assert.equal(decode.apply(delta),null);
  const full=battle.snapshot(s);delete full.players[0].guardLock;
  assert.equal(wire.validate(full),true);
  for(const value of [-.1,.81,'1',NaN]){
   full.players[0].guardLock=value;assert.equal(wire.validate(full),false);
  }
  seconds(s,.84);
  assert.equal(b.guardLock,0);
 }
});

test('only the first accepted impact breaks an exhausted guard',()=>{
 const {s,b}=fixture();
 b.stamina=.1;
 const inputs={[b.id]:{guard:true,aimX:-1}};
 seconds(s,.2,inputs);
 assert.ok(!b.guarding&&b.guardLock>0);
 assert.equal(s.effects.filter(e=>e.kind==='guardBreak').length,1);
});

test('a timed melee guard earns one return in every ruleset without changing HP damage',()=>{
 for(const mode of ['brawl','ctf','siege'])for(const reverse of [false,true]){
  const {s,a,b}=fixture(mode);if(reverse)s.players.reverse();
  seconds(s,.10,{[a.id]:{attack:true,aimX:1}});
  seconds(s,.09,{[b.id]:{guard:true,aimX:-1}});
  assert.ok(b.riposte>1.3);
  const hp=a.hp;Object.assign(a,{x:b.x-48,vx:0,vy:0});b.role='vanguard';
  for(let i=0;i<16&&hp===a.hp;i++)battle.step(s,1/60,{[b.id]:{attack:!i,aimX:-1}});
  assert.equal(hp-a.hp,20);assert.equal(b.riposte,0);
  assert.ok(Math.abs(a.vx+630)<.001);
  assert.equal(s.effects.filter(e=>e.kind==='riposte').length,1);
 }
});
test('the first clean contact gets the push regardless of player array order',()=>{
 for(const reverse of [false,true]){
  const {s,a,b}=fixture();if(reverse)s.players.reverse();
  const c=s.players.find(q=>q!==b&&q.team===b.team);
  for(const p of [b,c])Object.assign(p,{alive:true,x:a.x+46,y:a.y,protection:0,vx:0,vy:0});
  a.riposte=1.5;
  for(let i=0;i<12;i++)battle.step(s,1/60,{[a.id]:{attack:!i,aimX:1}});
  const [first,second]=b.id<c.id?[b,c]:[c,b];
  assert.ok(first.vx>0);assert.equal(second.vx,0);
  assert.ok(first.hp<first.maxHp&&second.hp<second.maxHp);
 }
});
test('a held shield denies the counter and a late answer has normal force',()=>{
 const {s,a,b}=fixture();a.riposte=1.5;b.x=a.x+49;
 const guard={[b.id]:{guard:true,aimX:-1}};
 seconds(s,.35,guard);
 seconds(s,.17,{...guard,[a.id]:{attack:true,aimX:1}});
 assert.ok(a.riposte>.9);assert.equal(b.hp,b.maxHp);
 seconds(s,1);assert.equal(battle.combat.takeCounter(a),false);
});

function liveBomb(s,a,b,offset=68,life=.62){
  const shot={id:++s._nextId,owner:b.id,team:b.team,kind:'bomb',angle:Math.PI,
    x:a.x+offset,y:a.y,speed:300,life,radius:9,damage:33,hit:[]};
  s.projectiles.push(shot);
  return shot;
}

test('a timed shield drives an enemy bomb back in every field with the same fuse and credit',()=>{
  for(const mode of ['brawl','ctf','siege']) for(const role of Object.keys(battle.roles)){
    const {s,a,b}=fixture(mode);
    a.role=role;b.x+=150;b.hp=30;
    const shot=liveBomb(s,a,b);
    seconds(s,.01,{[a.id]:{guard:true,attack:true,aimX:1}});
    seconds(s,.15);
    assert.equal(shot.owner,a.id,mode+' '+role);
    assert.equal(shot.team,a.team);
    assert.equal(shot.damage,33);
    assert.equal(shot.bid,undefined);
    assert(shot.z>0&&shot.z<=38);
    assert.equal(s.effects.filter(e=>e.kind==='volley').length,1);
    assert(Math.abs(shot.life-(.62-10/60))<1e-8);
    seconds(s,.45);
    assert.equal(s.projectiles.length,1);
    assert.equal(shot.z,0);
    seconds(s,.01);
    assert.equal(s.projectiles.length,0);
    assert.equal(a.kills,1);assert.equal(b.kills,0);
    assert.equal(a.hp,a.maxHp);
  }
});

test('guard alone, a stray sword, friendly, spent and rear shots cannot claim the bomb',()=>{
  for(const reason of ['guard','cut','friendly','spent','behind','already']){
    const {s,a,b}=fixture();b.x=1220;
    const shot=liveBomb(s,a,reason==='friendly'?a:b,reason==='behind'?-30:68,reason==='spent'?.035:.62);
    if(reason==='already')shot.returned=true;
    const original=shot.owner;
    seconds(s,.01,{[a.id]:{guard:reason!=='cut',attack:reason!=='guard',aimX:1}});
    seconds(s,.15);
    assert.equal(shot.owner,original,reason);
    assert(!s.effects.some(e=>e.kind==='volley'),reason);
    assert(!shot.hop,reason);
  }
});

test('shield bids are stable, respect cover, land before walls and never extend a short fuse',()=>{
  const {offerReturn,sendBomb,flyBomb}=battle.combat;
  const guards=[{id:'z',x:10,y:0},{id:'a',x:10,y:0}];
  for(const order of [guards,[...guards].reverse()]){
    const b={x:50,y:0};
    offerReturn(b,order[0],0,48,-.5,1,x=>x>=30);
    assert(!b.bid);
    for(const p of order)offerReturn(b,p,0,48,-.5,1,()=>false);
    assert.equal(sendBomb(b,4,.45,x=>x>=123).id,'a');
    flyBomb(b,4.05);assert(b.z>0&&b.x>50);
    flyBomb(b,4.2);assert.equal(b.x,122);assert.equal(b.z,0);
    offerReturn(b,{id:'other',x:100,y:0},0,48,-.5,1,()=>false);
    assert(!b.bid);
  }
  const b={x:50,y:0};
  offerReturn(b,guards[0],0,48,-.5,1,()=>false);
  sendBomb(b,0,.025,()=>false);
  flyBomb(b,.026);assert.deepEqual([b.x,b.z],[64,0]);
});
