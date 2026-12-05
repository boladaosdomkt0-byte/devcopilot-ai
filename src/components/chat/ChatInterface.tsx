import {
  Loader2,
  MessageSquare,
  PanelLeft,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { useSettings } from '../../hooks/use-settings';
import { fetchHistoryDetail, sendChatMessage } from '../../services/api';
import type { ChatConversation, ChatMessage } from '../../types';
import { ApiErrorAlert } from '../common/ApiErrorAlert';
import { LogoMark } from '../common/LogoMark';
import { MessageBubble } from './MessageBubble';

const INITIAL_ASSISTANT_GREETING =
  'Olá! Sou o DevCopilot AI. Posso ajudar você a programar, corrigir erros, criar projetos e aprender novas tecnologias. O que vamos desenvolver?';

const CHAT_STORAGE_KEY = 'devcopilot_ai_conversations_v1';

function createConversation(): ChatConversation {
  const now = new Date().toISOString();
  return {
    id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: 'Nova conversa',
    updatedAt: now,
    messages: [
      {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: INITIAL_ASSISTANT_GREETING,
        createdAt: now,
      },
    ],
  };
}

function loadConversations(): ChatConversation[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [createConversation()];
    const parsed = JSON.parse(raw) as ChatConversation[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return [createConversation()];
  } catch {
    return [createConversation()];
  }
}

export function ChatInterface() {
  const location = useLocation();
  const { settings } = useSettings();
  const [conversations, setConversations] = useState<ChatConversation[]>(() => loadConversations());
  const [activeId, setActiveId] = useState<string>(() => loadConversations()[0].id);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatError, setChatError] = useState<unknown>(null);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? conversations[0];

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // ignora erro de quota no storage
    }
  }, [conversations]);

  // Preenche o campo de entrada caso venha de "Início rápido" ou abre conversa salva do Histórico
  useEffect(() => {
    const state = location.state as { prefillPrompt?: string; historyItemId?: string } | null;
    const params = new URLSearchParams(location.search);
    const queryPrompt = params.get('prompt');
    const prefill = state?.prefillPrompt ?? queryPrompt;

    if (prefill && prefill.trim()) {
      setInputValue(prefill);
      window.setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
    }

    if (state?.historyItemId) {
      const targetId = state.historyItemId;
      void fetchHistoryDetail(targetId)
        .then((detail) => {
          if (!detail.messages || detail.messages.length === 0) return;
          const restored: ChatConversation = {
            id: detail.id,
            title: detail.title,
            updatedAt: detail.createdAt,
            messages: detail.messages.map((m) => ({
              id: m.id,
              role: m.role,
              content: m.content,
              createdAt: m.createdAt,
            })),
          };
          setConversations((prev) => {
            const exists = prev.some((c) => c.id === restored.id);
            return exists
              ? prev.map((c) => (c.id === restored.id ? restored : c))
              : [restored, ...prev];
          });
          setActiveId(restored.id);
        })
        .catch(() => {
          // Erro tratado caso o item tenha sido removido
        });
    }
  }, [location.state, location.search]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, isLoading]);

  const handleNewConversation = () => {
    const fresh = createConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setChatError(null);
    setLastFailedPrompt(null);
    setMobilePanelOpen(false);
    textareaRef.current?.focus();
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fresh = createConversation();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (activeId === id) {
        setActiveId(remaining[0].id);
      }
      return remaining;
    });
  };

  const sendMessage = async (textToSend: string, options?: { isRetry?: boolean }) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading || !activeConversation) return;

    setChatError(null);
    setLastFailedPrompt(null);

    const lastMsg = activeConversation.messages[activeConversation.messages.length - 1];
    const shouldSkipAppend =
      Boolean(options?.isRetry) && lastMsg?.role === 'user' && lastMsg.content === trimmed;

    const currentHistory = (
      shouldSkipAppend
        ? activeConversation.messages.slice(0, -1)
        : activeConversation.messages
    ).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    if (!shouldSkipAppend) {
      const userMsg: ChatMessage = {
        id: `msg-${Date.now()}-u`,
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      const isFirstUserMessage = !activeConversation.messages.some((m) => m.role === 'user');
      const derivedTitle = isFirstUserMessage
        ? trimmed.length > 42
          ? `${trimmed.slice(0, 42)}...`
          : trimmed
        : activeConversation.title;

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                title: derivedTitle,
                updatedAt: new Date().toISOString(),
                messages: [...c.messages, userMsg],
              }
            : c,
        ),
      );
      setInputValue('');
    }

    setIsLoading(true);

    try {
      const response = await sendChatMessage({
        message: trimmed,
        history: currentHistory,
        conversationId: activeConversation.id,
        model: settings.model,
        saveHistory: settings.saveHistory,
      });

      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: response.reply,
        createdAt: response.createdAt ?? new Date().toISOString(),
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                id: response.conversationId ?? c.id,
                title: response.title ?? c.title,
                updatedAt: new Date().toISOString(),
                messages: [...c.messages, assistantMsg],
              }
            : c,
        ),
      );
      if (response.conversationId) {
        setActiveId(response.conversationId);
      }
    } catch (err) {
      setChatError(err);
      setLastFailedPrompt(trimmed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(inputValue);
    }
  };

  const formatShortDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
      });
    } catch {
      return '';
    }
  };

  const conversationListContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#0D0D13] border-r border-zinc-200 dark:border-zinc-800/80">
      <div className="p-3 border-b border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleNewConversation}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-3.5 py-2.5 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Nova conversa</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePanelOpen(false)}
          aria-label="Fechar lista de conversas"
          className="md:hidden rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {conversations.map((conv) => {
          const isActive = conv.id === activeConversation?.id;
          return (
            <div
              key={conv.id}
              className={`group flex items-center gap-1 rounded-xl border transition-colors ${
                isActive
                  ? 'border-violet-500/30 bg-violet-600/10 text-zinc-950 dark:text-zinc-50'
                  : 'border-transparent hover:bg-zinc-100 dark:hover:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveId(conv.id);
                  setChatError(null);
                  setMobilePanelOpen(false);
                }}
                className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-xl"
              >
                <MessageSquare className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{conv.title}</p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {formatShortDate(conv.updatedAt)} · {conv.messages.length}{' '}
                    {conv.messages.length === 1 ? 'mensagem' : 'mensagens'}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleDeleteConversation(conv.id)}
                aria-label={`Excluir conversa "${conv.title}"`}
                className="mr-1.5 rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="relative flex flex-1 min-h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] overflow-hidden">
      {/* Desktop conversation list */}
      <aside className="hidden md:block w-68 lg:w-72 shrink-0">{conversationListContent}</aside>

      {/* Mobile slide-over conversation drawer */}
      {mobilePanelOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            aria-hidden="true"
            onClick={() => setMobilePanelOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw]">{conversationListContent}</aside>
        </div>
      )}

      {/* Main chat area */}
      <div className="flex min-w-0 flex-1 flex-col bg-zinc-50 dark:bg-[#09090D]">
        {/* Mobile chat subbar */}
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#0D0D13] px-4 py-2.5 md:hidden">
          <button
            type="button"
            onClick={() => setMobilePanelOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200"
          >
            <PanelLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Conversas ({conversations.length})</span>
          </button>
          <button
            type="button"
            onClick={handleNewConversation}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Nova</span>
          </button>
        </div>

        {/* Messages stream */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-3xl space-y-5">
            {activeConversation?.messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}

            {isLoading && (
              <div className="flex items-start gap-3" role="status" aria-live="polite">
                <LogoMark className="mt-0.5 h-8 w-8 shrink-0 rounded-lg" />
                <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-tl-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111118] px-4 py-3 text-sm text-zinc-600 dark:text-zinc-300">
                  <Loader2 className="h-4 w-4 animate-spin text-violet-500" aria-hidden="true" />
                  <span>DevCopilot AI está analisando...</span>
                </div>
              </div>
            )}

            {Boolean(chatError) && (
              <ApiErrorAlert
                error={chatError}
                onRetry={
                  lastFailedPrompt
                    ? () => {
                        void sendMessage(lastFailedPrompt, { isRetry: true });
                      }
                    : undefined
                }
              />
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input form */}
        <div className="border-t border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#0D0D13] px-4 py-3 sm:px-6 sm:py-4">
          <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
            <label htmlFor="chat-message-input" className="sr-only">
              Digite sua pergunta ou cole seu código
            </label>
            <div className="flex items-end gap-2.5 rounded-2xl border border-zinc-300 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#13131B] p-2 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/25 transition-all">
              <textarea
                ref={textareaRef}
                id="chat-message-input"
                rows={2}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Digite sua dúvida de programação... (Enter envia, Shift+Enter quebra linha)"
                className="max-h-44 min-h-[44px] w-full resize-y bg-transparent px-2.5 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isLoading}
                aria-label="Enviar mensagem"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap shrink-0"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Enviar</span>
              </button>
            </div>
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              Modelo selecionado: <span className="font-mono">{settings.model}</span> · Enter para
              enviar, Shift+Enter para nova linha
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
