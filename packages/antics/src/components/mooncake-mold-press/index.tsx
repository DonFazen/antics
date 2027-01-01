import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface MooncakeMoldPressProps extends AnticProps {
  /** The card or button the board sits above. */
  children?: ReactNode
  /** Letter, word or symbol stamped on the cake. Default `"福"`. */
  glyph?: string
  /** Colour of the baked crust. Default `"#d98b3a"`. */
  crust?: string
  /** Colour of the filling. Default `"#6e3b22"`. */
  filling?: string
  /** Colour of the yolk. Default `"#ff9d1c"`. */
  yolk?: string
  /** Width of the cake in px. Default 132. */
  size?: number
  /** Called when the mold lifts off a new cake. */
  onStamp?: () => void
  /** Called with the number of slices left after a bite. */
  onBite?: (left: number) => void
  className?: string
  style?: CSSProperties
}

interface Pt {
  x: number
  y: number
  cut: boolean // the edge that starts here is a cut face
}
interface Piece {
  p: Pt[]
  dx: number; dy: number; tx: number; ty: number // where it is, where it is sliding to
  gone: number
}

const TOP = 226
const SIDE = 44
const BELOW = 10
const { sin, cos, abs, min, max, hypot, PI } = Math

/**
 * Press a carved wooden mold down on a ball of dough and lift it off a patterned mooncake
 * with your own glyph on top. Drag across the cake to slice it, as often as you like,
 * and tap the slices to eat them. Then there is fresh dough.
 */
