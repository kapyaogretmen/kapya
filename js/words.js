// Kapya'nın kelime listesi: 4 yaş için ~200 kelime.
// id: benzersiz anahtar, en: İngilizce, tr: Türkçe, e: emoji görseli
// Renklerde "color", sayılarda "num" alanı görsel olarak kullanılır.

export const CATEGORIES = {
  animals: { tr: 'Hayvanlar', en: 'Animals', icon: '🐶' },
  colors: { tr: 'Renkler', en: 'Colors', icon: '🎨' },
  fruits: { tr: 'Meyve ve Sebzeler', en: 'Fruits', icon: '🍎' },
  numbers: { tr: 'Sayılar', en: 'Numbers', icon: '🔢' },
  objects: { tr: 'Nesneler', en: 'Things', icon: '🧸' },
};

const A = (en, tr, e) => ({ en, tr, e, cat: 'animals' });
const F = (en, tr, e) => ({ en, tr, e, cat: 'fruits' });
const O = (en, tr, e) => ({ en, tr, e, cat: 'objects' });
const C = (en, tr, color) => ({ en, tr, color, cat: 'colors' });
const N = (en, tr, num) => ({ en, tr, num, cat: 'numbers' });

// Liste sırası = öğretim sırası (kolaydan zora)
const LIST = [
  // ---------------- hayvanlar (50)
  A('cat', 'kedi', '🐱'), A('dog', 'köpek', '🐶'), A('bird', 'kuş', '🐦'), A('fish', 'balık', '🐟'),
  A('duck', 'ördek', '🦆'), A('cow', 'inek', '🐮'), A('horse', 'at', '🐴'), A('sheep', 'koyun', '🐑'),
  A('chicken', 'tavuk', '🐔'), A('rabbit', 'tavşan', '🐰'), A('mouse', 'fare', '🐭'), A('lion', 'aslan', '🦁'),
  A('bear', 'ayı', '🐻'), A('monkey', 'maymun', '🐵'), A('elephant', 'fil', '🐘'), A('frog', 'kurbağa', '🐸'),
  A('bee', 'arı', '🐝'), A('butterfly', 'kelebek', '🦋'), A('goat', 'keçi', '🐐'), A('pig', 'domuz', '🐷'),
  A('tiger', 'kaplan', '🐯'), A('giraffe', 'zürafa', '🦒'), A('zebra', 'zebra', '🦓'), A('snake', 'yılan', '🐍'),
  A('turtle', 'kaplumbağa', '🐢'), A('ant', 'karınca', '🐜'), A('spider', 'örümcek', '🕷️'), A('owl', 'baykuş', '🦉'),
  A('penguin', 'penguen', '🐧'), A('dolphin', 'yunus', '🐬'), A('whale', 'balina', '🐳'), A('shark', 'köpekbalığı', '🦈'),
  A('octopus', 'ahtapot', '🐙'), A('crab', 'yengeç', '🦀'), A('snail', 'salyangoz', '🐌'), A('fox', 'tilki', '🦊'),
  A('wolf', 'kurt', '🐺'), A('deer', 'geyik', '🦌'), A('camel', 'deve', '🐫'), A('kangaroo', 'kanguru', '🦘'),
  A('panda', 'panda', '🐼'), A('koala', 'koala', '🐨'), A('hippo', 'su aygırı', '🦛'), A('crocodile', 'timsah', '🐊'),
  A('parrot', 'papağan', '🦜'), A('chick', 'civciv', '🐤'), A('donkey', 'eşek', '🫏'), A('squirrel', 'sincap', '🐿️'),
  A('hedgehog', 'kirpi', '🦔'), A('ladybug', 'uğur böceği', '🐞'),

  // ---------------- renkler (11)
  C('red', 'kırmızı', '#e53935'), C('blue', 'mavi', '#1e88e5'), C('yellow', 'sarı', '#fdd835'),
  C('green', 'yeşil', '#43a047'), C('orange', 'turuncu', '#fb8c00'), C('pink', 'pembe', '#f06292'),
  C('purple', 'mor', '#8e24aa'), C('white', 'beyaz', '#ffffff'), C('black', 'siyah', '#212121'),
  C('brown', 'kahverengi', '#795548'), C('gray', 'gri', '#9e9e9e'),

  // ---------------- meyve ve sebzeler (30)
  F('apple', 'elma', '🍎'), F('banana', 'muz', '🍌'), F('orange', 'portakal', '🍊'), F('strawberry', 'çilek', '🍓'),
  F('grapes', 'üzüm', '🍇'), F('watermelon', 'karpuz', '🍉'), F('pear', 'armut', '🍐'), F('cherry', 'kiraz', '🍒'),
  F('lemon', 'limon', '🍋'), F('peach', 'şeftali', '🍑'), F('melon', 'kavun', '🍈'), F('pineapple', 'ananas', '🍍'),
  F('kiwi', 'kivi', '🥝'), F('mango', 'mango', '🥭'), F('coconut', 'hindistan cevizi', '🥥'), F('blueberry', 'yaban mersini', '🫐'),
  F('tomato', 'domates', '🍅'), F('carrot', 'havuç', '🥕'), F('potato', 'patates', '🥔'), F('corn', 'mısır', '🌽'),
  F('cucumber', 'salatalık', '🥒'), F('pepper', 'biber', '🫑'), F('broccoli', 'brokoli', '🥦'), F('onion', 'soğan', '🧅'),
  F('garlic', 'sarımsak', '🧄'), F('mushroom', 'mantar', '🍄'), F('eggplant', 'patlıcan', '🍆'), F('avocado', 'avokado', '🥑'),
  F('lettuce', 'marul', '🥬'), F('olive', 'zeytin', '🫒'),

  // ---------------- sayılar (20)
  N('one', 'bir', 1), N('two', 'iki', 2), N('three', 'üç', 3), N('four', 'dört', 4), N('five', 'beş', 5),
  N('six', 'altı', 6), N('seven', 'yedi', 7), N('eight', 'sekiz', 8), N('nine', 'dokuz', 9), N('ten', 'on', 10),
  N('eleven', 'on bir', 11), N('twelve', 'on iki', 12), N('thirteen', 'on üç', 13), N('fourteen', 'on dört', 14),
  N('fifteen', 'on beş', 15), N('sixteen', 'on altı', 16), N('seventeen', 'on yedi', 17), N('eighteen', 'on sekiz', 18),
  N('nineteen', 'on dokuz', 19), N('twenty', 'yirmi', 20),

  // ---------------- nesneler (89)
  O('ball', 'top', '⚽'), O('car', 'araba', '🚗'), O('teddy bear', 'oyuncak ayı', '🧸'), O('book', 'kitap', '📖'),
  O('house', 'ev', '🏠'), O('bus', 'otobüs', '🚌'), O('train', 'tren', '🚆'), O('airplane', 'uçak', '✈️'),
  O('boat', 'tekne', '⛵'), O('bicycle', 'bisiklet', '🚲'), O('truck', 'kamyon', '🚚'), O('helicopter', 'helikopter', '🚁'),
  O('rocket', 'roket', '🚀'), O('motorcycle', 'motosiklet', '🏍️'), O('ambulance', 'ambulans', '🚑'), O('fire truck', 'itfaiye', '🚒'),
  O('police car', 'polis arabası', '🚓'), O('tractor', 'traktör', '🚜'), O('door', 'kapı', '🚪'), O('window', 'pencere', '🪟'),
  O('bed', 'yatak', '🛏️'), O('chair', 'sandalye', '🪑'), O('sofa', 'kanepe', '🛋️'), O('clock', 'saat', '🕰️'),
  O('key', 'anahtar', '🔑'), O('pencil', 'kalem', '✏️'), O('crayon', 'boya kalemi', '🖍️'), O('scissors', 'makas', '✂️'),
  O('school bag', 'okul çantası', '🎒'), O('cup', 'fincan', '☕'), O('plate', 'tabak', '🍽️'), O('spoon', 'kaşık', '🥄'),
  O('toothbrush', 'diş fırçası', '🪥'), O('soap', 'sabun', '🧼'), O('umbrella', 'şemsiye', '☂️'), O('hat', 'şapka', '👒'),
  O('shoe', 'ayakkabı', '👟'), O('sock', 'çorap', '🧦'), O('t-shirt', 'tişört', '👕'), O('dress', 'elbise', '👗'),
  O('pants', 'pantolon', '👖'), O('glasses', 'gözlük', '👓'), O('gloves', 'eldiven', '🧤'), O('scarf', 'atkı', '🧣'),
  O('coat', 'mont', '🧥'), O('phone', 'telefon', '📱'), O('computer', 'bilgisayar', '💻'), O('television', 'televizyon', '📺'),
  O('camera', 'kamera', '📷'), O('balloon', 'balon', '🎈'), O('gift', 'hediye', '🎁'), O('kite', 'uçurtma', '🪁'),
  O('drum', 'davul', '🥁'), O('guitar', 'gitar', '🎸'), O('piano', 'piyano', '🎹'), O('bell', 'zil', '🔔'),
  O('star', 'yıldız', '⭐'), O('sun', 'güneş', '☀️'), O('moon', 'ay', '🌙'), O('cloud', 'bulut', '☁️'),
  O('rain', 'yağmur', '🌧️'), O('snow', 'kar', '❄️'), O('rainbow', 'gökkuşağı', '🌈'), O('tree', 'ağaç', '🌳'),
  O('flower', 'çiçek', '🌸'), O('leaf', 'yaprak', '🍃'), O('egg', 'yumurta', '🥚'), O('bread', 'ekmek', '🍞'),
  O('cheese', 'peynir', '🧀'), O('milk', 'süt', '🥛'), O('water', 'su', '💧'), O('cake', 'pasta', '🎂'),
  O('cookie', 'kurabiye', '🍪'), O('ice cream', 'dondurma', '🍦'), O('candy', 'şeker', '🍬'), O('pizza', 'pizza', '🍕'),
  O('honey', 'bal', '🍯'), O('juice', 'meyve suyu', '🧃'), O('chocolate', 'çikolata', '🍫'), O('heart', 'kalp', '❤️'),
  O('box', 'kutu', '📦'), O('basket', 'sepet', '🧺'), O('paintbrush', 'boya fırçası', '🖌️'), O('puzzle', 'yapboz', '🧩'),
  O('robot', 'robot', '🤖'), O('crown', 'taç', '👑'), O('watch', 'kol saati', '⌚'), O('mirror', 'ayna', '🪞'),
  O('bathtub', 'küvet', '🛁'),
];

// benzersiz id: aynı İngilizce kelime iki kategoride varsa (orange) kategori eki alır
const seen = new Map();
for (const w of LIST) seen.set(w.en, (seen.get(w.en) || 0) + 1);
export const WORDS = LIST.map((w) => ({
  ...w,
  id: (seen.get(w.en) > 1 ? `${w.en}_${w.cat}` : w.en).replace(/\s+/g, '_'),
}));

export const BY_ID = Object.fromEntries(WORDS.map((w) => [w.id, w]));

export function wordsIn(cats) {
  return WORDS.filter((w) => cats.includes(w.cat));
}
