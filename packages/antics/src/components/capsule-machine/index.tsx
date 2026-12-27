import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as Click } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface CapsuleMachineProps extends AnticProps {
  /** Who can come out. With `href` the winner is a link, without a picture they show initials. */
  people?: { name: string; src?: string; href?: string }[]
  /** A capsule opened. */
  onReveal?: (index: number) => void
  /** The person who came out was clicked. */
  onSelect?: (index: number, event: Click) => void
  /** Width of the whole toy in px. It shrinks to fit. Default 380. */
  size?: number
  /** Colour of the machine. */
  color?: string
  /** Colour of the handle and trim. */
  trim?: string
  /** Capsule colours, used in turn. */
  colors?: string[]
  /** Text on the front of the machine. */
  sign?: string
  className?: string
  style?: CSSProperties
}

const PEOPLE = ['Ines Moreau', 'Tom Okafor', 'Mei Tanaka', 'Raj Patel', 'Lena Vogt', 'Sam Reyes'].map((name) => ({ name }))
const COLORS = ['#ff5d6c', '#3aa9ff', '#f6b73c', '#2fc59a', '#9a6bff']
const TURN = Math.PI * 2
/** The heap in the globe, front row last. */
const HEAP = [
  [82, 95], [117, 90], [150, 93], [182, 97],
  [61, 126], [96, 121], [131, 124], [166, 120], [200, 126],
  [77, 154], [112, 150], [147, 152], [183, 153],
  [113, 179], [148, 180],
]
const back = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2

/**
 * A capsule machine with people in it. Turn the handle, by dragging it round
 * or just pressing it: a capsule drops, rolls out and pops open to show who
 * you got. Everyone comes out once before anyone comes out twice.
 */
