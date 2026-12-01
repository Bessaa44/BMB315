import StatusBadge, { RecommendationBadge } from '../components/StatusBadge.jsx';
import { getUser } from '../auth.js';
import { getPaper } from '../store.js';
import usePageTitle from '../usePageTitle.js';
import { averageScore, formatDate } from '../utils.js';
import '../styles/detail.css';

export default function PaperDetailPage({ id }) {
  const paper = getPaper(id);
  const user = getUser();

  usePageTitle(paper ? paper.baslik : 'Bildiri bulunamadı');

  if (!paper) {
    return (
      <section>
        <h1>Bildiri bulunamadı</h1>
        <p>İstediğiniz numaraya sahip bir bildiri yok veya kaldırılmış olabilir.</p>
        <a className="btn btn--secondary" href="#/bildiriler">
          Listeye dön
        </a>
      </section>
    );
  }

  const ortalama = averageScore(paper.degerlendirmeler);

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
            {paper.degerlendirmeler.length === 0 ? (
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
                      <li key={h}>{h}</li>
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
            {user.rol === 'yazar' && (
              <a className="btn btn--primary" href={`#/bildiriler/${paper.id}/duzenle`}>
                Bildiriyi düzenle
              </a>
            )}
            <a className="btn btn--secondary" href="#/bildiriler">
              Listeye dön
            </a>
          </div>
        </aside>
      </div>
    </>
  );
}
