export default function Input({
  label,
  id,
  error,
  disabled = false,
  className = '',
  ...props
}) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-slate-300"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        className={`w-full px-3.5 py-2 text-sm bg-slate-900 border rounded-lg text-slate-100 placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/60 focus:border-teal-500 disabled:opacity-50 disabled:cursor-not-allowed ${
          error
            ? 'border-red-500/70 focus:ring-red-500/50 focus:border-red-500'
            : 'border-slate-700 hover:border-slate-600'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  )
}
