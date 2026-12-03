import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './index.css';

// Точка входу: монтуємо React-застосунок у <div id="root"> з index.html.
// StrictMode у dev-режимі допомагає знаходити побічні ефекти та застарілі API.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
