import { useEffect, useRef, useState } from 'react';
import Field from '../components/Field.jsx';
import { TRACKS } from '../constants.js';
import { navigate } from '../router.js';
import { createPaper, fetchPaper, updatePaper } from '../store.js';
import useLoad from '../useLoad.js';
import usePageTitle from '../usePageTitle.js';
import '../styles/form.css';

const EPOSTA_DESENI = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAKS_YAZAR = 5;
const MAKS_DOSYA_MB = 10;

let satirSayaci = 0;
const yeniYazarSatiri = (y = {}) => ({
  satirId: ++satirSayaci,
  ad: y.ad ?? '',
  eposta: y.eposta ?? '',
  kurum: y.kurum ?? '',
});

const anahtarKelimeleriAyir = (metin) =>
  metin
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

// Saf doğrulama fonksiyonu: form değerlerinden hata nesnesi üretir
function dogrula(v) {
  const hatalar = {};

  const baslik = v.baslik.trim();
  if (baslik.length < 10) hatalar.baslik = 'Başlık en az 10 karakter olmalı.';
  else if (baslik.length > 200) hatalar.baslik = 'Başlık en fazla 200 karakter olabilir.';

  const ozetUzunlugu = v.ozet.trim().length;
  if (ozetUzunlugu < 100) hatalar.ozet = `Özet en az 100 karakter olmalı (şu an ${ozetUzunlugu}).`;
  else if (ozetUzunlugu > 1500) hatalar.ozet = `Özet en fazla 1500 karakter olabilir (şu an ${ozetUzunlugu}).`;

  const kelimeSayisi = anahtarKelimeleriAyir(v.anahtarKelimeler).length;
  if (kelimeSayisi < 3 || kelimeSayisi > 6) {
    hatalar.anahtarKelimeler = 'Virgülle ayırarak 3 ile 6 arasında anahtar kelime girin.';
  }

  if (!v.konu) hatalar.konu = 'Bir konu alanı seçin.';

  const yazarHatalari = v.yazarlar.map((y) => {
    const h = {};
    if (!y.ad.trim()) h.ad = 'Ad soyad zorunludur.';
    if (!EPOSTA_DESENI.test(y.eposta.trim())) h.eposta = 'Geçerli bir e-posta adresi girin.';
    if (!y.kurum.trim()) h.kurum = 'Kurum zorunludur.';
    return h;
  });
  if (yazarHatalari.some((h) => Object.keys(h).length > 0)) hatalar.yazarlar = yazarHatalari;

  if (v.dosyaHatasi) hatalar.dosya = v.dosyaHatasi;
  else if (!v.dosyaAdi) hatalar.dosya = 'Bildiri dosyasını (PDF) seçin.';

  if (!v.onay) hatalar.onay = 'Devam etmek için beyanı onaylayın.';

  return hatalar;
}

// Hata özeti için: [{ alanId, mesaj }]
function hataListesi(hatalar, yazarlar) {
  const liste = [];
  if (hatalar.baslik) liste.push({ alanId: 'f-baslik', mesaj: hatalar.baslik });
  if (hatalar.ozet) liste.push({ alanId: 'f-ozet', mesaj: hatalar.ozet });
  if (hatalar.anahtarKelimeler) liste.push({ alanId: 'f-kelimeler', mesaj: hatalar.anahtarKelimeler });
  if (hatalar.konu) liste.push({ alanId: 'f-konu', mesaj: hatalar.konu });
  (hatalar.yazarlar ?? []).forEach((h, i) => {
    const satirId = yazarlar[i].satirId;
    if (h.ad) liste.push({ alanId: `f-yazar-${satirId}-ad`, mesaj: `Yazar ${i + 1}: ${h.ad}` });
    if (h.eposta) liste.push({ alanId: `f-yazar-${satirId}-eposta`, mesaj: `Yazar ${i + 1}: ${h.eposta}` });
    if (h.kurum) liste.push({ alanId: `f-yazar-${satirId}-kurum`, mesaj: `Yazar ${i + 1}: ${h.kurum}` });
  });
  if (hatalar.dosya) liste.push({ alanId: 'f-dosya', mesaj: hatalar.dosya });
  if (hatalar.onay) liste.push({ alanId: 'f-onay', mesaj: hatalar.onay });
  return liste;
}

