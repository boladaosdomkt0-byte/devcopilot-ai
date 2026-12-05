import { Check, Copy } from 'lucide-react';
import { Highlight, themes } from 'prism-react-renderer';
import { useCopy } from '../../hooks/use-copy';
import { useSettings } from '../../hooks/use-settings';

interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
}

function normalizePrismLanguage(lang?: string): string {
  const raw = (lang ?? 'text').trim().toLowerCase();
  const map: Record<string, string> = {
    python: 'python',
    py: 'python',
    javascript: 'javascript',
    js: 'javascript',
    typescript: 'typescript',
    ts: 'typescript',
    tsx: 'tsx',
    jsx: 'jsx',
    html: 'markup',
    xml: 'markup',
    css: 'css',
    java: 'java',
    'c#': 'csharp',
    csharp: 'csharp',
    cs: 'csharp',
    php: 'php',
    sql: 'sql',
    bash: 'bash',
    sh: 'bash',
    json: 'json',
    yaml: 'yaml',
    yml: 'yaml',
  };
  return map[raw] ?? 'javascript';
}

export function CodeBlock({ code, language = 'text', title }: CodeBlockProps) {
  const { copied, copy } = useCopy();
  const { settings } = useSettings();
  const prismLang = normalizePrismLanguage(language);
  const displayLang = title || language || 'código';
  const cleanedCode = code.replace(/\n$/, '');

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D0D12]">
      <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800/90 bg-zinc-100/80 dark:bg-[#13131B] px-3.5 py-2">
        <span className="font-mono text-xs font-medium text-zinc-600 dark:text-zinc-400">
          {displayLang}
        </span>
        <button
          type="button"
          onClick={() => void copy(cleanedCode, 'Código copiado para a área de transferência')}
          aria-label={`Copiar código ${displayLang}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-white dark:bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              <span>Copiado</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copiar</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto">
        <Highlight
          theme={settings.theme === 'dark' ? themes.vsDark : themes.github}
          code={cleanedCode}
          language={prismLang}
        >
          {({ className, style, tokens, getLineProps, getTokenProps }) => (
            <pre
              className={`${className} m-0 p-4 text-[13px] leading-relaxed font-mono`}
              style={{ ...style, background: 'transparent' }}
            >
              {tokens.map((line, i) => (
                <div key={i} {...getLineProps({ line })} className="table-row">
                  <span className="table-cell select-none pr-4 text-right text-xs text-zinc-400 dark:text-zinc-600 tabular-nums">
                    {i + 1}
                  </span>
                  <span className="table-cell">
                    {line.map((token, key) => (
                      <span key={key} {...getTokenProps({ token })} />
                    ))}
                  </span>
                </div>
              ))}
            </pre>
          )}
        </Highlight>
      </div>
    </div>
  );
}
