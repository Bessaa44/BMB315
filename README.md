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
- [x] Kimlik doğrulama: kayıt/giriş ekranları ve uçları, bcrypt, JWT, 3 rol (yazar / hakem / yonetici), rol bazlı yetkilendirme
- [x] Güvenlik: EF Core parametreli sorgular, sunucu tarafı doğrulama, XSS önlemleri, hız sınırı, güvenlik başlıkları, gizli bilgiler `.env` / `appsettings.Development.json` içinde
- [x] Testler: 7 Jest testi (bildirim servisi) ve xUnit testleri (girdi güvenliği, JWT)
- [x] Ek özellik: Socket.io ile canlı bildirim

## Kullanılan teknolojiler

- **React 19** (işlevsel bileşenler, hook'lar)
- **Vite 7** (geliştirme sunucusu ve derleme)
- **Semantik HTML5 + saf CSS** (CSS değişkenleri, Grid/Flexbox, medya sorguları; CSS framework kullanılmadı)
- **Hash tabanlı küçük yönlendirici** (`src/router.js`): ek bağımlılık gerektirmez
- **ASP.NET Core 8 Web API** + **Entity Framework Core 8** (Npgsql, snake_case adlandırma)
- **PostgreSQL 16** (Docker ile)
- **Socket.io 4** (küçük bir Node.js servisi, `realtime/`) ile canlı bildirim
- **Jest** ve **xUnit** ile otomatik test
- **JWT** (Bearer) + **BCrypt.Net** ile şifre hash'leme
- **Swagger UI** (geliştirme ortamında API denemek için)
- **Git** ile sürüm kontrolü

## Kurulum ve çalıştırma

Gereksinimler: **.NET 8 SDK**, **Node.js 22+** ve npm, **Docker** (veya yerel PostgreSQL).

```bash
# 1. Gizli bilgi dosyasını oluştur (git'e alınmaz), veritabanını başlat
#    (şema ilk açılışta database/schema.sql ile oluşur)
cp .env.example .env          # DB_PASSWORD değerini isterseniz değiştirin
docker compose up -d
#    Docker kullanmıyorsanız: createdb konferans && psql -d konferans -f database/schema.sql

# 2. API ayar dosyasını oluştur (git'e alınmaz); bağlantı dizesindeki Password, .env içindeki DB_PASSWORD ile aynı olmalı
cp backend/KonferansApi/appsettings.Development.json.example backend/KonferansApi/appsettings.Development.json

# 3. API'yi çalıştır -> http://localhost:5080 (Swagger: http://localhost:5080/swagger)
cd backend/KonferansApi
dotnet run
# İlk çalıştırmada (Development) örnek kullanıcılar ve bildiriler otomatik eklenir.

# 4. Başka bir terminalde bildirim servisini çalıştır -> http://localhost:3001
#    (.env içindeki JWT_KEY ve REALTIME_SECRET, appsettings.Development.json ile aynı olmalı)
cd realtime
npm install
npm start

# 5. Başka bir terminalde ön yüzü çalıştır -> http://localhost:5173
npm install
npm run dev
```

Ön yüz, `/api` isteklerini Vite proxy'si ile `http://localhost:5080` adresine yönlendirir (`vite.config.js`).

> Gizli bilgiler (veritabanı şifresi, JWT anahtarı) kaynak koda ve depoya yazılmaz: `.env` ve `appsettings.Development.json` `.gitignore` içindedir; depoda yalnızca örnek dosyalar (`.env.example`, `appsettings.Development.json.example`) bulunur. Gerçek ortamda ortam değişkenleri kullanılır (`ConnectionStrings__Default`, `Jwt__Key`). Geliştirme amaçlı JWT anahtarı üretim ortamında uygulamayı başlatmaz.

## Canlı bildirim (Socket.io)

ASP.NET Core API, bir kayıt değiştiğinde olayı `realtime/` servisine `POST /events` ile (ortak sır başlığıyla) iletir. Servis, JWT ile doğrulanmış Socket.io bağlantılarına olayı anlık gönderir; ekranda bildirim kutusu çıkar ve liste/detay kendiliğinden yenilenir.

| Olay | Ne zaman | Kime |
|---|---|---|
| `paper:submitted` | yeni bildiri | yönetici, gönderen yazar |
| `paper:status_changed` | durum değişikliği | yönetici, gönderen yazar, atanmış hakemler |
| `paper:reviewed` | yeni değerlendirme | yalnızca yönetici |

Denemek için: iki ayrı sekmede yazar ve yönetici olarak giriş yapın, yazar sekmesinden bildiri ekleyin.

## Testler

```bash
cd realtime && npm install && npm test          # Jest: Socket.io yetkilendirme ve iletim
dotnet test backend/KonferansApi.Tests          # xUnit: girdi güvenliği ve JWT
```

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
| POST | `/api/auth/register` | herkes | 201 | 400, 409, 429 |
| POST | `/api/auth/login` | herkes | 200 | 400, 401, 429 |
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

## Kimlik doğrulama ve yetkilendirme

- **Kayıt / giriş:** `POST /api/auth/register` ve `POST /api/auth/login`; ön yüzde `#/kayit` ve `#/giris` ekranları. Kayıtta yalnızca `yazar` veya `hakem` rolü seçilebilir; **yönetici hesabı dışarıdan açılamaz** (yalnızca veritabanı / seed ile tanımlanır).
- **Şifre:** bcrypt ile hash'lenir (iş faktörü 12), düz metin hiçbir yerde saklanmaz veya günlüğe yazılmaz. Politika: en az 8 karakter, en az bir harf ve bir rakam; bcrypt yalnızca ilk 72 **bayt**ı okuduğundan üst sınır bayt olarak denetlenir (Türkçe karakterler 2 bayt tutar).
- **Oturum:** Giriş/kayıt yanıtında imzalı **JWT** (HS256; `sub`, `name`, `email`, `role`, `jti`; geçerlilik 120 dk) döner. İstemci bunu `Authorization: Bearer` başlığıyla gönderir; süre dolarsa API 401 döner ve ön yüz kullanıcıyı giriş ekranına yönlendirir. Sunucu yalnızca belirtilen yayıncı, hedef kitle, imza ve süreyi kabul eder.
- **Roller (3):** `yazar`, `hakem`, `yonetici`. Yetki kontrolü sunucuda yapılır (`[Authorize(Roles = ...)]` + sahiplik / atama denetimi); ön yüzdeki gizleme/yönlendirmeler yalnızca kullanım kolaylığıdır.
- **Varsayılan kapalı politika:** `[AllowAnonymous]` olmayan her uç oturum ister (yalnızca kayıt ve giriş açıktır).
- **Giriş güvenliği:** hatalı e-posta ve hatalı şifre aynı mesajı ve aynı yanıt süresini verir (kullanıcı numaralandırma / zamanlama saldırısına karşı, olmayan hesap için de sahte bcrypt doğrulaması yapılır). Kayıt/giriş uçlarında IP başına dakikada 10 istek sınırı vardır (aşılırsa `429`; `RateLimit:AuthPerMinute` ile değişir).

| Rol | Kayıt ekranından seçilebilir mi? | Yetkileri |
|---|---|---|
| Yazar | Evet | Kendi bildirilerini ekler/düzenler/siler |
| Hakem | Evet | Atanan bildirileri görür, değerlendirme gönderir |
| Yönetici | Hayır | Tüm bildirileri yönetir, durum değiştirir, hakem atar |

## Güvenlik önlemleri

| Tehdit | Önlem | Yer |
|---|---|---|
| SQL Injection | Tüm sorgular EF Core / LINQ ile **parametreli**; ham SQL yok. Arama metnindeki `%`, `_`, `\` karakterleri `ILIKE` için kaçışlanır | `PapersController.List` |
| Geçersiz / kötü niyetli girdi | **Sunucu tarafı doğrulama**: uzunluk, biçim, izinli değer listeleri (durum, konu, öneri, rol), sayı aralıkları; `boyut` en fazla 50. Bozuk JSON da aynı hata biçimiyle `400` döner | `Validate(...)`, `Program.cs` |
| XSS | Çıktı kodlama: React tüm metni otomatik kodlar, projede `dangerouslySetInnerHTML` / `innerHTML` **kullanılmaz**. İkinci hat: sunucu HTML etiketi, `javascript:` ve kontrol karakteri içeren metni reddeder (`InputRules`); üretim derlemesine **Content-Security-Policy** (`script-src 'self'`) eklenir | `Security/InputRules.cs`, `vite.config.js` |
| Kaba kuvvet | Kayıt/giriş uçlarında hız sınırı (429) | `Program.cs` |
| Yetki aşımı (IDOR) | Her uçta rol + sahiplik denetimi; başkasının bildirisi `403`, yazar karar öncesi değerlendirmeleri göremez | `PapersController` |
| Gizli bilgi sızıntısı | `.env`, `appsettings.Development.json` git dışı; JWT anahtarı kodda yok; üretimde hata ayrıntısı döndürülmez (genel `500` mesajı); Swagger yalnızca geliştirmede | `Program.cs`, `.gitignore` |
| Tarayıcı tabanlı saldırılar | API yanıtlarında `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store`; üretimde HSTS + HTTPS yönlendirme + API için CSP; CORS yalnızca tanımlı kaynaklara açık | `Program.cs` |
| Aşırı büyük istek | İstek gövdesi en fazla 256 KB | `Program.cs` |

**Bilinen sınırlar:** JWT `sessionStorage` içinde tutulur (sekme kapanınca silinir); bu, XSS olursa token'ın okunabileceği anlamına gelir; bu yüzden yukarıdaki XSS önlemleri birlikte uygulanmıştır. Hız sınırı bellek içidir (tek sunucu örneği için); ters vekil arkasında gerçek istemci IP'si için `ForwardedHeaders` yapılandırılmalıdır.

## Ekranlar

| Ekran | Adres | Açıklama |
|---|---|---|
| 1. Giriş | `#/giris` | E-posta/şifre formu, şifre göster-gizle, hata mesajları |
| 1b. Kayıt | `#/kayit` | Ad, e-posta, şifre (tekrarlı), hesap türü (yazar / hakem); sunucu hataları alanların altında gösterilir |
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
├── .env.example                 # gizli bilgi şablonu (.env git'e alınmaz)
├── database/schema.sql          # veritabanı şema betiği
├── realtime/                    # Socket.io bildirim servisi ve Jest testleri
├── backend/KonferansApi.Tests/  # xUnit testleri
├── backend/KonferansApi/        # ASP.NET Core Web API
│   ├── Controllers/             # Auth, Papers, Users
│   ├── Data/                    # AppDbContext, DbSeeder, seed-papers.json
│   ├── Models/ Dtos/ Services/  # varlıklar, istek/yanıt modelleri, JWT servisi
│   ├── Security/                # InputRules (girdi güvenliği kuralları)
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
    ├── pages/                   # LoginPage, RegisterPage, PaperListPage, PaperDetailPage, PaperFormPage
    └── styles/                  # base, layout, components, login, list, detail, form, responsive
```

## Yapay zekâ aracı kullanımı

Bu projenin ön yüz aşamasının kodu (React bileşenleri, CSS, örnek veri ve bu README) **Claude (Anthropic)** yapay zekâ asistanı yardımıyla hazırlanmıştır. Asistan, tarayıcıda otomatik bir test akışı çalıştırarak ekranların açıldığını, filtrelerin, form doğrulamalarının ve rol yönlendirmelerinin çalıştığını ve mobil görünümde yatay taşma olmadığını denetlemiştir. Ekran görüntüleri bu çalışan arayüzden alınmıştır.

Backend (ASP.NET Core API, EF Core modeli, SQL şeması), ön yüzün API'ye bağlanması ve bu README'nin güncellenen bölümleri de **Claude (Anthropic)** yardımıyla yazılmıştır. Kimlik doğrulama ekranı/uçlarındaki iyileştirmeler (kayıt ekranı, hız sınırı, zamanlama koruması, `InputRules`) ve güvenlik başlıkları da **Claude (Anthropic)** yardımıyla eklenmiştir. Üretilen backend kodu, yapay zekâ ortamında .NET SDK bulunmadığı için orada derlenip çalıştırılamamıştır (ön yüz `npm run build` ile derlenerek denenmiştir); teslimden önce `dotnet run` ile derlenip denenmesi gerekir. Socket.io bildirim servisi, API bağlantısı, Jest/xUnit testleri ve GitHub dalı ile yerel geliştirmenin birleştirilmesi de **Claude (Anthropic)** yardımıyla yapılmıştır. Jest testleri yapay zekâ ortamında çalıştırılıp geçmiştir; C# kodu ve xUnit testleri orada derlenememiştir.
