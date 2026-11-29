import React from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
  showCount?: boolean;
  maxCharacters?: number;
  containerClassName?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      helperText,
      error,
      showCount = false,
      maxCharacters,
      maxLength,
      value,
      id,
      disabled,
      className = '',
      containerClassName = '',
      onChange,
      ...props
    },
    ref
  ) => {
    const textareaId = id || React.useId();
    const helperId = `${textareaId}-helper`;
    const errorId = `${textareaId}-error`;

    const limit = maxCharacters ?? maxLength;
    const currentLength = typeof value === 'string' ? value.length : 0;
    const isNearLimit = limit ? currentLength > limit * 0.9 : false;
    const isAtLimit = limit ? currentLength >= limit : false;

    return (
      <div className={`w-full flex flex-col space-y-1.5 ${containerClassName}`}>
        <div className="flex items-center justify-between">
          {label && (
            <label
              htmlFor={textareaId}
              className="text-xs font-semibold text-slate-700 dark:text-slate-300 tracking-wide select-none"
            >
              {label}
              {props.required && <span className="text-rose-500 dark:text-rose-400 ml-0.5">*</span>}
            </label>
          )}

          {showCount && limit && (
            <span
              className={`text-[11px] font-mono select-none ${
                isAtLimit
                  ? 'text-rose-600 font-bold'
                  : isNearLimit
                  ? 'text-amber-600'
                  : 'text-zinc-500'
              }`}
            >
              {currentLength} / {limit}
            </span>
          )}
        </div>

        <textarea
          ref={ref}
          id={textareaId}
          disabled={disabled}
          maxLength={limit}
          value={value}
          onChange={onChange}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className={`w-full text-sm bg-white border rounded-md p-3 transition-colors placeholder:text-zinc-400 text-zinc-950
            focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:ring-zinc-900
            disabled:opacity-50 disabled:bg-zinc-100 disabled:cursor-not-allowed
            min-h-[100px] resize-y
            ${
              error
                ? 'border-rose-500 focus:border-rose-600'
                : 'border-zinc-300 hover:border-zinc-400 focus:border-zinc-900'
            }
            ${className}`}
          {...props}
        />

        {error ? (
          <p id={errorId} className="text-xs text-rose-600 font-medium">
            {error}
          </p>
        ) : helperText ? (
          <p id={helperId} className="text-xs text-zinc-500">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
