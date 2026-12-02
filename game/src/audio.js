// Nova Harvest — sound. Every sound is synthesized live with WebAudio:
// no audio files, no network, nothing to load. The AudioContext is created
// on the first user gesture (a browser rule), and every effect is a short
// oscillator/noise envelope so the mix stays light.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicNodes = null;
  }

  // Call from any user gesture (click, keydown). Safe to call repeatedly.
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextClass) return;
    this.context = new AudioContextClass();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone({ frequency, endFrequency = null, duration = 0.15, type = 'sine', volume = 0.25, delay = 0 }) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, frequency), start);
    if (endFrequency !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  noise({ duration = 0.3, volume = 0.3, lowpass = 1200, delay = 0 }) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(start);
  }

  shoot() {
    this.tone({ frequency: 880, endFrequency: 220, duration: 0.09, type: 'square', volume: 0.08 });
  }

  enemyDown(combo) {
    const base = 220 + Math.min(combo, 12) * 28;
    this.tone({ frequency: base, endFrequency: base * 1.8, duration: 0.12, type: 'triangle', volume: 0.16 });
    this.noise({ duration: 0.18, volume: 0.14, lowpass: 2400 });
  }

  shard() {
    this.tone({ frequency: 1320, endFrequency: 1980, duration: 0.08, type: 'sine', volume: 0.1 });
  }

  graze() {
    this.tone({ frequency: 520, endFrequency: 780, duration: 0.07, type: 'sine', volume: 0.07 });
  }

  playerHit() {
    this.noise({ duration: 0.45, volume: 0.35, lowpass: 900 });
    this.tone({ frequency: 160, endFrequency: 40, duration: 0.4, type: 'sawtooth', volume: 0.22 });
  }

  pickup() {
    [523, 659, 784].forEach((frequency, i) => {
      this.tone({ frequency, duration: 0.1, type: 'sine', volume: 0.12, delay: i * 0.06 });
    });
  }

  bomb() {
    this.noise({ duration: 0.7, volume: 0.4, lowpass: 700 });
    this.tone({ frequency: 90, endFrequency: 30, duration: 0.6, type: 'sine', volume: 0.3 });
  }

  waveStart(wave) {
    const root = 262 * (1 + (wave - 1) * 0.03);
    [1, 1.25, 1.5].forEach((ratio, i) => {
      this.tone({ frequency: root * ratio, duration: 0.16, type: 'triangle', volume: 0.14, delay: i * 0.09 });
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((frequency, i) => {
      this.tone({ frequency, duration: 0.28, type: 'triangle', volume: 0.16, delay: i * 0.18 });
    });
  }

  // A slow two-chord pad that breathes under the action. It is a timer, not
  // a looped file: startMusic/stopMusic own the oscillators outright.
  startMusic() {
    if (!this.context || this.musicNodes) return;
    const gain = this.context.createGain();
    gain.gain.value = 0.045;
    gain.connect(this.master);
    const oscillators = [55, 82.5, 110, 164.8].map((frequency) => {
      const osc = this.context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      osc.connect(gain);
      osc.start();
      return osc;
    });
    this.musicNodes = { gain, oscillators };
  }

  stopMusic() {
    if (!this.musicNodes) return;
    const { gain, oscillators } = this.musicNodes;
    this.musicNodes = null;
    try {
      gain.gain.linearRampToValueAtTime(0, this.context.currentTime + 0.4);
      oscillators.forEach((osc) => osc.stop(this.context.currentTime + 0.45));
    } catch {
      // The context may already be closed; silence is the same either way.
    }
  }
}
