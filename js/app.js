import * as THREE from 'three';
import { Kapya } from './character.js?v=11';
import { Voice, Listener } from './voice.js?v=11';
import { judge } from './match.js?v=11';
import { Brain } from './brain.js?v=11';
import { greeting } from './templates.js?v=11';
import { Lesson, Progress, loadSettings, saveSettings } from './lesson.js?v=11';
import { CATEGORIES, WORDS, BY_ID } from './words.js?v=11';
import { Chat, chatGreeting } from './chat.js?v=11';

const $ = (id) => document.getElementById(id);

// ================================================================ sahne
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
scene.add(new THREE.HemisphereLight(0xfff6f0, 0xe0c4d4, 1.2));
const key = new THREE.DirectionalLight(0xfff0e6, 2.1); key.position.set(2.5, 3, 5);
const fill = new THREE.DirectionalLight(0xd9e4ff, 0.7); fill.position.set(-4, 0.5, 3);
const rim = new THREE.DirectionalLight(0xffc4dd, 1.6); rim.position.set(-1, 3, -5);
scene.add(key, fill, rim);
const kapya = new Kapya(scene);

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // baş ve omuzlar sığsın: yüksekliğe ya da genişliğe göre uzaklık
  const needH = 3.6, needW = 3.4;
  const vfov = THREE.MathUtils.degToRad(camera.fov);
  const distH = needH / 2 / Math.tan(vfov / 2);
  const distW = needW / 2 / Math.tan(vfov / 2) / camera.aspect;
  const dist = Math.max(distH, distW);
  camera.position.set(0, -0.1, dist);
  camera.lookAt(0, -0.4, 0);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);
resize();

// ================================================================ durum
const settings = loadSettings();
const progress = new Progress();
const lesson = new Lesson(progress, settings.cats);
const voice = new Voice();
const listener = new Listener();
const brain = new Brain();
brain.setKey(settings.key);
voice.configureEleven(settings.elevenKey, settings.elevenVoice, settings.elevenMode);

const chat = new Chat(brain);
let mode = settings.mode === 'chat' ? 'chat' : 'lesson';   // 'lesson' = kelime dersi, 'chat' = sohbet
let busy = false;          // öğretmen düşünüyor/konuşuyor
let turnId = 0;
let silenceCount = 0;
let started = false;

