import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export type RakhiCharm = 'flower' | 'sun' | 'star' | 'feather'

export interface RakhiThreadTieProps extends AnticProps {
  /** The button, avatar or card to tie it around. */
  children: ReactNode
  /** Design of the charm. Tapping the tied charm shows the next one. */
  charm?: RakhiCharm
  /** Charm colours: outside, inside and the stone in the middle. */
  charmColors?: [string, string, string]
  /** The two strands of the thread. */
  threadColors?: [string, string]
  /** Tassel colour. Default `"#ff3d77"`. */
  tasselColor?: string
  /** Radius of the charm in px. Default 21. */
  size?: number
  /** Called when it is tied (`true`) or pulled off (`false`). */
  onTie?: (tied: boolean) => void
  className?: string
  style?: CSSProperties
}

const B = 110
const N = 9 // points in each loose end
const CHARMS: RakhiCharm[] = ['flower', 'sun', 'star', 'feather']
const CHARM: [string, string, string] = ['#ff9f1c', '#e3265f', '#35d0c4']
const THREAD: [string, string] = ['#e8203f', '#ffd257']

/**
 * A rakhi hangs on a little peg above whatever you wrap. Drag it onto the
 * element and let go: the thread whips round the outline and ties itself in a
 * bow. Tap the charm to change it, or pull it to undo the knot.
 */
