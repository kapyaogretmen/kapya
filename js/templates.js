// Groq yokken kullanılan, çeşitli ve doğal öğretmen cümleleri.
// Son kullanılan kalıplar tekrar edilmez.
import { BY_ID, WORDS } from './words.js?v=10';

const T = (text) => ({ lang: 'tr', text });
const E = (text) => ({ lang: 'en', text });

// son kullanılanları hatırlayıp tekrar etmeyen seçici
const recent = new Map();
function pick(key, arr) {
  const used = recent.get(key) || [];
  const fresh = arr.filter((_, i) => !used.includes(i));
  const pool = fresh.length ? fresh : arr;
  const item = pool[Math.floor(Math.random() * pool.length)];
  const idx = arr.indexOf(item);
  used.push(idx);
  if (used.length > Math.min(4, arr.length - 1)) used.shift();
  recent.set(key, used);
  return typeof item === 'function' ? item() : item;
}

// ------------------------------------------------------------ hayvan sesleri ve küçük bilgiler
const SOUNDS = {
  cat: 'Miyav miyav!', dog: 'Hav hav!', cow: 'Möö!', duck: 'Vak vak!', sheep: 'Mee mee!', goat: 'Mee!',
  chicken: 'Gıt gıdak!', chick: 'Cik cik!', bird: 'Cik cik cik!', horse: 'İhihihi!', lion: 'Rooar!',
  tiger: 'Grrr!', bee: 'Vızzz!', frog: 'Vırak vırak!', mouse: 'Cik cik!', owl: 'Hu hu!', snake: 'Tısss!',
  monkey: 'U u a a!', donkey: 'Aaii aaii!', wolf: 'Auuu!', bear: 'Grrr!', pig: 'Ork ork!', elephant: 'Pıırrt!',
  parrot: 'Merhaba merhaba!', dolphin: 'Iiik iiik!',
};
const FACTS = {
  giraffe: 'Boynu çoook uzun!', elephant: 'Hortumu var, çok büyük!', zebra: 'Siyah beyaz çizgili!',
  turtle: 'Evini sırtında taşır!', kangaroo: 'Zıp zıp zıplar!', snail: 'Çok yavaş gider!',
  fish: 'Suda yüzer!', bird: 'Gökyüzünde uçar!', butterfly: 'Rengârenk kanatları var!', bee: 'Bal yapar!',
  penguin: 'Paytak paytak yürür!', octopus: 'Sekiz tane kolu var!', rabbit: 'Havuç sever!', monkey: 'Muz sever!',
  camel: 'Sırtında hörgücü var!', crab: 'Yan yan yürür!', owl: 'Geceleri uyanır!', hedgehog: 'Dikenleri var!',
  whale: 'Denizdeki en büyük hayvan!', squirrel: 'Fındık toplar!', ladybug: 'Kırmızı ve benekli!',
  panda: 'Bambu yer!', koala: 'Ağaçta uyur!', crocodile: 'Kocaman dişleri var!', fox: 'Kuyruğu çok kabarık!',
};
const COLOR_THINGS = {
  red: ['apple', 'strawberry', 'tomato', 'cherry', 'heart'], blue: ['whale', 'dolphin'],
  yellow: ['banana', 'lemon', 'sun', 'chick', 'corn'], green: ['frog', 'leaf', 'tree', 'cucumber', 'broccoli'],
  orange: ['carrot', 'orange_fruits'], pink: ['pig', 'flower'], purple: ['grapes', 'eggplant'],
  white: ['snow', 'milk', 'sheep', 'cloud'], black: ['penguin'], brown: ['bear', 'bread', 'chocolate'],
  gray: ['elephant', 'mouse', 'wolf'],
};
const FRUIT_LINES = ['Mmm, çok lezzetli!', 'Hamm hamm!', 'Sen bunu sever misin?', 'Çok sağlıklı!', 'Afiyet olsun!'];
const OBJECT_LINES = ['Bunu hepimiz kullanırız!', 'Evde bundan var mı?', 'Ne güzel bir şey!'];


// ------------------------------------------------------------ tanıtım kalıpları
function introLine(w) {
  if (w.cat === 'colors') {
    return pick('intro-color', [
      () => T(`Bu renk ${w.tr}!`),
      () => T(`Bak, ne güzel bir renk: ${w.tr}!`),
      () => T(`Şimdi bir renk öğrenelim: ${w.tr}.`),
      () => { const th = (COLOR_THINGS[w.id] || []).map((id) => BY_ID[id]).filter(Boolean); const t = th[Math.floor(Math.random() * th.length)];
        return T(t ? `${cap(t.tr)} hangi renk? ${cap(w.tr)}!` : `Bu renk ${w.tr}!`); },
    ]);
  }
  if (w.cat === 'numbers') {
    return pick('intro-num', [
      () => T(`Bu sayı ${w.tr}!`),
      () => T(`Hadi sayalım! Bu ${w.tr}.`),
      () => T(`Parmaklarınla göster: ${w.tr}!`),
      () => T(`Şimdi bir sayı öğrenelim: ${w.tr}.`),
    ]);
  }
  const extra = w.cat === 'animals' ? (SOUNDS[w.id] || FACTS[w.id] || '') : '';
  return pick('intro', [
    () => T(`Bak, bu bir ${w.tr}! ${extra}`),
    () => T(`Bu kim, biliyor musun? Bu bir ${w.tr}! ${extra}`),
    () => T(`Şimdi sana yeni bir şey göstereceğim. Bu bir ${w.tr}!`),
    () => T(`Vaay, bak kim geldi! ${cap(w.tr)}! ${extra}`),
    () => T(`Resme bak! ${cap(w.tr)}. ${w.cat === 'fruits' ? pick('fruit', FRUIT_LINES) : w.cat === 'objects' ? pick('obj', OBJECT_LINES) : extra}`),
    () => T(`Sıradaki kelimemiz ${w.tr}! ${extra}`),
  ]);
}

