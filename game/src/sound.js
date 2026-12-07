// Quorble Cup — sound.js
// One job: every sound in the game, synthesized live with WebAudio
// oscillators — no audio files, no network, nothing to download.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Create the audio context on the first user gesture. */
  unlock() {
    if (!this.ctx) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (Ctor) this.ctx = new Ctor();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type, gain, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** Boot thump when a foot meets the ball. */
  kick(hard = false) {
    this._tone(hard ? 150 : 120, 0.09, 'sine', 0.5, 0, 55);
    if (hard) this._tone(320, 0.06, 'triangle', 0.18, 0, 140);
  }

  /** Short referee whistle: one blast, or two for full time. */
  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      this._tone(2350, 0.16, 'square', 0.12, i * 0.22);
      this._tone(2480, 0.16, 'square', 0.08, i * 0.22);
    }
  }

  /** Rising cheer for a goal: a little fanfare over crowd noise. */
  goalCheer() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this._tone(n, 0.22, 'triangle', 0.22, i * 0.09));
    this._tone(1047, 0.5, 'triangle', 0.2, 0.4);
    this._crowdNoise(0.9);
  }

  /** A soft click for menu buttons. */
  click() {
    this._tone(880, 0.05, 'sine', 0.15);
  }

  /** White-noise swell standing in for a crowd. */
  _crowdNoise(dur) {
    if (!this.ctx || this.muted) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((Math.PI * i) / len);
      data[i] = (Math.random() * 2 - 1) * env * 0.16;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    src.connect(filter);
    filter.connect(this.ctx.destination);
    src.start();
  }
}
