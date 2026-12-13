// Ders akışı: hangi kelime öğretilecek, tekrar ne zaman sorulacak, ilerleme kaydı.
import { WORDS, BY_ID, wordsIn } from './words.js?v=11';

const KEY = 'kapya.progress.v1';
const SKEY = 'kapya.settings.v1';

export function loadSettings() {
  try {
    return { key: '', cats: ['animals', 'colors', 'fruits', 'numbers', 'objects'], autoListen: true, subtitles: true,
      elevenKey: '', elevenVoice: '', elevenMode: 'all',
      ...JSON.parse(localStorage.getItem(SKEY) || '{}') };
  } catch {
    return { key: '', cats: ['animals'], autoListen: true, subtitles: true };
  }
}
export function saveSettings(s) {
  try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch { /* */ }
}

export class Progress {
  constructor() {
    this.data = { words: {}, stars: 0 };
    try { Object.assign(this.data, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* */ }
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* */ } }
  w(id) { return (this.data.words[id] ||= { seen: 0, ok: 0, miss: 0, last: 0 }); }
  seen(id) { const x = this.w(id); x.seen++; x.last = Date.now(); this.save(); }
  correct(id) { const x = this.w(id); x.ok++; x.last = Date.now(); this.data.stars++; this.save(); }
  miss(id) { const x = this.w(id); x.miss++; this.save(); }
  get stars() { return this.data.stars; }
  learned() { return WORDS.filter((w) => (this.data.words[w.id]?.ok || 0) > 0); }
  reset() { this.data = { words: {}, stars: 0 }; this.save(); }
}

export class Lesson {
  constructor(progress, cats) {
    this.p = progress;
    this.cats = cats;
    this.current = null;      // ekrandaki kelime
    this.expect = null;       // çocuğun tekrar etmesi beklenen kelime
    this.attempts = 0;
    this.sinceReview = 0;
    this.recent = [];
  }

  setCats(cats) { this.cats = cats.length ? cats : ['animals']; }

  // Sıradaki kelime: arada bir eski kelimelerden tekrar, yoksa yeni kelime
  next() {
    const pool = wordsIn(this.cats);
    const learned = pool.filter((w) => (this.p.data.words[w.id]?.ok || 0) > 0 && !this.recent.includes(w.id));
    this.sinceReview++;
    if (learned.length >= 3 && this.sinceReview >= 3 && Math.random() < 0.6) {
      this.sinceReview = 0;
      learned.sort((a, b) => (this.p.w(a.id).last - this.p.w(b.id).last) || (this.p.w(b.id).miss - this.p.w(a.id).miss));
      return { word: learned[0], review: true };
    }
    let fresh = pool.filter((w) => !this.p.data.words[w.id]?.ok && !this.recent.includes(w.id));
    // kategoriler karışık seçiliyse sırayla dolaşsın
    if (this.cats.length > 1 && fresh.length) {
      const counts = {};
      for (const w of fresh) counts[w.cat] = (counts[w.cat] || 0);
      const order = this.cats.filter((c) => fresh.some((w) => w.cat === c));
      const cat = order[this.p.stars % order.length];
      const inCat = fresh.filter((w) => w.cat === cat);
      if (inCat.length) fresh = inCat;
    }
    if (fresh.length) return { word: fresh[0], review: false };
    // hepsi öğrenildiyse en zorlananlar
    const all = pool.filter((w) => !this.recent.includes(w.id)).sort((a, b) => this.p.w(b.id).miss - this.p.w(a.id).miss);
    return { word: all[0] || pool[0], review: true };
  }

  remember(id) {
    this.recent.push(id);
    if (this.recent.length > 4) this.recent.shift();
  }

  // Öğretmen cevabındaki show/expect'i uygula
  apply(reply) {
    if (reply.show && BY_ID[reply.show]) {
      if (this.current?.id !== reply.show) { this.p.seen(reply.show); this.remember(reply.show); }
      this.current = BY_ID[reply.show];
    }
    const newExpect = reply.expect && BY_ID[reply.expect] ? BY_ID[reply.expect] : null;
    if (newExpect?.id !== this.expect?.id) this.attempts = 0;
    this.expect = newExpect;
  }
}
