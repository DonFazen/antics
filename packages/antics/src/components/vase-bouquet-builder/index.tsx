import { useEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface VaseBouquetBuilderProps extends AnticProps {
  /** Flowers in the vase. Raise it to add one, for example for each message sent. Default 3. */
  stems?: number
  /** Flowers it takes to finish the bouquet and tie the ribbon. Default 9. */
  full?: number
  /** Petal colours, used in turn. */
  colors?: string[]
  /** Colour of the vase. Default sea blue. */
  vaseColor?: string
  /** Colour of the ribbon. Default pink. */
  ribbonColor?: string
  /** Height of the vase in px. Default 130. */
  size?: number
  /** Called when the bouquet is finished. */
  onComplete?: () => void
  className?: string
  style?: CSSProperties
}

interface Flower {
  kind: number
  color: number
  /** Where it is: in the pail (its slot), in the vase, in the air or in the hand. */
  at: 'pail' | 'vase' | 'air' | 'hand'
  slot: number
  /** The cut end of the stem. */
  x: number
  y: number
  vx: number
  vy: number
  /** Lean of the stem, its speed, and the lean it settles at. */
  a: number
  va: number
  lean: number
  long: number
  /** Where along the mouth it stands, -1 to 1. */
  spot: number
  grow: number
}
interface Petal {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  r: number
  color: string
}

const { sin, cos, min, max, abs, exp, hypot, PI } = Math
const COLORS = ['#ff5c8a', '#ffb627', '#a26bf5', '#ff7a45', '#f7f2ff']
const MAX = 16
const PAILS = 4

/**
 * A vase, and a pail of cut flowers. Pick a flower and drop it in: it sways
 * into place among the others, and any of them can be pulled out again and
 * moved. When the vase is full a ribbon ties itself round and petals fly.
 */
export function VaseBouquetBuilder({
  stems = 3,
  full = 9,
  colors = COLORS,
  vaseColor = '#4aa8c9',
  ribbonColor = '#ff5c8a',
  size = 130,
  onComplete,
  className,
  style,
  ...schedule
}: VaseBouquetBuilderProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    list: [] as Flower[],
    petals: [] as Petal[],
    held: null as Flower | null,
    grip: 0,
    down: false,
    w: 0,
    h: 0,
    next: 0,
    want: 0,
    /** Ribbon: 0 untied, 1 tied. */
    bow: 0,
    done: false,
    /** Knock of the vase. */
    rock: 0,
    drock: 0,
  }).current
  const color = (i: number) => colors[i % colors.length] ?? COLORS[0]

  const vx = () => s.w * 0.7
  const mouth = () => s.h - size - 12
  const half = size * 0.21
  const pailX = () => max(size * 0.62, s.w * 0.27)

  /** Head of a flower. */
  const head = (f: Flower) => [f.x + sin(f.a) * f.long, f.y - cos(f.a) * f.long]
  const find = (x: number, y: number) => {
    let best: Flower | null = null
    let near = size * 0.2
    for (const f of s.list) {
      const [hx, hy] = head(f)
      const up = f.at === 'vase' ? 0.6 : 0.3 // only the part that shows
      const u = clamp(((x - f.x) * (hx - f.x) + (y - f.y) * (hy - f.y)) / (f.long * f.long), up, 1)
      const d = hypot(lerp(f.x, hx, u) - x, lerp(f.y, hy, u) - y) - (u > 0.85 ? size * 0.1 : 0)
      if (d < near) {
        near = d
        best = f
      }
    }
    return best
  }

  const make = (at: Flower['at'], slot: number): Flower => {
    const i = s.next++
    return { kind: i % 4, color: i, at, slot, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, lean: 0, long: size * rand(1.18, 1.42), spot: 0, grow: 0 }
  }
  const plant = (f: Flower, spot: number) => {
    f.at = 'vase'
    f.spot = clamp(spot, -0.85, 0.85)
    f.lean = f.spot * 0.78 + rand(-0.07, 0.07)
    f.va += rand(-2, 2)
    s.drock += rand(-0.7, 0.7)
    shed(f, 3)
  }
  const shed = (f: Flower, n: number, wild = 1) => {
    const [x, y] = head(f)
    for (let i = 0; i < n; i++) s.petals.push({ x, y, vx: rand(-60, 60) * wild, vy: rand(-90, 10) * wild, a: rand(0, TAU), r: size * rand(0.03, 0.055), color: color(f.color) })
    s.petals = s.petals.slice(-90)
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 60) return false
    s.w = w
    s.h = h
    const top = mouth()
    const cx = vx()
    const inVase = () => s.list.filter((f) => f.at === 'vase')
    while (s.want > 0) {
      s.want--
      const f = make('vase', 0)
      f.grow = 1
      f.x = cx
      f.y = h
      plant(f, [0, -0.7, 0.65, -0.35, 0.35, -0.85, 0.8][inVase().length % 7])
      s.list.push(f)
    }
    for (let i = 0; i < PAILS; i++) if (!s.list.some((f) => f.at === 'pail' && f.slot === i)) s.list.push(make('pail', i))
    // the oldest gives way when there is no more room
    const all = inVase()
    if (all.length > MAX - PAILS) s.list.splice(s.list.indexOf(all[0]), 1)

    const px = pointer.x
    const py = pointer.y
    if (pointer.down && !s.down) {
      const f = find(px, py)
      if (f) {
        s.held = f
        if (f.at === 'vase') s.drock += (px > cx ? 1 : -1) * 0.8
        f.at = 'hand'
        f.grow = 1
        // held where it was taken, but never by the bloom itself
        s.grip = clamp(((px - f.x) * sin(f.a) - (py - f.y) * cos(f.a)) / f.long, 0.25, 0.7)
        s.list.push(...s.list.splice(s.list.indexOf(f), 1))
      }
    } else if (!pointer.down && s.held) {
      const f = s.held
      s.held = null
      f.at = 'air'
      f.vx = clamp(pointer.vx, -700, 700)
      f.vy = clamp(pointer.vy, -700, 500)
      // anywhere near the vase will do
      if (abs(px - cx) < size * 0.62 && f.y > top - size * 1.1 && hypot(f.vx, f.vy) < 500) {
        f.vx = f.vy = 0
        plant(f, (px - cx) / (size * 0.5))
      }
    }
    s.down = pointer.down

    let busy = !!s.held
    s.drock += (-s.rock * 160 - s.drock * 7) * dt
    s.rock = reduced ? 0 : s.rock + s.drock * dt
    if (abs(s.rock) + abs(s.drock) > 0.004) busy = true

    for (let i = s.list.length - 1; i >= 0; i--) {
      const f = s.list[i]
      if (f.grow < 1) {
        f.grow = reduced ? 1 : min(1, f.grow + dt * 3)
        busy = true
      }
      let tx = f.x
      let ty = f.y
      let want = f.lean
      if (f.at === 'pail') {
        tx = pailX() + (f.slot - (PAILS - 1) / 2) * size * 0.13
        ty = h - 22
        want = (f.slot - (PAILS - 1) / 2) * 0.17
      } else if (f.at === 'vase') {
        // the stem crosses the mouth and rests on the far side of the bottom
        ty = h - size * 0.38
        tx = cx + f.spot * half * 0.9 - Math.tan(f.lean) * (ty - top) * 0.95 + s.rock * 40
        want = f.lean + s.rock
      } else if (f.at === 'hand') {
        want = clamp(-pointer.vx * 0.0009, -0.8, 0.8)
        tx = px - sin(f.a) * f.long * s.grip
        ty = py + cos(f.a) * f.long * s.grip
      }
      // a passing cursor brushes the blooms
      const [hx, hy] = head(f)
      if (!reduced && !s.held && f.at !== 'air' && hypot(px - hx, py - hy) < size * 0.17) f.va += clamp(pointer.vx, -700, 700) * dt * 0.12
      if (f.at === 'air') {
        busy = true
        f.vy += 1100 * dt
        f.x += f.vx * dt
        f.y += f.vy * dt
        f.a += clamp(f.vx * 0.004, -3, 3) * dt
        // thrown, and it drops through the mouth
        if (f.vy > 0 && abs(f.x - cx) < half * 1.7 && f.y > top - 6 && f.y < top + size * 0.5) plant(f, (f.x - cx) / half / 1.7)
        else if (f.y > h + f.long || reduced) s.list.splice(i, 1)
        continue
      }
      if (reduced) {
        f.a = want
        f.va = 0
      }
      f.va += ((want - f.a) * (f.at === 'hand' ? 210 : 95) - f.va * (f.at === 'hand' ? 15 : 5.4)) * dt
      f.a = clamp(f.a + f.va * dt, -1.5, 1.5)
      const k = f.at === 'hand' || reduced ? 1 : 1 - exp(-13 * dt)
      if (f.x === 0 || f.at === 'pail') {
        f.x = tx
        f.y = ty
      } else {
        f.x += (tx - f.x) * k
        f.y += (ty - f.y) * k
      }
      if (abs(f.va) > 0.012 || abs(want - f.a) > 0.004 || hypot(tx - f.x, ty - f.y) > 0.5) busy = true
    }

    /* finished? */
    const enough = inVase().length >= full
    if (enough && !s.done) {
      s.done = true
      for (const f of inVase()) shed(f, 7, 3.4)
      s.drock += 1.6
      onComplete?.()
    }
    if (!enough) s.done = false
    const bow = s.bow
    s.bow = reduced ? +s.done : clamp(s.bow + (s.done ? dt * 2.6 : -dt * 4), 0, 1)
    if (s.bow !== bow) busy = true

    /* ---- paint ---- */
    ctx.clearRect(0, 0, w, h)
    const paint = (f: Flower) => {
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.rotate(f.a)
      const g = f.grow * f.grow * (3 - 2 * f.grow)
      ctx.translate(0, (1 - g) * f.long * 0.6)
      flower(ctx, f.kind, color(f.color), f.long, size / 130)
      ctx.restore()
    }
    pail(ctx, pailX(), h - 10, size, false)
    for (const f of s.list) if (f.at === 'pail') paint(f)
    pail(ctx, pailX(), h - 10, size, true)
    ctx.save()
    ctx.translate(cx, h - 10)
    ctx.rotate(s.rock)
    vase(ctx, size, vaseColor, false)
    ctx.restore()
    for (const f of [...inVase()].sort((a, b) => abs(b.spot) - abs(a.spot))) paint(f)
    ctx.save()
    ctx.translate(cx, h - 10)
    ctx.rotate(s.rock)
    vase(ctx, size, vaseColor, true)
    if (s.bow > 0) ribbon(ctx, size, ribbonColor, s.bow)
    ctx.restore()
    for (const f of s.list) if (f.at === 'air' || f.at === 'hand') paint(f)
    for (let i = s.petals.length - 1; i >= 0; i--) {
      const p = s.petals[i]
      p.vx = p.vx * exp(-1.8 * dt) + sin(t * 3.4 + p.r * 9) * 90 * dt
      p.vy = p.vy * exp(-1.8 * dt) + 300 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.a += (2 + p.vx * 0.02) * dt
      const fade = clamp((h - p.y) / 30, 0, 1)
      if (!fade || reduced) {
        s.petals.splice(i, 1)
        continue
      }
      busy = true
      ctx.save()
      ctx.globalAlpha = fade
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a)
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.ellipse(0, 0, p.r * 1.5, p.r * 0.8, 0, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
    return reduced ? s.list.some((f) => f.at === 'air') : busy
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useGrab(ref, find, enabled)

  const before = useRef(0)
  useEffect(() => {
    if (stems > before.current) s.want += min(stems - before.current, MAX - PAILS)
    else {
      // taken away again: the last ones leave
      let n = 0
      s.list = s.list.filter((f) => f.at !== 'vase' || n++ < stems)
    }
    before.current = stems
    wake()
  }, [stems, enabled])

  return (
    <AnticHost canvasRef={ref} className={className} style={{ height: size * 2.55, overflow: 'hidden', ...style }}>
      {enabled && (
        <button
          type="button"
          aria-label="Add a flower to the vase"
          onClick={() => {
            s.want++
            wake()
          }}
          style={{ position: 'absolute', left: `calc(70% - ${size * 0.3}px)`, bottom: 8, width: size * 0.6, height: size, border: 0, borderRadius: 12, background: 'none', pointerEvents: 'none' }}
        />
      )}
    </AnticHost>
  )
}