// ================================================================ arayüz
function renderStars(bump = false) {
  $('starCount').textContent = progress.stars;
  if (bump) {
    const el = $('stars');
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
}

function renderCat() {
  if (mode === 'chat') { $('catChip').textContent = '💬 Sohbet'; return; }
  const cats = settings.cats;
  $('catChip').textContent = cats.length === 1
    ? `${CATEGORIES[cats[0]].icon} ${CATEGORIES[cats[0]].tr}`
    : cats.map((c) => CATEGORIES[c].icon).join(' ');
}

function renderCard(w) {
  const card = $('card');
  if (!w) { card.hidden = true; return; }
  const pic = $('pic');
  pic.innerHTML = '';
  if (w.color) {
    const s = document.createElement('div'); s.className = 'swatch'; s.style.background = w.color; pic.appendChild(s);
  } else if (w.num) {
    const box = document.createElement('div');
    box.innerHTML = `<div class="num">${w.num}</div>` + (w.num <= 10
      ? `<div class="dots">${'<i></i>'.repeat(w.num)}</div>` : '');
    pic.appendChild(box);
  } else {
    pic.textContent = w.e;
  }
  $('en').textContent = w.en;
  $('tr').textContent = w.tr;
  card.hidden = false;
  card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
}

function renderBubble(say) {
  const b = $('bubble');
  if (!settings.subtitles || !say) { b.hidden = true; return; }
  b.innerHTML = say.map((p) => p.lang === 'en'
    ? `<b>${escapeHtml(p.text)}</b>` : escapeHtml(p.text)).join(' ');
  b.hidden = false;
}
const escapeHtml = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function setMic(mode) {
  const m = $('mic');
  m.classList.toggle('listening', mode === 'listening');
  m.classList.toggle('busy', mode === 'busy');
  $('hint').textContent = mode === 'listening' ? 'Dinliyorum...'
    : mode === 'busy' ? '' : lesson.expect ? 'Dokun ve söyle!' : 'Mikrofona dokun ve konuş';
}

function celebrate(big = false) {
  const fx = $('fx');
  const items = big ? ['⭐', '🎉', '🌟', '🎈', '💜', '✨'] : ['⭐', '✨', '🌟'];
  const n = big ? 26 : 12;
  const r = $('card').getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.textContent = items[i % items.length];
    const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * (big ? 260 : 160);
    s.style.left = `${cx}px`; s.style.top = `${cy}px`;
    s.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * d - 60}px`);
    s.style.setProperty('--r', `${(Math.random() - 0.5) * 120}deg`);
    fx.appendChild(s);
    setTimeout(() => s.remove(), 1700);
  }
}

// ================================================================ ağız (telefon sesi analiz edilemediği için
// konuşma süresince kelime zamanlamasına göre)
let mouthT = 0, mouthKick = 0;
voice.onWord = () => { mouthKick = 1; };
voice.onSpeakStart = () => { kapya.setState('speaking'); };
voice.onSpeakEnd = () => { kapya.setState(listener.active ? 'listening' : 'idle'); };

// ================================================================ ders akışı
async function turn(ev) {
  busy = true;
  turnId++;
  const myTurn = turnId;
  setMic('busy');
  listener.stop();
  ev.stars = progress.stars;
  ev.category = settings.cats.join(',');
  kapya.setState('thinking');
  const reply = await brain.reply(ev);
  if (myTurn !== turnId) return;     // bu arada yeni bir tur başladıysa eskisini bırak

  if (reply.category && CATEGORIES[reply.category] && !(settings.cats.length === 1 && settings.cats[0] === reply.category)) {
    settings.cats = [reply.category];
    lesson.setCats(settings.cats);
    saveSettings(settings);
    renderCat();
  }
  const before = lesson.current?.id;
  lesson.apply(reply);
  if (lesson.current && lesson.current.id !== before) renderCard(lesson.current);
  renderBubble(reply.say);
  kapya.setEmotion(reply.emotion);
  await voice.speak(reply.say);
  if (myTurn !== turnId) return;     // konuşurken mod değiştirildiyse
  busy = false;
  setMic('idle');
  if (lesson.expect && settings.autoListen && !settings.autoListenBlocked && silenceCount < 2) {
    setTimeout(() => { if (!busy && !listener.active) listen(false); }, 600);
  }
}

let lastListen = '';
async function listen(fromTap = false) {
  if (busy || !listener.supported) return;
  voice.stop();
  await voice.releaseAudio();
  let lang = mode === 'lesson' && lesson.expect ? (settings.recLang || 'en-US') : 'tr-TR';
  setMic('listening');
  kapya.setState('listening');
  let t0 = performance.now();
  let res = await listener.listen(lang);
  let log = [...listener.log];
  // bazı telefonlarda bir dilde mikrofon hiç açılmıyor → diğer dille dene, çalışanı hatırla
  if (res.error === 'no-start') {
    const other = lang === 'en-US' ? 'tr-TR' : 'en-US';
    await new Promise((r) => setTimeout(r, 250));
    res = await listener.listen(other);
    log = [...log, `--- ${other} ile denendi ---`, ...listener.log];
    if (res.error !== 'no-start' && lesson.expect) { settings.recLang = other; saveSettings(settings); }
    lang = other;
  }
  // Android: ses çaldıktan hemen sonra açılan tanıma bazen hiç dinlemeden kapanıyor → bir kez daha dene
  if (!res.alternatives.length && !['aborted', 'not-allowed', 'no-start'].includes(res.error) && performance.now() - t0 < 2500) {
    await new Promise((r) => setTimeout(r, 300));
    t0 = performance.now();
    res = await listener.listen(lang);
    log = [...log, '--- tekrar denendi ---', ...listener.log];
  }
  if (res.error === 'no-start') {
    lastListen = `Son ders dinlemesi (beklenen: ${lesson.expect?.en || '-'})\n` + log.join('\n');
    $('micLog').textContent = lastListen;
    setMic('idle'); kapya.setState('idle');
    $('hint').textContent = 'Mikrofona dokun ve söyle!';
    if (!fromTap) settings.autoListenBlocked = true;
    return;
  }
  lastListen = `Son ders dinlemesi (beklenen: ${lesson.expect?.en || '-'})\n` + log.join('\n');
  $('micLog').textContent = lastListen;
  setMic('idle');
  kapya.setState('idle');
  if (res.error === 'aborted') return;
  if (res.error === 'not-allowed' || res.error === 'service-not-allowed') {
    // Android bazen dokunmadan açılan mikrofona izin vermiyor: çocuk dokunarak başlatsın
    $('hint').textContent = fromTap ? 'Mikrofon izni gerekli (tarayıcı ayarları)' : 'Mikrofona dokun ve söyle!';
    if (!fromTap) settings.autoListenBlocked = true;
    return;
  }
  if (res.error && res.error !== 'no-speech') {
    $('hint').textContent = res.error === 'network' ? 'İnternet ya da Google ses hizmeti sorunu' : `Tekrar dokun ve söyle (${res.error})`;
    return;
  }
  if (!res.alternatives.length && mode === 'chat') {
    // sohbette ısrar etme: çocuk hazır olunca kendisi dokunur
    $('hint').textContent = 'Konuşmak istersen mikrofona dokun';
    return;
  }
  if (!res.alternatives.length) {
    silenceCount++;
    if (silenceCount >= 2) { $('hint').textContent = 'Hazır olunca mikrofona dokun!'; return; }
    await turn({ type: 'silence', word: lesson.current?.id });
    return;
  }
  silenceCount = 0;
  $('hint').textContent = `Duydum: "${res.alternatives[0]}"`;
  if (mode === 'chat') await chatTurn(res.alternatives[0]);
  else await heard(res.alternatives);
}

// ================================================================ sohbet modu
async function chatTurn(text) {
  busy = true;
  turnId++;
  const myTurn = turnId;
  setMic('busy');
  listener.stop();
  kapya.setState('thinking');
  const reply = await chat.reply(text);
  if (myTurn !== turnId || mode !== 'chat') return;
  await sayReply(reply);
  if (myTurn !== turnId) return;
  busy = false;
  setMic('idle');
  if (settings.autoListen && !settings.autoListenBlocked) {
    setTimeout(() => { if (!busy && !listener.active && mode === 'chat') listen(false); }, 600);
  }
}

async function sayReply(reply) {
  if (reply.show && BY_ID[reply.show]) renderCard(BY_ID[reply.show]);
  else if (mode === 'chat') $('card').hidden = true;
  renderBubble(reply.say);
  kapya.setEmotion(reply.emotion || 'happy');
  await voice.speak(reply.say);
}

// mod değiştir ve Kapya'nın kısa bir girişle başlamasını sağla
async function startMode(m, intro = true) {
  mode = m;
  settings.mode = m;
  saveSettings(settings);
  turnId++;
  listener.stop();
  voice.stop();
  silenceCount = 0;
  renderCat();
  busy = true;
  setMic('busy');
  if (m === 'chat') {
    lesson.expect = null;
    $('card').hidden = true;
    chat.reset();
    await sayReply({ say: intro ? chatGreeting() : [{ lang: 'tr', text: 'Hadi biraz sohbet edelim! Ne anlatmak istersin?' }], emotion: 'happy' });
    busy = false;
    setMic('idle');
    if (settings.autoListen && !settings.autoListenBlocked) setTimeout(() => { if (!busy && !listener.active && mode === 'chat') listen(false); }, 600);
  } else {
    if (intro) {
      kapya.setEmotion('happy');
      const hello = greeting(progress.stars);
      renderBubble(hello);
      await voice.speak(hello);
    } else {
      await sayReply({ say: [{ lang: 'tr', text: 'Hadi şimdi kelime oyunu oynayalım!' }], emotion: 'happy' });
    }
    busy = false;
    const nx = lesson.next();
    await turn({ type: 'teach', next: nx.word.id });
  }
}

async function heard(alts) {
  if (busy) return;           // öğretmen konuşurken/düşünürken gelen ikinci tur yok sayılır
  const text = alts[0];
  const exp = lesson.expect;
  if (exp) {
    lesson.attempts++;
    const j = judge(alts, exp.en);
    $('micLog').textContent = lastListen + `\nTahminler: ${alts.join(' | ')}\nKarar: ${j.result} (${Number(j.score).toFixed(2)})`;
    if (j.result === 'correct' || (j.result === 'close' && lesson.attempts >= 2)) {
      progress.correct(exp.id);
      renderStars(true);
      celebrate(progress.stars % 5 === 0);
      kapya.setEmotion('happy');
      const nx = lesson.next();
      await turn({ type: nx.review ? 'review' : 'result', result: 'correct', word: exp.id, next: nx.word.id, heard: text });
      return;
    }
    if (j.result === 'close') {
      await turn({ type: 'result', result: 'close', word: exp.id, heard: text, attempts: lesson.attempts });
      return;
    }
    if (lesson.attempts >= 3) {
      progress.miss(exp.id);
      const nx = lesson.next();
      await turn({ type: 'result', result: 'skip', word: exp.id, next: nx.word.id, heard: text });
      return;
    }
    progress.miss(exp.id);
    await turn({ type: 'result', result: 'wrong', word: exp.id, heard: text, attempts: lesson.attempts });
    return;
  }
  const nx = lesson.next();
  await turn({ type: 'said', heard: text, word: lesson.current?.id, next: nx.word.id });
}

$('mic').addEventListener('click', () => {
  if (!started) return;
  if (listener.active) { $('hint').textContent = 'Dinliyorum, söyle!'; return; }
  if (voice.speaking) { voice.stop(); busy = false; }
  if (busy) return;
  silenceCount = 0;
  listen(true);
});

// ================================================================ başlangıç
function begin(m) {
  voice.unlock();
  $('start').remove();
  started = true;
  startMode(m, true);
}
$('startBtn').addEventListener('click', () => begin('lesson'));
$('chatBtn').addEventListener('click', () => begin('chat'));
// üstteki çipe dokununca ders ↔ sohbet
$('catChip').addEventListener('click', () => {
  if (!started) return;
  busy = false;
  startMode(mode === 'chat' ? 'lesson' : 'chat', false);
});
if (!listener.supported) {
  $('startNote').textContent = 'Bu tarayıcı ses tanımayı desteklemiyor. Android\'de Chrome ile açın.';
}

// ================================================================ ebeveyn menüsü (1 sn basılı tut)
let holdTimer = null;
const gear = $('gear');
const startHold = (e) => { e.preventDefault(); gear.classList.add('holding'); holdTimer = setTimeout(openPanel, 900); };
const endHold = () => { gear.classList.remove('holding'); clearTimeout(holdTimer); };
gear.addEventListener('pointerdown', startHold);
gear.addEventListener('pointerup', endHold);
gear.addEventListener('pointerleave', endHold);
gear.addEventListener('contextmenu', (e) => e.preventDefault());

function openPanel() {
  endHold();
  listener.stop();
  $('keyInput').value = settings.key;
  $('keyStatus').textContent = settings.key
    ? (brain.lastError ? `Hata: ${brain.lastError}` : `Bağlı${brain.model ? ` (${brain.model})` : ''}`)
    : 'Anahtar yok: hazır cümlelerle çalışıyor.';
  $('elKey').value = settings.elevenKey;
  $('elMode').value = settings.elevenMode;
  refreshEleven();
  $('modeSel').value = mode;
  $('chatStatus').textContent = chat.source ? `Son sohbet cevabı: ${chat.source}` : '';
  $('autoListen').checked = settings.autoListen;
  $('subtitles').checked = settings.subtitles;
  const vi = voice.info();
  $('voiceInfo').textContent = `Türkçe ses: ${vi.tr} · İngilizce ses: ${vi.en} · Ses tanıma: ${listener.supported ? 'var' : 'YOK'}`;
  const cl = $('catList'); cl.innerHTML = '';
  for (const [id, c] of Object.entries(CATEGORIES)) {
    const b = document.createElement('button');
    b.textContent = `${c.icon} ${c.tr}`;
    b.classList.toggle('on', settings.cats.includes(id));
    b.onclick = () => {
      const on = settings.cats.includes(id);
      if (on && settings.cats.length === 1) return;
      settings.cats = on ? settings.cats.filter((x) => x !== id) : [...settings.cats, id];
      b.classList.toggle('on', !on);
      lesson.setCats(settings.cats); saveSettings(settings); renderCat();
    };
    cl.appendChild(b);
  }
  const learned = progress.learned();
  $('learnedCount').textContent = `(${learned.length} / ${WORDS.length})`;
  $('learned').innerHTML = learned.map((w) => `<span>${w.e || (w.num ?? '🎨')} ${w.en}</span>`).join('') || '<span class="muted">Henüz yok</span>';
  $('panel').hidden = false;
}
$('closePanel').onclick = () => { $('panel').hidden = true; };
$('panel').addEventListener('click', (e) => { if (e.target.id === 'panel') $('panel').hidden = true; });
$('saveKey').onclick = async () => {
  settings.key = $('keyInput').value.trim();
  saveSettings(settings);
  brain.setKey(settings.key);
  $('keyStatus').textContent = 'Deneniyor...';
  if (!settings.key) { $('keyStatus').textContent = 'Anahtar silindi: hazır cümlelerle çalışıyor.'; return; }
  try {
    await brain._pickModel();
    $('keyStatus').textContent = `Bağlandı ✓ (${brain.model})`;
  } catch (e) {
    $('keyStatus').textContent = `Bağlanamadı: ${e.message}`;
  }
};
// ---------------- ElevenLabs ayarları
async function refreshEleven() {
  const st = $('elStatus');
  if (!settings.elevenKey) { st.textContent = 'Anahtar yok: telefonun sesi kullanılıyor.'; return; }
  if (voice.notice) st.textContent = voice.notice;
  try {
    const list = await voice.el.listVoices();
    const sel = $('elVoice');
    sel.innerHTML = list.map((v) => `<option value="${v.id}">${v.female ? '♀ ' : ''}${escapeHtml(v.name)}</option>`).join('');
    if (!settings.elevenVoice) {
      settings.elevenVoice = await voice.el.defaultVoice();
      saveSettings(settings);
      voice.configureEleven(settings.elevenKey, settings.elevenVoice, settings.elevenMode);
    }
    sel.value = settings.elevenVoice;
    const q = await voice.el.quota();
    const qs = q ? `Kota: ${q.used} / ${q.limit} karakter kullanıldı.` : '';
    st.textContent = (voice.el.disabled ? `${voice.el.disabled}. Telefonun sesi kullanılıyor. ` : 'Bağlandı ✓ ') + qs;
  } catch (e) {
    st.textContent = `Bağlanamadı: ${e.message}`;
  }
}
$('saveEl').onclick = async () => {
  settings.elevenKey = $('elKey').value.trim();
  settings.elevenVoice = '';
  saveSettings(settings);
  voice.configureEleven(settings.elevenKey, '', settings.elevenMode);
  $('elStatus').textContent = 'Deneniyor...';
  await refreshEleven();
};
$('elVoice').onchange = (e) => {
  settings.elevenVoice = e.target.value; saveSettings(settings);
  voice.configureEleven(settings.elevenKey, settings.elevenVoice, settings.elevenMode);
};
$('elMode').onchange = (e) => {
  settings.elevenMode = e.target.value; saveSettings(settings);
  voice.configureEleven(settings.elevenKey, settings.elevenVoice, settings.elevenMode);
};
$('testEl').onclick = async () => {
  voice.unlock();
  await voice.speak([{ lang: 'tr', text: 'Merhaba, ben Kapya öğretmen!' }, { lang: 'en', text: 'Hello!' }]);
  if (voice.notice) $('elStatus').textContent = voice.notice;
};

$('micTest').onclick = async () => {
  const out = $('micLog');
  out.textContent = 'Konuş... (Türkçe ya da İngilizce bir şey söyle)';
  if (!listener.supported) { out.textContent = 'Bu tarayıcıda ses tanıma yok. Chrome ile aç.'; return; }
  // olayları canlı göster
  const live = setInterval(() => { out.textContent = 'Konuş...\n' + listener.log.join('\n'); }, 300);
  try {
    voice.stop();
    await voice.releaseAudio();
    const r = await listener.listen($('micLang').value);
    clearInterval(live);
    out.textContent = listener.log.join('\n') + (r.alternatives.length ? `\n\nTüm tahminler: ${r.alternatives.join(' | ')}` : '');
  } catch (err) {
    clearInterval(live);
    out.textContent = 'Hata: ' + (err?.message || err) + '\n' + listener.log.join('\n');
  }
};

$('modeSel').onchange = (e) => {
  $('panel').hidden = true;
  if (!started) { settings.mode = e.target.value; saveSettings(settings); return; }
  busy = false;
  startMode(e.target.value, false);
};
$('autoListen').onchange = (e) => { settings.autoListen = e.target.checked; saveSettings(settings); };
$('subtitles').onchange = (e) => { settings.subtitles = e.target.checked; saveSettings(settings); if (!e.target.checked) $('bubble').hidden = true; };
$('testSend').onclick = async () => {
  const t = $('testInput').value.trim();
  if (!t || busy) return;
  $('testInput').value = '';
  $('panel').hidden = true;
  if (!started) { begin(mode); return; }
  if (mode === 'chat') await chatTurn(t);
  else await heard([t]);
};
$('resetBtn').onclick = () => {
  if (!confirm('Tüm yıldızlar ve öğrenilen kelimeler silinsin mi?')) return;
  progress.reset(); renderStars(); $('panel').hidden = true;
};

renderStars();
renderCat();

// ================================================================ döngü (30 fps, ısınmasın)
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 1000 / 30 - 2) return;
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  const lv = voice.level();
  if (lv) {
    kapya.setMouth(lv);
  } else if (voice.speaking) {
    mouthT += dt;
    mouthKick = Math.max(0, mouthKick - dt * 2.5);
    const o = Math.max(0, Math.sin(mouthT * 14) * 0.45 + Math.sin(mouthT * 8.3) * 0.3 + 0.25 + mouthKick * 0.3);
    kapya.setMouth({ open: Math.min(1, o * 0.75), wide: (Math.sin(mouthT * 3.1) + 1) * 0.3, round: (Math.sin(mouthT * 2.3 + 1) + 1) * 0.25, vol: o * 0.6 });
  } else {
    kapya.setMouth({ open: 0, wide: 0, round: 0, vol: 0 });
  }
  kapya.update(dt);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

// test/hata ayıklama
window.kapya = { kapya, lesson, progress, brain, voice, heard, turn };

// çevrimdışı önbellek
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
