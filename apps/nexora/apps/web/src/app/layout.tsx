import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppShell } from '../components/app-shell';
import { Providers } from '../components/providers';

export const metadata: Metadata = {
  title: { default: 'NEXORA', template: '%s · NEXORA' },
  description: '用可验证的预测记录理解接下来会发生什么。',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const themeScript = `(() => { try { const value = localStorage.getItem('nexora.theme-mode'); document.documentElement.dataset.theme = value === 'light' || value === 'dark' ? value : 'system'; } catch { document.documentElement.dataset.theme = 'system'; } })();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN" data-theme="system" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head><body><Providers><AppShell>{children}</AppShell></Providers></body></html>;
}
