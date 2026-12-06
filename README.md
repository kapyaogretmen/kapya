# Kapya Öğretmen

4 yaşındaki çocuklara İngilizce kelime öğreten, konuşan öğretmen. Telefonda (Android, Chrome) çalışır; sunucu gerekmez.

- 200 kelime: hayvanlar, renkler, meyve ve sebzeler, sayılar, nesneler (`js/words.js`)
- Kapya kelimeyi gösterir, Türkçesini ve İngilizcesini söyler, çocuktan tekrar etmesini ister ve kontrol eder
- Doğru söyleyince yıldız kazanılır; öğrenilen kelimeler ara ara tekrar sorulur
- Çocuk "köpek ingilizce ne?" gibi sorular da sorabilir
- Ses: ElevenLabs (isteğe bağlı) ya da telefonun kendi Türkçe ve İngilizce sesleri. Ses tanıma: telefonun kendi ses tanıması
- Beyin: Groq (isteğe bağlı). Anahtar girilmezse hazır cümlelerle çalışır

## Bilgisayarda denemek

`bilgisayarda_dene.bat` dosyasına çift tıkla. Chrome'da `http://localhost:8090` açılır.
Mikrofon izni ister; izin ver.

## Telefona kurmak (GitHub Pages, ücretsiz)

1. https://github.com adresinden ücretsiz hesap aç.
2. Sağ üstteki **+** → **New repository**.
   - Repository name: `kapya`
   - **Public** seçili olsun (ücretsiz yayın için gerekli)
   - **Create repository**
3. Açılan sayfada **uploading an existing file** bağlantısına tıkla.
4. Bu `kapya` klasörünün **içindekilerin hepsini** (js, vendor, icons klasörleri ve diğer dosyalar) tarayıcı penceresine sürükle-bırak. Klasörün kendisini değil, içini sürükle.
5. Alttaki **Commit changes** düğmesine bas.
6. Depoda **Settings** → soldan **Pages**:
   - Source: **Deploy from a branch**
   - Branch: **main**, klasör: **/ (root)** → **Save**
7. 1-2 dakika bekle. Adres: `https://KULLANICI-ADIN.github.io/kapya/`
8. Telefonda Chrome ile bu adresi aç → sağ üstteki **⋮** → **Ana ekrana ekle** (veya **Uygulamayı yükle**).

## İlk açılış

1. Sağ üstteki ⚙️ simgesine **1 saniye basılı tut** → Ebeveyn menüsü açılır (çocuk yanlışlıkla açmasın diye).
2. **Groq API anahtarını** yapıştır → **Kaydet**. "Bağlandı ✓" yazmalı.
   Anahtar sadece o telefonda saklanır, GitHub'a yüklenmez.
3. **ElevenLabs** (isteğe bağlı, daha doğal ses): ElevenLabs API anahtarını yapıştır → **Kaydet** → sesi seç → **Dinle** ile dene.
   - "Sadece İngilizce kelimeler" seçeneği kotayı çok az harcar: Türkçe kısımlar telefonun sesiyle okunur.
   - Söylenen her cümle telefonda saklanır, aynı cümle tekrar kota harcamaz. Kota biterse telefonun sesine otomatik geçilir.
4. Menüde Türkçe ve İngilizce sesin bulunduğunu kontrol et. "bulunamadı" yazıyorsa:
   Android **Ayarlar → Sistem → Diller → Metin okuma (TTS)** → Google motorunda Türkçe ve İngilizce ses verilerini indir.
5. **Başla**'ya dokun, mikrofon iznini ver.

## Güncelleme

Dosyalarda değişiklik yaptığında GitHub'daki depoya aynı şekilde sürükle-bırak ile tekrar yükle.
Telefon uygulamayı bir sonraki açılışta günceller.
