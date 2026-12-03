import { useId, useState } from 'react';
import { cn } from '@/shared/lib/cn';

interface StarRatingInputProps {
  value: number | null;
  onChange: (value: number) => void;
  max?: number;
  label: string;
  invalid?: boolean;
  disabled?: boolean;
}

/**
 * Доступний вибір оцінки: під капотом — група radio-кнопок, тож стрілки, Tab
 * і скрінрідери працюють без додаткового коду. Зірочки — лише візуальне оформлення.
 */
export function StarRatingInput({ value, onChange, max = 10, label, invalid, disabled }: StarRatingInputProps) {
  const name = useId();
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? 0;

  return (
    <fieldset disabled={disabled} aria-invalid={invalid || undefined} className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="flex flex-wrap items-center gap-0.5" onMouseLeave={() => setHover(null)}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <label
            key={n}
            onMouseEnter={() => setHover(n)}
            className={cn(
              'cursor-pointer rounded text-2xl leading-none transition-transform select-none hover:scale-110 has-focus-visible:outline-2 has-focus-visible:outline-brand-500',
              n <= shown ? 'text-amber-400' : 'text-zinc-300 dark:text-zinc-700',
            )}
          >
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="sr-only"
              aria-label={`${n} з ${max}`}
            />
            ★
          </label>
        ))}
        <span className="ml-2 w-10 text-sm font-semibold tabular-nums" aria-hidden="true">
          {shown ? `${shown}/${max}` : ''}
        </span>
      </div>
    </fieldset>
  );
}