const SAY_EN = [
  () => [T('İngilizcesi:')], () => [T('İngilizce olarak:')], () => [T('İngilizcede buna')],
  () => [T('Bunu İngilizce söyleyelim:')], () => [T('İngilizce adı ne biliyor musun?')],
];

const ASK = [
  (w) => [T('Hadi sen de söyle!'), E(w.en)],
  (w) => [T('Şimdi sıra sende!'), E(w.en)],
  (w) => [T('Benimle birlikte:'), E(w.en)],
  (w) => [T('Hadi yüksek sesle söyle!'), E(w.en)],
  (w) => [T('Bakalım sen nasıl söyleyeceksin?')],
  (w) => [T('Sıra sende! Söyle bakalım:'), E(w.en)],
  (w) => [T('Robot gibi söyleyelim mi?'), E(w.en)],
  (w) => [T('Fısıldayarak söyle bakalım!')],
];

function countingParts(w) {
  if (w.cat !== 'numbers' || w.num > 5 || w.num < 2) return [];
  const TR_NUMS = ['bir', 'iki', 'üç', 'dört', 'beş'];
  return [T(`Parmaklarınla birlikte sayalım: ${TR_NUMS.slice(0, w.num).join(', ')}!`)];
}

export function teachParts(w) {
  return [
    introLine(w),
    ...countingParts(w),
    ...pick('sayen', SAY_EN),
    E(w.en),
    ...pick('ask', ASK.map((f) => () => f(w))),
  ].filter((p) => p.text && p.text.trim());
}

// ------------------------------------------------------------ geri bildirimler
const PRAISE_TR = ['Bravo!', 'Aferin sana!', 'Harikasın!', 'Süpersin!', 'Çok güzel söyledin!', 'Vay canına, mükemmel!',
  'Yaşasın!', 'İşte bu!', 'Çok akıllısın!', 'Tam on puan!', 'Alkışlar sana!', 'Çok iyi!'];
// İngilizce övgü kullanılmıyor (sadece öğretilen kelime İngilizce)
const PRAISE_EN = ['Very good!', 'Great job!', 'Excellent!', 'Wonderful!', 'You did it!', 'Amazing!', 'Perfect!',
  'Super!', 'Fantastic!', 'Well done!', 'Yes! Good job!', 'Awesome!'];
const STAR_LINES = ['Bir yıldız kazandın!', 'Yıldızın geldi!', 'Bir yıldız daha!', ''];
const NEXT_LINES = ['Hadi bir tane daha!', 'Şimdi başka bir kelime!', 'Sıradaki geliyor!', 'Bakalım şimdi ne var?', ''];

const CLOSE = [
  (w) => [T('Çok yaklaştın!'), T('Bir daha, yavaşça:'), E(w.en)],
  (w) => [T('Neredeyse oldu!'), T('Dinle:'), E(w.en)],
  (w) => [T('Çok güzel, bir kere daha!'), E(w.en)],
  (w) => [T('Az kaldı! Bir daha:'), E(w.en)],
];
const WRONG = [
  (w) => [T('Olsun, birlikte deneyelim!'), E(w.en)],
  (w) => [T('Hmm, beni dinle:'), E(w.en), T('Şimdi sen!')],
  (w) => [T('Çok iyi deniyorsun! Bak:'), E(w.en)],
  (w) => [T('Hadi yavaş yavaş söyleyelim:'), E(w.en)],
  (w) => [T('Fısıldayarak söyleyelim mi?'), E(w.en)],
  (w) => [T('Bu biraz zor, ama sen yaparsın!'), E(w.en)],
];
const SKIP = ['Olsun, sonra yine deneriz!', 'Bu kelimeyi sonra tekrar söyleriz!', 'Hiç sorun değil, başka kelimeye geçelim!',
  'Çok güzel denedin! Hadi başka bir tane.'];
