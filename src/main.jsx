import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/base.css';
import './styles/layout.css';
import App from './App.jsx';
// Duyarlı kurallar en sona kalmalı ki sayfa bileşenlerinin stillerini ezebilsin
import './styles/responsive.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
