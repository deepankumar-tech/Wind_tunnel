/**
 * Lightweight Web Audio API sound manager for UI feedback and ambient wind.
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.windGain = null;
    this.windFilter = null;
    this.windPlaying = false;
  }

  #ensureContext() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(this.enabled && this.windPlaying ? 0.045 : 0, this.ctx.currentTime, 0.08);
    }
    if (this.enabled) {
      this.playClick();
    }
    return this.enabled;
  }

  startWind() {
    this.windPlaying = true;
    if (!this.enabled) return;
    this.#ensureContext();
    if (!this.ctx) return;

    if (!this.windGain) {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 380;
      this.windFilter.Q.value = 1.2;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;

      noise.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.ctx.destination);
      noise.start();
    }

    this.windGain.gain.setTargetAtTime(0.045, this.ctx.currentTime, 0.15);
  }

  stopWind() {
    this.windPlaying = false;
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    }
  }

  setWindIntensity(strength) {
    if (!this.enabled || !this.windPlaying || !this.windGain || !this.ctx) return;
    const vol = Math.min(0.09, 0.02 + strength * 0.035);
    const freq = 280 + strength * 220;
    this.windGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.1);
    this.windFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.1);
  }

  playHover() {
    if (!this.enabled) return;
    this.#ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.045);

    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.055);
  }

  playClick() {
    if (!this.enabled) return;
    this.#ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.1);
  }
}
