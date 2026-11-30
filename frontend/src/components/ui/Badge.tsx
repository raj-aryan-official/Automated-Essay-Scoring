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
    badge: 'bg-zinc-100 text-zinc-900 border-zinc-300',
    dot: 'bg-zinc-500',
  },
  primary: {
    badge: 'bg-zinc-900 text-white border-zinc-900 font-semibold',
    dot: 'bg-white',
  },
  success: {
    badge: 'bg-emerald-50 text-emerald-900 border-emerald-300 font-semibold',
    dot: 'bg-emerald-600',
  },
  warning: {
    badge: 'bg-amber-50 text-amber-900 border-amber-300 font-semibold',
    dot: 'bg-amber-600',
  },
  danger: {
    badge: 'bg-rose-50 text-rose-900 border-rose-300 font-semibold',
    dot: 'bg-rose-600',
  },
  info: {
    badge: 'bg-sky-50 text-sky-900 border-sky-300 font-semibold',
    dot: 'bg-sky-600',
  },
  'score-low': {
    badge: 'bg-rose-50 text-rose-900 border-rose-300 font-semibold',
    dot: 'bg-rose-600',
  },
  'score-mid': {
    badge: 'bg-amber-50 text-amber-900 border-amber-300 font-semibold',
    dot: 'bg-amber-600',
  },
  'score-high': {
    badge: 'bg-emerald-50 text-emerald-900 border-emerald-300 font-semibold',
    dot: 'bg-emerald-600',
  },
  outline: {
    badge: 'bg-white text-zinc-900 border-zinc-300',
    dot: 'bg-zinc-500',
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
