// Kapya'nın sesi.
// - ElevenLabs (isteğe bağlı): en doğal ses. Türkçe parçalar Türkçe, İngilizce kelimeler İngilizce
//   telaffuzla seslendirilir. Her seslendirme telefonda saklanır (aynı cümle tekrar kota harcamaz).
// - Telefonun kendi sesi: ElevenLabs yoksa, kota biterse ya da hata olursa.
// - Ses tanıma: telefonun kendi ses tanıması (Web Speech API).
import { LipSync } from './lipsync.js';

const synth = window.speechSynthesis;

function pickVoice(voices, lang) {
  const prefix = lang.slice(0, 2);
  const cands = voices.filter((v) => v.lang && v.lang.replace('_', '-').toLowerCase().startsWith(prefix));
  if (!cands.length) return null;
  const score = (v) => {
    let s = 0;
    const l = v.lang.replace('_', '-').toLowerCase();
    if (l === lang.toLowerCase()) s += 4;
    if (/google/i.test(v.name)) s += 3;
    if (/female|kadın|samantha|zira|jenny|aria|emel|seda|filiz|yelda/i.test(v.name)) s += 2;
    if (/male|erkek|tolga|ahmet|david|guy/i.test(v.name)) s -= 2;
    if (v.localService) s += 1;
    return s;
  };
  return cands.sort((a, b) => score(b) - score(a))[0];
}

class QuotaError extends Error {}

// Aynı dildeki art arda parçaları tek parça yap (daha az istek, daha akıcı tonlama)
function mergeParts(parts) {
  const out = [];
  for (const p of parts) {
    const last = out[out.length - 1];
    if (last && last.lang === p.lang && last.lang === 'tr') last.text = `${last.text.trim()} ${p.text.trim()}`;
    else out.push({ lang: p.lang, text: p.text.trim() });
  }
  return out;
}

// ------------------------------------------------------------------ ElevenLabs
const EL_API = 'https://api.elevenlabs.io/v1';
const EL_PREFERRED = ['Jessica', 'Sarah', 'Laura', 'Lily', 'Alice', 'Matilda', 'Charlotte'];

class ElevenTTS {
  constructor() {
    this.key = '';
    this.voiceId = '';
    this.model = 'eleven_flash_v2_5';
    this.disabled = '';
    this.ctx = null;
    this.analyser = null;
    this.lip = null;
    this.current = null;
    this.maxConcurrent = 2;    // ücretsiz planda aynı anda izin verilen istek sınırı
    this.active = 0;
    this.waiters = [];
  }

  async _acquire() {
    while (this.active >= this.maxConcurrent) await new Promise((r) => this.waiters.push(r));
    this.active++;
  }

  _release() {
    this.active--;
    const w = this.waiters.shift();
    if (w) w();
  }

  configure(key, voiceId) {
    this.key = (key || '').trim();
    this.voiceId = voiceId || '';
    this.disabled = '';
  }

  get ready() { return !!this.key && !this.disabled; }

  ensureCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.connect(this.ctx.destination);
      this.lip = new LipSync(this.analyser, 1.15);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
  }

  async listVoices() {
    const r = await fetch(`${EL_API}/voices`, { headers: { 'xi-api-key': this.key } });
    if (r.status === 401) throw new Error('Anahtar geçersiz');
    if (!r.ok) throw new Error(`ElevenLabs ${r.status}`);
    const voices = (await r.json()).voices || [];
    const fem = voices.filter((v) => (v.labels || {}).gender === 'female');
    const rest = voices.filter((v) => !fem.includes(v));
    return [...fem, ...rest].map((v) => ({ id: v.voice_id, name: v.name, female: fem.includes(v) }));
  }

  async quota() {
    try {
      const r = await fetch(`${EL_API}/user/subscription`, { headers: { 'xi-api-key': this.key } });
      if (!r.ok) return null;
      const d = await r.json();
      return { used: d.character_count, limit: d.character_limit };
    } catch { return null; }
  }

  async defaultVoice() {
    const vs = await this.listVoices();
    for (const want of EL_PREFERRED) {
      const v = vs.find((x) => x.name.split(' ')[0] === want);
      if (v) return v.id;
    }
    return vs[0]?.id || '';
  }

  _cacheKey(lang, text) {
    return `https://kapya-tts.local/${this.voiceId}/${this.model}/${lang}/${encodeURIComponent(text)}`;
  }

  // ses verisi (önce telefondaki önbellekten)
  async fetchAudio(lang, text) {
    if (!this.voiceId) this.voiceId = await this.defaultVoice();
    const key = this._cacheKey(lang, text);
    let cache = null;
    try { cache = await caches.open('kapya-tts-v1'); } catch { /* önbellek yok (http) */ }
    if (cache) {
      const hit = await cache.match(key);
      if (hit) return hit.arrayBuffer();
    }
    const body = JSON.stringify({
      text,
      model_id: this.model,
      language_code: lang === 'en' ? 'en' : 'tr',
      voice_settings: {
        stability: 0.45, similarity_boost: 0.8, style: 0, use_speaker_boost: true,
        speed: lang === 'en' ? 0.85 : 0.95,   // İngilizce kelimeler yavaş ve net
      },
    });
    let r = null;
    await this._acquire();
    try {
      for (let attempt = 0; attempt < 4; attempt++) {
        r = await fetch(`${EL_API}/text-to-speech/${this.voiceId}?output_format=mp3_44100_64`, {
          method: 'POST',
          headers: { 'xi-api-key': this.key, 'Content-Type': 'application/json' },
          body,
        });
        if (r.ok) break;
        const errText = await r.clone().text();
        if (r.status === 401 || r.status === 402 || /quota/i.test(errText)) {
          throw new QuotaError(`ElevenLabs kullanılamıyor (${r.status})`);
        }
        // eşzamanlı istek sınırı / geçici hata: biraz bekleyip tekrar dene
        if (r.status === 429 || r.status >= 500) {
          if (/concurren/i.test(errText) && this.maxConcurrent > 1) this.maxConcurrent = 1;
          await new Promise((res) => setTimeout(res, 500 * (attempt + 1)));
          continue;
        }
        break;
      }
    } finally {
      this._release();
    }
    if (!r.ok) throw new Error(`ElevenLabs ${r.status}`);
    const buf = await r.arrayBuffer();
    if (cache) { try { await cache.put(key, new Response(buf.slice(0), { headers: { 'Content-Type': 'audio/mpeg' } })); } catch { /* */ } }
    return buf;
  }

  async play(arrayBuf) {
    this.ensureCtx();
    const audio = await this.ctx.decodeAudioData(arrayBuf);
    return new Promise((resolve) => {
      const src = this.ctx.createBufferSource();
      src.buffer = audio;
      src.connect(this.analyser);
      src.onended = () => { if (this.current === src) this.current = null; resolve(); };
      this.current = src;
      src.start();
    });
  }

  stop() {
    if (this.current) { try { this.current.onended = null; this.current.stop(); } catch { /* */ } }
    this.current = null;
  }

  level() { return this.current && this.lip ? this.lip.update() : null; }
}

// ------------------------------------------------------------------ ana ses sınıfı
export class Voice {
  constructor() {
    this.voices = [];
    this.tr = null;
    this.en = null;
    this.speaking = false;
    this.el = new ElevenTTS();
    this.elMode = 'all';          // 'all' | 'en' (sadece İngilizce kelimeler ElevenLabs ile)
    this.notice = '';             // ebeveyn menüsünde gösterilecek son durum
    this.onWord = () => {};
    this.onSpeakStart = () => {};
    this.onSpeakEnd = () => {};
    this.rateTr = 0.95;
    this.rateEn = 0.8;
    this._gen = 0;
    this._load();
    if (synth) synth.onvoiceschanged = () => this._load();
  }

  _load() {
    if (!synth) return;
    this.voices = synth.getVoices();
    this.tr = pickVoice(this.voices, 'tr-TR');
    this.en = pickVoice(this.voices, 'en-US') || pickVoice(this.voices, 'en-GB');
  }

  configureEleven(key, voiceId, mode) {
    this.el.configure(key, voiceId);
    this.elMode = mode || 'all';
    this.notice = '';
  }

  info() {
    return {
      tr: this.tr ? `${this.tr.name} (${this.tr.lang})` : 'bulunamadı',
      en: this.en ? `${this.en.name} (${this.en.lang})` : 'bulunamadı',
    };
  }

