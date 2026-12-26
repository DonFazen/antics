import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface StickyGumButtonProps extends AnticProps {
  /** Your real button. It keeps its own click, focus and keyboard behaviour. */
  children: ReactNode
  /** Gum colour. */
  color?: string
  /** Strands per press, 1 to 8. Default 5. */
  strands?: number
  /** How far the gum stretches before it snaps, in px. Pulling slowly gets further. Default 190. */
  stretch?: number
  /** Thickness of a fresh strand in px. Default 15. */
  thickness?: number
  /** How hard the gum tugs the button after the pointer, 0 to 2. Default 1. */
  tug?: number
  /** Called when the last strand snaps, with the distance it reached. */
  onSnap?: (distance: number) => void
  className?: string
  style?: CSSProperties
}

interface Strand {
  /** Where it is stuck, relative to the button. */
  x: number
  y: number
  /** Its middle, which sags, swings and lags. */
  mx: number
  my: number
  vx: number
  vy: number
  /** Share of the full stretch it can take, and its thickness. */
  hold: number
  fat: number
  /** Where along the pointer's blob it is attached. */
  off: number
  /** Seconds since it snapped; negative while whole. */
  cut: number
  /** Where the other end was when it snapped. */
  ex: number
  ey: number
}

const MAX = 14

/**
 * Press the button and your pointer comes away with chewing gum on it. The
 * strands stretch, sag and thin out, tugging the button along, until one by
 * one they snap back. Pull slowly and they reach much further.
 */
