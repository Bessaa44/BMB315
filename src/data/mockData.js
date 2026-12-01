// ============================================================
// ÖRNEK (MOCK) VERİ
// Backend (ASP.NET Core API) hazır olana kadar ön yüz bu verilerle çalışır.
// API entegrasyonu aşamasında bu dosyanın yerini HTTP istekleri alacak.
// ============================================================

export const DEMO_USERS = [
  { id: 1, ad: 'Ayşe Yılmaz', eposta: 'yazar@ornek.com', sifre: 'Yazar123!', rol: 'yazar' },
  { id: 2, ad: 'Prof. Dr. Mehmet Kaya', eposta: 'hakem@ornek.com', sifre: 'Hakem123!', rol: 'hakem' },
];

export const TRACKS = [
  'Yapay Zekâ',
  'Yazılım Mühendisliği',
  'Siber Güvenlik',
  'Veri Bilimi',
  'Ağlar ve Dağıtık Sistemler',
  'İnsan-Bilgisayar Etkileşimi',
];

export const STATUSES = ['Gönderildi', 'İncelemede', 'Revizyon İstendi', 'Kabul Edildi', 'Reddedildi'];

export const SEED_PAPERS = [
  {
    id: 1,
    baslik: 'Türkçe Metinlerde Duygu Analizi için Hafif Transformer Modelleri',
    ozet:
      'Bu çalışmada Türkçe yorum verileri üzerinde duygu analizi yapan, parametre sayısı azaltılmış transformer tabanlı modeller karşılaştırılmıştır. Damıtma ve nicemleme teknikleriyle model boyutu yarıya indirilirken doğruluktaki kayıp yüzde iki ile sınırlı kalmıştır.',
    anahtarKelimeler: ['duygu analizi', 'transformer', 'model damıtma', 'Türkçe NLP'],
    konu: 'Yapay Zekâ',
    durum: 'Kabul Edildi',
    gonderimTarihi: '2026-09-14T09:30:00.000Z',
    dosyaAdi: 'duygu-analizi-hafif-modeller.pdf',
    yazarlar: [
      { ad: 'Ayşe Yılmaz', eposta: 'yazar@ornek.com', kurum: 'Ege Üniversitesi' },
      { ad: 'Burak Şahin', eposta: 'burak.sahin@ornek.com', kurum: 'Ege Üniversitesi' },
    ],
    hakemler: ['Prof. Dr. Mehmet Kaya', 'Doç. Dr. Elif Demir'],
    degerlendirmeler: [
      {
        id: 1,
        hakem: 'Prof. Dr. Mehmet Kaya',
        puan: 8,
        oneri: 'Kabul',
        yorum: 'Yöntem net anlatılmış ve deneyler tekrarlanabilir. Sonuç bölümüne hata analizi eklenmesi faydalı olur.',
        tarih: '2026-10-02T12:00:00.000Z',
      },
      {
        id: 2,
        hakem: 'Doç. Dr. Elif Demir',
        puan: 9,
        oneri: 'Kabul',
        yorum: 'Türkçe için hafif modellere odaklanması özgün. Karşılaştırma tabloları çok açıklayıcı.',
        tarih: '2026-10-05T08:15:00.000Z',
      },
    ],
  },
  {
    id: 2,
    baslik: 'Mikroservis Mimarilerinde Dağıtık İzleme Yaklaşımlarının Karşılaştırılması',
    ozet:
      'Mikroservis tabanlı sistemlerde istek akışını izlemek için kullanılan açık kaynak dağıtık izleme araçları, gecikme yükü ve veri toplama maliyeti açısından incelenmiştir. Deneyler on iki servisten oluşan örnek bir sipariş uygulaması üzerinde yürütülmüştür.',
    anahtarKelimeler: ['mikroservis', 'dağıtık izleme', 'gözlemlenebilirlik'],
    konu: 'Yazılım Mühendisliği',
    durum: 'İncelemede',
    gonderimTarihi: '2026-10-08T14:10:00.000Z',
    dosyaAdi: 'dagitik-izleme-karsilastirma.pdf',
    yazarlar: [{ ad: 'Can Öztürk', eposta: 'can.ozturk@ornek.com', kurum: 'Dokuz Eylül Üniversitesi' }],
    hakemler: ['Dr. Öğr. Üyesi Can Aydın', 'Prof. Dr. Zeynep Arslan'],
    degerlendirmeler: [
      {
        id: 3,
        hakem: 'Dr. Öğr. Üyesi Can Aydın',
        puan: 7,
        oneri: 'Revizyon',
        yorum: 'Deney ortamı ayrıntılı ancak yük profili tek tip. Farklı trafik desenleriyle tekrar ölçüm önerilir.',
        tarih: '2026-10-28T10:40:00.000Z',
      },
    ],
  },
  {
    id: 3,
    baslik: 'Web Uygulamalarında İçerik Güvenliği Politikası Uygulamalarının Ölçülmesi',
    ozet:
      'Çalışma, yaygın kullanılan web sitelerinde İçerik Güvenliği Politikası (CSP) başlıklarının ne ölçüde ve ne kadar doğru uygulandığını incelemektedir. Elde edilen bulgular, sitelerin büyük bölümünde politikanın etkisiz bırakan gevşek kurallar içerdiğini göstermektedir.',
    anahtarKelimeler: ['CSP', 'web güvenliği', 'XSS', 'ölçüm çalışması'],
    konu: 'Siber Güvenlik',
    durum: 'Revizyon İstendi',
    gonderimTarihi: '2026-10-12T17:45:00.000Z',
    dosyaAdi: 'csp-olcum-calismasi.pdf',
    yazarlar: [
      { ad: 'Selin Çelik', eposta: 'selin.celik@ornek.com', kurum: 'Orta Doğu Teknik Üniversitesi' },
      { ad: 'Emre Koç', eposta: 'emre.koc@ornek.com', kurum: 'Orta Doğu Teknik Üniversitesi' },
    ],
    hakemler: ['Prof. Dr. Zeynep Arslan'],
    degerlendirmeler: [
      {
        id: 4,
        hakem: 'Prof. Dr. Zeynep Arslan',
        puan: 6,
        oneri: 'Revizyon',
        yorum: 'Konu güncel ve değerli. Örnekleme yöntemi açıklanmalı ve etik kullanım notu eklenmeli.',
        tarih: '2026-11-03T09:00:00.000Z',
      },
    ],
  },
  {
    id: 4,
    baslik: 'Öğrenci Başarısının Tahmininde Açıklanabilir Makine Öğrenmesi Yaklaşımı',
    ozet:
      'Üniversite öğrenci bilgi sistemi verileri kullanılarak dönem sonu başarı durumu tahmin edilmiş ve SHAP değerleriyle modelin kararları açıklanmıştır. Önerilen yaklaşım, danışmanların riskli öğrencileri erken dönemde belirlemesine yardımcı olmayı hedefler.',
    anahtarKelimeler: ['açıklanabilir yapay zekâ', 'SHAP', 'eğitim verisi madenciliği'],
    konu: 'Veri Bilimi',
    durum: 'Gönderildi',
    gonderimTarihi: '2026-11-20T11:25:00.000Z',
    dosyaAdi: 'ogrenci-basarisi-aciklanabilir-ml.pdf',
    yazarlar: [{ ad: 'Deniz Aksoy', eposta: 'deniz.aksoy@ornek.com', kurum: 'Hacettepe Üniversitesi' }],
    hakemler: [],
    degerlendirmeler: [],
  },
  {
    id: 5,
    baslik: 'Kenar Bilişimde Enerji Verimli Görev Zamanlama Algoritması',
    ozet:
      'Kenar sunucularında çalışan gecikmeye duyarlı görevler için enerji tüketimini en aza indiren sezgisel bir zamanlama algoritması önerilmiştir. Benzetim sonuçları, algoritmanın temel yöntemlere göre ortalama yüzde on beş daha az enerji harcadığını göstermektedir.',
    anahtarKelimeler: ['kenar bilişim', 'görev zamanlama', 'enerji verimliliği'],
    konu: 'Ağlar ve Dağıtık Sistemler',
    durum: 'Reddedildi',
    gonderimTarihi: '2026-09-29T08:05:00.000Z',
    dosyaAdi: 'kenar-bilisim-zamanlama.pdf',
    yazarlar: [{ ad: 'Kerem Polat', eposta: 'kerem.polat@ornek.com', kurum: 'İstanbul Teknik Üniversitesi' }],
    hakemler: ['Doç. Dr. Elif Demir', 'Dr. Öğr. Üyesi Can Aydın'],
    degerlendirmeler: [
      {
        id: 5,
        hakem: 'Doç. Dr. Elif Demir',
        puan: 4,
        oneri: 'Red',
        yorum: 'Katkı sınırlı ve karşılaştırılan yöntemler güncel değil. Gerçek bir test ortamı sonuçları eksik.',
        tarih: '2026-10-20T13:30:00.000Z',
      },
      {
        id: 6,
        hakem: 'Dr. Öğr. Üyesi Can Aydın',
        puan: 5,
        oneri: 'Red',
        yorum: 'Algoritma açık biçimde tanımlanmamış. Yalnızca benzetim sonuçları iddiayı desteklemeye yetmiyor.',
        tarih: '2026-10-22T16:20:00.000Z',
      },
    ],
  },
  {
    id: 6,
    baslik: 'Erişilebilir Web Arayüzleri için Otomatik Denetim Aracı',
    ozet:
      'WCAG ölçütlerine göre web sayfalarındaki erişilebilirlik sorunlarını otomatik olarak bulan ve geliştiriciye düzeltme önerileri sunan bir tarayıcı eklentisi geliştirilmiştir. Kullanıcı çalışması, aracın manuel denetime göre süreyi belirgin biçimde kısalttığını göstermiştir.',
    anahtarKelimeler: ['erişilebilirlik', 'WCAG', 'kullanılabilirlik', 'tarayıcı eklentisi'],
    konu: 'İnsan-Bilgisayar Etkileşimi',
    durum: 'İncelemede',
    gonderimTarihi: '2026-11-05T10:50:00.000Z',
    dosyaAdi: 'erisilebilirlik-denetim-araci.pdf',
    yazarlar: [
      { ad: 'Ayşe Yılmaz', eposta: 'yazar@ornek.com', kurum: 'Ege Üniversitesi' },
      { ad: 'Mert Güler', eposta: 'mert.guler@ornek.com', kurum: 'Bilkent Üniversitesi' },
    ],
    hakemler: ['Prof. Dr. Mehmet Kaya'],
    degerlendirmeler: [],
  },
  {
    id: 7,
    baslik: 'Büyük Dil Modelleriyle Kod İncelemesi Otomasyonu: Bir Vaka Çalışması',
    ozet:
      'Orta ölçekli bir yazılım ekibinde çekme isteklerinin ilk incelemesini büyük dil modelleriyle destekleyen bir süreç denenmiştir. Dört haftalık vaka çalışmasında önerilerin kabul oranı, yanlış alarm sayısı ve ekip memnuniyeti raporlanmıştır.',
    anahtarKelimeler: ['büyük dil modelleri', 'kod incelemesi', 'yazılım süreçleri'],
    konu: 'Yapay Zekâ',
    durum: 'Gönderildi',
    gonderimTarihi: '2026-11-27T19:00:00.000Z',
    dosyaAdi: 'llm-kod-incelemesi-vaka.pdf',
    yazarlar: [{ ad: 'Gizem Tunç', eposta: 'gizem.tunc@ornek.com', kurum: 'Yıldız Teknik Üniversitesi' }],
    hakemler: [],
    degerlendirmeler: [],
  },
];

export const HAKEMLER = [
  'Prof. Dr. Mehmet Kaya',
  'Doç. Dr. Elif Demir',
  'Dr. Öğr. Üyesi Can Aydın',
  'Prof. Dr. Zeynep Arslan',
];
