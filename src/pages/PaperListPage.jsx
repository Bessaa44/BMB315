import { useEffect, useState } from 'react';
import StatusBadge from '../components/StatusBadge.jsx';
import { getUser } from '../auth.js';
import { STATUSES, TRACKS } from '../constants.js';
import { fetchPapers } from '../store.js';
import useLoad from '../useLoad.js';
import useLiveRefresh from '../useLiveRefresh.js';
import usePageTitle from '../usePageTitle.js';
import { formatDate } from '../utils.js';
import '../styles/list.css';

const BOYUT = 5;

export default function PaperListPage() {
  usePageTitle('Bildiriler');

  const user = getUser();

  const [arama, setArama] = useState('');
  const [aramaSorgu, setAramaSorgu] = useState(''); // yazmayı bıraktıktan sonra sunucuya giden değer
  const [durum, setDurum] = useState('');
  const [konu, setKonu] = useState('');
  const [sayfa, setSayfa] = useState(1);

  // Her tuş vuruşunda istek atmamak için aramayı biraz geciktir
  useEffect(() => {
    const t = setTimeout(() => {
      setAramaSorgu(arama);
      setSayfa(1);
    }, 300);
    return () => clearTimeout(t);
  }, [arama]);

  const { data, hata, yukleniyor, yenile } = useLoad(
    () => fetchPapers({ arama: aramaSorgu, durum, konu, sayfa, boyut: BOYUT }),
    [aramaSorgu, durum, konu, sayfa],
  );
  useLiveRefresh(yenile);

  const sayilar = data?.durumSayilari ?? {};
  const toplamBildiri = Object.values(sayilar).reduce((a, b) => a + b, 0);
  const items = data?.items ?? [];
  const filtreVar = arama || durum || konu;

  const filtreleriTemizle = () => {
    setArama('');
    setAramaSorgu('');
    setDurum('');
    setKonu('');
    setSayfa(1);
  };

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Bildiriler</h1>
          <p>Gönderilen bildirileri arayın, durumlarını izleyin ve ayrıntılarına ulaşın.</p>
        </div>
        {user.rol === 'yazar' && (
          <a className="btn btn--primary" href="#/bildiriler/yeni">
            + Yeni Bildiri Gönder
          </a>
        )}
      </header>

      <section aria-label="Özet">
        <ul className="stats">
          <li>
            <span className="stats__value">{toplamBildiri}</span>
            <span className="stats__label">Toplam bildiri</span>
          </li>
          <li>
            <span className="stats__value">{sayilar['İncelemede'] ?? 0}</span>
            <span className="stats__label">İncelemede</span>
          </li>
          <li>
            <span className="stats__value">{sayilar['Revizyon İstendi'] ?? 0}</span>
            <span className="stats__label">Revizyon bekleyen</span>
          </li>
          <li>
            <span className="stats__value">{sayilar['Kabul Edildi'] ?? 0}</span>
            <span className="stats__label">Kabul edilen</span>
          </li>
        </ul>
      </section>

      <form className="toolbar" role="search" aria-label="Bildirilerde ara" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor="ara">Ara</label>
          <input
            id="ara"
            type="search"
            placeholder="Başlık, yazar veya anahtar kelime"
            value={arama}
            onChange={(e) => setArama(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="filtre-durum">Durum</label>
          <select
            id="filtre-durum"
            value={durum}
            onChange={(e) => {
              setDurum(e.target.value);
              setSayfa(1);
            }}
          >
            <option value="">Tümü</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filtre-konu">Konu alanı</label>
          <select
            id="filtre-konu"
            value={konu}
            onChange={(e) => {
              setKonu(e.target.value);
              setSayfa(1);
            }}
          >
            <option value="">Tümü</option>
            {TRACKS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </form>

      {hata && (
        <div className="empty-state" role="alert">
          <h2>Bildiriler yüklenemedi</h2>
          <p>{hata.message}</p>
          <button type="button" className="btn btn--secondary" onClick={yenile}>
            Tekrar dene
          </button>
        </div>
      )}

      {!hata && (
        <p className="result-count" aria-live="polite">
          {yukleniyor && !data ? 'Yükleniyor…' : `${data?.toplam ?? 0} bildiri listeleniyor`}
        </p>
      )}

      {!hata && data && items.length === 0 && (
        <div className="empty-state">
          <h2>Sonuç bulunamadı</h2>
          <p>
            {filtreVar
              ? 'Arama veya filtre ölçütlerinizi değiştirip tekrar deneyin.'
              : 'Görüntüleyebileceğiniz bir bildiri henüz yok.'}
          </p>
          {filtreVar && (
            <button type="button" className="btn btn--secondary" onClick={filtreleriTemizle}>
              Filtreleri temizle
            </button>
          )}
        </div>
      )}

      {!hata && items.length > 0 && (
        <>
          <div className="table-wrap" aria-busy={yukleniyor}>
            <table className="data-table">
              <caption className="visually-hidden">Gönderilen bildiriler</caption>
              <thead>
                <tr>
                  <th scope="col">Bildiri</th>
                  <th scope="col">Yazarlar</th>
                  <th scope="col">Konu alanı</th>
                  <th scope="col">Gönderim</th>
                  <th scope="col">Durum</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id}>
                    <th scope="row" data-label="Bildiri">
                      <a href={`#/bildiriler/${p.id}`}>{p.baslik}</a>
                      <span className="data-table__sub">{p.anahtarKelimeler.join(' · ')}</span>
                    </th>
                    <td data-label="Yazarlar">{p.yazarAdlari.join(', ')}</td>
                    <td data-label="Konu alanı">{p.konu}</td>
                    <td data-label="Gönderim">
                      <time dateTime={p.gonderimTarihi}>{formatDate(p.gonderimTarihi)}</time>
                    </td>
                    <td data-label="Durum">
                      <StatusBadge durum={p.durum} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.toplamSayfa > 1 && (
            <nav className="pagination" aria-label="Sayfalama">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={sayfa <= 1}
                onClick={() => setSayfa((s) => s - 1)}
              >
                ← Önceki
              </button>
              <span aria-current="page">
                Sayfa {data.sayfa} / {data.toplamSayfa}
              </span>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={sayfa >= data.toplamSayfa}
                onClick={() => setSayfa((s) => s + 1)}
              >
                Sonraki →
              </button>
            </nav>
          )}
        </>
      )}
    </>
  );
}
