import { Loader2 } from 'lucide-react'

export default function LoadingState({
  message = 'Loading...',
  className = '',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}
    >
      <Loader2 className="w-7 h-7 text-teal-400 animate-spin mb-3" />
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  )
}