export function StickyGumButton({
  children,
  color = '#ff7eb6',
  strands = 5,
  stretch = 190,
  thickness = 15,
  tug = 1,
  onSnap,
  className,
  style,
  ...schedule
}: StickyGumButtonProps) {
  const enabled = useEnabled(schedule)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const btn = useRef<HTMLDivElement | null>(null)
  const s = useRef({ list: [] as Strand[], bx: 0, by: 0, vx: 0, vy: 0, blob: 0, px: 0, py: 0, fresh: 0, far: 0, slow: 0 }).current
  const bleed = Math.round(stretch * 1.45 + 24)

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const { list } = s
    const bw = w - bleed * 2
    const bh = h - bleed * 2
    if (bw < 10 || bh < 10) return false // hidden, or not resized to a new prop yet
    ctx.clearRect(0, 0, w, h)
    if (s.fresh) {
      // stuck on at the point of contact
      const x = clamp(s.px, 6, bw - 6)
      const y = clamp(s.py, 5, bh - 5)
      s.fresh = s.far = 0
      s.blob = 1
      const n = clamp(Math.round(strands), 1, 8)
      while (list.length > MAX - n) list.shift()
      for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) - 0.5 : 0
        const ax = clamp(x + u * Math.min(74, bw * 0.7) + rand(-4, 4), 5, bw - 5)
        list.push({ x: ax, y: clamp(y + rand(-7, 7), 4, bh - 4), mx: bleed + x, my: bleed + y, vx: 0, vy: 0, hold: 1 - Math.abs(u) * 0.75 + rand(-0.12, 0.08), fat: rand(0.65, 1.1) * (1 - Math.abs(u) * 0.5), off: u, cut: -1, ex: 0, ey: 0 })
      }
    }
    const px = pointer.x
    const py = pointer.y
    const speed = Math.hypot(pointer.vx, pointer.vy)
    s.slow = lerp(s.slow, clamp(1.3 - speed / 900, 0.62, 1.3), 0.12)
    let busy = false
    let whole = 0
    let pullX = 0
    let pullY = 0

    ctx.lineCap = ctx.lineJoin = 'round'
    const dark = `color-mix(in srgb,${color},#5a0030 30%)`
    const light = `color-mix(in srgb,${color},#fff 60%)`
    // collected first, so that everything that touches melts into one mass
    const gum: Path2D[] = []
    const gloss: [Path2D, number][] = []
    /** A strand from a to b, bowed through m: fat at the ends, thin where it is stretched. */
    const rope = (ax: number, ay: number, mx: number, my: number, bx: number, by: number, w0: number, w1: number, w2: number) => {
      const cx = 2 * mx - (ax + bx) / 2
      const cy = 2 * my - (ay + by) / 2
      const n = 22
      const L: number[] = []
      const Rr: number[] = []
      const shine: number[] = []
      for (let i = 0; i <= n; i++) {
        const t = i / n
        const q = 1 - t
        const x = q * q * ax + 2 * q * t * cx + t * t * bx
        const y = q * q * ay + 2 * q * t * cy + t * t * by
        let nx = -(2 * q * (cy - ay) + 2 * t * (by - cy))
        let ny = 2 * q * (cx - ax) + 2 * t * (bx - cx)
        const d = Math.hypot(nx, ny) || 1
        nx /= d
        ny /= d
        const e = q > 0.5 ? lerp(w1, w0, ((q - 0.5) * 2) ** 3) : lerp(w1, w2, ((t - 0.5) * 2) ** 3)
        L.push(x + (nx * e) / 2, y + (ny * e) / 2)
        Rr.push(x - (nx * e) / 2, y - (ny * e) / 2)
        const up = ny < 0 ? 1 : -1
        shine.push(x + nx * e * 0.2 * up, y + ny * e * 0.2 * up, e)
      }
      const p = new Path2D()
      for (let i = 0; i < L.length; i += 2) p.lineTo(L[i], L[i + 1])
      for (let i = Rr.length - 2; i >= 0; i -= 2) p.lineTo(Rr[i], Rr[i + 1])
      p.closePath()
      gum.push(p)
      const g = new Path2D()
      for (let i = 6; i < shine.length - 6; i += 3) g.lineTo(shine[i], shine[i + 1])
      gloss.push([g, Math.max(0.8, w1 * 0.26)])
    }
    const lump = (x: number, y: number, rx: number, ry: number, wet = true) => {
      const p = new Path2D()
      p.ellipse(x, y, rx, ry, 0, 0, TAU)
      gum.push(p)
      if (!wet) return
      const g = new Path2D()
      g.ellipse(x - rx * 0.3, y - ry * 0.4, rx * 0.26, ry * 0.1, -0.3, 0, TAU)
      gloss.push([g, ry * 0.22])
    }

    // a wad stuck on the corner, so you know what you are in for
    const T = thickness
    const wx = bleed + bw - T * 0.9 + s.bx
    const wy = bleed + 1 + s.by
    rope(wx - T * 0.1, wy, wx - T * 0.1, wy + T * 0.55, wx - T * 0.1, wy + T * 1.15, T * 0.5, T * 0.26, T * 0.36)
    lump(wx, wy, T * 0.68, T * 0.5)

    for (let i = list.length - 1; i >= 0; i--) {
      const g = list[i]
      const ax = bleed + g.x + s.bx
      const ay = bleed + g.y + s.by
      const w0 = T * 1.5 * g.fat
      if (g.cut < 0) {
        whole++
        const bx = px + g.off * T * 0.8
        const by = py + 3
        const d = Math.hypot(bx - ax, by - ay)
        s.far = Math.max(s.far, d)
        const u = d / stretch
        // slack gum hangs; tight gum is a bowstring
        const sag = Math.max(0, 1 - u) * Math.min(42, d * 0.5) + 2
        const tx = (ax + bx) / 2
        const ty = (ay + by) / 2 + sag
        if (reduced) {
          g.mx = tx
          g.my = ty
        } else {
          const n = 3
          for (let k = 0; k < n; k++) {
            const q = dt / n
            g.vx += ((tx - g.mx) * (240 + 500 * u) - g.vx * 13) * q
            g.vy += ((ty - g.my) * (240 + 500 * u) - g.vy * 13) * q
            g.mx += g.vx * q
            g.my += g.vy * q
          }
          if (Math.abs(g.vx) + Math.abs(g.vy) > 3) busy = true
        }
        const thin = clamp(1 - u * 0.78, 0.09, 1)
        rope(ax, ay, g.mx, g.my, bx, by, w0, T * g.fat * thin * thin, T * g.fat * 0.9)
        lump(ax, ay, w0 * 0.62, w0 * 0.5, false)
        const pull = clamp(u, 0, 1.3) * g.fat * 3.4 * tug
        pullX += ((bx - ax) / (d || 1)) * pull
        pullY += ((by - ay) / (d || 1)) * pull
        if (u > g.hold * s.slow || !pointer.inside) {
          g.cut = 0
          g.ex = bx
          g.ey = by
          s.vx -= ((bx - ax) / (d || 1)) * 90 * tug
          s.vy -= ((by - ay) / (d || 1)) * 90 * tug
          if (whole === 1 && !list.some((o) => o.cut < 0)) onSnap?.(Math.round(s.far))
          busy = true
        }
      } else {
        // snapped in the middle: both halves whip back to where they are stuck
        g.cut += dt
        const c = reduced ? 1 : g.cut / 0.42
        if (c >= 1) {
          list.splice(i, 1)
          continue
        }
        busy = true
        const left = (1 - c) ** 2.4
        const wave = Math.sin(c * 26) * 26 * left
        for (const [x0, y0, x1, y1] of [[ax, ay, g.ex, g.ey], [pointer.inside ? px : g.ex, pointer.inside ? py : g.ey, ax, ay]]) {
          const dx = (x1 - x0) * 0.5 * left
          const dy = (y1 - y0) * 0.5 * left
          const d = Math.hypot(dx, dy) || 1
          rope(x0, y0, x0 + dx / 2 - (dy / d) * wave, y0 + dy / 2 + (dx / d) * wave, x0 + dx, y0 + dy + (1 - left) * 9, w0 * (0.5 + left * 0.4), T * 0.24, T * 0.42)
        }
        const grow = 1 - left
        lump(ax, ay, w0 * 0.42 * (1 - c * 0.7) * (0.6 + grow * 0.4), w0 * 0.36 * (1 - c * 0.7))
      }
    }
    // the blob on the pointer
    if (whole && pointer.inside) lump(px, py + 3, T * 0.8, T * 0.55)
    else if (s.blob > 0) {
      s.blob = Math.max(0, s.blob - dt * 2.6)
      if (pointer.inside && s.blob && !reduced) {
        lump(px, py + 3, T * 0.8 * s.blob, T * 0.55 * s.blob)
        busy = true
      }
    }

    ctx.strokeStyle = dark
    ctx.lineWidth = 2.4
    for (const p of gum) ctx.stroke(p)
    ctx.fillStyle = color
    for (const p of gum) ctx.fill(p)
    ctx.strokeStyle = light
    for (const [p, width] of gloss) {
      ctx.lineWidth = width
      ctx.stroke(p)
    }

    // the button leans after the gum and jiggles when it lets go
    if (reduced) s.bx = s.by = 0
    else {
      s.vx += ((pullX - s.bx) * 520 - s.vx * 13) * dt
      s.vy += ((pullY - s.by) * 520 - s.vy * 13) * dt
      s.bx = clamp(s.bx + s.vx * dt, -26, 26)
      s.by = clamp(s.by + s.vy * dt, -26, 26)
      if (Math.abs(s.vx) + Math.abs(s.vy) > 1.5) busy = true
    }
    if (btn.current) btn.current.style.transform = busy || whole ? `translate(${s.bx.toFixed(2)}px,${s.by.toFixed(2)}px)` : ''
    return busy
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    const el = btn.current
    if (!el || !enabled) return
    const down = (e: PointerEvent) => {
      if (e.button || (e.target as Element).closest(':disabled')) return
      const r = hostRef.current!.getBoundingClientRect()
      s.px = e.clientX - r.left
      s.py = e.clientY - r.top
      s.fresh = 1
      wake()
    }
    el.addEventListener('pointerdown', down)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.style.transform = ''
      s.list.length = 0
      s.bx = s.by = s.vx = s.vy = 0
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={hostRef} bleed={bleed} className={className} style={{ display: 'inline-block', ...style }}>
      <div ref={btn}>{children}</div>
    </AnticHost>
  )
}
