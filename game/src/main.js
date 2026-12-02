// Nova Harvest — bootstrap. Wires the canvas, the game, the renderer and
// the sound together, runs the fixed-step loop, and owns the screen-level
// keys: Enter/click to start, P to pause, M to mute, R to restart, B for
// the nova bomb (handled in the game). `?shot=` stages a screenshot state.

import { CONFIG } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { Game } from './game.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.WORLD_WIDTH;
canvas.height = CONFIG.WORLD_HEIGHT;

const sound = new SoundBank();
const input = new Input(canvas);
const renderer = new Renderer(canvas);
const game = new Game(sound);
const status = document.getElementById('status');

// A read handle for play-testing and debugging; the game never reads it.
window.__novaGame = game;

input.onFirstGesture = () => {
  sound.ensure();
  sound.startMusic();
};

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / CONFIG.WORLD_WIDTH, window.innerHeight / CONFIG.WORLD_HEIGHT);
  canvas.style.width = `${Math.floor(CONFIG.WORLD_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(CONFIG.WORLD_HEIGHT * scale)}px`;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function draw() {
  renderer.begin(game.shake, game.time);
  if (game.state === 'title') {
    for (const enemy of game.enemies) renderer.drawEnemy(enemy, game.time);
    renderer.drawParticles(game.particles);
    renderer.drawTitle(game.best, game.time);
  } else {
    for (const shard of game.shards) renderer.drawShard(shard);
    for (const pickup of game.pickups) renderer.drawPickup(pickup);
    for (const enemy of game.enemies) renderer.drawEnemy(enemy, game.time);
    for (const bullet of game.bullets) renderer.drawBullet(bullet);
    for (const bullet of game.enemyBullets) renderer.drawBullet(bullet);
    if (game.state !== 'gameover') renderer.drawPlayer(game.player, game.time);
    renderer.drawParticles(game.particles);
    renderer.drawFloatTexts(game.floatTexts);
    renderer.drawHud({
      screen: game.state,
      score: game.score,
      lives: Math.max(0, game.lives),
      wave: game.wave,
      comboMultiplier: game.comboMultiplier,
      bombs: game.bombs,
      overdrive: game.player.overdrive,
      shield: game.player.shield,
      announce: game.announce,
      announceTimer: game.announceTimer,
    });
    if (game.state === 'paused') renderer.drawPaused();
    if (game.state === 'gameover') renderer.drawGameOver(game);
  }
  renderer.end();
}

function handleScreenKeys() {
  if (input.wasPressed('KeyM')) {
    sound.ensure();
    sound.setMuted(!sound.muted);
    status.textContent = sound.muted ? 'Sound off — press M to unmute' : '';
  }
  if (game.state === 'title') {
    if (input.wasPressed('Enter', 'Space') || input.mousePressed) {
      sound.ensure();
      game.startGame();
    }
    return;
  }
  if (game.state === 'playing' || game.state === 'paused') {
    if (input.wasPressed('KeyP') || (game.state === 'paused' && input.mousePressed)) game.togglePause();
    return;
  }
  if (game.state === 'gameover') {
    if (input.wasPressed('KeyR', 'Enter', 'Space') || input.mousePressed) {
      sound.ensure();
      game.startGame();
    }
  }
}

// Screenshot staging: ?shot=start|play|storm|end (see shots.js). The play
// shots run the autopilot for a few seconds so the frame is mid-action.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let shotApplied = false;
if (shot) {
  shotApplied = applyShot(game, shot);
  if (shotApplied) status.textContent = '';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleScreenKeys();
  game.update(dt, input);
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
