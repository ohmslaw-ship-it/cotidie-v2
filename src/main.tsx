import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';

import { RootErrorBoundary } from '@/app/RootErrorBoundary';
import { router } from '@/app/router';
import { AppProviders } from '@/app/providers/AppProviders';
import '@/lib/dexie-placeholder';
import '@/styles/fonts.css';
import '@/styles/globals.css';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Cotidie: #root element is missing from index.html');
}

createRoot(rootEl).render(
  <StrictMode>
    <RootErrorBoundary>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </RootErrorBoundary>
  </StrictMode>,
);