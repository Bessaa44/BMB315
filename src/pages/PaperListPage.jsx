import { useMemo, useState } from 'react';
import StatusBadge from '../components/StatusBadge.jsx';
import { getUser } from '../auth.js';
import { STATUSES, TRACKS } from '../data/mockData.js';
import { getPapers } from '../store.js';
import usePageTitle from '../usePageTitle.js';
import { formatDate } from '../utils.js';
import '../styles/list.css';

export default function PaperListPage() {
  usePageTitle('Bildiriler');

  const user = getUser();
  const papers = getPapers();

  const [arama, setArama] = useState('');
  const [durum, setDurum] = useState('');
  const [konu, setKonu] = useState('');

  const sonuc = useMemo(() => {
    const aranan = arama.trim().toLocaleLowerCase('tr');
    return papers
      .filter((p) => {
        if (durum && p.durum !== durum) return false;
        if (konu && p.konu !== konu) return false;
        if (!aranan) return true;
        const metin = [p.baslik, p.konu, ...p.anahtarKelimeler, ...p.yazarlar.map((y) => y.ad)]
          .join(' ')
          .toLocaleLowerCase('tr');
        return metin.includes(aranan);
      })
      .sort((a, b) => b.gonderimTarihi.localeCompare(a.gonderimTarihi));
  }, [papers, arama, durum, konu]);

  const sayim = (ad) => papers.filter((p) => p.durum === ad).length;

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
            <span className="stats__value">{papers.length}</span>
            <span className="stats__label">Toplam bildiri</span>
          </li>
          <li>
            <span className="stats__value">{sayim('İncelemede')}</span>
            <span className="stats__label">İncelemede</span>
          </li>
          <li>
            <span className="stats__value">{sayim('Revizyon İstendi')}</span>
            <span className="stats__label">Revizyon bekleyen</span>
          </li>
          <li>
            <span className="stats__value">{sayim('Kabul Edildi')}</span>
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
          <select id="filtre-durum" value={durum} onChange={(e) => setDurum(e.target.value)}>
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
          <select id="filtre-konu" value={konu} onChange={(e) => setKonu(e.target.value)}>
            <option value="">Tümü</option>
            {TRACKS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </form>

      <p className="result-count" aria-live="polite">
        {sonuc.length} bildiri listeleniyor
      </p>

      {sonuc.length === 0 ? (
        <div className="empty-state">
          <h2>Sonuç bulunamadı</h2>
          <p>Arama veya filtre ölçütlerinizi değiştirip tekrar deneyin.</p>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => {
              setArama('');
              setDurum('');
              setKonu('');
            }}
          >
            Filtreleri temizle
          </button>
        </div>
      ) : (
        <div className="table-wrap">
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
              {sonuc.map((p) => (
                <tr key={p.id}>
                  <th scope="row" data-label="Bildiri">
                    <a href={`#/bildiriler/${p.id}`}>{p.baslik}</a>
                    <span className="data-table__sub">{p.anahtarKelimeler.join(' · ')}</span>
                  </th>
                  <td data-label="Yazarlar">{p.yazarlar.map((y) => y.ad).join(', ')}</td>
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
      )}
    </>
  );
}
