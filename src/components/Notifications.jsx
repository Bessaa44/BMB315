import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { getToken } from '../api.js';
import { LIVE_EVENT } from '../useLiveRefresh.js';
import '../styles/notifications.css';

const MESSAGES = {
  'paper:submitted': (e) => `Yeni bildiri: ${e.title}`,
  'paper:status_changed': (e) => `"${e.title}" durumu: ${e.status}`,
  'paper:reviewed': (e) => `Yeni değerlendirme: ${e.title}`,
};

export default function Notifications() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const socket = io({ auth: { token: getToken() } });
    let key = 0;

    Object.entries(MESSAGES).forEach(([type, format]) => {
      socket.on(type, (event) => {
        key += 1;
        setItems((list) => [...list.slice(-2), { key, paperId: event.paperId, text: format(event) }]);
        window.dispatchEvent(new Event(LIVE_EVENT));
      });
    });

    return () => socket.disconnect();
  }, []);

  const close = (key) => setItems((list) => list.filter((n) => n.key !== key));

  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map((n) => (
        <div className="toast" key={n.key}>
          <a href={`#/bildiriler/${n.paperId}`} onClick={() => close(n.key)}>{n.text}</a>
          <button type="button" className="toast__close" aria-label="Bildirimi kapat" onClick={() => close(n.key)}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
