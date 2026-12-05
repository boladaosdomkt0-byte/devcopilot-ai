import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { ApiError, fetchHistory } from '../services/api';
import {
  applyThemeClass,
  loadSettings,
  normalizeBaseUrl,
  resetSettings,
  saveSettings,
} from '../services/settings-store';
import type { AppSettings, BackendConnectionStatus, BackendMode } from '../types';

interface SettingsContextValue {
  settings: AppSettings;
  connectionStatus: BackendConnectionStatus;
  connectionMessage: string | null;
  updateSettings: (partial: Partial<AppSettings>) => AppSettings;
  restoreDefaults: () => AppSettings;
  testConnection: (override?: {
    backendMode?: BackendMode;
    url?: string;
  }) => Promise<{ ok: boolean; message: string }>;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [connectionStatus, setConnectionStatus] = useState<BackendConnectionStatus>(() => {
    const initial = loadSettings();
    return initial.backendMode === 'integrated' || initial.apiBaseUrl
      ? 'checking'
      : 'not_configured';
  });
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null);

  useEffect(() => {
    applyThemeClass(settings.theme);
  }, [settings.theme]);

  const testConnection = useCallback(
    async (override?: {
      backendMode?: BackendMode;
      url?: string;
    }): Promise<{ ok: boolean; message: string }> => {
      const mode = override?.backendMode ?? settings.backendMode;
      const targetUrl = normalizeBaseUrl(override?.url ?? settings.apiBaseUrl);

      if (mode === 'custom' && !targetUrl) {
        setConnectionStatus('not_configured');
        const msg = 'Nenhuma URL de backend externo configurada.';
        setConnectionMessage(msg);
        return { ok: false, message: msg };
      }

      setConnectionStatus('checking');
      setConnectionMessage(
        mode === 'integrated'
          ? 'Verificando servidor integrado e banco SQLite...'
          : 'Testando conexão com o servidor externo...',
      );
      try {
        const result = await fetchHistory({
          backendMode: mode,
          baseUrl: mode === 'custom' ? targetUrl : undefined,
        });
        setConnectionStatus('connected');
        const msg = `Conexão ativa (${result.items.length} ${
          result.items.length === 1 ? 'registro no banco' : 'registros no banco'
        }).`;
        setConnectionMessage(msg);
        return { ok: true, message: msg };
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : 'Falha inesperada ao testar conexão com o backend.';
        setConnectionStatus(
          err instanceof ApiError && err.type === 'not_configured' ? 'not_configured' : 'error',
        );
        setConnectionMessage(message);
        return { ok: false, message };
      }
    },
    [settings.backendMode, settings.apiBaseUrl],
  );

  useEffect(() => {
    if (settings.backendMode === 'custom' && !settings.apiBaseUrl) {
      setConnectionStatus('not_configured');
      setConnectionMessage(null);
      return;
    }
    void testConnection({ backendMode: settings.backendMode, url: settings.apiBaseUrl });
  }, [settings.backendMode, settings.apiBaseUrl, testConnection]);

  const updateSettings = useCallback((partial: Partial<AppSettings>): AppSettings => {
    let nextState: AppSettings = loadSettings();
    setSettings((prev) => {
      nextState = saveSettings({ ...prev, ...partial });
      return nextState;
    });
    return nextState;
  }, []);

  const restoreDefaults = useCallback((): AppSettings => {
    const defaults = resetSettings();
    setSettings(defaults);
    setConnectionStatus(
      defaults.backendMode === 'integrated' || defaults.apiBaseUrl
        ? 'checking'
        : 'not_configured',
    );
    setConnectionMessage(null);
    return defaults;
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        connectionStatus,
        connectionMessage,
        updateSettings,
        restoreDefaults,
        testConnection,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings deve ser utilizado dentro de SettingsProvider.');
  }
  return ctx;
}
