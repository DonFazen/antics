import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { AnticHost, HeightMap, TAU, clamp, pick, prefersReducedMotion, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PopperStringPullProps extends AnticProps {
  /** The element the popper is stuck to. Confetti lands on its top edge. */
  children: ReactNode
  /** Corner it sits on. Default `'left'`. */
  side?: 'left' | 'right'
  /** Bits of confetti per pop. Default 60. */
  count?: number
  /** Paper streamers per pop. Default 5. */
  streamers?: number
  /** Confetti colours. */
  colors?: string[]
  /** Colour of the paper cone. */
  color?: string
  /** How far the string stretches before it goes off, in px. Default 48. */
  pull?: number
  /** Called on every pop. */
  onPop?: () => void
  className?: string
  style?: CSSProperties
}

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  spin: number
  s: number
  c: string
  ribbon: boolean
  down: boolean
}

const BLEED: [number, number, number, number] = [190, 90, 74, 90]
const [TOP, SIDE, LOW] = BLEED
const COLORS = ['#ff4d6d', '#ffd23f', '#2ec4b6', '#6c8cff', '#ff9f1c']
const LEN = 46 // cone length
const REST = 26 // string length at rest
const MAX = 170

/**
 * A party popper on the corner of your element. Pull its string: the cone turns
 * to point the other way, and past a certain stretch it bangs. Confetti and
 * streamers arc over and settle on your element's top edge.
 */
export function PopperStringPull({
  children,
  side = 'left',
  count = 60,
  streamers = 5,
  colors = COLORS,
  color = '#e63e6d',
  pull = 48,
  onPop,
  className,
  style,
  ...schedule
}: PopperStringPullProps) {
  const enabled = useEnabled(schedule)
  const btn = useRef<HTMLButtonElement | null>(null)
  const dir = side === 'left' ? 1 : -1
  const home = -Math.PI / 2 + dir * 0.5
  const s = useRef({
    a: home,
    len: REST,
    v: 0,
    held: false,
    fired: false,
    empty: 0, // seconds until it is loaded again
    kick: 0,
    w: 0,
    h: 0,
    bits: [] as Bit[],
    pile: null as HeightMap | null,
  }).current

  // the tail of the cone, in canvas px
  const at = () => ({ x: dir > 0 ? SIDE + 8 : s.w - SIDE - 8, y: s.h - LOW - 4 })

  const bang = () => {
    if (s.empty > 0) return
    s.empty = 0.7
    s.kick = 1
    const o = at()
    const x = o.x + Math.cos(s.a) * LEN
    const y = o.y + Math.sin(s.a) * LEN
    const still = prefersReducedMotion()
    for (let i = 0; i < count + streamers; i++) {
      const ribbon = i >= count
      const a = s.a + rand(-0.42, 0.42)
      const v = ribbon ? rand(520, 760) : rand(180, 900)
      const b = { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: rand(0, TAU), spin: rand(-9, 9), s: rand(3, 5.5), c: pick(colors), ribbon, down: false }
      if (still) {
        // no flight: it is simply lying there
        b.x = rand(SIDE + 6, s.w - SIDE - 6)
        b.y = TOP - 1.5
        b.a = 0
        b.down = true
      }
      s.bits.push(b)
    }
    s.bits.splice(0, s.bits.length - MAX)
    onPop?.()
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    if (w !== s.w || !s.pile) {
      s.pile = new HeightMap(Math.max(8, w - SIDE * 2))
      s.bits = []
    }
    s.w = w
    s.h = h
    const o = at()
    if (s.empty > 0) s.empty -= reduced ? 1 : dt
    s.kick = Math.max(0, s.kick - dt * 5)

    if (!s.held) {
      // the string springs back and the cone swings home
      s.v += ((REST - s.len) * 420 - s.v * 16) * dt
      s.len += s.v * dt
      s.a += (home - s.a) * (1 - Math.exp(-9 * dt))
      if (reduced) {
        s.len = REST
        s.a = home
      }
    }

    let busy = false
    const fast = Math.hypot(pointer.vx, pointer.vy) > 240
    for (let i = s.bits.length - 1; i >= 0; i--) {
      const b = s.bits[i]
      if (b.down) {
        if (fast && !s.held && Math.hypot(b.x - pointer.x, b.y - pointer.y) < 22) {
          // brushed off by the cursor
          b.down = false
          b.vx = pointer.vx * 0.5 + rand(-60, 60)
          b.vy = -rand(80, 220)
          s.pile.take(b.x - SIDE, 6, 0.6)
        }
      } else {
        const drag = Math.exp(-(b.ribbon ? 1.7 : 2.4) * dt)
        b.vx = b.vx * drag + Math.sin(t * 5 + b.spin * 3) * 26 * dt
        b.vy = b.vy * drag + 460 * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.a += b.spin * dt
        const px = b.x - SIDE
        if (b.vy > 0 && px > 0 && px < w - SIDE * 2) {
          const top = TOP - s.pile.at(px) - 1.5
          if (b.y >= top && b.y - b.vy * dt <= top + 4) {
            b.y = top
            b.down = true
            b.a = b.ribbon ? 0 : rand(-0.3, 0.3)
            s.pile.add(px, 0.9, 12)
          }
        }
        if (b.y > h + 20) {
          s.bits.splice(i, 1)
          continue
        }
        if (!b.down) busy = true
      }
      ctx.globalAlpha = b.down ? 1 : clamp((h - b.y) / 50, 0, 1)
      ctx.save()
      ctx.translate(b.x, b.y)
      if (b.ribbon) {
        ctx.rotate(b.down ? 0 : Math.atan2(b.vy, b.vx))
        ctx.strokeStyle = b.c
        ctx.lineWidth = 3
        ctx.lineJoin = 'round'
        ctx.beginPath()
        const n = b.down ? 20 : 34
        for (let k = -n; k <= n; k += 3) ctx.lineTo(k, Math.sin(k * 0.34 + b.spin + (b.down ? 0 : t * 12)) * (b.down ? 2.4 : 5))
        ctx.stroke()
      } else {
        ctx.rotate(b.a)
        ctx.scale(1, b.down ? 0.5 : 0.35 + 0.65 * Math.abs(Math.cos(t * 7 + b.spin)))
        ctx.fillStyle = b.c
        ctx.fillRect(-b.s, -b.s * 0.65, b.s * 2, b.s * 1.3)
      }
      ctx.restore()
    }
    ctx.globalAlpha = 1

    drawPopper(ctx, o.x - Math.cos(s.a) * s.kick * 9, o.y - Math.sin(s.a) * s.kick * 9, s.a, s.len, color, colors, s.kick, s.empty > 0)

    if (btn.current) btn.current.style.transform = `translate(${o.x - Math.cos(s.a) * s.len - SIDE - 17}px,${o.y - Math.sin(s.a) * s.len - TOP - 17}px)`
    return !reduced && (busy || s.held || s.empty > 0 || s.kick > 0 || Math.abs(s.v) > 2 || Math.abs(s.len - REST) > 0.5 || Math.abs(s.a - home) > 0.005)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button) return
    s.fired = false
    e.currentTarget.setPointerCapture(e.pointerId)
    s.held = !prefersReducedMotion()
  }
  const move = (e: PointerEvent) => {
    if (!s.held || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    const o = at()
    const dx = e.clientX - r.left - o.x
    const dy = e.clientY - r.top - o.y
    const d = Math.hypot(dx, dy)
    s.v = 0
    s.len = clamp(d, 12, REST + pull)
    // straight up through the cone would turn it upside down: only follow a real pull
    if (d > 14) s.a = Math.atan2(-dy, -dx)
    if (d >= REST + pull && !s.fired) {
      s.fired = true
      s.held = false
      bang()
    }
    wake()
  }
  const up = () => {
    s.held = false
    wake()
  }

  return (
    <AnticHost canvasRef={ref} bleed={BLEED} className={className} style={{ display: 'inline-block', ...style }}>
      {children}
      {enabled && (
        <button
          ref={btn}
          type="button"
          aria-label="Pull the party popper"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onClick={() => {
            if (!s.fired) bang()
            s.fired = false
            wake()
          }}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 34,
            height: 34,
            padding: 0,
            border: 0,
            borderRadius: '50%',
            background: 'none',
            cursor: 'grab',
            touchAction: 'none',
            zIndex: 2,
          }}
        />
      )}
    </AnticHost>
  )
}

