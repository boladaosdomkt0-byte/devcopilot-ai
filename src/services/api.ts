import type {
  BackendMode,
  ChatRequest,
  ChatResponse,
  DebugRequest,
  DebugResponse,
  DeleteHistoryResponse,
  ExplainRequest,
  ExplainResponse,
  GenerateRequest,
  GenerateResponse,
  HistoryDetailResponse,
  HistoryItem,
  HistoryResponse,
  TutorRequest,
  TutorResponse,
} from '../types';
import { loadSettings, normalizeBaseUrl } from './settings-store';

export type ApiErrorType = 'not_configured' | 'network' | 'http' | 'invalid_response';

export class ApiError extends Error {
  readonly type: ApiErrorType;
  readonly status?: number;
  readonly details?: string;

  constructor(type: ApiErrorType, message: string, status?: number, details?: string) {
    super(message);
    this.name = 'ApiError';
    this.type = type;
    this.status = status;
    this.details = details;
  }
}

export interface ApiClientOptions {
  backendMode?: BackendMode;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export const BACKEND_ENDPOINTS = [
  { method: 'GET', path: '/api/health', description: 'Status do servidor e banco de dados SQLite' },
  { method: 'POST', path: '/api/chat', description: 'Conversa contextualizada com histórico e escolha de modelo' },
  { method: 'POST', path: '/api/generate', description: 'Geração de código por linguagem e nível de complexidade' },
  { method: 'POST', path: '/api/debug', description: 'Análise de código e mensagem de erro com correção sugerida' },
  { method: 'POST', path: '/api/explain', description: 'Explicação passo a passo, lógica, funções e resumo' },
  { method: 'POST', path: '/api/tutor', description: 'Tutoria interativa por linguagem, nível e modo de estudo' },
  { method: 'GET', path: '/api/history', description: 'Listagem de conversas e análises salvas no banco de dados' },
  { method: 'GET', path: '/api/history/:id', description: 'Detalhes de uma conversa ou análise salva' },
  { method: 'DELETE', path: '/api/history/:id', description: 'Exclusão de um registro específico do histórico' },
] as const;

function resolveTarget(options?: ApiClientOptions): { mode: BackendMode; baseUrl: string } {
  const settings = loadSettings();
  const mode: BackendMode =
    options?.backendMode ??
    (typeof options?.baseUrl === 'string' ? 'custom' : settings.backendMode);

  if (mode === 'integrated') {
    return { mode: 'integrated', baseUrl: '' };
  }

  const rawUrl = typeof options?.baseUrl === 'string' ? options.baseUrl : settings.apiBaseUrl;
  return { mode: 'custom', baseUrl: normalizeBaseUrl(rawUrl) };
}

/**
 * CAMADA DE INTEGRAÇÃO BACKEND:
 * - No modo 'integrated' (padrão), as requisições vão para a mesma origem (`/api/*`),
 *   atendidas pelo servidor Express + banco SQLite + IA no backend.
 * - No modo 'custom', as requisições apontam para a URL externa configurada (ex.: Python Flask).
 */
async function requestJson<T>(
  path: string,
  init: RequestInit,
  validate: (data: unknown) => T,
  options?: ApiClientOptions,
): Promise<T> {
  const target = resolveTarget(options);

  if (target.mode === 'custom' && !target.baseUrl) {
    throw new ApiError(
      'not_configured',
      'Backend externo não configurado. Informe a URL do servidor nas Configurações ou ative o backend integrado.',
    );
  }

  const fetchFn = options?.fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== 'function') {
    throw new ApiError('network', 'Cliente HTTP indisponível neste ambiente.');
  }

