import { COMPLEXITY_LEVELS, type ComplexityLevel } from '../../types';

interface LevelSelectProps {
  id: string;
  value: ComplexityLevel;
  onChange: (level: ComplexityLevel) => void;
  label?: string;
}

export function LevelSelect({
  id,
  value,
  onChange,
  label = 'Complexidade',
}: LevelSelectProps) {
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
        onChange={(e) => onChange(e.target.value as ComplexityLevel)}
        className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700/80 bg-white dark:bg-[#111118] px-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition-colors"
      >
        {COMPLEXITY_LEVELS.map((level) => (
          <option key={level} value={level}>
            {level}
          </option>
        ))}
      </select>
    </div>
  );
}
