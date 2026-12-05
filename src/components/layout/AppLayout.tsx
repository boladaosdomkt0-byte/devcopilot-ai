import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useSettings } from '../../hooks/use-settings';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Visão geral',
  '/chat': 'Chat IA',
  '/generator': 'Gerador de código',
  '/debug': 'Debug IA',
  '/explain': 'Explicador de código',
  '/tutor': 'Tutor de programação',
  '/history': 'Histórico',
  '/settings': 'Configurações',
};

export function AppLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { settings } = useSettings();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageTitle = ROUTE_TITLES[pathname] ?? 'DevCopilot AI';

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-[#09090D] text-zinc-900 dark:text-zinc-100">
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          pageTitle={pageTitle}
          sidebarCollapsed={sidebarCollapsed}
          onToggleDesktopSidebar={() => setSidebarCollapsed((prev) => !prev)}
          onOpenMobileSidebar={() => setMobileOpen(true)}
        />

        <main
          className={`flex-1 min-w-0 ${
            pathname === '/chat'
              ? 'flex flex-col'
              : settings.compactMode
                ? 'mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 sm:py-5'
                : 'mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
