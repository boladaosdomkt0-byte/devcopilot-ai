import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  AiServiceError,
  runChatAI,
  runDebugAI,
  runExplainAI,
  runGenerateAI,
  runTutorAI,
} from './src/server/ai.ts';
import { createDatabase } from './src/server/db.ts';
import {
  COMPLEXITY_LEVELS,
  PROGRAMMING_LANGUAGES,
  type ChatRole,
  type ComplexityLevel,
  type HistoryToolType,
  type ProgrammingLanguage,
  type TutorMode,
} from './src/types/index.ts';

const PORT = Number(process.env.PORT) || 3000;
const MAX_INPUT_CHARS = 50000;

const VALID_LANGUAGES = new Set<string>(PROGRAMMING_LANGUAGES);
const VALID_LEVELS = new Set<string>(COMPLEXITY_LEVELS);
const VALID_TUTOR_MODES = new Set<string>(['question', 'example', 'concept', 'exercise']);
const VALID_HISTORY_TYPES = new Set<string>(['chat', 'generator', 'debug', 'explain', 'tutor']);

function asTrimmedString(value: unknown, fieldName: string, minLen = 1): string {
  if (typeof value !== 'string') {
    throw new AiServiceError(`O campo "${fieldName}" deve ser uma string.`, 400);
  }
  const trimmed = value.trim();
  if (trimmed.length < minLen) {
    throw new AiServiceError(
      minLen === 1
        ? `O campo "${fieldName}" é obrigatório.`
        : `O campo "${fieldName}" deve ter pelo menos ${minLen} caracteres.`,
      400,
    );
  }
  if (trimmed.length > MAX_INPUT_CHARS) {
    throw new AiServiceError(
      `O campo "${fieldName}" excede o limite de ${MAX_INPUT_CHARS} caracteres.`,
      400,
    );
  }
  return trimmed;
}

function asLanguage(value: unknown): ProgrammingLanguage {
  if (typeof value !== 'string' || !VALID_LANGUAGES.has(value)) {
    throw new AiServiceError('Linguagem de programação inválida.', 400);
  }
  return value as ProgrammingLanguage;
}

function asLevel(value: unknown): ComplexityLevel {
  if (typeof value !== 'string' || !VALID_LEVELS.has(value)) {
    throw new AiServiceError('Nível de complexidade inválido.', 400);
  }
  return value as ComplexityLevel;
}

function asTutorMode(value: unknown): TutorMode {
  if (typeof value !== 'string' || !VALID_TUTOR_MODES.has(value)) {
    throw new AiServiceError('Modo de tutoria inválido.', 400);
  }
  return value as TutorMode;
}

function asModel(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value.trim() : 'gemini-3.1-flash-lite';
}

function deriveTitle(text: string, fallback: string): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  if (!oneLine) return fallback;
  return oneLine.length > 52 ? `${oneLine.slice(0, 52)}...` : oneLine;
}

