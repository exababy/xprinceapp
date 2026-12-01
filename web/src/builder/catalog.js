// Düzenleyici kataloğu: widget'lar, şekiller, animasyonlar, geçişler, şablonlar ve boyutlar.

export const uid = () => Math.random().toString(36).slice(2, 10);

export const SIZES = [
  { label: 'HD', w: 1280, h: 720 },
  { label: 'Full HD', w: 1920, h: 1080 },
  { label: '4K', w: 3840, h: 2160 },
];

export const TYPE_LABEL = { image: 'Görsel', video: 'Video', web: 'Web sitesi', playlist: 'Oynatma listesi', text: 'Yazı', shape: 'Şekil', widget: 'Widget' };

const COLOR = [{ key: 'color', label: 'Yazı rengi', type: 'color' }, { key: 'bg', label: 'Arka plan', type: 'color', clearable: true }];
const SCALE = { key: 'scale', label: 'Yazı ölçeği', type: 'range', min: 0.4, max: 2.5, step: 0.05, def: 1 };
const ACCENT = { key: 'accent', label: 'Vurgu rengi', type: 'color' };

// w: sahne genişliğine oran, ar: en/boy oranı
export const WIDGETS = [
  { kind: 'clock', label: 'Saat', cat: 'Saat ve Sayaçlar', icon: 'Clock', w: 0.3, ar: 2.2, props: { showDate: true, seconds: false, h12: false, color: '#ffffff', bg: '' },
    fields: [{ key: 'showDate', label: 'Tarihi göster', type: 'check' }, { key: 'seconds', label: 'Saniye', type: 'check' }, { key: 'h12', label: '12 saat', type: 'check' }, ...COLOR, SCALE] },
  { kind: 'countdown', label: 'Sayaç', cat: 'Saat ve Sayaçlar', icon: 'Hourglass', w: 0.45, ar: 2.6, props: { label: 'Açılışa kalan süre', target: '', color: '#ffffff', bg: '' },
    fields: [{ key: 'label', label: 'Başlık', type: 'text' }, { key: 'target', label: 'Hedef tarih', type: 'datetime' }, ...COLOR, SCALE] },
  { kind: 'progress', label: 'İlerleme', cat: 'Saat ve Sayaçlar', icon: 'Gauge', w: 0.5, ar: 5, props: { label: 'Hedef', value: 65, max: 100, accent: '#f97316', color: '#ffffff', bg: '#18181b' },
    fields: [{ key: 'label', label: 'Başlık', type: 'text' }, { key: 'value', label: 'Değer', type: 'number' }, { key: 'max', label: 'Hedef', type: 'number' }, ACCENT, ...COLOR, SCALE] },
  { kind: 'weather', label: 'Hava durumu', cat: 'Hava ve Haberler', icon: 'CloudSun', w: 0.5, ar: 3.4, props: { city: 'İstanbul', forecast: true, color: '#ffffff', bg: '#0f172a' },
    fields: [{ key: 'city', label: 'Şehir', type: 'text' }, { key: 'forecast', label: '3 günlük tahmin', type: 'check' }, ...COLOR, SCALE] },
  { kind: 'news', label: 'Haber akışı', cat: 'Hava ve Haberler', icon: 'Newspaper', w: 0.7, ar: 4.5, props: { url: 'https://www.trthaber.com/sondakika.rss', label: 'HABERLER', interval: 8, accent: '#f97316', color: '#ffffff', bg: '#18181b' },
    fields: [{ key: 'url', label: 'RSS adresi', type: 'text' }, { key: 'label', label: 'Etiket', type: 'text' }, { key: 'interval', label: 'Süre (sn)', type: 'number' }, ACCENT, ...COLOR, SCALE] },
  { kind: 'ticker', label: 'Kayan yazı', cat: 'Metin', icon: 'AlignLeft', w: 1, ar: 16, bottom: true, props: { text: 'Her sabah taze börek • Saat 11\'e kadar 2 al 1 öde • Sadakat kartınızı sormayı unutmayın', speed: 50, color: '#ffffff', bg: '#b91c1c' },
    fields: [{ key: 'text', label: 'Metin', type: 'textarea' }, { key: 'speed', label: 'Hız', type: 'range', min: 10, max: 150, step: 5, def: 50 }, ...COLOR, SCALE] },
  { kind: 'announcement', label: 'Duyuru', cat: 'Metin', icon: 'Megaphone', w: 0.6, ar: 1.8, props: { tag: 'Duyuru', title: 'Bugün 22:00\'ye kadar açığız', body: 'Hafta sonu özel menümüzü denemeyi unutmayın.', accent: '#f97316', color: '#ffffff', bg: '#18181b' },
    fields: [{ key: 'tag', label: 'Etiket', type: 'text' }, { key: 'title', label: 'Başlık', type: 'text' }, { key: 'body', label: 'Metin', type: 'textarea' }, { key: 'center', label: 'Dikeyde ortala', type: 'check' }, ACCENT, ...COLOR, SCALE] },
  { kind: 'menu', label: 'Menü', cat: 'Panolar', icon: 'Utensils', w: 0.7, ar: 1.1, props: { title: 'MENÜ', columns: 2, items: '# Kebaplar\nUrfa | 350 ₺\nAdana | 350 ₺\nBeyti | 400 ₺\n# İçecekler\nAyran | 60 ₺\nŞalgam | 70 ₺\nKola | 70 ₺', accent: '#b91c1c', color: '#ffffff', bg: '#111111' },
    fields: [{ key: 'title', label: 'Başlık', type: 'text' }, { key: 'columns', label: 'Sütun', type: 'number', min: 1, max: 4 }, { key: 'items', label: 'Ürünler', type: 'textarea', rows: 10, hint: '# ile bölüm başlığı. Her satır: Ürün | Fiyat | Açıklama' }, ACCENT, ...COLOR, SCALE] },
  { kind: 'table', label: 'Tablo', cat: 'Panolar', icon: 'Table', w: 0.6, ar: 1.5, props: { title: 'Ders Programı', header: true, rows: 'Saat | Ders | Salon\n09:00 | Pilates | A\n11:00 | Yoga | B\n18:00 | Spinning | A', accent: '#f97316', color: '#ffffff', bg: '#18181b' },
    fields: [{ key: 'title', label: 'Başlık', type: 'text' }, { key: 'header', label: 'İlk satır başlık', type: 'check' }, { key: 'rows', label: 'Satırlar', type: 'textarea', rows: 8, hint: 'Hücreleri | ile ayırın' }, ACCENT, ...COLOR, SCALE] },
  { kind: 'hours', label: 'Çalışma Saatleri', cat: 'Panolar', icon: 'Store', w: 0.42, ar: 0.95, props: { title: 'Çalışma Saatleri', rows: 'Pazartesi | 09:00 – 22:00\nSalı | 09:00 – 22:00\nÇarşamba | 09:00 – 22:00\nPerşembe | 09:00 – 22:00\nCuma | 09:00 – 23:00\nCumartesi | 10:00 – 23:00\nPazar | Kapalı', accent: '#f97316', color: '#ffffff', bg: '#18181b' },
    fields: [{ key: 'title', label: 'Başlık', type: 'text' }, { key: 'rows', label: 'Günler', type: 'textarea', rows: 8, hint: 'Gün | Saatler — bugün kendiliğinden vurgulanır' }, ACCENT, ...COLOR, SCALE] },
  { kind: 'contact', label: 'İletişim', cat: 'Panolar', icon: 'Contact', w: 0.45, ar: 1.4, props: { title: 'Bize Ulaşın', phone: '0 (212) 000 00 00', email: '', web: 'www.ornek.com', address: '', instagram: '@isletmeniz', color: '#ffffff', bg: '#18181b' },
    fields: [{ key: 'title', label: 'Başlık', type: 'text' }, { key: 'phone', label: 'Telefon', type: 'text' }, { key: 'email', label: 'E-posta', type: 'text' }, { key: 'web', label: 'Web', type: 'text' }, { key: 'address', label: 'Adres', type: 'text' }, { key: 'instagram', label: 'Instagram', type: 'text' }, ...COLOR, SCALE] },
  { kind: 'qr', label: 'QR Kod', cat: 'Bağlantı', icon: 'QrCode', w: 0.2, ar: 0.85, props: { url: 'https://example.com', label: 'Okutun', color: '#ffffff', bg: '' },
    fields: [{ key: 'url', label: 'Bağlantı / metin', type: 'text', hint: 'WiFi için: WIFI:T:WPA;S:AgAdi;P:sifre;;' }, { key: 'label', label: 'Alt yazı', type: 'text' }, ...COLOR, SCALE] },
  { kind: 'icon', label: 'Simge', cat: 'Dekor', icon: 'Smile', w: 0.12, ar: 1, props: { icon: '⭐', color: '#ffffff', bg: '' },
    fields: [{ key: 'icon', label: 'Simge', type: 'emoji' }, { key: 'bg', label: 'Arka plan', type: 'color', clearable: true }, SCALE] },
  { kind: 'gradient', label: 'Renk Geçişi', cat: 'Dekor', icon: 'Blend', w: 1, ar: 0, props: { from: '#f97316', to: '#7c3aed', angle: 135, radial: false, animated: false },
    fields: [{ key: 'from', label: 'Başlangıç', type: 'color' }, { key: 'to', label: 'Bitiş', type: 'color' }, { key: 'angle', label: 'Açı', type: 'range', min: 0, max: 360, step: 5, def: 135 }, { key: 'radial', label: 'Dairesel', type: 'check' }, { key: 'animated', label: 'Hareketli', type: 'check' }] },
  { kind: 'pattern', label: 'Desen', cat: 'Dekor', icon: 'Grid3x3', w: 1, ar: 0, props: { pattern: 'dots', fg: '#3f3f46', bg: '#18181b', size: 40 },
    fields: [{ key: 'pattern', label: 'Desen', type: 'select', options: [['dots', 'Noktalar'], ['stripes', 'Çizgiler'], ['grid', 'Izgara'], ['checker', 'Dama']] }, { key: 'fg', label: 'Desen rengi', type: 'color' }, { key: 'bg', label: 'Arka plan', type: 'color' }, { key: 'size', label: 'Boyut', type: 'range', min: 10, max: 200, step: 2, def: 40 }] },
];
export const widgetDef = (kind) => WIDGETS.find((w) => w.kind === kind);

