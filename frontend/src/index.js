import './i18n';
// index.js — Ilovamizning "kirish eshigi"
// React bu fayldan boshlanadi va App komponentini HTML ga "joylashtiradi"
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// public/index.html dagi <div id="root"> ni topib, App ni unga joylaydi
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);