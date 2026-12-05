import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ChatRole,
  ComplexityLevel,
  DebugResponse,
  ExplainResponse,
  GenerateResponse,
  ProgrammingLanguage,
  TutorMode,
} from '../types/index.ts';

export class AiServiceError extends Error {
  readonly status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = 'AiServiceError';
    this.status = status;
  }
}

const DEFAULT_GEMINI_MODEL = 'gemini-3.1-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey) {
    throw new AiServiceError(
      'Chave GEMINI_API_KEY não configurada no servidor. Configure-a em Settings > Secrets.',
      503,
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isOpenAiModel(model: string): boolean {
  const m = model.trim().toLowerCase();
  return m.startsWith('gpt-') || m.startsWith('o1') || m.startsWith('o3') || m.startsWith('o4');
}

function resolveGeminiModel(requestedModel?: string): string {
  const m = (requestedModel ?? '').trim();
  if (!m) return DEFAULT_GEMINI_MODEL;
  if (m === 'gemini-3.1-flash-lite' || m === 'gemini-4-hydrogen') return m;
  if (isOpenAiModel(m)) {
    throw new AiServiceError(
      `O modelo "${m}" requer OPENAI_API_KEY no servidor ou um backend Flask externo. Selecione "gemini-3.1-flash-lite" nas Configurações para usar o backend integrado.`,
      400,
    );
  }
  return DEFAULT_GEMINI_MODEL;
}

function getThinkingLevel(model: string, preferMedium = false): ThinkingLevel {
  if (model === 'gemini-3.1-flash-lite') {
    return ThinkingLevel.MINIMAL;
  }
  return preferMedium ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW;
}

async function callOpenAiIfConfigured(params: {
  model: string;
  systemPrompt: string;
  messages: Array<{ role: ChatRole; content: string }>;
  jsonMode?: boolean;
}): Promise<string | null> {
  if (!isOpenAiModel(params.model)) return null;
  const openAiKey = (process.env.OPENAI_API_KEY ?? '').trim();
  if (!openAiKey) {
    return null;
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openAiKey}`,
    },
    body: JSON.stringify({
      model: params.model,
      messages: [
        { role: 'system', content: params.systemPrompt },
        ...params.messages,
      ],
      ...(params.jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new AiServiceError(
      `Erro na API da OpenAI (HTTP ${response.status})${errText ? `: ${errText.slice(0, 200)}` : ''}`,
      502,
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new AiServiceError('A API da OpenAI retornou uma resposta vazia.', 502);
  }
  return content;
}

function mapGeminiError(err: unknown): AiServiceError {
  if (err instanceof AiServiceError) return err;
  const msg = err instanceof Error ? err.message : 'Erro ao consultar o modelo de IA.';
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
    return new AiServiceError(
      'Chave de API inválida ou sem permissão. Verifique GEMINI_API_KEY em Settings > Secrets.',
      403,
    );
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return new AiServiceError(
      'Limite de requisições atingido no provedor de IA. Aguarde alguns instantes e tente novamente.',
      429,
    );
  }
  return new AiServiceError(`Falha na geração de resposta pela IA: ${msg}`, 502);
}

function parseJsonStrict<T>(rawText: string | undefined, fallbackMsg: string): T {
  const cleaned = (rawText ?? '').trim();
  if (!cleaned) {
    throw new AiServiceError(fallbackMsg, 502);
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const stripped = cleaned.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    try {
      return JSON.parse(stripped) as T;
    } catch {
      throw new AiServiceError(fallbackMsg, 502);
    }
  }
}

export async function runChatAI(params: {
  message: string;
  history: Array<{ role: ChatRole; content: string }>;
  model: string;
}): Promise<string> {
  const systemInstruction =
    'Você é o DevCopilot AI, um assistente sênior de engenharia de software em português do Brasil (pt-BR). Responda de forma objetiva, clara e prática, usando Markdown bem estruturado e blocos de código com a linguagem especificada (ex.: ```python, ```ts).';

  const openAiReply = await callOpenAiIfConfigured({
    model: params.model,
    systemPrompt: systemInstruction,
    messages: [...params.history, { role: 'user', content: params.message }],
  });
  if (openAiReply !== null) {
    return openAiReply;
  }

  const geminiModel = resolveGeminiModel(params.model);
  const ai = getGeminiClient();

  try {
    const contents = [
      ...params.history.slice(-16).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
      {
        role: 'user',
        parts: [{ text: params.message }],
      },
    ];

    const response = await ai.models.generateContent({
      model: geminiModel,
      contents,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: getThinkingLevel(geminiModel) },
      },
    });

    const reply = (response.text ?? '').trim();
    if (!reply) {
      throw new AiServiceError('O modelo não retornou conteúdo para a mensagem.', 502);
    }
    return reply;
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function runGenerateAI(params: {
  description: string;
  language: ProgrammingLanguage;
  complexity: ComplexityLevel;
  model: string;
}): Promise<GenerateResponse> {
  const systemInstruction =
    'Você é o módulo Gerador de Código do DevCopilot AI. Gere código limpo, idiomático e funcional em português do Brasil para comentários e explicações. No campo "code", retorne APENAS o código-fonte puro sem cercas markdown (sem ```).';

  const prompt = `Gere um código na linguagem ${params.language} com nível de complexidade ${params.complexity} atendendo à seguinte especificação:\n\n${params.description}\n\nRetorne JSON com os campos: "code" (código puro), "summary" (resumo de 1 frase em português) e "explanation" (explicação clara em português).`;

  const openAiRaw = await callOpenAiIfConfigured({
    model: params.model,
    systemPrompt: systemInstruction,
    messages: [{ role: 'user', content: prompt }],
    jsonMode: true,
  });

  if (openAiRaw !== null) {
    const parsed = parseJsonStrict<{ code?: string; summary?: string; explanation?: string }>(
      openAiRaw,
      'Resposta JSON inválida ao gerar código.',
    );
    if (!parsed.code) {
      throw new AiServiceError('O modelo não retornou o código gerado.', 502);
    }
    return {
      code: parsed.code,
      language: params.language,
      summary: parsed.summary,
      explanation: parsed.explanation,
    };
  }

  const geminiModel = resolveGeminiModel(params.model);
  const ai = getGeminiClient();

  try {
    const response = await ai.models.generateContent({
      model: geminiModel,
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: getThinkingLevel(geminiModel) },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            code: {
              type: Type.STRING,
              description: 'Código-fonte puro na linguagem solicitada, sem crases markdown.',
            },
            summary: {
              type: Type.STRING,
              description: 'Resumo breve em português do que o código faz.',
            },
            explanation: {
              type: Type.STRING,
              description: 'Explicação clara em português sobre como o código funciona.',
            },
          },
          required: ['code', 'summary', 'explanation'],
        },
      },
    });

    const parsed = parseJsonStrict<{ code?: string; summary?: string; explanation?: string }>(
      response.text,
      'Não foi possível interpretar o código gerado pelo modelo.',
    );

    if (!parsed.code) {
      throw new AiServiceError('O modelo retornou um código vazio.', 502);
    }

    return {
      code: parsed.code,
      language: params.language,
      summary: parsed.summary,
      explanation: parsed.explanation,
    };
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function runDebugAI(params: {
  code: string;
  error: string;
  language: ProgrammingLanguage;
  model: string;
}): Promise<DebugResponse> {
  const systemInstruction =
    'Você é o módulo Debug IA do DevCopilot AI. Analise código e mensagens de erro com precisão técnica, respondendo em português do Brasil. No campo "fixedCode", retorne APENAS o código corrigido puro sem crases markdown.';

  const prompt = `Linguagem: ${params.language}\n\nMensagem de erro:\n${params.error}\n\nCódigo:\n${params.code}\n\nRetorne JSON estruturado com: problemIdentified, possibleCause, explanation, fixSuggestion, fixedCode (código corrigido completo sem crases markdown) e recommendations (array de strings).`;

  const openAiRaw = await callOpenAiIfConfigured({
    model: params.model,
    systemPrompt: systemInstruction,
    messages: [{ role: 'user', content: prompt }],
    jsonMode: true,
  });

  if (openAiRaw !== null) {
    const parsed = parseJsonStrict<Partial<DebugResponse>>(
      openAiRaw,
      'Resposta JSON inválida na análise de debug.',
    );
    if (!parsed.problemIdentified || !parsed.fixedCode) {
      throw new AiServiceError('Diagnóstico incompleto retornado pelo modelo.', 502);
    }
    return {
      problemIdentified: parsed.problemIdentified,
      possibleCause: parsed.possibleCause ?? '',
      explanation: parsed.explanation ?? '',
      fixSuggestion: parsed.fixSuggestion ?? '',
      fixedCode: parsed.fixedCode,
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
    };
  }

  const geminiModel = resolveGeminiModel(params.model);
  const ai = getGeminiClient();

  try {
    const response = await ai.models.generateContent({
      model: geminiModel,
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: getThinkingLevel(geminiModel, true) },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            problemIdentified: { type: Type.STRING },
            possibleCause: { type: Type.STRING },
            explanation: { type: Type.STRING },
            fixSuggestion: { type: Type.STRING },
            fixedCode: { type: Type.STRING },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'problemIdentified',
            'possibleCause',
            'explanation',
            'fixSuggestion',
            'fixedCode',
            'recommendations',
          ],
        },
      },
    });

    const parsed = parseJsonStrict<Partial<DebugResponse>>(
      response.text,
      'Não foi possível interpretar o diagnóstico retornado pela IA.',
    );

    if (!parsed.problemIdentified || !parsed.fixedCode) {
      throw new AiServiceError('O diagnóstico retornado está incompleto.', 502);
    }

    return {
      problemIdentified: parsed.problemIdentified,
      possibleCause: parsed.possibleCause ?? '',
      explanation: parsed.explanation ?? '',
      fixSuggestion: parsed.fixSuggestion ?? '',
      fixedCode: parsed.fixedCode,
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
    };
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function runExplainAI(params: {
  code: string;
  language: ProgrammingLanguage;
  model: string;
}): Promise<ExplainResponse> {
  const systemInstruction =
    'Você é o módulo Explicador de Código do DevCopilot AI. Explique códigos de forma didática e clara em português do Brasil.';

  const prompt = `Explique o seguinte código escrito em ${params.language}:\n\n${params.code}\n\nRetorne JSON estruturado com: stepByStep (lista de passos), logicExplanation (texto), functionsExplanation (lista de objetos { name, description }) e finalSummary (texto).`;

  const openAiRaw = await callOpenAiIfConfigured({
    model: params.model,
    systemPrompt: systemInstruction,
    messages: [{ role: 'user', content: prompt }],
    jsonMode: true,
  });

  if (openAiRaw !== null) {
    const parsed = parseJsonStrict<Partial<ExplainResponse>>(
      openAiRaw,
      'Resposta JSON inválida ao explicar código.',
    );
    if (!parsed.logicExplanation) {
      throw new AiServiceError('Explicação incompleta retornada pelo modelo.', 502);
    }
    return {
      stepByStep: Array.isArray(parsed.stepByStep) ? parsed.stepByStep : [],
      logicExplanation: parsed.logicExplanation,
      functionsExplanation: Array.isArray(parsed.functionsExplanation)
        ? parsed.functionsExplanation
        : [],
      finalSummary: parsed.finalSummary ?? '',
    };
  }

  const geminiModel = resolveGeminiModel(params.model);
  const ai = getGeminiClient();

  try {
    const response = await ai.models.generateContent({
      model: geminiModel,
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: getThinkingLevel(geminiModel) },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            stepByStep: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            logicExplanation: { type: Type.STRING },
            functionsExplanation: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
                required: ['name', 'description'],
              },
            },
            finalSummary: { type: Type.STRING },
          },
          required: ['stepByStep', 'logicExplanation', 'functionsExplanation', 'finalSummary'],
        },
      },
    });

    const parsed = parseJsonStrict<Partial<ExplainResponse>>(
      response.text,
      'Não foi possível interpretar a explicação retornada pela IA.',
    );

    if (!parsed.logicExplanation) {
      throw new AiServiceError('A explicação retornada está incompleta.', 502);
    }

    return {
      stepByStep: Array.isArray(parsed.stepByStep) ? parsed.stepByStep : [],
      logicExplanation: parsed.logicExplanation,
      functionsExplanation: Array.isArray(parsed.functionsExplanation)
        ? parsed.functionsExplanation
        : [],
      finalSummary: parsed.finalSummary ?? '',
    };
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function runTutorAI(params: {
  language: ProgrammingLanguage;
  level: ComplexityLevel;
  mode: TutorMode;
  question: string;
  model: string;
}): Promise<string> {
  const modeDescriptions: Record<TutorMode, string> = {
    question: 'Responda a dúvida de forma direta e pedagógica.',
    example: 'Forneça exemplos práticos comentados e fáceis de testar.',
    concept: 'Explique o conceito desde os fundamentos, com analogias e boas práticas.',
    exercise: 'Proponha um exercício prático adequado ao nível, com critérios e dicas (e solução comentada ao final em seção separada).',
  };

  const systemInstruction = `Você é o Tutor de Programação do DevCopilot AI. Ensine em português do Brasil adaptando a profundidade ao nível "${params.level}" na linguagem "${params.language}". ${modeDescriptions[params.mode]} Use Markdown bem formatado e blocos de código com a linguagem identificada.`;

  const openAiReply = await callOpenAiIfConfigured({
    model: params.model,
    systemPrompt: systemInstruction,
    messages: [{ role: 'user', content: params.question }],
  });
  if (openAiReply !== null) {
    return openAiReply;
  }

  const geminiModel = resolveGeminiModel(params.model);
  const ai = getGeminiClient();

  try {
    const response = await ai.models.generateContent({
      model: geminiModel,
      contents: params.question,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: getThinkingLevel(geminiModel) },
      },
    });

    const answer = (response.text ?? '').trim();
    if (!answer) {
      throw new AiServiceError('O tutor não retornou resposta.', 502);
    }
    return answer;
  } catch (err) {
    throw mapGeminiError(err);
  }
}
