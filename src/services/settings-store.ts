import type { AppSettings, BackendMode, ThemeMode } from '../types';

export const SETTINGS_STORAGE_KEY = 'devcopilot_ai_settings_v1';

export function getEnvApiBaseUrl(): string {
  try {
    const meta = import.meta as unknown as { env?: Record<string, string | undefined> };
    return (meta?.env?.VITE_API_BASE_URL ?? '').trim();
  } catch {
    return '';
  }
}

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function getDefaultSettings(): AppSettings {
  const envUrl = normalizeBaseUrl(getEnvApiBaseUrl());
  return {
    backendMode: envUrl ? 'custom' : 'integrated',
    apiBaseUrl: envUrl,
    model: 'gemini-3.1-flash-lite',
    theme: 'dark',
    compactMode: false,
    saveHistory: true,
  };
}

export function loadSettings(): AppSettings {
  const defaults = getDefaultSettings();
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return defaults;
  }

  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return defaults;
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const theme: ThemeMode = parsed.theme === 'light' ? 'light' : 'dark';
    const apiBaseUrl =
      typeof parsed.apiBaseUrl === 'string'
        ? normalizeBaseUrl(parsed.apiBaseUrl)
        : defaults.apiBaseUrl;

    const hasExplicitMode = parsed.backendMode === 'integrated' || parsed.backendMode === 'custom';
    const backendMode: BackendMode = hasExplicitMode
      ? (parsed.backendMode as BackendMode)
      : apiBaseUrl
        ? 'custom'
        : 'integrated';

    let model =
      typeof parsed.model === 'string' && parsed.model.trim()
        ? parsed.model.trim()
        : defaults.model;

    // Migração suave de sessões anteriores sem backendMode definido
    if (!hasExplicitMode && backendMode === 'integrated' && model === 'gpt-4o-mini') {
      model = 'gemini-4-hydrogen';
    }

    return {
      backendMode,
      apiBaseUrl,
      model,
      theme,
      compactMode: typeof parsed.compactMode === 'boolean' ? parsed.compactMode : defaults.compactMode,
      saveHistory: typeof parsed.saveHistory === 'boolean' ? parsed.saveHistory : defaults.saveHistory,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: AppSettings): AppSettings {
  const normalized: AppSettings = {
    ...settings,
    apiBaseUrl: normalizeBaseUrl(settings.apiBaseUrl),
  };

  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
  }

  return normalized;
}

export function resetSettings(): AppSettings {
  const defaults = getDefaultSettings();
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    localStorage.removeItem(SETTINGS_STORAGE_KEY);
  }
  return defaults;
}

export function applyThemeClass(theme: ThemeMode): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}
