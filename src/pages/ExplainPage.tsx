import { FileCode2, Loader2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { ApiErrorAlert } from '../components/common/ApiErrorAlert';
import { LanguageSelect } from '../components/common/LanguageSelect';
import { PageHeader } from '../components/common/PageHeader';
import { useSettings } from '../hooks/use-settings';
import { explainCode, fetchHistoryDetail } from '../services/api';
import type { ExplainResponse, ProgrammingLanguage } from '../types';

export function ExplainPage() {
  const location = useLocation();
  const { settings } = useSettings();
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState<ProgrammingLanguage>('Python');
  const [validationError, setValidationError] = useState<string | null>(null);

  const [isExplaining, setIsExplaining] = useState(false);
  const [apiError, setApiError] = useState<unknown>(null);
  const [result, setResult] = useState<ExplainResponse | null>(null);

  useEffect(() => {
    const state = location.state as { historyItemId?: string } | null;
    if (!state?.historyItemId) return;
    void fetchHistoryDetail(state.historyItemId)
      .then((detail) => {
        const req = detail.payload?.request as
          | { code?: string; language?: ProgrammingLanguage }
          | undefined;
        const res = detail.payload?.response as ExplainResponse | undefined;
        if (req?.code) setCode(req.code);
        if (req?.language) setLanguage(req.language);
        if (res?.logicExplanation) setResult(res);
      })
      .catch(() => {});
  }, [location.state]);

  const runExplain = async () => {
    if (!code.trim()) {
      setValidationError('Insira um trecho de código para receber a explicação.');
      return;
    }

    setValidationError(null);
    setApiError(null);
    setIsExplaining(true);

    try {
      const response = await explainCode({
        code: code.trim(),
        language,
        model: settings.model,
      });
      setResult(response);
    } catch (err) {
      setApiError(err);
    } finally {
      setIsExplaining(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runExplain();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Explicador de código"
        description="Entenda códigos de maneira simples com passo a passo, lógica detalhada e funções."
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-5 sm:p-6 space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <LanguageSelect
              id="explain-language"
              value={language}
              onChange={setLanguage}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="explain-code-input"
            className="block text-sm font-medium text-zinc-900 dark:text-zinc-100"
          >
            Código para explicar
          </label>
          <textarea
            id="explain-code-input"
            rows={8}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Cole aqui o código que você deseja entender em detalhes..."
            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#14141D] px-3.5 py-3 font-mono text-[13px] leading-relaxed text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition-colors"
          />
          {validationError && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {validationError}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Modelo: <span className="font-mono">{settings.model}</span>
          </span>
          <button
            type="submit"
            disabled={isExplaining || !code.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap"
          >
            {isExplaining ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Explicando...</span>
              </>
            ) : (
              <>
                <FileCode2 className="h-4 w-4" aria-hidden="true" />
                <span>Explicar</span>
              </>
            )}
          </button>
        </div>
      </form>

      {Boolean(apiError) && (
        <ApiErrorAlert error={apiError} onRetry={() => void runExplain()} />
      )}

      {result && (
        <section
          aria-labelledby="explain-result-heading"
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-5 sm:p-6 space-y-6"
        >
          <h3
            id="explain-result-heading"
            className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
          >
            Análise e explicação
          </h3>

          {result.stepByStep.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                Passo a passo
              </h4>
              <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                {result.stepByStep.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            </div>
          )}

          <div className="border-t border-zinc-200 dark:border-zinc-800/80 pt-5 space-y-2">
            <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              Explicação da lógica
            </h4>
            <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
              {result.logicExplanation}
            </p>
          </div>

          {result.functionsExplanation.length > 0 && (
            <div className="border-t border-zinc-200 dark:border-zinc-800/80 pt-5 space-y-3">
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                Explicação das funções
              </h4>
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-[#14141D]">
                {result.functionsExplanation.map((fn, index) => (
                  <div key={`${fn.name}-${index}`} className="p-3.5 space-y-1">
                    <p className="font-mono text-xs font-semibold text-violet-600 dark:text-violet-400">
                      {fn.name}
                    </p>
                    <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {fn.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.finalSummary && (
            <div className="border-t border-zinc-200 dark:border-zinc-800/80 pt-5 space-y-2">
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                Resumo final
              </h4>
              <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                {result.finalSummary}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
