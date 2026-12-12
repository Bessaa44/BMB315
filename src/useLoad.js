import { useCallback, useEffect, useState } from 'react';

// Bir async fonksiyonu çalıştırır; { data, hata, yukleniyor, yenile } döndürür.
// Hızlı art arda isteklerde eski yanıtın yenisini ezmesini engeller.
export default function useLoad(fn, deps) {
  const [state, setState] = useState({ data: null, hata: null, yukleniyor: true });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let iptal = false;
    setState((s) => ({ ...s, yukleniyor: true }));
    fn()
      .then((data) => !iptal && setState({ data, hata: null, yukleniyor: false }))
      .catch((hata) => !iptal && setState({ data: null, hata, yukleniyor: false }));
    return () => {
      iptal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const yenile = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, yenile };
}
