import { BookOpen, Code2, Loader2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { ApiErrorAlert } from '../components/common/ApiErrorAlert';
import { CodeBlock } from '../components/common/CodeBlock';
import { LanguageSelect } from '../components/common/LanguageSelect';
import { LevelSelect } from '../components/common/LevelSelect';
import { PageHeader } from '../components/common/PageHeader';
import { useSettings } from '../hooks/use-settings';
import { explainCode, fetchHistoryDetail, generateCode } from '../services/api';
import type {
  ComplexityLevel,
  ExplainResponse,
  GenerateResponse,
  ProgrammingLanguage,
} from '../types';

const MIN_DESCRIPTION_LENGTH = 10;

export function GeneratorPage() {
  const location = useLocation();
  const { settings } = useSettings();
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState<ProgrammingLanguage>('Python');
  const [complexity, setComplexity] = useState<ComplexityLevel>('Intermediário');
  const [validationError, setValidationError] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<unknown>(null);
  const [result, setResult] = useState<GenerateResponse | null>(null);

  const [showExplanation, setShowExplanation] = useState(false);
  const [isExplaining, setIsExplaining] = useState(false);
  const [explainError, setExplainError] = useState<unknown>(null);
  const [structuredExplanation, setStructuredExplanation] = useState<ExplainResponse | null>(null);

  useEffect(() => {
    const state = location.state as { historyItemId?: string } | null;
    if (!state?.historyItemId) return;
    void fetchHistoryDetail(state.historyItemId)
      .then((detail) => {
        const req = detail.payload?.request as
          | { description?: string; language?: ProgrammingLanguage; complexity?: ComplexityLevel }
          | undefined;
        const res = detail.payload?.response as GenerateResponse | undefined;
        if (req?.description) setDescription(req.description);
        if (req?.language) setLanguage(req.language);
        if (req?.complexity) setComplexity(req.complexity);
        if (res?.code) setResult(res);
      })
      .catch(() => {});
  }, [location.state]);

  const trimmedDescription = description.trim();
  const isButtonDisabled = trimmedDescription.length === 0 || isGenerating;

  const runGenerate = async () => {
    if (trimmedDescription.length < MIN_DESCRIPTION_LENGTH) {
      setValidationError(
        `Descreva o código desejado com pelo menos ${MIN_DESCRIPTION_LENGTH} caracteres.`,
      );
      return;
    }

    setValidationError(null);
    setGenerateError(null);
    setExplainError(null);
    setStructuredExplanation(null);
    setShowExplanation(false);
    setIsGenerating(true);

    try {
      const response = await generateCode({
        description: trimmedDescription,
        language,
        complexity,
        model: settings.model,
      });
      setResult(response);
    } catch (err) {
      setGenerateError(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runGenerate();
  };

  const handleExplainGenerated = async () => {
    if (!result) return;
    if (showExplanation) {
      setShowExplanation(false);
      return;
    }

    setShowExplanation(true);
    if (result.explanation || structuredExplanation) {
      return;
    }

    setExplainError(null);
    setIsExplaining(true);
    try {
      const explainResult = await explainCode({
        code: result.code,
        language: result.language,
        model: settings.model,
      });
      setStructuredExplanation(explainResult);
    } catch (err) {
      setExplainError(err);
    } finally {
      setIsExplaining(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gerador de código"
        description="Transforme ideias em códigos funcionais escolhendo a linguagem e o nível de complexidade."
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-5 sm:p-6 space-y-5"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="generator-description"
            className="block text-sm font-medium text-zinc-900 dark:text-zinc-100"
          >
            Descrição do código desejado
          </label>
          <textarea
            id="generator-description"
            rows={4}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Ex.: Crie uma função em Python que valide um endereço de e-mail, trate valores vazios e retorne um dicionário com status e mensagem."
            aria-describedby="generator-description-hint"
            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#14141D] px-3.5 py-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition-colors"
          />
          <div className="flex items-center justify-between gap-2 text-xs">
            <span id="generator-description-hint" className="text-zinc-500 dark:text-zinc-400">
              Mínimo de {MIN_DESCRIPTION_LENGTH} caracteres.
            </span>
            <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
              {trimmedDescription.length} caracteres
            </span>
          </div>
          {validationError && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {validationError}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <LanguageSelect
            id="generator-language"
            value={language}
            onChange={setLanguage}
          />
          <LevelSelect
            id="generator-complexity"
            value={complexity}
            onChange={setComplexity}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Modelo: <span className="font-mono">{settings.model}</span>
          </span>
          <button
            type="submit"
            disabled={isButtonDisabled}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Gerando código...</span>
              </>
            ) : (
              <>
                <Code2 className="h-4 w-4" aria-hidden="true" />
                <span>Gerar código</span>
              </>
            )}
          </button>
        </div>
      </form>

      {Boolean(generateError) && (
        <ApiErrorAlert error={generateError} onRetry={() => void runGenerate()} />
      )}

      {result && (
        <section
          aria-labelledby="generator-result-heading"
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3
                id="generator-result-heading"
                className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
              >
                Código gerado
              </h3>
              {result.summary && (
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{result.summary}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleExplainGenerated()}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
              <span>{showExplanation ? 'Ocultar explicação' : 'Explicar código'}</span>
            </button>
          </div>

          <CodeBlock code={result.code} language={result.language} />

          {showExplanation && (
            <div className="border-t border-zinc-200 dark:border-zinc-800/80 pt-4 space-y-4">
              <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                Explicação do código gerado
              </h4>

              {isExplaining && (
                <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400" role="status">
                  <Loader2 className="h-4 w-4 animate-spin text-violet-500" aria-hidden="true" />
                  <span>Solicitando explicação ao backend...</span>
                </div>
              )}

              {Boolean(explainError) && (
                <ApiErrorAlert
                  error={explainError}
                  onRetry={() => void handleExplainGenerated()}
                />
              )}

              {result.explanation && (
                <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                  {result.explanation}
                </p>
              )}

              {structuredExplanation && (
                <div className="space-y-4 text-sm text-zinc-700 dark:text-zinc-300">
                  {structuredExplanation.stepByStep.length > 0 && (
                    <div className="space-y-1.5">
                      <h5 className="font-semibold text-zinc-900 dark:text-zinc-100">
                        Passo a passo
                      </h5>
                      <ol className="list-decimal space-y-1 pl-5">
                        {structuredExplanation.stepByStep.map((step, index) => (
                          <li key={index}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                  <div className="space-y-1">
                    <h5 className="font-semibold text-zinc-900 dark:text-zinc-100">
                      Explicação da lógica
                    </h5>
                    <p className="leading-relaxed">{structuredExplanation.logicExplanation}</p>
                  </div>
                  {structuredExplanation.finalSummary && (
                    <div className="space-y-1">
                      <h5 className="font-semibold text-zinc-900 dark:text-zinc-100">Resumo</h5>
                      <p className="leading-relaxed">{structuredExplanation.finalSummary}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