/** A flower standing on its cut end: stem and leaves up y, bloom at the top. */
function flower(ctx: CanvasRenderingContext2D, kind: number, color: string, long: number, k: number) {
  ctx.strokeStyle = '#3f8f4a'
  ctx.lineWidth = 4 * k
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(5 * k, -long * 0.5, 0, -long)
  ctx.stroke()
  for (const [y, d] of [[0.74, 1], [0.64, -1]]) {
    ctx.save()
    ctx.translate(2 * k, -long * y)
    ctx.scale(d * k, k)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(10, -17, 27, -15)
    ctx.quadraticCurveTo(18, 1, 0, 0)
    ctx.fillStyle = d > 0 ? '#4a5' : '#383'
    ctx.fill()
    ctx.restore()
  }
  ctx.translate(0, -long)
  ctx.scale(k, k)
  const petals = (n: number, r: number, wide: number, len: number, turn: number, shade: string) => {
    for (let i = 0; i < n; i++) {
      ctx.save()
      ctx.rotate((i / n) * TAU + turn)
      ctx.beginPath()
      ctx.ellipse(0, -r, wide, len, 0, 0, TAU)
      ctx.fillStyle = color
      ctx.fill()
      ctx.fillStyle = shade
      ctx.fill()
      ctx.restore()
    }
  }
  if (kind === 0) {
    // daisy
    petals(12, 14, 4.6, 11, 0, 'rgba(40,0,60,.14)')
    petals(12, 14, 4.6, 11, 0.26, 'rgba(255,255,255,.2)')
    ctx.fillStyle = '#ffc93c'
    ctx.beginPath()
    ctx.arc(0, 0, 8, 0, TAU)
    ctx.fill()
  } else if (kind === 1) {
    // rose
    petals(6, 11, 11, 11, 0, 'rgba(60,0,30,.22)')
    petals(5, 7, 9, 9, 0.5, 'rgba(60,0,30,.06)')
    petals(1, 0, 9, 9, 0, 'rgba(255,255,255,.08)')
    ctx.strokeStyle = 'rgba(80,0,40,.42)'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    for (let i = 0; i < 26; i++) ctx.lineTo(cos(i * 0.52) * i * 0.4, sin(i * 0.52) * i * 0.36)
    ctx.stroke()
  } else if (kind === 2) {
    // tulip
    for (const [x, turn, shade] of [[-7, -0.24, 'rgba(60,0,60,.24)'], [7, 0.24, 'rgba(60,0,60,.16)'], [0, 0, 'rgba(255,255,255,.16)']] as const) {
      ctx.save()
      ctx.translate(x, 4)
      ctx.rotate(turn)
      ctx.beginPath()
      ctx.moveTo(0, 8)
      ctx.bezierCurveTo(-18, 2, -11, -20, 0, -31)
      ctx.bezierCurveTo(11, -20, 18, 2, 0, 8)
      ctx.fillStyle = color
      ctx.fill()
      ctx.fillStyle = shade
      ctx.fill()
      ctx.restore()
    }
  } else {
    // a round pom-pom bloom
    petals(16, 14, 4.5, 8, 0, 'rgba(60,0,60,.26)')
    petals(13, 9.500, 4.3, 7.5, 0.2, 'rgba(60,0,60,.1)')
    petals(9, 5, 4, 6, 0.1, 'rgba(255,255,255,.14)')
  }
}

