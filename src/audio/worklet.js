// Runs on the sound thread. Copied to public/sound/worklet.js by npm run bake.
//
// "air" is the sound of the grains: a cloud of tiny taps, each one a grain touching the next. How fast
// they move sets how many there are, their height sets the pitch, and their place sets left or right.
// It also carries the low rumble of the marble while it rolls.
// "ceiling" keeps the loudest moment under -1.5 dBFS without squashing anything quieter.

class Air extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    const p = (name, defaultValue, minValue, maxValue) => ({ name, defaultValue, minValue, maxValue, automationRate: "k-rate" });
    return [p("density", 0, 0, 320), p("height", 0.5, 0, 1), p("pan", 0, -1, 1), p("spread", 0.5, 0, 1), p("roll", 0, 0, 1), p("rollPan", 0, -1, 1)];
  }
  constructor() {
    super();
    this.seed = 20261222;
    this.steps = [0, 3, 5, 8, 10];
    this.voices = Array.from({ length: 40 }, () => ({ on: false, t: 0, w: 0, step: 0, fall: 0, l: 0, r: 0, tone: 0, low: 0, cut: 0 }));
    this.a = this.b = this.c = this.wob = 0;
    this.level = 0;
    this.port.onmessage = (e) => { if (e.data.steps) this.steps = e.data.steps; };
  }
  random() {
    let t = (this.seed = (this.seed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  spawn(height, pan, spread) {
    const v = this.voices.find((x) => !x.on);
    if (!v) return;
    const s = this.steps, h = Math.min(1, Math.max(0, height + (this.random() - 0.5) * 0.35)), k = Math.floor(h * s.length * 2.6), oct = Math.floor(k / s.length);
    const f = 587.33 * 2 ** ((s[k % s.length] + 12 * oct) / 12);
    const g = 0.25 + 0.75 * this.random() ** 2, p = Math.min(1, Math.max(-1, pan + (this.random() - 0.5) * 2 * spread)), a = ((p + 1) * Math.PI) / 4;
    v.on = true;
    v.t = 0;
    v.w = 0;
    v.step = (2 * Math.PI * f) / sampleRate;
    v.fall = Math.exp(-1 / (sampleRate * (0.006 + 0.03 * this.random())));
    v.tone = this.random() < 0.45 ? 1 : 0.16;
    v.cut = 0.25 + 0.4 * h;
    v.low = 0;
    v.l = Math.cos(a) * g;
    v.r = Math.sin(a) * g;
  }
  process(_, [out], q) {
    const [L, R = out[0]] = out, n = L.length, chance = q.density[0] / sampleRate, height = q.height[0], pan = q.pan[0], spread = q.spread[0];
    const roll = q.roll[0], ra = ((q.rollPan[0] + 1) * Math.PI) / 4, rl = Math.cos(ra), rr = Math.sin(ra);
    for (let i = 0; i < n; i++) {
      if (chance > 0 && this.random() < chance) this.spawn(height, pan, spread);
      let l = 0, r = 0;
      for (const v of this.voices) {
        if (!v.on) continue;
        const rise = v.t < 32 ? v.t / 32 : 1;
        v.t++;
        v.w += v.step;
        v.low += (this.random() * 2 - 1 - v.low) * v.cut;
        const s = rise * (v.tone * 0.5 * Math.sin(v.w) + (1 - v.tone) * 0.55 * v.low);
        l += s * v.l;
        r += s * v.r;
        v.l *= v.fall;
        v.r *= v.fall;
        if (v.t > 64 && Math.abs(v.l) + Math.abs(v.r) < 0.0004) v.on = false;
      }
      // Stone rolling on stone: dull noise, 90 to 600 Hz so small speakers carry it, that swells once a turn.
      this.level += (roll - this.level) * 0.0006;
      if (this.level > 0.0002) {
        const x = this.random() * 2 - 1, k = 0.02 + 0.06 * this.level;
        this.a += (x - this.a) * k;
        this.b += (this.a - this.b) * k;
        this.c += (this.b - this.c) * 0.012;
        this.wob += ((2 + 9 * this.level) * 2 * Math.PI) / sampleRate;
        const s = (this.b - this.c) * this.level * (9 + 2.7 * Math.sin(this.wob));
        l += s * rl;
        r += s * rr;
      }
      L[i] = l * 0.5;
      R[i] = r * 0.5;
    }
    return true;
  }
}

class Ceiling extends AudioWorkletProcessor {
  constructor() {
    super();
    this.n = 128 * Math.ceil((0.004 * sampleRate) / 128);
    this.buf = [new Float32Array(this.n), new Float32Array(this.n)];
    this.peaks = new Float32Array(this.n);
    this.i = 0;
    this.gain = 1;
    this.top = 10 ** (-1.5 / 20);
    this.back = 1 - Math.exp(-1 / (0.16 * sampleRate));
    this.down = 1 - Math.exp(-4 / this.n);
  }
  process([input], [out]) {
    const a = input[0], b = input[1] ?? a, [L, R = L] = out;
    for (let k = 0; k < L.length; k++) {
      const x = a ? a[k] : 0, y = b ? b[k] : 0, i = this.i;
      L[k] = this.buf[0][i];
      R[k] = this.buf[1][i];
      this.buf[0][i] = x;
      this.buf[1][i] = y;
      this.peaks[i] = Math.max(Math.abs(x), Math.abs(y));
      this.i = (i + 1) % this.n;
      if ((k & 15) === 0) { let m = 0; for (const p of this.peaks) if (p > m) m = p; this.want = m > this.top ? this.top / m : 1; }
      this.gain += (this.want - this.gain) * (this.want < this.gain ? this.down : this.back);
      // The last word: whatever the smooth part missed is still held at the ceiling.
      const g = this.gain, m = Math.max(Math.abs(L[k]), Math.abs(R[k])) * g, h = m > this.top ? (this.top / m) * g : g;
      L[k] *= h;
      R[k] *= h;
    }
    return true;
  }
}

registerProcessor("air", Air);
registerProcessor("ceiling", Ceiling);
