import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered, isPrimaryPress } from '../../core/press'

export interface BatRoostNavbarProps extends AnticProps {
  /** The bar, or a whole piece of page with a bar and cards in it. */
  children: ReactNode
  /** Which elements inside have an underside to hang from. Default: each direct child. */
  roosts?: string
  /** How many bats. Default 6. */
  count?: number
  /** Bat size, 1 is normal. */
  size?: number
  /** Fur colour. The wings are a darker shade of it. */
  color?: string
  /** Eye colour. */
  eyeColor?: string
  /** Seconds they flap about before roosting again. Default 3.5. */
  airtime?: number
  /** Room below the element to fly in, in px. Default 90. */
  room?: number
  /** Called when something startles them. */
  onStartle?: () => void
  className?: string
  style?: CSSProperties
}

interface Bat {
  x: number
  y: number
  vx: number
  vy: number
  /** 0 hanging with wings wrapped, 1 flying with wings open. */
  open: number
  /** Turned upside down by this much, in radians. */
  turn: number
  sway: number
  swayV: number
  /** Which roost and place it hangs at; -1 while in the air. */
  slot: number
  /** The place it wants next. */
  goal: number
  /** Seconds left before it looks for a place. */
  air: number
  beat: number
  /** Eyes open, 0..1. */
  awake: number
}

const SIDE = 40
const ABOVE = 60
const GAP = 46 // between two places to hang
const { sin, cos, min, max, hypot, abs, PI } = Math

/**
 * Bats hang asleep from the undersides of your navbar and cards. Come close
 * and they open an eye; poke one, swish past or scroll hard and the whole
 * colony bursts into the air, then settles somewhere else.
 */
