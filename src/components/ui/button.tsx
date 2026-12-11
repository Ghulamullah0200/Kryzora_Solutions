import * as React from 'react';
import { clsx } from 'clsx';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'navy' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-bronze text-white hover:bg-bronze-hover border border-transparent shadow-sm disabled:opacity-50',
      navy: 'bg-navy text-white hover:bg-navy-800 border border-transparent shadow-sm disabled:opacity-50',
      secondary:
        'bg-surface text-ink border border-mist hover:bg-mist-50 disabled:opacity-50',
      ghost: 'bg-transparent text-ink hover:bg-mist-50 border border-transparent disabled:opacity-50',
      danger: 'bg-danger text-white hover:opacity-90 border border-transparent disabled:opacity-50',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'min-h-[40px] px-3 py-1.5 text-sm',
      md: 'min-h-[44px] px-4 py-2 text-sm',
      lg: 'min-h-[48px] px-6 py-2.5 text-base',
    };

    return (
      <button
        ref={ref}
        type={type}
        className={clsx(
          'inline-flex items-center justify-center gap-2 rounded font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze focus-visible:ring-offset-2 disabled:pointer-events-none',
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';
