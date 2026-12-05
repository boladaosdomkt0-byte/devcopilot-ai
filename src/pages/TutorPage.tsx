import { Check, Copy, GraduationCap, Loader2, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { ApiErrorAlert } from '../components/common/ApiErrorAlert';
import { LanguageSelect } from '../components/common/LanguageSelect';
import { LevelSelect } from '../components/common/LevelSelect';
import { Markdown } from '../components/common/Markdown';
import { PageHeader } from '../components/common/PageHeader';
import { useCopy } from '../hooks/use-copy';
import { useSettings } from '../hooks/use-settings';
import { askTutor, fetchHistoryDetail } from '../services/api';
import {
  TUTOR_MODES,
  type ComplexityLevel,
  type ProgrammingLanguage,
  type TutorMode,
  type TutorResponse,
} from '../types';

export function TutorPage() {
  const location = useLocation();
  const { settings } = useSettings();
  const { copied, copy } = useCopy();

  const [language, setLanguage] = useState<ProgrammingLanguage>('Python');
  const [level, setLevel] = useState<ComplexityLevel>('Iniciante');
  const [mode, setMode] = useState<TutorMode>('question');
  const [question, setQuestion] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<unknown>(null);
  const [result, setResult] = useState<TutorResponse | null>(null);

  useEffect(() => {
    const state = location.state as { historyItemId?: string } | null;
    if (!state?.historyItemId) return;
    void fetchHistoryDetail(state.historyItemId)
      .then((detail) => {
        const req = detail.payload?.request as
          | {
              language?: ProgrammingLanguage;
              level?: ComplexityLevel;
              mode?: TutorMode;
              question?: string;
            }
          | undefined;
        const res = detail.payload?.response as TutorResponse | undefined;
        if (req?.language) setLanguage(req.language);
        if (req?.level) setLevel(req.level);
        if (req?.mode) setMode(req.mode);
        if (req?.question) setQuestion(req.question);
        if (res?.answer) setResult(res);
      })
      .catch(() => {});
  }, [location.state]);

  const currentMode = TUTOR_MODES.find((m) => m.id === mode) ?? TUTOR_MODES[0];

  const runTutor = async () => {
    if (!question.trim()) {
      setValidationError('Informe uma pergunta ou tema para o tutor responder.');
      return;
    }

    setValidationError(null);
    setApiError(null);
    setIsLoading(true);

    try {
      const response = await askTutor({
        language,
        level,
        mode,
        question: question.trim(),
        model: settings.model,
      });
      setResult(response);
    } catch (err) {
      setApiError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runTutor();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tutor de programação"
        description="Aprenda programação com inteligência artificial adaptada ao seu nível e objetivo de estudo."
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-5 sm:p-6 space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <LanguageSelect
            id="tutor-language"
            value={language}
            onChange={setLanguage}
          />
          <LevelSelect
            id="tutor-level"
            label="Nível"
            value={level}
            onChange={setLevel}
          />
        </div>

        {/* Mode tabs */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Modo de aprendizado
          </span>
          <div
            role="tablist"
            aria-label="Modo de aprendizado do tutor"
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-[#0D0D13] p-1 sm:grid-cols-4"
          >
            {TUTOR_MODES.map((tab) => {
              const selected = tab.id === mode;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setMode(tab.id)}
                  className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap ${
                    selected
                      ? 'bg-white dark:bg-[#1B1B26] text-zinc-950 dark:text-zinc-50 shadow-xs border border-zinc-200/80 dark:border-zinc-700/80'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{currentMode.description}</p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="tutor-question"
            className="block text-sm font-medium text-zinc-900 dark:text-zinc-100"
          >
            Pergunta ou tema
          </label>
          <textarea
            id="tutor-question"
            rows={4}
            value={question}
            onChange={(e) => {
              setQuestion(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder={currentMode.placeholder}
            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#14141D] px-3.5 py-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition-colors"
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
            disabled={isLoading || !question.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Consultando tutor...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Enviar ao tutor</span>
              </>
            )}
          </button>
        </div>
      </form>

      {Boolean(apiError) && (
        <ApiErrorAlert error={apiError} onRetry={() => void runTutor()} />
      )}

      {result && (
        <section
          aria-labelledby="tutor-result-heading"
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800/80 pb-3">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="h-4 w-4 text-violet-500" aria-hidden="true" />
              <h3
                id="tutor-result-heading"
                className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
              >
                Resposta do tutor
              </h3>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {language} · {level} · {currentMode.label}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void copy(result.answer, 'Resposta copiada para a área de transferência')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap"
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

          <Markdown content={result.answer} />
        </section>
      )}
    </div>
  );
}
