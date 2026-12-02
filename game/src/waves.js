// Nova Harvest — wave director. A wave is a budget of drones spent over
// time in readable patterns (rings, lines, flanks), never a random spray:
// the player should always see the next threat coming. The director also
// owns the between-wave breather and the clear bonus.

import { CONFIG } from './config.js';
import { makeEnemy } from './entities.js';

export class WaveDirector {
  constructor() {
    this.wave = 0;
    this.spawned = 0;
    this.toSpawn = 0;
    this.spawnTimer = 0;
    this.spawnInterval = CONFIG.WAVE_SPAWN_INTERVAL_START;
    this.betweenWaves = 0;
    this.announce = '';
    this.announceTimer = 0;
  }

  startWave(wave) {
    this.wave = wave;
    // Wave size grows, then plateaus so late waves stay fair.
    this.toSpawn = Math.min(10 + wave * 4, 46);
    this.spawned = 0;
    this.spawnTimer = 0.4;
    this.spawnInterval = Math.max(
      CONFIG.WAVE_SPAWN_INTERVAL_MIN,
      CONFIG.WAVE_SPAWN_INTERVAL_START - (wave - 1) * CONFIG.WAVE_SPAWN_INTERVAL_STEP,
    );
    this.announce = `WAVE ${wave}`;
    this.announceTimer = 2.2;
  }

  startBreather(seconds) {
    this.betweenWaves = seconds;
  }

  // Returns freshly spawned enemies. `onWaveStart` fires once per wave so
  // the game can play the fanfare and show the banner.
  update(dt, enemies, onWaveStart) {
    if (this.announceTimer > 0) this.announceTimer -= dt;
    if (this.betweenWaves > 0) {
      this.betweenWaves -= dt;
      if (this.betweenWaves <= 0) {
        this.startWave(this.wave + 1);
        onWaveStart(this.wave);
      }
      return;
    }
    if (this.spawned >= this.toSpawn) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    this.spawnTimer = this.spawnInterval * (0.85 + Math.random() * 0.3);
    this.spawned += 1;
    this.spawnPattern(enemies);
  }

  pickType() {
    const unlocked = Object.entries(CONFIG.ENEMY_TYPES)
      .filter(([name, def]) => def.firstWave <= this.wave && name !== 'mini')
      .map(([name]) => name);
    // Early waves lean on embers; later waves mix the roster in.
    const weights = { ember: Math.max(1, 5 - this.wave), spinner: 2, splitter: this.wave >= 3 ? 2 : 0 };
    const bag = [];
    for (const name of unlocked) {
      const weight = weights[name] ?? 1;
      for (let i = 0; i < weight; i += 1) bag.push(name);
    }
    return bag[Math.floor(Math.random() * bag.length)] ?? 'ember';
  }

  edgePoint(margin = 40) {
    const side = Math.floor(Math.random() * 4);
    const w = CONFIG.WORLD_WIDTH;
    const h = CONFIG.WORLD_HEIGHT;
    if (side === 0) return { x: margin + Math.random() * (w - margin * 2), y: 56 + margin };
    if (side === 1) return { x: margin + Math.random() * (w - margin * 2), y: h - margin };
    if (side === 2) return { x: margin, y: 56 + margin + Math.random() * (h - 56 - margin * 2) };
    return { x: w - margin, y: 56 + margin + Math.random() * (h - 56 - margin * 2) };
  }

  spawnPattern(enemies) {
    const roll = Math.random();
    if (roll < 0.22 && this.wave >= 2) {
      // Ring: five embers arrive from all sides at once.
      for (let i = 0; i < 5; i += 1) {
        const angle = (i / 5) * Math.PI * 2;
        const x = CONFIG.WORLD_WIDTH / 2 + Math.cos(angle) * 420;
        const y = CONFIG.WORLD_HEIGHT / 2 + Math.sin(angle) * 320;
        enemies.push(makeEnemy('ember', Math.max(30, Math.min(CONFIG.WORLD_WIDTH - 30, x)), Math.max(80, Math.min(CONFIG.WORLD_HEIGHT - 30, y)), this.wave));
      }
      return;
    }
    if (roll < 0.4 && this.wave >= 2) {
      // Line: three of the wave's type march in from one edge.
      const type = this.pickType();
      const point = this.edgePoint();
      const horizontal = point.y < 120 || point.y > CONFIG.WORLD_HEIGHT - 120;
      for (let i = 0; i < 3; i += 1) {
        const offset = (i - 1) * 54;
        enemies.push(makeEnemy(
          type,
          horizontal ? point.x + offset : point.x,
          horizontal ? point.y : point.y + offset,
          this.wave,
        ));
      }
      return;
    }
    // Single scout from an edge.
    const point = this.edgePoint();
    enemies.push(makeEnemy(this.pickType(), point.x, point.y, this.wave));
  }

  get waveCleared() {
    return this.spawned >= this.toSpawn;
  }
}
