import React from 'react';
import { Spinner } from './Spinner';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_STYLES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-zinc-900 text-white hover:bg-black border border-transparent focus-visible:ring-zinc-900 shadow-sm',
  secondary:
    'bg-zinc-100 text-zinc-900 hover:bg-zinc-200 border border-zinc-300 focus-visible:ring-zinc-500 shadow-sm',
  outline:
    'bg-white text-zinc-900 border border-zinc-300 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-zinc-900 shadow-sm',
  ghost:
    'bg-transparent text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 border border-transparent focus-visible:ring-zinc-900',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 border border-transparent focus-visible:ring-rose-600 shadow-sm',
};

const SIZE_STYLES: Record<NonNullable<ButtonProps['size']>, string> = {
  xs: 'text-xs px-2.5 py-1.5 rounded-md gap-1.5 font-medium',
  sm: 'text-xs px-3 py-2 rounded-md gap-1.5 font-medium',
  md: 'text-sm px-4 py-2.5 rounded-md gap-2 font-medium',
  lg: 'text-base px-5 py-3 rounded-md gap-2.5 font-semibold',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      isLoading = false,
      loadingText,
      leftIcon,
      rightIcon,
      children,
      disabled,
      className = '',
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading}
        className={`inline-flex items-center justify-center transition-colors duration-150 ease-out select-none active:scale-[0.98] motion-reduce:active:scale-100
          focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white
          disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none
          ${VARIANT_STYLES[variant]}
          ${SIZE_STYLES[size]}
          ${className}`}
        {...props}
      >
        {isLoading ? (
          <>
            <Spinner size={size === 'lg' ? 'md' : 'sm'} variant={variant === 'primary' || variant === 'danger' ? 'white' : 'muted'} />
            {loadingText ? <span>{loadingText}</span> : children}
          </>
        ) : (
          <>
            {leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
