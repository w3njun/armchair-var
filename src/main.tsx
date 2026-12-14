import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!, {
  onUncaughtError(error) {
    const message = document.getElementById('loading-state');
    if (message) message.textContent = 'The game stopped unexpectedly. Reload to start a new run.';
    console.error(error);
  },
}).render(<StrictMode><App /></StrictMode>);
