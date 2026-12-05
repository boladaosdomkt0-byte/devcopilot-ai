import {
  Bug,
  Code2,
  FileCode2,
  GraduationCap,
  History,
  LayoutDashboard,
  MessageSquare,
  Settings,
  X,
} from 'lucide-react';
import { NavLink, Link } from 'react-router-dom';
import { LogoMark } from '../common/LogoMark';

export interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Visão geral', icon: LayoutDashboard },
  { to: '/chat', label: 'Chat IA', icon: MessageSquare },
  { to: '/generator', label: 'Gerador de código', icon: Code2 },
  { to: '/debug', label: 'Debug IA', icon: Bug },
  { to: '/explain', label: 'Explicador de código', icon: FileCode2 },
  { to: '/tutor', label: 'Tutor de programação', icon: GraduationCap },
  { to: '/history', label: 'Histórico', icon: History },
  { to: '/settings', label: 'Configurações', icon: Settings },
];

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function SidebarContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-[#0D0D13] border-r border-zinc-200 dark:border-zinc-800/80">
      <div>
        <div
          className={`flex h-16 items-center border-b border-zinc-200 dark:border-zinc-800/80 ${
            collapsed ? 'justify-center px-3' : 'gap-3 px-5'
          }`}
        >
          <Link
            to="/"
            onClick={onNavigate}
            aria-label="DevCopilot AI — Visão geral"
            className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg"
          >
            <LogoMark className="h-8 w-8 shrink-0" />
            {!collapsed && (
              <span className="text-base font-bold tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap">
                DevCopilot AI
              </span>
            )}
          </Link>
        </div>

        <nav aria-label="Navegação principal" className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                aria-label={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                    collapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5'
                  } ${
                    isActive
                      ? 'bg-gradient-to-r from-violet-600/15 to-blue-600/15 text-violet-700 dark:text-violet-300 border border-violet-500/25'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-zinc-100 border border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate whitespace-nowrap">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-zinc-200 dark:border-zinc-800/80 p-3">
        <div
          className={`flex items-center rounded-xl bg-zinc-50 dark:bg-[#13131B] border border-zinc-200/80 dark:border-zinc-800/80 ${
            collapsed ? 'justify-center p-2' : 'justify-between gap-2.5 px-3 py-2.5'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-blue-600 text-xs font-semibold text-white"
            >
              DV
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Desenvolvedor
                </p>
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">Plano Free</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <Link
              to="/settings"
              onClick={onNavigate}
              aria-label="Atalho para Configurações"
              title="Configurações"
              className="rounded-lg p-1.5 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 shrink-0"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ collapsed, mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className={`fixed inset-y-0 left-0 z-30 ${collapsed ? 'w-[72px]' : 'w-64'}`}>
          <SidebarContent collapsed={collapsed} />
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col">
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Fechar menu lateral"
              className="absolute right-3 top-4 z-20 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <SidebarContent collapsed={false} onNavigate={onCloseMobile} />
          </aside>
        </div>
      )}
    </>
  );
}
