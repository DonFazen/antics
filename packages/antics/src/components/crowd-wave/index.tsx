import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as Click, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface CrowdWaveProps extends AnticProps {
  /** Who is in the stand. With `href` they are links, without a picture they show initials. */
  people?: { name: string; src?: string; href?: string }[]
  /** Someone was clicked, or activated with the keyboard. */
  onSelect?: (index: number, event: Click) => void
  /** Rows of seats. Default 3. */
  rows?: number
  /** Seats in a row: more if everyone does not fit, fewer empty ones on a narrow screen. Default 9. */
  seats?: number
  /** Size of a face in px. They shrink if the row does not fit. Default 46. */
  size?: number
  /** How often a wave turns back at the end of the stand. Default 1. */
  laps?: number
  /** Colour of the seats. */
  seat?: string
  /** Shirt colours, used in turn. */
  colors?: string[]
  /** Something to put on the board in front, such as a thank-you. */
  board?: ReactNode
  className?: string
  style?: CSSProperties
}

const PEOPLE = ['Ines Moreau', 'Tom Okafor', 'Mei Tanaka', 'Raj Patel', 'Lena Vogt', 'Sam Reyes', 'Aiko Mori', 'Omar Haddad'].map((name) => ({ name }))
const COLORS = ['#ff7a59', '#3aa9ff', '#f6b73c', '#2fc59a', '#ff5d8f', '#9a6bff']
const CSS =
  '[data-cw] [data-l]{opacity:0;transition:opacity .15s}[data-cw] [data-f]:hover [data-l],[data-cw] [data-f]:focus-visible [data-l]{opacity:1}[data-cw] li:hover,[data-cw] li:focus-within{z-index:2}[data-cw] [data-f]:focus-visible{outline:0}[data-cw] [data-f]:focus-visible [data-h]{outline:3px solid #6aa8ff}'

/**
 * Everyone who helped, sitting in a stand. Sweep the cursor across and a wave
 * takes off in that direction: people jump up with their arms in the air as it
 * passes, and at the end it turns back. Point at someone and they stand up.
 */
