// Web Audio API ile gerçek zamanlı ağız senkronu.
// Sesin yüksekliği (RMS) -> ağız açıklığı
// 1. formant (F1, ~300-900 Hz)   -> ağız ne kadar açık (A yüksek, I/U düşük)
// 2. formant (F2, ~800-2500 Hz)  -> ağız geniş mi (E/I) yuvarlak mı (O/U)
// Yüksek frekans enerjisi (s, ş, z) -> dişler görünür, ağız dar açık
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export class LipSync {
  constructor(analyser, formantScale = 1.15) {
    this.an = analyser;
    this.an.fftSize = 2048;
    this.an.smoothingTimeConstant = 0.35;
    this.freq = new Float32Array(this.an.frequencyBinCount);
    this.time = new Float32Array(this.an.fftSize);
    this.fs = formantScale;
    this.peak = 0.05;
    this.out = { open: 0, wide: 0, round: 0, vol: 0 };
  }

  _bandStats(lo, hi) {
    const hz = this.an.context.sampleRate / this.an.fftSize;
    const i0 = Math.max(1, Math.floor(lo / hz)), i1 = Math.min(this.freq.length - 1, Math.ceil(hi / hz));
    let e = 0, c = 0;
    for (let i = i0; i <= i1; i++) {
      const p = Math.pow(10, this.freq[i] / 10);
      e += p; c += p * i * hz;
    }
    return { energy: e, centroid: e > 0 ? c / e : (lo + hi) / 2 };
  }

  update() {
    this.an.getFloatTimeDomainData(this.time);
    let sum = 0;
    for (let i = 0; i < this.time.length; i++) sum += this.time[i] * this.time[i];
    const rms = Math.sqrt(sum / this.time.length);

    this.peak = Math.max(rms, this.peak * 0.997, 0.02);
    let vol = clamp(rms / (this.peak * 0.75));
    if (rms < 0.006) vol = 0;

    if (vol === 0) {
      this.out = { open: 0, wide: 0, round: 0, vol: 0 };
      return this.out;
    }

    this.an.getFloatFrequencyData(this.freq);
    const s = this.fs;
    const f1 = this._bandStats(250 * s, 1000 * s);
    const f2 = this._bandStats(650 * s, 2500 * s);
    const hi = this._bandStats(3800 * s, 9000 * s);
    const total = f1.energy + f2.energy + hi.energy + 1e-12;

    const f1n = clamp((f1.centroid / s - 380) / 420);
    const f2n = clamp((f2.centroid / s - 1050) / 800);
    const sib = hi.energy / total;

    let open = Math.pow(vol, 0.8) * (0.3 + 0.8 * f1n);
    let round = clamp((1 - f2n) * 1.4 - 0.45) * clamp(1.2 - f1n);
    let wide = clamp(f2n * 1.3 - 0.25);
    if (sib > 0.3) {               // s, ş, z, f
      open *= 0.35;
      wide = Math.max(wide, 0.55);
      round *= 0.3;
    }
    this.out = { open: clamp(open), wide, round, vol };
    return this.out;
  }
}

// Ses yoksa (TTS hatası) metne göre sahte ağız hareketi
export class FakeLipSync {
  constructor() { this.until = 0; this.t = 0; }
  start(text) {
    this.t = 0;
    this.until = Math.max(0.8, text.length * 0.065);
  }
  get active() { return this.t < this.until; }
  update(dt) {
    this.t += dt;
    if (!this.active) return { open: 0, wide: 0, round: 0, vol: 0 };
    const x = this.t;
    const o = Math.max(0, Math.sin(x * 13) * 0.5 + Math.sin(x * 7.3) * 0.35 + 0.25);
    return { open: Math.min(1, o * 0.8), wide: (Math.sin(x * 3.1) + 1) * 0.3, round: (Math.sin(x * 2.3 + 1) + 1) * 0.25, vol: o };
  }
}
