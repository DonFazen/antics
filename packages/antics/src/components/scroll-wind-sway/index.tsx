import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface ScrollWindSwayProps extends AnticProps {
  /** The scrolling content. Each matched element hangs like a sign. */
  children: ReactNode
  /** Which elements inside the box hang, as a CSS selector. Default: its direct children. */
  selector?: string
  /** How hard scrolling pushes the signs. Default 1. */
  strength?: number
  /** Furthest a sign can lean, in degrees. Default 16. */
  maxAngle?: number
  className?: string
  style?: CSSProperties
}

const MAX = 60
const STIFF = 60 // pendulum pull back to hanging straight
const DRAG = 3.2

/**
 * A scroll box whose items hang from their top edge like signs in a breeze.
 * Scrolling leans them back in proportion to scroll speed and they swing to
 * rest afterwards; brushing the cursor up or down across one pushes it too.
 * Give it a height and it scrolls; without one it reacts to page scroll.
 */
export function ScrollWindSway({
  children,
  selector = ':scope > *',
  strength = 1,
  maxAngle = 16,
  className,
  style,
  ...schedule
}: ScrollWindSwayProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const root = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = root.current
    if (!el || !enabled || reduced) return
    const a = new Float32Array(MAX) // lean, radians
    const v = new Float32Array(MAX)
    const tall = new Float32Array(MAX) // tall items lean less, so they never poke far out
    let items: HTMLElement[] = []
    let saved: string[] = []
    let raf = 0
    let last = 0
    let px = NaN // where the pointer was, anywhere on the page
    let py = NaN
    const lim = (clamp(maxAngle, 0, 45) * Math.PI) / 180
    /** Moves whenever the content moves: by the box scrolling or by the page scrolling. */
    const where = () => el.getBoundingClientRect().top - el.scrollTop
    let pos = where()

    const release = () => {
      items.forEach((it, i) => {
        it.style.transform = saved[2 * i]
        it.style.transformOrigin = saved[2 * i + 1]
      })
    }
    const collect = () => {
      const found = Array.from(el.querySelectorAll<HTMLElement>(selector)).slice(0, MAX)
      // a change inside a card (a counter, a new line of text) must not stop it swinging
      if (items.length && found.length === items.length && found.every((it, i) => it === items[i])) return
      release()
      items = found
      saved = []
      items.forEach((it, i) => {
        saved.push(it.style.transform, it.style.transformOrigin)
        it.style.transformOrigin = '50% 0'
        tall[i] = Math.min(1, 110 / (it.offsetHeight || 1))
        a[i] = v[i] = 0
      })
    }

    const tick = (now: number) => {
      raf = 0
      const dt = Math.min((now - last) / 1000, 1 / 30)
      last = now
      let live = false
      for (let i = 0; i < items.length; i++) {
        const pace = 1 + ((i * 7) % 5) * 0.07 // each sign swings at its own pace
        v[i] += (-STIFF * pace * a[i] - DRAG * v[i]) * dt
        a[i] += v[i] * dt
        if (Math.abs(a[i]) > lim) {
          a[i] = clamp(a[i], -lim, lim)
          v[i] = 0
        }
        const css = items[i].style
        if (Math.abs(a[i]) > 0.002 || Math.abs(v[i]) > 0.02) {
          live = true
          css.transform = `perspective(800px) rotateX(${(a[i] * tall[i]).toFixed(4)}rad)`
        } else {
          a[i] = v[i] = 0
          css.transform = saved[2 * i]
        }
      }
      if (live) raf = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    /** Blow on every sign; each catches the gust a little differently. */
    const gust = (push: number) => {
      for (let i = 0; i < items.length; i++) v[i] += push * (0.8 + ((i * 3) % 4) * 0.13)
      wake()
    }

    const onScroll = () => {
      const p = where()
      const d = clamp(p - pos, -120, 120)
      pos = p
      if (d) gust(d * 0.0088 * strength)
    }
    const onMove = (e: PointerEvent) => {
      const x0 = px
      const y0 = py
      const dx = (px = e.clientX) - x0
      const dy = (py = e.clientY) - y0
      if (e.buttons || !dy) return
      /** Does the pointer's path since the last event cross this box? A fast brush can jump over several cards. */
      const crosses = (r: DOMRect) => {
        const p = (r.top - y0) / dy
        const q = (r.bottom - y0) / dy
        let from = Math.max(0, Math.min(p, q))
        let to = Math.min(1, Math.max(p, q))
        if (dx) {
          from = Math.max(from, Math.min((r.left - x0) / dx, (r.right - x0) / dx))
          to = Math.min(to, Math.max((r.left - x0) / dx, (r.right - x0) / dx))
        } else if (px < r.left || px > r.right) return false
        return from <= to
      }
      const box = el.getBoundingClientRect()
      if (!crosses(box)) return
      let hit = false
      for (let i = 0; i < items.length; i++) {
        const r = items[i].getBoundingClientRect()
        if (r.bottom < box.top || r.top > box.bottom || !crosses(r)) continue
        v[i] += clamp(dy, -30, 30) * 0.02 * strength
        hit = true
      }
      if (hit) wake()
    }

    collect()
    gust(-1.4 * strength) // a first breath of wind, so the signs are seen to hang
    const mo = new MutationObserver(collect)
    mo.observe(el, { childList: true, subtree: true })
    window.addEventListener('scroll', onScroll, { passive: true, capture: true })
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      mo.disconnect()
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('pointermove', onMove)
      release()
    }
  }, [enabled, reduced, selector, strength, maxAngle])

  return (
    <div ref={root} className={className} style={{ overflowY: 'auto', overflowX: 'hidden', ...style }} data-antic="">
      {children}
    </div>
  )
}
