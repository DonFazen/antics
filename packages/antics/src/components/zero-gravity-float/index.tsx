import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { clamp, prefersReducedMotion, rand, useEnabled, type AnticProps } from '../../core'

export interface ZeroGravityFloatProps extends AnticProps {
  /** The area that loses gravity. Things bounce off its edges. */
  children: ReactNode
  /** Switch it on without the secret word. When set, your app decides: update it in `onOpenChange`. */
  open?: boolean
  /** It switched itself (word typed, Escape, Dock pressed). */
  onOpenChange?: (open: boolean) => void
  /** Secret word to type outside a text field. Default `'float'`. */
  word?: string
  /** What comes loose. Default: headings, text, buttons, links, images and anything with `data-float`. */
  selector?: string
  /** How fast things drift, in px/s. Default 26. */
  drift?: number
  /** How hard the cursor pushes. Default 1. */
  push?: number
  /** Colour of space. */
  spaceColor?: string
  /** Colour of the stars. */
  starColor?: string
  className?: string
  style?: CSSProperties
}

interface Body {
  el: HTMLElement
  /** The style attribute to put back. */
  css: string | null
  /** Home box, relative to the area. */
  hx: number
  hy: number
  w: number
  h: number
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  m: number
}

const MAX = 40
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

/**
 * Typing the secret word switches gravity off: the real headings, buttons and
 * pictures lift out of the page and drift, bump off each other and can be
 * pushed, grabbed and thrown. Scrolling fires the thrusters. Escape glides
 * every piece back into its slot.
 */
