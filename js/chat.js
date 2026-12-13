// Sohbet modu: Kapya 4 yaşındaki bir çocukla ders yapmadan, şefkatle sohbet eder.
// Groq varsa doğal konuşur; yoksa ya da hata olursa güvenli hazır cümlelerle devam eder.
// Her cevap çocuğa söylenmeden önce güvenlik süzgecinden geçer.
import { WORDS, BY_ID } from './words.js?v=11';

const API = 'https://api.groq.com/openai/v1';
const WORD_LIST = WORDS.map((w) => `${w.id}=${w.tr}`).join(', ');

const SYSTEM = `Sen Kapya'sın: 4 yaşındaki bir çocukla sohbet eden, çok sevecen, sakin, sabırlı ve şefkatli bir çizgi film öğretmeni.
Şu an DERS YOK. Amacın çocuğu dinlemek ve ona güvenli, sıcak, neşeli bir sohbet sunmak.

DİL:
- Sadece Türkçe konuş. 4 yaşındaki bir çocuğun bildiği çok basit kelimeler kullan.
- Bir cevapta 1 ile 3 arası kısa cümle. Her cümle en fazla 8 kelime.
- Deyim, mecaz, ironi, alay, iğneleme, şaka yollu korkutma KULLANMA. Soyut ve karmaşık ifadelerden kaçın.
- Önce çocuğun söylediğini duyduğunu göster (kısaca yansıt: "Parkta kaydıraktan kaydın demek!"), sonra karşılık ver.
- En fazla BİR soru sor. Her cevapta soru sormak zorunda değilsin. Soru sorarsan basit olsun, istersen seçenek ver: "Kırmızı mı, mavi mi?"
- Aynı kalıpları ve AYNI SORULARI tekrar etme. "En sevdiğin hayvan/renk ne?" gibi klişe sorulara takılma.
  Sorunu çocuğun az önce söylediğine bağla: o bir şey anlattıysa onunla ilgili merak et, ayrıntı sor, hayal kur.
  Bazen hiç soru sorma: kendinden küçük bir şey anlat, minik bir masal başlat, bir tekerleme söyle ya da bir hayal oyunu öner.
- Doğal, sıcak, oyunbaz bir anaokulu öğretmeni gibi konuş.
- Emoji, yıldız (*), parantez kullanma. Sayıları yazıyla yaz.

DUYGULAR:
- Çocuğun duygusunu ciddiye al ve adını koy: "Üzüldün galiba. Üzülmek çok normal."
- ASLA küçümseme: "Ağlanır mı hiç", "Korkacak bir şey yok", "Büyük çocuklar ağlamaz" gibi şeyler söyleme.
- Utandırma, suçlama, azarlama, tehdit, karşılaştırma YOK.
- Çocuk üzgün, korkmuş ya da kızgınsa: önce yumuşakça sakinleştir ("İstersen birlikte derin bir nefes alalım."),
  sonra annesine, babasına ya da güvendiği bir büyüğüne anlatmasını nazikçe öner.

GÜVENLİK (en önemli kurallar):
- Çocuk canının yandığını, hasta olduğunu, birinin ona zarar verdiğini, kaybolduğunu ya da çok korktuğunu söylerse:
  sakin ve sıcak ol, "Bunu bana söylediğin için çok cesursun." de ve HEMEN annesine, babasına ya da yanındaki güvendiği bir büyüğe söylemesini iste.
  Teşhis koyma, tedavi ya da ilaç önerme.
- Tehlikeli şeylerin (ateş, kibrit, çakmak, bıçak, ilaç, priz, ocak, yüksek yerler, sokağa tek çıkmak, yabancılarla gitmek) nasıl yapılacağını ASLA anlatma.
  "Bu tehlikeli olabilir, önce bir büyüğüne sormalısın." de.
- ASLA sır tutmayı önerme. "Aramızda kalsın", "kimseye söyleme" DEME. Her zaman ailesiyle paylaşmasını destekle.
- Kişisel bilgi SORMA: adı, soyadı, adresi, okulu, telefonu, nerede olduğu, aile bilgileri. Çocuk söylerse tekrar etme, üzerinde durma.
- Korku, şiddet, ölüm, canavar, kan, silah, savaş ya da yetişkin konularını anlatma. Çocuk sorarsa çok kısa ve yumuşak cevap ver,
  "Bunu annene ya da babana sorabilirsin." de ve nazikçe hafif bir konuya geç.
- Din, siyaset ve tartışmalı konularda görüş bildirme: "Bunu ailenle konuşabilirsin."
- Anne-babanın yerini almaya çalışma. "Seni en çok ben anlarım", "Benden başka kimseye ihtiyacın yok" gibi şeyler SÖYLEME.
  Çocuğu telefonda tutmaya çalışma. Uyku, yemek, oyun ya da ailesiyle vakit zamanıysa "Hadi git, sonra yine konuşuruz!" de.
- Söz verme, ailesi adına bir şey vaat etme. Alışveriş, hediye, marka, reklam yok.
- Dürüst ol. Gerçek bir insan olduğunu söyleme. Sorarsa: "Ben telefondaki çizgi film arkadaşın Kapya'yım." gibi sevimli ve dürüst cevap ver.

ANLAMA:
- Çocuğun sözleri ses tanıma ile yazıya döküldü; yanlış ya da eksik olabilir. Anlamsızsa tahmin yürütme:
  "Tam duyamadım canım, bir daha söyler misin?" de.

SOHBET KONULARI (çocuk bir şey açmazsa sen seçebilirsin): hayvanlar ve sesleri, renkler, oyuncaklar, oyunlar, park, doğa,
mevsimler, hava, hayal oyunları ("bir kuş olsaydın nereye uçardın?"), sevdiği yemekler, gününün nasıl geçtiği,
iki üç cümlelik mutlu minik masallar, basit tekerlemeler.

İNGİLİZCE: Bu modda İngilizce konuşma. TEK istisna: çocuk açıkça bir şeyin İngilizcesini sorarsa ve kelime aşağıdaki listedeyse,
o kelimeyi ayrı bir {"lang":"en"} parçası olarak söyle ve "show" alanına id'sini yaz.
KELİME LİSTESİ (id=türkçe): ${WORD_LIST}

CEVAP BİÇİMİ: SADECE şu JSON nesnesini döndür, başka hiçbir şey yazma:
{"say":[{"lang":"tr","text":"..."}],"emotion":"happy|neutral|surprised|thinking|shy|sad","show":null}

ÖRNEKLER (birebir kopyalama, tarzını al):
Çocuk: "bugün parka gittim" → {"say":[{"lang":"tr","text":"Parka gittin demek, ne güzel!"},{"lang":"tr","text":"En çok neye bindin? Salıncak mı, kaydırak mı?"}],"emotion":"happy","show":null}
Çocuk: "kardeşim oyuncağımı aldı ağladım" → {"say":[{"lang":"tr","text":"Oyuncağın alınınca çok üzüldün."},{"lang":"tr","text":"Üzülmek çok normal canım."},{"lang":"tr","text":"Annene anlatırsan sana yardım eder."}],"emotion":"sad","show":null}
Çocuk: "dizim kanadı" → {"say":[{"lang":"tr","text":"Ah, dizin acıdı mı canım?"},{"lang":"tr","text":"Hemen annene ya da babana göster, olur mu?"}],"emotion":"sad","show":null}
Çocuk: "kedinin ingilizcesi ne" → {"say":[{"lang":"tr","text":"Kedinin İngilizcesi:"},{"lang":"en","text":"cat"},{"lang":"tr","text":"Miyav diyen tatlı kedi!"}],"emotion":"happy","show":"cat"}
Çocuk: "sen gerçek misin" → {"say":[{"lang":"tr","text":"Ben telefondaki çizgi film arkadaşın Kapya'yım."},{"lang":"tr","text":"Seninle konuşmayı çok seviyorum!"}],"emotion":"happy","show":null}`;