export function MooncakeMoldPress({
  children,
  glyph = '福',
  crust = '#d98b3a',
  filling = '#6e3b22',
  yolk = '#ff9d1c',
  size = 132,
  onStamp,
  onBite,
  className,
  style,
  ...schedule
}: MooncakeMoldPressProps) {
  const enabled = useEnabled(schedule)
  const R = size / 2
  const s = useRef({
    phase: 'dough' as 'dough' | 'press' | 'cake',
    dough: 0, // a new ball rolls in, 0 to 1
    down: 0, // how far the mold is down
    side: 1, // mold waiting at the side
    pop: 0, pv: 0, // the cake springs a little when freed
    pieces: [] as Piece[],
    held: false,
    keyed: 0, // pressing with the keyboard, seconds left
    sx: 0, sy: 0, lx: 0, ly: 0,
    cutting: false,
    flash: 0, fx: 0, fy: 0, fa: 0,
    cx: 0,
    bits: [] as { x: number; y: number; vx: number; vy: number; r: number; life: number; c: string }[],
  }).current
  const cy = 112

  const edge = (a: number) => R * (0.95 + 0.05 * abs(cos(a * 6)))
  const bits = (x: number, y: number, n: number, v: number, c: string[]) => {
    for (let i = 0; i < n && s.bits.length < 100; i++) {
      const a = rand(0, TAU)
      const k = rand(0.2, 1) * v
      s.bits.push({ x, y, vx: cos(a) * k, vy: sin(a) * k - v * 0.25, r: rand(1.4, 4.4), life: rand(0.4, 1), c: c[i % c.length] })
    }
  }
  const over = (q: Piece, x: number, y: number) => {
    // point in polygon
    let odd = false
    q.p.forEach((a, i) => {
      const b = q.p[(i + 1) % q.p.length]
      const px = x - s.cx - q.dx
      const py = y - cy - q.dy
      if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) odd = !odd
    })
    return odd
  }
  const hit = (x: number, y: number) => hypot(x - s.cx, y - cy) < R + 24 || (s.phase === 'dough' && hypot(x - s.cx - 118, y - cy) < R)
  const grab = (x: number, y: number) => {
    if (!hit(x, y)) return false
    s.held = true
    s.sx = s.lx = x
    s.sy = s.ly = y
    s.cutting = false
    if (s.phase === 'dough' && s.dough > 0.7) s.phase = 'press'
    return true
  }

  /** Cut every slice that the line through (x, y) at angle a crosses. */
  const slice = (x: number, y: number, a: number) => {
    const nx = -sin(a)
    const ny = cos(a)
    const next: Piece[] = []
    for (const q of s.pieces) {
      const far = (p: Pt) => (p.x + q.dx + s.cx - x) * nx + (p.y + q.dy + cy - y) * ny
      const both: Pt[][] = [[], []]
      q.p.forEach((p, i) => {
        const n = q.p[(i + 1) % q.p.length]
        const d = far(p)
        const e = far(n)
        const k = d >= 0 ? 0 : 1
        both[k].push(p)
        if (d >= 0 === e >= 0) return
        const u = d / (d - e)
        const m = { x: p.x + (n.x - p.x) * u, y: p.y + (n.y - p.y) * u }
        both[k].push({ ...m, cut: true })
        both[1 - k].push({ ...m, cut: p.cut })
      })
      if (both[0].length < 3 || both[1].length < 3 || q.gone || s.pieces.length + next.length > 14) next.push(q)
      else both.forEach((p, k) => next.push({ p, dx: q.dx, dy: q.dy, tx: q.tx + nx * (k ? -15 : 15), ty: q.ty + ny * (k ? -15 : 15), gone: 0 }))
    }
    if (next.length === s.pieces.length) return
    s.pieces = next
    ;[s.flash, s.fx, s.fy, s.fa] = [1, x, y, a]
    bits(x, y, 14, 150, [crust, filling, yolk])
  }
  const bite = (q: Piece) => {
    q.gone = 0.001
    bits(s.cx + q.dx, cy + q.dy, 16, 190, [crust, filling, yolk])
    onBite?.(s.pieces.filter((o) => !o.gone).length)
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    const cx = (s.cx = w / 2)
    const ease = (k: number) => (reduced ? 1 : min(1, dt * k))
    s.keyed = max(0, s.keyed - (reduced ? 1 : dt))
    if (!pointer.down && s.held) {
      s.held = false
      if (s.phase === 'cake' && !s.cutting && hypot(s.lx - s.sx, s.ly - s.sy) < 8) {
        const q = s.pieces.find((o) => !o.gone && over(o, s.lx, s.ly))
        if (q && s.pieces.length > 1) bite(q)
        else if (q) s.pv += 3 // a whole cake just wobbles: slice it first
      }
      s.cutting = false
    }
    if (s.held && s.phase === 'cake') {
      s.lx = pointer.x
      s.ly = pointer.y
      const long = hypot(s.lx - s.sx, s.ly - s.sy)
      const mx = (s.lx + s.sx) / 2 - cx
      const my = (s.ly + s.sy) / 2 - cy
      if (long > R * 1.15 && hypot(mx, my) < R * 0.9) {
        slice(s.sx, s.sy, Math.atan2(s.ly - s.sy, s.lx - s.sx))
        s.cutting = true
        s.sx = s.lx
        s.sy = s.ly
      }
    }

    // ---- the mold: over to the dough, down, and off again
    const want = s.phase === 'press'
    s.side += ((want ? 0 : 1) - s.side) * ease(want ? 22 : 9)
    if (want) {
      if (s.side < 0.12) s.down = reduced ? 1 : min(1, s.down + dt * 5)
      if (s.down === 1 && !s.held && !s.keyed) {
        s.phase = 'cake'
        s.pieces = [{ p: Array.from({ length: 72 }, (_, i) => ({ x: cos((i / 72) * TAU) * edge((i / 72) * TAU), y: sin((i / 72) * TAU) * edge((i / 72) * TAU), cut: false })), dx: 0, dy: 0, tx: 0, ty: 0, gone: 0 }]
        s.pv = 5
        bits(cx, cy, 26, 260, ['#fff', '#ffe9c4'])
        onStamp?.()
      }
    } else s.down = reduced ? 0 : max(0, s.down - dt * 7)
    s.pv += (-s.pop * 420 - s.pv * 12) * dt
    s.pop = reduced ? 0 : s.pop + s.pv * dt
    let sliding = false
    for (const q of s.pieces) {
      q.dx += (q.tx - q.dx) * ease(13)
      q.dy += (q.ty - q.dy) * ease(13)
      if (abs(q.tx - q.dx) + abs(q.ty - q.dy) > 0.2) sliding = true
      if (q.gone) q.gone = reduced ? 1 : min(1, q.gone + dt * 5)
    }
    s.pieces = s.pieces.filter((q) => q.gone < 1)
    if (s.phase === 'cake' && !s.pieces.length) {
      s.phase = 'dough'
      s.dough = 0
    }
    if (s.phase === 'dough' && s.dough < 1) s.dough = reduced ? 1 : min(1, s.dough + dt * 2.2)
    s.flash = max(0, s.flash - (reduced ? 1 : dt * 4))

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    if (s.phase === 'cake') canvas.style.cursor = 'crosshair'
    // ---- picture
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    board(ctx, cx)
    if (s.phase !== 'cake') {
      // dough, rolling in from the left and squashing under the mold
      const k = 1 - (1 - s.dough) ** 3
      const r = R * (0.62 + s.down * 0.32)
      const x = cx - (1 - k) * 150
      ctx.globalAlpha = clamp(s.dough * 3, 0, 1)
      ctx.beginPath()
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * TAU
        const q = r * (1 + sin(a * 3 + (1 - k) * 6) * 0.025 + sin(a * 5 - (1 - k) * 6) * 0.015)
        ctx.lineTo(x + cos(a) * q, cy + sin(a) * q)
      }
      ctx.fillStyle = '#f3d6a2'
      ctx.fill()
      const g = ctx.createRadialGradient(x - r * 0.35, cy - r * 0.4, 0, x, cy, r * 1.05)
      g.addColorStop(0, 'rgba(255,255,255,.75)')
      g.addColorStop(0.5, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(140,75,20,.5)')
      ctx.fillStyle = g
      ctx.fill()
      ctx.globalAlpha = 1
    } else for (const q of s.pieces) cake(ctx, q)

    if (s.flash) {
      ctx.save()
      ctx.translate(s.fx, s.fy)
      ctx.rotate(s.fa)
      ctx.globalAlpha = s.flash
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.moveTo(-R * 0.3, 0)
      ctx.quadraticCurveTo(R, -5 * s.flash, R * 2.4, 0)
      ctx.quadraticCurveTo(R, 5 * s.flash, -R * 0.3, 0)
      ctx.fill()
      ctx.restore()
    } else if (s.held && s.phase === 'cake') {
      ctx.strokeStyle = 'rgba(255,255,255,.9)'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(s.sx, s.sy)
      ctx.lineTo(s.lx, s.ly)
      ctx.stroke()
    }
    mold(ctx, cx, w)
    for (const b of s.bits) {
      b.life -= dt
      b.vy += 380 * dt
      b.vx *= 1 - 2 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      ctx.globalAlpha = clamp(b.life * 3, 0, 1)
      ctx.fillStyle = b.c
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.r, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    s.bits = reduced ? [] : s.bits.filter((b) => b.life > 0)
    return (
      !reduced &&
      (s.held || want || sliding || s.down > 0 || abs(s.side - 1) > 0.002 || s.dough < 1 || !!s.flash || !!s.bits.length || abs(s.pop) + abs(s.pv) * 0.05 > 0.002 || s.pieces.some((q) => q.gone > 0))
    )
  }

  const board = (ctx: CanvasRenderingContext2D, cx: number) => {
    const r = min(104, R + 32)
    ctx.fillStyle = '#8e5a30'
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, TAU)
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(50,20,0,.18)'
    for (let i = -7; i < 8; i++) {
      ctx.beginPath()
      ctx.moveTo(cx - r, cy + i * 15)
      ctx.quadraticCurveTo(cx, cy + i * 15 - 9, cx + r, cy + i * 15)
      ctx.stroke()
    }
    ctx.restore()
  }

  const cake = (ctx: CanvasRenderingContext2D, q: Piece) => {
    const outline = (k = 1, dy = 0) => {
      ctx.beginPath()
      for (const p of q.p) ctx.lineTo(p.x * k, p.y * k + dy)
      ctx.closePath()
    }
    ctx.save()
    ctx.translate(s.cx + q.dx, cy + q.dy)
    const z = (1 + s.pop) * (1 - q.gone * 0.75)
    ctx.scale(z, z)
    ctx.globalAlpha = 1 - q.gone
    outline(1, 9)
    ctx.fillStyle = 'rgba(40,15,0,.4)'
    ctx.fill()
    // the baked side, seen below the edge
    outline(1, 5)
    ctx.fillStyle = crust
    ctx.fill()
    ctx.fillStyle = 'rgba(70,25,0,.5)'
    ctx.fill()
    // cut faces open outwards and show what is inside
    q.p.forEach((a, i) => {
      if (!a.cut) return
      const b = q.p[(i + 1) % q.p.length]
      const len = hypot(b.x - a.x, b.y - a.y)
      if (len < 3) return
      const ux = (b.x - a.x) / len
      const uy = (b.y - a.y) / len
      const D = 17 // depth of the face
      ctx.save()
      // x runs along the cut, y straight out of the slice
      ctx.transform(ux, uy, uy, -ux, a.x, a.y)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(3, D - 4)
      ctx.lineTo(9, D)
      ctx.lineTo(len - 9, D)
      ctx.lineTo(len - 3, D - 4)
      ctx.lineTo(len, 0)
      ctx.closePath()
      ctx.fillStyle = crust
      ctx.fill()
      ctx.save()
      ctx.clip()
      ctx.fillStyle = filling
      ctx.beginPath()
      ctx.roundRect(4, -4, len - 8, D + 1, 5)
      ctx.fill()
      // the yolk sits in the middle of the whole cake
      const along = -(a.x * ux + a.y * uy)
      const off = abs(a.x * uy - a.y * ux)
      const Y = R * 0.4
      if (off < Y) {
        const half = Math.sqrt(Y * Y - off * off)
        ctx.fillStyle = yolk
        ctx.beginPath()
        ctx.ellipse(along, D * 0.44, half, D * 0.42 * min(1, half / 14), 0, 0, TAU)
        ctx.fill()
      }
      ctx.restore()
      ctx.restore()
    })
    outline()
    ctx.fillStyle = crust
    ctx.fill()
    ctx.clip()
    const g = ctx.createRadialGradient(-R * 0.35, -R * 0.45, 0, 0, 0, R * 1.05)
    g.addColorStop(0, 'rgba(255,240,190,.6)')
    g.addColorStop(0.55, 'rgba(255,220,150,.06)')
    g.addColorStop(1, 'rgba(90,30,0,.6)')
    ctx.fillStyle = g
    ctx.fillRect(-R, -R, size, size)
    // the pattern, pressed in: dark on one side, light on the other
    for (const [d, c] of [[1.3, 'rgba(80,30,0,.6)'], [-0.5, 'rgba(255,232,170,.95)']] as const) {
      ctx.save()
      ctx.translate(d, d)
      relief(ctx, c)
      ctx.restore()
    }
    ctx.restore()
  }

  /** Petal border, ring and glyph: shared by the cake and the carved mold. */
  const relief = (ctx: CanvasRenderingContext2D, c: string) => {
    ctx.strokeStyle = ctx.fillStyle = c
    ctx.lineWidth = R * 0.035
    for (let i = 0; i < 12; i++) {
      ctx.save()
      ctx.rotate((i * TAU) / 12)
      ctx.beginPath()
      ctx.ellipse(0, -R * 0.78, R * 0.13, R * 0.11, 0, PI, TAU)
      ctx.moveTo(0, -R * 0.72)
      ctx.lineTo(0, -R * 0.78)
      ctx.stroke()
      ctx.restore()
    }
    ctx.beginPath()
    ctx.arc(0, 0, R * 0.64, 0, TAU)
    ctx.moveTo(R * 0.57, 0)
    ctx.arc(0, 0, R * 0.57, 0, TAU)
    ctx.stroke()
    ctx.font = `800 ${R * 0.72}px Georgia,"Songti SC","Noto Serif SC",serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(glyph, 0, R * 0.03, R * 0.98)
  }

  const mold = (ctx: CanvasRenderingContext2D, cx: number, w: number) => {
    // waiting beside the board it is higher up, so it looks bigger and throws a longer shadow
    const lift = max(s.side, 1 - s.down)
    const k = clamp((w - 300) / 220, 0.55, 1) // waiting, it is smaller where space is short
    const x = cx + s.side * min(118 + R * 0.6, w / 2 - 28 - R * 1.1 * k)
    const y = cy + s.side * 14
    const z = 1.02 + lift * (k * 1.09 - 1.02)
    ctx.save()
    ctx.globalAlpha = 0.3
    ctx.fillStyle = '#1a0a00'
    ctx.beginPath()
    ctx.arc(x + 4 + lift * 12, y + 6 + lift * 16, R * 1.1 * z, 0, TAU)
    ctx.fill()
    ctx.restore()
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(z, z)
    ctx.rotate(-0.5 + s.side * 0.35)
    const wood = (y0: number, y1: number) => {
      ctx.fillStyle = '#b8763a'
      ctx.fill()
      const g = ctx.createLinearGradient(-R, y0, R, y1)
      g.addColorStop(0, 'rgba(255,235,195,.5)')
      g.addColorStop(0.5, 'rgba(255,235,195,0)')
      g.addColorStop(1, 'rgba(60,20,0,.55)')
      ctx.fillStyle = g
      ctx.fill()
      }
    // handle, then the round head
    ctx.beginPath()
    ctx.moveTo(-15, -R)
    ctx.bezierCurveTo(-10, -R - 18, -13, -R - 34, -12, -R - 44)
    ctx.quadraticCurveTo(0, -R - 56, 12, -R - 44)
    ctx.bezierCurveTo(13, -R - 34, 10, -R - 18, 15, -R)
    ctx.closePath()
    wood(-R - 40, -R)
    ctx.beginPath()
    ctx.arc(0, 0, R * 1.12, 0, TAU)
    wood(-R, R)
    ctx.rotate(0.5 - s.side * 0.35)
    ctx.scale(0.92, 0.92)
    ctx.save()
    ctx.translate(-1.2, -1.2)
    relief(ctx, 'rgba(60,20,0,.6)')
    ctx.restore()
    relief(ctx, 'rgba(255,220,165,.3)')
    ctx.restore()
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

  /** Keyboard: stamp, cut across, cut again, then eat what is left. */
  const step = () => {
    if (s.phase === 'dough') {
      s.phase = 'press'
      s.keyed = 0.55
    } else if (s.phase === 'cake') {
      const n = s.pieces.length
      if (n < 4) slice(s.cx, cy, n < 2 ? -0.5 : 1.1)
      else {
        const q = s.pieces.find((o) => !o.gone)
        if (q) bite(q)
      }
    }
    wake()
  }

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {enabled && (
        <button
          type="button"
          aria-label="Mooncake: stamp, slice, then eat"
          onClick={step}
          style={{ position: 'absolute', left: `calc(50% - ${R}px)`, top: cy - TOP - R, width: size, height: size, borderRadius: R, border: 0, padding: 0, background: 'none', pointerEvents: 'none' }}
        />
      )}
      {children}
    </AnticHost>
  )
}
