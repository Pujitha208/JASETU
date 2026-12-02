import { Loader2 } from 'lucide-react'

const VARIANTS = {
  primary: 'bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold border border-transparent',
  secondary: 'bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium border border-slate-700',
  outline: 'bg-transparent hover:bg-slate-800/60 text-slate-200 font-medium border border-slate-700 hover:border-slate-500',
  danger: 'bg-red-600 hover:bg-red-500 text-white font-semibold border border-transparent',
  ghost: 'bg-transparent hover:bg-slate-800/60 text-slate-300 hover:text-white font-medium border border-transparent',
}

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2 text-sm rounded-lg gap-2',
  lg: 'px-5 py-2.5 text-base rounded-xl gap-2',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  const isDisabled = disabled || loading

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : Icon ? (
        <Icon className="w-4 h-4 shrink-0" />
      ) : null}
      {children}
    </button>
  )
}
