import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cx } from "../../util";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, id, className, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const descId = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={descId}
        className={cx("input", error && "border-diagnostician focus:border-diagnostician", className)}
        {...rest}
      />
      {error ? (
        <p id={descId} role="alert" className="text-xs text-diagnostician">
          {error}
        </p>
      ) : hint ? (
        <p id={descId} className="text-[11px] text-slate-400 dark:text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
});

export default Input;