export function BatRoostNavbar({
  children,
  roosts,
  count = 6,
  size = 1,
  color = '#7d6a9c',
  eyeColor = '#ffd84d',
  airtime = 3.5,
  room = 90,
  onStartle,
  className,
  style,
  ...schedule
}: BatRoostNavbarProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    bats: [] as Bat[],
    /** x, y of every place to hang. */
    places: [] as number[],
    qx: -1e4,
    qy: 0,
    /** Where a fright came from, if there was one. */
    scare: null as { x: number; y: number } | null,
    cursor: '',
  }).current

  const free = () => {
    const n = s.places.length / 2
    const open: number[] = []
    for (let i = 0; i < n; i++) if (!s.bats.some((b) => b.slot === i || b.goal === i)) open.push(i)
    return open.length ? open[(rand() * open.length) | 0] : n ? (rand() * n) | 0 : -1
  }

  const measure = (canvas: HTMLCanvasElement) => {
    const box = canvas.getBoundingClientRect()
    const el = host.current
    if (!el) return
    const own = ':scope > :not(canvas)'
    let list = el.querySelectorAll(own)
    try {
      list = el.querySelectorAll(roosts || own)
    } catch {
      // not a valid selector: keep to the direct children
    }
    const places: number[] = []
    list.forEach((e) => {
      const r = e.getBoundingClientRect()
      const gap = GAP * size
      const n = max(1, Math.floor((r.width - 24) / gap))
      for (let i = 0; i < n; i++) places.push(r.left - box.left + r.width / 2 + (i - (n - 1) / 2) * gap, r.bottom - box.top)
    })
    if (places.length !== s.places.length) {
      // the layout changed: spread them out over the new places
      s.places = places
      const hanging = s.bats.filter((b) => b.slot >= 0)
      for (const b of hanging) b.slot = -1
      for (const b of hanging) b.slot = free()
    }
    s.places = places
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    measure(canvas)
    const { bats, places } = s
    const want = clamp(Math.round(count), 0, 24)
    while (bats.length > want) bats.pop()
    while (bats.length < want) {
      const slot = free()
      bats.push({ x: 0, y: 0, vx: 0, vy: 0, open: 0, turn: PI, sway: 0, swayV: 0, slot, goal: -1, air: 0, beat: rand(0, TAU), awake: 0 })
    }
    ctx.clearRect(0, 0, w, h)

    /* a poke, a fast swish past one of them, or a scroll: up they go */
    const { x: px, y: py } = pointer
    const pace = hypot(px - s.qx, py - s.qy)
    const near = (b: Bat, reach: number) => {
      const dx = px - s.qx
      const dy = py - s.qy
      const cy = b.y + (b.slot >= 0 ? 24 * size : 0)
      const k = clamp(((b.x - s.qx) * dx + (cy - s.qy) * dy) / (dx * dx + dy * dy || 1), 0, 1)
      return hypot(b.x - s.qx - dx * k, cy - s.qy - dy * k) < reach * size
    }
    const hanging = bats.filter((b) => b.slot >= 0)
    if (s.qx > -1e3 && pace > 700 * dt && pace > 5 && hanging.some((b) => near(b, 26))) s.scare = { x: px, y: py }
    s.qx = px
    s.qy = py
    const over = pointer.inside && hanging.some((b) => near(b, 24))
    if ((over ? 'pointer' : '') !== s.cursor) document.documentElement.style.cursor = s.cursor = over ? 'pointer' : ''

    if (s.scare) {
      const from = s.scare
      s.scare = null
      if (hanging.length) onStartle?.()
      for (const b of hanging) {
        if (reduced) {
          b.slot = free()
          continue
        }
        b.slot = b.goal = -1
        b.air = airtime * rand(0.7, 1.3)
        const d = hypot(b.x - from.x, b.y - from.y) + 1
        // they let go and drop before the wings catch
        b.vx = ((b.x - from.x) / d) * 190 + rand(-120, 120)
        b.vy = rand(120, 260)
        b.y += 20 * size
        b.awake = 1
      }
    }

    let busy = false
    for (const b of bats) {
      if (b.slot >= places.length / 2) b.slot = b.goal = free()
      if (b.slot >= 0) {
        /* hanging: sways to a stop, opens its eyes when you come near */
        b.x = places[b.slot * 2]
        b.y = places[b.slot * 2 + 1]
        b.vx = b.vy = 0
        b.swayV += (-b.sway * 60 - b.swayV * 2.6) * dt
        b.sway += b.swayV * dt
        const look = pointer.inside && hypot(px - b.x, py - b.y - 24) < 120 ? 1 : 0
        if (reduced) {
          b.awake = 1
          b.sway = b.open = 0
          b.turn = PI
        } else {
          b.awake += (look - b.awake) * min(1, dt * 7)
          b.open += (0 - b.open) * min(1, dt * 7)
          b.turn += (PI - b.turn) * min(1, dt * 9)
          if (abs(look - b.awake) > 0.02 || abs(b.sway) + abs(b.swayV) > 0.01 || b.open > 0.01) busy = true
        }
      } else {
        busy = true
        b.air -= dt
        b.open = min(1, b.open + dt * 7)
        b.turn += (0 - b.turn) * min(1, dt * 8)
        b.beat += dt * (17 + 6 * sin(b.beat * 0.13))
        let ax = cos(t * 1.7 + b.beat * 0.21) * 520
        let ay = sin(t * 2.3 + b.beat * 0.17) * 420 - 40
        if (b.air < 0) {
          if (b.goal < 0 || b.goal >= places.length / 2) b.goal = free()
          const gx = places[b.goal * 2] ?? w / 2
          const gy = (places[b.goal * 2 + 1] ?? h / 2) + 22 * size
          const d = hypot(gx - b.x, gy - b.y)
          if (d < 16) {
            // catches hold and swings
            b.slot = b.goal
            b.goal = -1
            b.swayV = clamp(b.vx * 0.02, -5, 5) || 2
            continue
          }
          const speed = min(260, 60 + d * 3)
          ax = ((gx - b.x) / d) * speed * 6 - b.vx * 6
          ay = ((gy - b.y) / d) * speed * 6 - b.vy * 6
        } else {
          // keep inside, and shy away from the cursor
          const m = 46 * size
          if (b.x < m) ax += 1400
          if (b.x > w - m) ax -= 1400
          if (b.y < m) ay += 1400
          if (b.y > h - m) ay -= 1400
          const d = hypot(b.x - px, b.y - py)
          if (d < 90) {
            ax += ((b.x - px) / (d + 1)) * 1600
            ay += ((b.y - py) / (d + 1)) * 1600
          }
        }
        b.vx += ax * dt
        b.vy += ay * dt
        const v = hypot(b.vx, b.vy)
        const cap = min(1, 290 / (v + 1))
        b.vx *= cap
        b.vy *= cap
        b.x = clamp(b.x + b.vx * dt, 30 * size, max(30 * size, w - 30 * size))
        b.y = clamp(b.y + (b.vy - cos(b.beat) * 46) * dt, 24 * size, max(24 * size, h - 24 * size))
      }

      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.scale(size, size)
      if (b.slot >= 0) {
        // hang by the feet: swing about the edge
        ctx.rotate(b.sway)
        ctx.translate(0, 13)
        ctx.rotate(b.turn)
      } else ctx.rotate(b.turn + clamp(b.vx * 0.0022, -0.6, 0.6))
      const a = Math.atan2(py - b.y, px - b.x) - b.turn
      paint(ctx, color, eyeColor, b.open, sin(b.beat), b.awake, cos(a), sin(a))
      ctx.restore()
    }
    return !reduced && busy
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    let from = 0
    let stamp = 0
    const press = (e: PointerEvent) => {
      if (isCovered(e, ref.current)) return
      if (!isPrimaryPress(e)) return
      const r = ref.current?.getBoundingClientRect()
      if (!r) return
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      if (s.bats.some((b) => b.slot >= 0 && hypot(b.x - x, b.y + 24 * size - y) < 28 * size)) {
        s.scare = { x, y }
        wake()
      }
    }
    const scroll = () => {
      const now = performance.now()
      if (!ref.current) return
      const top = ref.current.getBoundingClientRect().top
      // a sudden jolt, not a gentle scroll
      if (now - stamp > 160) {
        from = top
        stamp = now
      } else if (abs(top - from) > 90) {
        s.scare = { x: s.bats[0]?.x ?? 0, y: 0 }
        stamp = 0
      }
      wake()
    }
    window.addEventListener('pointerdown', press)
    window.addEventListener('scroll', scroll, { passive: true, capture: true })
    return () => {
      window.removeEventListener('pointerdown', press)
      window.removeEventListener('scroll', scroll, true)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
      s.bats.length = 0
    }
  }, [enabled, size])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[ABOVE, SIDE, room, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** One bat the right way up, middle at 0,0. `open` spreads the wings, `flap` beats them. */
function paint(ctx: CanvasRenderingContext2D, fur: string, eyes: string, open: number, flap: number, awake: number, lx: number, ly: number) {
  const fill = (style: string, shade = 0) => {
    ctx.fillStyle = style
    ctx.fill()
    if (shade) {
      ctx.fillStyle = `rgba(15,5,35,${shade})`
      ctx.fill()
    }
  }
  const wing = (side: number) => {
    const p = (ox: number, oy: number, cx: number, cy: number) => [side * lerp(cx, ox, open), lerp(cy, oy, open)] as const
    const f = flap * 11
    const at = [p(4, -6, 4, -9), p(17, -15 - f * 0.6, 12, -7), p(38, -8 - f * 1.5, 7, 12), p(29, 5 - f, 2, 13), p(19, 9 - f * 0.5, 0, 9), p(5, 9, -2, -2)]
    ctx.beginPath()
    ctx.moveTo(...at[0])
    ctx.lineTo(...at[1])
    ctx.quadraticCurveTo(lerp(at[1][0], at[2][0], 0.7), at[1][1] - 2 * open, ...at[2])
    // scalloped lower edge between the finger bones
    for (let i = 3; i < 6; i++) {
      ctx.quadraticCurveTo((at[i - 1][0] + at[i][0]) / 2 - side * open * 2, (at[i - 1][1] + at[i][1]) / 2 - 6 * open, ...at[i])
    }
    ctx.closePath()
    fill(fur, 0.34)
    ctx.beginPath()
    for (let i = 2; i < 5; i++) {
      ctx.moveTo(...at[1])
      ctx.lineTo(...at[i])
    }
    ctx.strokeStyle = 'rgba(255,255,255,.2)'
    ctx.lineWidth = 1
    ctx.stroke()
  }
  const wrapped = open < 0.5
  if (!wrapped) {
    wing(1)
    wing(-1)
  }
  /* feet, body */
  ctx.strokeStyle = '#2a2038'
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (const x of [-3.5, 3.5]) {
    ctx.moveTo(x, 8)
    ctx.lineTo(x, 13)
  }
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(0, 0, 8.5, 11, 0, 0, TAU)
  fill(fur, 0.08)
  ctx.beginPath()
  ctx.ellipse(0, 1, 5, 7, 0, 0, TAU)
  ctx.fillStyle = 'rgba(255,255,255,.16)'
  ctx.fill()
  if (wrapped) {
    wing(-1)
    wing(1)
  }
  /* ears, head */
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(side * 1.5, -20)
    ctx.quadraticCurveTo(side * 7, -34, side * 10, -31)
    ctx.quadraticCurveTo(side * 12, -22, side * 9, -15)
    fill(fur)
    ctx.beginPath()
    ctx.moveTo(side * 4, -21)
    ctx.quadraticCurveTo(side * 7.5, -30, side * 9, -28.5)
    ctx.quadraticCurveTo(side * 9.8, -22, side * 8, -18)
    ctx.fillStyle = 'rgba(255,150,170,.55)'
    ctx.fill()
  }
  ctx.beginPath()
  ctx.ellipse(0, -14.5, 10, 8.8, 0, 0, TAU)
  fill(fur)
  ctx.beginPath()
  ctx.ellipse(-3, -18, 5, 3, -0.4, 0, TAU)
  ctx.fillStyle = 'rgba(255,255,255,.14)'
  ctx.fill()
  /* eyes: two sleepy lines that open into round lamps */
  for (const side of [-1, 1]) {
    const x = side * 4.2
    const tall = 3.6 * awake
    if (awake < 0.25) {
      ctx.beginPath()
      ctx.arc(x, -15.5, 2.6, 0.3, PI - 0.3)
      ctx.strokeStyle = '#1b1228'
      ctx.lineWidth = 1.4
      ctx.stroke()
      continue
    }
    ctx.beginPath()
    ctx.ellipse(x, -15, 3.6, tall, 0, 0, TAU)
    fill(eyes)
    ctx.beginPath()
    ctx.ellipse(x + lx * 1.3, -15 + ly * 1.3 * awake, 1.8, min(tall, 1.9), 0, 0, TAU)
    fill('#160d22')
  }
  /* snout and fangs */
  ctx.beginPath()
  ctx.ellipse(0, -11, 2, 1.3, 0, 0, TAU)
  fill('#2a1a33')
  ctx.beginPath()
  for (const x of [-2.6, 1]) {
    ctx.moveTo(x, -9)
    ctx.lineTo(x + 0.8, -6.4)
    ctx.lineTo(x + 1.6, -9)
  }
  fill('#fff')
}
