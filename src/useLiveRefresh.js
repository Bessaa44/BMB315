import { useEffect } from 'react';

export const LIVE_EVENT = 'bildiri:degisti';

// Canlı bildirim geldiğinde ekrandaki veriyi yeniden yükler
export default function useLiveRefresh(yenile) {
  useEffect(() => {
    window.addEventListener(LIVE_EVENT, yenile);
    return () => window.removeEventListener(LIVE_EVENT, yenile);
  }, [yenile]);
}
