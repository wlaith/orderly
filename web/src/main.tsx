import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { THEME } from './theme';

const applyTheme = () => {
  if (document.documentElement.getAttribute('data-orderly-theme') !== THEME)
    document.documentElement.setAttribute('data-orderly-theme', THEME);
};
applyTheme();
new MutationObserver(applyTheme).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['data-orderly-theme'],
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
