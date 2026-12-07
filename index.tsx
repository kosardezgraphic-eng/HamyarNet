
import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/vazirmatn/index.css';
import '@fontsource/orbitron/index.css';
import '@fontsource/playfair-display/index.css';
import '@fontsource/roboto-mono/index.css';
import App from './App';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
