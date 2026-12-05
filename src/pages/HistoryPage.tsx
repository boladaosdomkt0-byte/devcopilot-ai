import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bug,
  Code2,
  ExternalLink,
  FileCode2,
  GraduationCap,
  History as HistoryIcon,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiErrorAlert } from '../components/common/ApiErrorAlert';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { PageHeader } from '../components/common/PageHeader';
import { useSettings } from '../hooks/use-settings';
import { useToast } from '../hooks/use-toast';
import { ApiError, deleteHistoryItem, fetchHistory } from '../services/api';
import type { HistoryItem, HistoryToolType } from '../types';

const TOOL_META: Record<
  HistoryToolType,
  { label: string; route: string; icon: typeof MessageSquare }
> = {
  chat: { label: 'Chat IA', route: '/chat', icon: MessageSquare },
  generator: { label: 'Gerador de código', route: '/generator', icon: Code2 },
  debug: { label: 'Debug IA', route: '/debug', icon: Bug },
  explain: { label: 'Explicador de código', route: '/explain', icon: FileCode2 },
  tutor: { label: 'Tutor de programação', route: '/tutor', icon: GraduationCap },
};

export function HistoryPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { settings } = useSettings();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | HistoryToolType>('all');
  const [itemToDelete, setItemToDelete] = useState<HistoryItem | null>(null);

  const historyQuery = useQuery({
    queryKey: ['history', settings.backendMode, settings.apiBaseUrl],
    queryFn: () => fetchHistory(),
    retry: (failureCount, err) => {
      if (err instanceof ApiError && (err.type === 'not_configured' || (err.status && err.status < 500))) {
        return false;
      }
      return failureCount < 1;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteHistoryItem(id),
    onSuccess: (_res, deletedId) => {
      queryClient.setQueryData<{ items: HistoryItem[] }>(
        ['history', settings.backendMode, settings.apiBaseUrl],
        (old) => ({
          items: (old?.items ?? []).filter((item) => item.id !== deletedId),
        }),
      );
      showToast('Registro removido do histórico.', 'success');
      setItemToDelete(null);
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir item do histórico.';
      showToast(msg, 'error');
    },
  });

  const items = historyQuery.data?.items ?? [];

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesType = typeFilter === 'all' || item.type === typeFilter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.preview ?? '').toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [items, searchQuery, typeFilter]);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const handleOpenItem = (item: HistoryItem) => {
    const meta = TOOL_META[item.type] ?? TOOL_META.chat;
    navigate(meta.route, { state: { historyItemId: item.id } });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Histórico"
        description="Consulte, abra ou remova conversas e análises salvas no banco de dados."
        actions={
          <button
            type="button"
            onClick={() => void historyQuery.refetch()}
            disabled={historyQuery.isFetching}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${historyQuery.isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Atualizar</span>
          </button>
        }
      />

      {historyQuery.isLoading && (
        <div className="space-y-3" aria-busy="true" aria-label="Carregando histórico">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-20 animate-pulse rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016]"
            />
          ))}
        </div>
      )}

      {historyQuery.isError && (
        <ApiErrorAlert
          error={historyQuery.error}
          onRetry={() => void historyQuery.refetch()}
        />
      )}

      {historyQuery.isSuccess && items.length === 0 && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
            <HistoryIcon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              Nenhum registro no histórico
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Suas conversas e análises salvas pelo backend aparecerão aqui assim que você utilizar as ferramentas do DevCopilot AI.
            </p>
          </div>
          <Link
            to="/chat"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            Iniciar conversa no Chat IA
          </Link>
        </div>
      )}

      {historyQuery.isSuccess && items.length > 0 && (
        <div className="space-y-4">
          {/* Search & filter controls */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <label htmlFor="history-search" className="sr-only">
                Buscar no histórico
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                id="history-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por título ou descrição..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101016] pl-9 pr-3.5 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-[#0D0D13] p-1">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'chat', label: 'Chat' },
                  { id: 'generator', label: 'Gerador' },
                  { id: 'debug', label: 'Debug' },
                  { id: 'explain', label: 'Explicador' },
                  { id: 'tutor', label: 'Tutor' },
                ] as const
              ).map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setTypeFilter(filter.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    typeFilter === filter.id
                      ? 'bg-white dark:bg-[#1B1B26] text-zinc-950 dark:text-zinc-50 shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-8 text-center text-sm text-zinc-600 dark:text-zinc-400">
              Nenhum item corresponde ao filtro aplicado.
            </div>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016]">
              {filteredItems.map((item) => {
                const meta = TOOL_META[item.type] ?? TOOL_META.chat;
                const Icon = meta.icon;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between hover:bg-zinc-50/70 dark:hover:bg-[#14141D] transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <Icon className="h-3.5 w-3.5 text-violet-500 shrink-0" aria-hidden="true" />
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                          {meta.label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatDate(item.createdAt)}</span>
                        {item.language && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{item.language}</span>
                          </>
                        )}
                      </div>
                      <h3 className="truncate text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                        {item.title}
                      </h3>
                      {item.preview && (
                        <p className="line-clamp-1 text-xs text-zinc-600 dark:text-zinc-400">
                          {item.preview}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenItem(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Abrir</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setItemToDelete(item)}
                        aria-label={`Excluir "${item.title}"`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/5 px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Excluir</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={itemToDelete !== null}
        title="Excluir registro do histórico"
        description={
          itemToDelete
            ? `Tem certeza de que deseja excluir "${itemToDelete.title}"? Esta ação não pode ser desfeita.`
            : ''
        }
        confirmLabel="Excluir"
        cancelLabel="Cancelar"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (itemToDelete) {
            deleteMutation.mutate(itemToDelete.id);
          }
        }}
        onCancel={() => setItemToDelete(null)}
      />
    </div>
  );
}
