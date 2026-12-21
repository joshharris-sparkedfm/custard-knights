/* Versioned, ordered delta snapshots. Combat always uses the unmodified server state. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CKMassBattleWire = api;
})(typeof globalThis === 'undefined' ? this : globalThis, function () {
  'use strict';
  // Optional frame metadata, outside the version 1 combat state. Each slot
  // in this code is a stable index. Append new choices, never reorder them.
  const outfits = {
    helm: ['great','sallet','horned','crest','kettle','barbute','roosterCrown','riceGuard'],
    plume: ['feather','twin','mohawk','flame','brush'],
    metal: ['steel','gold','dark'],
    emblem: ['star','heart','crown','skull','bolt','moon','pie','sun'],
    cape: ['plain','stripes','chevron','checker','stars','trim','teaTowel','burntToast'],
    blade: ['steel','wooden','baguette','fish','candy','spoon','goldenWhisk']
  };
  const slots = Object.keys(outfits);
  function packLook(profile) {
    if (!profile || typeof profile !== 'object') return undefined;
    return slots.map(k => Math.max(0, outfits[k].indexOf(profile[k] ?? profile.kit?.[k]))).join('');
  }
  function unpackLook(code) {
    if (typeof code !== 'string' || code.length !== slots.length || !/^[0-9]+$/.test(code)) return null;
    const kit = {};
    for (let i=0; i<slots.length; i++) {
      const key = slots[i], value = outfits[key][Number(code[i])];
      if (!value) return null;
      kit[key] = value;
    }
    return Object.freeze(kit);
  }
  function readLooks(rows) {
    const kits = new Map();
    if (!Array.isArray(rows) || rows.length>100) return kits;
    for (const row of rows) {
      if (!Array.isArray(row) || row.length!==2 || typeof row[0]!=='string' || !row[0] || row[0].length>80) continue;
      const kit = unpackLook(row[1]);
      if (kit) kits.set(row[0],kit);
    }
    return kits;
  }
  const PLAYER = ['id', 'humanId', 'name', 'bot', 'team', 'role', 'x', 'y', 'vx', 'vy', 'angle', 'hp', 'maxHp', 'alive', 'respawn', 'stamina', 'stun', 'protection', 'guarding', 'dashing', 'abilityCooldown', 'dashCooldown', 'kills', 'deaths', 'score', 'attack', 'visor', 'charge', 'guardLock', 'riposte'];
  const TOP = ['version', 'mode', 'teamSize', 'duration', 'time', 'elapsed', 'status', 'winner', 'finishReason', 'scores', 'scoreLimit', 'world', 'control', 'flags', 'castles', 'projectiles', 'effects', 'difficulty', 'bell', 'delivery'];
  const BASE_ATTACK = ['kind', 'phase', 'phaseProgress', 'progress', 'angle', 'elapsed', 'windup', 'active', 'recovery'];
  const CHARGE = [...BASE_ATTACK, 'releaseCharge'];
  const ATTACK = [...CHARGE, 'finish'];
  const SHOT = ['id', 'team', 'x', 'y', 'angle', 'kind', 'radius'];
  const PACKED = {
    control: ['x', 'y', 'radius', 'progress', 'owner', 'tick'],
    bell: ['x','y','radius','lane','left','progress','owner','contested','turns'],
    delivery: ['team','left'],
    scores: ['custardia', 'rice'],
    flags: ['team', 'x', 'y', 'homeX', 'homeY', 'carrier', 'dropped', 'returnTimer'],
    castles: ['team', 'x', 'y', 'radius', 'hp', 'maxHp', 'supplies'],
    projectiles: [...SHOT,'z'],
    effects: ['id', 'kind', 'x', 'y', 'radius', 'team', 'life'],
  };
  const clone = value => JSON.parse(JSON.stringify(value));
  // Validated wire states contain only bounded JSON records, arrays and scalars.
  // Copy without an intermediate JSON string; never expose the decoder baseline.
  function copyRecord(value) {
    const result = {};
    for (const key of Object.keys(value)) {
      const field = value[key];
      if (field !== undefined) result[key] = field === 0 ? 0 : field;
    }
    return result;
  }
  function copyValidated(state) {
    const result = copyRecord(state);
    result.players = state.players.map(player => {
      const copy = copyRecord(player);
      copy.attack = player.attack === null ? null : copyRecord(player.attack);
      return copy;
    });
    result.world = copyRecord(state.world);
    result.world.obstacles = [];
    result.scores = copyRecord(state.scores);
    result.control = copyRecord(state.control);
    if(state.bell)result.bell=copyRecord(state.bell);
    if(state.delivery)result.delivery=copyRecord(state.delivery);
    for (const key of ['flags', 'castles', 'projectiles', 'effects']) result[key] = state[key].map(copyRecord);
    return result;
  }
  const number = n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1e10;
  const team = value => value === 'custardia' || value === 'rice';
  const string = (value, max) => typeof value === 'string' && value.length <= max;
  const plain = value => value && typeof value === 'object' && !Array.isArray(value);
  const same = (a,b) => a===b || (a!==null && typeof a==='object' && JSON.stringify(a)===JSON.stringify(b));
  const playerFields=new Set(PLAYER);
  function fields(value,keys){
    for(const k of Object.keys(value)){
      if(keys===PLAYER?!playerFields.has(k):!keys.includes(k))return false;
    }
    return true;
  }
  function finiteFields(obj, keys) { return keys.every(key => number(obj[key])); }
  function validate(state) {
    if (!plain(state) || !fields(state, TOP.concat('players')) || state.version !== 1 || !['brawl', 'ctf', 'siege'].includes(state.mode) || ![4, 20, 50].includes(state.teamSize)) return false;
    if (state.difficulty !== undefined && !['easy', 'medium', 'hard', 'steve'].includes(state.difficulty)) return false;
    if (!finiteFields(state, ['duration', 'time', 'elapsed', 'scoreLimit']) || !['playing', 'finished'].includes(state.status) || !(state.winner === null || state.winner === 'draw' || team(state.winner))) return false;
    if (!(state.finishReason === null || string(state.finishReason, 32)) || !plain(state.scores) || !fields(state.scores, PACKED.scores) || !finiteFields(state.scores, PACKED.scores)) return false;
    if (!plain(state.world) || !fields(state.world, ['width', 'height', 'obstacles']) || !finiteFields(state.world, ['width', 'height']) || state.world.width !== 3200 || state.world.height !== 1800 || !Array.isArray(state.world.obstacles) || state.world.obstacles.length !== 0) return false;
    // Older full snapshots have neither optional field. Existing field indices are stable.
    if(state.bell!==undefined){
      const b=state.bell;
      if(!plain(b)||!fields(b,PACKED.bell)||!finiteFields(b,['x','y','radius','progress','left','turns'])||
         b.radius<=0||![0,2].includes(b.lane)||Math.abs(b.progress)>1||b.left<0||b.left>26||
         !Number.isInteger(b.turns)||b.turns<0||typeof b.contested!=='boolean'||!(b.owner===null||team(b.owner)))return false;
    }
    if(state.delivery!==undefined&&state.delivery!==null){
      const d=state.delivery;
      if(state.mode!=='siege'||!plain(d)||!fields(d,PACKED.delivery)||!team(d.team)||!number(d.left)||d.left<0||d.left>2)return false;
    }
    if (!plain(state.control) || !fields(state.control, PACKED.control) || !finiteFields(state.control, ['x', 'y', 'radius', 'progress', 'tick']) || !(state.control.owner === null || team(state.control.owner))) return false;
    if (!Array.isArray(state.players) || state.players.length !== state.teamSize * 2) return false;
    const ids = new Set();
    for (const p of state.players) {
      if (!plain(p) || !fields(p, PLAYER) || !string(p.id, 80) || !p.id || ids.has(p.id) || !(p.humanId === null || string(p.humanId, 80)) || !string(p.name, 24) || !team(p.team) || !['vanguard', 'ranger', 'engineer', 'support'].includes(p.role)) return false;
      ids.add(p.id);
      if (p.riposte !== undefined && (!number(p.riposte) || p.riposte<0 || p.riposte>1.5)) return false;
      if (p.guardLock !== undefined && (!number(p.guardLock) || p.guardLock<0 || p.guardLock>.8)) return false;
      if (p.charge !== undefined && (!number(p.charge) || p.charge<0 || p.charge>1)) return false;
      if (p.visor !== undefined && p.visor !== 'closed' && p.visor !== 'open') return false;
      if (!['bot', 'alive', 'guarding', 'dashing'].every(k => typeof p[k] === 'boolean') || !finiteFields(p, ['x', 'y', 'vx', 'vy', 'angle', 'hp', 'maxHp', 'respawn', 'stamina', 'stun', 'protection', 'abilityCooldown', 'dashCooldown', 'kills', 'deaths', 'score'])) return false;
      if (p.attack !== null) {
        const a = p.attack;
        if (!plain(a) || !fields(a, ATTACK) || !['light', 'heavy', 'arrow','bash','stab'].includes(a.kind) || !['windup', 'active', 'recovery'].includes(a.phase) || !ATTACK.slice(2).every(k => a[k] === undefined || number(a[k]))) return false;
        if (a.finish !== undefined && (a.finish !== 1 || a.kind !== 'light')) return false;
        if (a.releaseCharge !== undefined && (a.kind !== 'heavy' || a.releaseCharge < 0 || a.releaseCharge > 1)) return false;
      }
    }
    for (const [key, limit] of [['flags', 2], ['castles', 2], ['projectiles', 160], ['effects', 96]]) {
      if (!Array.isArray(state[key]) || state[key].length > limit) return false;
      for (const value of state[key]) {
        if (!plain(value) || !fields(value, PACKED[key])) return false;
        for (const field of PACKED[key]) {
          if (field === 'team') { if (!(team(value[field]) || key === 'effects' && value[field] === null)) return false; }
          else if (field === 'carrier') { if (!(value[field] === null || string(value[field], 80))) return false; }
          else if (field === 'dropped') { if (typeof value[field] !== 'boolean') return false; }
          else if (field === 'kind') { if (!string(value[field], 24)) return false; }
          else if (field==='z') {
            if (value.z!==undefined && (value.kind!=='bomb'||!number(value.z)||value.z<0||value.z>38)) return false;
          }
          else if(field==='supplies'){
            if(value.supplies!==undefined&&(!number(value.supplies)||value.supplies<0||value.supplies>value.maxHp))return false;
          }
          else if (!number(value[field])) return false;
        }
      }
    }
    return true;
  }
  function packObject(object, keys) { return keys.map(k => object[k] === undefined ? null : object[k]); }
  function unpackObject(values, keys, optional) {
    if (!Array.isArray(values) || values.length !== keys.length) throw Error('Invalid packed object');
    const object = {};
    keys.forEach((key, i) => { if (!(optional && values[i] === null)) object[key] = values[i]; });
    return object;
  }
  function packTop(key, value) {
    if (!PACKED[key]) return value;
    if(key==='delivery'&&value===null)return null;
    if (key === 'control' || key === 'scores'||key==='bell'||key==='delivery') return packObject(value, PACKED[key]);
    return value.map(v => packObject(v, key==='projectiles'&&v.z===undefined?SHOT:PACKED[key]));
  }
  function unpackTop(key, value) {
    if (!PACKED[key]) return value;
    if(key==='delivery'&&value===null)return null;
    if (key === 'control' || key === 'scores'||key==='bell'||key==='delivery') return unpackObject(value, PACKED[key]);
    const max = key === 'projectiles' ? 160 : key === 'effects' ? 96 : 2;
    if (!Array.isArray(value) || value.length > max) throw Error('Invalid packed list');
    if (key==='projectiles') return value.map(v=>unpackObject(v,Array.isArray(v)&&v.length===SHOT.length?SHOT:PACKED.projectiles));
    return value.map(v => key==='castles'&&Array.isArray(v)&&v.length===6
      ?unpackObject(v,PACKED.castles.slice(0,6)):unpackObject(v,PACKED[key],key==='castles'));
  }
  function packPlayer(key, value) { return key === 'attack' && value ? packObject(value, value.finish === 1 ? ATTACK : value.releaseCharge === undefined ? BASE_ATTACK : CHARGE) : value; }
  function unpackPlayer(key, value) { return key === 'attack' && value ? unpackObject(value, value.length === BASE_ATTACK.length ? BASE_ATTACK : value.length === CHARGE.length ? CHARGE : ATTACK, true) : value; }
  function createEncoder() {
    let previous = null, seq = 0;
    function full() { return previous ? { type: 'snapshot', wire: 1, seq, state: clone(previous) } : null; }
    return {
      full,
      encode(snapshot) {
        if (!validate(snapshot)) throw Error('Invalid battle snapshot');
        const next = clone(snapshot), base = seq++;
        if (!previous || seq % 200 === 0 || next.players.some((p, i) => previous.players[i]?.id !== p.id) || next.players.length !== previous.players.length) { previous = next; return full(); }
        const patch = { p: [], t: [] };
        for (let i = 0; i < next.players.length; i++) {
          const row = [i];
          PLAYER.forEach((key, index) => { if (!same(previous.players[i][key], next.players[i][key])) row.push(index, packPlayer(key, next.players[i][key])); });
          if (row.length > 1) patch.p.push(row);
        }
        TOP.forEach((key, index) => { if (!same(previous[key], next[key])) patch.t.push([index, packTop(key, next[key])]); });
        previous = next;
        return { type: 'delta', wire: 1, seq, base, patch };
      },
    };
  }
  function createDecoder() {
    let previous = null, seq = null;
    return {
      reset() { previous = null; seq = null; },
      apply(message) {
        try {
          if (!plain(message)) return null;
          if (message.type === 'snapshot') {
            if (message.wire !== undefined && (message.wire !== 1 || !Number.isSafeInteger(message.seq) || message.seq < 1)) return null;
            if (!validate(message.state)) return null;
            previous = copyValidated(message.state); seq = message.wire === 1 ? message.seq : null;
            return copyValidated(previous);
          }
          if (message.type !== 'delta' || message.wire !== 1 || !previous || seq === null || message.base !== seq || message.seq !== seq + 1 || !Number.isSafeInteger(message.seq)) return null;
          const patch = message.patch;
          if (!plain(patch) || !fields(patch, ['p', 't']) || !Array.isArray(patch.p) || patch.p.length > 100 || !Array.isArray(patch.t) || patch.t.length > TOP.length) return null;
          const next = { ...previous, players: previous.players.slice() }, seenPlayers = new Set(), seenTop = new Set();
          for (const row of patch.p) {
            if (!Array.isArray(row) || row.length < 3 || row.length > 1 + PLAYER.length * 2 || row.length % 2 !== 1 || !Number.isInteger(row[0]) || row[0] < 0 || row[0] >= next.players.length || seenPlayers.has(row[0])) return null;
            seenPlayers.add(row[0]); next.players[row[0]] = { ...previous.players[row[0]] }; let seenFields = 0; // 27 fixed fields in protocol version 1
            for (let i = 1; i < row.length; i += 2) {
              const field = row[i];
              if (!Number.isInteger(field) || field < 0 || field >= PLAYER.length || (seenFields & (1 << field))) return null;
              seenFields |= 1 << field; next.players[row[0]][PLAYER[field]] = unpackPlayer(PLAYER[field], row[i + 1]);
            }
          }
          for (const row of patch.t) {
            if (!Array.isArray(row) || row.length !== 2 || !Number.isInteger(row[0]) || row[0] < 0 || row[0] >= TOP.length || seenTop.has(row[0])) return null;
            seenTop.add(row[0]); const key=TOP[row[0]],value=unpackTop(key,row[1]);
            // Packed records are newly constructed by unpackTop and validated
            // below. Only the uncompressed world has a nested mutable value.
            next[key]=key==='world'?clone(value):value;
          }
          if (!validate(next)) return null;
          previous = next; seq = message.seq; return copyValidated(previous);
        } catch { return null; }
      },
    };
  }
  return Object.freeze({ version: 1, createEncoder, createDecoder, validate, packLook, unpackLook, readLooks });
});
