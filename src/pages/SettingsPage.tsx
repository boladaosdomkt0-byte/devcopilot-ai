import {
  CheckCircle2,
  Database,
  Loader2,
  Moon,
  RotateCcw,
  Server,
  Sun,
  Wifi,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { PageHeader } from '../components/common/PageHeader';
import { useSettings } from '../hooks/use-settings';
import { useToast } from '../hooks/use-toast';
import { BACKEND_ENDPOINTS } from '../services/api';
import { normalizeBaseUrl } from '../services/settings-store';
import { AI_MODELS, type BackendMode } from '../types';

const APP_VERSION = '1.0.0';

export function SettingsPage() {
  const {
    settings,
    connectionStatus,
    connectionMessage,
    updateSettings,
    restoreDefaults,
    testConnection,
  } = useSettings();
  const { showToast } = useToast();

  const [apiUrlInput, setApiUrlInput] = useState(settings.apiBaseUrl);
  const [testing, setTesting] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    setApiUrlInput(settings.apiBaseUrl);
  }, [settings.apiBaseUrl]);

  const handleBackendModeChange = (mode: BackendMode) => {
    const nextModel =
      mode === 'integrated' &&
      settings.model !== 'gemini-3.1-flash-lite' &&
      settings.model !== 'gemini-4-hydrogen'
        ? 'gemini-3.1-flash-lite'
        : settings.model;

    updateSettings({ backendMode: mode, model: nextModel });
    setTestFeedback(null);
    showToast(
      mode === 'integrated'
        ? 'Backend integrado com SQLite ativado.'
        : 'Modo de servidor externo selecionado.',
      'info',
    );
  };

  const handleSaveUrl = (e: FormEvent) => {
    e.preventDefault();
    const saved = updateSettings({
      backendMode: 'custom',
      apiBaseUrl: normalizeBaseUrl(apiUrlInput),
    });
    setApiUrlInput(saved.apiBaseUrl);
    setTestFeedback(null);
    showToast(
      saved.apiBaseUrl
        ? 'URL do backend externo salva nas configurações.'
        : 'URL do backend removida.',
      'success',
    );
  };

  const handleTestConnection = async () => {
    const normalized = normalizeBaseUrl(apiUrlInput);
    if (settings.backendMode === 'custom') {
      updateSettings({ apiBaseUrl: normalized });
    }
    setTesting(true);
    const result = await testConnection({
      backendMode: settings.backendMode,
      url: settings.backendMode === 'custom' ? normalized : undefined,
    });
    setTestFeedback(result);
    setTesting(false);
  };

  const handleConfirmRestore = () => {
    const defaults = restoreDefaults();
    setApiUrlInput(defaults.apiBaseUrl);
    setTestFeedback(null);
    setConfirmResetOpen(false);
    showToast('Configurações restauradas para o padrão.', 'info');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Configurações"
        description="Gerencie o backend, o banco de dados SQLite, o modelo de IA e as preferências da interface."
      />

      {/* Backend connection */}
      <section
        aria-labelledby="settings-backend-heading"
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
            <Server className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3
              id="settings-backend-heading"
              className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
            >
              Backend e persistência de dados
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              O DevCopilot AI inclui um servidor integrado com banco de dados SQLite pronto para uso, ou pode apontar para um servidor Python Flask externo.
            </p>
          </div>
        </div>

        {/* Mode selector */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Modo do backend
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-[#0D0D13] p-1">
            <button
              type="button"
              onClick={() => handleBackendModeChange('integrated')}
              aria-pressed={settings.backendMode === 'integrated'}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                settings.backendMode === 'integrated'
                  ? 'bg-white dark:bg-[#1B1B26] text-zinc-950 dark:text-zinc-50 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
              }`}
            >
              Backend integrado (Express + SQLite)
            </button>
            <button
              type="button"
              onClick={() => handleBackendModeChange('custom')}
              aria-pressed={settings.backendMode === 'custom'}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                settings.backendMode === 'custom'
                  ? 'bg-white dark:bg-[#1B1B26] text-zinc-950 dark:text-zinc-50 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
              }`}
            >
              Servidor externo (Python Flask)
            </button>
          </div>
        </div>

        {settings.backendMode === 'integrated' ? (
          <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50 dark:bg-[#14141D] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
                  Servidor integrado e banco SQLite ativos
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  As rotas <span className="font-mono">/api/*</span> são atendidas na mesma origem e gravadas em <span className="font-mono">data/devcopilot.db</span>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleTestConnection()}
              disabled={testing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap shrink-0"
            >
              {testing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Testar conexão</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSaveUrl} className="space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="backend-url-input"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                URL do backend Python Flask (ou defina VITE_API_BASE_URL)
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="backend-url-input"
                  type="url"
                  value={apiUrlInput}
                  onChange={(e) => setApiUrlInput(e.target.value)}
                  placeholder="Ex.: http://localhost:5000"
                  className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#14141D] px-3.5 py-2.5 font-mono text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="submit"
                    className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap"
                  >
                    Salvar URL
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleTestConnection()}
                    disabled={testing}
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap"
                  >
                    {testing ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Wifi className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>Testar conexão</span>
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {(testFeedback || connectionMessage) && (
          <div
            role="status"
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
              (testFeedback?.ok ?? connectionStatus === 'connected')
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200'
            }`}
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{testFeedback?.message ?? connectionMessage}</span>
          </div>
        )}
      </section>

      {/* AI Model & Interface preferences */}
      <section
        aria-labelledby="settings-preferences-heading"
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-5 sm:p-6 space-y-6"
      >
        <h3
          id="settings-preferences-heading"
          className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
        >
          Modelo de IA e preferências da interface
        </h3>

        <div className="space-y-1.5 max-w-md">
          <label
            htmlFor="settings-model-select"
            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            Modelo de IA utilizado (enviado ao backend)
          </label>
          <select
            id="settings-model-select"
            value={settings.model}
            onChange={(e) => {
              updateSettings({ model: e.target.value });
              showToast(`Modelo alterado para ${e.target.value}.`, 'success');
            }}
            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700/80 bg-white dark:bg-[#14141D] px-3.5 py-2.5 font-mono text-sm text-zinc-900 dark:text-zinc-100 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
          >
            {AI_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {AI_MODELS.find((m) => m.id === settings.model)?.description}
          </p>
        </div>

        <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 border-t border-zinc-200 dark:border-zinc-800/80">
          {/* Theme */}
          <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
                Tema da interface
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Alterne entre o modo escuro padrão e o modo claro.
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-[#0D0D13] p-1 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'dark' })}
                aria-pressed={settings.theme === 'dark'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  settings.theme === 'dark'
                    ? 'bg-white dark:bg-[#1B1B26] text-zinc-950 dark:text-zinc-50 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Escuro</span>
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'light' })}
                aria-pressed={settings.theme === 'light'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  settings.theme === 'light'
                    ? 'bg-white dark:bg-[#1B1B26] text-zinc-950 dark:text-zinc-50 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Claro</span>
              </button>
            </div>
          </div>

          {/* Compact mode */}
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="space-y-0.5">
              <label
                htmlFor="compact-mode-switch"
                className="text-sm font-medium text-zinc-950 dark:text-zinc-50"
              >
                Modo compacto
              </label>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Reduz o espaçamento vertical nas páginas para exibir mais conteúdo.
              </p>
            </div>
            <button
              id="compact-mode-switch"
              type="button"
              role="switch"
              aria-checked={settings.compactMode}
              onClick={() => updateSettings({ compactMode: !settings.compactMode })}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                settings.compactMode
                  ? 'border-violet-600 bg-violet-600'
                  : 'border-zinc-300 dark:border-zinc-700 bg-zinc-200 dark:bg-zinc-800'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.compactMode ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Save history */}
          <div className="flex items-center justify-between gap-4 pt-4">
            <div className="space-y-0.5">
              <label
                htmlFor="save-history-switch"
                className="text-sm font-medium text-zinc-950 dark:text-zinc-50"
              >
                Salvar histórico no banco de dados
              </label>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Armazena conversas e análises automaticamente no banco SQLite do servidor.
              </p>
            </div>
            <button
              id="save-history-switch"
              type="button"
              role="switch"
              aria-checked={settings.saveHistory}
              onClick={() => updateSettings({ saveHistory: !settings.saveHistory })}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                settings.saveHistory
                  ? 'border-violet-600 bg-violet-600'
                  : 'border-zinc-300 dark:border-zinc-700 bg-zinc-200 dark:bg-zinc-800'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.saveHistory ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* System info & endpoints */}
      <section
        aria-labelledby="settings-system-heading"
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3
            id="settings-system-heading"
            className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
          >
            Informações do sistema
          </h3>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restaurar padrões</span>
          </button>
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50 dark:bg-[#14141D] p-3.5">
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">Versão do aplicativo</dt>
            <dd className="mt-1 font-mono font-medium text-zinc-950 dark:text-zinc-50 tabular-nums">
              v{APP_VERSION}
            </dd>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50 dark:bg-[#14141D] p-3.5">
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">Destino do backend</dt>
            <dd className="mt-1 truncate font-mono font-medium text-zinc-950 dark:text-zinc-50">
              {settings.backendMode === 'integrated'
                ? 'Integrado (/api/*)'
                : settings.apiBaseUrl || 'Não configurado'}
            </dd>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50 dark:bg-[#14141D] p-3.5">
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">Banco de dados</dt>
            <dd className="mt-1 truncate font-mono font-medium text-zinc-950 dark:text-zinc-50">
              {settings.backendMode === 'integrated' ? 'SQLite (data/devcopilot.db)' : 'Externo'}
            </dd>
          </div>
        </dl>

        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Endpoints ativos na API
          </h4>
          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800/80">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-zinc-100/80 dark:bg-[#14141D] text-zinc-600 dark:text-zinc-400">
                <tr>
                  <th className="border-b border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 font-semibold">
                    Método
                  </th>
                  <th className="border-b border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 font-semibold">
                    Endpoint
                  </th>
                  <th className="border-b border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 font-semibold">
                    Finalidade
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/70">
                {BACKEND_ENDPOINTS.map((ep) => (
                  <tr key={`${ep.method}-${ep.path}`}>
                    <td className="px-3.5 py-2.5 font-mono font-semibold text-violet-600 dark:text-violet-400 whitespace-nowrap">
                      {ep.method}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                      {ep.path}
                    </td>
                    <td className="px-3.5 py-2.5 text-zinc-600 dark:text-zinc-400">
                      {ep.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Restaurar configurações padrão"
        description="Tem certeza de que deseja restaurar o modo de backend, o modelo de IA, o tema e todas as preferências para os valores padrão?"
        confirmLabel="Restaurar padrões"
        cancelLabel="Cancelar"
        destructive
        onConfirm={handleConfirmRestore}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