  let response: Response;
  try {
    response = await fetchFn(`${target.baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(init.headers ?? {}),
      },
    });
  } catch (err) {
    const details = err instanceof Error ? err.message : undefined;
    throw new ApiError(
      'network',
      'Não foi possível conectar ao servidor backend. Verifique se o servidor está ativo.',
      undefined,
      details,
    );
  }

  if (!response.ok) {
    let errorMessage = `O servidor retornou erro HTTP ${response.status}.`;
    let details: string | undefined;
    try {
      const text = await response.text();
      if (text) {
        details = text;
        try {
          const json = JSON.parse(text) as { error?: string; message?: string };
          if (typeof json.error === 'string' && json.error.trim()) {
            errorMessage = json.error;
          } else if (typeof json.message === 'string' && json.message.trim()) {
            errorMessage = json.message;
          }
        } catch {
          // resposta não é JSON; mantém texto bruto em details
        }
      }
    } catch {
      // ignora falha ao ler corpo de erro
    }
    throw new ApiError('http', errorMessage, response.status, details);
  }

  let parsed: unknown;
  try {
    parsed = await response.json();
  } catch (err) {
    const details = err instanceof Error ? err.message : undefined;
    throw new ApiError(
      'invalid_response',
      'O backend retornou uma resposta inválida (JSON malformado).',
      response.status,
      details,
    );
  }

  return validate(parsed);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

export async function sendChatMessage(
  payload: ChatRequest,
  options?: ApiClientOptions,
): Promise<ChatResponse> {
  return requestJson(
    '/api/chat',
    { method: 'POST', body: JSON.stringify(payload) },
    (data) => {
      if (!isRecord(data) || typeof data.reply !== 'string') {
        throw new ApiError(
          'invalid_response',
          'Resposta inválida do endpoint /api/chat: campo "reply" ausente.',
        );
      }
      return {
        reply: data.reply,
        conversationId: typeof data.conversationId === 'string' ? data.conversationId : undefined,
        title: typeof data.title === 'string' ? data.title : undefined,
        createdAt: typeof data.createdAt === 'string' ? data.createdAt : undefined,
      };
    },
    options,
  );
}

export async function generateCode(
  payload: GenerateRequest,
  options?: ApiClientOptions,
): Promise<GenerateResponse> {
  return requestJson(
    '/api/generate',
    { method: 'POST', body: JSON.stringify(payload) },
    (data) => {
      if (!isRecord(data) || typeof data.code !== 'string') {
        throw new ApiError(
          'invalid_response',
          'Resposta inválida do endpoint /api/generate: campo "code" ausente.',
        );
      }
      return {
        code: data.code,
        language:
          typeof data.language === 'string'
            ? (data.language as GenerateResponse['language'])
            : payload.language,
        explanation: typeof data.explanation === 'string' ? data.explanation : undefined,
        summary: typeof data.summary === 'string' ? data.summary : undefined,
      };
    },
    options,
  );
}

export async function debugCode(
  payload: DebugRequest,
  options?: ApiClientOptions,
): Promise<DebugResponse> {
  return requestJson(
    '/api/debug',
    { method: 'POST', body: JSON.stringify(payload) },
    (data) => {
      if (
        !isRecord(data) ||
        typeof data.problemIdentified !== 'string' ||
        typeof data.fixedCode !== 'string'
      ) {
        throw new ApiError(
          'invalid_response',
          'Resposta inválida do endpoint /api/debug: campos obrigatórios ausentes.',
        );
      }
      return {
        problemIdentified: data.problemIdentified,
        possibleCause: typeof data.possibleCause === 'string' ? data.possibleCause : '',
        explanation: typeof data.explanation === 'string' ? data.explanation : '',
        fixSuggestion: typeof data.fixSuggestion === 'string' ? data.fixSuggestion : '',
        fixedCode: data.fixedCode,
        recommendations: asStringArray(data.recommendations),
      };
    },
    options,
  );
}

export async function explainCode(
  payload: ExplainRequest,
  options?: ApiClientOptions,
): Promise<ExplainResponse> {
  return requestJson(
    '/api/explain',
    { method: 'POST', body: JSON.stringify(payload) },
    (data) => {
      if (!isRecord(data) || typeof data.logicExplanation !== 'string') {
        throw new ApiError(
          'invalid_response',
          'Resposta inválida do endpoint /api/explain: campo "logicExplanation" ausente.',
        );
      }
      const functionsExplanation = Array.isArray(data.functionsExplanation)
        ? data.functionsExplanation
            .filter(
              (fn): fn is { name: string; description: string } =>
                isRecord(fn) && typeof fn.name === 'string' && typeof fn.description === 'string',
            )
        : [];

      return {
        stepByStep: asStringArray(data.stepByStep),
        logicExplanation: data.logicExplanation,
        functionsExplanation,
        finalSummary: typeof data.finalSummary === 'string' ? data.finalSummary : '',
      };
    },
    options,
  );
}

export async function askTutor(
  payload: TutorRequest,
  options?: ApiClientOptions,
): Promise<TutorResponse> {
  return requestJson(
    '/api/tutor',
    { method: 'POST', body: JSON.stringify(payload) },
    (data) => {
      if (!isRecord(data) || typeof data.answer !== 'string') {
        throw new ApiError(
          'invalid_response',
          'Resposta inválida do endpoint /api/tutor: campo "answer" ausente.',
        );
      }
      return {
        answer: data.answer,
      };
    },
    options,
  );
}

function normalizeHistoryItem(raw: unknown): HistoryItem | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.title !== 'string') {
    return null;
  }
  const validTypes = new Set(['chat', 'generator', 'debug', 'explain', 'tutor']);
  const type = typeof raw.type === 'string' && validTypes.has(raw.type)
    ? (raw.type as HistoryItem['type'])
    : 'chat';

  return {
    id: raw.id,
    title: raw.title,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    type,
    preview: typeof raw.preview === 'string' ? raw.preview : undefined,
    language: typeof raw.language === 'string' ? raw.language : undefined,
  };
}

export async function fetchHistory(options?: ApiClientOptions): Promise<HistoryResponse> {
  return requestJson(
    '/api/history',
    { method: 'GET' },
    (data) => {
      const rawItems = Array.isArray(data)
        ? data
        : isRecord(data) && Array.isArray(data.items)
          ? data.items
          : null;

      if (!rawItems) {
        throw new ApiError(
          'invalid_response',
          'Resposta inválida do endpoint /api/history: lista "items" ausente.',
        );
      }

      const items = rawItems
        .map(normalizeHistoryItem)
        .filter((item): item is HistoryItem => item !== null);

      return { items };
    },
    options,
  );
}

export async function fetchHistoryDetail(
  id: string,
  options?: ApiClientOptions,
): Promise<HistoryDetailResponse> {
  return requestJson(
    `/api/history/${encodeURIComponent(id)}`,
    { method: 'GET' },
    (data) => {
      const base = normalizeHistoryItem(data);
      if (!base || !isRecord(data)) {
        throw new ApiError(
          'invalid_response',
          'Resposta inválida ao carregar detalhes do histórico.',
        );
      }

      const messages = Array.isArray(data.messages)
        ? data.messages.filter(
            (m): m is NonNullable<HistoryDetailResponse['messages']>[number] =>
              isRecord(m) &&
              typeof m.id === 'string' &&
              (m.role === 'user' || m.role === 'assistant') &&
              typeof m.content === 'string',
          )
        : undefined;

      return {
        ...base,
        payload: isRecord(data.payload) ? data.payload : undefined,
        messages,
      };
    },
    options,
  );
}

export async function deleteHistoryItem(
  id: string,
  options?: ApiClientOptions,
): Promise<DeleteHistoryResponse> {
  return requestJson(
    `/api/history/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    (data) => {
      if (!isRecord(data)) {
        return { deleted: true, id };
      }
      return {
        deleted: typeof data.deleted === 'boolean' ? data.deleted : true,
        id: typeof data.id === 'string' ? data.id : id,
      };
    },
    options,
  );
}
