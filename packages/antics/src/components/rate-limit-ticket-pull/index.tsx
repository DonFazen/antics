import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { AnticHost, clamp, lerp, rand, useAnticCanvas, useEnabled, useReducedMotion, type AnticProps, type Frame } from '../../core'

export interface RateLimitTicketPullProps extends AnticProps {
  /** Number on the first ticket. Default 41. */
  first?: number
  /** The number being served. Raise it and every ticket up to it is called. */
  serving?: number
  /** Called with the number when a ticket is torn off. Queue the action here. */
  onTake?: (ticket: number) => void
  /** Called when a ticket is crumpled up. Drop the action from your queue. */
  onCancel?: (ticket: number) => void
  /** Called when a ticket's turn comes. */
  onServe?: (ticket: number) => void
  /** Most tickets one person can hold. Default 5. */
  max?: number
  /** Words on the machine. Default `"TAKE A TICKET"`. */
  label?: string
  /** Machine colour. Default `"#e23b3b"`. */
  color?: string
  /** Ticket colour. Default `"#fff3cf"`. */
  paperColor?: string
  /** Ink colour on the tickets. Default `"#b3202a"`. */
  inkColor?: string
  className?: string
  style?: CSSProperties
}

const TW = 78
const TH = 96
const MOUTH = 132 // the slot, from the top of the machine
const OUT = 46 // how far a ticket sticks out
const NEED = 62 // pull that tears it
const B = 40
const zig = (up: boolean) => Array.from({ length: 13 }, (_, i) => `${((i / 12) * 100).toFixed(1)}% ${up === !!(i % 2) ? '0' : '6px'}`).join(',')
const TORN = `polygon(${zig(true)},100% 100%,0 100%)`
const BALL = 'polygon(30% 20%,48% 13%,68% 18%,82% 32%,86% 50%,80% 68%,66% 80%,47% 84%,30% 77%,17% 64%,14% 46%,20% 30%)'
const FLAT = 'polygon(0 0,48% 0,100% 0,100% 30%,100% 50%,100% 70%,100% 100%,47% 100%,0 100%,0 64%,0 46%,0 30%)'

/**
 * A ticket machine for busy moments. Pull the paper until it rips off and
 * your place in the queue is kept. Tickets are called in order, and a ticket
 * you no longer want gets crumpled up and thrown away.
 */
