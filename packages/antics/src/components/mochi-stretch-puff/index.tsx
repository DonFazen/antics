import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface MochiStretchPuffProps extends AnticProps {
  /** The button the grill stands on. */
  children?: ReactNode
  /** Colour of the rice cake. Default `"#fff4df"`. */
  color?: string
  /** Colour of the toasted crust. Default `"#c9782c"`. */
  toast?: string
  /** Width of the rice cake in px. Default 96. */
  size?: number
  /** How far it stretches before the strand snaps, in px. Default 150. */
  stretch?: number
  /** Seconds of heat until the bubble pops. Default 1.8. */
  heat?: number
  /** Give it a little face. Default true. */
  face?: boolean
  /** Called when the bubble pops. */
  onPop?: () => void
  /** Called when a piece is pulled right off. */
  onSnap?: () => void
  className?: string
  style?: CSSProperties
}

const TOP = 196
const SIDE = 110
const BELOW = 12
const G = TOP - 9 // top of the grill
const { sin, abs, min, max, hypot, PI } = Math

/**
 * A rice cake toasting on a little grill. It puffs up while you hover and pops
 * with a cloud of steam. Pull it and it stretches into a gooey strand that thins,
 * then snaps back or comes right off in your hand.
 */
export function MochiStretchPuff({
  children,
  color = '#fff4df',
  toast = '#c9782c',
  size = 96,
  stretch = 150,
  heat = 1.8,
  face = true,
  onPop,
  onSnap,
  className,
  style,
  ...schedule
}: MochiStretchPuffProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    x: 0, y: 0, vx: 0, vy: 0, // end of the strand, relative to where it starts
    held: false,
    gx: 0, gy: 0,
    hot: 0, // 0 to 1, how close the bubble is to popping
    rest: 0, // seconds to cool down after a pop
    wob: 0, wv: 0, // the whole cake wobbling: + is flat and wide
    sway: 0, sv: 0, // the strand waving
    piece: null as null | { x: number; y: number; vx: number; vy: number; held: boolean },
    steam: [] as { x: number; y: number; vx: number; vy: number; r: number; life: number; bit: boolean }[],
    cx: 0,
  }).current
  const W = size / 2
  const H = size * 0.4

  const hit = (x: number, y: number) => {
    const p = s.piece
    if (p) return hypot(x - p.x, y - p.y) < 28
    return abs(x - s.cx) < W + 6 && y < G + 6 && y > G - H * (1.25 + s.hot * 0.9)
  }
  const grab = (x: number, y: number) => {
    if (!hit(x, y)) return false
    s.held = true
    if (s.piece) s.piece.held = true
    else {
      s.gx = x
      s.gy = y
      s.wv -= 2
    }
    return true
  }
  const puff = (x: number, y: number, n: number, bit = false) => {
    for (let i = 0; i < n; i++) s.steam.push({ x: x + rand(-14, 14), y: y + rand(-6, 6), vx: rand(-60, 60) * (bit ? 3 : 1), vy: bit ? rand(-260, -90) : rand(-120, -40), r: bit ? rand(2, 4.5) : rand(11, 24), life: rand(0.8, 1.6), bit })
    s.steam.splice(0, s.steam.length - 50)
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    const cx = (s.cx = w / 2)
    if (!pointer.down) {
      s.held = false
      if (s.piece) s.piece.held = false
    }
    const top = G - H
    let pull = hypot(s.x, s.y)
    const p = s.piece
    if (s.held && !p) {
      const tx = clamp(pointer.x, 18, w - 18) - s.gx
      const ty = clamp(pointer.y, 18, G) - s.gy
      const k = reduced ? 1 : min(1, dt * 28)
      s.vx = dt ? ((tx - s.x) * k) / dt : 0
      s.vy = dt ? ((ty - s.y) * k) / dt : 0
      s.x += (tx - s.x) * k
      s.y += (ty - s.y) * k
      pull = hypot(s.x, s.y)
      if (hypot(pointer.x - s.gx, pointer.y - s.gy) > stretch && pull > stretch * 0.75) {
        s.piece = { x: cx + s.x, y: top + s.y, vx: 0, vy: 0, held: true }
        s.x *= 0.45
        s.y *= 0.45
        s.vx = -s.x * 9
        s.vy = -s.y * 9
        s.sv = 260
        onSnap?.()
      }
    } else if (reduced) s.x = s.y = 0
    else {
      const was = pull
      s.vx += (-s.x * 210 - s.vx * 9) * dt
      s.vy += (-s.y * 210 - s.vy * 9) * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (s.y > 6) [s.y, s.vy] = [6, -s.vy * 0.4]
      pull = hypot(s.x, s.y)
      if (was > 14 && pull <= 14) {
        s.wv += 5 // it slaps back into the cake
        s.sv = 0
      }
    }
    if (p) {
      if (p.held) {
        const k = reduced ? 1 : min(1, dt * 30)
        const dx = clamp(pointer.x, 16, w - 16) - p.x
        const dy = clamp(pointer.y, 16, G - 10) - p.y
        p.x += dx * k
        p.y += dy * k
        p.vx = dt ? clamp((dx * k) / dt, -700, 700) : 0
        p.vy = dt ? clamp((dy * k) / dt, -700, 700) : 0
      } else {
        // sticky rice finds its way home
        p.vy += 1300 * dt
        p.vx += ((cx - p.x) * 40 - p.vx * 7) * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (reduced || p.y > top + 4) {
          if (reduced || abs(p.x - cx) < W + 8) {
            s.piece = null
            s.wv += reduced ? 0 : 7
          } else if (p.y > G - 12) {
            p.y = G - 12
            p.vy = -330
          }
        }
      }
    }

    // toasting: over the cake or over the button below it
    const warm = !s.held && !s.piece && pointer.inside && !s.rest && (hit(pointer.x, pointer.y) || (pointer.y > TOP && pointer.y < h - BELOW && pointer.x > SIDE && pointer.x < w - SIDE))
    if (reduced) s.hot = warm ? 0.85 : 0
    else {
      s.hot = clamp(s.hot + (warm ? dt / max(0.2, heat) : -dt * 1.2), 0, 1)
      s.rest = max(0, s.rest - dt)
      if (s.hot === 1) {
        s.hot = 0
        s.rest = 0.9
        s.wv += 8
        puff(cx, top - 30, 24)
        puff(cx, top - 26, 9, true)
        onPop?.()
      }
      s.wv += (-s.wob * 330 - s.wv * 7.5) * dt
      s.wob = clamp(s.wob + s.wv * dt, -0.35, 0.35)
      s.sv += (-s.sway * 700 - s.sv * 5) * dt
      s.sway += s.sv * dt
    }

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    grill(ctx, cx, t, reduced)

    // ---- one gooey outline: the cake, its bubble and the strand
    const less = s.piece ? 0.9 : 1
    const bw = W * less * (1 + s.wob * 0.35) * (1 - min(0.16, pull / 900))
    const bh = H * less * (1 - s.wob * 0.7) * (1 + min(0.25, pull / 400))
    const body = new Path2D()
    body.moveTo(cx - bw * 0.86, G)
    body.bezierCurveTo(cx - bw * 1.1, G, cx - bw * 1.08, G - bh * 0.85, cx - bw * 0.72, G - bh * 0.95)
    body.quadraticCurveTo(cx, G - bh * 1.12, cx + bw * 0.72, G - bh * 0.95)
    body.bezierCurveTo(cx + bw * 1.08, G - bh * 0.85, cx + bw * 1.1, G, cx + bw * 0.86, G)
    body.closePath()
    const b = s.hot ** 0.7 * size * 0.36
    const shake = reduced ? 0 : s.hot > 0.75 ? sin(t * 60) * 1.2 : 0
    if (b > 1) {
      const y = G - bh * 0.86
      body.moveTo(cx - b * 1.12, y)
      body.bezierCurveTo(cx - b * 1.35 + shake, y - b * 1.9, cx + b * 1.35 + shake, y - b * 1.9, cx + b * 1.12, y)
    }
    if (pull > 6) strand(body, cx, G - bh * 0.6, cx + s.x, top + s.y, pull, bw)
    blob(ctx, body, G - bh - b * 1.5, G)

    ctx.save()
    ctx.clip(body)
    // toasted patches, darker as it heats
    ctx.fillStyle = toast
    const spot = (x: number, y: number, rx: number, ry: number, o: number) => {
      ctx.globalAlpha = o
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
      ctx.fill()
      ctx.globalAlpha = o * 0.7
      ctx.beginPath()
      ctx.ellipse(x, y, rx * 0.65, ry * 0.6, 0, 0, TAU)
      ctx.fill()
    }
    if (pull < 14) spot(cx + shake, G - bh * 1.02 - b * 1.22, bw * 0.46, 5 + b * 0.16, 0.45 + s.hot * 0.4)
    spot(cx - bw * 0.72, G - bh * 0.95, bw * 0.24, 4, 0.5)
    spot(cx + bw * 0.74, G - bh * 0.92, bw * 0.2, 4, 0.5)
    ctx.globalAlpha = 0.5
    for (let i = -3; i <= 3; i++) ctx.fillRect(cx + i * bw * 0.27 - 2, G - 4, 4, 5)
    ctx.restore()
    if (face) smile(ctx, cx + clamp(s.x * 0.04, -6, 6), G - bh * 0.5, pull)

    if (s.piece) {
      const q = s.piece
      const c = new Path2D()
      const v = min(0.3, hypot(q.vx, q.vy) / 2200)
      c.ellipse(q.x, q.y, 17 * (1 + v), 15 * (1 - v), Math.atan2(q.vy, q.vx), 0, TAU)
      blob(ctx, c, q.y - 16, q.y + 16)
    }
    for (const m of s.steam) {
      m.life -= dt
      m.vy += (m.bit ? 700 : -20) * dt
      m.x += m.vx * dt
      m.y += m.vy * dt
      m.r += m.bit ? 0 : dt * 13
      ctx.globalAlpha = clamp(m.life, 0, 1) * (m.bit ? 1 : 0.2) * clamp(m.y / 40, 0, 1)
      ctx.fillStyle = m.bit ? toast : '#fff'
      ctx.beginPath()
      ctx.arc(m.x, m.y, m.r, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    s.steam = reduced ? [] : s.steam.filter((m) => m.life > 0 && m.y < h)
    return (
      !reduced &&
      (s.held || !!s.piece || warm || s.hot > 0 || s.rest > 0 || !!s.steam.length || pull > 0.4 || abs(s.vx) + abs(s.vy) > 3 || abs(s.wob) + abs(s.wv) * 0.1 > 0.004 || abs(s.sway) + abs(s.sv) * 0.05 > 0.2)
    )
  }

  /** Wide at the cake, thin as a thread in the middle, a lump at the end. */
  const strand = (path: Path2D, ax: number, ay: number, bx: number, by: number, pull: number, bw: number) => {
    const u = clamp(pull / stretch, 0, 1)
    const thin = 3 + 24 * (1 - u) ** 1.6
    const mx = (ax + bx) / 2 + s.sway * 0.12
    const my = (ay + by) / 2 + abs(bx - ax) * 0.16 + s.sway * 0.05
    const L: number[][] = []
    const R: number[][] = []
    for (let i = 0; i <= 18; i++) {
      const k = i / 18
      const j = 1 - k
      const x = j * j * ax + 2 * j * k * mx + k * k * bx
      const y = j * j * ay + 2 * j * k * my + k * k * by
      const tx = j * (mx - ax) + k * (bx - mx)
      const ty = j * (my - ay) + k * (by - my)
      const d = hypot(tx, ty) || 1
      const r = thin / 2 + bw * 0.62 * min(1, pull / 80) * j ** (3 + u * 5) + (13 - thin / 2) * k ** 9
      L.push([x + (ty / d) * r, y - (tx / d) * r])
      R.unshift([x - (ty / d) * r, y + (tx / d) * r])
    }
    // drawn the same way round as the rest, so the overlaps stay filled
    const all = L.concat(R)
    let area = 0
    all.forEach(([x, y], i) => {
      const [nx, ny] = all[(i + 1) % all.length]
      area += x * ny - nx * y
    })
    if (area < 0) all.reverse()
    all.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
    path.closePath()
    path.moveTo(bx + 15, by)
    path.ellipse(bx, by, 15, 14, 0, 0, TAU)
  }

  const blob = (ctx: CanvasRenderingContext2D, path: Path2D, y0: number, y1: number) => {
    ctx.strokeStyle = 'rgba(90,50,20,.75)'
    ctx.lineWidth = 3
    ctx.stroke(path)
    ctx.fillStyle = color
    ctx.fill(path)
    const g = ctx.createLinearGradient(0, y0, 0, y1)
    g.addColorStop(0, 'rgba(255,255,255,.75)')
    g.addColorStop(0.5, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(160,95,40,.42)')
    ctx.fillStyle = g
    ctx.fill(path)
  }

  const smile = (ctx: CanvasRenderingContext2D, x: number, y: number, pull: number) => {
    const wow = pull > 45 || !!s.piece
    ctx.fillStyle = 'rgba(255,110,110,.45)'
    for (const d of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(x + d * size * 0.24, y + 5, 6 + s.hot * 3, 3.6 + s.hot * 2, 0, 0, TAU)
      ctx.fill()
    }
    ctx.strokeStyle = ctx.fillStyle = '#3a2418'
    ctx.lineWidth = 2.2
    for (const d of [-1, 1]) {
      ctx.beginPath()
      if (s.hot > 0.35) {
        // eyes squeezed shut, holding its breath
        ctx.moveTo(x + d * size * 0.18, y - 4)
        ctx.lineTo(x + d * size * 0.12, y - 1)
        ctx.lineTo(x + d * size * 0.18, y + 2)
        ctx.stroke()
      } else {
        ctx.ellipse(x + d * size * 0.15, y - 1, 2.6, wow ? 4 : 3.2, 0, 0, TAU)
        ctx.fill()
      }
    }
    ctx.beginPath()
    if (wow) ctx.ellipse(x, y + 5, 3, 4, 0, 0, TAU)
    else ctx.arc(x, y + 2, 4, 0.3, PI - 0.3)
    if (wow) ctx.fill()
    else ctx.stroke()
  }

  const grill = (ctx: CanvasRenderingContext2D, cx: number, t: number, reduced: boolean) => {
    const w = W * 1.45
    const glow = 0.35 + s.hot * 0.6 + (reduced ? 0 : sin(t * 11) * 0.05 * s.hot)
    const g = ctx.createRadialGradient(cx, TOP - 1, 0, cx, TOP - 1, w)
    g.addColorStop(0, `rgba(255,120,30,${glow})`)
    g.addColorStop(1, 'rgba(255,70,0,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(cx, TOP - 2, w, 9 + s.hot * 7, 0, 0, TAU)
    ctx.fill()
    for (const [lw, c] of [[4.4, '#3d434f'], [1.6, '#aeb7c6']] as const) {
      ctx.strokeStyle = c
      ctx.lineWidth = lw
      ctx.beginPath()
      ctx.moveTo(cx - w, G + 2)
      ctx.lineTo(cx + w, G + 2)
      for (const d of [-1, 1]) {
        ctx.moveTo(cx + d * w * 0.86, G + 2)
        ctx.lineTo(cx + d * w * 0.94, TOP)
      }
      ctx.stroke()
    }
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // a press only belongs to the toy when it lands on it; everything else passes through
  const press = useRef(grab)
  press.current = grab
  useEffect(() => {
    const c = ref.current
    if (!c || !enabled) return
    const start = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'changedTouches' in e ? e.changedTouches[0] : e
      const r = c.getBoundingClientRect()
      if (('button' in e && e.button) || !press.current(p.clientX - r.left, p.clientY - r.top)) return
      e.preventDefault()
      wake()
    }
    window.addEventListener('mousedown', start)
    window.addEventListener('touchstart', start, { passive: false })
    return () => {
      window.removeEventListener('mousedown', start)
      window.removeEventListener('touchstart', start)
      c.style.pointerEvents = 'none'
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={{ width: 'fit-content', ...style }}>
      {children}
    </AnticHost>
  )
}
