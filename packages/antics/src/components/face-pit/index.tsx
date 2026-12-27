import { useEffect, useRef, type CSSProperties, type MouseEvent as Click } from 'react'
import { clamp, rand, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface FacePitProps extends AnticProps {
  /** Who is in the pit. With `href` they are links, without a picture they show initials. */
  people?: { name: string; src?: string; href?: string }[]
  /** Someone was clicked, or activated with the keyboard. */
  onSelect?: (index: number, event: Click) => void
  /** Size of a ball in px. They shrink by themselves when the pit gets crowded. Default 72. */
  size?: number
  /** Height of the pit in px. Default 260. */
  height?: number
  /** How bouncy they are, 0 to 0.95. Default 0.55. */
  bounce?: number
  /** Pull towards the floor. Default 1. */
  gravity?: number
  /** Colour of the ring round each face. Default `"#ffffff"`. */
  rim?: string
  /** Colours of balls without a picture, used in turn. */
  colors?: string[]
  className?: string
  /** Style of the pit. */
  style?: CSSProperties
}

interface Ball {
  el: HTMLElement
  x: number
  y: number
  vx: number
  vy: number
  /** Turn and turning speed. */
  a: number
  w: number
  /** Still on its way in from above. */
  entering: boolean
}

const PEOPLE = ['Ines Moreau', 'Tom Okafor', 'Mei Tanaka', 'Raj Patel', 'Lena Vogt', 'Sam Reyes'].map((name) => ({ name }))
const COLORS = ['#ff7a59', '#3aa9ff', '#f6b73c', '#9a6bff', '#2fc59a', '#ff5d8f']
const CSS =
  '[data-fp] [data-l]{opacity:0;transition:opacity .15s}[data-fp] li:hover [data-l],[data-fp] li:focus-within [data-l]{opacity:1}[data-fp] li:hover,[data-fp] li:focus-within{z-index:2}[data-fp] li>:first-child:focus-visible{outline:3px solid #6aa8ff;outline-offset:2px}'

/**
 * Profile pictures as bouncy balls in a box. Grab one, throw it, pile them up,
 * or press the empty space to make the lot jump. They are weighted like
 * wobble toys, so every face rolls upright again. A click opens the profile.
 */
export function FacePit({
  people = PEOPLE,
  onSelect,
  size = 72,
  height = 260,
  bounce = 0.55,
  gravity = 1,
  rim = '#ffffff',
  colors = COLORS,
  className,
  style,
  ...schedule
}: FacePitProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const live = enabled && !reduced
  const pit = useRef<HTMLUListElement | null>(null)
  const opts = useRef({ bounce, gravity })
  opts.current = { bounce, gravity }
  const count = people.length

  // balls survive a change of size, height or company
  const kept = useRef<Ball[]>([])

  useEffect(() => {
    const box = pit.current
    if (!box || !live) return
    let W = 0
    let H = 0
    let r = 0
    let raf = 0
    let last = 0
    let still = 0
    let mark: number[][] = []
    let seen = false
    let held: Ball | null = null
    let moved = false
    let drop = false
    let grab = [0, 0]
    let start = [0, 0]
    let hand = [0, 0]
    let trail: [number, number, number][] = []

    const measure = () => {
      W = box.clientWidth
      H = box.clientHeight
      // at most about half the pit is faces
      r = Math.min(size / 2, Math.sqrt((W * H * 0.5) / (Math.max(1, count) * Math.PI)), W / 2, H / 2)
      box.style.setProperty('--d', `${r * 2}px`)
      kept.current = ([...box.querySelectorAll('li')] as HTMLElement[]).map((el, i) => {
        const b = kept.current.find((o) => o.el === el)
        if (b) {
          b.x = clamp(b.x, r, Math.max(r, W - r))
          return b
        }
        return { el, x: rand(r, Math.max(r, W - r)), y: -r - i * r * 1.3, vx: rand(-90, 90), vy: 0, a: rand(-2, 2), w: 0, entering: true }
      })
      paint()
    }

    const paint = () => {
      for (const b of kept.current) {
        b.el.style.transform = `translate(${(b.x - r).toFixed(1)}px,${(b.y - r).toFixed(1)}px)`
        ;(b.el.firstChild as HTMLElement).style.transform = `rotate(${b.a.toFixed(3)}rad)`
      }
    }

    const step = (dt: number) => {
      const balls = kept.current
      const { bounce: e, gravity: g } = opts.current
      const n = 5
      const q = dt / n
      for (let k = 0; k < n; k++) {
        for (const b of balls) {
          if (b === held) {
            const x = clamp(hand[0] - grab[0], r, W - r)
            const y = clamp(hand[1] - grab[1], r, H - r)
            b.vx = clamp((x - b.x) / (q * (n - k)), -1800, 1800)
            b.vy = clamp((y - b.y) / (q * (n - k)), -1800, 1800)
            b.x += (x - b.x) / (n - k)
            b.y += (y - b.y) / (n - k)
            b.w += (-Math.sin(b.a) * 60 - b.w * 9) * q
          } else {
            b.vy += 1900 * g * q
            b.x += b.vx * q
            b.y += b.vy * q
          }
          b.a += b.w * q
          if (b.x < r || b.x > W - r) {
            b.x = clamp(b.x, r, W - r)
            if ((b.x > W / 2) === b.vx > 0) b.vx *= -e
          }
          if (b.y > H - r) {
            b.y = H - r
            b.vy = b.vy > 90 ? -b.vy * e : Math.min(0, b.vy)
            // roll with the floor, while the weight at the bottom pulls the face upright
            b.w += (b.vx / r - b.w) * Math.min(1, q * 9)
            b.vx *= Math.exp(-q * 1.6)
          }
          b.w -= Math.sin(b.a) * 26 * q
          b.w *= Math.exp(-q * 1.1)
          if (b.entering) b.entering = b.y < r
          else if (b.y < r) {
            b.y = r
            b.vy = Math.abs(b.vy) * e
          }
        }
        for (let i = 0; i < balls.length; i++)
          for (let j = i + 1; j < balls.length; j++) {
            const a = balls[i]
            const b = balls[j]
            const dx = b.x - a.x || 0.01
            const dy = b.y - a.y
            const d = Math.hypot(dx, dy)
            if (d >= r * 2) continue
            const nx = dx / d
            const ny = dy / d
            const into = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
            const slide = (a.vy - b.vy) * nx - (a.vx - b.vx) * ny
            // whoever is held does not budge
            const ma = a === held ? 0 : b === held ? 1 : 0.5
            const mb = 1 - ma
            const lap = (r * 2 - d) * 0.6
            a.x -= nx * lap * ma
            a.y -= ny * lap * ma
            b.x += nx * lap * mb
            b.y += ny * lap * mb
            if (into > 0) {
              const hit = into * (into > 90 ? 1 + e : 1)
              const rub = slide * 0.06
              a.vx -= (nx * hit - ny * rub) * ma
              a.vy -= (ny * hit + nx * rub) * ma
              b.vx += (nx * hit - ny * rub) * mb
              b.vy += (ny * hit + nx * rub) * mb
              a.w -= (slide / r) * 0.04
              b.w -= (slide / r) * 0.04
            }
            // faces leaning on each other stop rocking sooner
            a.w *= 1 - q * 4
            b.w *= 1 - q * 4
          }
      }
      paint()
      // a pile never lies perfectly still, so ask twice a second whether anyone got anywhere
      still += dt
      if (still < 0.5) return true
      still = 0
      const calm = !held && balls.every((b, i) => mark[i] && !b.entering && Math.hypot(b.x - mark[i][0], b.y - mark[i][1]) < 1.2 && Math.abs(b.a - mark[i][2]) < 0.03)
      mark = calm ? [] : balls.map((b) => [b.x, b.y, b.a])
      if (calm) for (const b of balls) b.vx = b.vy = b.w = 0
      return !calm
    }

    const tick = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.033)
      last = now
      raf = step(dt) ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      still = 0
      mark = []
      if (raf || !seen) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }

    const at = (e: PointerEvent) => {
      const b = box.getBoundingClientRect()
      hand = [e.clientX - b.left - box.clientLeft, e.clientY - b.top - box.clientTop]
      trail.push([e.timeStamp, hand[0], hand[1]])
      while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift()
    }
    const down = (e: PointerEvent) => {
      if (e.button || held) return
      trail = []
      at(e)
      const b = kept.current.find((o) => o.el.contains(e.target as Node))
      drop = moved = false
      if (b) {
        held = b
        start = hand
        grab = [hand[0] - b.x, hand[1] - b.y]
      } else
        for (const o of kept.current) {
          const dx = o.x - hand[0]
          const dy = o.y - hand[1]
          const near = 1 / (1 + Math.hypot(dx, dy) / 150)
          o.vx += Math.sign(dx) * near * 520 + rand(-60, 60)
          o.vy -= (0.45 + near) * rand(480, 640)
          o.w += rand(-5, 5)
        }
      wake()
    }
    const move = (e: PointerEvent) => {
      if (!held) return
      at(e)
      if (Math.hypot(hand[0] - start[0], hand[1] - start[1]) > 5) moved = true
      wake()
    }
    const up = (e: PointerEvent) => {
      if (!held) return
      at(e)
      const [t, x, y] = trail[0]
      const s = Math.max(e.timeStamp - t, 12) / 1000
      held.vx = moved ? clamp((hand[0] - x) / s, -1900, 1900) : 0
      held.vy = moved ? clamp((hand[1] - y) / s, -1900, 1900) : 0
      held = null
      drop = moved
      wake()
    }
    // a throw is not a click
    const click = (e: MouseEvent) => {
      if (drop && e.detail) {
        e.preventDefault()
        e.stopPropagation()
      }
      drop = false
    }
    const stop = (e: Event) => e.preventDefault()

    measure()
    const ro = new ResizeObserver(() => {
      measure()
      wake()
    })
    ro.observe(box)
    // nobody falls in until someone is watching
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      seen = true
      wake()
    })
    io.observe(box)
    box.addEventListener('pointerdown', down)
    box.addEventListener('click', click, true)
    box.addEventListener('dragstart', stop)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      box.removeEventListener('pointerdown', down)
      box.removeEventListener('click', click, true)
      box.removeEventListener('dragstart', stop)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      for (const el of box.querySelectorAll('li')) el.style.transform = (el.firstChild as HTMLElement).style.transform = ''
    }
  }, [live, count, size, height])

  return (
    <ul
      ref={pit}
      className={className}
      data-antic=""
      data-fp=""
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        width: '100%',
        // still: a tidy heap on the floor
        display: 'flex',
        flexWrap: 'wrap-reverse',
        justifyContent: 'center',
        alignContent: 'flex-start',
        gap: live ? 0 : 6,
        margin: 0,
        padding: 0,
        listStyle: 'none',
        overflow: 'hidden',
        touchAction: live ? 'pan-y' : undefined,
        ...(live ? { height } : { minHeight: height }),
        ...style,
      }}
    >
      {people.map((p, i) => {
        const c = colors[i % (colors.length || 1)] ?? '#3aa9ff'
        const Tag = p.href ? 'a' : 'button'
        return (
          <li key={i} style={{ width: `var(--d,${size}px)`, height: `var(--d,${size}px)`, ...(live ? { position: 'absolute', left: 0, top: 0 } : { position: 'relative' }) }}>
            <Tag
              {...(p.href ? { href: p.href } : { type: 'button' as const })}
              aria-label={p.name}
              onClick={(e: Click) => onSelect?.(i, e)}
              style={{
                display: 'grid',
                placeItems: 'center',
                boxSizing: 'border-box',
                width: '100%',
                height: '100%',
                padding: 0,
                borderRadius: '50%',
                border: `calc(var(--d,${size}px)*.05) solid ${rim}`,
                background: `${p.src ? `center/cover border-box url(${JSON.stringify(p.src)}),` : ''}radial-gradient(circle at 32% 26%,color-mix(in srgb,${c},#fff 48%),${c} 48%,color-mix(in srgb,${c},#000 28%)) border-box`,
                boxShadow: '0 3px 9px #0007,inset 0 0 0 1px #0003',
                color: '#fff',
                font: `750 calc(var(--d,${size}px)*.32) system-ui,sans-serif`,
                textDecoration: 'none',
                textShadow: '0 1px 2px #0006',
                cursor: live ? 'grab' : 'pointer',
                userSelect: 'none',
                WebkitUserSelect: 'none',
              }}
            >
              {!p.src &&
                p.name
                  .split(/\s+/)
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join('')}
            </Tag>
            <span
              data-l=""
              aria-hidden="true"
              style={{ position: 'absolute', left: '50%', bottom: 2, transform: 'translateX(-50%)', padding: '2px 7px', borderRadius: 99, background: '#10131ae6', color: '#fff', font: '600 11px system-ui,sans-serif', whiteSpace: 'nowrap', pointerEvents: 'none' }}
            >
              {p.name}
            </span>
          </li>
        )
      })}
      <style>{CSS}</style>
    </ul>
  )
}
