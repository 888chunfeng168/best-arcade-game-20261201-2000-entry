// Nova Harvest — game. The state machine (title / playing / paused /
// gameover) and the whole update step: firing, collisions, scoring, combo,
// lives, pickups and the nova bomb. Rendering lives in render.js; this file
// only decides what happens.

import { CONFIG } from './config.js';
import {
  burst, makeBullet, makeEnemy, makeFloatText, makePickup, makePlayer,
  makeShard, stepBullet, stepFloatText, stepParticle, stepPickup,
  stepShard, steerEnemy, steerPlayer,
} from './entities.js';
import { WaveDirector } from './waves.js';

export const BEST_KEY = 'nova-harvest-best';

export class Game {
  constructor(sound) {
    this.sound = sound;
    this.state = 'title'; // title | playing | paused | gameover
    this.time = 0;
    this.shake = 0;
    this.hitStop = 0;
    this.player = makePlayer(CONFIG.WORLD_WIDTH / 2, CONFIG.WORLD_HEIGHT - 180);
    this.enemies = [];
    this.bullets = [];
    this.enemyBullets = [];
    this.shards = [];
    this.pickups = [];
    this.particles = [];
    this.floatTexts = [];
    this.director = new WaveDirector();
    this.score = 0;
    this.lives = CONFIG.PLAYER_LIVES;
    this.bombs = CONFIG.BOMBS_START;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.kills = 0;
    this.shardsCollected = 0;
    this.best = 0;
    this.newBest = false;
    try {
      this.best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
    } catch {
      this.best = 0; // Hosted pages may block storage; the game plays on.
    }
    this.autopilot = false;
  }

  get wave() {
    return Math.max(1, this.director.wave);
  }

  get comboMultiplier() {
    return 1 + Math.min(this.combo, CONFIG.COMBO_MAX_MULTIPLIER - 1);
  }

  get announce() {
    return this.director.announceTimer > 0 ? this.director.announce : '';
  }

  get announceTimer() {
    return this.director.announceTimer;
  }

  startGame() {
    this.player = makePlayer(CONFIG.WORLD_WIDTH / 2, CONFIG.WORLD_HEIGHT - 180);
    this.enemies = [];
    this.bullets = [];
    this.enemyBullets = [];
    this.shards = [];
    this.pickups = [];
    this.particles = [];
    this.floatTexts = [];
    this.director = new WaveDirector();
    this.score = 0;
    this.lives = CONFIG.PLAYER_LIVES;
    this.bombs = CONFIG.BOMBS_START;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.kills = 0;
    this.shardsCollected = 0;
    this.newBest = false;
    this.state = 'playing';
    this.director.startWave(1);
    this.sound.waveStart(1);
    this.sound.startMusic();
  }

  toTitle() {
    this.state = 'title';
    this.sound.stopMusic();
  }

  togglePause() {
    if (this.state === 'playing') this.state = 'paused';
    else if (this.state === 'paused') this.state = 'playing';
  }

  // --- scoring ------------------------------------------------------------

  addScore(base, x, y, label = null) {
    const gained = base * this.comboMultiplier;
    this.score += gained;
    if (label !== null || gained !== base) {
      this.floatTexts.push(makeFloatText(x, y, label ?? `+${gained}`, '#ffd76a', gained >= 500 ? 20 : 15));
    }
    return gained;
  }

  registerKill(enemy) {
    this.combo += 1;
    this.comboTimer = CONFIG.COMBO_WINDOW_SECONDS;
    this.bestCombo = Math.max(this.bestCombo, this.comboMultiplier);
    this.kills += 1;
    this.addScore(enemy.score, enemy.x, enemy.y);
    for (let i = 0; i < enemy.shards; i += 1) this.shards.push(makeShard(enemy.x, enemy.y, CONFIG.SHARD_VALUE));
    burst(this.particles, enemy.x, enemy.y, enemy.color, 14);
    burst(this.particles, enemy.x, enemy.y, '#ffffff', 5, 140);
    this.sound.enemyDown(this.combo);
    if (enemy.type === 'splitter') {
      for (let i = 0; i < 2; i += 1) {
        const mini = makeEnemy('mini', enemy.x + (i === 0 ? -18 : 18), enemy.y, this.director.wave);
        mini.vx = (i === 0 ? -1 : 1) * 120;
        this.enemies.push(mini);
      }
    }
    if (Math.random() < CONFIG.PICKUP_DROP_CHANCE) {
      const types = ['shield', 'bomb', 'overdrive'];
      this.pickups.push(makePickup(enemy.x, enemy.y, types[Math.floor(Math.random() * types.length)]));
    }
  }

