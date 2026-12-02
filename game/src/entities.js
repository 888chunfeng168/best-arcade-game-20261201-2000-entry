// Nova Harvest — entities. Everything that moves on the field is a plain
// object made by one of these factories and stepped by one update function
// each; the game owns the arrays, this file owns the shapes and behaviours.

import { CONFIG } from './config.js';

export function makePlayer(x, y) {
  return {
    kind: 'player',
    x,
    y,
    vx: 0,
    vy: 0,
    radius: CONFIG.PLAYER_RADIUS,
    aimAngle: -Math.PI / 2,
    fireCooldown: 0,
    invulnerable: 0,
    shield: false,
    overdrive: 0,
    thrust: 0,
    dead: false,
  };
}

export function makeEnemy(type, x, y, wave) {
  const def = CONFIG.ENEMY_TYPES[type];
  const hpBonus = 1 + (wave - 1) * CONFIG.WAVE_ENEMY_HP_STEP;
  return {
    kind: 'enemy',
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: def.radius,
    hp: Math.max(1, Math.round(def.hp * hpBonus)),
    maxHp: Math.max(1, Math.round(def.hp * hpBonus)),
    speed: def.speed + (wave - 1) * CONFIG.WAVE_ENEMY_SPEED_STEP,
    score: def.score,
    shards: def.shards,
    color: def.color,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 3,
    shootCooldown: 1.2 + Math.random() * 1.6,
    wobble: Math.random() * Math.PI * 2,
    grazeCooldown: 0,
    flash: 0,
    dead: false,
  };
}

export function makeBullet(x, y, angle, friendly) {
  return {
    kind: 'bullet',
    x,
    y,
    vx: Math.cos(angle) * CONFIG.BULLET_SPEED,
    vy: Math.sin(angle) * CONFIG.BULLET_SPEED,
    radius: CONFIG.BULLET_RADIUS,
    friendly,
    life: 1.6,
    dead: false,
  };
}

export function makeShard(x, y, value) {
  const angle = Math.random() * Math.PI * 2;
  const speed = 60 + Math.random() * 140;
  return {
    kind: 'shard',
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 6,
    value,
    life: CONFIG.SHARD_LIFETIME_SECONDS,
    pulse: Math.random() * Math.PI * 2,
    dead: false,
  };
}

export function makePickup(x, y, type) {
  return {
    kind: 'pickup',
    type, // 'shield' | 'bomb' | 'overdrive'
    x,
    y,
    vx: 0,
    vy: 24,
    radius: 14,
    life: CONFIG.PICKUP_LIFETIME_SECONDS,
    pulse: 0,
    dead: false,
  };
}

export function makeParticle(x, y, color, speed, life, size) {
  const angle = Math.random() * Math.PI * 2;
  return {
    kind: 'particle',
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: size,
    color,
    life,
    maxLife: life,
    dead: false,
  };
}

export function makeFloatText(x, y, text, color, size = 16) {
  return {
    kind: 'floatText',
    x,
    y,
    text,
    color,
    size,
    life: 1.1,
    maxLife: 1.1,
    dead: false,
  };
}

export function burst(particles, x, y, color, count, speed = 260) {
  for (let i = 0; i < count; i += 1) {
    if (particles.length >= CONFIG.PARTICLE_CAP) return;
    particles.push(makeParticle(x, y, color, speed * (0.3 + Math.random() * 0.9), 0.4 + Math.random() * 0.5, 1.5 + Math.random() * 3));
  }
}

// --- steering -----------------------------------------------------------

export function steerPlayer(player, input, dt) {
  let ax = 0;
  let ay = 0;
  if (input.held('KeyA', 'ArrowLeft')) ax -= 1;
  if (input.held('KeyD', 'ArrowRight')) ax += 1;
  if (input.held('KeyW', 'ArrowUp')) ay -= 1;
  if (input.held('KeyS', 'ArrowDown')) ay += 1;
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    player.vx += (ax / len) * CONFIG.PLAYER_ACCEL * dt;
    player.vy += (ay / len) * CONFIG.PLAYER_ACCEL * dt;
    player.thrust = Math.min(1, player.thrust + dt * 6);
  } else {
    player.thrust = Math.max(0, player.thrust - dt * 4);
  }
  const speed = Math.hypot(player.vx, player.vy);
  const max = CONFIG.PLAYER_SPEED;
  if (speed > max) {
    player.vx = (player.vx / speed) * max;
    player.vy = (player.vy / speed) * max;
  }
  player.vx *= Math.pow(CONFIG.PLAYER_DRAG, dt * 60);
  player.vy *= Math.pow(CONFIG.PLAYER_DRAG, dt * 60);
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.max(player.radius, Math.min(CONFIG.WORLD_WIDTH - player.radius, player.x));
  player.y = Math.max(player.radius + 56, Math.min(CONFIG.WORLD_HEIGHT - player.radius, player.y));
  if (input.usingMouse) {
    player.aimAngle = Math.atan2(input.mouseY - player.y, input.mouseX - player.x);
  } else if (speed > 40) {
    player.aimAngle = Math.atan2(player.vy, player.vx);
  }
}