async function startServer() {
  const app = express();
  const db = createDatabase();

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      database: 'sqlite',
      recordsCount: db.getCount(),
      aiProvider: process.env.GEMINI_API_KEY ? 'gemini' : 'unconfigured',
    });
  });

  app.post('/api/chat', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as Record<string, unknown>;
      const message = asTrimmedString(body?.message, 'message');
      const model = asModel(body?.model);
      const saveHistory = body?.saveHistory !== false;
      const conversationId =
        typeof body?.conversationId === 'string' && body.conversationId.trim()
          ? body.conversationId.trim()
          : undefined;

      const rawHistory = Array.isArray(body?.history) ? body.history : [];
      const history: Array<{ role: ChatRole; content: string }> = rawHistory
        .filter(
          (item): item is { role: ChatRole; content: string } =>
            typeof item === 'object' &&
            item !== null &&
            ((item as { role?: unknown }).role === 'user' ||
              (item as { role?: unknown }).role === 'assistant') &&
            typeof (item as { content?: unknown }).content === 'string',
        )
        .map((item) => ({ role: item.role, content: item.content.slice(0, MAX_INPUT_CHARS) }));

      const reply = await runChatAI({ message, history, model });

      if (saveHistory) {
        const saved = db.saveChatTurn({
          conversationId,
          title: deriveTitle(message, 'Conversa no Chat IA'),
          userMessage: message,
          assistantReply: reply,
          historyBefore: history,
        });
        res.json({
          reply,
          conversationId: saved.conversationId,
          title: saved.title,
          createdAt: saved.createdAt,
        });
        return;
      }

      res.json({
        reply,
        conversationId,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/generate', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as Record<string, unknown>;
      const description = asTrimmedString(body?.description, 'description', 10);
      const language = asLanguage(body?.language);
      const complexity = asLevel(body?.complexity);
      const model = asModel(body?.model);

      const result = await runGenerateAI({ description, language, complexity, model });

      db.saveToolRecord({
        title: `${language}: ${deriveTitle(description, 'Código gerado')}`,
        type: 'generator',
        language,
        preview: result.summary ?? description,
        payload: {
          request: { description, language, complexity },
          response: result,
        },
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/debug', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as Record<string, unknown>;
      const code = asTrimmedString(body?.code, 'code');
      const error = asTrimmedString(body?.error, 'error');
      const language = asLanguage(body?.language);
      const model = asModel(body?.model);

      const result = await runDebugAI({ code, error, language, model });

      db.saveToolRecord({
        title: `Debug ${language}: ${deriveTitle(error, 'Análise de erro')}`,
        type: 'debug',
        language,
        preview: result.problemIdentified,
        payload: {
          request: { code, error, language },
          response: result,
        },
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/explain', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as Record<string, unknown>;
      const code = asTrimmedString(body?.code, 'code');
      const language = asLanguage(body?.language);
      const model = asModel(body?.model);

      const result = await runExplainAI({ code, language, model });

      db.saveToolRecord({
        title: `Explicação ${language}: ${deriveTitle(code, 'Análise de código')}`,
        type: 'explain',
        language,
        preview: result.finalSummary || result.logicExplanation,
        payload: {
          request: { code, language },
          response: result,
        },
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/tutor', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as Record<string, unknown>;
      const language = asLanguage(body?.language);
      const level = asLevel(body?.level);
      const mode = asTutorMode(body?.mode);
      const question = asTrimmedString(body?.question, 'question');
      const model = asModel(body?.model);

      const answer = await runTutorAI({ language, level, mode, question, model });

      db.saveToolRecord({
        title: `Tutor ${language}: ${deriveTitle(question, 'Sessão de estudo')}`,
        type: 'tutor',
        language,
        preview: question,
        payload: {
          request: { language, level, mode, question },
          response: { answer },
        },
      });

      res.json({ answer });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/history', (req: Request, res: Response, next: NextFunction) => {
    try {
      const rawType = typeof req.query.type === 'string' ? req.query.type : undefined;
      const typeFilter =
        rawType && VALID_HISTORY_TYPES.has(rawType)
          ? (rawType as HistoryToolType)
          : undefined;
      const items = db.listHistory(typeFilter);
      res.json({ items });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/history/:id', (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = asTrimmedString(req.params.id, 'id');
      const detail = db.getHistoryById(id);
      if (!detail) {
        res.status(404).json({ error: 'Registro não encontrado no histórico.' });
        return;
      }
      res.json(detail);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/history/:id', (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = asTrimmedString(req.params.id, 'id');
      const deleted = db.deleteHistoryById(id);
      if (!deleted) {
        res.status(404).json({ error: 'Registro não encontrado para exclusão.' });
        return;
      }
      res.json({ deleted: true, id });
    } catch (err) {
      next(err);
    }
  });

  // Central API error handler
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AiServiceError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Erro interno no servidor DevCopilot AI.';
    res.status(500).json({ error: message });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`DevCopilot AI server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    db.close();
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

void startServer();
