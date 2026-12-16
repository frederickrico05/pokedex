// Serves /api/subscribe and sends raid reminders. Everything else is a static file.
import { due } from './due.js'

const FEED = 'https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.min.json'
// Only real browser push services, so nobody can make the Worker call arbitrary URLs.
const PUSH_HOSTS = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com']

const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const json = (v) => b64(new TextEncoder().encode(JSON.stringify(v)))
const keyFor = async (endpoint) => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)))

export const pushHost = (endpoint) => {
  try {
    const u = new URL(endpoint)
    return u.protocol === 'https:' && PUSH_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`))
  } catch { return false }
}

async function signedIn(request, env) {
  const authorization = request.headers.get('Authorization')
  if (!authorization) return false
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { authorization, apikey: env.SUPABASE_ANON_KEY } })
  return r.ok
}

async function subscribe(request, env) {
  if (!['POST', 'DELETE'].includes(request.method)) return new Response(null, { status: 405 })
  if (!(await signedIn(request, env))) return new Response(null, { status: 401 })
  const { endpoint, timeZone } = await request.json().catch(() => ({}))
  if (typeof endpoint !== 'string' || endpoint.length > 1000 || !pushHost(endpoint)) return new Response(null, { status: 400 })
  const key = await keyFor(endpoint)
  if (request.method === 'DELETE') await env.SUBS.delete(key)
  else {
    try { new Intl.DateTimeFormat('en', { timeZone }) } catch { return new Response(null, { status: 400 }) }
    await env.SUBS.put(key, '', { metadata: { endpoint, timeZone } })
  }
  return new Response(null, { status: 204 })
}

// A push with no payload: the service worker looks up what is starting. Only the VAPID signature is needed.
async function vapid(endpoint, env) {
  const key = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE_JWK), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const body = `${json({ typ: 'JWT', alg: 'ES256' })}.${json({
    aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 3600, sub: 'https://pokedex.fredrico.dev',
  })}`
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(body))
  return `vapid t=${body}.${b64(sig)}, k=${env.VAPID_PUBLIC_KEY}`
}

async function remind(now, env) {
  const events = await (await fetch(FEED)).json()
  // ponytail: one run sends to at most ~45 devices (free-plan subrequest limit); move to Queues if it grows.
  const { keys } = await env.SUBS.list({ limit: 1000 })
  const targets = keys.filter((k) => due(events, now, k.metadata.timeZone)).slice(0, 45)
  await Promise.allSettled(targets.map(async ({ name, metadata }) => {
    const r = await fetch(metadata.endpoint, {
      method: 'POST', headers: { Authorization: await vapid(metadata.endpoint, env), TTL: '3600', Urgency: 'normal' },
    })
    if (r.status === 404 || r.status === 410) await env.SUBS.delete(name)
  }))
}

export default {
  fetch: (request, env) =>
    new URL(request.url).pathname === '/api/subscribe' ? subscribe(request, env) : env.ASSETS.fetch(request),
  scheduled: (event, env, ctx) => ctx.waitUntil(remind(event.scheduledTime, env)),
}