export const SHAPES = [['rect', 'Dikdörtgen'], ['ellipse', 'Elips'], ['triangle', 'Üçgen'], ['diamond', 'Eşkenar'], ['star', 'Yıldız'], ['arrow', 'Ok']];
export const EMOJIS = ['⭐', '🔥', '❤️', '✅', '🎉', '📢', '☕', '🍽️', '🍔', '🍕', '🥗', '🍰', '🛒', '🏷️', '💳', '📍', '📞', '📶', '⏰', '🎁', '👋', '➡️', '⚠️', '🆕'];
export const FONTS = [['', 'Varsayılan'], ['Georgia, "Times New Roman", serif', 'Serif'], ['"Courier New", monospace', 'Eş aralıklı'], ['Impact, "Arial Narrow Bold", sans-serif', 'Kalın başlık'], ['"Brush Script MT", cursive', 'El yazısı']];

export const ANIM_IN = [['none', 'Yok'], ['fade', 'Belirme'], ['from-bottom', 'Alttan Kayma'], ['from-top', 'Üstten Kayma'], ['from-right', 'Sağdan Kayma'], ['from-left', 'Soldan Kayma']];
export const ANIM_OUT = [['none', 'Yok'], ['fade', 'Kaybolma'], ['to-bottom', 'Aşağı Kayma'], ['to-top', 'Yukarı Kayma'], ['to-right', 'Sağa Kayma'], ['to-left', 'Sola Kayma']];
export const TRANSITIONS = [['none', 'Yok'], ['fade', 'Solma'], ['slide-left', 'Sola Kaydırma'], ['slide-right', 'Sağa Kaydırma'], ['slide-up', 'Yukarı Kaydırma'], ['slide-down', 'Aşağı Kaydırma']];

