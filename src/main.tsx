import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { bindInstall } from './ui/install';
import './index.css';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Missing #root element in index.html');
}

bindInstall();

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
