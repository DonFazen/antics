import { Children, useCallback, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface ThrowableTagChipsProps extends AnticProps {
  /** Labels for the built-in chips. */
  tags?: string[]
  /** Colours of the built-in chips, used in turn. */
  colors?: string[]
  /** A built-in chip was clicked, or activated with the keyboard. */
  onSelect?: (tag: string, index: number) => void
  /** Your own chips instead: buttons or links, one per chip. */
  children?: ReactNode
  /** Text size of the built-in chips in px. Default 15. */
  size?: number
  /** Speed kept at each bounce, 0 to 1. Default 0.85. */
  bounce?: number
  /** Seconds a thrown chip stays out before it springs home. Default 2.2. */
  stay?: number
  className?: string
  /** Style of the container. Its edges are the walls. */
  style?: CSSProperties
}

interface Chip {
  el: HTMLElement
  /** Home position and size inside the container. */
  l: number
  t: number
  w: number
  h: number
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  /** Seconds left out in the open; 0 or less means it is going (or is) home. */
  out: number
  /** Squash from the last bounce: how much, and along which axis. */
  q: number
  qx: boolean
}

const TAGS = ['ceramics', 'letterpress', 'woodcut', 'risograph', 'bookbinding', 'enamel']
const COLORS = ['#ff6b6b', '#ffb03a', '#2ec4a0', '#4d8dff', '#a06bff', '#ff6fb5']

/** Half the width and height a chip takes up at its current angle. */
const reach = (c: Chip) => {
  const k = Math.abs(Math.cos(c.a))
  const n = Math.abs(Math.sin(c.a))
  return [(c.w * k + c.h * n) / 2, (c.h * k + c.w * n) / 2]
}

/** A frame loop that sleeps as soon as `step` returns false. */
function useLoop(step: (dt: number) => boolean) {
  const fn = useRef(step)
  fn.current = step
  const raf = useRef(0)
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current)
      raf.current = 0
    },
    [],
  )
  return useCallback(() => {
    if (raf.current) return
    let last = performance.now()
    const tick = (now: number) => {
      const dt = clamp((now - last) / 1000, 0, 0.033)
      last = now
      raf.current = fn.current(dt) ? requestAnimationFrame(tick) : 0
    }
    raf.current = requestAnimationFrame(tick)
  }, [])
}

/**
 * Tag chips you can pick up and flick. They skim across their container like
 * pucks, bounce off its walls, knock each other flying and then spring back
 * into line. A plain click or key press still does what the chip is for.
 */
