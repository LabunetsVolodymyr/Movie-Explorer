import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/shared/ui/Button';
import { FormField, inputClasses } from '@/shared/ui/FormField';
import { PRIORITIES, WATCH_STATUSES, today, watchlistEntrySchema, type WatchlistEntryInput } from '../model/watchlist';

interface WatchlistEntryFormProps {
  defaultValues: WatchlistEntryInput;
  submitLabel: string;
  onSubmit: (values: WatchlistEntryInput) => void;
  onCancel?: () => void;
}

/**
 * Форма запису watchlist (React Hook Form + Zod) — використовується і для
 * створення (Create), і для редагування (Update). Сама форма нічого не зберігає:
 * валідні дані передаються батьківському компоненту через onSubmit,
 * а той викликає екшен Zustand-стору.
 */
export function WatchlistEntryForm({ defaultValues, submitLabel, onSubmit, onCancel }: WatchlistEntryFormProps) {
  const id = useId(); // унікальні id для зв'язку <label htmlFor> і <input id>
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<WatchlistEntryInput>({
    resolver: zodResolver(watchlistEntrySchema), // уся валідація — у Zod-схемі
    defaultValues,
    mode: 'onTouched', // помилки з'являються після того, як користувач покинув поле
  });

  // useWatch підписується на значення поля: поле "Дата перегляду"
  // показується лише для статусу "Переглянуто".
  const status = useWatch({ control, name: 'status' });
  const noteLength = useWatch({ control, name: 'note' })?.length ?? 0;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300">Статус</legend>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(WATCH_STATUSES).map(([value, label]) => (
            <label
              key={value}
              className="flex cursor-pointer items-center justify-center rounded-lg border border-zinc-300 px-2 py-2 text-center text-xs font-medium has-checked:border-brand-600 has-checked:bg-brand-50 has-checked:text-brand-700 has-focus-visible:outline-2 has-focus-visible:outline-brand-500 dark:border-zinc-700 dark:has-checked:bg-brand-700/20 dark:has-checked:text-brand-50"
            >
              <input type="radio" value={value} {...register('status')} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id={`${id}-priority`} label="Пріоритет">
          <select id={`${id}-priority`} {...register('priority')} className={inputClasses}>
            {Object.entries(PRIORITIES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </FormField>

        {status === 'watched' && (
          <FormField id={`${id}-date`} label="Дата перегляду" error={errors.watchedAt?.message}>
            <input
              id={`${id}-date`}
              type="date"
              max={today()}
              {...register('watchedAt')}
              aria-invalid={Boolean(errors.watchedAt)}
              aria-describedby={errors.watchedAt ? `${id}-date-error` : undefined}
              className={inputClasses}
            />
          </FormField>
        )}
      </div>

      <FormField id={`${id}-note`} label="Нотатка" error={errors.note?.message} hint={`${noteLength}/500`}>
        <textarea
          id={`${id}-note`}
          rows={3}
          {...register('note')}
          placeholder="Чому хочу подивитись, з ким, враження…"
          aria-invalid={Boolean(errors.note)}
          aria-describedby={errors.note ? `${id}-note-error` : `${id}-note-hint`}
          className={inputClasses}
        />
      </FormField>

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>Скасувати</Button>
        )}
        <Button type="submit" isLoading={isSubmitting} disabled={!isDirty && submitLabel === 'Зберегти'}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
