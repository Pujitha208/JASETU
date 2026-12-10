import { useCallback, useEffect, useMemo, useState } from 'react'
import useAuth from '../hooks/useAuth'
import { getSupabaseClient } from '../lib/supabase'
import {
  addNotificationUnique,
  buildAssignmentNotification,
  buildIncidentNotification,
  getUnreadCount,
  listUserNotifications,
  mapNotificationRow,
  markAllNotificationsRead,
  markAllNotificationsReadInDb,
  markNotificationRead,
  markNotificationReadInDb,
} from '../services/notificationService'
import { NotificationContext } from './notificationContext'

export function NotificationProvider({ children }) {
  const { session, role } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [notificationError, setNotificationError] = useState('')
  const userId = session?.user?.id || null

  useEffect(() => {
    const client = getSupabaseClient()
    if (!client || !userId || (role !== 'admin' && role !== 'volunteer')) {
      setNotifications([])
      setNotificationError('')
      return
    }

    let active = true
    setNotificationError('')
    setIsLoading(true)

    listUserNotifications(userId)
      .then((rows) => {
        if (!active) return
        setNotifications((curr) => {
          let merged = [...rows]
          for (const item of curr) {
            merged = addNotificationUnique(merged, item)
          }
          return merged
        })
      })
      .catch((err) => {
        if (!active) return
        setNotificationError(err?.message || 'Unable to load notifications.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    const channel = client.channel(`jasetu-notifications-${role}-${userId}`)

    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (!active) return
          const mapped = mapNotificationRow(payload.new)
          if (mapped) {
            setNotifications((curr) => addNotificationUnique(curr, mapped))
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (!active) return
          const mapped = mapNotificationRow(payload.new)
          if (mapped) {
            setNotifications((curr) =>
              curr.map((item) => (item.id === mapped.id ? mapped : item))
            )
          }
        }
      )

    if (role === 'admin') {
      channel
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'incidents' },
          (payload) => {
            if (!active) return
            const item = buildIncidentNotification(payload.eventType, payload.new)
            if (item) {
              setNotifications((curr) => addNotificationUnique(curr, item))
            }
          }
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'assignments' },
          (payload) => {
            if (!active) return
            const item = buildAssignmentNotification('INSERT', payload.new)
            if (item) {
              setNotifications((curr) =>
                addNotificationUnique(curr, {
                  ...item,
                  title: 'Volunteer assignment created',
                  message: `Incident ${payload.new?.incident_id || ''} assigned to volunteer.`.trim(),
                })
              )
            }
          }
        )
    } else if (role === 'volunteer') {
      channel
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'assignments',
            filter: `volunteer_id=eq.${userId}`,
          },
          (payload) => {
            if (!active) return
            const item = buildAssignmentNotification(payload.eventType, payload.new)
            if (item) {
              setNotifications((curr) => addNotificationUnique(curr, item))
            }
          }
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'incidents' },
          (payload) => {
            if (!active) return
            const item = buildIncidentNotification('UPDATE', payload.new)
            if (item) {
              setNotifications((curr) => addNotificationUnique(curr, item))
            }
          }
        )
    }

    channel.subscribe((status) => {
      if (!active) return
      if (status === 'CHANNEL_ERROR') {
        setNotificationError('Realtime notification connection interrupted.')
      }
    })

    return () => {
      active = false
      client.removeChannel(channel)
    }
  }, [userId, role])

  const markAsRead = useCallback((id) => {
    setNotifications((curr) => markNotificationRead(curr, id))
    if (String(id || '').match(/^[0-9a-f-]{36}$/i)) {
      markNotificationReadInDb(id).catch((err) => {
        setNotificationError(err?.message || 'Unable to update notification.')
      })
    }
  }, [])

  const markAllAsRead = useCallback(() => {
    setNotifications((curr) => markAllNotificationsRead(curr))
    if (userId) {
      markAllNotificationsReadInDb(userId).catch((err) => {
        setNotificationError(err?.message || 'Unable to update notifications.')
      })
    }
  }, [userId])

  const unreadCount = useMemo(() => getUnreadCount(notifications), [notifications])

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      isLoading,
      notificationError,
      markAsRead,
      markAllAsRead,
    }),
    [notifications, unreadCount, isLoading, notificationError, markAsRead, markAllAsRead]
  )

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}