export function steerEnemy(enemy, player, dt, time) {
  enemy.wobble += dt * 2;
  enemy.flash = Math.max(0, enemy.flash - dt * 6);
  enemy.grazeCooldown = Math.max(0, enemy.grazeCooldown - dt);
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const nx = dx / dist;
  const ny = dy / dist;
  if (enemy.type === 'ember') {
    // Chases, with a weaving wobble so its path reads as alive.
    const wobbleX = Math.cos(enemy.wobble) * 0.5;
    const wobbleY = Math.sin(enemy.wobble) * 0.5;
    enemy.vx += ((nx + wobbleX) * enemy.speed - enemy.vx) * Math.min(1, dt * 2.2);
    enemy.vy += ((ny + wobbleY) * enemy.speed - enemy.vy) * Math.min(1, dt * 2.2);
  } else if (enemy.type === 'spinner') {
    // Keeps its distance and circles, firing when it has a line.
    enemy.angle += enemy.spin * dt;
    const want = 260;
    const radial = dist > want ? 1 : -0.7;
    enemy.vx += ((nx * radial - ny * 0.8) * enemy.speed - enemy.vx) * Math.min(1, dt * 1.8);
    enemy.vy += ((ny * radial + nx * 0.8) * enemy.speed - enemy.vy) * Math.min(1, dt * 1.8);
  } else {
    // Splitter and mini drift straight at the player, slowly.
    enemy.vx += (nx * enemy.speed - enemy.vx) * Math.min(1, dt * 1.6);
    enemy.vy += (ny * enemy.speed - enemy.vy) * Math.min(1, dt * 1.6);
  }
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  // Soft bounce off the walls so nothing gets stuck off-screen.
  if (enemy.x < enemy.radius) { enemy.x = enemy.radius; enemy.vx = Math.abs(enemy.vx); }
  if (enemy.x > CONFIG.WORLD_WIDTH - enemy.radius) { enemy.x = CONFIG.WORLD_WIDTH - enemy.radius; enemy.vx = -Math.abs(enemy.vx); }
  if (enemy.y < 56 + enemy.radius) { enemy.y = 56 + enemy.radius; enemy.vy = Math.abs(enemy.vy); }
  if (enemy.y > CONFIG.WORLD_HEIGHT - enemy.radius) { enemy.y = CONFIG.WORLD_HEIGHT - enemy.radius; enemy.vy = -Math.abs(enemy.vy); }
  void time;
}

export function stepBullet(bullet, dt) {
  bullet.x += bullet.vx * dt;
  bullet.y += bullet.vy * dt;
  bullet.life -= dt;
  if (bullet.life <= 0 || bullet.x < -20 || bullet.x > CONFIG.WORLD_WIDTH + 20 || bullet.y < -20 || bullet.y > CONFIG.WORLD_HEIGHT + 20) bullet.dead = true;
}

export function stepShard(shard, player, dt) {
  const dx = player.x - shard.x;
  const dy = player.y - shard.y;
  const dist = Math.hypot(dx, dy);
  if (dist < CONFIG.SHARD_MAGNET_RADIUS && dist > 1) {
    const pull = 900 * (1 - dist / CONFIG.SHARD_MAGNET_RADIUS);
    shard.vx += (dx / dist) * pull * dt;
    shard.vy += (dy / dist) * pull * dt;
  }
  shard.vx *= Math.pow(0.94, dt * 60);
  shard.vy *= Math.pow(0.94, dt * 60);
  shard.x += shard.vx * dt;
  shard.y += shard.vy * dt;
  shard.life -= dt;
  shard.pulse += dt * 6;
  if (shard.life <= 0) shard.dead = true;
}

export function stepParticle(particle, dt) {
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
  particle.vx *= Math.pow(0.96, dt * 60);
  particle.vy *= Math.pow(0.96, dt * 60);
  particle.life -= dt;
  if (particle.life <= 0) particle.dead = true;
}

export function stepFloatText(text, dt) {
  text.y -= 34 * dt;
  text.life -= dt;
  if (text.life <= 0) text.dead = true;
}

export function stepPickup(pickup, dt) {
  pickup.y += pickup.vy * dt;
  pickup.life -= dt;
  pickup.pulse += dt * 5;
  if (pickup.life <= 0 || pickup.y > CONFIG.WORLD_HEIGHT + 20) pickup.dead = true;
}