export function RakhiThreadTie({
  children,
  charm = 'flower',
  charmColors = CHARM,
  threadColors = THREAD,
  tasselColor = '#ff3d77',
  size = 21,
  onTie,
  className,
  style,
  ...schedule
}: RakhiThreadTieProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement>(null)
  const hit = useRef<HTMLButtonElement>(null)
  const s = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    p: 0, // where on the outline the charm sits
    tie: 0, // 0 loose, up to 1 tied
    want: false,
    held: false,
    gx: 0,
    gy: 0,
    moved: 0,
    face: CHARMS.indexOf(charm),
    flip: 0,
    bow: 0,
    pop: 0,
    key: '',
    scroll: 0,
    ends: [0, 1].map(() => ({ x: new Float64Array(N), y: new Float64Array(N), ox: new Float64Array(N), oy: new Float64Array(N) })),
    bits: [] as { x: number; y: number; vx: number; vy: number; life: number; c: string }[],
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    const gap = 6
    const x0 = B - gap
    const y0 = B - gap
    const bw = w - x0 * 2
    const bh = h - y0 * 2
    const inner = host.current?.firstElementChild
    const css = inner ? getComputedStyle(inner).borderTopLeftRadius : '0'
    const cr = Math.min((parseFloat(css) * (css.endsWith('%') ? bw / 100 : 1) || 0) + gap, bw / 2, bh / 2)
    const total = 2 * (bw + bh)
    const pegX = w / 2
    const pegY = B - size - 44
    /** A point on the outline, and the way out from it. */
    const at = (p: number): [number, number, number, number] => {
      p = ((p % total) + total) % total
      const x = p < bw ? p : p < bw + bh ? bw : p < bw * 2 + bh ? bw * 2 + bh - p : 0
      const y = p < bw ? 0 : p < bw + bh ? p - bw : p < bw * 2 + bh ? bh : total - p
      const ix = clamp(x, cr, bw - cr)
      const iy = clamp(y, cr, bh - cr)
      let nx = x === ix ? 0 : x - ix
      let ny = y === iy ? 0 : y - iy
      const d = Math.hypot(nx, ny) || 1
      nx /= d
      ny /= d
      if (x === ix && y !== iy) nx = 0
      return [x0 + ix + nx * (nx ? cr : 0), y0 + iy + ny * (ny ? cr : 0), nx, ny]
    }
    const key = [Math.round(w), Math.round(h)].join()
    if (s.key !== key) {
      const first = !s.key
      s.key = key
      if (first) {
        s.x = pegX
        s.y = pegY
        for (const e of s.ends) for (let i = 0; i < N; i++) (e.x[i] = e.ox[i] = pegX), (e.y[i] = e.oy[i] = pegY + i * 6)
      }
    }

    const sparkle = (n: number) => {
      if (!reduced) for (let i = 0; i < n && s.bits.length < 60; i++) {
        const a = rand(0, TAU)
        const v = rand(40, 230)
        s.bits.push({ x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.35, 0.8), c: charmColors[i % 3] })
      }
    }
    if (s.held) {
      const x = pointer.x - s.gx
      const y = pointer.y - s.gy
      s.moved = Math.max(s.moved, Math.hypot(x - s.x, y - s.y))
      if (s.tie > 0.5) {
        // tied: it stretches a little, then the bow gives way
        const pull = Math.hypot(x - s.x, y - s.y)
        s.bow = 1 - clamp(pull / 46, 0, 0.8)
        if (pull > 46) {
          s.want = false
          s.tie = reduced ? 0 : 0.49
          onTie?.(false)
        }
      } else {
        s.x = clamp(x, size, w - size)
        s.y = clamp(y, size, h - size)
      }
      if (!pointer.down) {
        s.held = false
        const over = s.x > x0 - 26 && s.x < x0 + bw + 26 && s.y > y0 - 26 && s.y < y0 + bh + 26
        if (s.moved < 5) tap()
        else if (s.tie < 0.5 && over) knot(at, total)
      }
    }
    // the thread runs round the outline from both sides of the charm
    const was = s.tie
    s.tie = clamp(s.tie + (s.want ? 1 : -1) * (reduced ? 1 : dt * 1.7), 0, 1)
    if (was < 1 && s.tie === 1) {
      s.pop = 1
      sparkle(26)
      onTie?.(true)
    }
    const tied = s.want || s.tie > 0
    const [tx, ty, nx, ny] = at(s.p)
    if (!s.held) {
      const gx = s.want ? tx + nx * size * 0.55 : pegX
      const gy = s.want ? ty + ny * size * 0.55 : pegY
      if (reduced) {
        s.x = gx
        s.y = gy
      } else {
        const k = s.want ? 260 : 120
        s.vx += ((gx - s.x) * k - s.vx * (s.want ? 24 : 15)) * dt
        s.vy += ((gy - s.y) * k - s.vy * (s.want ? 24 : 15)) * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
      }
      s.bow += ((s.tie === 1 ? 1 : 0) - s.bow) * (reduced ? 1 : Math.min(1, dt * 9))
    } else s.vx = s.vy = 0
    if (!reduced) {
      s.pop *= Math.exp(-dt * 5)
      s.flip *= Math.exp(-dt * 7)
    } else s.flip = s.pop = 0

    /* loose ends */
    const e01 = s.tie * s.tie * (3 - 2 * s.tie)
    let busy = 0
    for (let k = 0; k < 2; k++) {
      const e = s.ends[k]
      const f = k ? 1 : -1
      const [rx, ry] = at(s.p + (f * e01 * total) / 2)
      const m = clamp(s.tie * 6, 0, 1)
      e.x[0] = (s.x + f * size * 0.8) * (1 - m) + rx * m
      e.y[0] = s.y * (1 - m) + ry * m
      const seg = 7.2 - s.tie * 3.4
      if (reduced) {
        for (let i = 1; i < N; i++) {
          e.x[i] = e.x[0] + f * i * (tied ? 1.6 : 0.8)
          e.y[i] = e.y[0] + i * seg
        }
        continue
      }
      const drag = Math.exp(-dt * 3)
      for (let i = 1; i < N; i++) {
        let vx = (e.x[i] - e.ox[i]) * drag + s.scroll * dt * 0.5
        const vy = (e.y[i] - e.oy[i]) * drag
        if (!s.held && pointer.inside && Math.hypot(pointer.x - e.x[i], pointer.y - e.y[i]) < 14) vx += clamp(pointer.vx, -900, 900) * dt * 0.2
        busy = Math.max(busy, Math.abs(vx) + Math.abs(vy))
        e.ox[i] = e.x[i]
        e.oy[i] = e.y[i]
        e.x[i] += clamp(vx, -16, 16) + f * (tied ? 60 : 0) * dt * dt * i
        e.y[i] += clamp(vy, -16, 16) + 1300 * dt * dt
      }
      for (let it = 0; it < 8; it++) {
        for (let i = 1; i < N; i++) {
          const dx = e.x[i] - e.x[i - 1]
          const dy = e.y[i] - e.y[i - 1]
          const d = Math.hypot(dx, dy) || 1
          const q = (d - seg) / d / (i === 1 ? 1 : 2)
          e.x[i] -= dx * q
          e.y[i] -= dy * q
          if (i > 1) {
            e.x[i - 1] += dx * q
            e.y[i - 1] += dy * q
          }
        }
      }
    }
    s.scroll *= 0.8

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    /* peg */
    if (!tied || s.tie < 0.5) {
      ctx.globalAlpha = 1 - clamp(s.tie * 2, 0, 1)
      const g = ctx.createRadialGradient(pegX - 1.5, pegY - 1.5, 0, pegX, pegY, 6)
      g.addColorStop(0, '#fff')
      g.addColorStop(1, '#b7862e')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(pegX, pegY, 5, 0, TAU)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    /** Two strands twisted together. */
    const cord = (trace: () => void, lw: number) => {
      for (const [c, x, dash] of [['rgba(0,0,0,.35)', 1.6, 0], [threadColors[0], 0, 0], [threadColors[1], 0, 1]] as const) {
        ctx.strokeStyle = c
        ctx.lineWidth = lw + x
        ctx.setLineDash(dash ? [lw, lw * 1.35] : [])
        ctx.lineCap = dash ? 'butt' : 'round'
        ctx.beginPath()
        trace()
        ctx.stroke()
      }
      ctx.setLineDash([])
      ctx.lineCap = 'round'
    }
    if (s.tie > 0) {
      cord(() => {
        const reach = (e01 * total) / 2
        const n = Math.max(2, Math.ceil(reach / 4))
        for (let i = -n; i <= n; i++) ctx.lineTo(...(at(s.p + (i / n) * reach).slice(0, 2) as [number, number]))
      }, 4)
    }
    for (const e of s.ends) {
      cord(() => {
        if (s.tie < 0.17) ctx.moveTo(s.x, s.y)
        for (let i = 0; i < N - 2; i++) ctx.lineTo(e.x[i], e.y[i])
      }, 3)
      // tassel: gold cap and a brush of threads
      const i = N - 3
      const a = Math.atan2(e.x[i] - e.x[N - 1], e.y[N - 1] - e.y[i])
      ctx.save()
      ctx.translate(e.x[i], e.y[i])
      ctx.rotate(a)
      ctx.lineWidth = 1.5
      for (let j = -5; j <= 5; j++) {
        ctx.strokeStyle = j % 2 ? tasselColor : threadColors[0]
        ctx.beginPath()
        ctx.moveTo(j * 0.5, 2)
        ctx.quadraticCurveTo(j * 0.9, 9, j * 1.3, 21 - Math.abs(j) * 0.4)
        ctx.stroke()
      }
      ctx.fillStyle = threadColors[1]
      ctx.beginPath()
      ctx.roundRect(-4, -3, 8, 8, 3)
      ctx.fill()
      ctx.restore()
    }
    /* the bow opposite the charm */
    if (s.bow > 0.05) {
      const [bx, by, ox, oy] = at(s.p + total / 2)
      ctx.save()
      ctx.translate(bx, by)
      ctx.rotate(Math.atan2(-ox, oy))
      const z = s.bow * (1 + s.pop * 0.5)
      ctx.scale(z, z)
      for (const f of [-1, 1]) {
        cord(() => {
          ctx.moveTo(0, 0)
          ctx.bezierCurveTo(f * 11, -15, f * 28, -9, f * 23, 2)
          ctx.bezierCurveTo(f * 18, 10, f * 8, 6, 0, 0)
        }, 3.4)
      }
      ctx.fillStyle = threadColors[0]
      ctx.strokeStyle = threadColors[1]
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.roundRect(-5, -5, 10, 10, 4)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    /* beads beside the charm */
    if (s.tie > 0.2) {
      for (const f of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const [x, y] = at(s.p + f * (size * 0.95 + 5 + i * 8))
          pearl(ctx, x, y, 4.2 - i * 0.6, i % 2 ? '#fff4e0' : charmColors[2])
        }
      }
    }
    const el = hit.current
    if (el) el.style.transform = `translate(${(s.x - B - size - 4).toFixed(1)}px,${(s.y - B - size - 4).toFixed(1)}px)`
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.scale(Math.max(0.05, Math.abs(Math.cos(s.flip * Math.PI))), 1)
    const z = 1 + s.pop * 0.25 + (s.held ? 0.1 : 0)
    ctx.scale(z, z)
    paint(ctx, CHARMS[s.face % 4])
    ctx.restore()

    ctx.globalCompositeOperation = 'lighter'
    for (let i = s.bits.length - 1; i >= 0; i--) {
      const p = s.bits[i]
      p.life -= dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vx *= 1 - dt * 2.5
      p.vy *= 1 - dt * 2.5
      if (p.life <= 0) s.bits.splice(i, 1)
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 3))
      ctx.strokeStyle = p.c
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.moveTo(p.x - 4, p.y)
      ctx.lineTo(p.x + 4, p.y)
      ctx.moveTo(p.x, p.y - 4)
      ctx.lineTo(p.x, p.y + 4)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    if (reduced) return false
    return s.held || (s.want ? s.tie < 1 : s.tie > 0) || busy > 0.06 || Math.hypot(s.vx, s.vy) > 1.5 || s.pop > 0.01 || s.flip > 0.005 || s.bits.length > 0 || Math.abs((s.tie === 1 ? 1 : 0) - s.bow) > 0.01
  }

  const pearl = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = 'rgba(40,10,20,.35)'
    ctx.lineWidth = 0.8
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,.85)'
    ctx.beginPath()
    ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, TAU)
    ctx.fill()
  }
  /** Layers of cut foil with a stone in the middle. */
  const paint = (ctx: CanvasRenderingContext2D, kind: RakhiCharm) => {
    const [outer, middle, stone] = charmColors
    const layer = (n: number, r: number, dent: number, sharp: boolean, c: string) => {
      ctx.beginPath()
      for (let i = 0; i <= n * 8; i++) {
        const a = (i / (n * 8)) * TAU - TAU / 4
        const u = Math.abs(((i / 8) % 1) * 2 - 1) // 1 at the tip of a petal, 0 between two
        const q = r * (1 - dent + dent * (sharp ? u : Math.sin((u * Math.PI) / 2)))
        ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q)
      }
      ctx.closePath()
      ctx.fillStyle = c
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,240,190,.75)'
      ctx.lineWidth = 1
      ctx.stroke()
    }
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,.45)'
    ctx.shadowBlur = 6
    ctx.shadowOffsetY = 2
    if (kind === 'flower') layer(8, size, 0.3, false, outer)
    else if (kind === 'sun') layer(16, size, 0.28, true, outer)
    else if (kind === 'star') layer(6, size * 1.08, 0.42, true, outer)
    else layer(12, size, 0.14, false, stone)
    ctx.restore()
    if (kind === 'feather') {
      layer(24, size * 0.8, 0.12, true, outer)
      layer(10, size * 0.56, 0.12, false, middle)
    } else {
      layer(kind === 'star' ? 6 : 8, size * 0.72, kind === 'sun' ? 0.12 : 0.32, kind === 'star', middle)
      layer(12, size * 0.48, 0.16, false, threadColors[1])
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + TAU / 16
      pearl(ctx, Math.cos(a) * size * 0.66, Math.sin(a) * size * 0.66, size * 0.07, '#fff8ea')
    }
    pearl(ctx, 0, 0, size * 0.27, stone)
  }

  const knot = (at: (p: number) => number[], total: number) => {
    let best = 1e9
    for (let i = 0; i < 120; i++) {
      const [x, y] = at((i / 120) * total)
      const d = Math.hypot(x - s.x, y - s.y)
      if (d < best) {
        best = d
        s.p = (i / 120) * total
      }
    }
    s.want = true
  }
  const tap = () => {
    if (s.want) {
      s.face++
      s.flip = 1
      s.pop = 0.6
    } else {
      // from the peg straight down onto the top edge
      const c = ref.current!
      s.p = (c.clientWidth - B * 2 + 12) / 2
      s.want = true
    }
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(() => {
    s.face = CHARMS.indexOf(charm)
  }, [charm])
  useEffect(() => {
    if (!enabled) return
    let last = scrollY
    const scroll = () => {
      s.scroll = clamp((scrollY - last) * 4, -90, 90)
      last = scrollY
      wake()
    }
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={B} className={className} style={{ width: 'fit-content', maxWidth: '100%', ...style }}>
      {children}
      {enabled && (
        <button
          ref={hit}
          type="button"
          aria-label="Rakhi. Press to tie it, then to change the charm. Delete unties it"
          onPointerDown={(e) => {
            if (e.button) return
            const c = ref.current!.getBoundingClientRect()
            s.held = true
            s.moved = 0
            s.gx = e.clientX - c.left - s.x
            s.gy = e.clientY - c.top - s.y
          }}
          onClick={(e) => {
            if (e.detail) return // pointer presses are handled while drawing
            tap()
            wake()
          }}
          onKeyDown={(e) => {
            if ((e.key !== 'Delete' && e.key !== 'Backspace') || !s.want) return
            s.want = false
            onTie?.(false)
            wake()
          }}
          style={{ position: 'absolute', top: 0, left: 0, width: size * 2 + 8, height: size * 2 + 8, padding: 0, border: 0, borderRadius: '50%', background: 'none', cursor: 'grab', touchAction: 'none', zIndex: 2 }}
        />
      )}
    </AnticHost>
  )
}
