(function(root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CKWeapons = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const MAX_RETURN_LIFE = 1.8;
  const MAX_BULLET_LIFE = 0.65;
  const definitions = Object.freeze({
    crossbow: Object.freeze({ name: 'Crossbow', ammo: 4, tip: 'Crossbow: one fast bolt pierces a line of knights. Aim carefully: the reload is slower than a bow. Blocks reflect it.' }),
    croissant: Object.freeze({ name: 'Returning Croissant', ammo: 3, tip: 'Croissant: dash, then face the return and tap Block to ready another dash. Hits each foe once. Walls stop it.' })
  });
  // Kept separate so ordinary pads and supply drops never offer event weapons.
  const eventDefinitions = Object.freeze({
    ak47: Object.freeze({ name: 'AK47', ammo: 30, tip: 'Oh Nae Nae! Hold Swing for rapid fire. 30 rounds, 12 seconds. Shields reflect the shots.' })
  });
  const ranges = Object.freeze({
    crossbow: Object.freeze({ retreat: 190, approach: 360, attack: 520 }),
    croissant: Object.freeze({ retreat: 100, approach: 230, attack: 340 }),
    ak47: Object.freeze({ retreat: 180, approach: 380, attack: 560 })
  });
  const known = kind => Object.hasOwn(definitions, kind) || Object.hasOwn(eventDefinitions, kind);
  const finite = value => typeof value === 'number' && Number.isFinite(value);
  const level = value => Math.max(1, Math.min(3, Math.floor(finite(value) ? value : 1)));

  const crossbowCycle = lvl => 0.95 - (level(lvl) - 1) * 0.08;
  // Descriptors only: the existing arena owns ammo consumption, damage,
  // collisions, reflection and snapshots. No saves or actor fields are changed.
  function createShot(actor) {
    if (!actor || !actor.wpn || !known(actor.wpn.kind) || !finite(actor.wpn.ammo) || actor.wpn.ammo <= 0 || ![actor.x, actor.y, actor.face].every(finite)) return null;
    const kind = actor.wpn.kind, lvl = level(actor.wpn.lvl);
    const ca = Math.cos(actor.face), sa = Math.sin(actor.face);
    if (kind === 'ak47') {
      if (!Number.isInteger(actor.wpn.ammo)) return null;
      return {
        projectiles: [{ k: 'bullet', x: actor.x + ca * 30, y: actor.y + sa * 30,
          vx: ca * 1100, vy: sa * 1100, owner: actor, life: MAX_BULLET_LIFE,
          r: 4, pierce: false, hit: [], lvl: 1, bulletAge: 0 }],
        cooldown: 0.12, recoil: 24, sound: 'shoot'
      };
    }
    const speed = kind === 'crossbow' ? 1000 + 40 * (lvl - 1) : 560 + 20 * lvl;
    const projectile = {
      k: kind === 'crossbow' ? 'bolt' : 'croissant',
      x: actor.x + ca * 26, y: actor.y + sa * 26,
      vx: ca * speed, vy: sa * speed, owner: actor,
      life: kind === 'crossbow' ? 0.82 : MAX_RETURN_LIFE,
      r: kind === 'crossbow' ? 6 : 12, pierce: true, hit: [], lvl
    };
    if (kind === 'croissant') Object.assign(projectile, {
      returnAge: 0, returnPhaseAge: 0, returnOwner: actor, returning: false
    });
    return {
      projectiles: [projectile],
      cooldown: kind === 'crossbow' ? crossbowCycle(lvl) : 0.9 - (lvl - 1) * 0.04,
      recoil: kind === 'crossbow' ? 65 : 0,
      sound: kind === 'crossbow' ? 'shoot' : 'swing'
    };
  }

  function expire(projectile) { projectile.life = 0; return false; }

  // Sweep to the next tile face, including the remainder after a bank.
  // Guests can predict up to 150 ms at once. Only the host supplies onBank.
  // The cell reader returns a solid material or null for open ground.
  function cannonFlight(p, dt, tile, top, cell, onBank) {
    let c = Math.floor(p.x / tile), r = Math.floor((p.y - top) / tile);
    if (cell(c, r)) return { c, r };
    // A normal prediction crosses at most four faces. Bound malformed input.
    for (let n = 0; dt > 0 && n < 8; n++) {
      const sx = Math.sign(p.vx), sy = Math.sign(p.vy);
      const tx = sx ? ((c + (sx > 0 ? 1 : 0)) * tile - p.x) / p.vx : Infinity;
      const ty = sy ? (top + (r + (sy > 0 ? 1 : 0)) * tile - p.y) / p.vy : Infinity;
      const step = Math.min(tx, ty, dt);
      p.x += p.vx * step;
      p.y += p.vy * step;
      if (tx > dt && ty > dt) break;
      dt -= step;
      const corner = Math.abs(tx - ty) < 1e-9;
      const x = tx < ty || corner ? cell(c + sx, r) : null;
      const y = ty < tx || corner ? cell(c, r + sy) : null;
      const diagonal = corner && cell(c + sx, r + sy);
      if (!x && !y && !diagonal) {
        if (tx <= ty || corner) c += sx;
        if (ty <= tx || corner) r += sy;
        continue;
      }
      // At a seam only a continuous wall has an unambiguous normal.
      const wall = (x || y) === '#' && (!corner || (diagonal === '#' && !(x && y)));
      const normal = Math.abs(x ? p.vx : p.vy);
      const along = Math.abs(x ? p.vy : p.vx);
      if (!wall || p.banked || normal > along + 1e-7) {
        return { c: x || !y ? c + sx : c, r: x ? r : r + sy };
      }
      p.banked = true;
      p.vx *= x ? -0.8 : 0.8;
      p.vy *= y ? -0.8 : 0.8;
      if (onBank) onBank(p.x, p.y, Math.atan2(p.vy, p.vx), p.r);
      // Round-trip the open side through the guest's 0.1 px coordinates.
      if (x) p.x -= sx * 0.06;
      else p.y -= sy * 0.06;
      if (corner) { if (x) r += sy; else c += sx; }
    }
    return null;
  }

  // Call before the arena's normal position update. The total age never resets,
  // even if its normal reflection handler extends p.life or changes p.owner.
  function updateProjectile(projectile, dt, onCatch) {
    if (projectile && projectile.k === 'bullet') {
      if (!finite(dt) || dt < 0 || ![projectile.x, projectile.y, projectile.vx, projectile.vy].every(finite)) return expire(projectile);
      projectile.bulletAge = (finite(projectile.bulletAge) ? projectile.bulletAge : 0) + dt;
      return projectile.bulletAge >= MAX_BULLET_LIFE ? expire(projectile) : true;
    }
    if (!projectile || projectile.k !== 'croissant') return true;
    if (projectile.life <= 0) return false;
    if (!finite(dt) || dt < 0 || ![projectile.x, projectile.y, projectile.vx, projectile.vy].every(finite)) return expire(projectile);
    const owner = projectile.owner;
    if (!owner || owner.dead || owner.falling > 0 || ![owner.x, owner.y].every(finite)) return expire(projectile);
    projectile.returnAge = (finite(projectile.returnAge) ? projectile.returnAge : 0) + dt;
    if (projectile.returnAge >= MAX_RETURN_LIFE) return expire(projectile);
    if (projectile.returnOwner !== owner) {
      // Reflection belongs to the defender. Give the reversed shot an outbound
      // leg before it returns to that defender; retain its original hit history.
      projectile.returnOwner = owner;
      projectile.returnPhaseAge = 0;
      projectile.returning = false;
    }
    projectile.returnPhaseAge = (finite(projectile.returnPhaseAge) ? projectile.returnPhaseAge : 0) + dt;
    const outwardTime = 0.43 + level(projectile.lvl) * 0.02;
    if (projectile.returnPhaseAge >= outwardTime) projectile.returning = true;
    if (projectile.returning) {
      const dx = owner.x - projectile.x, dy = owner.y - projectile.y;
      const distance = Math.hypot(dx, dy);
      const speed = 700;
      if (distance <= Math.max(22, speed * dt)) {
        // Only a physical arrival counts. Mark it spent before the arena
        // observes the catch, even if a callback re-enters the simulation.
        expire(projectile);
        if (onCatch) onCatch(owner, projectile);
        return false;
      }
      projectile.vx = dx / distance * speed;
      projectile.vy = dy / distance * speed;
    }
    // No hit-list reset: piercing hits and reflections never allow a second hit
    // against the same entity during this throw.
    return true;
  }

  function pastry(ctx, size) {
    ctx.fillStyle = '#F6BD54'; ctx.strokeStyle = '#37233F'; ctx.lineWidth = Math.max(1.5, size * 0.11);
    ctx.beginPath(); ctx.moveTo(size, -size * 0.57);
    ctx.bezierCurveTo(-size * 0.8, -size * 1.3, -size * 1.05, size * 1.1, size * 0.86, size * 0.65);
    ctx.bezierCurveTo(size * 0.02, size * 0.32, -size * 0.09, -size * 0.22, size, -size * 0.57);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#A76E32'; ctx.lineWidth = Math.max(1.2, size * 0.08);
    for (const y of [-0.38, 0, 0.38]) {
      ctx.beginPath(); ctx.moveTo(-size * 0.64, y * size); ctx.lineTo(-size * 0.14, (y + 0.12) * size); ctx.stroke();
    }
  }

  // Local-coordinate drawings; caller positions/rotates them at the hand or pad.
  // Every style and transform change is enclosed in save/restore.
  function drawWeapon(ctx, kind, size = 22, lvl = 1) {
    if (!known(kind)) return false;
    ctx.save();
    try {
      if (kind === 'croissant') { pastry(ctx, size * 0.65); return true; }
      if (kind === 'ak47') {
        ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = '#37233F'; ctx.lineWidth = Math.max(2, size * 0.12);
        // Chunky wooden stock, curved magazine and bright receiver keep the
        // silhouette readable at the arena's small character scale.
        ctx.fillStyle = '#BC7849'; ctx.beginPath(); ctx.moveTo(-size * 0.2, -size * 0.15);
        ctx.lineTo(-size, -size * 0.3); ctx.lineTo(-size, size * 0.35); ctx.lineTo(-size * 0.2, size * 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#647687'; ctx.beginPath(); ctx.moveTo(size * 0.1, size * 0.1);
        ctx.quadraticCurveTo(size * 0.25, size * 0.8, size * 0.65, size * 0.6);
        ctx.lineTo(size * 0.48, size * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8FA8B9'; ctx.fillRect(-size * 0.3, -size * 0.22, size * 1.22, size * 0.38);
        ctx.strokeRect(-size * 0.3, -size * 0.22, size * 1.22, size * 0.38);
        ctx.beginPath(); ctx.moveTo(size * 0.9, -size * 0.05); ctx.lineTo(size * 1.5, -size * 0.05); ctx.stroke();
        ctx.strokeStyle = '#F6BD54'; ctx.lineWidth = Math.max(1.5, size * 0.08);
        ctx.beginPath(); ctx.moveTo(size * 0.08, -size * 0.11); ctx.lineTo(size * 0.72, -size * 0.11); ctx.stroke();
        return true;
      }
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#37233F'; ctx.lineWidth = size * 0.36;
      ctx.beginPath(); ctx.moveTo(-size * 0.7, 0); ctx.lineTo(size * 0.8, 0); ctx.stroke();
      ctx.strokeStyle = '#B77843'; ctx.lineWidth = size * 0.23; ctx.stroke();
      ctx.strokeStyle = '#37233F'; ctx.lineWidth = size * 0.24;
      ctx.beginPath(); ctx.moveTo(size * 0.4, -size * 0.8); ctx.quadraticCurveTo(size * 1.02, 0, size * 0.4, size * 0.8); ctx.stroke();
      ctx.strokeStyle = level(lvl) > 1 ? '#F3CB73' : '#CED9E4'; ctx.lineWidth = size * 0.13; ctx.stroke();
      ctx.strokeStyle = '#FFF3DC'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(size * 0.4, -size * 0.8); ctx.lineTo(-size * 0.14, 0); ctx.lineTo(size * 0.4, size * 0.8); ctx.stroke();
      ctx.strokeStyle = '#E8EDF3'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-size * 0.05, 0); ctx.lineTo(size * 1.05, 0); ctx.stroke();
      return true;
    } finally { ctx.restore(); }
  }

  function drawProjectile(ctx, projectile, time = 0) {
    if (!projectile || !['bolt', 'croissant', 'bullet'].includes(projectile.k)) return false;
    ctx.save();
    try {
      if (projectile.k === 'croissant') {
        ctx.rotate((finite(time) ? time : 0) * 12);
        pastry(ctx, finite(projectile.r) ? projectile.r : 12);
      } else if (projectile.k === 'bullet') {
        ctx.lineCap = 'round'; ctx.strokeStyle = '#37233F'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(5, 0); ctx.stroke();
        ctx.strokeStyle = '#F6BD54'; ctx.lineWidth = 4; ctx.stroke();
        ctx.strokeStyle = '#FFF3DC'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-7, -1); ctx.lineTo(4, -1); ctx.stroke();
      } else {
        ctx.lineCap = 'round'; ctx.strokeStyle = '#37233F'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(10, 0); ctx.stroke();
        ctx.strokeStyle = '#C9D9E7'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = '#E9F4FF'; ctx.strokeStyle = '#37233F'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(7, -5); ctx.lineTo(7, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#76C9CE'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-12, -5); ctx.lineTo(-5, 0); ctx.lineTo(-12, 5); ctx.stroke();
      }
      return true;
    } finally { ctx.restore(); }
  }

  return Object.freeze({
    definitions, eventDefinitions, crossbowCycle, createShot, updateProjectile, cannonFlight, drawWeapon, drawProjectile,
    isRanged: known, ai: kind => known(kind) ? ranges[kind] : null,
    tip: kind => known(kind) ? (definitions[kind] || eventDefinitions[kind]).tip : null,
    maxReturnLife: MAX_RETURN_LIFE
  });
});
