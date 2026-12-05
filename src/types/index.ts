export const PROGRAMMING_LANGUAGES = [
  'Python',
  'JavaScript',
  'TypeScript',
  'HTML',
  'CSS',
  'Java',
  'C#',
  'PHP',
  'SQL',
] as const;

export type ProgrammingLanguage = (typeof PROGRAMMING_LANGUAGES)[number];

export const COMPLEXITY_LEVELS = [
  'Iniciante',
  'Intermediário',
  'Avançado',
] as const;

export type ComplexityLevel = (typeof COMPLEXITY_LEVELS)[number];

export type TutorMode = 'question' | 'example' | 'concept' | 'exercise';

export interface TutorModeOption {
  id: TutorMode;
  label: string;
  placeholder: string;
  description: string;
}

export const TUTOR_MODES: TutorModeOption[] = [
  {
    id: 'question',
    label: 'Fazer pergunta',
    placeholder: 'Ex.: Qual a diferença entre async/await e Promises em JavaScript?',
    description: 'Tire dúvidas pontuais sobre sintaxe, arquitetura ou boas práticas.',
  },
  {
    id: 'example',
    label: 'Pedir exemplo',
    placeholder: 'Ex.: Mostre um exemplo prático de decoradores em Python com Flask.',
    description: 'Receba exemplos comentados e aplicados ao seu nível atual.',
  },
  {
    id: 'concept',
    label: 'Aprender conceito',
    placeholder: 'Ex.: Explique injeção de dependência e quando devo utilizá-la.',
    description: 'Compreenda fundamentos e conceitos essenciais passo a passo.',
  },
  {
    id: 'exercise',
    label: 'Pedir exercício',
    placeholder: 'Ex.: Crie um desafio prático sobre manipulação de listas e dicionários.',
    description: 'Pratique com exercícios guiados, critérios e dicas de solução.',
  },
];

export type HistoryToolType = 'chat' | 'generator' | 'debug' | 'explain' | 'tutor';

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
}

export interface ChatConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ChatRequest {
  message: string;
  history: Array<{ role: ChatRole; content: string }>;
  conversationId?: string;
  model: string;
  saveHistory: boolean;
}

export interface ChatResponse {
  reply: string;
  conversationId?: string;
  title?: string;
  createdAt?: string;
}

export interface GenerateRequest {
  description: string;
  language: ProgrammingLanguage;
  complexity: ComplexityLevel;
  model: string;
}

export interface GenerateResponse {
  code: string;
  language: ProgrammingLanguage;
  explanation?: string;
  summary?: string;
}

export interface DebugRequest {
  code: string;
  error: string;
  language: ProgrammingLanguage;
  model: string;
}

export interface DebugResponse {
  problemIdentified: string;
  possibleCause: string;
  explanation: string;
  fixSuggestion: string;
  fixedCode: string;
  recommendations: string[];
}

export interface ExplainRequest {
  code: string;
  language: ProgrammingLanguage;
  model: string;
}

export interface ExplainFunctionItem {
  name: string;
  description: string;
}

export interface ExplainResponse {
  stepByStep: string[];
  logicExplanation: string;
  functionsExplanation: ExplainFunctionItem[];
  finalSummary: string;
}

export interface TutorRequest {
  language: ProgrammingLanguage;
  level: ComplexityLevel;
  mode: TutorMode;
  question: string;
  model: string;
}

export interface TutorResponse {
  answer: string;
}

export interface HistoryItem {
  id: string;
  title: string;
  createdAt: string;
  type: HistoryToolType;
  preview?: string;
  language?: ProgrammingLanguage | string;
}

export interface HistoryResponse {
  items: HistoryItem[];
}

export interface DeleteHistoryResponse {
  deleted: boolean;
  id?: string;
}

export interface HistoryDetailResponse extends HistoryItem {
  payload?: Record<string, unknown>;
  messages?: Array<{
    id: string;
    conversationId: string;
    role: ChatRole;
    content: string;
    createdAt: string;
  }>;
}

export type ThemeMode = 'dark' | 'light';

export type BackendMode = 'integrated' | 'custom';

export interface AIModelOption {
  id: string;
  label: string;
  description: string;
}

export const AI_MODELS: AIModelOption[] = [
  {
    id: 'gemini-3.1-flash-lite',
    label: 'gemini-3.1-flash-lite (Rápido / Integrado)',
    description: 'Modelo padrão de baixa latência para chat, geração de código, debug e tutoria.',
  },
  {
    id: 'gemini-4-hydrogen',
    label: 'gemini-4-hydrogen (Integrado)',
    description: 'Modelo avançado conectado ao backend integrado para análises detalhadas.',
  },
  {
    id: 'gpt-4o-mini',
    label: 'gpt-4o-mini (OpenAI / Flask)',
    description: 'Para uso com servidor Flask externo ou OPENAI_API_KEY configurada no servidor.',
  },
  {
    id: 'gpt-4o',
    label: 'gpt-4o (OpenAI / Flask)',
    description: 'Para uso com servidor Flask externo ou OPENAI_API_KEY configurada no servidor.',
  },
];

export interface AppSettings {
  backendMode: BackendMode;
  apiBaseUrl: string;
  model: string;
  theme: ThemeMode;
  compactMode: boolean;
  saveHistory: boolean;
}

export type BackendConnectionStatus = 'not_configured' | 'connected' | 'error' | 'checking';
