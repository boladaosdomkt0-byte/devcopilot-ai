import { Bug, CheckCircle2, Loader2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { ApiErrorAlert } from '../components/common/ApiErrorAlert';
import { CodeBlock } from '../components/common/CodeBlock';
import { LanguageSelect } from '../components/common/LanguageSelect';
import { PageHeader } from '../components/common/PageHeader';
import { useSettings } from '../hooks/use-settings';
import { debugCode, fetchHistoryDetail } from '../services/api';
import type { DebugResponse, ProgrammingLanguage } from '../types';

export function DebugPage() {
  const location = useLocation();
  const { settings } = useSettings();
  const [code, setCode] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [language, setLanguage] = useState<ProgrammingLanguage>('Python');
  const [validationError, setValidationError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<unknown>(null);
  const [result, setResult] = useState<DebugResponse | null>(null);

  useEffect(() => {
    const state = location.state as { historyItemId?: string } | null;
    if (!state?.historyItemId) return;
    void fetchHistoryDetail(state.historyItemId)
      .then((detail) => {
        const req = detail.payload?.request as
          | { code?: string; error?: string; language?: ProgrammingLanguage }
          | undefined;
        const res = detail.payload?.response as DebugResponse | undefined;
        if (req?.code) setCode(req.code);
        if (req?.error) setErrorMessage(req.error);
        if (req?.language) setLanguage(req.language);
        if (res?.problemIdentified) setResult(res);
      })
      .catch(() => {});
  }, [location.state]);

  const runDebug = async () => {
    if (!code.trim() || !errorMessage.trim()) {
      setValidationError('Cole o código e informe a mensagem de erro antes de analisar.');
      return;
    }

    setValidationError(null);
    setApiError(null);
    setIsAnalyzing(true);

    try {
      const response = await debugCode({
        code: code.trim(),
        error: errorMessage.trim(),
        language,
        model: settings.model,
      });
      setResult(response);
    } catch (err) {
      setApiError(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runDebug();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Debug IA"
        description="Cole o código com problema e a mensagem de erro para receber diagnóstico e correção."
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-5 sm:p-6 space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-1.5">
            <label
              htmlFor="debug-error-input"
              className="block text-sm font-medium text-zinc-900 dark:text-zinc-100"
            >
              Mensagem de erro ou stack trace
            </label>
            <input
              id="debug-error-input"
              type="text"
              value={errorMessage}
              onChange={(e) => {
                setErrorMessage(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Ex.: TypeError: Cannot read properties of undefined (reading 'map')"
              className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#14141D] px-3.5 py-2.5 font-mono text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition-colors"
            />
          </div>

          <LanguageSelect
            id="debug-language"
            value={language}
            onChange={setLanguage}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="debug-code-input"
            className="block text-sm font-medium text-zinc-900 dark:text-zinc-100"
          >
            Código com erro
          </label>
          <textarea
            id="debug-code-input"
            rows={8}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Cole aqui o trecho de código onde o erro ocorre..."
            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#14141D] px-3.5 py-3 font-mono text-[13px] leading-relaxed text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition-colors"
          />
        </div>

        {validationError && (
          <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
            {validationError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Modelo: <span className="font-mono">{settings.model}</span>
          </span>
          <button
            type="submit"
            disabled={isAnalyzing || !code.trim() || !errorMessage.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Analisando...</span>
              </>
            ) : (
              <>
                <Bug className="h-4 w-4" aria-hidden="true" />
                <span>Analisar</span>
              </>
            )}
          </button>
        </div>
      </form>

      {Boolean(apiError) && (
        <ApiErrorAlert error={apiError} onRetry={() => void runDebug()} />
      )}

      {result && (
        <section
          aria-labelledby="debug-result-heading"
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-5 sm:p-6 space-y-6"
        >
          <h3
            id="debug-result-heading"
            className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
          >
            Diagnóstico do erro
          </h3>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-violet-600 dark:text-violet-400">
                Problema identificado
              </h4>
              <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                {result.problemIdentified}
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                Possível causa
              </h4>
              <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                {result.possibleCause}
              </p>
            </div>
          </div>

          <div className="border-t border-zinc-200 dark:border-zinc-800/80 pt-5 space-y-4">
            <div className="space-y-1.5">
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                Explicação
              </h4>
              <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                {result.explanation}
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                Sugestão de correção
              </h4>
              <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                {result.fixSuggestion}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              Código corrigido
            </h4>
            <CodeBlock code={result.fixedCode} language={language} />
          </div>

          {result.recommendations.length > 0 && (
            <div className="border-t border-zinc-200 dark:border-zinc-800/80 pt-5 space-y-2.5">
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                Recomendações
              </h4>
              <ul className="space-y-2">
                {result.recommendations.map((rec, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500"
                      aria-hidden="true"
                    />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