export function CrowdWave({
  people = PEOPLE,
  onSelect,
  rows = 3,
  seats = 9,
  size = 46,
  laps = 1,
  seat = '#31456b',
  colors = COLORS,
  board,
  className,
  style,
  ...schedule
}: CrowdWaveProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const stand = useRef<HTMLDivElement | null>(null)
  const turns = useRef(laps)
  turns.current = laps
  const count = people.length
  const R = Math.max(1, Math.round(rows))
  const [room, setRoom] = useState(99)
  const perRow = Math.max(Math.min(Math.round(seats), room), Math.ceil(count / R), 1)

  // fill from the front row back, and from the middle of each row out
  const plan = Array.from({ length: R }, () => Array<number>(perRow).fill(-1))
  for (let i = 0; i < count; i++) {
    const n = Math.floor(i / R)
    const spot = Math.floor((perRow - 1) / 2) + (n % 2 ? 1 : -1) * Math.ceil(n / 2)
    plan[R - 1 - (i % R)][clamp(spot, 0, perRow - 1)] = i
  }

  useEffect(() => {
    const box = stand.current
    if (!box || !enabled) return
    interface Fan { el: HTMLElement; x: number; up: number; v: number }
    let fans: Fan[] = []
    let waves: { x: number; dir: number; speed: number; left: number }[] = []
    let W = 0
    let raf = 0
    let last = 0
    let greeted = false
    let prev = [NaN, 0]
    let sent = [0, 0]

    const measure = () => {
      const b = box.getBoundingClientRect()
      W = b.width
      setRoom(Math.max(1, Math.floor(W / (size * 1.34) - 0.5)))
      fans = [...box.querySelectorAll<HTMLElement>('[data-f]')].map((el) => {
        const r = el.parentElement!.getBoundingClientRect()
        return Object.assign(fans.find((f) => f.el === el) ?? { el, up: 0, v: 0 }, { x: r.left - b.left + r.width / 2 }) as Fan
      })
    }
    const step = (dt: number) => {
      const wide = Math.max(size * 1.5, W * 0.1)
      for (const w of waves) {
        w.x += w.dir * w.speed * dt
        if (w.dir > 0 ? w.x > W + wide : w.x < -wide) {
          w.dir *= -1
          w.left--
        }
      }
      waves = waves.filter((w) => w.left >= 0)
      let busy = waves.length > 0
      for (const f of fans) {
        let want = f.el.matches(':hover,:focus-visible') ? 0.55 : 0
        if (!reduced) for (const w of waves) want = Math.max(want, 1 - Math.abs(f.x - w.x) / wide)
        f.v += ((want - f.up) * 330 - f.v * 21) * dt
        f.up += f.v * dt
        if (reduced) {
          f.up = want
          f.v = 0
        }
        if (Math.abs(f.v) > 0.01 || Math.abs(want - f.up) > 0.003) busy = true
        f.el.style.setProperty('--u', Math.max(-0.08, f.up).toFixed(3))
      }
      return busy
    }
    const tick = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.025)
      last = now
      raf = step(dt) ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const send = (x: number, dir: number, speed: number) => {
      if (reduced) return
      waves = waves.slice(-3)
      waves.push({ x, dir, speed: clamp(speed, 380, 1100), left: turns.current })
      wake()
    }

    const move = (e: PointerEvent) => {
      const [x0, t0] = prev
      const ms = Math.max(e.timeStamp - t0, 4)
      const v = ((e.clientX - x0) / ms) * 1000
      prev = [e.clientX, e.timeStamp]
      const dir = Math.sign(v)
      if (ms < 120 && Math.abs(v) > 520 && (e.timeStamp - sent[0] > 650 || dir !== sent[1])) {
        sent = [e.timeStamp, dir]
        send(e.clientX - box.getBoundingClientRect().left, dir, Math.abs(v) * 0.6)
      }
      wake()
    }
    // press an empty seat to start one both ways
    const down = (e: PointerEvent) => {
      if (e.button || (e.target as Element).closest('[data-f]')) return
      const x = e.clientX - box.getBoundingClientRect().left
      send(x, 1, 620)
      send(x, -1, 620)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(box)
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || greeted) return
      greeted = true
      send(-size, 1, 560)
    })
    io.observe(box)
    box.addEventListener('pointermove', move, { passive: true })
    box.addEventListener('pointerleave', wake)
    box.addEventListener('pointerdown', down)
    box.addEventListener('focusin', wake)
    box.addEventListener('focusout', wake)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      box.removeEventListener('pointermove', move)
      box.removeEventListener('pointerleave', wake)
      box.removeEventListener('pointerdown', down)
      box.removeEventListener('focusin', wake)
      box.removeEventListener('focusout', wake)
      for (const f of fans) f.el.style.removeProperty('--u')
    }
  }, [enabled, reduced, count, size, perRow, R])

  const S = (k: number) => `calc(var(--s)*${k})`

  return (
    <div ref={stand} className={className} data-antic="" data-cw="" style={{ position: 'relative', width: '100%', containerType: 'inline-size', overflow: 'hidden', touchAction: enabled ? 'pan-y' : undefined, ...style }}>
      {plan.map((row, r) => (
        <ul key={r} style={{ position: 'relative', zIndex: r, display: 'flex', justifyContent: 'center', ['--s' as string]: `min(${size}px,${(100 / (perRow + 0.5) / 1.34).toFixed(3)}cqw)`, height: S(1.12), margin: 0, marginTop: r ? 0 : S(1.15), padding: r % 2 ? `0 0 0 ${S(0.67)}` : `0 ${S(0.67)} 0 0`, listStyle: 'none' }}>
          {row.map((i, c) => {
            const p = people[i]
            const shirt = colors[i % (colors.length || 1)] ?? '#3aa9ff'
            const Tag = p?.href ? 'a' : 'button'
            const arm = (side: number) => (
              <span
                style={{
                  position: 'absolute',
                  top: '92%',
                  [side < 0 ? 'left' : 'right']: '4%',
                  width: '17%',
                  height: '66%',
                  borderRadius: 99,
                  background: `linear-gradient(${shirt} 62%,#f1c6a2 62%)`,
                  transformOrigin: '50% 12%',
                  transform: `rotate(calc(${side * -8}deg + var(--u,0)*${side * -152}deg))`,
                }}
              />
            )
            return (
              <li key={c} aria-hidden={p ? undefined : true} style={{ position: 'relative', flex: 'none', width: S(1.34) }}>
                <span
                  aria-hidden="true"
                  style={{ position: 'absolute', left: '50%', top: '34%', width: S(0.98), height: S(1.1), marginLeft: S(-0.49), borderRadius: `${S(0.2)} ${S(0.2)} 0 0`, background: `linear-gradient(color-mix(in srgb,${seat},#fff 14%),${seat} 30%)`, boxShadow: 'inset 0 0 0 1px #0004' }}
                />
                {p && (
                  <Tag
                    {...(p.href ? { href: p.href } : { type: 'button' as const })}
                    data-f=""
                    aria-label={p.name}
                    onClick={(e: Click) => onSelect?.(i, e)}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: 0,
                      width: S(1),
                      height: S(1),
                      marginLeft: S(-0.5),
                      padding: 0,
                      border: 0,
                      background: 'none',
                      font: `750 ${S(0.32)} system-ui,sans-serif`,
                      color: '#fff',
                      textDecoration: 'none',
                      cursor: 'pointer',
                      transform: `translateY(calc(var(--u,0)*var(--s)*-.62))`,
                    }}
                  >
                    <span aria-hidden="true" style={{ position: 'absolute', left: '10%', top: '86%', width: '80%', height: S(1.5), borderRadius: `${S(0.3)} ${S(0.3)} 0 0`, background: shirt }} />
                    {arm(-1)}
                    {arm(1)}
                    <span
                      data-h=""
                      aria-hidden="true"
                      style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', borderRadius: '50%', background: `${p.src ? `center/cover url(${JSON.stringify(p.src)}),` : ''}color-mix(in srgb,${shirt},#000 18%)`, boxShadow: '0 0 0 2px #fff,0 2px 6px #0007' }}
                    >
                      {!p.src &&
                        p.name
                          .split(/\s+/)
                          .map((w) => w[0])
                          .slice(0, 2)
                          .join('')}
                    </span>
                    <span
                      data-l=""
                      aria-hidden="true"
                      style={{ position: 'absolute', left: '50%', bottom: '108%', transform: 'translateX(-50%)', padding: '2px 7px', borderRadius: 99, background: '#10131ae6', font: '600 11px system-ui,sans-serif', whiteSpace: 'nowrap', pointerEvents: 'none' }}
                    >
                      {p.name}
                    </span>
                  </Tag>
                )}
              </li>
            )
          })}
        </ul>
      ))}
      <div style={{ position: 'relative', zIndex: R, minHeight: size * 0.5, display: 'grid', placeItems: 'center', padding: '6px 12px', boxSizing: 'border-box', borderRadius: 6, background: '#f4f6fb', color: '#1a2136', font: '700 14px system-ui,sans-serif', textAlign: 'center', boxShadow: '0 -3px 10px #0004' }}>{board}</div>
      <style>{CSS}</style>
    </div>
  )
}
