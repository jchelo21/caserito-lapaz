// Lightweight WebAudio SFX for Caserito: La Paz (zero external files)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }
  tone(freq, dur = 0.09, type = "triangle", vol = 0.12, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  click() { this.tone(520, 0.05, "triangle", 0.08); }
  chat() { this.tone(740, 0.07, "sine", 0.1); this.tone(980, 0.09, "sine", 0.1, 0.07); }
  coin() { this.tone(880, 0.07, "square", 0.07); this.tone(1320, 0.12, "square", 0.07, 0.06); }
  cash() {
    this.tone(660, 0.08, "triangle", 0.12, 0);
    this.tone(880, 0.08, "triangle", 0.12, 0.07);
    this.tone(1174, 0.16, "triangle", 0.14, 0.14);
  }
  bump() { this.tone(150, 0.14, "sawtooth", 0.13); this.tone(110, 0.16, "sawtooth", 0.1, 0.06); }
  honk() {
    this.tone(420, 0.18, "sawtooth", 0.11, 0);
    this.tone(525, 0.18, "sawtooth", 0.1, 0);
  }
  achieve() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.12, "triangle", 0.12, i * 0.08));
  }
  dayEnd() {
    [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.15, "triangle", 0.13, i * 0.1));
  }
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
export const sfx = new SoundEngine();
