# XPrince Signage

Dijital ekran (digital signage) yönetim sistemi: web paneli + sunucu + Android oynatıcı (APK).
Menü, kampanya ve duyuruları tek panelden hazırlayıp tüm ekranlara uzaktan gönderirsiniz.

## Tek komutla çalıştırma

Gereken: [Node.js 22.5+](https://nodejs.org)

```bash
npm start
```

Bu komut eksikse bağımlılıkları kurar, paneli ve oynatıcıyı derler, sunucuyu başlatır.
Açılışta panel adresini ve **ekranların kullanacağı ağ adresini** yazdırır:

```
Panel     : http://localhost:3000
Ağ adresi : http://192.168.1.10:3000   (ekranlar bu adresi kullanır)
```

İlk açılışta `/register` sayfasından hesabınızı oluşturun.

Docker ile: `docker compose up -d`

### Ayarlar (ortam değişkenleri)

| Değişken | Varsayılan | Açıklama |
| --- | --- | --- |
| `PORT` | `3000` | Sunucu portu |
| `DATA_DIR` | `server/data` | Veritabanı ve yüklenen medya burada saklanır (yedekleyin) |
| `ALLOW_SIGNUP` | `true` | `false`: ilk hesaptan sonra yeni kayıt kapalı |
| `JWT_SECRET` | otomatik | Oturum anahtarı (verilmezse bir kez üretilip saklanır) |
| `TRUST_PROXY` | – | Nginx/Caddy gibi ters vekil arkasındaysa `true` |

İnternete açacaksanız sunucuyu HTTPS sağlayan bir ters vekilin arkasına koyun ve `ALLOW_SIGNUP=false` yapın.

## Ekran bağlama

1. Hazır APK: `release/xprince-player.apk` (panelde **Yardım → APK indir** ile de iner). Android 5.0+ TV, TV kutusu, tablet.
2. Uygulama ilk açılışta sunucu adresini sorar: yukarıdaki **ağ adresini** yazın.
3. Ekranda 6 haneli kod görünür. Panelde **Cihazlar → Cihaz Eşle** bölümüne yazın (ya da QR kodu telefonla okutun).
4. Cihaza bir oynatma listesi ya da zamanlama atayın.

Android cihaz yoksa herhangi bir tarayıcıda `http://SUNUCU:3000/player` adresi de oynatıcı olarak çalışır.

Oynatıcıda gizli ayar menüsü: kumandada **MENU / GERİ** tuşu ya da ekrana 3 saniyede 5 kez dokunma.

### APK'yı yeniden derleme

Android SDK gerekir (`ANDROID_HOME`).

```bash
npm run apk                              # sunucu adresi ilk açılışta sorulur
npm run apk -- http://192.168.1.10:3000  # sunucu adresi APK'ya gömülür
```

İmza anahtarı ilk derlemede `android/keystore.jks` olarak üretilir. Bu dosyayı saklayın:
farklı anahtarla imzalanan APK, eskisinin üzerine güncelleme olarak kurulamaz.

## Özellikler

- **Panel**: canlı önizlemeler, çevrimiçi/çevrimdışı durumu, son listeler ve yüklemeler
- **Cihazlar**: kodla eşleme, etiketler, ekran yönü, parlaklık, Ekranı Gör, Cihazı Bul, Ekranı Yenile, WiFi Değiştir, telemetri (bellek, depolama, WiFi sinyali, çalışma süresi)
- **Oynatma listesi düzenleyici**: katmanlı zaman çizelgesi (taşı, kırp, böl, çoğalt, geri al), sahnede serbest yerleştirme, yazı ve şekil çizimi, 15 widget (saat, sayaç, ilerleme, hava durumu, haber akışı, kayan yazı, duyuru, menü, tablo, çalışma saatleri, iletişim, QR kod, simge, renk geçişi, desen), web sitesi, iç içe oynatma listesi, şablonlar, giriş/çıkış animasyonları, klipler arası geçişler, basit film şeridi modu
- **Zamanlamalar**: haftalık takvim, gün/saat/tarih kuralları, öncelik, varsayılan liste
- **Medya**: çoklu yükleme, ilerleme, video süresi/kapak algılama, arama, liste/ızgara, kullanımdaki dosyayı silme koruması
- **Çevrimdışı oynatma (APK)**: içerik ve haftalık plan cihazda saklanır; bağlantı kopsa da cihaz kendi saatine göre oynatır

## Proje yapısı

| Klasör | İçerik |
| --- | --- |
| `server/` | Express API, SQLite (`node:sqlite`), WebSocket |
| `web/` | Panel (React + Vite) |
| `shared/render.js` | Ortak sahne motoru (editör önizlemesi ve oynatıcı aynı kodu kullanır) |
| `player/` | Oynatıcı (tarayıcıda `/player`, APK içine gömülü) |
| `android/` | Android uygulaması (WebView kabuğu + yerel köprü) |

Geliştirme: `npm run dev:server` ve `npm run dev:web` (Vite, `http://localhost:5173`).