export function CapsuleMachine({
  people = PEOPLE,
  onReveal,
  onSelect,
  size = 380,
  color = '#e5484d',
  trim = '#ffd166',
  colors = COLORS,
  sign = 'Who made this?',
  className,
  style,
  ...schedule
}: CapsuleMachineProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const root = useRef<HTMLDivElement | null>(null)
  const [who, setWho] = useState(-1)
  const [open, setOpen] = useState(false)
  const s = useRef({
    raf: 0,
    last: 0,
    /** Handle: angle, speed, and where it is heading by itself. */
    a: 0,
    v: 0,
    goal: 0,
    held: false,
    turned: 0,
    grab: 0,
    /** Seconds since the capsule dropped, or -1. */
    t: -1,
    shake: 0,
    phase: 0,
    bag: [] as number[],
    who: -1,
    opened: false,
    skip: false,
  }).current
  const latest = useRef({ onReveal, count: people.length })
  latest.current = { onReveal, count: people.length }
  const tint = (i: number) => colors[i % (colors.length || 1)] ?? '#3aa9ff'
  const part = (name: string) => root.current?.querySelector<HTMLElement>(`[data-c=${name}]`)

  const reveal = () => {
    s.opened = true
    setOpen(true)
    latest.current.onReveal?.(s.who)
  }

  const paint = () => {
    const box = root.current
    const knob = part('knob')
    if (!box || !knob) return
    knob.style.transform = `rotate(${s.a.toFixed(3)}rad)`
    box.querySelectorAll<SVGElement>('[data-c=ball]').forEach((el, i) => {
      const k = s.shake * 5
      el.style.transform = `translate(${(Math.sin(s.phase * 1.3 + i * 2.1) * k).toFixed(1)}px,${(-Math.abs(Math.sin(s.phase + i * 1.7)) * k * 1.4).toFixed(1)}px) rotate(${(((i * 53) % 90) - 45 + Math.sin(s.phase + i) * k * 5).toFixed(1)}deg)`
    })
    const { t } = s
    const roll = clamp((t - 0.3) / 0.85, 0, 1)
    const ease = 1 - (1 - roll) ** 2.4
    const x = 132 + 173 * ease
    const y = 288 + 25 * clamp((t - 0.1) / 0.2, 0, 1) ** 2 - Math.abs(Math.sin(roll * 9)) * 9 * (1 - roll) ** 2
    const gap = clamp((t - 1.3) / 0.35, 0, 1)
    const cap = part('cap')
    if (cap) {
      cap.style.opacity = t < 0.08 ? '0' : '1'
      cap.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(ease * 720).toFixed(1)}deg)`
      part('lid')!.style.transform = `translate(${(-gap * 24).toFixed(1)}px,${(-Math.sin(gap * Math.PI) * 20).toFixed(1)}px) rotate(${(-gap * 150).toFixed(1)}deg)`
      part('cup')!.style.transform = `translate(${(gap * 6).toFixed(1)}px,0)`
    }
    const face = part('face')
    if (face) {
      const g = clamp((t - 1.32) / 0.45, 0, 1)
      face.style.transform = `translate(-50%,${((1 - g) * 90).toFixed(1)}%) scale(${(g && back(g)).toFixed(3)})`
      face.style.visibility = g ? 'visible' : 'hidden'
    }
  }

  const drop = () => {
    const { count } = latest.current
    if (!count) return
    if (!s.bag.length) {
      s.bag = [...Array(count).keys()].sort(() => Math.random() - 0.5)
      // a new round does not start with the person still on show
      if (count > 1 && s.bag[count - 1] === s.who) s.bag.reverse()
    }
    s.who = s.bag.pop()!
    s.opened = false
    s.t = 0
    setOpen(false)
    setWho(s.who)
  }

  const step = (dt: number) => {
    let busy = s.held
    if (!s.held) {
      const pull = (s.goal - s.a) * 90 - s.v * 15
      s.v += pull * dt
      s.v = clamp(s.v, -14, 14)
      s.a += s.v * dt
      if (Math.abs(s.goal - s.a) > 0.004 || Math.abs(s.v) > 0.02) busy = true
      if (s.goal && s.a > s.goal - 0.25) {
        s.a -= TURN
        s.goal = 0
        drop()
        busy = true
      }
    }
    s.shake += (clamp(Math.abs(s.v) / 6, 0, 1) - s.shake) * Math.min(1, dt * 8)
    s.phase += dt * (4 + s.shake * 14)
    if (s.held) s.v *= Math.exp(-dt * 10)
    if (s.shake > 0.01) busy = true
    else s.shake = 0
    if (s.t >= 0 && s.t < 2) {
      s.t += dt
      busy = true
      if (s.t > 1.3 && !s.opened) reveal()
    }
    paint()
    return busy
  }
  const run = useRef(step)
  run.current = step
  const wake = () => {
    if (s.raf) return
    s.last = performance.now()
    const tick = (now: number) => {
      const dt = clamp((now - s.last) / 1000, 0, 0.033)
      s.last = now
      s.raf = run.current(dt) ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  // the capsule and the face exist only once React has drawn them
  useEffect(paint)
  useEffect(() => {
    s.bag = []
    if (s.who >= people.length) {
      s.who = s.t = -1
      setWho(-1)
    }
  }, [people.length])

  const ready = () => enabled && !s.goal && (s.t < 0 || s.t > 1.3)
  const turn = () => {
    if (!ready()) return
    if (reduced) {
      drop()
      s.t = 2
      reveal()
      return
    }
    s.goal = TURN
    wake()
  }

  useEffect(() => {
    const knob = part('knob')
    if (!knob || !enabled || reduced) return
    const angle = (e: PointerEvent) => {
      const b = knob.parentElement!.getBoundingClientRect()
      return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2)
    }
    const down = (e: PointerEvent) => {
      s.skip = false
      if (e.button || !ready()) return
      s.held = true
      s.turned = 0
      s.grab = angle(e)
      wake()
    }
    const move = (e: PointerEvent) => {
      if (!s.held) return
      const now = angle(e)
      const by = ((now - s.grab + Math.PI * 3) % TURN) - Math.PI
      s.grab = now
      s.turned += Math.abs(by)
      // it only turns clockwise; the other way there is a little play
      const to = Math.max(-0.18, s.a + by)
      s.v = (to - s.a) * 60
      s.a = to
      if (s.turned > 0.12) s.skip = true
      if (s.a >= TURN * 0.96) {
        s.held = false
        s.goal = TURN
      }
      wake()
    }
    const up = () => {
      if (!s.held) return
      s.held = false
      // most of the way round is good enough
      s.goal = s.a > TURN * 0.6 ? TURN : 0
      wake()
    }
    knob.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      knob.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      s.held = false
    }
  }, [enabled, reduced])
  useEffect(
    () => () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    },
    [],
  )

  const p = people[who]
  const Tag = p?.href ? 'a' : 'button'
  const initials = (name: string) =>
    name
      .split(/\s+/)
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
  const dark = `color-mix(in srgb,${color},#000 32%)`
  const pct = (n: number, of: number) => `${(n / of) * 100}%`

  return (
    <div ref={root} className={className} data-antic="" style={{ position: 'relative', width: size, maxWidth: '100%', aspectRatio: '380/344', containerType: 'inline-size', ...style }}>
      <svg viewBox="0 0 380 344" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}>
        <ellipse cx="132" cy="332" rx="96" ry="8" fill="#0005" />
        <circle cx="132" cy="114" r="92" fill="#bfe4ff22" stroke="#ffffff55" strokeWidth="3" />
        {HEAP.map(([x, y], i) => {
          const o = people[i % (people.length || 1)]
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <g data-c="ball">
                {o?.src ? <image href={o.src} x="-15" y="-15" width="30" height="30" preserveAspectRatio="xMidYMid slice" style={{ clipPath: 'circle(50%)' }} /> : <circle r="15" fill="#fff" opacity=".85" />}
                <path d="M-17 2a17 17 0 0 0 34 0z" fill={tint(i)} />
                <circle r="17" fill="none" stroke="#0003" />
                <path d="M-10-9a14 14 0 0 1 9-5" fill="none" stroke="#fffc" strokeWidth="3" strokeLinecap="round" />
              </g>
            </g>
          )
        })}
        <path d="M66 78a74 74 0 0 1 40-36" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".55" />
        <path d="M96 27a92 92 0 0 1 72 0l-7-13q-29-9-58 0z" fill={color} />
        <circle cx="132" cy="8" r="7" fill={trim} />
        <path d="M66 194h132l16 132q1 6-6 6H56q-7 0-6-6z" fill={color} />
        <path d="M66 194h22L74 332H56q-7 0-6-6z" fill="#fff" opacity=".16" />
        <rect x="58" y="186" width="148" height="14" rx="7" fill={trim} />
        <text x="132" y="217" textAnchor="middle" fill="#fff" style={{ font: '700 12px system-ui,sans-serif' }}>
          {sign}
        </text>
        <circle cx="132" cy="250" r="27" fill={dark} />
        <path d="M108 326v-24a24 20 0 0 1 48 0v24z" fill="#1a1014" stroke={dark} strokeWidth="4" />
        {p && (
          <>
            <ellipse cx="305" cy="332" rx="30" ry="4" fill="#0004" />
            <g data-c="cap" style={{ opacity: 0 }}>
              <g data-c="cup">
                <path d="M-18 0a18 18 0 0 0 36 0z" fill={tint(who)} stroke="#0003" />
              </g>
              <g data-c="lid">
                <path d="M-18 0a18 18 0 0 1 36 0z" fill="#eaf6ff" opacity=".9" stroke="#0003" />
                <path d="M-11-8a14 14 0 0 1 9-5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
              </g>
            </g>
          </>
        )}
      </svg>
      <div style={{ position: 'absolute', left: pct(110, 380), top: pct(228, 344), width: pct(44, 380), aspectRatio: '1' }}>
        <button
          data-c="knob"
          type="button"
          aria-label="Turn the handle"
          onClick={() => {
            if (!s.skip) turn()
            s.skip = false
          }}
          style={{
            width: '100%',
            height: '100%',
            padding: 0,
            border: 0,
            borderRadius: '50%',
            background: `linear-gradient(90deg,#0000 36%,color-mix(in srgb,${trim},#fff 45%) 36% 64%,#0000 64%),radial-gradient(circle at 35% 30%,color-mix(in srgb,${trim},#fff 30%),${trim} 55%,color-mix(in srgb,${trim},#000 25%))`,
            boxShadow: '0 2px 5px #0007',
            cursor: enabled ? 'grab' : 'default',
            touchAction: 'none',
          }}
        />
      </div>
      <div aria-live="polite">
        {p && open && (
          <Tag
            {...(p.href ? { href: p.href } : { type: 'button' as const })}
            data-c="face"
            onClick={(e: Click) => onSelect?.(who, e)}
            style={{
              position: 'absolute',
              left: pct(305, 380),
              bottom: pct(48, 344),
              width: pct(140, 380),
              padding: 0,
              border: 0,
              background: 'none',
              color: 'inherit',
              font: '700 clamp(11px,3.9cqw,15px) system-ui,sans-serif',
              textAlign: 'center',
              textDecoration: 'none',
              transform: 'translate(-50%)',
              transformOrigin: '50% 100%',
              cursor: 'pointer',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                display: 'grid',
                placeItems: 'center',
                boxSizing: 'border-box',
                width: '76%',
                aspectRatio: '1',
                margin: '0 auto 7px',
                borderRadius: '50%',
                border: '4px solid #fff',
                background: `${p.src ? `center/cover border-box url(${JSON.stringify(p.src)}),` : ''}${tint(who)}`,
                boxShadow: '0 6px 18px #0006',
                color: '#fff',
                fontSize: '9cqw',
              }}
            >
              {!p.src && initials(p.name)}
            </span>
            {p.name}
          </Tag>
        )}
      </div>
    </div>
  )
}
