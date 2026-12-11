import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { t } from './i18n';
import './styles/index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root is missing from index.html');
}

document.title = t('app.name');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
