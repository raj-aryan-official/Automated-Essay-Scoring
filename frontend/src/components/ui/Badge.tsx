import React from 'react';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | 'default'
    | 'primary'
    | 'success'
    | 'warning'
    | 'danger'
    | 'info'
    | 'score-low'
    | 'score-mid'
    | 'score-high'
    | 'outline';
  size?: 'sm' | 'md' | 'lg';
  withDot?: boolean;
  leftIcon?: React.ReactNode;
}

const VARIANT_STYLES: Record<
  NonNullable<BadgeProps['variant']>,
  { badge: string; dot: string }
> = {
  default: {
    badge: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700',
    dot: 'bg-zinc-400',
  },
  primary: {
    badge: 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 border-zinc-900 dark:border-zinc-100 font-medium',
    dot: 'bg-zinc-100 dark:bg-zinc-900',
  },
  success: {
    badge: 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
  },
  warning: {
    badge: 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/50',
    dot: 'bg-amber-600 dark:bg-amber-400',
  },
  danger: {
    badge: 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/50',
    dot: 'bg-rose-600 dark:bg-rose-400',
  },
  info: {
    badge: 'bg-sky-50 dark:bg-sky-950/30 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800/50',
    dot: 'bg-sky-600 dark:bg-sky-400',
  },
  'score-low': {
    badge: 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/50 font-semibold',
    dot: 'bg-rose-600 dark:bg-rose-400',
  },
  'score-mid': {
    badge: 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/50 font-semibold',
    dot: 'bg-amber-600 dark:bg-amber-400',
  },
  'score-high': {
    badge: 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50 font-semibold',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
  },
  outline: {
    badge: 'bg-transparent text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700',
    dot: 'bg-zinc-400',
  },
};

const SIZE_STYLES: Record<NonNullable<BadgeProps['size']>, string> = {
  sm: 'text-[10px] px-1.5 py-0.5 rounded gap-1',
  md: 'text-xs px-2.5 py-0.5 rounded-md gap-1.5',
  lg: 'text-sm px-3 py-1 rounded-md gap-2',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  size = 'md',
  withDot = false,
  leftIcon,
  children,
  className = '',
  ...props
}) => {
  const currentVariant = VARIANT_STYLES[variant];

  const resolvedIcon = React.useMemo(() => {
    if (leftIcon) return leftIcon;
    if (variant === 'score-low') {
      return <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" aria-hidden="true" />;
    }
    if (variant === 'score-mid') {
      return <Clock className="w-3 h-3 text-amber-600 shrink-0" aria-hidden="true" />;
    }
    if (variant === 'score-high') {
      return <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" aria-hidden="true" />;
    }
    return null;
  }, [leftIcon, variant]);

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap font-medium border leading-none tracking-wide select-none ${currentVariant.badge} ${SIZE_STYLES[size]} ${className}`}
      {...props}
    >
      {resolvedIcon ? (
        <span className="inline-flex shrink-0">{resolvedIcon}</span>
      ) : withDot ? (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${currentVariant.dot}`}
          aria-hidden="true"
        />
      ) : null}
      <span>{children}</span>
    </span>
  );
};
