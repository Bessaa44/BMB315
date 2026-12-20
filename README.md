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

Ön yüz (React) + **ASP.NET Core Web API** + **PostgreSQL** veritabanı çalışır halde birbirine bağlıdır.

- [x] Ön yüz: 4 ekran, duyarlı tasarım (React)
- [x] REST API: 13 uç nokta, doğru durum kodları (200, 201, 204, 400, 401, 403, 404, 409)
- [x] Veritabanı: 5 tablo, yabancı anahtarlar, şema betiği (`database/schema.sql`)
- [x] Kimlik doğrulama: kayıt/giriş, bcrypt, JWT, 3 rol (yazar / hakem / yonetici)
- [ ] Testler
- [ ] Ek özellik: Socket.io ile canlı bildirim

## Kullanılan teknolojiler

- **React 19** (işlevsel bileşenler, hook'lar)
- **Vite 7** (geliştirme sunucusu ve derleme)
- **Semantik HTML5 + saf CSS** (CSS değişkenleri, Grid/Flexbox, medya sorguları; CSS framework kullanılmadı)
- **Hash tabanlı küçük yönlendirici** (`src/router.js`): ek bağımlılık gerektirmez
- **ASP.NET Core 8 Web API** + **Entity Framework Core 8** (Npgsql, snake_case adlandırma)
- **PostgreSQL 16** (Docker ile)
- **JWT** (Bearer) + **BCrypt.Net** ile şifre hash'leme
- **Swagger UI** (geliştirme ortamında API denemek için)
- **Git** ile sürüm kontrolü

## Kurulum ve çalıştırma

Gereksinimler: **.NET 8 SDK**, **Node.js 20.19+** ve npm, **Docker** (veya yerel PostgreSQL).

```bash
# 1. Veritabanını başlat (şema ilk açılışta database/schema.sql ile oluşur)
docker compose up -d
#    Docker kullanmıyorsanız: createdb konferans && psql -d konferans -f database/schema.sql

# 2. API ayar dosyasını oluştur (git'e alınmaz) ve gerekirse bağlantı bilgisini düzenle
cp backend/KonferansApi/appsettings.Development.json.example backend/KonferansApi/appsettings.Development.json

# 3. API'yi çalıştır -> http://localhost:5080 (Swagger: http://localhost:5080/swagger)
cd backend/KonferansApi
dotnet run
# İlk çalıştırmada (Development) örnek kullanıcılar ve bildiriler otomatik eklenir.

# 4. Başka bir terminalde ön yüzü çalıştır -> http://localhost:5173
npm install
npm run dev
```

Ön yüz, `/api` isteklerini Vite proxy'si ile `http://localhost:5080` adresine yönlendirir (`vite.config.js`).

> Veritabanı şifresi (`docker-compose.yml`) ve JWT anahtarı yalnızca **geliştirme** içindir. Gerçek ortamda ortam değişkenleri ile verilmelidir (`ConnectionStrings__Default`, `Jwt__Key`).

Üretim derlemesi: `npm run build` (çıktı `dist/`, depoya alınmaz).

## Örnek kullanıcı bilgileri

| Rol | E-posta | Şifre | Yapabilecekleri |
|---|---|---|---|
| Yazar | `yazar@ornek.com` | `Yazar123!` | Yalnızca kendi bildirilerini görür; bildiri ekler, düzenler (gönderildi / revizyon aşamasında), siler (yalnızca gönderildi aşamasında) |
| Hakem | `hakem@ornek.com` | `Hakem123!` | Kendisine atanan bildirileri görür ve değerlendirme gönderir |
| Yönetici | `yonetici@ornek.com` | `Yonetici123!` | Tüm bildirileri görür; durum değiştirir, hakem atar/kaldırır, bildiri düzenler/siler |

Diğer örnek hesaplar (diğer yazarlar `Yazar123!`, diğer hakemler `Hakem123!` şifresiyle): `can.ozturk@ornek.com`, `selin.celik@ornek.com`, `deniz.aksoy@ornek.com`, `kerem.polat@ornek.com`, `gizem.tunc@ornek.com`, `elif.demir@ornek.com`, `can.aydin@ornek.com`, `zeynep.arslan@ornek.com`.

Giriş ekranındaki **"Bilgileri doldur"** düğmeleri demo hesapları otomatik girer. Yazar, hakem değerlendirmelerini karar verilene kadar (Kabul / Revizyon / Ret) göremez.

## REST API

Tüm uçlar `/api` altındadır; giriş ve kayıt dışındakiler `Authorization: Bearer <token>` ister. Hata gövdesi: `{ "mesaj": "...", "hatalar": { "alan": "..." } }`.

| Metot | Adres | Rol | Başarılı | Hata kodları |
|---|---|---|---|---|
| POST | `/api/auth/register` | herkes | 201 | 400, 409 |
| POST | `/api/auth/login` | herkes | 200 | 400, 401 |
| GET | `/api/auth/me` | giriş yapmış | 200 | 401 |
| GET | `/api/papers?arama=&durum=&konu=&sayfa=&boyut=` | giriş yapmış (rolüne göre kapsam) | 200 | 400, 401 |
| GET | `/api/papers/{id}` | görmeye yetkili | 200 | 401, 403, 404 |
| POST | `/api/papers` | yazar | 201 | 400, 401, 403 |
| PUT | `/api/papers/{id}` | sahibi yazar / yönetici | 200 | 400, 401, 403, 404, 409 |
| DELETE | `/api/papers/{id}` | sahibi yazar / yönetici | 204 | 401, 403, 404, 409 |
| PATCH | `/api/papers/{id}/status` | yönetici | 200 | 400, 401, 403, 404 |
| POST | `/api/papers/{id}/reviewers` | yönetici | 201 | 400, 401, 403, 404, 409 |
| DELETE | `/api/papers/{id}/reviewers/{hakemId}` | yönetici | 204 | 401, 403, 404, 409 |
| POST | `/api/papers/{id}/reviews` | atanmış hakem | 201 | 400, 401, 403, 404, 409 |
| GET | `/api/users?rol=hakem` | yönetici | 200 | 401, 403 |

Liste yanıtı: `{ items, toplam, sayfa, boyut, toplamSayfa, durumSayilari }`.

## Veritabanı

Şema: [`database/schema.sql`](database/schema.sql) (PostgreSQL). EF Core modeli bu şemayla birebir eşleşir (`backend/KonferansApi/Data/AppDbContext.cs`).

```text
users ─────────────┬──< papers.submitted_by_id           (bildiriyi gönderen hesap)
  id               ├──< paper_reviewers.reviewer_id      (hakem ataması, bildiri <-> hakem çoktan çoğa)
                   └──< reviews.reviewer_id              (değerlendirmeyi yazan hakem)
papers ────────────┬──< paper_authors.paper_id           (bildirinin yazarları)
  id               ├──< paper_reviewers.paper_id
                   └──< reviews.paper_id
```

Tablolar: `users`, `papers`, `paper_authors`, `paper_reviewers`, `reviews`. Bildiri silinince yazarlar, atamalar ve değerlendirmeler `ON DELETE CASCADE` ile silinir; bir hakem aynı bildiriyi yalnızca bir kez değerlendirebilir (`UNIQUE (paper_id, reviewer_id)`).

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
├── vite.config.js               # /api proxy ayarı
├── docker-compose.yml           # PostgreSQL (geliştirme)
├── database/schema.sql          # veritabanı şema betiği
├── backend/KonferansApi/        # ASP.NET Core Web API
│   ├── Controllers/             # Auth, Papers, Users
│   ├── Data/                    # AppDbContext, DbSeeder, seed-papers.json
│   ├── Models/ Dtos/ Services/  # varlıklar, istek/yanıt modelleri, JWT servisi
│   └── Program.cs
├── docs/ekran-goruntuleri/      # README görselleri
└── src/
    ├── main.jsx                 # giriş noktası
    ├── App.jsx                  # yönlendirme kuralları ve ekran seçimi
    ├── router.js                # hash tabanlı yönlendirici
    ├── api.js                   # fetch sarmalayıcısı (JWT, hata yönetimi)
    ├── auth.js                  # giriş/çıkış ve oturum
    ├── store.js                 # bildiri API çağrıları
    ├── constants.js             # konu, durum, demo hesap sabitleri
    ├── useLoad.js               # veri yükleme hook'u
    ├── config.js                # konferans bilgileri
    ├── utils.js
    ├── usePageTitle.js
    ├── components/              # Layout, Field, StatusBadge
    ├── pages/                   # LoginPage, PaperListPage, PaperDetailPage, PaperFormPage
    └── styles/                  # base, layout, components, login, list, detail, form, responsive
```

## Yapay zekâ aracı kullanımı

Bu projenin ön yüz aşamasının kodu (React bileşenleri, CSS, örnek veri ve bu README) **Claude (Anthropic)** yapay zekâ asistanı yardımıyla hazırlanmıştır. Asistan, tarayıcıda otomatik bir test akışı çalıştırarak ekranların açıldığını, filtrelerin, form doğrulamalarının ve rol yönlendirmelerinin çalıştığını ve mobil görünümde yatay taşma olmadığını denetlemiştir. Ekran görüntüleri bu çalışan arayüzden alınmıştır.

Backend (ASP.NET Core API, EF Core modeli, SQL şeması), ön yüzün API'ye bağlanması ve bu README'nin güncellenen bölümleri de **Claude (Anthropic)** yardımıyla yazılmıştır. Üretilen kod bu ortamda .NET SDK bulunmadığı için derlenip çalıştırılamamıştır; ön yüz paketlenerek sözdizimi denetlenmiştir. Testler ve Socket.io canlı bildirim bölümleri eklendiğinde bu bölüm güncellenecektir.

## Teslim Kontrolu
- Commit >= 20
