// Çocuğun söylediğini hedef kelimeyle karşılaştırır. 4 yaş için hoşgörülü.
// Sonuç: 'correct' (doğru ya da çok yakın) | 'close' (yakın) | 'wrong'

const DIGITS = {
  0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine',
  10: 'ten', 11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen', 16: 'sixteen',
  17: 'seventeen', 18: 'eighteen', 19: 'nineteen', 20: 'twenty',
};
// tanıyıcının sık karıştırdığı sesteş kelimeler
const SAME = {
  to: 'two', too: 'two', for: 'four', fore: 'four', ate: 'eight', won: 'one', tree: 'three', free: 'three',
  sex: 'six', sticks: 'six', bee: 'bee', be: 'bee', pear: 'pear', pair: 'pear', bare: 'bear', dear: 'deer',
  cat: 'cat', kat: 'cat', ket: 'cat', dug: 'dog', duck: 'duck', sun: 'sun', son: 'sun', mouse: 'mouse',
  red: 'red', read: 'red', blew: 'blue', bleu: 'blue', nights: 'knight', cheez: 'cheese', flour: 'flower',
};

export function normalize(t) {
  return t.toLowerCase()
    .replace(/[’'`´]/g, '')
    .replace(/[^a-z0-9çğıöşü\s-]/g, ' ')
    .replace(/-/g, ' ')
    .split(/\s+/).filter(Boolean)
    .map((w) => DIGITS[w] || SAME[w] || w);
}

function lev(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

const sim0 = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);

// Türkçe tanıyıcı İngilizce kelimeyi Türkçe yazımla verebilir ("kat", "elefınt"): sesçe anahtar
export function phon(s) {
  return s.toLowerCase()
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, '').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .replace(/ph/g, 'f').replace(/th/g, 't').replace(/sh/g, 's').replace(/ch/g, 'c').replace(/ck/g, 'k')
    .replace(/c/g, 'k').replace(/q/g, 'k').replace(/w/g, 'v').replace(/x/g, 'ks').replace(/j/g, 'c')
    .replace(/ee|ea|ie/g, 'i').replace(/oo|ou/g, 'u').replace(/y/g, 'i')
    .replace(/(.)\1+/g, '$1').replace(/e\b/g, '').replace(/[aeiou]/g, (v) => v);
}
const sim = (a, b) => Math.max(sim0(a, b), sim0(phon(a), phon(b)));

export function judge(alternatives, targetEn) {
  const target = normalize(targetEn);
  const tStr = target.join(' ');
  let best = 0;
  for (const alt of alternatives) {
    const words = normalize(alt);
    const joined = words.join(' ');
    if (!joined) continue;
    if (joined === tStr || ` ${joined} `.includes(` ${tStr} `)) return { result: 'correct', score: 1 };
    // hedef kelime sayısı kadar kayan pencere
    const k = target.length;
    for (let i = 0; i + k <= words.length; i++) {
      best = Math.max(best, sim(words.slice(i, i + k).join(' '), tStr));
    }
    best = Math.max(best, sim(joined.replace(/\s/g, ''), tStr.replace(/\s/g, '')));
  }
  const short = tStr.length <= 3;
  if (best >= (short ? 0.66 : 0.6)) return { result: 'correct', score: best };
  if (best >= 0.4) return { result: 'close', score: best };
  return { result: 'wrong', score: best };
}
