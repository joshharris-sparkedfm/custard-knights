'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const battle = require('../game/mass-battle.js');
const art = require('../game/faction-art.js');

test('gallery shopfronts cover each bank exactly once, leaving every river open', () => {
  for (const field of Object.values(battle.fields)) {
    const covered = new Uint8Array(3200);
    for (const { team, x, width } of art.galleryBays(field)) {
      assert.ok(width >= 90 && width <= 110);
      assert.ok(x >= team * 1600 && x + width <= (team + 1) * 1600);
      for (let i = x; i < x + width; i++) covered[i]++;
    }
    for (let x = 0; x < covered.length; x++) {
      const water = field.rivers.some(cx => x >= cx - field.half && x < cx + field.half);
      assert.equal(covered[x], water ? 0 : 1, field.name + ' at ' + x);
    }
  }
});

test('all starting formations and paved routes fit between the gallery walls', () => {
  for (const [mode, field] of Object.entries(battle.fields)) {
    const inside = y => y >= 236 && y <= 1564;
    for (const y of field.lanes) assert.ok(inside(y - field.road) && inside(y + field.road));
    for (const prop of field.props) assert.ok(inside(prop.y - prop.r - 14) && inside(prop.y + prop.r + 14));
    for (const teamSize of [4, 20, 50]) {
      const s = battle.create({mode, teamSize, seed: 21});
      assert.ok(s.players.every(p => inside(p.y)));
    }
  }
});

test('dashing, crowd separation and stunned movement stop at both rails, then allow retreat', () => {
  for (const mode of Object.keys(battle.fields)) for (const direction of [-1, 1]) {
    const s = battle.create({mode, teamSize: 4, seed: 5});
    for (const p of s.players) Object.assign(p, {bot:false, humanId:p.id, alive:false, respawn:999});
    const [a, b] = s.players, limit = direction === -1 ? 236 : 1564;
    Object.assign(a, {alive:true, x:80, y:limit - direction * 33});
    battle.step(s, .1, {[a.id]: {moveY:direction, dash:true}});
    assert.equal(a.y, limit);
    Object.assign(a, {stun:.2, vy:direction * 450});
    Object.assign(b, {alive:true, x:a.x, y:limit - direction * 5});
    battle.step(s, .05, {});
    assert.equal(a.y, limit);
    assert.ok((b.y - limit) * direction <= 0);
    b.alive = false;
    for (let i = 0; i < 8; i++) battle.step(s, .1, {[a.id]: {moveY:-direction}});
    assert.ok((a.y - limit) * direction < -40);
  }
});
