import { PROGRAMMING_LANGUAGES, type ProgrammingLanguage } from '../../types';

interface LanguageSelectProps {
  id: string;
  value: ProgrammingLanguage;
  onChange: (language: ProgrammingLanguage) => void;
  label?: string;
}

export function LanguageSelect({
  id,
  value,
  onChange,
  label = 'Linguagem',
}: LanguageSelectProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as ProgrammingLanguage)}
        className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700/80 bg-white dark:bg-[#111118] px-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition-colors"
      >
        {PROGRAMMING_LANGUAGES.map((lang) => (
          <option key={lang} value={lang}>
            {lang}
          </option>
        ))}
      </select>
    </div>
  );
}