export function RateLimitTicketPull({
  first = 41,
  serving = 0,
  onTake,
  onCancel,
  onServe,
  max = 5,
  label = 'TAKE A TICKET',
  color = '#e23b3b',
  paperColor = '#fff3cf',
  inkColor = '#b3202a',
  className,
  style,
  ...schedule
}: RateLimitTicketPullProps) {
  const enabled = useEnabled(schedule)
  const still = useReducedMotion()
  const [taken, setTaken] = useState(0)
  const [mine, setMine] = useState<number[]>([])
  const next = first + taken
  const full = mine.length >= max
  const box = useRef<HTMLDivElement | null>(null)
  const paper = useRef<HTMLButtonElement | null>(null)
  const row = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    held: false,
    torn: false,
    drop: false,
    x: 0,
    y: 0, // paper pulled out beyond where it rests
    a: 0,
    va: 0,
    px: 0,
    py: 0,
    feed: 0, // a fresh ticket sliding out: 0..1
    tilt: 0,
    vt: 0,
    from: null as DOMRect | null,
    bits: [] as number[][],
  }).current

  const take = () => {
    s.torn = s.held = false
    s.x = s.y = s.a = s.va = s.feed = 0
    setTaken((n) => n + 1)
    setMine((m) => [...m, next])
    onTake?.(next)
    wake()
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    let busy = false
    if (s.held || s.torn) {
      busy = true
      const dx = pointer.x - s.px
      const dy = pointer.y - s.py
      if (!s.torn) {
        // the roll gives a little, then grips
        const pull = Math.max(0, dy)
        s.y = pull < 26 ? pull : 26 + (pull - 26) * 0.45
        s.x = 0
        s.a = clamp(-dx * 0.003, -0.22, 0.22)
        s.vt += (dx * 0.0006 + pull * 0.0002 - s.tilt) * dt * 260
        if (dy > NEED || Math.hypot(dx, dy) > NEED * 1.6) {
          s.torn = true
          s.vt -= 2.6
          for (let i = 0; i < 10 && !reduced; i++) s.bits.push([w / 2 + rand(-TW / 2, TW / 2), B + MOUTH, rand(-90, 90), rand(-60, 60), rand(0.3, 0.8)])
        }
      }
      if (s.torn) {
        s.x = lerp(s.x, dx, Math.min(1, dt * 30))
        s.y = lerp(s.y, dy, Math.min(1, dt * 30))
        s.va += (-s.a * 80 - s.va * 7 - pointer.vx * 0.02) * dt
        s.a += s.va * dt
      }
    } else if (s.y > 0.1 || Math.abs(s.a) > 0.002) {
      busy = true
      s.y = lerp(s.y, 0, 1 - Math.exp(-dt * 16))
      s.a = lerp(s.a, 0, 1 - Math.exp(-dt * 12))
    }
    if (s.drop) {
      s.drop = false
      s.from = paper.current?.getBoundingClientRect() ?? null
      take()
      return true
    }
    if (s.feed < 1) {
      busy = true
      s.feed = reduced ? 1 : Math.min(1, s.feed + dt * 4.5)
      if (s.feed === 1) s.vt += 0.5
    }
    s.vt += (-s.tilt * 240 - s.vt * 8) * dt
    s.tilt = reduced ? 0 : s.tilt + s.vt * dt
    if (Math.abs(s.vt) > 0.01 || Math.abs(s.tilt) > 0.001) busy = true

    if (box.current) box.current.style.transform = `rotate(${s.tilt.toFixed(4)}rad)`
    if (paper.current) {
      const slide = (1 - (1 - s.feed) ** 3 - 1) * OUT
      paper.current.style.transform = `translate(${s.x.toFixed(1)}px,${(s.y + slide).toFixed(1)}px) rotate(${s.a.toFixed(3)}rad)`
      paper.current.style.zIndex = s.torn ? '4' : '0'
      paper.current.style.clipPath = s.torn ? TORN : ''
    }
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = paperColor
    s.bits = s.bits.filter((b) => (b[4] -= dt) > 0)
    for (const b of s.bits) {
      b[3] += 700 * dt
      b[0] += b[2] * dt
      b[1] += b[3] * dt
      ctx.globalAlpha = Math.min(1, b[4] * 3)
      ctx.fillRect(b[0], b[1], 4, 2.5)
    }
    ctx.globalAlpha = 1
    return reduced ? s.held || s.y > 0.1 : busy || s.bits.length > 0
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)

  // a new ticket flies from your hand (or the slot) to its place in the row
  useEffect(() => {
    const el = row.current?.lastElementChild
    if (!el || !taken || still) return
    const to = el.getBoundingClientRect()
    const from = s.from ?? paper.current!.getBoundingClientRect()
    s.from = null
    const move = `translate(${from.left + from.width / 2 - to.left - to.width / 2}px,${from.top + from.height / 2 - to.top - to.height / 2}px)`
    el.animate([{ transform: `${move} scale(${TW / to.width})` }, { transform: 'translateY(-6px) scale(1.06)', offset: 0.8 }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,.7,.4,1)' })
  }, [taken])

  useEffect(() => {
    const due = mine.filter((n) => n <= serving)
    if (!due.length) return
    let live = true
    const ends = due.map((n, i) => {
      const el = row.current?.querySelector(`[data-n="${n}"]`)
      return still || !el
        ? null
        : el.animate([{ transform: 'none' }, { transform: 'translateY(-16px) rotate(-6deg) scale(1.15)', offset: 0.3 }, { transform: 'translateY(-16px) rotate(6deg) scale(1.15)', opacity: 1, offset: 0.6 }, { transform: 'translateY(-120px) scale(.7)', opacity: 0 }], { duration: 650, delay: i * 140, fill: 'forwards', easing: 'ease-in-out' }).finished.catch(() => {})
    })
    Promise.all(ends).then(() => {
      if (!live) return
      for (const n of due) onServe?.(n)
      setMine((m) => m.filter((n) => !due.includes(n)))
    })
    return () => {
      live = false
    }
  }, [serving, mine.length])

  const crumple = (n: number, el: HTMLElement) => {
    const done = () => {
      setMine((m) => m.filter((x) => x !== n))
      onCancel?.(n)
    }
    if (still || el.dataset.gone) return void (el.dataset.gone || done())
    el.dataset.gone = '1'
    const side = rand(-1, 1) < 0 ? -1 : 1
    el.style.background = `conic-gradient(from 20deg at 45% 48%,#fff,#0002 12%,#fff8 20%,#0004 34%,#fff9 44%,#0002 58%,#fff 66%,#0004 80%,#fff),${paperColor}`
    el.style.color = 'transparent'
    el.animate(
      [
        { transform: 'none', clipPath: FLAT, easing: 'ease-in' },
        { transform: 'scale(.9,.75) rotate(-12deg)', clipPath: FLAT, offset: 0.14 },
        { transform: 'scale(.72,.62) rotate(25deg)', clipPath: BALL, offset: 0.3 },
        { transform: 'scale(.66,.56) rotate(10deg)', clipPath: BALL, offset: 0.42, easing: 'cubic-bezier(.2,.6,.5,1)' },
        { transform: `translate(${side * 50}px,-70px) scale(.62,.53) rotate(${side * 160}deg)`, clipPath: BALL, opacity: 1, offset: 0.68, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(${side * 105}px,150px) scale(.62,.53) rotate(${side * 420}deg)`, clipPath: BALL, opacity: 0.1 },
      ],
      { duration: 1000, fill: 'forwards' },
    ).finished.then(done, () => {})
  }

  const sheet: CSSProperties = {
    padding: 0,
    border: 0,
    background: `linear-gradient(90deg,#0000001a,#0000 12%,#ffffff66 45%,#0000 85%,#0000001f),${paperColor}`,
    color: inkColor,
    fontFamily: 'ui-monospace,Menlo,monospace',
    fontWeight: 800,
    userSelect: 'none',
    WebkitUserSelect: 'none',
  }
  const shell = `linear-gradient(115deg,#ffffff80,#fff0 28%,#0000 60%,#00000059),${color}`
  return (
    <AnticHost canvasRef={ref} bleed={B} className={className} style={{ width: 340, maxWidth: '100%', ...style }}>
      <div ref={box} style={{ position: 'relative', width: 156, height: 230, margin: '0 auto', transformOrigin: '50% 12px', zIndex: 2 }}>
        {/* the machine: a round drum on a neck with a chrome lip */}
        <button
          ref={paper}
          type="button"
          disabled={!enabled}
          aria-label={full ? 'You have enough tickets' : `Take ticket ${next}`}
          onPointerDown={(e) => {
            if (e.button || full || s.feed < 1) return
            e.currentTarget.setPointerCapture(e.pointerId)
            const c = ref.current!.getBoundingClientRect()
            s.px = e.clientX - c.left
            s.py = e.clientY - c.top
            s.held = true
            wake()
          }}
          onLostPointerCapture={() => {
            s.held = false
            if (s.torn) s.drop = true
            wake()
          }}
          onClick={(e) => {
            if (!e.detail && !full) take()
          }}
          style={{ ...sheet, position: 'absolute', left: (156 - TW) / 2, top: MOUTH + OUT - TH, width: TW, height: TH, paddingTop: 50, transformOrigin: '50% 100%', cursor: full ? 'default' : 'grab', touchAction: 'none', borderRadius: '0 0 3px 3px', boxShadow: '0 4px 8px #0005', font: '800 30px ui-monospace,Menlo,monospace' }}
        >
          {next}
        </button>
        <div aria-hidden="true" style={{ position: 'absolute', inset: `0 0 ${230 - MOUTH}px`, zIndex: 1, pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', left: 20, right: 20, top: 60, bottom: 4, background: shell, borderRadius: '10px 10px 12px 12px' }} />
          <div style={{ position: 'absolute', left: 14, top: 0, width: 128, height: 128, borderRadius: '50%', background: shell, boxShadow: 'inset 0 0 0 3px #0002,0 8px 16px #0005' }} />
          <div style={{ position: 'absolute', left: 31, top: 17, width: 94, height: 94, borderRadius: '50%', background: 'radial-gradient(circle at 35% 28%,#fff,#e6e8ee)', boxShadow: 'inset 0 2px 5px #0004', display: 'grid', placeItems: 'center', textAlign: 'center', font: '900 15px/1.12 system-ui,sans-serif', color, padding: 12, boxSizing: 'border-box' }}>{label}</div>
          <div style={{ position: 'absolute', left: 26, right: 26, bottom: -4, height: 13, borderRadius: 5, background: 'linear-gradient(#fdfdff,#8c95a8 60%,#5b6375)', boxShadow: '0 3px 5px #0006' }} />
        </div>
      </div>
      <div ref={row} role="group" aria-label="Your tickets" style={{ display: 'flex', justifyContent: 'center', gap: 10, height: 62, marginTop: 6 }}>
        {mine.map((n) => (
          <button
            key={n}
            data-n={n}
            type="button"
            aria-label={`Ticket ${n}. Press to crumple it and cancel`}
            onClick={(e) => crumple(n, e.currentTarget)}
            style={{ ...sheet, width: 50, height: 60, fontSize: 20, clipPath: TORN, cursor: 'pointer' }}
          >
            {n}
          </button>
        ))}
      </div>
    </AnticHost>
  )
}
