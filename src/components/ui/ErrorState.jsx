import { AlertCircle } from 'lucide-react'
import Button from './Button'

export default function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load this section. Please try again.',
  onRetry,
  className = '',
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center py-10 px-4 text-center border border-red-500/20 rounded-xl bg-red-500/5 ${className}`}
    >
      <div className="w-11 h-11 rounded-xl bg-red-500/10 flex items-center justify-center mb-3">
        <AlertCircle className="w-5 h-5 text-red-400" />
      </div>
      <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
      <p className="mt-1 text-xs text-slate-400 max-w-sm">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          Retry
        </Button>
      )}
    </div>
  )
}
