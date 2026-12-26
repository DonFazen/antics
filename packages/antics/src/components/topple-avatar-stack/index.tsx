import { useCallback, useEffect, useRef, type CSSProperties } from 'react'
import { clamp, rand, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface ToppleAvatarStackProps extends AnticProps {
  /** Who is in the stack, front to back. */
  people?: { name: string; src?: string }[]
  /** Someone was clicked, or activated with the keyboard. */
  onSelect?: (index: number) => void
  /** Colours of avatars without a picture, used in turn. */
  colors?: string[]
  /** Colour of the coin rims. Default `"#ffffff"`. */
  rim?: string
  /** Avatar size in px. Default 64. */
  size?: number
  /** How far they overlap, 0 to 0.8 of their size. Default 0.34. */
  overlap?: number
  /** Seconds they lie about before shuffling back. Default 1.4. */
  stay?: number
  className?: string
  /** Style of the shelf they roll along. It is as wide as its parent; give it `paddingTop` for room to jump. */
  style?: CSSProperties
}

interface Coin {
  el: HTMLElement
  /** Home, from the left edge of the shelf. */
  l: number
  x: number
  y: number
  vx: number
  vy: number
  /** Seconds left out; at 0 it heads home. */
  out: number
}

const PEOPLE = ['Ines Moreau', 'Tom Okafor', 'Mei Tanaka', 'Raj Patel', 'Lena Vogt', 'Sam Reyes'].map((name) => ({ name }))
const COLORS = ['#ff7a59', '#3aa9ff', '#f6b73c', '#9a6bff', '#2fc59a', '#ff5d8f']
const GRAVITY = 1800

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
 * An avatar stack made of coins. Swipe across it and they jump, scatter and
 * roll away along the shelf, clinking off each other and the ends, then roll
 * back into the stack in order. Or pick one up and bowl it at the rest.
 */
export function ToppleAvatarStack({
  people = PEOPLE,
  onSelect,
  colors = COLORS,
  rim = '#ffffff',
  size = 64,
  overlap = 0.34,
  stay = 1.4,
  className,
  style,
  ...schedule
}: ToppleAvatarStackProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const shelf = useRef<HTMLUListElement | null>(null)
  const s = useRef({ coins: [] as Coin[], held: null as Coin | null, gx: 0, gy: 0, px: 0, py: 0, vx: 0, vy: 0, at: 0, moved: false, drop: false }).current

  const measure = () => {
    const els = [...(shelf.current?.children ?? [])] as HTMLElement[]
    s.coins = els.map((el) => {
      const c = s.coins.find((o) => o.el === el) ?? { el, l: 0, x: 0, y: 0, vx: 0, vy: 0, out: 0 }
      c.l = el.offsetLeft
      return c
    })
  }

  const step = (dt: number) => {
    const box = shelf.current
    if (!box) return false
    const W = box.clientWidth
    const top = -(box.clientHeight - size) // how high they can go
    const { coins, held } = s
    const r = size / 2
    let busy = !!held
    const n = 4
    const q = dt / n
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < coins.length; i++) {
        const c = coins[i]
        if (c === held) {
          const x = clamp(s.px - s.gx, -c.l, W - size - c.l)
          const y = clamp(s.py - s.gy, top, 0)
          c.vx = clamp((x - c.x) / Math.max(q * (n - k), 0.001), -2400, 2400)
          c.vy = clamp((y - c.y) / Math.max(q * (n - k), 0.001), -2400, 2400)
          c.x += (x - c.x) / (n - k)
          c.y += (y - c.y) / (n - k)
          continue
        }
        if (c.out > 0) {
          c.out -= q
          if (c.y >= 0) c.vx *= Math.exp(-q * 1.5)
        } else if (c.x || c.y || c.vx || c.vy) {
          // roll home, easing in and just tipping over the mark
          c.vx += (-c.x * 60 - c.vx * 12.5) * q
        }
        if (c.y < 0 || c.vy) c.vy += GRAVITY * q
        c.x += c.vx * q
        c.y += c.vy * q
        // only a falling coin lands: one just kicked upwards is still at 0
        if (c.y >= 0 && c.vy >= 0) {
          c.y = 0
          c.vy = c.vy > 110 ? -c.vy * 0.48 : 0
        }
        if (c.y < top) {
          c.y = top
          c.vy = Math.abs(c.vy) * 0.4
        }
        if (c.x < -c.l || c.x > W - size - c.l) {
          c.x = clamp(c.x, -c.l, W - size - c.l)
          c.vx *= -0.62
        }
      }
      for (let i = 0; i < coins.length; i++) {
        for (let j = i + 1; j < coins.length; j++) {
          const a = coins[i]
          const b = coins[j]
          const live = (c: Coin) => c === held || c.out > 0
          // a coin still in the stack is only knocked out of it by a real hit
          if (!live(a) && !live(b)) continue
          const dx = b.l + b.x - a.l - a.x
          const dy = b.y - a.y
          const d = Math.hypot(dx, dy) || 1
          if (d >= size) continue
          const nx = dx / d
          const ny = dy / d
          const into = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
          if (!live(a) || !live(b)) {
            const c = live(a) ? b : a
            if (Math.abs(c.x) > 2 || into < 170) continue
            c.out = stay
          }
          // stacked coins start out overlapping, so ease them apart rather than snapping
          const lap = Math.min(size - d, 900 * q)
          if (a !== held) {
            a.x -= nx * lap * 0.5
            if (into > 0) {
              a.vx -= nx * into * 0.86
              a.vy -= ny * into * 0.5
            }
          }
          if (b !== held) {
            b.x += nx * lap * 0.5
            if (into > 0) {
              b.vx += nx * into * 0.86
              b.vy += ny * into * 0.5
            }
          }
          if (a !== held && a.y === 0 && a.vy > 0) a.vy = 0
          if (b !== held && b.y === 0 && b.vy > 0) b.vy = 0
        }
      }
    }
    for (const c of coins) {
      if (c !== held && c.out <= 0 && Math.abs(c.x) < 0.2 && Math.abs(c.vx) < 4 && !c.y && !c.vy) {
        c.x = c.vx = 0
        c.el.style.transform = ''
        continue
      }
      busy = true
      // rolling without slipping: the turn is simply how far it has gone
      c.el.style.transform = `translate(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px) rotate(${(c.x / r).toFixed(3)}rad)`
    }
    return busy
  }
  const wake = useLoop(step)

  useEffect(() => {
    const el = shelf.current
    if (!el || !enabled) return
    let from = [0, 0]
    let lastX = NaN
    let lastY = 0
    let lastT = 0
    /** Speed of the hand over the last 90 ms, so a pause before letting go counts as putting it down. */
    let trail: [number, number, number][] = []
    const track = (e: PointerEvent) => {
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
    const down = (e: PointerEvent) => {
      if (e.button || s.held) return
      measure()
      const c = s.coins.find((o) => o.el.contains(e.target as Node))
      if (!c) return
      s.held = c
      s.moved = s.drop = false
      s.px = from[0] = e.clientX
      s.py = from[1] = e.clientY
      s.gx = e.clientX - c.x
      s.gy = e.clientY - c.y
      trail = []
      track(e)
      wake()
    }
    const move = (e: PointerEvent) => {
      const ms = Math.max(e.timeStamp - lastT, 4)
      if (s.held) {
        track(e)
        if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 5) s.moved = true
        wake()
      } else if (ms < 120 && !reduced) {
        // a swipe through the stack, tested along the whole path since the last event
        const v = ((e.clientX - lastX) / ms) * 1000
        const b = el.getBoundingClientRect()
        const y = (lastY + e.clientY) / 2 - b.top - (b.height - size)
        if (Math.abs(v) > 620 && y > -4 && y < size + 4) {
          measure()
          const lo = Math.min(lastX, e.clientX) - b.left
          const hi = Math.max(lastX, e.clientX) - b.left
          const hit = s.coins.some((c) => c.out <= 0 && Math.abs(c.x) < 4 && c.l + size > lo && c.l < hi)
          if (hit) {
            const dir = Math.sign(v)
            const power = clamp(Math.abs(v), 700, 2200)
            const count = s.coins.length
            s.coins.forEach((c, i) => {
              if (c.out > 0) return
              // the far end goes furthest, so they fan out rather than travel in a lump
              const ahead = (dir > 0 ? i + 1 : count - i) / count
              c.vx = dir * power * (0.12 + ahead * 0.5) + rand(-60, 60)
              c.vy = -rand(220, 600) * (0.6 + power / 3000)
              c.out = stay + rand(0, 0.25)
            })
            wake()
          }
        }
      }
      lastX = e.clientX
      lastY = e.clientY
      lastT = e.timeStamp
    }
    const up = (e: PointerEvent) => {
      const c = s.held
      if (!c) return
      s.held = null
      track(e)
      c.vx = clamp(s.vx, -1900, 1900)
      c.vy = clamp(s.vy, -1500, 1500) || 1
      c.out = s.moved && !reduced ? stay : 0
      if (reduced || !s.moved) c.x = c.y = c.vx = c.vy = 0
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
    window.addEventListener('pointermove', move, { passive: true })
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
      for (const c of s.coins) c.el.style.transform = ''
      s.coins = []
    }
  }, [enabled, reduced, stay, size])

  return (
    <ul
      ref={shelf}
      className={className}
      data-antic=""
      style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'flex-end', width: '100%', boxSizing: 'border-box', margin: 0, padding: 0, listStyle: 'none', ...style }}
    >
      {people.map((p, i) => {
        const color = colors[i % (colors.length || 1)] ?? '#3aa9ff'
        return (
          <li key={i} style={{ position: 'relative', zIndex: people.length - i, flex: 'none', width: size, height: size, marginLeft: i ? -size * overlap : 0 }}>
            <button
              type="button"
              aria-label={p.name}
              title={p.name}
              onClick={() => onSelect?.(i)}
              style={{
                width: size,
                height: size,
                boxSizing: 'border-box',
                padding: 0,
                borderRadius: '50%',
                border: `${Math.max(2, size * 0.055)}px solid ${rim}`,
                font: `750 ${size * 0.33}px system-ui,sans-serif`,
                letterSpacing: '-.02em',
                color: '#fff',
                textShadow: '0 1px 2px #0006',
                cursor: enabled ? 'grab' : 'pointer',
                touchAction: enabled ? 'none' : undefined,
                userSelect: 'none',
                WebkitUserSelect: 'none',
                background: p.src
                  ? `center/cover url(${JSON.stringify(p.src)})`
                  : `radial-gradient(circle at 32% 26%,color-mix(in srgb,${color},#fff 48%),${color} 48%,color-mix(in srgb,${color},#000 28%))`,
                boxShadow: '0 0 0 1px #0003,0 5px 12px #0006,inset 0 0 0 1.5px #0002,inset 0 2px 3px #fff6',
              }}
            >
              {!p.src &&
                p.name
                  .split(/\s+/)
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join('')}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