/** The vase, standing on the origin: the back first, the front over the stems. */
function vase(ctx: CanvasRenderingContext2D, k: number, color: string, front: boolean) {
  const body = () => {
    ctx.beginPath()
    ctx.moveTo(-0.24 * k, -k)
    ctx.bezierCurveTo(-0.1 * k, -0.8 * k, -0.42 * k, -0.62 * k, -0.4 * k, -0.33 * k)
    ctx.bezierCurveTo(-0.39 * k, -0.12 * k, -0.28 * k, 0, -0.2 * k, 0)
    ctx.lineTo(0.2 * k, 0)
    ctx.bezierCurveTo(0.28 * k, 0, 0.39 * k, -0.12 * k, 0.4 * k, -0.33 * k)
    ctx.bezierCurveTo(0.42 * k, -0.62 * k, 0.1 * k, -0.8 * k, 0.24 * k, -k)
  }
  if (!front) {
    ctx.beginPath()
    ctx.ellipse(0, -k, 0.24 * k, 0.05 * k, 0, 0, TAU)
    ctx.fillStyle = color
    ctx.fill()
    ctx.fillStyle = 'rgba(0,10,40,.55)'
    ctx.fill()
    return
  }
  body()
  ctx.quadraticCurveTo(0, -0.91 * k, -0.24 * k, -k)
  ctx.fillStyle = color
  ctx.fill()
  const g = ctx.createLinearGradient(-0.4 * k, 0, 0.4 * k, 0)
  g.addColorStop(0, 'rgba(0,10,50,.45)')
  g.addColorStop(0.25, 'rgba(255,255,255,.42)')
  g.addColorStop(0.45, 'rgba(255,255,255,.05)')
  g.addColorStop(1, 'rgba(0,10,50,.55)')
  ctx.fillStyle = g
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,.7)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(0, -k, 0.24 * k, 0.05 * k, 0, 0.1, PI - 0.1)
  ctx.stroke()
}

