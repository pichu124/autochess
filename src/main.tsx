import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { bindInstall } from './ui/install';
import { bindRestOfFilms } from './ui/restOfFilms';
import { openDownloaded } from './ui/update';
import './index.css';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Missing #root element in index.html');
}

bindInstall();
bindRestOfFilms();

void openDownloaded().then(() =>
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
