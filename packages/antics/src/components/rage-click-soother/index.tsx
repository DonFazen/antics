import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface RageClickSootherProps extends AnticProps {
  /** The area to watch. Its elements keep every click. */
  children: ReactNode
  /** Presses on the same element that count as frustration. Default 4. */
  clicks?: number
  /** They must all land within this many milliseconds. Default 1500. */
  within?: number
  /** Presses are grouped by the nearest match of this selector, else by the exact element pressed. */
  targets?: string
  /** The short apology. Default "That did not work, sorry." */
  message?: ReactNode
  /** Something helpful to put after the message, such as a "Get help" link. */
  action?: ReactNode
  /** How long the note stays before it fades by itself, in ms. Default 6000. */
  duration?: number
  /** `true` soothes the last pressed (or first matching) element now; `false` dismisses. */
  open?: boolean
  /** The soother appeared (frustration detected) or went away (faded, Escape, dismissed). */
  onOpenChange?: (open: boolean) => void
  /** Frustration detected on this element. Offer help, log it, retry. */
  onRage?: (element: Element) => void
  /** Ring, ripple and breathing dot colour. Default a calm blue. */
  color?: string
  /** Note background. */
  background?: string
  /** Note text colour. */
  textColor?: string
  className?: string
  style?: CSSProperties
}

interface Calm {
  x: number
  y: number
  w: number
  h: number
  rad: number
  /** where the last press landed */
  cx: number
  cy: number
  /** note position */
  mid: number
  below: boolean
  n: number
}

const FADE = 350
const CSS =
  '@keyframes antic-rc-breathe{0%,to{transform:scale(1);opacity:.45}40%,55%{transform:scale(var(--sx),var(--sy));opacity:1}}' +
  '@keyframes antic-rc-dot{0%,to{transform:scale(.7)}40%,55%{transform:scale(1.5)}}' +
  '@keyframes antic-rc-ripple{0%{transform:scale(.3);opacity:.45}to{transform:scale(3.4);opacity:0}}' +
  '@keyframes antic-rc-in{0%{opacity:0;transform:translate(-50%,6px)}}'

/**
 * Notices several quick, frustrated presses on the same element and answers
 * with a slow breathing ring around it, a soft ripple under each further press
 * and a short apology that fades by itself. Nothing is ever blocked: the
 * element keeps every click, and your app gets a callback to offer real help.
 */
