import { AlertTriangle, RefreshCw, ServerOff, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../services/api';

interface ApiErrorAlertProps {
  error: unknown;
  onRetry?: () => void;
}

export function ApiErrorAlert({ error, onRetry }: ApiErrorAlertProps) {
  if (!error) return null;

  const isApiError = error instanceof ApiError;
  const isNotConfigured = isApiError && error.type === 'not_configured';

  const title = isNotConfigured
    ? 'Backend não configurado'
    : isApiError && error.type === 'network'
      ? 'Erro de conexão com o backend'
      : isApiError && error.type === 'http'
        ? `Erro na resposta do servidor${error.status ? ` (HTTP ${error.status})` : ''}`
        : isApiError && error.type === 'invalid_response'
          ? 'Resposta inválida do backend'
          : 'Não foi possível concluir a solicitação';

  const message =
    error instanceof Error
      ? error.message
      : 'Ocorreu um erro inesperado ao se comunicar com o servidor.';

  return (
    <div
      role="alert"
      className={`rounded-xl border p-4 sm:p-5 ${
        isNotConfigured
          ? 'border-amber-500/30 bg-amber-500/5 text-zinc-900 dark:text-zinc-100'
          : 'border-rose-500/30 bg-rose-500/5 text-zinc-900 dark:text-zinc-100'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            isNotConfigured
              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
          }`}
        >
          {isNotConfigured ? (
            <ServerOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{title}</h3>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{message}</p>
          {isNotConfigured && (
            <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Nenhuma resposta simulada é gerada no navegador. Configure a URL do servidor Python Flask para utilizar os recursos de IA.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {isNotConfigured && (
              <Link
                to="/settings"
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:from-violet-500 hover:to-blue-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap shrink-0"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ir para Configurações</span>
              </Link>
            )}
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tentar novamente</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
