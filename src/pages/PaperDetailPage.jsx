import { useEffect, useState } from 'react';
import StatusBadge, { RecommendationBadge } from '../components/StatusBadge.jsx';
import { getUser } from '../auth.js';
import { RECOMMENDATIONS, STATUSES } from '../constants.js';
import { navigate } from '../router.js';
import {
  addReview,
  assignReviewer,
  changeStatus,
  deletePaper,
  fetchPaper,
  fetchReviewers,
  removeReviewer,
} from '../store.js';
import useLoad from '../useLoad.js';
import useLiveRefresh from '../useLiveRefresh.js';
import usePageTitle from '../usePageTitle.js';
import { averageScore, formatDate } from '../utils.js';
import '../styles/detail.css';

export default function PaperDetailPage({ id }) {
  const user = getUser();
  const { data: paper, hata, yukleniyor, yenile } = useLoad(() => fetchPaper(id), [id]);
  useLiveRefresh(yenile);

  usePageTitle(paper ? paper.baslik : 'Bildiri');

  if (yukleniyor && !paper) return <p role="status">Yükleniyor…</p>;

  if (hata || !paper) {
    const mesaj =
      hata?.status === 404
        ? 'İstediğiniz numaraya sahip bir bildiri yok veya kaldırılmış olabilir.'
        : (hata?.message ?? 'Bildiri yüklenemedi.');
    return (
      <section>
        <h1>{hata?.status === 403 ? 'Erişim yetkiniz yok' : 'Bildiri açılamadı'}</h1>
        <p>{mesaj}</p>
        <a className="btn btn--secondary" href="#/bildiriler">
          Listeye dön
        </a>
      </section>
    );
  }

  const ortalama = averageScore(paper.degerlendirmeler);
  const yonetici = user.rol === 'yonetici';
  const sahibi = user.rol === 'yazar' && paper.gonderenId === user.id;
  const duzenlenebilir = yonetici || (sahibi && ['Gönderildi', 'Revizyon İstendi'].includes(paper.durum));
  const silinebilir = yonetici || (sahibi && paper.durum === 'Gönderildi');
  const benimHakemligim = user.rol === 'hakem' && paper.hakemler.some((h) => h.id === user.id);
  const degerlendirdim = paper.degerlendirmeler.some((d) => d.hakemId === user.id);

  async function handleDelete() {
    if (!window.confirm('Bu bildiri kalıcı olarak silinecek. Emin misiniz?')) return;
    try {
      await deletePaper(paper.id);
      navigate('/bildiriler');
    } catch (err) {
      window.alert(err.message);
    }
  }

  return (
    <>
      <nav className="breadcrumb" aria-label="Sayfa yolu">
        <ol>
          <li>
            <a href="#/bildiriler">Bildiriler</a>
          </li>
          <li aria-current="page">Bildiri #{paper.id}</li>
        </ol>
      </nav>

      <div className="detail">
        <article aria-labelledby="bildiri-baslik">
          <header>
            <h1 id="bildiri-baslik" className="detail__title">
              {paper.baslik}
            </h1>
            <p className="detail__meta">
              <StatusBadge durum={paper.durum} />
              <span>{paper.konu}</span>
              <span>
                Gönderim: <time dateTime={paper.gonderimTarihi}>{formatDate(paper.gonderimTarihi)}</time>
              </span>
            </p>
          </header>

          <section aria-labelledby="ozet-baslik">
            <h2 id="ozet-baslik">Özet</h2>
            <p className="detail__abstract">{paper.ozet}</p>
          </section>

          <section aria-labelledby="kelime-baslik">
            <h2 id="kelime-baslik">Anahtar kelimeler</h2>
            <ul className="keyword-list">
              {paper.anahtarKelimeler.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="yazar-baslik">
            <h2 id="yazar-baslik">Yazarlar</h2>
            <ul className="author-list">
              {paper.yazarlar.map((y) => (
                <li key={y.eposta}>
                  <strong>{y.ad}</strong>
                  <span>
                    {y.kurum} · {y.eposta}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="degerlendirme-baslik">
            <h2 id="degerlendirme-baslik">Hakem değerlendirmeleri</h2>
            {paper.degerlendirmelerGizli ? (
              <p className="muted">Değerlendirmeler, karar verildikten sonra yazarlara görünür.</p>
            ) : paper.degerlendirmeler.length === 0 ? (
              <p className="muted">Bu bildiri için henüz değerlendirme girilmemiş.</p>
            ) : (
              <ul className="review-list">
                {paper.degerlendirmeler.map((d) => (
                  <li key={d.id} className="review">
                    <div className="review__head">
                      <h3>{d.hakem}</h3>
                      <span>
                        <span className="review__score">{d.puan}/10</span> <RecommendationBadge oneri={d.oneri} />
                      </span>
                    </div>
                    <p>{d.yorum}</p>
                    <time dateTime={d.tarih}>{formatDate(d.tarih)}</time>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {benimHakemligim && !degerlendirdim && <ReviewForm paperId={paper.id} onSaved={yenile} />}
        </article>

        <aside className="card side-card" aria-labelledby="ozet-kart-baslik">
          <h2 id="ozet-kart-baslik">Değerlendirme özeti</h2>
          <dl>
            <div>
              <dt>Durum</dt>
              <dd>
                <StatusBadge durum={paper.durum} />
              </dd>
            </div>
            <div>
              <dt>Ortalama puan</dt>
              <dd>{ortalama === null ? 'Henüz yok' : `${ortalama} / 10`}</dd>
            </div>
            <div>
              <dt>Atanan hakemler</dt>
              <dd>
                {paper.hakemler.length === 0 ? (
                  <span className="muted">Henüz hakem atanmadı</span>
                ) : (
                  <ul>
                    {paper.hakemler.map((h) => (
                      <li key={h.id}>{h.ad}</li>
                    ))}
                  </ul>
                )}
              </dd>
            </div>
            <div>
              <dt>Yüklenen dosya</dt>
              <dd>{paper.dosyaAdi}</dd>
            </div>
          </dl>

          <div className="side-card__actions">
            {duzenlenebilir && (
              <a className="btn btn--primary" href={`#/bildiriler/${paper.id}/duzenle`}>
                Bildiriyi düzenle
              </a>
            )}
            {silinebilir && (
              <button type="button" className="btn btn--danger" onClick={handleDelete}>
                Bildiriyi sil
              </button>
            )}
            <a className="btn btn--secondary" href="#/bildiriler">
              Listeye dön
            </a>
          </div>

          {yonetici && <AdminPanel paper={paper} onChanged={yenile} />}
        </aside>
      </div>
    </>
  );
}

// Yönetici: durum değiştirme ve hakem atama / kaldırma
function AdminPanel({ paper, onChanged }) {
  const [durum, setDurum] = useState(paper.durum);
  useEffect(() => setDurum(paper.durum), [paper.durum]); // canlı güncellemede seçimi eşitle
  const [hakemler, setHakemler] = useState([]);
  const [secilen, setSecilen] = useState('');
  const [mesaj, setMesaj] = useState('');
  const [hata, setHata] = useState('');

  useEffect(() => setDurum(paper.durum), [paper.durum]);
  useEffect(() => {
    fetchReviewers()
      .then(setHakemler)
      .catch(() => setHakemler([]));
  }, []);

  async function calistir(islem, basari) {
    setHata('');
    setMesaj('');
    try {
      await islem();
      setMesaj(basari);
      onChanged();
    } catch (err) {
      setHata(err.message);
    }
  }

  const atanabilir = hakemler.filter((h) => !paper.hakemler.some((a) => a.id === h.id));

  return (
    <section className="admin-panel" aria-labelledby="yonetim-baslik">
      <h2 id="yonetim-baslik">Yönetim</h2>

      <div className="field">
        <label htmlFor="yonetim-durum">Durumu değiştir</label>
        <select id="yonetim-durum" value={durum} onChange={(e) => setDurum(e.target.value)}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          disabled={durum === paper.durum}
          onClick={() => calistir(() => changeStatus(paper.id, durum), 'Durum güncellendi.')}
        >
          Durumu kaydet
        </button>
      </div>

      <div className="field">
        <label htmlFor="yonetim-hakem">Hakem ata</label>
        <select id="yonetim-hakem" value={secilen} onChange={(e) => setSecilen(e.target.value)}>
          <option value="">Hakem seçin</option>
          {atanabilir.map((h) => (
            <option key={h.id} value={h.id}>
              {h.ad}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          disabled={!secilen}
          onClick={() =>
            calistir(async () => {
              await assignReviewer(paper.id, Number(secilen));
              setSecilen('');
            }, 'Hakem atandı.')
          }
        >
          Ata
        </button>
      </div>

      {paper.hakemler.length > 0 && (
        <ul className="admin-panel__list">
          {paper.hakemler.map((h) => (
            <li key={h.id}>
              <span>{h.ad}</span>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                aria-label={`${h.ad} atamasını kaldır`}
                onClick={() => calistir(() => removeReviewer(paper.id, h.id), 'Atama kaldırıldı.')}
              >
                Kaldır
              </button>
            </li>
          ))}
        </ul>
      )}

      {hata && (
        <p className="field__error" role="alert">
          {hata}
        </p>
      )}
      {mesaj && (
        <p className="admin-panel__ok" role="status">
          {mesaj}
        </p>
      )}
    </section>
  );
}

// Hakem: atandığı bildiri için değerlendirme gönderme
function ReviewForm({ paperId, onSaved }) {
  const [puan, setPuan] = useState('');
  const [oneri, setOneri] = useState('');
  const [yorum, setYorum] = useState('');
  const [hatalar, setHatalar] = useState({});
  const [genelHata, setGenelHata] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const yeni = {};
    const p = Number(puan);
    if (!Number.isInteger(p) || p < 1 || p > 10) yeni.puan = 'Puan 1 ile 10 arasında bir tam sayı olmalı.';
    if (!oneri) yeni.oneri = 'Bir öneri seçin.';
    if (yorum.trim().length < 10) yeni.yorum = 'Yorum en az 10 karakter olmalı.';
    setHatalar(yeni);
    setGenelHata('');
    if (Object.keys(yeni).length > 0) return;

    setGonderiliyor(true);
    try {
      await addReview(paperId, { puan: p, oneri, yorum: yorum.trim() });
      onSaved();
    } catch (err) {
      setHatalar(err.hatalar ?? {});
      setGenelHata(err.message);
      setGonderiliyor(false);
    }
  }

  return (
    <section aria-labelledby="yeni-degerlendirme-baslik">
      <h2 id="yeni-degerlendirme-baslik">Değerlendirmenizi gönderin</h2>
      <form className="card review-form" onSubmit={handleSubmit} noValidate>
        {genelHata && (
          <p className="form-alert" role="alert">
            {genelHata}
          </p>
        )}

        <div className={`field${hatalar.puan ? ' field--invalid' : ''}`}>
          <label htmlFor="r-puan">Puan (1-10)</label>
          <input
            id="r-puan"
            type="number"
            min="1"
            max="10"
            value={puan}
            aria-invalid={hatalar.puan ? 'true' : undefined}
            onChange={(e) => setPuan(e.target.value)}
          />
          {hatalar.puan && <p className="field__error">{hatalar.puan}</p>}
        </div>

        <div className={`field${hatalar.oneri ? ' field--invalid' : ''}`}>
          <label htmlFor="r-oneri">Öneri</label>
          <select
            id="r-oneri"
            value={oneri}
            aria-invalid={hatalar.oneri ? 'true' : undefined}
            onChange={(e) => setOneri(e.target.value)}
          >
            <option value="">Seçiniz</option>
            {RECOMMENDATIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          {hatalar.oneri && <p className="field__error">{hatalar.oneri}</p>}
        </div>

        <div className={`field${hatalar.yorum ? ' field--invalid' : ''}`}>
          <label htmlFor="r-yorum">Yorum</label>
          <textarea
            id="r-yorum"
            rows={5}
            value={yorum}
            aria-invalid={hatalar.yorum ? 'true' : undefined}
            onChange={(e) => setYorum(e.target.value)}
          />
          {hatalar.yorum && <p className="field__error">{hatalar.yorum}</p>}
        </div>

        <button type="submit" className="btn btn--primary" disabled={gonderiliyor}>
          {gonderiliyor ? 'Gönderiliyor…' : 'Değerlendirmeyi gönder'}
        </button>
      </form>
    </section>
  );
}
