import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createQueryClient } from './api/query-client.ts';
import { App } from './app/App.tsx';
import { createAppRouter } from './app/routes.tsx';
import { createI18n } from './i18n/i18n.ts';
// Tailwind, once for the whole app; the pages' own CSS comes and goes with them (usePageStyles)
import './styles/tailwind.css';

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root');

const queryClient = createQueryClient();
createRoot(root).render(
  <StrictMode>
    <App i18n={createI18n()} queryClient={queryClient} router={createAppRouter(queryClient)} />
  </StrictMode>,
);
