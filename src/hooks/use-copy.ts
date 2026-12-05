import { useCallback, useState } from 'react';
import { useToast } from './use-toast';

export function useCopy() {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  const copy = useCallback(
    async (text: string, customMessage = 'Copiado para a área de transferência') => {
      if (!text) return false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = text;
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
        }
        setCopied(true);
        showToast(customMessage, 'success');
        window.setTimeout(() => setCopied(false), 2000);
        return true;
      } catch {
        showToast('Não foi possível copiar o conteúdo.', 'error');
        return false;
      }
    },
    [showToast],
  );

  return { copied, copy };
}
