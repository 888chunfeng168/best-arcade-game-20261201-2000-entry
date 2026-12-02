// Nova Harvest — tuning constants. One place for every number the game
// balances on, so a wave can be retuned without touching the logic.
export const CONFIG = {
  // Arena: the canvas is fixed-logical and scaled to the window.
  WORLD_WIDTH: 1280,
  WORLD_HEIGHT: 900,
  PLAYER_RADIUS: 16,
  PLAYER_SPEED: 340,
  PLAYER_ACCEL: 2600,
  PLAYER_DRAG: 0.86,
  BULLET_SPEED: 720,
  BULLET_RADIUS: 4,
  FIRE_INTERVAL: 0.14,
  OVERDRIVE_FIRE_INTERVAL: 0.07,
  OVERDRIVE_SECONDS: 8,
  PLAYER_LIVES: 3,
  RESPAWN_INVULNERABLE_SECONDS: 2.5,
  // Shards: what enemies drop, what the score feeds on.
  SHARD_VALUE: 10,
  SHARD_MAGNET_RADIUS: 150,
  SHARD_COLLECT_RADIUS: 26,
  SHARD_LIFETIME_SECONDS: 9,
  COMBO_WINDOW_SECONDS: 3.5,
  COMBO_MAX_MULTIPLIER: 12,
  // Risk pays: grazing an enemy bullet or hull without dying.
  GRAZE_RADIUS: 34,
  GRAZE_VALUE: 25,
  GRAZE_COOLDOWN_SECONDS: 0.6,
  // Nova bomb: clears the screen, limited stock.
  BOMBS_START: 2,
  BOMB_MAX: 3,
  // Waves: each wave adds drones and speed, and a new pattern.
  WAVE_CLEAR_BONUS: 250,
  WAVE_SPAWN_INTERVAL_START: 1.15,
  WAVE_SPAWN_INTERVAL_MIN: 0.32,
  WAVE_SPAWN_INTERVAL_STEP: 0.07,
  WAVE_ENEMY_SPEED_STEP: 12,
  WAVE_ENEMY_HP_STEP: 0.35,
  // Enemy flavours, by wave they first appear in.
  ENEMY_TYPES: {
    ember: { firstWave: 1, hp: 1, speed: 95, radius: 15, score: 50, shards: 3, color: '#ff5d73' },
    spinner: { firstWave: 2, hp: 2, speed: 70, radius: 17, score: 120, shards: 5, color: '#ffb02e' },
    splitter: { firstWave: 3, hp: 3, speed: 60, radius: 22, score: 200, shards: 6, color: '#b06bff' },
    mini: { firstWave: 3, hp: 1, speed: 150, radius: 9, score: 30, shards: 1, color: '#ff7ad9' },
  },
  PICKUP_DROP_CHANCE: 0.09,
  PICKUP_LIFETIME_SECONDS: 10,
  // Feel: shake, flash and slow-mo on the big moments.
  SHAKE_ON_DEATH: 14,
  SHAKE_ON_HIT: 7,
  HIT_STOP_SECONDS: 0.045,
  // Presentation.
  STAR_COUNT: 130,
  NEBULA_COUNT: 5,
  PARTICLE_CAP: 420,
};
