import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, ArrowRight } from 'lucide-react';
import { PageHead } from '../Layout.jsx';
import { useAuth } from '../auth.jsx';

export const TUTORIALS = [
  { id: 'pair', title: 'İlk ekranınızı eşleyin', to: '/dashboard/devices', steps: ['Ekrana (Android TV, TV kutusu, tablet) oynatıcı APK\'sını kurun ya da bir bilgisayarda /player adresini açın.', 'Oynatıcı ilk açılışta sunucu adresini sorar; panelin adresini yazın.', 'Ekranda görünen 6 haneli kodu Cihazlar → Cihaz Eşle bölümüne girin veya QR kodu telefonla okutun.'] },
  { id: 'media', title: 'Medya yükleyin', to: '/dashboard/media', steps: ['Medya sayfasına görsel ve videolarınızı sürükleyip bırakın.', 'Video süreleri ve boyutları kendiliğinden algılanır.', 'Dosyaları yeniden adlandırarak ekibinizin kolayca bulmasını sağlayın.'] },
  { id: 'playlist', title: 'Oynatma listesi oluşturun', to: '/dashboard/playlists', steps: ['Oynatma Listeleri → Oynatma Listesi Oluştur ile yatay ya da dikey bir liste açın.', 'Kütüphaneden medyaya tıklayın ya da zaman çizelgesine sürükleyin.', 'Klipleri sürükleyerek sıralayın, kenarlarından tutarak sürelerini değiştirin.', 'Kaydet\'e, ardından Ekrana Gönder\'e basın.'] },
  { id: 'design', title: 'Widget, yazı ve animasyon ekleyin', to: '/dashboard/playlists', steps: ['Düzenleyicide soldaki araçlarla yazı ve şekil çizin; Widget\'lar panelinden saat, hava durumu, kayan yazı, menü, QR kod ekleyin.', 'Her öğe ayrı bir katmanda durur; içeriğin üzerine bindirilir.', 'Bir klibi seçip Animasyonlar\'dan giriş/çıkış, Geçişler\'den iki klip arası geçiş verin.'] },
  { id: 'schedule', title: 'Haftayı planlayın', to: '/dashboard/schedules', steps: ['Zamanlamalar → Profil Oluştur ile bir profil açın.', 'Her kural bir oynatma listesini gün ve saat aralığına bağlar; çakışmada önceliği yüksek olan oynar.', 'Tek günlük kampanyalar için tarih aralığı verin; haftalık plan olduğu gibi kalır.', 'Profili ekranlara gönderin; ekranlar kendi saatine göre geçiş yapar.'] },
  { id: 'manage', title: 'Ekranları uzaktan yönetin', to: '/dashboard/devices', steps: ['Cihazlar sayfasında çevrimiçi durumu ve son görülme zamanını izleyin.', 'Etiketlerle (şube, kat, ekran türü) gruplayın ve bir etikete tek adımda içerik gönderin.', 'Parlaklık ve ekran yönünü panelden değiştirin; Ekranı Gör ile canlı görüntü alın.'] },
];

export default function Tutorials() {
  const { user, savePrefs } = useAuth();
  const done = user.prefs.tutorials || [];
  const tog = (id) => savePrefs({ tutorials: done.includes(id) ? done.filter((x) => x !== id) : [...done, id] });
  return (
    <>
      <PageHead title="Eğitimler" count={`${done.length}/${TUTORIALS.length}`} />
      <div className="prog" style={{ marginBottom: 14 }}><i style={{ width: (done.length / TUTORIALS.length) * 100 + '%' }} /></div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(330px,1fr))' }}>
        {TUTORIALS.map((t, i) => (
          <div className="card" key={t.id}>
            <div className="card-h"><span>{i + 1}. {t.title}</span><button className="link" style={{ color: done.includes(t.id) ? 'var(--ok)' : 'var(--muted)' }} onClick={() => tog(t.id)}>{done.includes(t.id) ? <CheckCircle2 size={17} /> : <Circle size={17} />}</button></div>
            <div className="card-b"><ol style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }} className="muted">{t.steps.map((s, j) => <li key={j} style={{ marginBottom: 4 }}>{s}</li>)}</ol>
              <div className="row" style={{ justifyContent: 'space-between', marginTop: 12 }}><Link className="link" to={t.to}>Sayfaya git <ArrowRight size={13} /></Link><button className="btn sm" onClick={() => tog(t.id)}>{done.includes(t.id) ? 'Tamamlandı' : 'Tamamlandı olarak işaretle'}</button></div></div>
          </div>
        ))}
      </div>
    </>
  );
}