export function ThrowableTagChips({
  tags = TAGS,
  colors = COLORS,
  onSelect,
  children,
  size = 15,
  bounce = 0.85,
  stay = 2.2,
  className,
  style,
  ...schedule
}: ThrowableTagChipsProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({ chips: [] as Chip[], held: null as Chip | null, gx: 0, gy: 0, px: 0, py: 0, vx: 0, vy: 0, at: 0, left: 0, moved: false, drop: false }).current

  /** Pair every chip element with its state, and measure where home is. */
  const measure = () => {
    const els = [...(host.current?.children ?? [])] as HTMLElement[]
    s.chips = els.map((el) => {
      const c = s.chips.find((o) => o.el === el) ?? { el, l: 0, t: 0, w: 0, h: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, out: 0, q: 0, qx: true }
      c.l = el.offsetLeft
      c.t = el.offsetTop
      c.w = el.offsetWidth
      c.h = el.offsetHeight
      return c
    })
  }

  const step = (dt: number) => {
    const box = host.current
    if (!box) return false
    const W = box.clientWidth
    const H = box.clientHeight
    const { chips, held } = s
    let busy = !!held
    const n = 4
    const q = dt / n
    for (let k = 0; k < n; k++) {
      for (const c of chips) {
        if (c === held) {
          // it never leaves your hand, but the walls are still walls
          const x = clamp(s.px - s.gx, -c.l, W - c.w - c.l)
          const y = clamp(s.py - s.gy, -c.t, H - c.h - c.t)
          c.vx = clamp((x - c.x) / Math.max(q * (n - k), 0.001), -2600, 2600)
          c.vy = clamp((y - c.y) / Math.max(q * (n - k), 0.001), -2600, 2600)
          c.x += (x - c.x) / (n - k)
          c.y += (y - c.y) / (n - k)
          c.a += (clamp(s.vx * 0.0004, -0.35, 0.35) - c.a) * (1 - Math.exp(-q * 14))
          continue
        }
        if (c.out > 0) {
          c.out -= q
          const drag = Math.exp(-q * 0.75)
          c.vx *= drag
          c.vy *= drag
          c.va *= drag
          c.x += c.vx * q
          c.y += c.vy * q
          c.a += c.va * q
          const wall = (side: boolean, to: number, dir: number) => {
            const v = side ? c.vx : c.vy
            if (side) c.x = to
            else c.y = to
            if (v * dir <= 0) return
            c.q = Math.min(0.45, c.q + Math.abs(v) / 2600)
            c.qx = side
            if (side) {
              c.vx = -v * bounce
              c.va += (c.vy * dir) / 90
            } else {
              c.vy = -v * bounce
              c.va -= (c.vx * dir) / 90
            }
            c.va = clamp(c.va, -14, 14)
          }
          const [rx, ry] = reach(c)
          const mx = c.l + c.w / 2
          const my = c.t + c.h / 2
          if (c.x < rx - mx) wall(true, rx - mx, -1)
          if (c.x > W - rx - mx) wall(true, W - rx - mx, 1)
          if (c.y < ry - my) wall(false, ry - my, -1)
          if (c.y > H - ry - my) wall(false, H - ry - my, 1)
          // nearly stopped: no point hanging about
          if (Math.hypot(c.vx, c.vy) < 30) c.out = Math.min(c.out, 0.25)
          if (!held) c.out = Math.min(c.out, Math.max(s.left, 0))
          if (c.out <= 0) c.a -= Math.round(c.a / (2 * Math.PI)) * 2 * Math.PI
        } else {
          c.vx += (-c.x * 190 - c.vx * 17) * q
          c.vy += (-c.y * 190 - c.vy * 17) * q
          c.va += (-c.a * 190 - c.va * 17) * q
          c.x += c.vx * q
          c.y += c.vy * q
          c.a += c.va * q
        }
      }
      // chips knock each other about; ones flying home pass through
      s.left -= q
      for (let i = 0; i < chips.length && (held || s.left > 0.3); i++) {
        for (let j = i + 1; j < chips.length; j++) {
          const a = chips[i]
          const b = chips[j]
          const live = (c: Chip) => c === held || c.out > 0
          const home = (c: Chip) => Math.abs(c.x) + Math.abs(c.y) < 3
          if (!((live(a) && (live(b) || home(b))) || (live(b) && home(a)))) continue
          const dx = b.l + b.x + b.w / 2 - a.l - a.x - a.w / 2
          const dy = b.t + b.y + b.h / 2 - a.t - a.y - a.h / 2
          const [ax, ay] = reach(a)
          const [bx, by] = reach(b)
          const ox = ax + bx - Math.abs(dx)
          const oy = ay + by - Math.abs(dy)
          if (ox <= 0 || oy <= 0) continue
          const side = ox < oy
          const dir = Math.sign(side ? dx : dy) || 1
          const into = (side ? a.vx - b.vx : a.vy - b.vy) * dir
          const lap = (side ? ox : oy) * dir * 0.5
          for (const [c, sign, other] of [[a, -1, b], [b, 1, a]] as const) {
            if (c === held) continue
            const share = other === held ? 2 : 1
            if (side) c.x += lap * sign * share
            else c.y += lap * sign * share
            if (into > 0) {
              const kick = into * sign * dir * 0.92 * (other === held ? 1.2 : 1)
              if (side) c.vx += kick
              else c.vy += kick
              c.va = clamp(c.va + ((side ? dy : -dx) / (side ? c.h : c.w)) * into * 0.012 * sign * dir, -14, 14)
              c.q = Math.min(0.35, c.q + into / 4000)
              c.qx = side
            }
            // all home at about the same time, however often they knock each other loose
            if (c.out <= 0) c.out = held ? stay : s.left
          }
        }
      }
    }
    // the hand has stopped
    if (performance.now() - s.at > 50) s.vx = s.vy = 0
    for (const c of chips) {
      c.q *= Math.exp(-dt * 11)
      const rest = c !== held && c.out <= 0 && Math.abs(c.x) + Math.abs(c.y) < 0.15 && Math.hypot(c.vx, c.vy) < 3 && Math.abs(c.a) < 0.003 && c.q < 0.01
      if (rest) {
        c.x = c.y = c.vx = c.vy = c.a = c.va = c.q = 0
        c.el.style.transform = c.el.style.zIndex = ''
        continue
      }
      busy = true
      const lift = c === held ? 1.07 : 1
      const [sx, sy] = c.qx ? [1 - c.q * 0.5, 1 + c.q * 0.4] : [1 + c.q * 0.3, 1 - c.q * 0.6]
      c.el.style.zIndex = c === held ? '3' : '2'
      c.el.style.transform = `translate(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px) scale(${(sx * lift).toFixed(3)},${(sy * lift).toFixed(3)}) rotate(${c.a.toFixed(3)}rad)`
    }
    return busy
  }
  const wake = useLoop(step)

  useEffect(() => {
    const el = host.current
    if (!el || !enabled) return
    let from = [0, 0]
    /** Speed of the hand over the last 90 ms, so a pause before letting go counts as putting it down. */
    let trail: [number, number, number][] = []
    const track = (e: globalThis.PointerEvent) => {
      trail.push([e.timeStamp, e.clientX, e.clientY])
      while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift()
      const [t, x, y] = trail[0]
      const ms = Math.max(e.timeStamp - t, 12)
      s.vx = ((e.clientX - x) / ms) * 1000
      s.vy = ((e.clientY - y) / ms) * 1000
      s.at = e.timeStamp
      s.px = e.clientX
      s.py = e.clientY
    }
    const down = (e: globalThis.PointerEvent) => {
      if (e.button || s.held) return
      measure()
      const c = s.chips.find((o) => o.el.contains(e.target as Node))
      if (!c) return
      s.held = c
      s.moved = s.drop = false
      s.px = from[0] = e.clientX
      s.py = from[1] = e.clientY
      s.gx = e.clientX - c.x
      s.gy = e.clientY - c.y
      trail = []
      track(e)
      c.out = 0
      wake()
    }
    const move = (e: globalThis.PointerEvent) => {
      if (!s.held) return
      track(e)
      if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 5) s.moved = true
      wake()
    }
    const up = (e: globalThis.PointerEvent) => {
      const c = s.held
      if (!c) return
      s.held = null
      track(e)
      c.vx = clamp(s.vx, -2400, 2400)
      c.vy = clamp(s.vy, -2400, 2400)
      c.va = clamp((c.vx - c.vy) * 0.004, -9, 9)
      c.out = s.left = s.moved && !reduced ? stay : 0
      if (reduced) c.x = c.y = c.a = c.vx = c.vy = c.va = 0
      s.drop = s.moved
      wake()
    }
    // a throw is not a click
    const click = (e: MouseEvent) => {
      if (s.drop && e.detail) {
        e.preventDefault()
        e.stopPropagation()
      }
      s.drop = false
    }
    const still = (e: Event) => e.preventDefault()
    el.addEventListener('pointerdown', down)
    el.addEventListener('click', click, true)
    el.addEventListener('dragstart', still)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('click', click, true)
      el.removeEventListener('dragstart', still)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      s.held = null
      for (const c of s.chips) c.el.style.transform = c.el.style.zIndex = ''
      s.chips = []
    }
  }, [enabled, reduced, stay])

  const chips =
    children != null
      ? Children.toArray(children)
      : tags.map((tag, i) => {
          const color = colors[i % (colors.length || 1)] ?? '#4d8dff'
          return (
            <button
              key={tag + i}
              type="button"
              onClick={() => onSelect?.(tag, i)}
              style={{
                font: `650 ${size}px system-ui,sans-serif`,
                color: '#fff',
                textShadow: '0 1px 1px #0005',
                padding: '.62em 1.15em .68em',
                borderRadius: 99,
                border: 0,
                cursor: 'inherit',
                whiteSpace: 'nowrap',
                background: `linear-gradient(color-mix(in srgb,${color},#fff 22%),${color} 45%,color-mix(in srgb,${color},#000 20%))`,
                boxShadow: 'inset 0 1.5px 0 #fff7,inset 0 -2px 3px #0003,0 4px 10px #0006',
              }}
            >
              {tag}
            </button>
          )
        })

  return (
    <div
      ref={host}
      className={className}
      data-antic=""
      style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', alignContent: 'center', ...style }}
    >
      {chips.map((chip, i) => (
        <span key={i} style={{ display: 'inline-flex', position: 'relative', cursor: enabled ? 'grab' : undefined, touchAction: enabled ? 'none' : undefined, userSelect: 'none', WebkitUserSelect: 'none' }}>
          {chip}
        </span>
      ))}
    </div>
  )
}