/** A tin pail, back then front. */
function pail(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, front: boolean) {
  const r = size * 0.33
  const tall = size * 0.52
  ctx.save()
  ctx.translate(x, y)
  if (!front) {
    ctx.fillStyle = '#5b6470'
    ctx.beginPath()
    ctx.ellipse(0, -tall, r, r * 0.2, 0, 0, TAU)
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.moveTo(-r, -tall)
    ctx.lineTo(-r * 0.76, -3)
    ctx.quadraticCurveTo(0, r * 0.18, r * 0.76, -3)
    ctx.lineTo(r, -tall)
    ctx.quadraticCurveTo(0, -tall + r * 0.4, -r, -tall)
    const g = ctx.createLinearGradient(-r, 0, r, 0)
    g.addColorStop(0, '#6d7784')
    g.addColorStop(0.28, '#e9eef4')
    g.addColorStop(0.5, '#aab4c0')
    g.addColorStop(1, '#59626e')
    ctx.fillStyle = g
    ctx.fill()
  }
  ctx.restore()
}

/** The ribbon round the neck, `u` of the way tied. */
function ribbon(ctx: CanvasRenderingContext2D, k: number, color: string, u: number) {
  const pop = u < 1 ? sin(u * PI * 0.5) * (1 + sin(u * PI) * 0.35) : 1
  ctx.translate(0, -0.84 * k)
  ctx.strokeStyle = color
  ctx.lineWidth = 0.06 * k
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-0.185 * k, 0)
  ctx.quadraticCurveTo(0, 0.06 * k, 0.185 * k, 0)
  ctx.stroke()
  ctx.translate(0, 0.03 * k)
  ctx.scale(pop, pop)
  for (const d of [-1, 1]) {
    ctx.save()
    ctx.scale(d * k, k)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(0.06, 0.13, 0.2, 0.27)
    ctx.lineTo(0.1, 0.32)
    ctx.quadraticCurveTo(0.01, 0.16, 0, 0)
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(0.08, -0.2, 0.3, -0.17, 0.27, -0.02)
    ctx.bezierCurveTo(0.25, 0.1, 0.09, 0.08, 0, 0)
    ctx.fillStyle = color
    ctx.fill()
    ctx.fillStyle = d < 0 ? 'rgba(255,255,255,.2)' : 'rgba(60,0,40,.12)'
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(0, 0, 0.045 * k, 0, TAU)
  ctx.fill()
}

/** A press that lands on the toy is the toy's: no text selection and no scrolling. */
function useGrab(ref: RefObject<HTMLCanvasElement | null>, hit: (x: number, y: number) => unknown, enabled: boolean) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !enabled) return
    const root = document.documentElement
    const events = ['mousedown', 'mousemove', 'touchstart'] as const
    let shown = ''
    const on = (e: MouseEvent | TouchEvent) => {
      const p = 'touches' in e ? e.touches[0] : e
      const r = canvas.getBoundingClientRect()
      const over = latest.current(p.clientX - r.left, p.clientY - r.top) ? 'grab' : ''
      if (e.type === 'mousemove') {
        if (over !== shown) root.style.cursor = shown = over
      } else if (over && !isCovered(e, canvas)) e.preventDefault()
    }
    for (const type of events) addEventListener(type, on, { passive: false })
    return () => {
      for (const type of events) removeEventListener(type, on)
      if (shown) root.style.cursor = ''
    }
  }, [enabled, ref])
}
