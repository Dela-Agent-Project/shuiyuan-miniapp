import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ShuiyuanView } from './shuiyuan/ShuiyuanView';
import { Account } from './shuiyuan/Account';
import { Lightbox } from './ui/lightbox';
import { Toaster } from './ui/toast';
import '../shared/miniapp';
import './styles.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 30000, refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
});

function App() {
  useEffect(() => {
    const apply = (theme: 'light' | 'dark') => {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      document.documentElement.classList.toggle('light', theme === 'light');
    };
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const system = () => apply(media.matches ? 'dark' : 'light');
    system();
    const ui = window.miniapp?.host?.ui;
    if (ui) {
      const subscription = ui.subscribe((state) => apply(state.theme));
      return () => subscription.dispose();
    }
    media.addEventListener('change', system);
    return () => media.removeEventListener('change', system);
  }, []);
  return (
    <div className="flex h-dvh min-h-0 flex-col bg-surface text-ink">
      <Account />
      <main className="min-h-0 flex-1">
        <ShuiyuanView />
      </main>
      <Lightbox />
      <Toaster />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
