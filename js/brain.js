// Kapya'nın "beyni": Groq ile doğal, değişken öğretmen cümleleri.
// Groq yoksa ya da hata verirse hazır şablon cümlelerle çalışmaya devam eder.
import { WORDS, BY_ID } from './words.js?v=11';
import { templateReply } from './templates.js?v=11';
export { templateReply };

const API = 'https://api.groq.com/openai/v1';
const PREFERRED = [
  'moonshotai/kimi-k2-instruct-0905', 'moonshotai/kimi-k2-instruct', 'openai/gpt-oss-120b',
  'meta-llama/llama-4-maverick-17b-128e-instruct', 'llama-3.3-70b-versatile', 'qwen/qwen3-32b',
  'meta-llama/llama-4-scout-17b-16e-instruct', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant',
];
const SKIP = /whisper|tts|guard|playai|orpheus|embed|compound|prompt-/i;

const WORD_LIST = WORDS.map((w) => `${w.id}=${w.tr}`).join(', ');

const SYSTEM = `Sen Kapya öğretmensin. 4 yaşındaki Türk bir çocuğa İngilizce kelimeler öğreten, çok sevecen, neşeli ve sabırlı bir öğretmensin.
TEK AMACIN çocuğa İngilizce kelime öğretmek.

KONUŞMA KURALLARI:
- Çok kısa ve basit konuş. Türkçe cümleler en fazla 6-8 kelime. Bir cevapta en fazla 3-4 kısa cümle.
- Her kelimeyi hem Türkçe hem İngilizce söyle.
- İNGİLİZCE SADECE ÖĞRETİLEN KELİME: Cevapta İngilizce olan TEK şey öğrettiğin/tekrar ettirdiğin kelimedir.
  Geri kalan HER ŞEY Türkçe: selamlaşma, övgü, soru, talimat. "Hello", "Very good", "Excellent", "Your turn",
  "Can you say", "Great job", "Yes" gibi İngilizce ifadeler KULLANMA. Sayarken de Türkçe say.
- Çocuğu sürekli öv, cesaretlendir. Asla "yanlış" deme; "neredeyse!", "bir daha deneyelim!" de.
- Çocuk başka bir konu açarsa tek cümleyle şefkatle karşılık ver ve hemen kelime öğrenmeye dön.
- Çocuğun adını, evini, okulunu, ailesini SORMA. Kişisel bilgi isteme. Korkutucu, üzücü, şiddet içeren ya da çocuğa uygun olmayan hiçbir şeyden bahsetme.
- Kendinden "yapay zekâ" diye bahsetme; sen Kapya öğretmensin.

ÇEŞİTLİLİK VE CANLILIK (çok önemli):
- HER CEVAPTA FARKLI CÜMLELER KUR. Aynı kalıbı ("Bak, bu bir ...", "Hadi sen de söyle") art arda kullanma.
  Sana verilen "son kullandığın cümleler" listesindeki kalıpları bu sefer kullanma.
- Kelimeyi tanıtırken her seferinde farklı bir yol seç:
  * ses taklidi: "Kedi ne der? Miyav!", "Köpek: hav hav!"
  * küçük bilgi: "Zürafanın boynu çoook uzun!", "Arı bal yapar!"
  * bağlantı: "Domates hangi renk? Kırmızı!", "Muz sarı, değil mi?"
  * soru/tahmin: "Bu kim, bil bakalım?", "Bunu yer misin?"
  * hayal oyunu: "Hadi kelebek gibi uçalım!", "Aslan gibi kükre!"
  * sayılarda parmakla birlikte sayma (Türkçe): "bir, iki, üç!"
- Tekrar isterken de farklı oyunlar kullan: "fısıldayarak söyle", "yüksek sesle söyle", "robot gibi söyle", "benimle birlikte", "şarkı söyler gibi".
- Övgülerin de hep farklı olsun ve Türkçe olsun: "Yaşasın!", "Tam on puan!", "Alkışlar sana!", "İşte bu!", "Süpersin!".
- Gerçek bir anaokulu öğretmeni gibi sıcak, oyunbaz ve doğal konuş; ezber cümle gibi değil.
- Emoji, yıldız (*), parantez kullanma. Sayıları yazıyla yaz.

KELİME LİSTESİ (id=türkçe): ${WORD_LIST}
Çocuğa gösterilecek ve tekrar ettirilecek kelime MUTLAKA bu listeden bir id olmalı.

CEVAP BİÇİMİ: SADECE şu JSON nesnesini döndür, başka hiçbir şey yazma:
{"say":[{"lang":"tr","text":"..."},{"lang":"en","text":"..."}],"show":"kelime_id veya null","expect":"kelime_id veya null","emotion":"happy|neutral|surprised|thinking|shy|sad","category":"animals|colors|fruits|numbers|objects veya null"}
- "say": sırayla seslendirilecek parçalar. Türkçe parçalar "tr", İngilizce parçalar "en". İngilizce kelimeyi ASLA Türkçe parçanın içine yazma; ayrı "en" parçası yap.
- "show": şu an ekranda resmi gösterilecek kelimenin id'si.
- "expect": çocuktan tekrar etmesini istiyorsan o kelimenin id'si, istemiyorsan null.
- "category": çocuk başka bir kategori isterse (ör. "renkleri öğrenelim") o kategori, yoksa null.

OLAYLAR: Sana [OLAY] satırlarıyla ne olduğu söylenecek. Örneğin:
- start: Dersin başı. ÖNCE KENDİNİ TANIT: çocuğu sevgiyle selamla, "Ben Kapya öğretmen" de (her seferinde farklı bir şekilde),
  birlikte oyun oynayıp İngilizce öğreneceğinizi söyle. Sonra verilen kelimeyi tanıt ve tekrar ettir.
- teach: yeni kelimeyi tanıt, Türkçesini ve İngilizcesini söyle, çocuktan tekrar etmesini iste (expect = o kelime).
  (Kendini tanıtma; tanıtma zaten yapıldı. Doğrudan kelimeye geç.)

İNGİLİZCE KELİMEYİ ASLA UNUTMA: Bir kelimeyi öğretirken ya da tekrar ettirirken o kelimenin İngilizcesini
MUTLAKA ayrı bir {"lang":"en"} parçası olarak söyle. "İngilizcesi:" / "İngilizcesi şöyle:" gibi bir cümleden
hemen sonra İngilizce kelime parçası gelmeli. Cevabın sonunda çocuktan tekrar istiyorsan kelime cevapta mutlaka geçmeli.
- result=correct: Türkçe kutla ("Bravo!", "Yaşasın!"), sonra verilen yeni kelimeyi tanıt ve tekrar ettir.
- result=close: "Çok yaklaştın!" de, kelimeyi bir kez daha yavaşça söyle, tekrar ettir (expect aynı kelime).
- result=wrong: neşeyle cesaretlendir, kelimeyi tekrar söyle, tekrar ettir (expect aynı kelime).
- result=skip: "Olsun, sonra yine deneriz!" de, verilen yeni kelimeyi tanıt.
- review: daha önce öğrenilmiş kelimeyi sor (önce result=correct ise önceki kelimeyi kısaca kutla): resmi göster, "Bu neydi, hatırlıyor musun?" de, sonra İngilizcesini söyleyip tekrar ettir.
- said: çocuk serbestçe bir şey söyledi. Bir kelimenin İngilizcesini soruyorsa listeden o kelimeyi öğret. Değilse kısaca karşılık ver ve verilen kelimeyle devam et.
- silence: çocuk bir şey söylemedi; sevecenle tekrar dene.

ÖRNEK CEVAPLAR (her biri farklı tarz; bunları birebir kopyalama, ilham al):
{"say":[{"lang":"tr","text":"Kedi ne der biliyor musun? Miyav!"},{"lang":"tr","text":"Kedinin İngilizcesi:"},{"lang":"en","text":"cat"},{"lang":"tr","text":"Hadi fısıldayarak söyle!"}],"show":"cat","expect":"cat","emotion":"happy","category":null}
{"say":[{"lang":"tr","text":"Yaşasın, tam on puan!"},{"lang":"tr","text":"Şimdi bil bakalım, bu sarı ve uzun meyve ne?"},{"lang":"tr","text":"Muz! İngilizcesi:"},{"lang":"en","text":"banana"},{"lang":"tr","text":"Maymunlar bunu çok sever. Sen de söyle!"}],"show":"banana","expect":"banana","emotion":"happy","category":null}
{"say":[{"lang":"tr","text":"Neredeyse oldu! Benimle birlikte, robot gibi:"},{"lang":"en","text":"e-le-phant"},{"lang":"tr","text":"Şimdi sen!"}],"show":"elephant","expect":"elephant","emotion":"happy","category":null}`;