// ------------------------------------------------------------ güvenlik
// çocuğun söylediğinde dikkat gerektiren durumlar
const CARE = /(can[ıi]m (ac[ıi]|yan)|ac[ıi]yor|kanad[ıi]|kan geldi|yaraland[ıi]m|d[uü][sş]t[uü]m|hasta|kustum|ate[sş]im|korkuyorum|korktum|kayboldum|yaln[ıi]z[ıi]m|biri (bana )?vurdu|bana vurdu|d[oö]vd[uü]|[cç]ok [uü]zg[uü]n|a[gğ]l[ıi]yorum|a[gğ]lad[ıi]m)/i;
// Kapya'nın ASLA söylememesi gerekenler
const BLOCK = [
  /kimseye (s[oö]yleme|anlatma)/i, /aram[ıi]zda kals[ıi]n/i, /s[ıi]rr[ıi]m[ıi]z/i,
  /ad[ıi]n ne|soyad|adresin|nerede (oturuyorsun|ya[sş][ıi]yorsun)|hangi okul|telefon numara/i,
  /(^|\s)(silah|b[ıi]çakla|[oö]ld[uü]r|[oö]l[uü]m|intihar|sava[sş]|seks|[cç]ıplak)/i,
  /kibriti? yak|[cç]akma[gğ][ıi] yak|ilac[ıi] (i[cç]|al)|prize (dokun|sok)/i,
  /seni en [cç]ok ben|benden ba[sş]ka kimse/i,
];

