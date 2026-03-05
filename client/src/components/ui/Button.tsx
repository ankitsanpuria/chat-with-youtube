import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  icon?: ReactNode
  iconPosition?: 'left' | 'right'
  loading?: boolean
  fullWidth?: boolean
  outline?: boolean
  iconOnly?: boolean
}

function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ')
}

const base =
  'relative inline-flex items-center justify-center rounded-lg font-medium transition-colors ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50'

const variants = {
  primary:
    'border border-primary-600 bg-primary-600 text-white hover:bg-primary-700 focus-visible:ring-primary-600',
  secondary:
    'border border-secondary-300 bg-surface-raised text-secondary-700 hover:bg-secondary-100 focus-visible:ring-secondary-400',
  ghost:
    'border border-transparent bg-transparent text-secondary-600 hover:bg-secondary-100 focus-visible:ring-secondary-400',
  danger:
    'border border-red-600 bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600',
}

const outlineVariants = {
  primary:
    'border border-primary-600 bg-transparent text-primary-600 hover:bg-primary-50 focus-visible:ring-primary-600',
  secondary:
    'border border-secondary-300 bg-transparent text-secondary-700 hover:bg-secondary-100 focus-visible:ring-secondary-400',
  ghost:
    'border border-transparent bg-transparent text-secondary-600 hover:bg-secondary-100 focus-visible:ring-secondary-400',
  danger:
    'border border-red-600 bg-transparent text-red-600 hover:bg-red-50 focus-visible:ring-red-600',
}

const sizes = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2.5',
}

const iconOnlySizes = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-11 w-11',
}

export function Button({
  type = 'button',
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  loading = false,
  fullWidth = false,
  outline = false,
  iconOnly = false,
  children,
  disabled,
  className,
  ...props
}: ButtonProps) {
  const variantClass = outline ? outlineVariants[variant] : variants[variant]
  const isDisabled = disabled || loading

  return (
    <button
      type={type}
      aria-busy={loading || undefined}
      aria-disabled={isDisabled || undefined}
      disabled={isDisabled}
      className={cx(
        base,
        variantClass,
        iconOnly ? iconOnlySizes[size] : sizes[size],
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {/* Spinner overlay */}
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        </span>
      )}

      {/* Content wrapper */}
      <span className={cx('flex items-center justify-center gap-inherit', loading && 'opacity-0')}>
        {icon && iconPosition === 'left' && <span className="flex shrink-0">{icon}</span>}

        {!iconOnly && children}

        {icon && iconPosition === 'right' && <span className="flex shrink-0">{icon}</span>}
      </span>
    </button>
  )
}