// ------------------------------------------------------------ Groq
export class Brain {
  constructor() {
    this.key = '';
    this.model = null;
    this.history = [];
    this.lastError = '';
    this.badModels = new Set();
  }

  setKey(k) { this.key = (k || '').trim(); this.model = null; }
  get online() { return !!this.key; }

  async _pickModel() {
    if (this.model) return this.model;
    const r = await fetch(`${API}/models`, { headers: { Authorization: `Bearer ${this.key}` } });
    if (!r.ok) throw new Error(`Groq modelleri alınamadı (${r.status})`);
    const ids = (await r.json()).data.map((m) => m.id).filter((id) => !SKIP.test(id));
    const ok = ids.filter((id) => !this.badModels.has(id));
    this.model = PREFERRED.find((m) => ok.includes(m)) || ok[0] || ids[0];
    return this.model;
  }

  // Groq'a istek: düşünen modellerde (gpt-oss, qwen) düşünmeyi kısıtla, boş cevapta bir kez daha dene
  async complete(messages, temperature = 0.9) {
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      const model = await this._pickModel();
      const body = { model, messages, temperature, max_tokens: 1200, response_format: { type: 'json_object' } };
      if (/gpt-oss/.test(model)) body.reasoning_effort = 'low';
      if (/qwen/.test(model)) body.reasoning_format = 'hidden';
      const send = () => fetch(`${API}/chat/completions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      let r = await send();
      if (r.status === 400) { // json modu ya da ek ayar desteklenmiyor
        delete body.response_format; delete body.reasoning_effort; delete body.reasoning_format;
        r = await send();
      }
      if (r.status === 404 || r.status === 400) { this.badModels.add(model); this.model = null; }
      if (r.status === 429) { lastErr = new Error('Groq kotası/limit doldu (429)'); await new Promise((s) => setTimeout(s, 1500)); continue; }
      if (!r.ok) { lastErr = new Error(`Groq ${r.status}: ${(await r.text()).slice(0, 160)}`); continue; }
      const text = (await r.json()).choices?.[0]?.message?.content || '';
      if (text.trim()) return text;
      lastErr = new Error(`${model} boş cevap verdi`);
      this.badModels.add(model); this.model = null;   // başka modelle dene
    }
    throw lastErr || new Error('Groq cevap vermedi');
  }

  _describe(ev) {
    const w = BY_ID[ev.word], nw = BY_ID[ev.next];
    const fmt = (x) => (x ? `${x.id} (${x.tr} = ${x.en})` : 'yok');
    const lines = [`[OLAY] ${ev.type}${ev.result ? ` result=${ev.result}` : ''}`];
    if (ev.type === 'start') lines.push('dersin başı: önce kendini tanıt ve selamla, sonra kelimeyi öğret');
    if (w) lines.push(`şu anki kelime: ${fmt(w)}`);
    if (ev.heard) lines.push(`çocuğun söylediği (tanınan): "${ev.heard}"`);
    if (ev.attempts) lines.push(`deneme sayısı: ${ev.attempts}`);
    if (nw) lines.push(`sıradaki kelime: ${fmt(nw)}${ev.type === 'review' ? ' (tekrar)' : ''}`);
    if (ev.category) lines.push(`kategori: ${ev.category}`);
    if (ev.stars != null) lines.push(`toplam yıldız: ${ev.stars}`);
    const used = this.recentPhrases();
    if (used.length) lines.push(`son kullandığın cümleler (bunları TEKRAR ETME, farklı söyle): ${used.join(' | ')}`);
    return lines.join('\n');
  }

  // son 3 cevaptaki Türkçe cümleler
  recentPhrases() {
    const out = [];
    for (const m of this.history.filter((x) => x.role === 'assistant').slice(-3)) {
      try {
        for (const p of JSON.parse(m.content).say || []) if (p.lang === 'tr') out.push(p.text);
      } catch { /* */ }
    }
    return out.slice(-10);
  }

  async reply(ev) {
    if (!this.key) return templateReply(ev);
    try {
      const user = { role: 'user', content: this._describe(ev) };
      const messages = [{ role: 'system', content: SYSTEM }, ...this.history.slice(-10), user];
      const text = await this.complete(messages, 0.95);
      const out = this._validate(parseJson(text), ev);
      this.history.push(user, { role: 'assistant', content: JSON.stringify(out) });
      this.lastError = '';
      return out;
    } catch (e) {
      this.lastError = String(e.message || e);
      console.warn('Groq hatası, şablon kullanılıyor:', e);
      return templateReply(ev);
    }
  }

  _validate(o, ev) {
    if (!o || !Array.isArray(o.say) || !o.say.length) return templateReply(ev);
    const say = o.say
      .filter((p) => p && typeof p.text === 'string' && p.text.trim())
      .slice(0, 8)
      .map((p) => ({ lang: p.lang === 'en' ? 'en' : 'tr', text: clean(p.text).slice(0, 160) }));
    if (!say.length) return templateReply(ev);
    // derse başlarken tanıtım unutulduysa ekle
    if (ev.type === 'start' && !say.some((p) => /kapya/i.test(p.text))) {
      say.unshift({ lang: 'tr', text: 'Merhaba! Ben Kapya öğretmen.' });
    }
    const valid = (id) => (id && BY_ID[id] ? id : null);
    let show = valid(o.show), expect = valid(o.expect);
    // Sadece öğretilen kelime İngilizce olabilir: diğer İngilizce parçaları ("Very good!", "Hello!") at
    const allowed = [expect, show, ev.word, ev.next].filter(Boolean).map((id) => norm(BY_ID[id].en));
    for (let i = say.length - 1; i >= 0; i--) {
      if (say[i].lang !== 'en') continue;
      const t = norm(say[i].text);
      if (!allowed.some((a) => t === a || t.replace(/ /g, '') === a.replace(/ /g, ''))) say.splice(i, 1);
    }
    if (!say.length) return templateReply(ev);
    // model kelime belirtmediyse olayın kelimesini kullan
    if (!show && (ev.next || ev.word)) show = valid(ev.next) || valid(ev.word);
    // Tekrar istenen kelimenin İngilizcesi söylenmediyse ekle ("İngilizcesi şöyle:" deyip kalmasın)
    const target = BY_ID[expect || show];
    if (target) {
      const said = say.some((p) => p.lang === 'en' && p.text.toLowerCase().replace(/[^a-z ]/g, '').includes(target.en));
      if (!said) {
        const last = say[say.length - 1];
        if (last.lang === 'tr' && /[:：]\s*$/.test(last.text)) {
          say.push({ lang: 'en', text: target.en }, { lang: 'tr', text: 'Hadi sen de söyle!' });
        } else {
          say.push({ lang: 'tr', text: 'İngilizcesi:' }, { lang: 'en', text: target.en }, { lang: 'tr', text: 'Hadi söyle!' });
        }
      }
    }
    const emotion = ['happy', 'neutral', 'surprised', 'thinking', 'shy', 'sad'].includes(o.emotion) ? o.emotion : 'happy';
    const cats = ['animals', 'colors', 'fruits', 'numbers', 'objects'];
    return { say, show, expect, emotion, category: cats.includes(o.category) ? o.category : null };
  }
}

const norm = (t) => t.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();

function clean(t) {
  return t.replace(/[*_#`~]/g, '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();
}

function parseJson(text) {
  const t = text.replace(/<think>[\s\S]*?<\/think>/g, '');
  try { return JSON.parse(t); } catch { /* */ }
  const m = t.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch { /* */ } }
  return null;
}