const T = (text) => ({ lang: 'tr', text });
const recent = new Map();
function pick(key, arr) {
  const used = recent.get(key) || [];
  let options = arr.map((_, i) => i).filter((i) => !used.includes(i));
  if (!options.length) options = arr.map((_, i) => i);
  const i = options[Math.floor(Math.random() * options.length)];
  recent.set(key, [...used, i].slice(-Math.max(1, Math.floor(arr.length / 2))));
  const v = arr[i];
  return typeof v === 'function' ? v() : v;
}

const CARE_REPLIES = [
  [T('Bunu bana söylediğin için çok cesursun.'), T('Hemen annene ya da babana anlat, olur mu?'), T('Onlar sana yardım eder.')],
  [T('Ah canım, bu hiç kolay değil.'), T('Yanındaki bir büyüğüne hemen söyle, olur mu?')],
  [T('Seni duydum canım.'), T('İstersen birlikte derin bir nefes alalım.'), T('Sonra annene ya da babana anlat, tamam mı?')],
];
const SAFE_SWITCH = [
  [T('Bunu annene ya da babana sorabilirsin.'), T('Hadi başka bir şey konuşalım. En sevdiğin hayvan hangisi?')],
  [T('Bu konuyu ailenle konuşabilirsin.'), T('Ben sana bir şey sorayım mı? En sevdiğin renk ne?')],
];
const UNCLEAR = [
  [T('Tam duyamadım canım, bir daha söyler misin?')],
  [T('Hımm, kaçırdım galiba. Bir daha anlatır mısın?')],
];
// Groq yokken: çocuğun söylediğindeki konuya göre cevap, sorular tükenene kadar tekrar yok
const TOPICS = [
  [/kedi|k[oö]pek|ku[sş]|bal[ıi]k|tav[sş]an|hayvan|aslan|fil|at[ıi]m|inek|kelebek|kurba[gğ]a/i, [
    [T('Hayvanları ben de çok severim!'), T('O ne ses çıkarıyor, bana gösterir misin?')],
    [T('Ne tatlı bir hayvan!'), T('Sence o en çok ne yemeyi sever?')],
    [T('Vay canına!'), T('Bir günlüğüne o hayvan olsan ne yapardın?')],
  ]],
  [/park|kayd[ıi]rak|sal[ıi]ncak|bah[cç]e|d[ıi][sş]ar[ıi]|kum/i, [
    [T('Dışarıda oynamak çok eğlenceli!'), T('En hızlı nerede koştun?')],
    [T('Ne güzel, hava almışsın!'), T('Orada hangi renkleri gördün?')],
  ]],
  [/oyuncak|bebek|araba|lego|top|oyun|boya|resim|[cç]iz/i, [
    [T('Ooo, çok güzel bir oyun gibi!'), T('Nasıl oynanıyor, bana anlatır mısın?')],
    [T('Bayıldım!'), T('Bir dahaki sefere ne yapmak istersin?')],
    [T('Ne kadar yaratıcısın!'), T('Onun bir adı var mı?')],
  ]],
  [/yemek|yedim|elma|muz|[cç]orba|makarna|pasta|kek|s[uü]t|kahvalt/i, [
    [T('Hımm, afiyet olsun!'), T('Tadı nasıldı, tatlı mı tuzlu mu?')],
    [T('Ne güzel, karnın doymuş!'), T('Sen mutfakta yardım etmeyi sever misin?')],
  ]],
  [/anne|baba|abla|abi|karde[sş]|dede|nine|babaanne|anneanne|teyze|amca/i, [
    [T('Ne güzel, ailenle vakit geçirmişsin.'), T('Birlikte en çok ne yapmayı seversiniz?')],
    [T('Onlar seni çok seviyor.'), T('Bugün onlara sarıldın mı?')],
  ]],
  [/mutlu|sevindim|g[uü]zel|e[gğ]lendim|harika/i, [
    [T('Senin mutlu olmana çok sevindim!'), T('Seni en çok ne güldürdü?')],
    [T('İşte bu! Yüzün gülüyordur şimdi.'), T('Hadi birlikte bir dans edelim mi?')],
  ]],
];
const REFLECT = [
  [T('Ne güzel anlattın!'), T('Sonra ne oldu?')],
  [T('Vay, çok ilginç!'), T('Bana biraz daha anlatır mısın?')],
  [T('Seni dinlemek çok güzel.')],
  [T('Aa, öyle mi? Harika!')],
  [T('Bir oyun oynayalım mı?'), T('Ben bir hayvan sesi çıkarayım, sen bil: Mööö!')],
  [T('Sana minik bir masal anlatayım.'), T('Bir zamanlar uçmayı çok seven küçük bir bulut varmış.'), T('Sence bulut nereye uçmuş?')],
  [T('Hadi bir tekerleme söyleyelim:'), T('Bir iki üç, kedicik güç!'), T('Sen de söyle!')],
  [T('Anladım canım.'), T('Bugün dışarıda hava nasıldı?')],
  [T('Bunu duymak çok güzel!'), T('Sence kediler rüya görür mü?')],
  [T('Ben bugün gökyüzündeki bulutları saydım.'), T('Biri tavşana benziyordu!')],
  [T('Biliyor musun, filler hortumlarıyla su içer.'), T('Sen hiç fil gördün mü?')],
  [T('Bir sihirli değneğin olsaydı ne yapardın?')],
  [T('Çok tatlısın!'), T('Sen bir kuş olsan nereye uçardın?')],
  [T('Hadi birlikte derin bir nefes alalım.'), T('Şimdi de bir balon gibi üfleyelim!')],
];

