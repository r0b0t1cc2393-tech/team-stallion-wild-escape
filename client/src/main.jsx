import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import 'leaflet/dist/leaflet.css';
import './premium.css';
/* Photo fallback: if a deploy source lacks the binary .webp photos
   (e.g. GitHub text-only push), swap in a premium gradient placeholder
   instead of a broken-image icon. Real photos are used when present. */
const PHOTO_FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><defs>' +
  '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
  '<stop offset="0" stop-color="#103A5C"/><stop offset="0.55" stop-color="#1B6FA8"/>' +
  '<stop offset="1" stop-color="#426B50"/></linearGradient></defs>' +
  '<rect width="1200" height="800" fill="url(#g)"/>' +
  '<path d="M0 620 L300 380 L520 560 L760 300 L980 520 L1200 360 L1200 800 L0 800 Z" fill="#0b2a44" opacity="0.55"/>' +
  '<path d="M660 380 L760 300 L860 380 L800 360 L760 395 L720 360 Z" fill="#FAF6EF" opacity="0.9"/>' +
  '<circle cx="980" cy="170" r="62" fill="#F4B942" opacity="0.9"/>' +
  '<text x="60" y="730" font-family="Georgia,serif" font-size="44" fill="#FAF6EF">Wild Escape · Nepal</text></svg>');
document.addEventListener('error', (e) => {
  const t = e.target;
  if (t && t.tagName === 'IMG' && !t.dataset.fallbackApplied) {
    t.dataset.fallbackApplied = '1';
    const file = (t.src || '').split('/').pop();
    if (/^img-[a-f0-9]+\.webp$/i.test(file) && t.src.includes('/storage/v1/object/public/wild-escape-photos/')) {
      t.src = 'assets/' + file;
    } else t.src = PHOTO_FALLBACK;
  } else if (t && t.tagName === 'IMG' && t.dataset.fallbackApplied === '1') {
    t.dataset.fallbackApplied = '2';
    t.src = PHOTO_FALLBACK;
  }
}, true);
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
