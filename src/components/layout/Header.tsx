import { AlertCircle, CheckCircle2, Loader2, Menu, PanelLeftClose, PanelLeftOpen, ServerOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSettings } from '../../hooks/use-settings';

interface HeaderProps {
  pageTitle: string;
  sidebarCollapsed: boolean;
  onToggleDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
}

export function Header({
  pageTitle,
  sidebarCollapsed,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
}: HeaderProps) {
  const { connectionStatus } = useSettings();

  const statusDisplay = (() => {
    switch (connectionStatus) {
      case 'connected':
        return {
          label: 'Backend conectado',
          icon: CheckCircle2,
          className:
            'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        };
      case 'checking':
        return {
          label: 'Verificando backend',
          icon: Loader2,
          spin: true,
          className: 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
        };
      case 'error':
        return {
          label: 'Backend indisponível',
          icon: AlertCircle,
          className: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
        };
      case 'not_configured':
      default:
        return {
          label: 'Backend não configurado',
          icon: ServerOff,
          className: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
        };
    }
  })();

  const StatusIcon = statusDisplay.icon;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800/80 bg-white/90 dark:bg-[#09090D]/90 backdrop-blur-md px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile menu button */}
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Abrir menu de navegação"
          className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111118] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 shrink-0"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Desktop collapse toggle */}
        <button
          type="button"
          onClick={onToggleDesktopSidebar}
          aria-label={sidebarCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111118] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 shrink-0"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <h1 className="truncate text-base sm:text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          {pageTitle}
        </h1>
      </div>

      <Link
        to="/settings"
        aria-label={`Status da conexão: ${statusDisplay.label}. Abrir configurações`}
        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap shrink-0 ${statusDisplay.className}`}
      >
        <StatusIcon
          className={`h-3.5 w-3.5 shrink-0 ${statusDisplay.spin ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span className="hidden sm:inline">{statusDisplay.label}</span>
        <span className="sm:hidden">
          {connectionStatus === 'connected'
            ? 'Conectado'
            : connectionStatus === 'checking'
              ? 'Verificando'
              : connectionStatus === 'error'
                ? 'Erro'
                : 'Sem backend'}
        </span>
      </Link>
    </header>
  );
}