/* ---- Klip üretimi ---- */
export function makeClip(type, props, rect, name, extra) {
  return { id: uid(), type, name: name || TYPE_LABEL[type], start: 0, duration: 10, x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.w), h: Math.round(rect.h), opacity: 1, radius: 0, rotation: 0, props: props || {}, ...extra };
}
export const fullRect = (d) => ({ x: 0, y: 0, w: d.width, h: d.height });

export function widgetClip(def, data) {
  const W = data.width, H = data.height;
  // Dikey ekranda genişlik dar olduğundan widget'lar orantılı olarak daha geniş başlar
  let w = W * (H > W ? Math.min(1, def.w * 1.8) : def.w), h = def.ar ? w / def.ar : H;
  if (h > H * 0.9 && def.ar) { h = H * 0.9; w = h * def.ar; }
  if (w > W) { w = W; h = def.ar ? w / def.ar : H; }
  const rect = { x: (W - w) / 2, y: def.bottom ? H - h : (H - h) / 2, w, h };
  const props = { kind: def.kind, ...def.props };
  if (def.kind === 'countdown') props.target = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 16);
  return makeClip('widget', props, rect, def.label);
}

/* ---- Şablonlar: [tür, [x,y,w,h oran], props, ad] ---- */
const img = (r, n = 'Görsel') => ['image', r, { src: '', fit: 'cover' }, n];
const txt = (r, text, size, o = {}) => ['text', r, { text, size, color: '#111111', weight: 700, align: 'left', valign: 'middle', padding: 0, ...o }, 'Yazı'];
const box = (r, fill) => ['shape', r, { shape: 'rect', fill }, 'Şekil'];
const wid = (kind, r, over = {}) => ['widget', r, { kind, ...widgetDef(kind).props, ...over }, widgetDef(kind).label];
const MENU_ITEMS = '# Sıcak İçecekler\nEspresso | 80 ₺\nLatte | 110 ₺\nÇay | 40 ₺\n# Atıştırmalıklar\nKruvasan | 95 ₺\nCheesecake | 140 ₺\nSimit | 30 ₺';

