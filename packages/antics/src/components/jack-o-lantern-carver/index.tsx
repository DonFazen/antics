import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface JackOLanternCarverProps extends AnticProps {
  /** The element the pumpkin sits on. */
  children: ReactNode
  /** Pumpkin width in px. Default 120. */
  size?: number
  /** Where along the top edge it sits, 0 (left) to 1 (right). Default 0.5. */
  at?: number
  /** Start with a classic face already carved. Default true. */
  face?: boolean
  /** Pumpkin skin colour. */
  color?: string
  /** Candle light colour. */
  glow?: string
  className?: string
  style?: CSSProperties
}

interface Chip {
  x: number
  y: number
  vx: number
  vy: number
  age: number
}

// Everything below is drawn in "pumpkin units": the body is 100 wide and 80
// tall, centred on the origin, and scaled to `size` when drawn.
const MAX_POINTS = 720
const MAX_CHIPS = 24
const CUT = 7 // width of the knife
/** The starting face: two triangle eyes and a zigzag grin, as polylines. */
const FACE = [
  [-27, -7, -18, -20, -9, -7, -27, -7, -18, -12],
  [27, -7, 18, -20, 9, -7, 27, -7, 18, -12],
  [-29, 9, -19, 20, -9, 13, 0, 22, 9, 13, 19, 20, 29, 9],
]

let body: Path2D | undefined

/**
 * A pumpkin sits on top of whatever you wrap. Draw on it to carve; a candle
 * inside flickers through the cuts and spills its glow over the element.
 * Double-click for a fresh pumpkin.
 */