  unlock() {
    if (synth) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); }
    if (this.el.key) this.el.ensureCtx();
  }

  stop() {
    this._gen++;
    if (synth) synth.cancel();
    this.el.stop();
    this.speaking = false;
  }

  // ağız için ses seviyesi (ElevenLabs çalarken gerçek ses analizi)
  level() { return this.el.level(); }

  _useEleven(part) {
    return this.el.ready && (this.elMode === 'all' || part.lang === 'en');
  }

  // parts: [{lang:'tr'|'en', text}] sırayla okunur
  async speak(parts) {
    this.stop();
    const gen = this._gen;
    parts = mergeParts(parts.filter((p) => (p.text || '').trim()));
    if (!parts.length) return;
    this.speaking = true;
    this.onSpeakStart();
    // ElevenLabs seslerini hepsi birden, paralel hazırla
    const jobs = parts.map((p) => (this._useEleven(p)
      ? this.el.fetchAudio(p.lang, p.text.trim()).catch((e) => {
        if (e instanceof QuotaError) {
          this.el.disabled = e.message;
          this.notice = `${e.message}. Telefonun sesine geçildi.`;
        } else {
          this.notice = `ElevenLabs hatası: ${e.message}`;
        }
        console.warn(e);
        return null;
      })
      : Promise.resolve(null)));
    for (let i = 0; i < parts.length; i++) {
      if (gen !== this._gen) return;
      const p = parts[i];
      const buf = await jobs[i];
      if (gen !== this._gen) return;
      this.onWord(p.text, p.lang === 'en');
      if (buf) {
        try { await this.el.play(buf); } catch (e) { console.warn(e); await this._browserSpeak(p); }
      } else {
        await this._browserSpeak(p);
      }
      if (gen !== this._gen) return;
      await new Promise((r) => setTimeout(r, p.lang === 'en' || parts[i + 1]?.lang === 'en' ? 200 : 90));
    }
    if (gen !== this._gen) return;
    this.speaking = false;
    this.onSpeakEnd();
  }

  _browserSpeak(p) {
    return new Promise((resolve) => {
      if (!synth) { resolve(); return; }
      const text = p.text.trim();
      const u = new SpeechSynthesisUtterance(text);
      const isEn = p.lang === 'en';
      u.lang = isEn ? 'en-US' : 'tr-TR';
      const v = isEn ? this.en : this.tr;
      if (v) u.voice = v;
      u.rate = isEn ? this.rateEn : this.rateTr;
      u.pitch = 1.15;
      u.onboundary = () => this.onWord(text, isEn);
      let done = false;
      const fin = () => { if (!done) { done = true; resolve(); } };
      u.onend = fin;
      u.onerror = fin;
      setTimeout(fin, 1500 + text.length * 140);
      synth.speak(u);
    });
  }
}

// ------------------------------------------------------------------ dinleme
export class Listener {
  constructor() {
    this.SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.rec = null;
    this.active = false;
  }

  get supported() { return !!this.SR; }

  listen(lang, maxMs = 7000) {
    return new Promise((resolve) => {
      if (!this.SR) { resolve({ alternatives: [], error: 'unsupported' }); return; }
      this.stop();
      const rec = new this.SR();
      this.rec = rec;
      rec.lang = lang;
      rec.interimResults = false;
      rec.maxAlternatives = 5;
      rec.continuous = false;
      let result = null;
      let finished = false;
      const finish = (r) => {
        if (finished) return;
        finished = true;
        this.active = false;
        clearTimeout(timer);
        resolve(r);
      };
      rec.onresult = (e) => {
        const alts = [];
        for (const res of e.results) for (const a of res) if (a.transcript) alts.push(a.transcript);
        result = { alternatives: alts };
      };
      rec.onerror = (e) => finish({ alternatives: [], error: e.error || 'error' });
      rec.onend = () => finish(result || { alternatives: [], error: 'no-speech' });
      const timer = setTimeout(() => { try { rec.stop(); } catch { /* */ } }, maxMs);
      try {
        rec.start();
        this.active = true;
      } catch (err) {
        finish({ alternatives: [], error: String(err) });
      }
    });
  }

  stop() {
    if (this.rec) { try { this.rec.abort(); } catch { /* */ } }
    this.rec = null;
    this.active = false;
  }
}
