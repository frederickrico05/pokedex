import { getFeed, type GameEvent } from './feed'
import { supabase } from './supabase'

const KEY = 'notify:v1'
const TYPES = ['raid-battles', 'raid-hour', 'raid-day', 'community-day']
const native = () => 'Capacitor' in window

export const notifySupported = () => native() || ('PushManager' in window && 'serviceWorker' in navigator)
export const notifyOn = () => localStorage.getItem(KEY) === '1'

// Android app: web push doesn't work in a WebView, so schedule reminders on the phone itself.
export async function schedulePhone() {
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  const pending = await LocalNotifications.getPending()
  if (pending.notifications.length) await LocalNotifications.cancel(pending)
  if (!notifyOn()) return
  const now = Date.now()
  const soon = (await getFeed<GameEvent>('events'))
    .flatMap((e) => (TYPES.includes(e.eventType) && e.start ? [{ e, at: +new Date(e.start) - 3_600_000 }] : []))
    .filter((x) => x.at > now)
    .sort((a, b) => a.at - b.at)
    .slice(0, 40)
  if (soon.length)
    await LocalNotifications.schedule({
      notifications: soon.map(({ e, at }, i) => ({ id: i + 1, title: 'Starting in an hour', body: e.name, schedule: { at: new Date(at) } })),
    })
}

async function api(method: 'POST' | 'DELETE', endpoint: string) {
  const token = (await supabase!.auth.getSession()).data.session?.access_token
  const r = await fetch('/api/subscribe', {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
  })
  if (!r.ok) throw new Error('Could not save your reminder setting. Try again.')
}

export async function setNotify(on: boolean) {
  if (native()) {
    const { LocalNotifications } = await import('@capacitor/local-notifications')
    if (on && (await LocalNotifications.requestPermissions()).display !== 'granted')
      throw new Error('Notifications are blocked in your phone settings.')
    localStorage.setItem(KEY, on ? '1' : '0')
    return schedulePhone()
  }
  const reg = await navigator.serviceWorker.getRegistration()
  if (!reg) throw new Error('Reload the page once, then try again.')
  if (on) {
    if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are blocked in your browser.')
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true, applicationServerKey: import.meta.env.VITE_VAPID_PUBLIC_KEY,
    })
    await api('POST', sub.endpoint)
  } else {
    const sub = await reg.pushManager.getSubscription()
    if (sub) { await api('DELETE', sub.endpoint); await sub.unsubscribe() }
  }
  localStorage.setItem(KEY, on ? '1' : '0')
}
