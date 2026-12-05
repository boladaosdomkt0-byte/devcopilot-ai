import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { ChatRole, HistoryItem, HistoryToolType } from '../types/index.ts';

export interface StoredChatMessage {
  id: string;
  conversationId: string;
  role: ChatRole;
  content: string;
  createdAt: string;
}

export interface StoredHistoryDetail extends HistoryItem {
  payload?: Record<string, unknown>;
  messages?: StoredChatMessage[];
}

export interface DevCopilotDatabase {
  close: () => void;
  listHistory: (typeFilter?: HistoryToolType) => HistoryItem[];
  getHistoryById: (id: string) => StoredHistoryDetail | null;
  deleteHistoryById: (id: string) => boolean;
  saveChatTurn: (params: {
    conversationId?: string;
    title: string;
    userMessage: string;
    assistantReply: string;
    historyBefore?: Array<{ role: ChatRole; content: string }>;
  }) => { conversationId: string; title: string; createdAt: string };
  saveToolRecord: (params: {
    title: string;
    type: Exclude<HistoryToolType, 'chat'>;
    language?: string;
    preview?: string;
    payload: Record<string, unknown>;
  }) => HistoryItem;
  getCount: () => number;
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createDatabase(dbFilePath?: string): DevCopilotDatabase {
  const targetPath =
    dbFilePath ?? path.resolve(process.cwd(), 'data', 'devcopilot.db');

  if (targetPath !== ':memory:') {
    const dir = path.dirname(targetPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (targetPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS history_items (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      language TEXT,
      preview TEXT,
      payload_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL REFERENCES history_items(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_history_updated_at ON history_items(updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON chat_messages(conversation_id, created_at ASC);
  `);

  const listAllStmt = db.prepare(`
    SELECT id, title, type, language, preview, updated_at AS createdAt
    FROM history_items
    ORDER BY updated_at DESC
    LIMIT 200
  `);

  const listByTypeStmt = db.prepare(`
    SELECT id, title, type, language, preview, updated_at AS createdAt
    FROM history_items
    WHERE type = ?
    ORDER BY updated_at DESC
    LIMIT 200
  `);

  const getByIdStmt = db.prepare(`
    SELECT id, title, type, language, preview, payload_json AS payloadJson, updated_at AS createdAt
    FROM history_items
    WHERE id = ?
  `);

  const getMessagesStmt = db.prepare(`
    SELECT id, conversation_id AS conversationId, role, content, created_at AS createdAt
    FROM chat_messages
    WHERE conversation_id = ?
    ORDER BY created_at ASC, rowid ASC
  `);

  const upsertConversationStmt = db.prepare(`
    INSERT INTO history_items (id, title, type, language, preview, payload_json, created_at, updated_at)
    VALUES (?, ?, 'chat', NULL, ?, NULL, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      preview = excluded.preview,
      updated_at = excluded.updated_at
  `);

  const insertToolStmt = db.prepare(`
    INSERT INTO history_items (id, title, type, language, preview, payload_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMessageStmt = db.prepare(`
    INSERT INTO chat_messages (id, conversation_id, role, content, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const countMessagesStmt = db.prepare(`
    SELECT COUNT(*) AS total FROM chat_messages WHERE conversation_id = ?
  `);

  const deleteByIdStmt = db.prepare(`
    DELETE FROM history_items WHERE id = ?
  `);

  const countAllStmt = db.prepare(`
    SELECT COUNT(*) AS total FROM history_items
  `);

  return {
    close: () => {
      db.close();
    },

    listHistory: (typeFilter?: HistoryToolType): HistoryItem[] => {
      const rows = (typeFilter ? listByTypeStmt.all(typeFilter) : listAllStmt.all()) as Array<
        Record<string, unknown>
      >;
      return rows.map((row) => ({
        id: String(row.id),
        title: String(row.title),
        type: String(row.type) as HistoryToolType,
        createdAt: String(row.createdAt),
        language: typeof row.language === 'string' ? row.language : undefined,
        preview: typeof row.preview === 'string' ? row.preview : undefined,
      }));
    },

    getHistoryById: (id: string): StoredHistoryDetail | null => {
      const row = getByIdStmt.get(id) as Record<string, unknown> | undefined;
      if (!row) return null;

      let payload: Record<string, unknown> | undefined;
      if (typeof row.payloadJson === 'string' && row.payloadJson) {
        try {
          payload = JSON.parse(row.payloadJson) as Record<string, unknown>;
        } catch {
          payload = undefined;
        }
      }

      const type = String(row.type) as HistoryToolType;
      const messages =
        type === 'chat'
          ? (getMessagesStmt.all(id) as Array<Record<string, unknown>>).map((m) => ({
              id: String(m.id),
              conversationId: String(m.conversationId),
              role: String(m.role) as ChatRole,
              content: String(m.content),
              createdAt: String(m.createdAt),
            }))
          : undefined;

      return {
        id: String(row.id),
        title: String(row.title),
        type,
        createdAt: String(row.createdAt),
        language: typeof row.language === 'string' ? row.language : undefined,
        preview: typeof row.preview === 'string' ? row.preview : undefined,
        payload,
        messages,
      };
    },

    deleteHistoryById: (id: string): boolean => {
      const result = deleteByIdStmt.run(id);
      return Number(result.changes) > 0;
    },

    saveChatTurn: ({
      conversationId,
      title,
      userMessage,
      assistantReply,
      historyBefore,
    }) => {
      const now = new Date().toISOString();
      const targetId =
        conversationId && conversationId.trim()
          ? conversationId.trim()
          : generateId('conv');

      const cleanTitle = title.trim() || 'Conversa no Chat IA';
      const preview =
        userMessage.length > 120 ? `${userMessage.slice(0, 120)}...` : userMessage;

      upsertConversationStmt.run(targetId, cleanTitle, preview, now, now);

      const existingCount = Number(
        (countMessagesStmt.get(targetId) as { total?: number } | undefined)?.total ?? 0,
      );
      if (existingCount === 0 && Array.isArray(historyBefore) && historyBefore.length > 0) {
        for (const msg of historyBefore) {
          if (
            (msg.role === 'user' || msg.role === 'assistant') &&
            typeof msg.content === 'string' &&
            msg.content.trim()
          ) {
            insertMessageStmt.run(
              generateId('msg'),
              targetId,
              msg.role,
              msg.content,
              now,
            );
          }
        }
      }

      insertMessageStmt.run(generateId('msg-u'), targetId, 'user', userMessage, now);
      const replyTime = new Date(Date.now() + 1).toISOString();
      insertMessageStmt.run(generateId('msg-a'), targetId, 'assistant', assistantReply, replyTime);

      const saved = getByIdStmt.get(targetId) as { title?: string } | undefined;
      return {
        conversationId: targetId,
        title: typeof saved?.title === 'string' ? saved.title : cleanTitle,
        createdAt: replyTime,
      };
    },

    saveToolRecord: ({ title, type, language, preview, payload }) => {
      const now = new Date().toISOString();
      const id = generateId(type);
      const cleanPreview = preview
        ? preview.length > 140
          ? `${preview.slice(0, 140)}...`
          : preview
        : undefined;

      insertToolStmt.run(
        id,
        title,
        type,
        language ?? null,
        cleanPreview ?? null,
        JSON.stringify(payload),
        now,
        now,
      );

      return {
        id,
        title,
        type,
        language,
        preview: cleanPreview,
        createdAt: now,
      };
    },

    getCount: (): number => {
      const row = countAllStmt.get() as { total?: number } | undefined;
      return Number(row?.total ?? 0);
    },
  };
}
