"use client";

import { createContext, useActionState, useContext, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/lib/form";

const StateCtx = createContext<FormState>(undefined);

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

export function ActionForm({
  action,
  children,
  className = "space-y-4",
  resetOnSuccess = false,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resetOnSuccess && state?.ok) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <StateCtx.Provider value={state}>
      <form ref={ref} action={formAction} className={className}>
        <FormMessage />
        {children}
      </form>
    </StateCtx.Provider>
  );
}

function FormMessage() {
  const state = useContext(StateCtx);
  if (state?.error) return <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{state.error}</div>;
  if (state?.message) return <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">{state.message}</div>;
  return null;
}

export function FieldError({ name }: { name: string }) {
  const state = useContext(StateCtx);
  const err = state?.fieldErrors?.[name];
  return err ? <p className="mt-1 text-xs text-red-600">{err}</p> : null;
}

type FieldProps = {
  name: string;
  label: string;
  type?: string;
  defaultValue?: string | number | null;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  autoComplete?: string;
  className?: string;
};

export function Field({ name, label, type = "text", defaultValue, required, placeholder, hint, autoComplete, className }: FieldProps) {
  return (
    <div className={className}>
      <label className="label" htmlFor={name}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue ?? undefined}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="input"
      />
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      <FieldError name={name} />
    </div>
  );
}

export function TextArea({ name, label, defaultValue, required, rows = 4, placeholder, hint, className }: Omit<FieldProps, "type"> & { rows?: number }) {
  return (
    <div className={className}>
      <label className="label" htmlFor={name}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <textarea id={name} name={name} rows={rows} defaultValue={defaultValue ?? undefined} required={required} placeholder={placeholder} className="input" />
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      <FieldError name={name} />
    </div>
  );
}

export function Select({ name, label, options, defaultValue, className, required }: { name: string; label: string; options: { value: string; label: string }[]; defaultValue?: string; className?: string; required?: boolean }) {
  return (
    <div className={className}>
      <label className="label" htmlFor={name}>{label}</label>
      <select id={name} name={name} defaultValue={defaultValue} className="input" required={required}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <FieldError name={name} />
    </div>
  );
}

export function Checkbox({ name, label, defaultChecked, hint }: { name: string; label: ReactNode; defaultChecked?: boolean; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg p-1">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-700 accent-brand-700" />
      <span className="text-sm">
        <span className="font-medium text-slate-800">{label}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
    </label>
  );
}

export function SubmitButton({ children, className = "btn-primary", pendingText = "Folyamatban…" }: { children: ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

/** Egyszerű gomb-űrlap (pl. törlés), opcionális megerősítéssel */
export function ConfirmButton({
  action,
  children,
  confirm,
  className = "btn-secondary btn-sm",
  hidden = {},
}: {
  action: (fd: FormData) => Promise<void>;
  children: ReactNode;
  confirm?: string;
  className?: string;
  hidden?: Record<string, string>;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className="inline"
    >
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <SubmitButton className={className} pendingText="…">{children}</SubmitButton>
    </form>
  );
}
