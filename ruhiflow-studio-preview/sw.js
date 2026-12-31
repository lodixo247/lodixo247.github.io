/* RuhiFlow service worker: static-asset cache + Web Push display.
   Push payloads are JSON { title, body, href, tag } from lib/server/push.ts.
   Only static assets are cached — never pages, RSC payloads or API responses,
   so signed-in data cannot linger on a shared device after sign-out. */
const CACHE = 'ruhiflow-v4'
const OFFLINE_URL = '/ruhiflow-studio-preview/offline'
// The offline page is public and static, so it is the one page precached.
// Signed-in pages are never cached (see the fetch handler).
const SHELL = [OFFLINE_URL, '/ruhiflow-studio-preview/icons/icon-192.svg', '/ruhiflow-studio-preview/icons/icon-512.svg', '/ruhiflow-studio-preview/icon.svg']
const STATIC_PREFIXES = ['/ruhiflow-studio-preview/_next/static/', '/ruhiflow-studio-preview/_next/image', '/ruhiflow-studio-preview/icons/', '/ruhiflow-studio-preview/images/']
const STATIC_EXTENSIONS = ['.css', '.js', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.ico', '.woff', '.woff2']

function isStaticAsset(url) {
  if (url.pathname === '/ruhiflow-studio-preview/sw.js') return false
  if (STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return true
  return STATIC_EXTENSIONS.some((extension) => url.pathname.endsWith(extension))
}

/** Notification links must stay on this origin; anything else goes home. */
function safeHref(href) {
  try {
    const url = new URL(typeof href === 'string' && href ? href : '/', self.location.origin)
    if (url.origin !== self.location.origin) return '/'
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return '/'
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  // Navigations: network only, with the precached offline page as the
  // fallback when there is no connection. The visited page itself is
  // never stored, so signed-in data cannot linger on a shared device.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(OFFLINE_URL).then((cached) => cached || Response.error()),
      ),
    )
    return
  }
  // Pages, APIs and data fetches are never cached: network only.
  if (!isStaticAsset(url)) return
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(() => caches.match(request).then((cached) => cached || Response.error())),
  )
})

self.addEventListener('push', (event) => {
  let data = { title: 'RuhiFlow', body: 'You have a new alert.', href: '/', tag: 'ruhiflow' }
  try {
    if (event.data) data = { ...data, ...event.data.json() }
  } catch {
    if (event.data) data.body = event.data.text()
  }
  const title = typeof data.title === 'string' && data.title ? data.title.slice(0, 160) : 'RuhiFlow'
  const body = typeof data.body === 'string' ? data.body.slice(0, 500) : ''
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/ruhiflow-studio-preview/icons/icon-192.svg',
      badge: '/ruhiflow-studio-preview/icons/icon-192.svg',
      tag: typeof data.tag === 'string' && data.tag ? data.tag.slice(0, 120) : 'ruhiflow',
      data: { href: safeHref(data.href) },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const href = safeHref(event.notification.data && event.notification.data.href)
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(href)
          return client.focus()
        }
      }
      return self.clients.openWindow(href)
    }),
  )
})

// The push toggle records which audience ('studio' | 'family') this device
// subscribed as in IndexedDB — the one store both the page and this worker
// can read. Without it, a family device whose browser also holds a studio
// session would be re-registered as studio after a subscription rotation.
// The server also recovers the audience from the old endpoint's stored
// owner, so this is a belt-and-braces pair, not a single point of failure.
function storedPushAudience() {
  return new Promise((resolve) => {
    try {
      const open = indexedDB.open('ruhiflow-push', 1)
      open.onupgradeneeded = () => open.result.createObjectStore('meta')
      open.onerror = () => resolve(null)
      open.onsuccess = () => {
        try {
          const request = open.result.transaction('meta', 'readonly').objectStore('meta').get('audience')
          request.onsuccess = () =>
            resolve(request.result === 'studio' || request.result === 'family' ? request.result : null)
          request.onerror = () => resolve(null)
        } catch {
          resolve(null)
        }
      }
    } catch {
      resolve(null)
    }
  })
}

self.addEventListener('pushsubscriptionchange', (event) => {
  // Re-subscribe with the same key and re-register with the server, naming
  // the audience this device belongs to and the endpoint it replaces.
  const oldEndpoint = event.oldSubscription ? event.oldSubscription.endpoint : undefined
  event.waitUntil(
    (async () => {
      let subscription = event.newSubscription || null
      if (!subscription) {
        if (!event.oldSubscription) return
        subscription = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: event.oldSubscription.options.applicationServerKey,
        })
      }
      const audience = await storedPushAudience()
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: subscription.toJSON(), audience: audience || undefined, oldEndpoint }),
      })
    })().catch(() => undefined),
  )
})
