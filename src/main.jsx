import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppDataProvider } from './context/AppDataContext';
import ThemedApp from './ThemedApp';
import { initPwa } from './utils/pwa';
import './styles.css';

initPwa();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppDataProvider>
      <ThemedApp />
    </AppDataProvider>
  </React.StrictMode>,
);
