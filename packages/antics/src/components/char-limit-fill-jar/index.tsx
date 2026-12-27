import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface CharLimitFillJarProps extends AnticProps {
  /** Your input or textarea. */
  children: ReactNode
  /** The character limit. The jar is full at this many. Default 80. */
  max?: number
  /** Width of the jar, in px. Default 104. */
  size?: number
  /** Colours of the letter beads. */
  colors?: string[]
  /** Colour of the lettering on the beads. */
  letterColor?: string
  /** Colour of the label. It turns to `warnColor` near the limit. */
  labelColor?: string
  /** Colour used close to the limit and beyond. */
  warnColor?: string
  className?: string
  style?: CSSProperties
}

interface Bead {
  ch: string
  x: number
  y: number
  ox: number
  oy: number
  a: number
  c: number
  /** In the jar, on its way in, or on its way out. */
  mode: 'in' | 'fly' | 'out'
  t: number
}

const CAP = 160
const TOP = 90
const SIDE = 40
const GAP = 22

/**
 * A character counter you can see: every letter you type drops into a glass
 * jar as a bead, and deleting plucks it back out. Near the limit the jar
 * rattles; past it, beads bounce off the heap. Pick the jar up and shake it.
 */
export function CharLimitFillJar({
  children,
  max = 80,
  size = 104,
  colors = ['#ff7a6b', '#ffc24d', '#59cf9b', '#5fb3ff', '#c593ff'],
  letterColor = '#1d2330',
  labelColor = '#ffffff',
  warnColor = '#ff6b5e',
  className,
  style,
  ...schedule
}: CharLimitFillJarProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const [length, setLength] = useState(0)
  const s = useRef({
    beads: [] as Bead[],
    text: '',
    // the jar: offset from its stand, tilt, and their speeds
    x: 0,
    y: 0,
    a: 0,
    vx: 0,
    vy: 0,
    va: 0,
    held: false,
    was: false,
    gx: 0,
    gy: 0,
    calm: 0,
    cursor: '',
    seeded: false,
  }).current

  const W = size
  const H = size * 1.3
  const per = Math.ceil(max / CAP)
  const r = clamp(Math.sqrt((0.6 * W * H) / (Math.PI * Math.min(max / per, CAP))), 3.5, W * 0.12)
  const tint = (n: number) => colors[n % colors.length] ?? '#fff'

  /** Compare the field with the beads and drop in or pluck out the difference. */
  const sync = () => {
    const field = host.current?.querySelector<HTMLInputElement>('input,textarea')
    if (!field) return
    const text = field.value
    setLength(text.length)
    const keep = [...text].filter((_, i) => i % per === 0)
    const extra = keep.length - Math.ceil(max / per)
    const want = keep.slice(0, Math.ceil(max / per))
    const pool = s.beads.filter((b) => b.mode !== 'out')
    const add: string[] = []
    for (const ch of want) {
      const i = pool.findIndex((b) => b.ch === ch)
      if (i >= 0) pool.splice(i, 1)
      else add.push(ch)
    }
    for (const b of pool) {
      b.mode = 'out'
      b.t = 0
      b.ox = b.x - rand(-1, 1)
      b.oy = b.y + 6
    }
    const start = !s.seeded
    s.seeded = true
    const bead = (ch: string, k: number): Bead => {
      const b: Bead = { ch, x: 0, y: 0, ox: 0, oy: 0, a: rand(-0.6, 0.6), c: (Math.random() * 20) | 0, mode: start ? 'in' : 'fly', t: -k * 0.04 }
      if (start) {
        const row = Math.max(1, Math.floor((W - 8) / (2.1 * r)))
        b.x = b.ox = -W / 2 + 4 + r + (k % row) * 2.1 * r + rand(-0.5, 0.5)
        b.y = b.oy = -r - 4 - Math.floor(k / row) * 1.9 * r
      }
      return b
    }
    add.forEach((ch, k) => s.beads.length < CAP + 40 && s.beads.push(bead(ch, k)))
    // no room: it hits the heap and bounces away
    if (!start && extra > 0 && text.length > s.text.length) {
      s.beads.push({ ...bead(text[text.length - 1], 0), mode: 'out', t: 0, x: rand(-10, 10), y: -H + 4, ox: rand(-5, 5), oy: -H + 9 })
      s.va += rand(-3, 3)
    }
    if (!start && text.length > s.text.length && text.length > max * 0.85) s.va += rand(1, 2.4) * (Math.random() < 0.5 ? -1 : 1)
    s.text = text
    s.calm = 0
    wake()
  }

  const inJar = (x: number, y: number, w: number, h: number) => {
    const jx = x - (w - SIDE - W / 2 + s.x)
    const jy = y - (h - 26 + s.y)
    return Math.abs(jx) < W / 2 + 6 && jy < 8 && jy > -H - 16
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const { beads } = s
    const hot = pointer.inside && inJar(pointer.x, pointer.y, w, h)
    const homeX = w - SIDE - W / 2
    const homeY = h - 26
    if (pointer.down && !s.was && hot) {
      s.held = true
      s.gx = pointer.x - s.x
      s.gy = pointer.y - s.y
    }
    s.was = pointer.down
    if (!pointer.down) s.held = false
    const want = s.held ? 'grabbing' : hot ? 'grab' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want

    const steps = 3
    const q = Math.max(dt, 0.004) / steps
    let most = 0
    const { cos, sin } = Math
    for (let n = 0; n < steps && !reduced; n++) {
      const tx = s.held ? clamp(pointer.x - s.gx, -90, SIDE) : 0
      const ty = s.held ? clamp(pointer.y - s.gy, -90, 6) : 0
      const px = s.x
      const py = s.y
      const [ovx, ovy] = [s.vx, s.vy]
      s.vx += ((tx - s.x) * (s.held ? 700 : 260) - s.vx * (s.held ? 34 : 22)) * q
      s.vy += ((ty - s.y) * (s.held ? 700 : 260) - s.vy * (s.held ? 34 : 22)) * q
      s.x += s.vx * q
      s.y += s.vy * q
      s.va += ((s.held ? clamp(s.vx / 900, -0.5, 0.5) : 0) * 260 - s.a * 260 - s.va * 13) * q
      s.a += s.va * q
      if (s.y > 0) s.y = Math.min(s.y, 2)
      // beads live in the jar's own frame, so they feel it speed up and lean
      const ax = -(s.vx - ovx) / q
      const ay = -(s.vy - ovy) / q + 1500
      const fx = clamp(ax * cos(s.a) + ay * sin(s.a), -5000, 5000)
      const fy = clamp(-ax * sin(s.a) + ay * cos(s.a), -5000, 5000)
      const half = W / 2 - 4 - r
      const round = W * 0.16
      for (const b of beads) {
        if (b.mode === 'fly') continue
        const vx = (b.x - b.ox) * 0.994
        const vy = (b.y - b.oy) * 0.994
        b.ox = b.x
        b.oy = b.y
        b.x += clamp(vx, -r, r) + (b.mode === 'in' ? fx : 0) * q * q
        b.y += clamp(vy, -r, r) + (b.mode === 'in' ? fy : 1000) * q * q
        b.a += (b.x - b.ox) / r / 1.6
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < beads.length; i++) {
          const p = beads[i]
          if (p.mode !== 'in') continue
          for (let j = i + 1; j < beads.length; j++) {
            const o = beads[j]
            if (o.mode !== 'in') continue
            const dx = o.x - p.x
            const dy = o.y - p.y
            const d2 = dx * dx + dy * dy
            if (d2 >= 4 * r * r) continue
            const d = Math.sqrt(d2) || 0.01
            const k = ((2 * r - d) / d) * 0.46
            p.x -= dx * k
            p.y -= dy * k
            o.x += dx * k
            o.y += dy * k
          }
          // glass sides, rounded bottom corners, and a lid of air at the neck
          p.x = clamp(p.x, -half, half)
          p.y = clamp(p.y, -H + r, -4 - r)
          const cx = Math.abs(p.x) - (half + r - round)
          const cy = p.y + 4 + round
          if (cx > 0 && cy > 0) {
            const d = Math.hypot(cx, cy)
            const room = round - r
            if (d > room && room > 0) {
              p.x -= Math.sign(p.x) * (cx - (cx / d) * room)
              p.y -= cy - (cy / d) * room
            }
          }
        }
      }
      for (const b of beads) if (b.mode === 'in') most = Math.max(most, Math.hypot(b.x - b.ox, b.y - b.oy) / q)
      most = Math.max(most, Math.hypot(s.x - px, s.y - py) / q, Math.abs(s.va) * 20)
    }
    for (let i = beads.length - 1; i >= 0; i--) {
      const b = beads[i]
      if (b.mode === 'in') continue
      b.t += Math.max(dt, 0.004)
      if (b.mode === 'fly' && (b.t >= 0.42 || reduced)) {
        b.mode = 'in'
        b.x = rand(-W * 0.2, W * 0.2)
        b.y = -H + r + 2
        b.ox = b.x
        b.oy = b.y - (reduced ? 0 : 2.5)
        if (reduced) {
          // no falling: set it on top of the heap
          const level = beads.filter((o) => o.mode === 'in').length - 1
          const row = Math.max(1, Math.floor((W - 8) / (2.1 * r)))
          b.x = -W / 2 + 4 + r + (level % row) * 2.1 * r
          b.y = -r - 4 - Math.floor(level / row) * 1.9 * r
        }
      } else if (b.mode === 'out' && (b.t > 0.9 || reduced)) beads.splice(i, 1)
    }

    const paint = (b: Bead, scale = 1, alpha = 1) => {
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a)
      ctx.scale(scale, scale)
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, TAU)
      ctx.fillStyle = tint(b.c)
      ctx.fill()
      ctx.strokeStyle = 'rgba(0,0,0,.28)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,.4)'
      ctx.beginPath()
      ctx.arc(-r * 0.35, -r * 0.4, r * 0.3, 0, TAU)
      ctx.fill()
      ctx.fillStyle = letterColor
      ctx.font = `800 ${r * 1.45}px system-ui,sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(b.ch, 0, r * 0.08)
      ctx.restore()
    }

    ctx.save()
    ctx.translate(homeX + s.x, homeY + s.y)
    // shadow stays on the table
    ctx.fillStyle = `rgba(0,0,0,${0.35 * clamp(1 + s.y / 120, 0.2, 1)})`
    ctx.beginPath()
    ctx.ellipse(0, 3 - s.y, W * 0.52, 6, 0, 0, TAU)
    ctx.fill()
    ctx.rotate(s.a)
    const body = () => {
      ctx.beginPath()
      ctx.roundRect(-W / 2, -H, W, H, [W * 0.13, W * 0.13, W * 0.2, W * 0.2])
    }
    body()
    ctx.fillStyle = 'rgba(160,190,230,.13)'
    ctx.fill()
    for (const b of beads) if (b.mode === 'in') paint(b)
    for (const b of beads) if (b.mode === 'out') paint(b, 1, clamp((0.9 - b.t) * 3, 0, 1))
    // glass over the beads: edge, a tall highlight, and the threaded neck
    body()
    const g = ctx.createLinearGradient(-W / 2, 0, W / 2, 0)
    g.addColorStop(0, 'rgba(255,255,255,.4)')
    g.addColorStop(0.09, 'rgba(255,255,255,.05)')
    g.addColorStop(0.86, 'rgba(255,255,255,.02)')
    g.addColorStop(1, 'rgba(255,255,255,.28)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.strokeStyle = 'rgba(190,210,240,.75)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,.5)'
    ctx.beginPath()
    ctx.roundRect(-W / 2 + 9, -H * 0.86, 5, H * 0.5, 3)
    ctx.fill()
    ctx.fillStyle = 'rgba(205,222,246,.35)'
    ctx.beginPath()
    ctx.roundRect(-W * 0.44, -H - 11, W * 0.88, 12, 5)
    ctx.fill()
    ctx.stroke()
    // paper label
    const near = clamp((length / max - 0.8) * 5, 0, 1)
    ctx.fillStyle = near ? warnColor : labelColor
    ctx.beginPath()
    ctx.roundRect(-W * 0.33, -H * 0.3, W * 0.66, 22, 4)
    ctx.fill()
    ctx.fillStyle = '#1b2030'
    ctx.font = '700 12px system-ui,sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(length > max ? `${length - max} over` : `${length} / ${max}`, 0, -H * 0.3 + 11.5)
    ctx.restore()

    // beads hopping from the field into the neck
    for (const b of beads) {
      if (b.mode !== 'fly' || b.t < 0) continue
      const u = b.t / 0.42
      const x0 = homeX - W / 2 - GAP - 24
      b.x = lerp(x0, homeX + s.x, u)
      b.y = lerp(homeY - H * 0.5, homeY + s.y - H - 6, u) - Math.sin(u * Math.PI) * 60
      b.a = (1 - u) * -5
      paint(b, lerp(0.5, 1, Math.min(1, u * 3)))
    }
    if (reduced) return false
    s.calm = most > 9 || s.held || beads.some((b) => b.mode !== 'in') ? 0 : s.calm + Math.max(dt, 0.004)
    if (s.calm < 0.35) return
    // freeze the heap, so it does not creep when it wakes
    for (const b of beads) {
      b.ox = b.x
      b.oy = b.y
    }
    return false
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // also catches a value that was set from code
  useEffect(() => {
    if (enabled) sync()
  })
  // a different jar: pour everything in again
  useEffect(() => {
    s.beads = []
    s.seeded = false
    if (enabled) sync()
  }, [enabled, max, size])

  useEffect(() => {
    const el = host.current
    if (!enabled || !el) return
    const guard = (e: MouseEvent | TouchEvent) => {
      const p = 'touches' in e ? e.touches[0] : e
      const b = ref.current!.getBoundingClientRect()
      if (inJar(p.clientX - b.left, p.clientY - b.top, b.width, b.height)) e.preventDefault()
    }
    el.addEventListener('mousedown', guard)
    el.addEventListener('touchstart', guard, { passive: false })
    return () => {
      el.removeEventListener('mousedown', guard)
      el.removeEventListener('touchstart', guard)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
    }
  }, [enabled, size])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[TOP, SIDE, 26, SIDE]} className={className} style={{ display: 'flex', alignItems: 'flex-end', gap: GAP, ...style }}>
      <div style={{ flex: 1, minWidth: 0 }} onInput={sync}>
        {children}
      </div>
      <div style={{ width: size, height: size * 1.3, flex: 'none', touchAction: enabled ? 'none' : undefined }}>
        <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
          {length} of {max} characters
        </span>
      </div>
    </AnticHost>
  )
}
