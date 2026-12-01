# Konferans Bildiri Gönderim Sistemi

**BMB315 – Web Programlama dönem ödevi**

| | |
|---|---|
| Öğrenci | Beyza Doğu |
| Öğrenci No | 1240606046 |
| Konu | Konferans Bildiri Gönderim Sistemi |
| Ana varlıklar | Yazar, Bildiri, Hakem, Değerlendirme |
| Ek özellik (atanan) | Socket.io ile canlı bildirim (yeni kayıt / durum değişikliği anlık gösterilsin) |

## Bu teslimin kapsamı

Bu depo, ödevin **1. gereksinimi olan ön yüz aşamasını** içerir: semantik HTML5 ile hazırlanmış, duyarlı (responsive) tasarımlı ve en az 4 ekranlı React arayüzü.

Ödevin diğer bölümleri sonraki haftalarda aynı depoya eklenecektir:

- [ ] ASP.NET Core Web API ve REST uç noktaları
- [ ] EF Core + PostgreSQL / SQL Server veritabanı (şema / migration dosyaları)
- [ ] Kimlik doğrulama (JWT) ve güvenlik
- [ ] Testler
- [ ] Ek özellik: Socket.io ile canlı bildirim

> Şu an arayüz, `src/data/mockData.js` içindeki **örnek verilerle** çalışır. Veriler tarayıcıda (`localStorage`) tutulur; yeni eklenen veya düzenlenen bildiriler sayfa yenilense de korunur. Backend hazır olunca `src/store.js` ve `src/auth.js` dosyaları API çağrılarıyla değiştirilecektir.

## Kullanılan teknolojiler

- **React 19** (işlevsel bileşenler, hook'lar)
- **Vite 7** (geliştirme sunucusu ve derleme)
- **Semantik HTML5 + saf CSS** (CSS değişkenleri, Grid/Flexbox, medya sorguları; CSS framework kullanılmadı)
- **Hash tabanlı küçük yönlendirici** (`src/router.js`): ek bağımlılık gerektirmez
- **Git** ile sürüm kontrolü

## Kurulum ve çalıştırma

Gereksinimler: **Node.js 20.19 veya üzeri** (ya da 22.12+) ve npm.

```bash
# 1. Bağımlılıkları yükle
npm install

# 2. Geliştirme sunucusunu başlat
npm run dev
```

Tarayıcıda <http://localhost:5173> adresini açın.

Üretim derlemesi almak için:

```bash
npm run build      # çıktı: dist/ (depoya alınmaz)
npm run preview    # derlemeyi yerelde önizle
```

## Örnek kullanıcı bilgileri

| Rol | E-posta | Şifre | Yapabilecekleri |
|---|---|---|---|
| Yazar | `yazar@ornek.com` | `Yazar123!` | Bildirileri görür, yeni bildiri ekler, bildiri düzenler |
| Hakem | `hakem@ornek.com` | `Hakem123!` | Bildirileri ve değerlendirmeleri görüntüler (ekleme/düzenleme yok) |

Giriş ekranındaki **"Bilgileri doldur"** düğmeleri bu hesapları otomatik girer. Bu hesaplar yalnızca ön yüz demosu içindir; gerçek kimlik doğrulama backend aşamasında eklenecektir.

## Ekranlar

| Ekran | Adres | Açıklama |
|---|---|---|
| 1. Giriş | `#/giris` | E-posta/şifre formu, şifre göster-gizle, hata mesajları |
| 2. Bildiri listesi | `#/bildiriler` | Özet kartları, arama, durum ve konu filtresi, tablo |
| 3. Bildiri detayı | `#/bildiriler/:id` | Özet, anahtar kelimeler, yazarlar, hakem değerlendirmeleri, durum özeti |
| 4. Ekleme / düzenleme | `#/bildiriler/yeni`, `#/bildiriler/:id/duzenle` | Doğrulamalı form, dinamik yazar satırları, PDF seçimi |

### Ekran görüntüleri

**Giriş**

![Giriş ekranı](docs/ekran-goruntuleri/01-giris.png)

**Bildiri listesi**

![Bildiri listesi](docs/ekran-goruntuleri/02-bildiri-listesi.png)

**Bildiri detayı**

![Bildiri detayı](docs/ekran-goruntuleri/03-bildiri-detay.png)

**Bildiri ekleme formu**

![Bildiri formu](docs/ekran-goruntuleri/04-bildiri-formu.png)

**Mobil görünüm (liste, kart düzeni)**

![Mobil liste](docs/ekran-goruntuleri/05-mobil-liste.png)

## Tasarım kararları

**Semantik HTML5 ve erişilebilirlik**

- `header`, `nav`, `main`, `article`, `section`, `aside`, `footer`, `time`, `dl` gibi anlamlı elemanlar kullanıldı.
- Her form alanı `label` ile bağlıdır; ipucu ve hata mesajları `aria-describedby` ile ilişkilendirilmiştir.
- Form hataları bir **hata özetinde** toplanır, özet odak alır ve her madde ilgili alana odaklanır.
- "İçeriğe geç" bağlantısı, görünür odak halkası, sekme başlıklarının ekrana göre güncellenmesi ve ekran değişince odağın ana alana taşınması.
- Durum bilgisi yalnızca renkle değil, metin ve işaretle de verilir.

**Duyarlı tasarım**

- Mobil öncelikli düşünülerek üç kırılma noktası kullanıldı: 64rem, 48rem ve 30rem.
- 48rem altında liste tablosu, etiketli **kart görünümüne** dönüşür.
- Detay sayfasındaki yan kart tablet ve altında içeriğin üstüne alınır.

**Yönlendirme ve yetki**

- Giriş yapmamış kullanıcı tüm adresler için giriş ekranına yönlendirilir.
- Hakem rolü, ekleme ve düzenleme adreslerine girerse listeye yönlendirilir.

## Proje yapısı

```text
.
├── index.html
├── package.json
├── vite.config.js
├── docs/ekran-goruntuleri/      # README görselleri
└── src/
    ├── main.jsx                 # giriş noktası
    ├── App.jsx                  # yönlendirme kuralları ve ekran seçimi
    ├── router.js                # hash tabanlı yönlendirici
    ├── auth.js                  # sahte oturum (backend gelince değişecek)
    ├── store.js                 # yerel bildiri deposu (backend gelince değişecek)
    ├── config.js                # konferans bilgileri
    ├── utils.js
    ├── usePageTitle.js
    ├── data/mockData.js         # örnek veriler
    ├── components/              # Layout, Field, StatusBadge
    ├── pages/                   # LoginPage, PaperListPage, PaperDetailPage, PaperFormPage
    └── styles/                  # base, layout, components, login, list, detail, form, responsive
```

## Yapay zekâ aracı kullanımı

Bu projenin ön yüz aşamasının kodu (React bileşenleri, CSS, örnek veri ve bu README) **Claude (Anthropic)** yapay zekâ asistanı yardımıyla hazırlanmıştır. Asistan, tarayıcıda otomatik bir test akışı çalıştırarak ekranların açıldığını, filtrelerin, form doğrulamalarının ve rol yönlendirmelerinin çalıştığını ve mobil görünümde yatay taşma olmadığını denetlemiştir. Ekran görüntüleri bu çalışan arayüzden alınmıştır.

Ödevin sonraki bölümlerinde (backend, veritabanı, kimlik doğrulama, Socket.io, testler) yapay zekâ aracı kullanılırsa bu bölüm güncellenecektir.