export function RageClickSoother({
  children,
  clicks = 4,
  within = 1500,
  targets = 'button, a, input, select, summary, [role="button"]',
  message = 'That did not work, sorry.',
  action,
  duration = 6000,
  open,
  onOpenChange,
  onRage,
  color = '#8fd3ff',
  background = 'rgba(20,26,38,.97)',
  textColor = '#e8ecf3',
  className,
  style,
  ...schedule
}: RageClickSootherProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const [calm, setCalm] = useState<Calm | null>(null)
  const [leaving, setLeaving] = useState(false)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const note = useRef<HTMLDivElement | null>(null)
  const cb = useRef({ onOpenChange, onRage })
  cb.current = { onOpenChange, onRage }
  const s = useRef({ el: null as Element | null, last: null as Element | null, times: [] as number[], timer: 0, shown: false }).current

  const dismiss = () => {
    if (!s.shown) return
    s.shown = false
    clearTimeout(s.timer)
    // Hand focus back to the element if it is sitting on our dismiss button.
    if (note.current?.contains(document.activeElement)) (s.el as HTMLElement | null)?.focus?.()
    setLeaving(true)
    s.timer = window.setTimeout(() => setCalm(null), FADE)
    cb.current.onOpenChange?.(false)
  }

  /** Ring the element, ripple at the press and (re)start the fade timer. */
  const show = (el: Element, px?: number, py?: number) => {
    const host = hostRef.current
    if (!host) return
    const o = host.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    s.el = el
    s.shown = true
    setLeaving(false)
    setCalm((prev) => ({
      x: r.left - o.left,
      y: r.top - o.top,
      w: r.width,
      h: r.height,
      rad: parseFloat(getComputedStyle(el).borderRadius) || 6,
      cx: (px ?? r.left + r.width / 2) - o.left,
      cy: (py ?? r.top + r.height / 2) - o.top,
      mid: r.left - o.left + r.width / 2,
      below: o.bottom - r.bottom >= 48 || r.top - o.top < 48,
      n: (prev?.n ?? 0) + 1,
    }))
    clearTimeout(s.timer)
    s.timer = window.setTimeout(dismiss, duration)
  }

  // Count presses per element. Capture phase and passive: we only watch, the press goes on as normal.
  useEffect(() => {
    const host = hostRef.current
    if (!host || !enabled) return
    const onDown = (e: PointerEvent) => {
      const t = e.target
      if (e.button || !(t instanceof Element) || t.closest('[data-rc]')) return
      const el = t.closest(targets) ?? t
      if (el !== s.last) {
        s.last = el
        s.times.length = 0
      }
      s.times.push(e.timeStamp)
      if (s.times.length > clicks) s.times.shift()
      if (s.shown && el === s.el) show(el, e.clientX, e.clientY)
      else if (s.times.length >= clicks && e.timeStamp - s.times[0] <= within) {
        s.times.length = 0
        show(el, e.clientX, e.clientY)
        cb.current.onRage?.(el)
        cb.current.onOpenChange?.(true)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss()
    }
    // The layout moved under the ring: let go rather than point at the wrong place.
    let w = host.offsetWidth
    let h = host.offsetHeight
    const ro = new ResizeObserver(() => {
      if (w === (w = host.offsetWidth) && h === (h = host.offsetHeight)) return // the first report is not a change
      dismiss()
    })
    ro.observe(host)
    host.addEventListener('pointerdown', onDown, { capture: true, passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      ro.disconnect()
      host.removeEventListener('pointerdown', onDown, { capture: true })
      window.removeEventListener('keydown', onKey)
    }
  }, [enabled, clicks, within, targets, duration])

  useEffect(() => {
    if (open === undefined || !enabled) return
    if (!open) dismiss()
    else if (!s.shown) {
      const host = hostRef.current
      const el = s.last && host?.contains(s.last) ? s.last : host?.querySelector(targets)
      if (el) show(el)
    }
  }, [open, enabled])

  useEffect(() => () => clearTimeout(s.timer), [])

  const live = enabled && calm
  // Centre the note on the element, but keep the whole note inside the area.
  useLayoutEffect(() => {
    const el = note.current
    const W = hostRef.current?.offsetWidth ?? 0
    if (!el || !calm) return
    const half = Math.min(el.offsetWidth / 2 + 6, W / 2)
    el.style.left = clamp(calm.mid, half, W - half) + 'px'
  })
  return (
    <div ref={hostRef} className={className} data-antic="" style={{ position: 'relative', ...style }}>
      {children}
      {live && (
        <div data-rc="" style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none', opacity: leaving ? 0 : 1, transition: `opacity ${FADE}ms` }}>
          <style>{CSS}</style>
          {/* the ring grows by the same few pixels on every side, whatever the element's shape */}
          <div
            aria-hidden="true"
            style={
              {
                position: 'absolute',
                left: calm.x - 4,
                top: calm.y - 4,
                width: calm.w + 8,
                height: calm.h + 8,
                boxSizing: 'border-box',
                borderRadius: calm.rad + 4,
                border: `2px solid ${color}`,
                boxShadow: `0 0 14px ${color}`,
                '--sx': 1 + 10 / (calm.w + 8),
                '--sy': 1 + 10 / (calm.h + 8),
                animation: reduced ? undefined : 'antic-rc-breathe 5s ease-in-out infinite',
              } as CSSProperties
            }
          />
          {!reduced && (
            <div
              key={calm.n}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: calm.cx - 14,
                top: calm.cy - 14,
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: color,
                opacity: 0,
                animation: 'antic-rc-ripple .9s ease-out',
              }}
            />
          )}
          <div
            ref={note}
            role="status"
            style={{
              position: 'absolute',
              left: 0,
              width: 'max-content',
              top: calm.below ? calm.y + calm.h + 14 : undefined,
              bottom: calm.below ? undefined : `calc(100% - ${calm.y - 14}px)`,
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 6px 6px 12px',
              borderRadius: 999,
              border: `1px solid ${color}`,
              background,
              color: textColor,
              font: '500 13px/1.2 system-ui,sans-serif',
              whiteSpace: 'nowrap',
              animation: 'antic-rc-in .3s ease-out',
            }}
          >
            <span
              aria-hidden="true"
              style={{ width: 8, height: 8, borderRadius: '50%', background: color, animation: reduced ? undefined : 'antic-rc-dot 5s ease-in-out infinite' }}
            />
            <span>{message}</span>
            {action && <span style={{ pointerEvents: 'auto' }}>{action}</span>}
            <button
              type="button"
              aria-label="Dismiss"
              onClick={dismiss}
              style={{
                pointerEvents: 'auto',
                font: 'inherit',
                lineHeight: 1,
                color: 'inherit',
                padding: '3px 7px',
                border: 0,
                borderRadius: 999,
                background: 'rgba(128,140,160,.25)',
                cursor: 'pointer',
              }}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
