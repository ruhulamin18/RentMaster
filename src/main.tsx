import React from 'react';
import ReactDOM from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import App from './App';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);

root.render(
  <React.StrictMode>
    <Toaster
      position="top-center"
      toastOptions={{
        duration: 3500,
        style: {
          fontFamily: "'Hind Siliguri', 'Noto Sans Bengali', 'Inter', sans-serif",
          fontSize: '13px',
          fontWeight: 600,
          borderRadius: '12px',
          padding: '10px 14px',
        },
      }}
    />
    <App />
  </React.StrictMode>
);
