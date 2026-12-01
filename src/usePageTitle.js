import { useEffect } from 'react';
import { CONFERENCE } from './config.js';

// Her ekran için tarayıcı sekme başlığını günceller (erişilebilirlik ve gezinme için önemli)
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = `${title} | ${CONFERENCE.kisaAd} Bildiri Sistemi`;
  }, [title]);
}