export const TEMPLATES = [
  { id: 'two', cat: 'Yerleşimler', label: 'İki Görsel', L: [img([0, 0, 0.5, 1]), img([0.5, 0, 0.5, 1])], P: [img([0, 0, 1, 0.5]), img([0, 0.5, 1, 0.5])] },
  { id: 'three', cat: 'Yerleşimler', label: 'Üç Görsel', L: [img([0, 0, 1 / 3, 1]), img([1 / 3, 0, 1 / 3, 1]), img([2 / 3, 0, 1 / 3, 1])], P: [img([0, 0, 1, 1 / 3]), img([0, 1 / 3, 1, 1 / 3]), img([0, 2 / 3, 1, 1 / 3])] },
  { id: 'four', cat: 'Yerleşimler', label: 'Dört Görsel', L: [img([0, 0, 0.5, 0.5]), img([0.5, 0, 0.5, 0.5]), img([0, 0.5, 0.5, 0.5]), img([0.5, 0.5, 0.5, 0.5])] },
  { id: 'bigtwo', cat: 'Yerleşimler', label: 'Büyük ve İki Küçük', L: [img([0, 0, 0.66, 1]), img([0.66, 0, 0.34, 0.5]), img([0.66, 0.5, 0.34, 0.5])], P: [img([0, 0, 1, 0.62]), img([0, 0.62, 0.5, 0.38]), img([0.5, 0.62, 0.5, 0.38])] },
  { id: 'imgtext', cat: 'Yerleşimler', label: 'Görsel ve Yazı', L: [box([0, 0, 1, 1], '#f5f1e8'), img([0, 0, 0.58, 1]), txt([0.62, 0.3, 0.34, 0.2], 'Yeni Sezon Burada', 0.06), txt([0.62, 0.5, 0.34, 0.2], 'Kısa bir açıklama metni buraya gelir.', 0.028, { weight: 400, color: '#52525b', valign: 'top' })],
    P: [box([0, 0, 1, 1], '#f5f1e8'), img([0, 0, 1, 0.6]), txt([0.07, 0.64, 0.86, 0.12], 'Yeni Sezon Burada', 0.075), txt([0.07, 0.76, 0.86, 0.14], 'Kısa bir açıklama metni buraya gelir.', 0.04, { weight: 400, color: '#52525b', valign: 'top' })] },
  { id: 'caption', cat: 'Yerleşimler', label: 'Alt Yazılı Görsel', L: [img([0, 0, 1, 1]), box([0, 0.82, 1, 0.18], '#111111'), txt([0.04, 0.82, 0.92, 0.18], 'Bugüne özel fırsatlar', 0.055, { color: '#ffffff' })] },
  { id: 'menuimg', cat: 'Menüler', label: 'Menü ve Görsel', L: [box([0, 0, 1, 1], '#0f3d33'), img([0.52, 0, 0.48, 1]), wid('menu', [0.02, 0.04, 0.48, 0.92], { title: 'Kahve Dükkânı', columns: 1, items: MENU_ITEMS, bg: '', accent: '#f59e0b', accentText: '#0f3d33' })],
    P: [box([0, 0, 1, 1], '#0f3d33'), img([0, 0, 1, 0.38]), wid('menu', [0.04, 0.4, 0.92, 0.58], { title: 'Kahve Dükkânı', columns: 1, items: MENU_ITEMS, bg: '', accent: '#f59e0b', accentText: '#0f3d33' })] },
  { id: 'menuboard', cat: 'Menüler', label: 'Menü Panosu', L: [wid('menu', [0, 0, 1, 1], { title: 'Menü', columns: 3, items: MENU_ITEMS + '\n# Soğuk İçecekler\nLimonata | 90 ₺\nBuzlu Latte | 130 ₺\nSoda | 40 ₺', bg: '#2a1b2e', accent: '#f9a8d4', accentText: '#2a1b2e' })],
    P: [wid('menu', [0, 0, 1, 1], { title: 'Menü', columns: 1, items: MENU_ITEMS + '\n# Soğuk İçecekler\nLimonata | 90 ₺\nBuzlu Latte | 130 ₺\nSoda | 40 ₺', bg: '#2a1b2e', accent: '#f9a8d4', accentText: '#2a1b2e' })] },
  { id: 'daily', cat: 'Menüler', label: 'Günün Menüsü', L: [box([0, 0, 1, 1], '#a63a1f'), img([0, 0, 0.5, 1]), txt([0.54, 0.1, 0.42, 0.16], 'Günün Menüsü', 0.07, { color: '#fde68a' }), txt([0.54, 0.28, 0.42, 0.4], 'Mercimek çorbası\nIzgara köfte, pilav\nMevsim salata\nSütlaç', 0.036, { color: '#ffffff', weight: 500, valign: 'top', lineHeight: 1.6 }), txt([0.54, 0.72, 0.42, 0.18], '₺249', 0.11, { color: '#fde68a', weight: 800 })],
    P: [box([0, 0, 1, 1], '#a63a1f'), img([0, 0, 1, 0.42]), txt([0.08, 0.45, 0.84, 0.1], 'Günün Menüsü', 0.085, { color: '#fde68a' }), txt([0.08, 0.56, 0.84, 0.25], 'Mercimek çorbası\nIzgara köfte, pilav\nMevsim salata\nSütlaç', 0.045, { color: '#ffffff', weight: 500, valign: 'top', lineHeight: 1.6 }), txt([0.08, 0.83, 0.84, 0.12], '₺249', 0.13, { color: '#fde68a', weight: 800 })] },
  { id: 'welcome', cat: 'Bilgi Ekranları', label: 'Karşılama', L: [wid('gradient', [0, 0, 1, 1], { from: '#0f172a', to: '#334155' }), txt([0.06, 0.22, 0.58, 0.3], 'Hoş Geldiniz', 0.08, { color: '#ffffff' }), wid('clock', [0.66, 0.08, 0.3, 0.28]), wid('weather', [0.06, 0.6, 0.55, 0.26], { bg: 'rgba(255,255,255,0.08)' }), wid('ticker', [0, 0.92, 1, 0.08], { bg: '#f97316' })],
    P: [wid('gradient', [0, 0, 1, 1], { from: '#0f172a', to: '#334155' }), wid('clock', [0.1, 0.06, 0.8, 0.18]), txt([0.06, 0.3, 0.88, 0.2], 'Hoş Geldiniz', 0.13, { color: '#ffffff', align: 'center' }), wid('weather', [0.06, 0.56, 0.88, 0.16], { bg: 'rgba(255,255,255,0.08)', forecast: false }), wid('ticker', [0, 0.95, 1, 0.05], { bg: '#f97316' })] },
  { id: 'notice', cat: 'Bilgi Ekranları', label: 'Duyuru', L: [box([0, 0, 1, 1], '#111111'), wid('announcement', [0.1, 0.18, 0.8, 0.64], { center: true })] },
  { id: 'hoursqr', cat: 'Bilgi Ekranları', label: 'Saatler ve QR', L: [box([0, 0, 1, 1], '#18181b'), wid('hours', [0.05, 0.08, 0.5, 0.84], { bg: '' }), wid('qr', [0.64, 0.14, 0.28, 0.55]), wid('contact', [0.6, 0.7, 0.36, 0.26], { title: '', bg: '', email: '', address: '' })],
    P: [box([0, 0, 1, 1], '#18181b'), wid('hours', [0.06, 0.04, 0.88, 0.5], { bg: '' }), wid('qr', [0.25, 0.57, 0.5, 0.3]), wid('contact', [0.1, 0.87, 0.8, 0.12], { title: '', bg: '', email: '', address: '', web: '' })] },
];

// Şablonu sahne boyutuna göre kliplere çevirir (yazı boyutları kısa kenara oranlıdır)
export function templateClips(tpl, data) {
  const portrait = data.height > data.width, W = data.width, H = data.height;
  const items = (portrait && tpl.P) || tpl.L;
  return items.map(([type, r, props, name]) => {
    const p = { ...props };
    if (type === 'text') p.size = Math.round(p.size * (portrait ? W * 1.0 : W));
    return makeClip(type, p, { x: r[0] * W, y: r[1] * H, w: r[2] * W, h: r[3] * H }, name);
  });
}
