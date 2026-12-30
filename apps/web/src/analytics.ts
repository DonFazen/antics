type Send = (...args: unknown[]) => void
type Page = { url: string }

/** Counts page views with Vercel Web Analytics, on the live site only. It sets no cookies. */
export function startAnalytics() {
  if (!import.meta.env.PROD || !location.hostname.endsWith('.vercel.app')) return
  const w = window as Window & { va?: Send; vaq?: unknown[][] }
  w.va ??= (...args) => (w.vaq ??= []).push(args)
  // the address holds what was typed into the search box: only the page itself is counted
  w.va('beforeSend', (event: Page) => ({ ...event, url: event.url.split(/[?#]/)[0] }))
  const script = document.createElement('script')
  script.defer = true
  script.src = '/_vercel/insights/script.js'
  document.head.append(script)
}