export function JackOLanternCarver({
  children,
  size = 120,
  at = 0.5,
  face = true,
  color = '#ef7d22',
  glow = '#ffc24b',
  className,
  style,
  ...schedule
}: JackOLanternCarverProps) {
  const enabled = useEnabled(schedule)
  const u = size / 100
  const top = Math.round(size * 1.35) // canvas reach above the element
  const side = Math.round(size * 0.5)
  const s = useRef({
    x: new Float32Array(MAX_POINTS),
    y: new Float32Array(MAX_POINTS),
    pen: new Uint8Array(MAX_POINTS), // 1 = this point starts a new cut
    n: 0,
    lift: true, // the next point starts a new cut
    carving: false,
    cuts: null as Path2D | null,
    halo: null as CanvasGradient | null,
    haloKey: '',
    chips: [] as Chip[],
    ready: false,
    at: -1e4, // time and place of the last press on the pumpkin
    lx: 0,
    ly: 0,
  }).current

  /** Pumpkin centre inside a canvas `w` wide. */
  const centreX = (w: number) => side + (w - side * 2) * at
  const centreY = top - 40 * u + 2

  /** Push the knife to (x, y) in pumpkin units. Returns true if it is on the pumpkin. */
  const cut = (x: number, y: number, chip: boolean) => {
    if ((x / 46) ** 2 + (y / 36) ** 2 > 1) {
      s.lift = true
      return false
    }
    const i = s.n
    if (!s.lift && Math.hypot(x - s.x[i - 1], y - s.y[i - 1]) < 1.6) return true
    if (i === MAX_POINTS) {
      // out of room: the oldest cuts heal over
      s.x.copyWithin(0, 90)
      s.y.copyWithin(0, 90)
      s.pen.copyWithin(0, 90)
      s.n -= 90
      s.pen[0] = 1
    }
    s.x[s.n] = x
    s.y[s.n] = y
    s.pen[s.n++] = s.lift ? 1 : 0
    s.lift = false
    s.cuts = null
    if (chip && s.chips.length < MAX_CHIPS) s.chips.push({ x, y, vx: rand(-45, 45), vy: rand(-90, -30), age: 0 })
    return true
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    const cx = centreX(w)
    ctx.clearRect(0, 0, w, h)
    if (w <= side * 2) return false
    if (!s.ready) {
      s.ready = true
      if (face) {
        for (const line of FACE) {
          s.lift = true
          for (let i = 0; i < line.length; i += 2) cut(line[i], line[i + 1], false)
        }
      }
      s.lift = true
    }

    if (reduced) s.chips.length = 0

    /* carve while the press that started on the pumpkin is held */
    if (!pointer.down) s.carving = false
    if (s.carving) cut((pointer.x - cx) / u, (pointer.y - centreY) / u, !reduced)

    if (!s.cuts) {
      const p = (s.cuts = new Path2D())
      for (let i = 0; i < s.n; i++) {
        if (s.pen[i]) p.moveTo(s.x[i], s.y[i])
        p.lineTo(s.x[i], s.y[i])
      }
    }
    if (!body) {
      // five overlapping ribs; stroking them all draws the grooves between
      body = new Path2D()
      for (const [x, rx, ry] of [
        [-30, 22, 36],
        [30, 22, 36],
        [-15, 22, 39],
        [15, 22, 39],
        [0, 21, 40],
      ]) {
        body.moveTo(x + rx, 0)
        body.ellipse(x, 0, rx, ry, 0, 0, TAU)
      }
    }

    // The candle: three sines out of step make an uneven flutter.
    const flame = reduced ? 0.92 : 0.8 + 0.1 * Math.sin(t * 11) + 0.06 * Math.sin(t * 27.3 + 1.3) + 0.04 * Math.sin(t * 53.1)
    const open = Math.min(1, s.n / 40) // how much light gets out

    ctx.save()
    ctx.translate(cx, centreY)
    ctx.scale(u, u)

    /* light thrown on the page around the pumpkin */
    ctx.fillStyle = glow
    const solid = ctx.fillStyle as string // the browser's parsed form, "#rrggbb" when opaque
    if (!s.halo || s.haloKey !== solid) {
      s.haloKey = solid
      s.halo = ctx.createRadialGradient(0, 4, 20, 0, 4, 95)
      s.halo.addColorStop(0, solid)
      s.halo.addColorStop(1, solid[0] === '#' ? solid + '00' : 'transparent')
    }
    ctx.globalAlpha = 0.26 * flame * open
    ctx.fillStyle = s.halo
    ctx.fillRect(-95, -91, 190, 190)

    /* contact shadow, stem, body */
    ctx.globalAlpha = 1
    ctx.fillStyle = 'rgba(0,0,0,.28)'
    ctx.beginPath()
    ctx.ellipse(0, 39, 44, 4, 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#6f8f3c'
    ctx.beginPath()
    ctx.moveTo(-6, -36)
    ctx.quadraticCurveTo(-5, -47, -9, -52)
    ctx.lineTo(0, -54)
    ctx.quadraticCurveTo(3, -45, 6, -36)
    ctx.fill()
    ctx.fillStyle = color
    ctx.fill(body)
    ctx.strokeStyle = 'rgba(96,36,0,.38)'
    ctx.lineWidth = 1.4
    ctx.stroke(body)
    ctx.fillStyle = 'rgba(255,255,255,.13)'
    ctx.beginPath()
    ctx.ellipse(-22, -20, 13, 7, -0.6, 0, TAU)
    ctx.fill()

    /* cuts: the thickness of the flesh, then candle light, then a hot core */
    ctx.save()
    ctx.clip(body)
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.strokeStyle = '#8a3c08'
    ctx.lineWidth = CUT + 2.6
    ctx.stroke(s.cuts)
    ctx.globalAlpha = flame
    ctx.shadowColor = ctx.strokeStyle = glow
    ctx.shadowBlur = (canvas.width / w) * 7 * u * flame
    ctx.lineWidth = CUT
    ctx.stroke(s.cuts)
    ctx.shadowBlur = 0
    ctx.globalAlpha = 0.6 * flame
    ctx.strokeStyle = '#fffbe2'
    ctx.lineWidth = CUT * 0.42
    ctx.stroke(s.cuts)
    ctx.restore()

    /* chips of pumpkin fly off the knife */
    ctx.fillStyle = color
    for (let i = s.chips.length - 1; i >= 0; i--) {
      const c = s.chips[i]
      c.age += dt
      c.vy += 420 * dt
      c.x += c.vx * dt
      c.y += c.vy * dt
      if (c.age > 0.55) {
        s.chips[i] = s.chips[s.chips.length - 1]
        s.chips.pop()
        continue
      }
      ctx.globalAlpha = 1 - c.age / 0.55
      ctx.fillRect(c.x - 1.2, c.y - 1.2, 2.4, 2.4)
    }
    ctx.restore()

    // An uncarved pumpkin has no flame to animate, so it can sleep.
    return !reduced && (s.n > 0 || s.chips.length > 0)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    /** Is this client point on the pumpkin? Optionally start carving there. */
    const on = (p: { clientX: number; clientY: number }, start: boolean) => {
      const c = ref.current
      if (!c) return false
      const r = c.getBoundingClientRect()
      const x = (p.clientX - r.left - centreX(r.width)) / u
      const y = (p.clientY - r.top - centreY) / u
      if (!start) return (x / 46) ** 2 + (y / 36) ** 2 <= 1
      s.lift = true
      return cut(x, y, true)
    }
    const press = (e: PointerEvent) => {
      if (isCovered(e, ref.current)) return
      if (e.button || !on(e, false)) return
      // Two presses on one spot; `dblclick` never comes on touch because the scroll guard cancels it.
      const twice = e.timeStamp - s.at < 400 && Math.hypot(e.clientX - s.lx, e.clientY - s.ly) < 14
      s.at = twice ? -1e4 : e.timeStamp
      s.lx = e.clientX
      s.ly = e.clientY
      if (twice) {
        s.n = 0
        s.cuts = null
        s.lift = true
      } else s.carving = on(e, true)
      wake()
    }
    // Keep carving from selecting text or scrolling the page.
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      if (p && on(p, false)) e.preventDefault()
    }
    window.addEventListener('pointerdown', press)
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('pointerdown', press)
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
    }
  }, [enabled, size, at])

  return (
    <AnticHost canvasRef={ref} bleed={[top, side, 0, side]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