/** The cone with its tail at (x, y), pointing along `a`, and the string behind it. */
function drawPopper(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  a: number,
  len: number,
  color: string,
  colors: string[],
  kick: number,
  empty: boolean,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(a)
  ctx.strokeStyle = '#c9b88f'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(-len + 6, 0)
  ctx.stroke()
  ctx.lineWidth = 3
  ctx.strokeStyle = '#f2c14e'
  ctx.beginPath()
  ctx.arc(-len, 0, 6.5, 0, TAU)
  ctx.stroke()

  const cone = () => {
    ctx.beginPath()
    ctx.moveTo(-2, -5)
    ctx.lineTo(LEN, -17)
    ctx.lineTo(LEN, 17)
    ctx.lineTo(-2, 5)
    ctx.closePath()
  }
  cone()
  ctx.fillStyle = color
  ctx.fill()
  ctx.save()
  ctx.clip()
  ctx.lineWidth = 5
  colors.slice(0, 3).forEach((c, i) => {
    ctx.strokeStyle = c === color ? '#fff' : c
    ctx.beginPath()
    ctx.moveTo(8 + i * 14, 20)
    ctx.lineTo(18 + i * 14, -20)
    ctx.stroke()
  })
  ctx.fillStyle = 'rgba(0,0,0,.2)'
  ctx.fillRect(-4, 4, LEN + 8, 16)
  ctx.restore()
  // the mouth: a paper lid until it goes off
  ctx.fillStyle = empty ? '#3a1322' : '#fff4d6'
  ctx.beginPath()
  ctx.ellipse(LEN, 0, 5, 17, 0, 0, TAU)
  ctx.fill()
  if (kick) {
    ctx.globalAlpha = kick * 0.75
    ctx.fillStyle = '#fff'
    for (let i = 0; i < 6; i++) {
      ctx.beginPath()
      ctx.arc(LEN + 8 + i * 7 * (1.4 - kick), (i % 3) * 9 - 9, 5 + (1 - kick) * 12, 0, TAU)
      ctx.fill()
    }
  }
  ctx.restore()
}