  hitPlayer() {
    const player = this.player;
    if (player.invulnerable > 0 || this.state !== 'playing') return;
    if (player.shield) {
      player.shield = false;
      player.invulnerable = 1.2;
      burst(this.particles, player.x, player.y, '#7dffd4', 18);
      this.floatTexts.push(makeFloatText(player.x, player.y - 30, 'SHIELD DOWN', '#7dffd4', 18));
      this.sound.playerHit();
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.shake = CONFIG.SHAKE_ON_DEATH;
    this.hitStop = CONFIG.HIT_STOP_SECONDS;
    burst(this.particles, player.x, player.y, '#37e0ff', 26, 340);
    burst(this.particles, player.x, player.y, '#ff5d73', 16, 260);
    this.sound.playerHit();
    if (this.lives <= 0) {
      this.endGame();
      return;
    }
    player.x = CONFIG.WORLD_WIDTH / 2;
    player.y = CONFIG.WORLD_HEIGHT - 180;
    player.vx = 0;
    player.vy = 0;
    player.invulnerable = CONFIG.RESPAWN_INVULNERABLE_SECONDS;
  }

  endGame() {
    this.state = 'gameover';
    this.director.announceTimer = 0;
    this.newBest = this.score > this.best;
    if (this.newBest) {
      this.best = this.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(this.best));
      } catch {
        // Storage may be blocked on a hosted page; the score still shows.
      }
    }
    this.sound.gameOver();
    this.sound.stopMusic();
  }

  fireNova() {
    if (this.state !== 'playing' || this.bombs <= 0) return;
    this.bombs -= 1;
    this.shake = CONFIG.SHAKE_ON_DEATH;
    this.sound.bomb();
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      enemy.dead = true;
      this.registerKill(enemy);
    }
    for (const bullet of this.enemyBullets) bullet.dead = true;
    this.floatTexts.push(makeFloatText(CONFIG.WORLD_WIDTH / 2, CONFIG.WORLD_HEIGHT / 2 - 120, 'NOVA!', '#ff8ba0', 34));
  }

  // --- update ---------------------------------------------------------------

  update(dt, input) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 34);
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return; // Freeze-frame on the big hit, then carry on.
    }
    if (this.state === 'title') {
      // The title screen is alive: drones drift behind the menu.
      if (this.enemies.length < 6 && Math.random() < dt * 0.8) {
        const x = 60 + Math.random() * (CONFIG.WORLD_WIDTH - 120);
        const y = 140 + Math.random() * (CONFIG.WORLD_HEIGHT - 260);
        this.enemies.push(makeEnemy('ember', x, y, 1));
      }
      for (const enemy of this.enemies) steerEnemy(enemy, this.player, dt, this.time);
      this.enemies = this.enemies.filter((e) => !e.dead);
      this.stepParticles(dt);
      return;
    }
    if (this.state !== 'playing') {
      this.stepParticles(dt);
      return;
    }
    if (this.autopilot) this.driveAutopilot(input);
    this.updatePlaying(dt, input);
  }

  updatePlaying(dt, input) {
    const player = this.player;
    player.invulnerable = Math.max(0, player.invulnerable - dt);
    player.overdrive = Math.max(0, player.overdrive - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    // Movement and firing.
    steerPlayer(player, input, dt);
    player.fireCooldown -= dt;
    const interval = player.overdrive > 0 ? CONFIG.OVERDRIVE_FIRE_INTERVAL : CONFIG.FIRE_INTERVAL;
    if (input.firing() && player.fireCooldown <= 0) {
      player.fireCooldown = interval;
      this.bullets.push(makeBullet(player.x + Math.cos(player.aimAngle) * 22, player.y + Math.sin(player.aimAngle) * 22, player.aimAngle, true));
      this.sound.shoot();
    }
    if (input.wasPressed('KeyB')) this.fireNova();
    // Waves.
    this.director.update(dt, this.enemies, (wave) => this.sound.waveStart(wave));
    if (this.director.waveCleared && this.enemies.length === 0 && this.director.betweenWaves <= 0) {
      this.addScore(CONFIG.WAVE_CLEAR_BONUS, CONFIG.WORLD_WIDTH / 2, CONFIG.WORLD_HEIGHT / 2 - 80, `WAVE CLEAR +${CONFIG.WAVE_CLEAR_BONUS * this.comboMultiplier}`);
      this.director.startBreather(2.5);
    }
    // Enemies: move, shoot, graze.
    for (const enemy of this.enemies) {
      steerEnemy(enemy, player, dt, this.time);
      if (enemy.type === 'spinner') {
        enemy.shootCooldown -= dt;
        if (enemy.shootCooldown <= 0) {
          enemy.shootCooldown = 2.2 + Math.random();
          const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
          this.enemyBullets.push(makeBullet(enemy.x, enemy.y, angle, false));
        }
      }
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const dist = Math.hypot(dx, dy);
      if (dist < CONFIG.GRAZE_RADIUS + enemy.radius && dist > enemy.radius + player.radius && enemy.grazeCooldown <= 0) {
        enemy.grazeCooldown = CONFIG.GRAZE_COOLDOWN_SECONDS;
        this.addScore(CONFIG.GRAZE_VALUE, player.x, player.y - 24, `GRAZE +${CONFIG.GRAZE_VALUE * this.comboMultiplier}`);
        this.sound.graze();
      }
    }
    // Bullets.
    for (const bullet of this.bullets) stepBullet(bullet, dt);
    for (const bullet of this.enemyBullets) stepBullet(bullet, dt);
    this.collideBullets();
    // Player vs enemies.
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const dist = Math.hypot(player.x - enemy.x, player.y - enemy.y);
      if (dist < player.radius + enemy.radius - 4) {
        enemy.dead = true;
        this.registerKill(enemy);
        this.hitPlayer();
      }
    }
    // Enemy bullets vs player.
    for (const bullet of this.enemyBullets) {
      if (bullet.dead) continue;
      const dist = Math.hypot(player.x - bullet.x, player.y - bullet.y);
      if (dist < player.radius + bullet.radius - 2) {
        bullet.dead = true;
        this.hitPlayer();
      }
    }
    // Shards: magnet, collect, score.
    for (const shard of this.shards) {
      stepShard(shard, player, dt);
      const dist = Math.hypot(player.x - shard.x, player.y - shard.y);
      if (dist < CONFIG.SHARD_COLLECT_RADIUS) {
        shard.dead = true;
        this.shardsCollected += 1;
        this.score += shard.value * this.comboMultiplier;
        this.sound.shard();
        if (this.shardsCollected % 25 === 0) {
          this.floatTexts.push(makeFloatText(player.x, player.y - 30, `${this.shardsCollected} SHARDS`, '#ffd76a', 16));
        }
      }
    }
    // Pickups.
    for (const pickup of this.pickups) {
      stepPickup(pickup, dt);
      const dist = Math.hypot(player.x - pickup.x, player.y - pickup.y);
      if (dist < player.radius + pickup.radius + 4) {
        pickup.dead = true;
        this.applyPickup(pickup.type);
      }
    }
    this.stepParticles(dt);
    for (const text of this.floatTexts) stepFloatText(text, dt);
    // Sweep the dead.
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemyBullets = this.enemyBullets.filter((b) => !b.dead);
    this.shards = this.shards.filter((s) => !s.dead);
    this.pickups = this.pickups.filter((p) => !p.dead);
    this.floatTexts = this.floatTexts.filter((t) => !t.dead);
  }

  applyPickup(type) {
    const player = this.player;
    if (type === 'shield') {
      player.shield = true;
      this.floatTexts.push(makeFloatText(player.x, player.y - 30, 'SHIELD UP', '#7dffd4', 18));
    } else if (type === 'bomb') {
      this.bombs = Math.min(CONFIG.BOMB_MAX, this.bombs + 1);
      this.floatTexts.push(makeFloatText(player.x, player.y - 30, 'NOVA +1', '#ff8ba0', 18));
    } else {
      player.overdrive = CONFIG.OVERDRIVE_SECONDS;
      this.floatTexts.push(makeFloatText(player.x, player.y - 30, 'OVERDRIVE!', '#ffb02e', 18));
    }
    this.sound.pickup();
  }

  collideBullets() {
    for (const bullet of this.bullets) {
      if (bullet.dead) continue;
      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        const dist = Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y);
        if (dist < bullet.radius + enemy.radius) {
          bullet.dead = true;
          enemy.hp -= 1;
          enemy.flash = 1;
          burst(this.particles, bullet.x, bullet.y, enemy.color, 3, 120);
          if (enemy.hp <= 0) {
            enemy.dead = true;
            this.registerKill(enemy);
          }
          break;
        }
      }
    }
  }

  stepParticles(dt) {
    for (const particle of this.particles) stepParticle(particle, dt);
    this.particles = this.particles.filter((p) => !p.dead);
  }

  // --- autopilot: plays the game for the title attract mode and for the
  // screenshot staging, so those renders show a real game in motion. It
  // only presses the same keys and mouse a player would press. ------------
  driveAutopilot(input) {
    const player = this.player;
    // Chase the nearest shard, else the nearest enemy; flee the closest threat.
    let target = null;
    let bestDist = Infinity;
    for (const shard of this.shards) {
      const d = Math.hypot(shard.x - player.x, shard.y - player.y);
      if (d < bestDist) { bestDist = d; target = shard; }
    }
    let threat = null;
    let threatDist = Infinity;
    for (const enemy of this.enemies) {
      const d = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      if (d < threatDist) { threatDist = d; threat = enemy; }
    }
    let mx = 0;
    let my = 0;
    if (threat && threatDist < 210) {
      mx = (player.x - threat.x) / threatDist;
      my = (player.y - threat.y) / threatDist;
    } else if (target) {
      mx = (target.x - player.x) / Math.max(1, bestDist);
      my = (target.y - player.y) / Math.max(1, bestDist);
    } else if (threat) {
      mx = (threat.x - player.x) / threatDist;
      my = (threat.y - player.y) / threatDist;
    }
    for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) input.keys.delete(code);
    if (mx < -0.25) input.keys.add('KeyA');
    if (mx > 0.25) input.keys.add('KeyD');
    if (my < -0.25) input.keys.add('KeyW');
    if (my > 0.25) input.keys.add('KeyS');
    if (threat) {
      input.mouseX = threat.x;
      input.mouseY = threat.y;
      input.usingMouse = true;
      input.mouseDown = true;
    } else {
      input.mouseDown = false;
    }
  }
}