export function ZeroGravityFloat({
  children,
  open,
  onOpenChange,
  word = 'float',
  selector = 'h1,h2,h3,h4,p,button,a,img,svg,li,input,[data-float]',
  drift = 26,
  push = 1,
  spaceColor = '#0a0c24',
  starColor = '#dfe6ff',
  className,
  style,
  ...schedule
}: ZeroGravityFloatProps) {
  const enabled = useEnabled(schedule)
  const [own, setOn] = useState(false)
  const on = open ?? own // the app decides when it passes `open`
  const host = useRef<HTMLDivElement | null>(null)
  const field = useRef<HTMLDivElement | null>(null)
  const live = enabled && on
  const opts = useRef({ drift, push, onOpenChange })
  opts.current = { drift, push, onOpenChange }
  const s = useRef({ bodies: [] as Body[], docking: false, raf: 0 }).current

  const toggle = (next: boolean) => {
    setOn(next)
    opts.current.onOpenChange?.(next)
  }
  useEffect(() => {
    if (!enabled) return
    let typed = ''
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return on ? toggle(false) : undefined
      if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return
      typed = (typed + e.key.toLowerCase()).slice(-word.length)
      if (word && typed === word.toLowerCase()) {
        typed = ''
        toggle(!on)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [enabled, on, word])

  const restore = () => {
    cancelAnimationFrame(s.raf)
    s.raf = 0
    for (const b of s.bodies) {
      if (b.css === null) b.el.removeAttribute('style')
      else b.el.setAttribute('style', b.css)
    }
    s.bodies = []
  }
  useEffect(() => restore, [])

  useEffect(() => {
    const area = host.current
    const box = field.current
    if (!area || !box) return
    const reduced = prefersReducedMotion()
    if (!live) {
      if (reduced) restore()
      s.docking = true
      return
    }
    s.docking = false
    const size = () => ({ W: area.offsetWidth, H: area.offsetHeight })

    if (!s.bodies.length) {
      const at = area.getBoundingClientRect()
      const all = [...box.querySelectorAll<HTMLElement>(selector)]
      // only the outermost match floats; what is inside goes along with it
      for (const el of all.filter((e) => !all.some((o) => o !== e && o.contains(e))).slice(0, MAX)) {
        const r = el.getBoundingClientRect()
        if (r.width < 4 || r.height < 4) continue
        const css = el.getAttribute('style')
        const inline = getComputedStyle(el).display === 'inline'
        // hug the words, so a short line does not float as a wide empty box
        const range = document.createRange()
        range.selectNodeContents(el)
        const t = el.childElementCount || /^(IMG|svg|INPUT)$/.test(el.tagName) ? r : range.getBoundingClientRect()
        s.bodies.push({
          el,
          css,
          hx: t.left - at.left + t.width / 2,
          hy: t.top - at.top + t.height / 2,
          w: t.width,
          h: t.height,
          x: 0,
          y: 0,
          vx: rand(-1, 1) * opts.current.drift,
          vy: -rand(0.5, 1.6) * opts.current.drift,
          a: 0,
          va: rand(-0.25, 0.25),
          m: Math.max(400, t.width * t.height),
        })
        const st = el.style
        if (inline) st.display = 'inline-block'
        st.transformOrigin = `${t.left - r.left + t.width / 2}px ${t.top - r.top + t.height / 2}px`
        st.position = getComputedStyle(el).position === 'static' ? 'relative' : ''
        st.zIndex = '1'
        st.willChange = 'translate, rotate'
        st.cursor = 'grab'
        st.touchAction = 'none'
        st.userSelect = 'none'
      }
    }
    const { bodies } = s
    const paint = (b: Body) => {
      b.el.style.translate = `${b.x.toFixed(2)}px ${b.y.toFixed(2)}px`
      b.el.style.rotate = `${b.a.toFixed(4)}rad`
    }
    if (reduced) {
      bodies.forEach((b, i) => {
        b.y = (i % 2 ? 1 : -1) * 6
        b.a = (i % 2 ? 1 : -1) * 0.04
        paint(b)
      })
    }

    const ptr = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0 }
    let held: Body | null = null
    let gx = 0
    let gy = 0
    let moved = false

    let last = performance.now()
    const step = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.033)
      last = now
      const { W, H } = size()
      let far = 0
      for (const b of bodies) {
        if (s.docking) {
          // critically damped: no bouncing about in the slot
          b.vx += (-b.x * 34 - b.vx * 11.5) * dt
          b.vy += (-b.y * 34 - b.vy * 11.5) * dt
          b.va += (-b.a * 34 - b.va * 11.5) * dt
        } else if (b === held) {
          const vx = (ptr.x - gx - b.x) * 16
          const vy = (ptr.y - gy - b.y) * 16
          b.vx += (vx - b.vx) * 0.5
          b.vy += (vy - b.vy) * 0.5
          b.va += (clamp(b.vx / 900, -0.5, 0.5) - b.a * 2 - b.va) * 0.2
        } else {
          // coast: anything fast calms down to a drift, anything still is nudged on
          const v = Math.hypot(b.vx, b.vy)
          const calm = opts.current.drift
          if (v > calm) {
            const k = Math.exp(-0.7 * dt)
            b.vx *= k
            b.vy *= k
          } else if (v < calm * 0.5) {
            b.vx += (b.vx / (v || 1) + rand(-0.4, 0.4)) * calm * dt
            b.vy += (b.vy / (v || 1) + rand(-0.4, 0.4)) * calm * dt
          }
          b.va *= Math.exp(-0.25 * dt)
          b.va -= b.a * 0.05 * dt // stays roughly readable
          b.va = clamp(b.va, -1.6, 1.6)
        }
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.a += b.va * dt
        far = Math.max(far, Math.abs(b.x), Math.abs(b.y), Math.abs(b.a) * 60, Math.hypot(b.vx, b.vy) / 20)
        if (s.docking) continue
        // half the box it takes up at this angle
        const c = Math.abs(Math.cos(b.a)) / 2
        const n = Math.abs(Math.sin(b.a)) / 2
        const hw = Math.min(b.w * c + b.h * n, W / 2)
        const hh = Math.min(b.w * n + b.h * c, H / 2)
        const cx = b.hx + b.x
        const cy = b.hy + b.y
        if (cx < hw) (b.x += hw - cx), (b.vx = Math.abs(b.vx) * 0.8)
        if (cx > W - hw) (b.x -= cx - W + hw), (b.vx = -Math.abs(b.vx) * 0.8)
        if (cy < hh) (b.y += hh - cy), (b.vy = Math.abs(b.vy) * 0.8)
        if (cy > H - hh) (b.y -= cy - H + hh), (b.vy = -Math.abs(b.vy) * 0.8)
      }
      // soft bumps
      for (let i = 0; i < bodies.length && !s.docking; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const p = bodies[i]
          const q = bodies[j]
          const dx = q.hx + q.x - p.hx - p.x
          const dy = q.hy + q.y - p.hy - p.y
          const ox = (p.w + q.w) / 2 + 3 - Math.abs(dx)
          const oy = (p.h + q.h) / 2 + 3 - Math.abs(dy)
          if (ox <= 0 || oy <= 0) continue
          const sideways = ox < oy
          const dir = Math.sign(sideways ? dx : dy) || 1
          const share = q === held ? 0 : p === held ? 1 : p.m / (p.m + q.m)
          const lap = Math.min(ox, oy) * 0.12 * dir
          const into = sideways ? (p.vx - q.vx) * dir : (p.vy - q.vy) * dir
          const kick = Math.max(0, into) * 1.6 * dir
          if (sideways) {
            p.x -= lap * (1 - share)
            q.x += lap * share
            p.vx -= kick * (1 - share)
            q.vx += kick * share
          } else {
            p.y -= lap * (1 - share)
            q.y += lap * share
            p.vy -= kick * (1 - share)
            q.vy += kick * share
          }
          if (into > 8) {
            p.va -= (into / 900) * dir
            q.va += (into / 700) * dir
          }
        }
      }
      bodies.forEach(paint)
      ptr.vx *= 0.85
      ptr.vy *= 0.85
      if (s.docking && far < 0.4) return restore()
      s.raf = requestAnimationFrame(step)
    }
    if (!reduced && !s.raf) s.raf = requestAnimationFrame(step)

    const where = (e: PointerEvent) => {
      const r = area.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const down = (e: PointerEvent) => {
      if (e.button) return
      const b = bodies.find((o) => o.el.contains(e.target as Node))
      if (!b) return
      ;[ptr.x, ptr.y] = where(e)
      held = b
      moved = false
      gx = ptr.x - b.x
      gy = ptr.y - b.y
      b.el.style.cursor = 'grabbing'
    }
    const move = (e: PointerEvent) => {
      const [x, y] = where(e)
      const dt = Math.max(0.006, (e.timeStamp - ptr.t) / 1000)
      const dx = x - ptr.x
      const dy = y - ptr.y
      ptr.t = e.timeStamp
      if (ptr.x > -1e3) {
        ptr.vx += (clamp(dx / dt, -2500, 2500) - ptr.vx) * 0.4
        ptr.vy += (clamp(dy / dt, -2500, 2500) - ptr.vy) * 0.4
      }
      if (held) {
        if (Math.hypot(x - gx - held.x, y - gy - held.y) > 5) moved = true
        if (reduced) {
          held.x = x - gx
          held.y = y - gy
          paint(held)
        }
      } else if (!reduced && ptr.x > -1e3) {
        // the wake of the cursor carries things along, wherever its path crossed them
        for (const b of bodies) {
          const cx = b.hx + b.x
          const cy = b.hy + b.y
          const k = clamp(((cx - ptr.x) * dx + (cy - ptr.y) * dy) / (dx * dx + dy * dy || 1), 0, 1)
          const px = Math.max(0, Math.abs(cx - ptr.x - dx * k) - b.w / 2)
          const py = Math.max(0, Math.abs(cy - ptr.y - dy * k) - b.h / 2)
          const near = 1 - Math.hypot(px, py) / 46
          if (near <= 0) continue
          const give = (0.05 * near * opts.current.push * 90) / Math.sqrt(b.m)
          b.vx = clamp(b.vx + ptr.vx * give, -900, 900)
          b.vy = clamp(b.vy + ptr.vy * give, -900, 900)
          b.va += (ptr.vx * (cy > y ? -1 : 1) * give) / 900
        }
      }
      ptr.x = x
      ptr.y = y
    }
    const up = () => {
      if (!held) return
      held.vx = clamp(held.vx, -900, 900)
      held.vy = clamp(held.vy, -900, 900)
      held.el.style.cursor = 'grab'
      held = null
    }
    // a throw must not also press the button that was thrown
    const click = (e: MouseEvent) => {
      if (!moved) return
      moved = false
      e.preventDefault()
      e.stopPropagation()
    }
    const wheel = (e: WheelEvent) => {
      if (reduced) return
      for (const b of bodies) {
        b.vy = clamp(b.vy - e.deltaY * rand(0.5, 1), -700, 700)
        b.vx = clamp(b.vx - e.deltaX * rand(0.5, 1), -700, 700)
        b.va += rand(-0.1, 0.1)
      }
    }
    const still = (e: Event) => e.preventDefault()
    box.addEventListener('pointerdown', down)
    box.addEventListener('click', click, true)
    box.addEventListener('dragstart', still)
    area.addEventListener('wheel', wheel, { passive: true })
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      box.removeEventListener('pointerdown', down)
      box.removeEventListener('click', click, true)
      box.removeEventListener('dragstart', still)
      area.removeEventListener('wheel', wheel)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [live, selector])

  const star = (x: number, y: number, r: number) => `radial-gradient(${r}px at ${x}% ${y}%,${starColor} 40%,#0000)`
  const sky = [[7, 18, 1.5], [16, 72, 2], [24, 38, 1], [33, 88, 1.5], [39, 12, 2], [48, 56, 1], [57, 82, 2], [63, 24, 1.5], [71, 64, 1], [79, 10, 1.5], [86, 44, 2], [93, 80, 1.5], [96, 22, 1], [3, 50, 1]].map(([x, y, r]) => star(x, y, r)).join()
  return (
    <div ref={host} className={className} data-antic="" style={{ position: 'relative', isolation: 'isolate', ...style }}>
      <div
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none', borderRadius: 'inherit', opacity: live ? 1 : 0, transition: 'opacity .8s', background: `${sky},radial-gradient(ellipse at 75% 20%,#6a4bd84d,#0000 55%),radial-gradient(ellipse at 15% 90%,#1f8fb04d,#0000 50%),${spaceColor}` }}
      />
      <div ref={field} style={{ position: 'relative' }}>
        {children}
      </div>
      {live && (
        <button
          type="button"
          onClick={() => toggle(false)}
          style={{ position: 'absolute', right: 10, bottom: 10, zIndex: 3, font: '600 12px/1 system-ui,sans-serif', color: '#fff', background: '#ffffff22', border: '1px solid #ffffff55', borderRadius: 99, padding: '8px 12px', cursor: 'pointer' }}
        >
          Dock
        </button>
      )}
    </div>
  )
}