const REVIEW = [
  (w) => [T('Bunu hatırlıyor musun?'), T('Bu neydi?')],
  (w) => [T('Bak, eski bir arkadaşımız!'), T('İngilizcesi neydi?')],
  (w) => [T('Bir tahmin oyunu!'), T(`${cap(w.tr)} İngilizce ne demekti?`)],
  (w) => [T('Bunu daha önce öğrenmiştik!'), T('Hatırlıyor musun?')],
];
const SILENCE = [
  (w) => [T('Seni duyamadım. Hadi söyle:'), E(w.en)],
  (w) => [T('Biraz daha yüksek sesle söyler misin?'), E(w.en)],
  (w) => [T('Ben bekliyorum!'), E(w.en)],
  (w) => [T('Utanma, hadi!'), E(w.en)],
];
const GREET = [
  () => [T('Merhaba! Ben Kapya öğretmen. Hadi İngilizce öğrenelim!')],
  () => [T('Hoş geldin! Bugün çok eğleneceğiz.')],
  () => [T('Merhaba tatlım! Hazır mısın? Başlıyoruz!')],
]
const SAID = [
  () => [T('Ne güzel! Hadi bir kelime daha öğrenelim.')],
  () => [T('Çok tatlısın! Şimdi bak:')],
  () => [T('Hmm, ilginç! Hadi oyunumuza devam edelim.')],
];

const cap = (s) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);

export function templateReply(ev) {
  const w = BY_ID[ev.word] || null;
  const nw = BY_ID[ev.next] || null;
  let say = [];
  let show = w?.id || null, expect = w?.id || null, emotion = 'happy';
  switch (ev.type) {
    case 'start':
      say = [...pick('greet', GREET), ...teachParts(nw)];
      show = expect = nw.id;
      break;
    case 'teach':
      say = teachParts(nw); show = expect = nw.id;
      break;
    case 'review':
      if (ev.result === 'correct' && w) say.push(T(pick('ptr', PRAISE_TR)));
      say.push(...pick('review', REVIEW.map((f) => () => f(nw))), E(nw.en), ...pick('ask', ASK.map((f) => () => f(nw))));
      show = expect = nw.id;
      emotion = 'surprised';
      break;
    case 'result':
      if (ev.result === 'correct') {
        say = [T(pick('ptr', PRAISE_TR))];
        const star = pick('star', STAR_LINES); if (star) say.push(T(star));
        const nx = pick('next', NEXT_LINES); if (nx) say.push(T(nx));
        if (nw) say.push(...teachParts(nw));
        show = expect = nw ? nw.id : null;
      } else if (ev.result === 'close') {
        say = pick('close', CLOSE.map((f) => () => f(w)));
      } else if (ev.result === 'skip') {
        say = [T(pick('skip', SKIP)), ...(nw ? teachParts(nw) : [])];
        show = expect = nw ? nw.id : null;
      } else {
        say = pick('wrong', WRONG.map((f) => () => f(w)));
        emotion = 'thinking';
      }
      break;
    case 'silence':
      say = pick('silence', SILENCE.map((f) => () => f(w || WORDS[0])));
      break;
    default: // said
      say = [...pick('said', SAID), ...(nw ? teachParts(nw) : [])];
      show = expect = nw ? nw.id : show;
  }
  return { say: say.filter((p) => p.text && p.text.trim()), show, expect, emotion, category: null };
}

// ------------------------------------------------------------ açılış tanıtımı (her açılışta)
export function greeting(stars = 0) {
  if (stars > 0) {
    return pick('greet-back', [
      () => [T('Merhaba canım! Yine geldin, seni gördüğüme çok sevindim!'),
        T(`Ben Kapya, senin İngilizce öğretmeninim. Şimdiye kadar tam ${stars} yıldız topladın, harikasın!`),
        T('Hadi yeni kelimelerle devam edelim!')],
      () => [T('Merhaba tatlım! Ben Kapya öğretmen.'),
        T(`Seni çok özledim! ${stars} yıldızın var, bugün daha da çok toplayalım mı?`)],
      () => [T('Ooo, kimler gelmiş! Merhaba!'),
        T('Ben senin İngilizce öğretmenin Kapya. Hadi birlikte oynayıp yeni kelimeler öğrenelim!')],
    ]);
  }
  return pick('greet-new', [
    () => [T('Merhaba canım!'),
      T('Benim adım Kapya. Ben senin İngilizce öğretmeninim.'),
      T('Seninle tanıştığıma çok sevindim! Bugün birlikte oyun oynayarak İngilizce kelimeler öğreneceğiz.'),
      T('Ben bir resim göstereceğim, sen de benimle birlikte söyleyeceksin. Hazır mısın?')],
    () => [T('Merhaba tatlım, hoş geldin!'),
      T('Ben Kapya öğretmen. Sana İngilizce kelimeler öğretmeye geldim.'),
      T('Hayvanlar, renkler, meyveler... Çok eğleneceğiz! Hadi başlayalım!')],
    () => [T('Merhaba merhaba!'),
      T('Adım Kapya, senin İngilizce öğretmeninim.'),
      T('Seninle oyun oynayarak yeni kelimeler öğreneceğiz. Doğru söyledikçe yıldız kazanacaksın!')],
  ]);
}
