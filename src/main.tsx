import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { startLayoutPersistence } from './persistence/layoutPersistence';
import './index.css';

startLayoutPersistence();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
