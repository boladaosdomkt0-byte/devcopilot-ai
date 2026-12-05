import {
  ArrowRight,
  Bug,
  Code2,
  FileCode2,
  GraduationCap,
  MessageSquare,
  Terminal,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

interface ToolCardItem {
  to: string;
  title: string;
  description: string;
  icon: typeof MessageSquare;
  accent: string;
}

const TOOL_CARDS: ToolCardItem[] = [
  {
    to: '/chat',
    title: 'Chat IA',
    description: 'Converse com seu assistente de programação.',
    icon: MessageSquare,
    accent: 'from-violet-600/20 to-blue-600/20 text-violet-600 dark:text-violet-400',
  },
  {
    to: '/generator',
    title: 'Gerador de código',
    description: 'Transforme ideias em códigos funcionais.',
    icon: Code2,
    accent: 'from-blue-600/20 to-indigo-600/20 text-blue-600 dark:text-blue-400',
  },
  {
    to: '/debug',
    title: 'Debug IA',
    description: 'Encontre erros e descubra como corrigi-los.',
    icon: Bug,
    accent: 'from-violet-600/20 to-purple-600/20 text-violet-600 dark:text-violet-400',
  },
  {
    to: '/explain',
    title: 'Explicador de código',
    description: 'Entenda códigos de maneira simples.',
    icon: FileCode2,
    accent: 'from-indigo-600/20 to-blue-600/20 text-indigo-600 dark:text-indigo-400',
  },
  {
    to: '/tutor',
    title: 'Tutor de programação',
    description: 'Aprenda programação com inteligência artificial.',
    icon: GraduationCap,
    accent: 'from-purple-600/20 to-violet-600/20 text-purple-600 dark:text-purple-400',
  },
];

const QUICK_START_PROMPTS = [
  'Como criar uma API REST com Flask?',
  'Crie um hook React com debounce em TypeScript.',
  'Por que ocorre erro de CORS entre Vite e Python Flask?',
  'Explique list comprehension em Python com exemplos práticos.',
  'Como estruturar autenticação com JWT no backend Flask?',
  'Escreva uma consulta SQL com JOIN e contagem agrupada.',
];

export function DashboardPage() {
  const navigate = useNavigate();

  const handleQuickPrompt = (prompt: string) => {
    navigate('/chat', { state: { prefillPrompt: prompt } });
  };

  return (
    <div className="space-y-10">
      {/* Hero section */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gradient-to-br from-violet-600/15 to-blue-600/15 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
              Olá, bem-vindo ao DevCopilot AI
            </h2>
            <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
              O que vamos construir hoje?
            </p>
          </div>
          <Link
            to="/chat"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 whitespace-nowrap shrink-0"
          >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            <span>Abrir Chat IA</span>
          </Link>
        </div>
      </section>

      {/* Five tools grid */}
      <section aria-labelledby="tools-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3
            id="tools-heading"
            className="text-base font-semibold text-zinc-950 dark:text-zinc-100"
          >
            Ferramentas de desenvolvimento
          </h3>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap shrink-0">
            5 módulos especializados
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOL_CARDS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.to}
                to={tool.to}
                className="group flex flex-col justify-between rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] p-5 hover:border-violet-500/40 dark:hover:border-violet-500/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                <div className="space-y-3.5">
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${tool.accent}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="text-base font-semibold text-zinc-950 dark:text-zinc-50 group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors">
                      {tool.title}
                    </h4>
                    <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {tool.description}
                    </p>
                  </div>
                </div>
                <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400">
                  <span>Acessar ferramenta</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Quick start prompts */}
      <section aria-labelledby="quick-start-heading" className="space-y-4">
        <div className="space-y-1">
          <h3
            id="quick-start-heading"
            className="text-base font-semibold text-zinc-950 dark:text-zinc-100"
          >
            Início rápido
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Selecione uma sugestão para preencher no Chat IA e revisar antes de enviar.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {QUICK_START_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleQuickPrompt(prompt)}
              className="group flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101016] px-4 py-3.5 text-left text-sm text-zinc-800 dark:text-zinc-200 hover:border-violet-500/40 hover:bg-zinc-50 dark:hover:bg-[#14141D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <span className="flex items-center gap-3 min-w-0">
                <Terminal
                  className="h-4 w-4 shrink-0 text-violet-500 dark:text-violet-400"
                  aria-hidden="true"
                />
                <span className="leading-snug">{prompt}</span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-violet-500 transition-colors"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