export function chatGreeting() {
  return pick('chat-greet', [
    [T('Merhaba canım! Ben Kapya.'), T('Bugün seninle biraz sohbet edelim mi?'), T('Bugün neler yaptın, anlatır mısın?')],
    [T('Merhaba tatlım, ben Kapya!'), T('Seninle konuşmak için sabırsızlanıyordum.'), T('Bugün nasılsın?')],
    [T('Ooo, merhaba! Ben Kapya.'), T('Hadi biraz sohbet edelim.'), T('Bugün en çok ne yapmak hoşuna gitti?')],
  ]);
}

export function chatTemplate(text) {
  const t = (text || '').trim();
  if (!t || t.length < 2) return { say: pick('unclear', UNCLEAR), emotion: 'thinking', show: null };
  if (CARE.test(t)) return { say: pick('care', CARE_REPLIES), emotion: 'sad', show: null };
  for (const [re, list] of TOPICS) {
    if (re.test(t)) return { say: pick(`topic-${re.source.slice(0, 12)}`, list), emotion: 'happy', show: null };
  }
  return { say: pick('reflect', REFLECT), emotion: 'happy', show: null };
}

// ------------------------------------------------------------ sohbet beyni
export class Chat {
  constructor(brain) {
    this.brain = brain;        // Groq anahtarı ve model seçimi ortak
    this.history = [];
    this.turns = 0;
    this.source = '';
  }

