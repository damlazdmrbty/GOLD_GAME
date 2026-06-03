/**
 * main.tsx - Uygulama giriş noktası.
 * React uygulamasını başlatır ve DOM'a bağlar.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element bulunamadı. index.html içinde <div id="root"></div> olduğundan emin olun.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
