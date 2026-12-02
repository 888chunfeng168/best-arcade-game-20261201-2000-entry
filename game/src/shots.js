// Nova Harvest — screenshot staging. `?shot=<name>` puts the game into a
// fixed, lively state so the screenshots are real renders of the game's own
// code, not a mock-up: the title screen, two waves of live play driven by
// the autopilot, and a game-over screen with a final score. The seeded
// random stream makes the layout repeatable run to run.

import { CONFIG } from './config.js';
import { makeEnemy, makePickup, makeShard } from './entities.js';

// A small deterministic PRNG, so a shot's layout is the same every run.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const SHOT_LAYOUTS = {
  start: { wave: 1, score: 0, lives: 3, combo: 0, enemies: 6, shards: 0 },
  play: { wave: 2, score: 1240, lives: 3, combo: 3, enemies: 9, shards: 12 },
  storm: { wave: 5, score: 8650, lives: 2, combo: 7, enemies: 16, shards: 20 },
  end: { wave: 6, score: 12480, lives: 0, combo: 0, enemies: 0, shards: 0 },
};

export function applyShot(game, name) {
  const layout = SHOT_LAYOUTS[name];
  if (!layout) return false;
  const random = seededRandom(0x9e3779b9 + name.length * 7919);
  const keepRandom = Math.random;
  Math.random = random;
  try {
    game.startGame();
    game.director.wave = layout.wave;
    game.director.toSpawn = layout.enemies;
    game.director.spawned = layout.enemies;
    game.director.spawnInterval = 0.6;
    game.score = layout.score;
    game.lives = layout.lives;
    game.combo = layout.combo;
    game.comboTimer = CONFIG.COMBO_WINDOW_SECONDS;
    game.bestCombo = Math.max(game.bestCombo, 1 + layout.combo);
    game.kills = layout.wave * 14;
    game.shardsCollected = layout.wave * 22;
    game.bombs = layout.wave >= 5 ? 1 : 2;
    if (layout.wave >= 5) game.player.shield = true;
    if (layout.wave >= 5) game.player.overdrive = 6;
    const types = ['ember', 'ember', 'spinner', 'ember', 'splitter', 'spinner'];
    for (let i = 0; i < layout.enemies; i += 1) {
      const x = 90 + random() * (CONFIG.WORLD_WIDTH - 180);
      const y = 130 + random() * (CONFIG.WORLD_HEIGHT - 260);
      const type = types[Math.floor(random() * types.length)];
      game.enemies.push(makeEnemy(type, x, y, layout.wave));
    }
    for (let i = 0; i < layout.shards; i += 1) {
      const x = 90 + random() * (CONFIG.WORLD_WIDTH - 180);
      const y = 130 + random() * (CONFIG.WORLD_HEIGHT - 260);
      game.shards.push(makeShard(x, y, CONFIG.SHARD_VALUE));
    }
    if (layout.wave >= 2) game.pickups.push(makePickup(240, 300, 'shield'));
    if (name === 'start') {
      game.toTitle();
    } else if (name === 'end') {
      game.bestCombo = 12;
      game.endGame();
    } else {
      // Live play under the autopilot, so the frame is mid-action.
      game.autopilot = true;
      game.director.announce = `WAVE ${layout.wave}`;
      game.director.announceTimer = 0;
    }
  } finally {
    Math.random = keepRandom;
  }
  return true;
}
