// Nova Harvest — rendering. One canvas, one look: deep-space navy, neon
// glow, big readable HUD. Every sprite is drawn in code (paths and arcs),
// so the game needs no image files at all.

import { CONFIG } from './config.js';

const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    this.nebulae = [];
    for (let i = 0; i < CONFIG.STAR_COUNT; i += 1) {
      this.stars.push({
        x: Math.random() * CONFIG.WORLD_WIDTH,
        y: Math.random() * CONFIG.WORLD_HEIGHT,
        depth: 0.25 + Math.random() * 0.75,
        size: 0.6 + Math.random() * 1.8,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
    const nebulaColors = ['#1b2a6b', '#4b1b6b', '#0b3b4b', '#5b1b3a', '#14335e'];
    for (let i = 0; i < CONFIG.NEBULA_COUNT; i += 1) {
      this.nebulae.push({
        x: Math.random() * CONFIG.WORLD_WIDTH,
        y: 60 + Math.random() * (CONFIG.WORLD_HEIGHT - 120),
        radius: 180 + Math.random() * 260,
        color: nebulaColors[i % nebulaColors.length],
      });
    }
  }

  // --- frame ------------------------------------------------------------

  begin(shake, time) {
    const { ctx } = this;
    ctx.save();
    if (shake > 0.2) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    this.drawBackground(time);
  }

  end() {
    this.ctx.restore();
  }

  drawBackground(time) {
    const { ctx } = this;
    const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.WORLD_HEIGHT);
    gradient.addColorStop(0, '#070b1d');
    gradient.addColorStop(0.55, '#0a1030');
    gradient.addColorStop(1, '#12082b');
    ctx.fillStyle = gradient;
    ctx.fillRect(-20, -20, CONFIG.WORLD_WIDTH + 40, CONFIG.WORLD_HEIGHT + 40);
    for (const nebula of this.nebulae) {
      const glow = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
      glow.addColorStop(0, `${nebula.color}55`);
      glow.addColorStop(1, '#00000000');
      ctx.fillStyle = glow;
      ctx.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
    }
    for (const star of this.stars) {
      const alpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 1.4 + star.twinkle));
      ctx.globalAlpha = alpha * star.depth;
      ctx.fillStyle = '#cfe4ff';
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    // Faint playfield grid, so motion reads at a glance.
    ctx.strokeStyle = '#ffffff10';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 80; x < CONFIG.WORLD_WIDTH; x += 80) { ctx.moveTo(x, 56); ctx.lineTo(x, CONFIG.WORLD_HEIGHT); }
    for (let y = 136; y < CONFIG.WORLD_HEIGHT; y += 80) { ctx.moveTo(0, y); ctx.lineTo(CONFIG.WORLD_WIDTH, y); }
    ctx.stroke();
  }

  // --- entities -----------------------------------------------------------

  drawPlayer(player, time) {
    const { ctx } = this;
    // Blink while invulnerable, but never vanish: the ship stays readable.
    const blinking = player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
    ctx.save();
    if (blinking) ctx.globalAlpha = 0.35;
    ctx.translate(player.x, player.y);
    ctx.rotate(player.aimAngle);
    // Engine flame, flickering with thrust.
    const flame = 14 + player.thrust * 16 + Math.sin(time * 40) * 3;
    const flameGradient = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    flameGradient.addColorStop(0, '#ffd76a');
    flameGradient.addColorStop(1, '#ff5d7300');
    ctx.fillStyle = flameGradient;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
    // Hull: a sleek arrow with a cyan core.
    ctx.shadowColor = '#37e0ff';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#0e2a4a';
    ctx.strokeStyle = '#37e0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-14, -13);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-14, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#aef4ff';
    ctx.beginPath();
    ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (player.shield) {
      ctx.save();
      ctx.strokeStyle = '#7dffd4';
      ctx.globalAlpha = 0.65 + 0.25 * Math.sin(time * 6);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawEnemy(enemy, time) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.shadowColor = enemy.color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = enemy.flash > 0 ? '#ffffff' : enemy.color;
    ctx.strokeStyle = '#ffffffcc';
    ctx.lineWidth = 1.5;
    if (enemy.type === 'ember') {
      ctx.rotate(Math.atan2(enemy.vy, enemy.vx));
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-12, -12);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-12, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (enemy.type === 'spinner') {
      ctx.rotate(enemy.angle);
      ctx.beginPath();
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2;
        const r = i % 2 === 0 ? 19 : 9;
        ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1a0b00';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Splitter (hexagon) and mini (small diamond) share the faceted look.
      const sides = enemy.type === 'splitter' ? 6 : 4;
      ctx.rotate(enemy.wobble * 0.4);
      ctx.beginPath();
      for (let i = 0; i < sides; i += 1) {
        const a = (i / sides) * Math.PI * 2;
        ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * enemy.radius, Math.sin(a) * enemy.radius);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff55';
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Health pips on anything tougher than one hit.
    if (enemy.maxHp > 1 && enemy.hp < enemy.maxHp) {
      const width = enemy.radius * 2;
      const ratio = enemy.hp / enemy.maxHp;
      ctx.fillStyle = '#ffffff33';
      ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 10, width, 4);
      ctx.fillStyle = enemy.color;
      ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 10, width * ratio, 4);
    }
  }

  drawBullet(bullet) {
    const { ctx } = this;
    ctx.save();
    ctx.shadowColor = bullet.friendly ? '#7df9ff' : '#ff9d5c';
    ctx.shadowBlur = 10;
    ctx.fillStyle = bullet.friendly ? '#aef4ff' : '#ffb37d';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawShard(shard) {
    const { ctx } = this;
    const blink = shard.life < 2 ? (Math.floor(shard.life * 6) % 2 === 0 ? 0.25 : 1) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.pulse);
    ctx.shadowColor = '#ffd76a';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffd76a';
    const r = shard.radius;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.7, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawPickup(pickup) {
    const { ctx } = this;
    const colors = { shield: '#7dffd4', bomb: '#ff5d73', overdrive: '#ffb02e' };
    const labels = { shield: 'S', bomb: 'B', overdrive: 'O' };
    ctx.save();
    ctx.translate(pickup.x, pickup.y);
    ctx.shadowColor = colors[pickup.type];
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#0b1030';
    ctx.strokeStyle = colors[pickup.type];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, pickup.radius + Math.sin(pickup.pulse) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = colors[pickup.type];
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[pickup.type], 0, 1);
    ctx.restore();
  }

  drawParticles(particles) {
    const { ctx } = this;
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloatTexts(texts) {
    const { ctx } = this;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of texts) {
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.font = `bold ${t.size}px ${FONT}`;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  // --- HUD ----------------------------------------------------------------

  drawHud(state) {
    const { ctx } = this;
    // Top bar.
    ctx.fillStyle = '#05081acc';
    ctx.fillRect(0, 0, CONFIG.WORLD_WIDTH, 56);
    ctx.strokeStyle = '#37e0ff44';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 56.5);
    ctx.lineTo(CONFIG.WORLD_WIDTH, 56.5);
    ctx.stroke();
    // Lives, top-left: little ships, one per life.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#8fa8c8';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('LIVES', 20, 20);
    for (let i = 0; i < state.lives; i += 1) {
      const x = 24 + i * 30;
      const y = 40;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#37e0ff';
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-7, -6);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Score, top-centre, big.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fa8c8';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('SCORE', CONFIG.WORLD_WIDTH / 2, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), CONFIG.WORLD_WIDTH / 2, 38);
    // Combo, to the left of the score so it never crowds the big number.
    if (state.comboMultiplier > 1) {
      ctx.textAlign = 'right';
      ctx.fillStyle = state.comboMultiplier >= 8 ? '#ffb02e' : '#ffd76a';
      ctx.font = `800 16px ${FONT}`;
      ctx.fillText(`COMBO x${state.comboMultiplier}`, CONFIG.WORLD_WIDTH / 2 - 130, 38);
      ctx.textAlign = 'center';
    }
    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8fa8c8';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('WAVE', CONFIG.WORLD_WIDTH - 20, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText(String(state.wave), CONFIG.WORLD_WIDTH - 20, 38);
    // Bombs and active effects, bottom-left — hidden on the game-over
    // screen, where the overlay carries the summary instead.
    if (state.screen !== 'gameover') {
      ctx.textAlign = 'left';
      ctx.font = `700 14px ${FONT}`;
      ctx.fillStyle = '#ff8ba0';
      ctx.fillText(`NOVA x${state.bombs}`, 20, CONFIG.WORLD_HEIGHT - 64);
      ctx.font = `600 13px ${FONT}`;
      let effectY = CONFIG.WORLD_HEIGHT - 44;
      if (state.overdrive > 0) {
        ctx.fillStyle = '#ffb02e';
        ctx.fillText(`OVERDRIVE ${state.overdrive.toFixed(0)}s`, 20, effectY);
        effectY -= 18;
      }
      if (state.shield) {
        ctx.fillStyle = '#7dffd4';
        ctx.fillText('SHIELD UP', 20, effectY);
      }
    }
    // Controls hint, bottom-right, small.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5d7396';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText('WASD move · mouse aim · hold click / SPACE fire · B nova · P pause · M mute', CONFIG.WORLD_WIDTH - 20, CONFIG.WORLD_HEIGHT - 24);
    // Wave banner, centre.
    if (state.announce) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.announceTimer * 1.5);
      ctx.textAlign = 'center';
      ctx.shadowColor = '#37e0ff';
      ctx.shadowBlur = 26;
      ctx.fillStyle = '#eaf7ff';
      ctx.font = `800 54px ${FONT}`;
      ctx.fillText(state.announce, CONFIG.WORLD_WIDTH / 2, CONFIG.WORLD_HEIGHT / 2 - 40);
      ctx.restore();
    }
  }

  // --- screens --------------------------------------------------------------

  drawTitle(best, time) {
    const { ctx } = this;
    const cx = CONFIG.WORLD_WIDTH / 2;
    ctx.fillStyle = '#05081a99';
    ctx.fillRect(0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);
    ctx.textAlign = 'center';
    ctx.shadowColor = '#37e0ff';
    ctx.shadowBlur = 34;
    ctx.fillStyle = '#eaf7ff';
    ctx.font = `800 84px ${FONT}`;
    ctx.fillText('NOVA HARVEST', cx, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd76a';
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText('SHATTER THE EMBER SWARM · GATHER THE FALLING STARS', cx, 300);
    ctx.fillStyle = '#cfe4ff';
    ctx.font = `400 19px ${FONT}`;
    ctx.fillText('Ember drones shatter into star shards. Shards are points —', cx, 380);
    ctx.fillText('chain kills fast to raise your combo, graze danger for bonus points,', cx, 408);
    ctx.fillText('and spend a nova bomb when the swarm closes in.', cx, 436);
    const pulse = 0.65 + 0.35 * Math.sin(time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#37e0ff';
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', cx, 520);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#8fa8c8';
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText('WASD / arrows — fly      Mouse — aim      Hold click or SPACE — fire      B — nova bomb', cx, 580);
    ctx.fillText('P — pause      M — mute', cx, 608);
    if (best > 0) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = `700 18px ${FONT}`;
      ctx.fillText(`BEST SCORE  ${best.toLocaleString('en-US')}`, cx, 668);
    }
    ctx.fillStyle = '#5d7396';
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText('An original arcade game — no network, no downloads, just you and the swarm.', cx, 780);
  }

  drawPaused() {
    const { ctx } = this;
    ctx.fillStyle = '#05081ab3';
    ctx.fillRect(0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eaf7ff';
    ctx.font = `800 56px ${FONT}`;
    ctx.fillText('PAUSED', CONFIG.WORLD_WIDTH / 2, CONFIG.WORLD_HEIGHT / 2 - 10);
    ctx.fillStyle = '#8fa8c8';
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText('Press P or click to keep flying', CONFIG.WORLD_WIDTH / 2, CONFIG.WORLD_HEIGHT / 2 + 40);
  }

  drawGameOver(state) {
    const { ctx } = this;
    const cx = CONFIG.WORLD_WIDTH / 2;
    ctx.fillStyle = '#0a0514cc';
    ctx.fillRect(0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff5d73';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ff8ba0';
    ctx.font = `800 72px ${FONT}`;
    ctx.fillText('GAME OVER', cx, 240);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#8fa8c8';
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText('FINAL SCORE', cx, 310);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText(state.score.toLocaleString('en-US'), cx, 372);
    ctx.fillStyle = '#cfe4ff';
    ctx.font = `600 20px ${FONT}`;
    const stats = [
      `WAVE REACHED  ${state.wave}`,
      `BEST COMBO  x${state.bestCombo}`,
      `SHARDS GATHERED  ${state.shardsCollected}`,
      `DRONES SHATTERED  ${state.kills}`,
    ];
    stats.forEach((line, i) => ctx.fillText(line, cx, 440 + i * 32));
    if (state.newBest) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = `800 24px ${FONT}`;
      ctx.fillText('★ NEW BEST SCORE ★', cx, 590);
    }
    const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 300);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#37e0ff';
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', cx, 660);
    ctx.globalAlpha = 1;
  }
}
