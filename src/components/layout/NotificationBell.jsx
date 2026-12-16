import { useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import useNotifications from '../../hooks/useNotifications'

const formatTime = (iso) => {
  if (!iso) return 'Just now'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? 'Just now' : date.toLocaleString()
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false)
  const {
    notifications,
    unreadCount,
    isLoading,
    notificationError,
    markAsRead,
    markAllAsRead,
  } = useNotifications()

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className="relative rounded-lg p-2 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-500 px-1 text-[10px] font-bold text-slate-950">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications panel"
          className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-800 bg-slate-900 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <span className="text-xs font-semibold text-white">
              Notifications ({unreadCount} unread)
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-400 hover:text-teal-300"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-800">
            {isLoading ? (
              <p className="p-5 text-center text-xs text-slate-400">
                Loading notifications...
              </p>
            ) : notificationError ? (
              <p role="alert" className="p-4 text-xs text-red-400">
                {notificationError}
              </p>
            ) : notifications.length === 0 ? (
              <p className="p-5 text-center text-xs text-slate-400">
                No notifications yet.
              </p>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => markAsRead(item.id)}
                  className={`w-full px-4 py-3 text-left transition-colors hover:bg-slate-800/50 ${
                    item.read ? 'opacity-65' : 'bg-teal-500/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">
                      {!item.read && (
                        <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-teal-400" />
                      )}
                      {item.title}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {formatTime(item.createdAt)}
                    </span>
                  </div>
                  {item.message && (
                    <p className="mt-1 text-xs text-slate-400">{item.message}</p>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