function baslangicDegerleri(paper) {
  if (!paper) {
    return {
      baslik: '',
      ozet: '',
      anahtarKelimeler: '',
      konu: '',
      yazarlar: [yeniYazarSatiri()],
      dosyaAdi: '',
      dosyaHatasi: '',
      onay: false,
    };
  }
  return {
    baslik: paper.baslik,
    ozet: paper.ozet,
    anahtarKelimeler: paper.anahtarKelimeler.join(', '),
    konu: paper.konu,
    yazarlar: paper.yazarlar.map(yeniYazarSatiri),
    dosyaAdi: paper.dosyaAdi,
    dosyaHatasi: '',
    onay: true,
  };
}

// Düzenleme modunda bildiriyi önce sunucudan yükler, sonra formu gösterir
export default function PaperFormPage({ id }) {
  const duzenleme = id !== null && id !== undefined;
  const { data: paper, hata, yukleniyor } = useLoad(() => (duzenleme ? fetchPaper(id) : Promise.resolve(null)), [id]);

  usePageTitle(duzenleme ? 'Bildiriyi düzenle' : 'Yeni bildiri');

  if (yukleniyor) return <p role="status">Yükleniyor…</p>;

  if (duzenleme && (hata || !paper)) {
    return (
      <section>
        <h1>Bildiri açılamadı</h1>
        <p>{hata?.status === 403 ? 'Bu bildiriyi düzenleme yetkiniz yok.' : 'Düzenlemek istediğiniz bildiri mevcut değil.'}</p>
        <a className="btn btn--secondary" href="#/bildiriler">
          Listeye dön
        </a>
      </section>
    );
  }

  return <PaperForm paper={paper} duzenleme={duzenleme} />;
}

