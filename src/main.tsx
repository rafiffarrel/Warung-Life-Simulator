import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { GAME } from './config/game';
import './styles/index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root is missing from index.html');
}

document.title = GAME.title;

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
