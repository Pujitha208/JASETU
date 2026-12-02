export default function Card({
  id,
  children,
  header,
  footer,
  className = '',
  bodyClassName = '',
}) {
  return (
    <div
      id={id}
      className={`bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden ${className}`}
    >
      {header && (
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
          {header}
        </div>
      )}
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
      {footer && (
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-900/50">
          {footer}
        </div>
      )}
    </div>
  )
}