function PaperForm({ paper, duzenleme }) {

  const [degerler, setDegerler] = useState(() => baslangicDegerleri(paper));
  const [denendi, setDenendi] = useState(false);
  const [denemeSayisi, setDenemeSayisi] = useState(0);
  const [sunucuHata, setSunucuHata] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const ozetRef = useRef(null);

  // Gönderim denendikten sonra hatalar anlık olarak yeniden hesaplanır
  const hatalar = denendi ? dogrula(degerler) : {};
  const ozetListesi = hataListesi(hatalar, degerler.yazarlar);

  useEffect(() => {
    if (denemeSayisi > 0 && ozetListesi.length > 0) ozetRef.current?.focus();
    // yalnızca her gönderim denemesinde odaklan
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [denemeSayisi]);

  const guncelle = (alan, deger) => setDegerler((d) => ({ ...d, [alan]: deger }));

  const yazarGuncelle = (satirId, alan, deger) =>
    setDegerler((d) => ({
      ...d,
      yazarlar: d.yazarlar.map((y) => (y.satirId === satirId ? { ...y, [alan]: deger } : y)),
    }));

  const yazarEkle = () =>
    setDegerler((d) =>
      d.yazarlar.length >= MAKS_YAZAR ? d : { ...d, yazarlar: [...d.yazarlar, yeniYazarSatiri()] },
    );

  const yazarSil = (satirId) =>
    setDegerler((d) => ({ ...d, yazarlar: d.yazarlar.filter((y) => y.satirId !== satirId) }));

  function dosyaSecildi(event) {
    const dosya = event.target.files?.[0];
    if (!dosya) {
      setDegerler((d) => ({ ...d, dosyaAdi: '', dosyaHatasi: '' }));
      return;
    }
    const pdfMi = dosya.type === 'application/pdf' || dosya.name.toLowerCase().endsWith('.pdf');
    if (!pdfMi) {
      setDegerler((d) => ({ ...d, dosyaAdi: '', dosyaHatasi: 'Yalnızca PDF dosyası yüklenebilir.' }));
    } else if (dosya.size > MAKS_DOSYA_MB * 1024 * 1024) {
      setDegerler((d) => ({ ...d, dosyaAdi: '', dosyaHatasi: `Dosya boyutu en fazla ${MAKS_DOSYA_MB} MB olabilir.` }));
    } else {
      setDegerler((d) => ({ ...d, dosyaAdi: dosya.name, dosyaHatasi: '' }));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSunucuHata('');
    setDenendi(true);
    setDenemeSayisi((n) => n + 1);

    if (Object.keys(dogrula(degerler)).length > 0) return;

    const veri = {
      baslik: degerler.baslik.trim(),
      ozet: degerler.ozet.trim(),
      anahtarKelimeler: anahtarKelimeleriAyir(degerler.anahtarKelimeler),
      konu: degerler.konu,
      yazarlar: degerler.yazarlar.map(({ ad, eposta, kurum }) => ({
        ad: ad.trim(),
        eposta: eposta.trim(),
        kurum: kurum.trim(),
      })),
      dosyaAdi: degerler.dosyaAdi,
    };

    setGonderiliyor(true);
    try {
      const kaydedilen = duzenleme ? await updatePaper(paper.id, veri) : await createPaper(veri);
      navigate(`/bildiriler/${kaydedilen.id}`);
    } catch (err) {
      // Sunucu tarafı doğrulama hataları (ve yetki/ağ hataları) kullanıcıya gösterilir
      const ayrinti = err.hatalar ? ` ${Object.values(err.hatalar).join(' ')}` : '';
      setSunucuHata(err.message + ayrinti);
      setGonderiliyor(false);
    }
  }

  const ozetUzunlugu = degerler.ozet.trim().length;

  return (
    <>
      <nav className="breadcrumb" aria-label="Sayfa yolu">
        <ol>
          <li>
            <a href="#/bildiriler">Bildiriler</a>
          </li>
          <li aria-current="page">{duzenleme ? `Bildiri #${paper.id} düzenle` : 'Yeni bildiri'}</li>
        </ol>
      </nav>

      <header className="page-header">
        <div>
          <h1>{duzenleme ? 'Bildiriyi düzenle' : 'Yeni bildiri gönder'}</h1>
          <p>
            <span className="req" aria-hidden="true">*</span> ile işaretli alanlar zorunludur.
          </p>
        </div>
      </header>

      <form className="paper-form" onSubmit={handleSubmit} noValidate>
        {sunucuHata && (
          <p className="form-alert" role="alert">
            {sunucuHata}
          </p>
        )}

        {ozetListesi.length > 0 && (
          <div className="error-summary" role="alert" tabIndex={-1} ref={ozetRef}>
            <h2>Formda {ozetListesi.length} hata var</h2>
            <ul>
              {ozetListesi.map((h) => (
                <li key={h.alanId + h.mesaj}>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => document.getElementById(h.alanId)?.focus()}
                  >
                    {h.mesaj}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <fieldset>
          <legend>Bildiri bilgileri</legend>

          <Field id="f-baslik" label="Bildiri başlığı" required error={hatalar.baslik}>
            {(p) => (
              <input {...p} type="text" maxLength={200} value={degerler.baslik} onChange={(e) => guncelle('baslik', e.target.value)} />
            )}
          </Field>

          <Field
            id="f-ozet"
            label="Özet"
            required
            hint="100 ile 1500 karakter arasında, bildirinin amacını, yöntemini ve sonucunu anlatın."
            error={hatalar.ozet}
          >
            {(p) => (
              <>
                <textarea {...p} rows={7} value={degerler.ozet} onChange={(e) => guncelle('ozet', e.target.value)} />
                <p className="char-count" aria-live="off">
                  {ozetUzunlugu} / 1500
                </p>
              </>
            )}
          </Field>

          <Field
            id="f-kelimeler"
            label="Anahtar kelimeler"
            required
            hint="Virgülle ayırın (3-6 adet). Örnek: yapay zekâ, doğal dil işleme, transformer"
            error={hatalar.anahtarKelimeler}
          >
            {(p) => (
              <input {...p} type="text" value={degerler.anahtarKelimeler} onChange={(e) => guncelle('anahtarKelimeler', e.target.value)} />
            )}
          </Field>

          <Field id="f-konu" label="Konu alanı" required error={hatalar.konu}>
            {(p) => (
              <select {...p} value={degerler.konu} onChange={(e) => guncelle('konu', e.target.value)}>
                <option value="">Seçiniz</option>
                {TRACKS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </fieldset>

        <fieldset>
          <legend>Yazarlar</legend>

          {degerler.yazarlar.map((y, i) => {
            const h = hatalar.yazarlar?.[i] ?? {};
            return (
              <div className="author-row" key={y.satirId}>
                <div className="author-row__head">
                  <h3>Yazar {i + 1}</h3>
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    disabled={degerler.yazarlar.length === 1}
                    onClick={() => yazarSil(y.satirId)}
                    aria-label={`Yazar ${i + 1} satırını kaldır`}
                  >
                    Kaldır
                  </button>
                </div>
                <div className="field-row">
                  <Field id={`f-yazar-${y.satirId}-ad`} label="Ad soyad" required error={h.ad}>
                    {(p) => <input {...p} type="text" autoComplete="off" value={y.ad} onChange={(e) => yazarGuncelle(y.satirId, 'ad', e.target.value)} />}
                  </Field>
                  <Field id={`f-yazar-${y.satirId}-eposta`} label="E-posta" required error={h.eposta}>
                    {(p) => <input {...p} type="email" autoComplete="off" value={y.eposta} onChange={(e) => yazarGuncelle(y.satirId, 'eposta', e.target.value)} />}
                  </Field>
                  <Field id={`f-yazar-${y.satirId}-kurum`} label="Kurum" required error={h.kurum}>
                    {(p) => <input {...p} type="text" autoComplete="off" value={y.kurum} onChange={(e) => yazarGuncelle(y.satirId, 'kurum', e.target.value)} />}
                  </Field>
                </div>
              </div>
            );
          })}

          <div className="field">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={yazarEkle}
              disabled={degerler.yazarlar.length >= MAKS_YAZAR}
            >
              + Yazar ekle
            </button>
            {degerler.yazarlar.length >= MAKS_YAZAR && (
              <p className="field__hint">En fazla {MAKS_YAZAR} yazar eklenebilir.</p>
            )}
          </div>
        </fieldset>

        <fieldset>
          <legend>Dosya ve onay</legend>

          <Field
            id="f-dosya"
            label="Bildiri dosyası (PDF)"
            required
            hint={`En fazla ${MAKS_DOSYA_MB} MB. Dosya içeriği henüz sunucuya yüklenmez; yalnızca dosya adı kaydedilir.`}
            error={hatalar.dosya}
          >
            {(p) => <input {...p} type="file" accept="application/pdf,.pdf" onChange={dosyaSecildi} />}
          </Field>
          {degerler.dosyaAdi && (
            <p className="field__hint" style={{ marginTop: '-0.5rem', marginBottom: '1.1rem' }}>
              Seçili dosya: <strong>{degerler.dosyaAdi}</strong>
            </p>
          )}

          <div className="field">
            <div className="check-field">
              <input
                id="f-onay"
                type="checkbox"
                checked={degerler.onay}
                aria-invalid={hatalar.onay ? 'true' : undefined}
                aria-describedby={hatalar.onay ? 'f-onay-error' : undefined}
                onChange={(e) => guncelle('onay', e.target.checked)}
              />
              <label htmlFor="f-onay">
                Bildirinin özgün olduğunu, başka bir yerde yayımlanmadığını ve tüm yazarların gönderimi onayladığını
                beyan ederim. <span className="req" aria-hidden="true">*</span>
              </label>
            </div>
            {hatalar.onay && (
              <p className="field__error" id="f-onay-error">
                {hatalar.onay}
              </p>
            )}
          </div>
        </fieldset>

        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={gonderiliyor}>
            {gonderiliyor ? 'Kaydediliyor…' : duzenleme ? 'Değişiklikleri kaydet' : 'Bildiriyi gönder'}
          </button>
          <a className="btn btn--secondary" href={duzenleme ? `#/bildiriler/${paper.id}` : '#/bildiriler'}>
            Vazgeç
          </a>
        </div>
      </form>
    </>
  );
}