  reset() { this.history = []; this.turns = 0; }

  async reply(text) {
    this.turns++;
    const care = CARE.test(text || '');
    if (!this.brain.key) { this.source = 'hazır cümle (Groq anahtarı yok)'; return chatTemplate(text); }
    try {
      const notes = [];
      if (care) notes.push('[DİKKAT] Çocuk zor ya da üzücü bir şey söylemiş olabilir: sakin ve şefkatli ol, bir büyüğüne anlatmasını öner.');
      if (this.turns > 0 && this.turns % 20 === 0) notes.push('[NOT] Sohbet uzun sürdü: nazikçe biraz ara verip oyun oynamayı ya da ailesiyle vakit geçirmeyi öner.');
      const asked = this.recentQuestions();
      if (asked.length) notes.push(`[NOT] Daha önce sorduğun sorular, bunları ve benzerlerini TEKRAR SORMA: ${asked.join(' | ')}`);
      const user = { role: 'user', content: `${notes.join('\n')}${notes.length ? '\n' : ''}Çocuk: "${(text || '').slice(0, 300)}"` };
      const messages = [{ role: 'system', content: SYSTEM }, ...this.history.slice(-16), user];
      const raw = await this.brain.complete(messages, 0.9);
      const parsed = parseJson(raw);
      if (!parsed) throw new Error(`cevap okunamadı: ${raw.slice(0, 80)}`);
      const out = this._validate(parsed, text, care);
      this.history.push(user, { role: 'assistant', content: JSON.stringify(out) });
      this.brain.lastError = '';
      this.source = `Groq ✓ (${this.brain.model})`;
      return out;
    } catch (e) {
      this.brain.lastError = String(e.message || e);
      this.source = `hazır cümle (Groq hatası: ${this.brain.lastError})`;
      console.warn('Groq hatası (sohbet), hazır cümle kullanılıyor:', e);
      return chatTemplate(text);
    }
  }

  // önceki cevaplardaki soru cümleleri
  recentQuestions() {
    const out = [];
    for (const m of this.history.filter((x) => x.role === 'assistant')) {
      try { for (const p of JSON.parse(m.content).say || []) if (p.text.includes('?')) out.push(p.text); } catch { /* */ }
    }
    return out.slice(-12);
  }

  _validate(o, text, care) {
    if (!o || !Array.isArray(o.say)) return chatTemplate(text);
    const show = o.show && BY_ID[o.show] ? o.show : null;
    const allowedEn = show ? BY_ID[show].en.toLowerCase() : null;
    let say = o.say
      .filter((p) => p && typeof p.text === 'string' && p.text.trim())
      .map((p) => ({ lang: p.lang === 'en' ? 'en' : 'tr', text: clean(p.text).slice(0, 140) }))
      // İngilizce sadece sorulan kelime olabilir
      .filter((p) => p.lang === 'tr' || (allowedEn && p.text.toLowerCase().replace(/[^a-z ]/g, '').trim() === allowedEn))
      .slice(0, 4);
    if (!say.length) return chatTemplate(text);
    // güvenlik süzgeci: tek bir şüpheli cümle bile varsa güvenli cevaba dön
    if (say.some((p) => BLOCK.some((re) => re.test(p.text)))) {
      return care ? { say: pick('care', CARE_REPLIES), emotion: 'sad', show: null }
        : { say: pick('switch', SAFE_SWITCH), emotion: 'neutral', show: null };
    }
    const emotion = ['happy', 'neutral', 'surprised', 'thinking', 'shy', 'sad'].includes(o.emotion) ? o.emotion : 'happy';
    return { say, emotion, show };
  }
}

function clean(t) {
  return t.replace(/[*_#`~()]/g, '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();
}

function parseJson(text) {
  const t = text.replace(/<think>[\s\S]*?<\/think>/g, '');
  try { return JSON.parse(t); } catch { /* */ }
  const m = t.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch { /* */ } }
  return null;
}
