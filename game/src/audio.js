// Synthesized WebAudio: card swishes, chimes, thuds — no audio files.
export class Sfx {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur = 0.16, type = 'sine', gain = 0.12, when = 0, slide = 0) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  noise(dur = 0.12, gain = 0.08, when = 0) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const amp = this.ctx.createGain(); amp.gain.value = gain;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 1400;
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t);
  }
  playCard() { this.noise(0.14, 0.1); this.tone(660, 0.12, 'triangle', 0.08, 0.03); }
  draw() { this.noise(0.09, 0.05); }
  attack() { this.tone(220, 0.18, 'sawtooth', 0.07, 0, -140); this.noise(0.1, 0.09, 0.02); }
  hurt() { this.tone(140, 0.22, 'square', 0.07, 0, -60); }
  spell() { [880, 1174, 1568].forEach((f, i) => this.tone(f, 0.22, 'sine', 0.07, i * 0.07)); }
  mend() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.26, 'sine', 0.07, i * 0.09)); }
  turn() { this.tone(440, 0.14, 'triangle', 0.08); this.tone(587, 0.18, 'triangle', 0.08, 0.1); }
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.11, i * 0.13)); }
  lose() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.45, 'triangle', 0.1, i * 0.17)); }
}
