'use client';
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const control =
  'w-full rounded-xl border border-ink-900/15 bg-white px-4 text-[15px] text-ink-900 placeholder:text-ink-400 transition-colors hover:border-ink-900/30 focus-visible:border-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze-400/60 disabled:bg-ivory-100 disabled:text-ink-400 aria-[invalid=true]:border-danger-700';

export function Field({
  label, error, hint, children, className, htmlFor,
}: { label: string; error?: string; hint?: string; children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={htmlFor} className="block text-[13px] font-semibold text-ink-700">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-ink-400">{hint}</p>}
      {error && <p role="alert" className="text-xs font-medium text-danger-700">{error}</p>}
    </div>
  );
}

type FieldProps = { label: string; error?: string; hint?: string; wrapperClassName?: string };

export const TextField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldProps>(
  function TextField({ label, error, hint, wrapperClassName, className, id, ...props }, ref) {
    const uid = useId();
    const fid = id ?? uid;
    return (
      <Field label={label} error={error} hint={hint} htmlFor={fid} className={wrapperClassName}>
        <input ref={ref} id={fid} aria-invalid={Boolean(error)} aria-describedby={error ? `${fid}-e` : undefined} className={cn(control, 'h-12', className)} {...props} />
      </Field>
    );
  },
);

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps>(
  function TextArea({ label, error, hint, wrapperClassName, className, id, ...props }, ref) {
    const uid = useId();
    const fid = id ?? uid;
    return (
      <Field label={label} error={error} hint={hint} htmlFor={fid} className={wrapperClassName}>
        <textarea ref={ref} id={fid} aria-invalid={Boolean(error)} className={cn(control, 'min-h-32 py-3', className)} {...props} />
      </Field>
    );
  },
);

export const SelectField = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & FieldProps>(
  function SelectField({ label, error, hint, wrapperClassName, className, id, children, ...props }, ref) {
    const uid = useId();
    const fid = id ?? uid;
    return (
      <Field label={label} error={error} hint={hint} htmlFor={fid} className={wrapperClassName}>
        <div className="relative">
          <select ref={ref} id={fid} aria-invalid={Boolean(error)} className={cn(control, 'h-12 appearance-none pr-10', className)} {...props}>
            {children}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
        </div>
      </Field>
    );
  },
);

export function Checkbox({ label, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3 text-sm text-ink-600', className)}>
      <input type="checkbox" className="mt-0.5 size-[18px] shrink-0 cursor-pointer rounded border-ink-900/30 accent-ink-900" {...props} />
      <span>{label}</span>
    </label>
  );
}

export function FormMessage({ state }: { state?: { ok: boolean; message?: string } | null }) {
  if (!state?.message) return null;
  return (
    <p
      role={state.ok ? 'status' : 'alert'}
      className={cn('rounded-xl px-4 py-3 text-sm font-medium', state.ok ? 'bg-success-100 text-success-700' : 'bg-danger-100 text-danger-700')}
    >
      {state.message}
    </p>
  );
}
