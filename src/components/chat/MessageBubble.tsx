import { Check, Copy, User } from 'lucide-react';
import { useCopy } from '../../hooks/use-copy';
import type { ChatMessage } from '../../types';
import { LogoMark } from '../common/LogoMark';
import { Markdown } from '../common/Markdown';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const { copied, copy } = useCopy();
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end gap-3">
        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-violet-600 to-blue-600 px-4 py-3 text-sm leading-relaxed text-white shadow-sm">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <div
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300"
        >
          <User className="h-4 w-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <LogoMark className="mt-0.5 h-8 w-8 shrink-0 rounded-lg" />
      <div className="min-w-0 max-w-[90%] sm:max-w-[82%] flex-1 rounded-2xl rounded-tl-sm border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#111118] px-4 py-3.5 shadow-xs">
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            DevCopilot AI
          </span>
          <button
            type="button"
            onClick={() => void copy(message.content, 'Resposta copiada para a área de transferência')}
            aria-label="Copiar resposta do assistente"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copiar resposta</span>
              </>
            )}
          </button>
        </div>
        <Markdown content={message.content} />
      </div>
    </div>
  );
}
