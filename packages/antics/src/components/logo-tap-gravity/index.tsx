import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { TAU, clamp, lerp, rand, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface LogoTapGravityProps extends AnticProps {
  /** The area gravity applies to. Its floor and walls are this element's box. */
  children: ReactNode
  /** Switch gravity on without the secret taps (for a settings toggle or a demo button). */
  open?: boolean
  /** Gravity switched itself (logo tapped, Escape pressed). */
  onOpenChange?: (open: boolean) => void
  /** Selector for the logo inside the area. Default `'[data-logo]'`. */
  trigger?: string
  /** Quick taps on the logo that switch gravity on. One more tap switches it off. Default 5. */
  clicks?: number
  /** Selector for the pieces that fall. Outermost matches win. */
  selector?: string
  /** Pull in px/s². Default 1800. */
  gravity?: number
  /** How much speed a bounce keeps, 0 to 1. Default 0.35. */
  bounce?: number
  /** Most pieces that will fall. Default 40. */
  maxObjects?: number
  className?: string
  style?: CSSProperties
}

type Piece = HTMLElement | SVGElement

interface Body {
  el: Piece
  /** Inline styles we replaced, in `PROPS` order, to put back afterwards. */
  saved: string[]
  /** Home box, relative to the host. */
  l: number
  t: number
  w: number
  h: number
  /** Offset from home, and its velocity. */
  x: number
  y: number
  vx: number
  vy: number
  /** Tilt in radians, its velocity, and the lean it settles at. */
  a: number
  va: number
  rest: number
  /** Seconds before it lets go (or starts flying home). */
  wait: number
  /** Where it was when it was called home. */
  sx: number
  sy: number
  sa: number
  /** Where it was before this step, and whether something holds it up. */
  px: number
  py: number
  on: boolean
}

interface Options {
  selector: string
  trigger: string
  gravity: number
  bounce: number
  max: number
  reduced: boolean
}

const PROPS = ['transform', 'transition', 'display', 'will-change', 'cursor', 'touch-action', 'user-select', '-webkit-user-select']
const HOME = 0.6 // seconds a piece takes to spring home
/** Nearest upright or upside-down angle: pieces may come to rest either way up. */
const flat = (a: number) => Math.round(a / Math.PI) * Math.PI

/**
 * Tap the logo a few times and the wrapped area's real buttons, links and
 * text unpin and tumble into a heap that can be dragged and thrown. Tap the
 * logo again, or press Escape, and every piece springs back exactly home.
 */
export function LogoTapGravity({
  children,
  open,
  onOpenChange,
  trigger = '[data-logo]',
  clicks = 5,
  selector = 'a, button, input, select, textarea, label, img, svg, h1, h2, h3, h4, p, li, [data-gravity]',
  gravity = 1800,
  bounce = 0.35,
  maxObjects = 40,
  className,
  style,
  ...schedule
}: LogoTapGravityProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const [on, setOn] = useState(false)
  const host = useRef<HTMLDivElement | null>(null)
  const sim = useRef<ReturnType<typeof createSim> | null>(null)
  const change = useRef(onOpenChange)
  change.current = onOpenChange
  const last = useRef(-1e9) // time of the latest tap on the logo
  const live = enabled && on

  const toggle = (next: boolean) => {
    setOn(next)
    change.current?.(next)
  }

  useEffect(() => {
    if (open !== undefined) setOn(open)
  }, [open])

  // The secret: quick taps on the logo. Escape, or one more tap, calls everything home.
  useEffect(() => {
    const el = host.current
    if (!el || !enabled) return
    let taps = 0
    const onClick = (e: MouseEvent) => {
      const logo = e.target instanceof Element ? e.target.closest(trigger) : null
      if (!logo || !el.contains(logo)) return
      const quick = e.timeStamp - last.current < 700
      last.current = e.timeStamp
      if (on) {
        // extra taps from the burst that switched gravity on do not switch it straight off
        if (!quick) toggle(false)
        return
      }
      taps = quick ? taps + 1 : 1
      // each tap shakes the logo a little harder, so it feels like something is coming loose
      if (!reduced) logo.animate?.([0, taps * 3, -taps * 2.5, 0].map((deg) => ({ transform: `rotate(${deg}deg)` })), 220)
      if (taps >= clicks) {
        taps = 0
        toggle(true)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && on) toggle(false)
    }
    el.addEventListener('click', onClick)
    window.addEventListener('keydown', onKey)
    return () => {
      el.removeEventListener('click', onClick)
      window.removeEventListener('keydown', onKey)
    }
  }, [enabled, on, trigger, clicks, reduced])

  useEffect(() => {
    const s = (sim.current ??= createSim())
    if (live && host.current) s.start(host.current, { selector, trigger, gravity, bounce, max: maxObjects, reduced })
    else s.release()
  }, [live, reduced])

  // Unmounting puts every piece back at once.
  useEffect(() => () => sim.current?.stop(), [])

  return (
    <div ref={host} className={className} style={style} data-antic="">
      {children}
    </div>
  )
}

/** The falling-pieces engine. Pieces are upright boxes for collisions; the tilt is only drawn. */
function createSim() {
  let host: HTMLElement | null = null
  let o: Options
  let bodies: Body[] = []
  let order: Body[] = [] // same bodies, lowest first
  let held: Body | null = null
  let raf = 0
  let last = 0
  let W = 0
  let H = 0
  let closing = -1 // seconds since the pieces were called home, or -1
  let calm = 0
  let gx = 0
  let gy = 0
  let moved = 0
  let movedAt = 0
  let dragged = 0
  let ro: ResizeObserver | null = null

  const byBottom = (p: Body, q: Body) => (p === held ? -1 : q === held ? 1 : q.t + q.y + q.h - (p.t + p.y + p.h))

  const write = () => {
    for (const b of bodies) b.el.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px) rotate(${b.a.toFixed(3)}rad)`
  }

  /** Re-read every home box (layout may have changed) without a visible jump. */
  const measure = () => {
    if (!host) return
    for (const b of bodies) b.el.style.transform = 'none'
    // the floor and walls are the inside of the host's border
    const hr = host.getBoundingClientRect()
    const left = hr.left + host.clientLeft
    const top = hr.top + host.clientTop
    W = host.clientWidth
    H = host.clientHeight
    for (const b of bodies) {
      const r = b.el.getBoundingClientRect()
      b.l = r.left - left
      b.t = r.top - top
      b.w = r.width
      b.h = r.height
    }
    write()
  }

  /** Ease the tilt towards `to` on a damped spring. */
  const lean = (b: Body, to: number, dt: number) => {
    b.va += ((to - b.a) * 110 - b.va * 13) * dt
  }

  /**
   * One physics step: move everything, then push overlapping boxes apart a few
   * times over. Speeds come from where the pieces really ended up, so a heap
   * neither sinks nor jitters. Returns true while anything is still moving.
   */
  const step = (dt: number) => {
    let busy = false
    order.sort(byBottom)
    for (const b of order) {
      b.on = false
      b.px = b.x
      b.py = b.y
      if (b === held) continue
      if (b.wait > 0) {
        b.wait -= dt
        busy = true
        continue
      }
      b.vy += o.gravity * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
    }
    const cap = 1700 * dt // a deep overlap is eased apart instead of jumping
    for (let n = 0; n < 6; n++) {
      for (let i = 0; i < order.length; i++) {
        const b = order[i]
        const fixed = b === held || b.wait > 0
        for (let j = 0; j < i; j++) {
          const p = order[j] // p is lower down than b
          const still = p === held || p.wait > 0
          if (fixed && still) continue
          const dx = b.l + b.x + b.w / 2 - (p.l + p.x + p.w / 2)
          const dy = b.t + b.y + b.h / 2 - (p.t + p.y + p.h / 2)
          const ox = (b.w + p.w) / 2 - Math.abs(dx)
          const oy = (b.h + p.h) / 2 - Math.abs(dy)
          if (ox <= 0 || oy <= 0) continue
          const up = oy < ox
          // the upper piece gives way most, so the bottom of a heap stays put
          const share = fixed ? 0 : still ? 1 : up ? 0.8 : 0.5
          const push = Math.min(up ? oy : ox, cap)
          if (up) {
            const dir = dy > 0 && p === held ? 1 : -1
            b.y += dir * push * share
            p.y -= dir * push * (1 - share)
            if (dir < 0) {
              b.on = true
              // hanging over the edge by more than half: slide off
              if (!n && Math.abs(dx) > p.w / 2) b.vx += Math.sign(dx) * 900 * dt
            } else p.on = true
          } else {
            const dir = dx < 0 ? -1 : 1
            b.x += dir * push * share
            p.x -= dir * push * (1 - share)
          }
        }
        if (fixed) continue
        // walls and floor of the wrapped area
        b.x = clamp(b.x, -b.l, Math.max(-b.l, W - b.l - b.w))
        const floor = H - b.t - b.h
        if (b.y >= floor) {
          b.y = floor
          b.on = true
        }
      }
    }
    for (const b of order) {
      if (b === held) lean(b, flat(b.a) + clamp(b.vx * 0.0005, -0.35, 0.35), dt)
      else if (b.wait <= 0) {
        b.vx = after(b.vx, (b.x - b.px) / dt)
        b.vy = after(b.vy, (b.y - b.py) / dt)
        // thrown at the ceiling: it stops there and drops back
        if (b.vy < 0 && b.t + b.y <= 0) b.vy = 0
        if (b.on) {
          b.vx *= 1 - Math.min(1, dt * 7)
          lean(b, flat(b.a) + b.rest, dt)
        }
        if (!b.on || Math.abs(b.x - b.px) + Math.abs(b.y - b.py) > 6 * dt || Math.abs(b.va) > 0.05) busy = true
      } else continue
      b.a += b.va * dt
    }
    return busy
  }
  /** Speed along one axis after a step: unchanged if nothing was hit, a bounce if it hit hard. */
  const after = (v: number, got: number) => {
    if (Math.abs(got - v) < 1) return v
    if (Math.abs(v) > 140 && got * Math.sign(v) < Math.abs(v) * 0.6) return -v * o.bounce
    return clamp(got, -Math.max(60, Math.abs(v)), Math.max(60, Math.abs(v)))
  }

  /** Reduced motion: work out where the heap ends up and show it with a fade, no tumbling. */
  const settle = () => {
    for (const b of bodies) b.wait = b.va = 0
    for (let i = 0; i < 1200 && step(1 / 200); i++);
    for (const b of bodies) {
      b.a = flat(b.a) + b.rest
      b.va = 0
    }
    write()
    fade()
  }
  const fade = () => {
    for (const b of bodies) b.el.animate?.([{ opacity: 0 }, { opacity: 1 }], 260)
  }

  /** A small pop upwards and a spin. */
  const toss = (b: Body) => {
    b.vx = rand(-70, 70)
    b.vy = rand(-160, 0)
    b.va = rand(-2.5, 2.5)
    b.wait = 0
  }

  const tick = (now: number) => {
    raf = 0
    const dt = clamp((now - last) / 1000, 0.001, 0.034) // never 0: the step divides by it
    last = now
    let busy = false
    if (closing >= 0) {
      closing += dt
      for (const b of bodies) {
        const p = clamp((closing - b.wait) / HOME, 0, 1)
        const e = 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2 // lands with a small overshoot
        b.x = b.sx * (1 - e)
        b.y = b.sy * (1 - e)
        b.a = b.sa * (1 - e)
        if (p < 1) busy = true
      }
      if (!busy) return restore()
    } else if (!o.reduced) {
      if (held) {
        // forget throw speed if the pointer has stopped
        if (now - movedAt > 60) held.vx = held.vy = 0
      }
      for (let i = 0; i < 4; i++) busy = step(dt / 4) || busy
      calm = busy ? 0 : calm + 1
      busy = calm < 20
    }
    write()
    if (busy || held) raf = requestAnimationFrame(tick)
  }
  const wake = () => {
    if (raf || !host) return
    calm = 0
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }

  /* dragging and throwing */
  const down = (e: PointerEvent) => {
    if (!host || closing >= 0 || e.button) return
    const b = bodies.find((q) => q.el.contains(e.target as Node))
    if (!b) return
    const hr = host.getBoundingClientRect()
    held = b
    gx = e.clientX - hr.left - b.x
    gy = e.clientY - hr.top - b.y
    moved = 0
    movedAt = performance.now()
    b.wait = b.vx = b.vy = 0
    b.el.style.cursor = 'grabbing'
    wake()
  }
  const move = (e: PointerEvent) => {
    if (!host || !held) return
    const hr = host.getBoundingClientRect()
    // stays inside the box, so letting go never snaps
    const nx = clamp(e.clientX - hr.left - gx, -held.l, Math.max(-held.l, W - held.l - held.w))
    const ny = clamp(e.clientY - hr.top - gy, -held.t, Math.max(-held.t, H - held.t - held.h))
    const now = performance.now()
    const dt = Math.max(now - movedAt, 8) / 1000
    held.vx = lerp(held.vx, (nx - held.x) / dt, 0.5)
    held.vy = lerp(held.vy, (ny - held.y) / dt, 0.5)
    moved += Math.abs(nx - held.x) + Math.abs(ny - held.y)
    movedAt = now
    held.x = nx
    held.y = ny
    wake()
  }
  const up = () => {
    if (!held) return
    held.vx = clamp(held.vx, -1600, 1600)
    held.vy = clamp(held.vy, -1300, 1600)
    held.va += held.vx * 0.003
    held.el.style.cursor = 'grab'
    if (moved > 6) dragged = performance.now()
    held = null
    if (o.reduced) settle()
    else wake()
  }
  /** A drag must not also count as a click on the control that was dragged. */
  const swallow = (e: Event) => {
    if (performance.now() - dragged < 350) {
      dragged = 0
      e.preventDefault()
      e.stopPropagation()
    }
  }
  /** Links and images would otherwise start a native drag. */
  const noDrag = (e: Event) => {
    if (bodies.some((b) => b.el.contains(e.target as Node))) e.preventDefault()
  }

  const restore = () => {
    cancelAnimationFrame(raf)
    raf = 0
    ro?.disconnect()
    ro = null
    if (host) {
      host.removeEventListener('pointerdown', down)
      host.removeEventListener('click', swallow, true)
      host.removeEventListener('dragstart', noDrag)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    for (const b of bodies) {
      const st = b.el.style
      PROPS.forEach((p, i) => (b.saved[i] ? st.setProperty(p, b.saved[i]) : st.removeProperty(p)))
      if (!b.el.getAttribute('style')) b.el.removeAttribute('style')
    }
    bodies = []
    order = []
    host = held = null
    closing = -1
  }

  return {
    start(el: HTMLElement, options: Options) {
      if (host === el && closing >= 0) {
        // called back while still flying home: let go again from right here
        o = options
        closing = -1
        for (const b of bodies) toss(b)
        return wake()
      }
      restore()
      host = el
      o = options
      const all = [...el.querySelectorAll<Piece>(o.selector)].filter((p) => {
        const r = p.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && !p.closest(o.trigger) && !p.querySelector(o.trigger)
      })
      bodies = all
        .filter((p) => !all.some((q) => q !== p && q.contains(p)))
        .slice(0, o.max)
        .map((p) => {
          const st = p.style
          const saved = PROPS.map((name) => st.getPropertyValue(name))
          // transforms do not apply to inline boxes
          if (getComputedStyle(p).display === 'inline') st.display = 'inline-block'
          st.transition = 'none'
          st.willChange = 'transform'
          st.cursor = 'grab'
          st.touchAction = 'none'
          st.userSelect = st.webkitUserSelect = 'none'
          return { el: p, saved, l: 0, t: 0, w: 0, h: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, rest: 0, wait: 0, sx: 0, sy: 0, sa: 0, px: 0, py: 0, on: false }
        })
      order = bodies.slice()
      measure()
      for (const b of bodies) {
        toss(b)
        b.rest = rand(-0.08, 0.08) * Math.min(1, 50 / b.w)
        b.wait = rand(0, 0.35) // let go one after another
      }
      el.addEventListener('pointerdown', down)
      el.addEventListener('click', swallow, true)
      el.addEventListener('dragstart', noDrag)
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', up)
      ro = new ResizeObserver(() => {
        measure()
        if (o.reduced && closing < 0) settle()
        else wake()
      })
      ro.observe(el)
      if (o.reduced) settle()
      else wake()
    },
    /** Call every piece home, then put the page back exactly as it was. */
    release() {
      if (!host || closing >= 0) return
      if (held) held.el.style.cursor = 'grab'
      held = null
      if (o.reduced) {
        fade()
        return restore()
      }
      closing = 0
      bodies.forEach((b, i) => {
        b.sx = b.x
        b.sy = b.y
        b.sa = ((((b.a + Math.PI) % TAU) + TAU) % TAU) - Math.PI
        b.wait = Math.min(i * 0.025, 0.4)
      })
      wake()
    },
    stop: restore,
  }
}
