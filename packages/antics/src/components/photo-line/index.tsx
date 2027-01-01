import { useEffect, useRef, type CSSProperties, type MouseEvent as Click } from 'react'
import { clamp, rand, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface PhotoLineProps extends AnticProps {
  /** Whose photos hang there. With `href` they are links, without a picture they show initials. */
  people?: { name: string; src?: string; href?: string }[]
  /** Someone was clicked, or activated with the keyboard. */
  onSelect?: (index: number, event: Click) => void
  /** Width of a photo in px. Default 112. */
  size?: number
  /** How far the string hangs down in the middle, in px. Default 26. */
  sag?: number
  /** How far you pull, in px, before the peg lets go. Default 70. */
  grip?: number
  /** Colour of the string. */
  string?: string
  /** Colour of the photo frames. */
  paper?: string
  /** Colour of the names. */
  ink?: string
  /** Peg colours, used in turn. They also fill photos without a picture. */
  colors?: string[]
  className?: string
  style?: CSSProperties
}

interface Photo {
  peg: HTMLElement
  card: HTMLElement
  /** Where it hangs: middle of its place, and the top of its line. */
  cx: number
  top: number
  /** Where the card is, relative to its peg. */
  x: number
  y: number
  vx: number
  vy: number
  /** Swing. */
  a: number
  w: number
  /** How far this peg pulls the string down. */
  dip: number
  dv: number
  off: boolean
}

const PEOPLE = ['Ines Moreau', 'Tom Okafor', 'Mei Tanaka', 'Raj Patel'].map((name) => ({ name }))
const COLORS = ['#ff7a59', '#3aa9ff', '#f6b73c', '#2fc59a', '#9a6bff']
/** Space above the lowest possible string. */
const ROOF = 10

/**
 * Photos pegged to a string. They swing when you brush past; pull one and the
 * string dips until the peg gives way and the photo comes off in your hand.
 * Let go and it flies back to its peg. Lines wrap when there are many people.
 */
export function PhotoLine({
  people = PEOPLE,
  onSelect,
  size = 112,
  sag = 26,
  grip = 70,
  string = '#c9b18a',
  paper = '#fffdf7',
  ink = '#33302b',
  colors = COLORS,
  className,
  style,
  ...schedule
}: PhotoLineProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const list = useRef<HTMLUListElement | null>(null)
  const path = useRef<SVGPathElement | null>(null)
  const pull = useRef(grip)
  pull.current = grip
  // one mark per person: with or without a link is a different element
  const links = people.map((p) => (p.href ? 'a' : 'b')).join('')

  useEffect(() => {
    const box = list.current
    const line = path.current
    if (!box || !line || !enabled) return
    let photos: Photo[] = []
    let W = 0
    let raf = 0
    let last = 0
    let greeted = false
    let held: Photo | null = null
    let moved = false
    let drop = false
    let from = [0, 0]
    let hand = [0, 0]
    let prev = [NaN, 0, 0]
    let speed = 0

    /** Height of the string at x, for the line whose top is `top`. */
    const at = (top: number, x: number) => {
      const u = x / W
      let y = ROOF + sag * 4 * u * (1 - u)
      for (const p of photos) if (p.top === top && p.dip) y += p.dip * (x < p.cx ? x / p.cx : (W - x) / (W - p.cx))
      return y
    }
    const paint = () => {
      let d = ''
      for (const top of new Set(photos.map((p) => p.top))) {
        const xs = [...Array(25).keys()].map((i) => (i / 24) * W)
        for (const p of photos) if (p.top === top) xs.push(p.cx)
        xs.sort((a, b) => a - b).forEach((x, i) => (d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(top + at(top, x)).toFixed(1)}`))
      }
      line.setAttribute('d', d)
      for (const p of photos) {
        const y = at(p.top, p.cx)
        p.peg.style.transform = `translateY(${y.toFixed(1)}px) rotate(${(p.off ? 0 : p.a * 0.6).toFixed(3)}rad)`
        p.card.style.transform = `translate(${p.x.toFixed(1)}px,${(y + p.y).toFixed(1)}px) rotate(${p.a.toFixed(3)}rad)`
        p.card.parentElement!.style.zIndex = p.off || p === held ? '3' : ''
      }
    }
    const measure = () => {
      W = box.clientWidth || 1
      photos = [...box.querySelectorAll('li')].map((el, i) => {
        const [peg, card] = el.children as unknown as HTMLElement[]
        const old = photos[i]
        const spot = { peg, card, cx: el.offsetLeft + el.offsetWidth / 2, top: el.offsetTop }
        return old ? Object.assign(old, spot) : { ...spot, x: 0, y: 0, vx: 0, vy: 0, a: ((i * 37) % 9) / 90 - 0.045, w: 0, dip: 0, dv: 0, off: false }
      })
      paint()
    }

    const step = (dt: number) => {
      let busy = !!held
      const q = dt / 3
      for (let k = 0; k < 3; k++)
        for (const p of photos) {
          const lean = ((photos.indexOf(p) * 37) % 9) / 90 - 0.045
          let want = 0
          if (p === held) {
            const dx = hand[0] - from[0]
            const dy = hand[1] - from[1]
            if (!p.off && Math.hypot(dx, dy) > pull.current) {
              p.off = true
              p.dv = -p.dip * 14
              p.w += dx * 0.03
            }
            if (p.off) {
              const f = 1 - Math.exp(-q * 34)
              p.x += (dx - p.x) * f
              p.y += (dy - p.y) * f
              p.a += (clamp(speed / 2600, -0.5, 0.5) - p.a) * (1 - Math.exp(-q * 12))
              p.w = 0
              speed *= Math.exp(-q * 9)
            } else {
              want = clamp(dy * 0.55, -8, 60)
              p.x = p.y = 0
              // the card hangs from its peg and points at your hand
              p.a += (clamp(-dx / size, -0.7, 0.7) - p.a) * (1 - Math.exp(-q * 22))
              p.w = 0
            }
          } else if (p.off) {
            p.vx += (-p.x * 170 - p.vx * 20) * q
            p.vy += (-p.y * 170 - p.vy * 20) * q
            p.x += p.vx * q
            p.y += p.vy * q
            p.a += (lean - p.a) * q * 8
            busy = true
            if (Math.hypot(p.x, p.y) < 3) {
              p.off = false
              p.x = p.y = 0
              p.w = clamp(-p.vx / 60, -3, 3) || 1.5
              p.dv += 190
            }
          }
          if (p !== held && !p.off) {
            p.w += (-Math.sin(p.a - lean) * 46 - p.w * 1.7) * q
            p.a += p.w * q
            // photos knock into the string rather than going over it
            if (Math.abs(p.a) > 1.2) p.w *= -0.4
            p.a = clamp(p.a, -1.2, 1.2)
            if (Math.abs(p.w) > 0.02 || Math.abs(p.a - lean) > 0.004) busy = true
          }
          p.dv += ((want - p.dip) * 420 - p.dv * 11) * q
          p.dip += p.dv * q
          if (Math.abs(p.dv) > 1.5 || Math.abs(want - p.dip) > 0.2) busy = true
          else if (!want) p.dip = 0
        }
      if (reduced && !held) {
        for (const p of photos) Object.assign(p, { x: 0, y: 0, vx: 0, vy: 0, w: 0, dip: 0, dv: 0, a: 0, off: false })
        busy = false
      }
      paint()
      return busy
    }
    const tick = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.033)
      last = now
      raf = step(dt) ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }

    const down = (e: PointerEvent) => {
      if (e.button || held) return
      const p = photos.find((o) => o.card.contains(e.target as Node))
      if (!p) return
      held = p
      moved = drop = false
      speed = 0
      hand = [e.clientX, e.clientY]
      // caught on its way back: carry on from where it is
      from = [e.clientX - p.x, e.clientY - p.y]
      p.vx = p.vy = 0
      wake()
    }
    const move = (e: PointerEvent) => {
      const [x0, y0, t0] = prev
      const ms = Math.max(e.timeStamp - t0, 4)
      const v = ((e.clientX - x0) / ms) * 1000
      prev = [e.clientX, e.clientY, e.timeStamp]
      if (held) {
        speed = speed * 0.6 + v * 0.4 || 0
        hand = [e.clientX, e.clientY]
        if (Math.hypot(hand[0] - from[0], hand[1] - from[1]) > 5) moved = true
        wake()
      } else if (ms < 120 && !reduced && Math.abs(v) > 40) {
        // brush past: everything between the last point and this one is pushed
        const b = box.getBoundingClientRect()
        const lo = Math.min(x0, e.clientX) - b.left - size * 0.45
        const hi = Math.max(x0, e.clientX) - b.left + size * 0.45
        const y = (y0 + e.clientY) / 2 - b.top
        for (const p of photos) {
          const down = y - p.top - at(p.top, p.cx)
          if (p.off || p.cx < lo || p.cx > hi || down < 0 || down > size * 1.35) continue
          p.w = clamp(p.w - clamp(v, -1600, 1600) * 0.0011 * (0.4 + down / size), -7, 7)
          wake()
        }
      }
    }
    const up = () => {
      if (!held) return
      drop = moved
      held = null
      wake()
    }
    // pulling is not a click
    const click = (e: MouseEvent) => {
      if (drop && e.detail) {
        e.preventDefault()
        e.stopPropagation()
      }
      drop = false
    }
    const stop = (e: Event) => e.preventDefault()

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(box)
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || greeted || reduced) return
      greeted = true
      for (const p of photos) p.w = rand(0.8, 1.8)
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
      line.setAttribute('d', '')
      for (const p of photos) p.peg.style.transform = p.card.style.transform = p.card.parentElement!.style.zIndex = ''
    }
  }, [enabled, reduced, links, size, sag])

  return (
    <ul
      ref={list}
      className={className}
      data-antic=""
      style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-evenly', width: '100%', boxSizing: 'border-box', margin: 0, padding: 0, listStyle: 'none', ...style }}
    >
      {people.map((p, i) => {
        const c = colors[i % (colors.length || 1)] ?? '#3aa9ff'
        const Tag = p.href ? 'a' : 'button'
        return (
          <li key={i + links[i]} style={{ position: 'relative', width: size, margin: '0 7px', paddingBottom: ROOF + sag + 14 }}>
            <span
              aria-hidden="true"
              style={{ position: 'absolute', zIndex: 1, left: '50%', top: -9, width: 9, height: 25, marginLeft: -4.5, borderRadius: 2, transformOrigin: '50% 9px', background: `linear-gradient(90deg,#fff5,#0000 45%,#0003),${c}`, boxShadow: '0 1px 3px #0006', pointerEvents: 'none' }}
            />
            <Tag
              {...(p.href ? { href: p.href } : { type: 'button' as const })}
              onClick={(e: Click) => onSelect?.(i, e)}
              style={{
                display: 'block',
                boxSizing: 'border-box',
                width: size,
                padding: `${size * 0.07}px ${size * 0.07}px 0`,
                border: 0,
                borderRadius: 3,
                transformOrigin: '50% 0',
                background: paper,
                boxShadow: '0 1px 2px #0005,0 7px 16px #0005',
                color: ink,
                font: `600 ${Math.max(11, size * 0.115)}px system-ui,sans-serif`,
                textAlign: 'center',
                textDecoration: 'none',
                cursor: enabled ? 'grab' : 'pointer',
                touchAction: enabled ? 'pan-y' : undefined,
                userSelect: 'none',
                WebkitUserSelect: 'none',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  aspectRatio: '1',
                  background: `${p.src ? `center/cover url(${JSON.stringify(p.src)}),` : ''}linear-gradient(135deg,color-mix(in srgb,${c},#fff 35%),${c})`,
                  boxShadow: 'inset 0 0 0 1px #0002',
                  color: '#fff',
                  fontSize: size * 0.3,
                }}
              >
                {!p.src &&
                  p.name
                    .split(/\s+/)
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join('')}
              </span>
              <span style={{ display: 'block', padding: `${size * 0.07}px 0 ${size * 0.08}px`, lineHeight: `${size * 0.138}px`, fontSize: Math.max(9, Math.min(size * 0.115, (size * 1.36) / p.name.length)), overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
            </Tag>
          </li>
        )
      })}
      <svg aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>
        <path ref={path} fill="none" stroke={string} strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </ul>
  )
}
