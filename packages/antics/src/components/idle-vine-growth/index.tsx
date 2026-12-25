import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface IdleVineGrowthProps extends AnticProps {
  /** The card or panel the vines grow around. */
  children: ReactNode
  /** Seconds without a key press, click or wheel inside the element before the vines grow. Default 4. */
  idleAfter?: number
  /** Growth speed in px per second. Default 40. */
  speed?: number
  /** Corner radius of the wrapped element, in px, so the vines follow its border. Default 12. */
  radius?: number
  /** Stem colour. */
  color?: string
  /** Leaf colour. */
  leaf?: string
  /** Flower colour. */
  flower?: string
  className?: string
  style?: CSSProperties
}

const B = 16 // canvas bleed
const DROP = 40 // and below, where the cuttings fall
const SPROUT = 26 // what is left after the vines retreat
const GAP = 13 // px of stem between leaves
const BITS = 24 // falling trimmings
const MAX_LEAVES = 160

/** Point `d` px clockwise around a rounded box from the start of its top edge: writes x, y and the outward normal. */
function at(o: number[], d: number, bw: number, bh: number, r: number) {
  const q = (Math.PI / 2) * r
  const per = 2 * (bw + bh) - 8 * r + 4 * q
  d = ((d % per) + per) % per
  for (let k = 0; k < 4; k++) {
    const len = (k & 1 ? bh : bw) - 2 * r
    const th = (k * Math.PI) / 2
    const tx = Math.cos(th)
    const ty = Math.sin(th)
    const sx = B + (k === 0 ? r : k === 1 ? bw : k === 2 ? bw - r : 0)
    const sy = B + (k === 0 ? 0 : k === 1 ? r : k === 2 ? bh : bh - r)
    o[2] = ty
    o[3] = -tx
    if (d <= len || k === 3 && d > len + q) {
      o[0] = sx + tx * d
      o[1] = sy + ty * d
      return
    }
    d -= len
    if (d <= q) {
      const an = th - Math.PI / 2 + d / (r || 1)
      const cx = sx + tx * len - o[2] * r
      const cy = sy + ty * len - o[3] * r
      o[2] = Math.cos(an)
      o[3] = Math.sin(an)
      o[0] = cx + o[2] * r
      o[1] = cy + o[3] * r
      return
    }
    d -= q
  }
}

function leafAt(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, len: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(len * 0.5, -len * 0.48, len, 0)
  ctx.quadraticCurveTo(len * 0.5, len * 0.48, 0, 0)
  ctx.fill()
  ctx.restore()
}

/**
 * Leave the wrapped card alone and two vines creep out of its bottom-left
 * corner and along its border, putting out leaves and the odd flower. Type,
 * click or scroll inside it and they retreat to a small sprout. Sweeping the
 * pointer across a stem trims it there and the cuttings flutter down.
 */
export function IdleVineGrowth({
  children,
  idleAfter = 4,
  speed = 40,
  radius = 12,
  color = '#4c9a5b',
  leaf = '#79c780',
  flower = '#ffd27a',
  className,
  style,
  ...schedule
}: IdleVineGrowthProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    len: [SPROUT, SPROUT],
    wait: [0, 0],
    last: 0,
    o: [0, 0, 0, 0],
    next: 0,
    px: -1e4,
    py: 0,
    down: false,
    bx: new Float32Array(BITS),
    by: new Float32Array(BITS),
    bvx: new Float32Array(BITS),
    bvy: new Float32Array(BITS),
    br: new Float32Array(BITS),
    bl: new Float32Array(BITS),
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const bw = w - 2 * B
    const bh = h - B - DROP
    if (bw < 24 || bh < 24) return false
    const r = clamp(radius, 0, Math.min(bw, bh) / 2)
    const q = (Math.PI / 2) * r
    const per = 2 * (bw + bh) - 8 * r + 4 * q
    const root = per - (bh - 2 * r) - q * 1.5 // the middle of the bottom-left corner
    const max = per / 2 - 5 // the two vines meet at the top-right corner
    const idle = reduced || performance.now() - s.last >= idleAfter * 1000
    const swipe = reduced ? 0 : Math.hypot(pointer.vx, pointer.vy)
    // where the pointer went since the last frame; the first sighting or a new touch starts a new path
    const fresh = s.px < -1e3 || (pointer.down && !s.down)
    const x0 = fresh ? pointer.x : s.px
    const y0 = fresh ? pointer.y : s.py
    const dx = pointer.x - x0
    const dy = pointer.y - y0
    const path = dx * dx + dy * dy || 1
    s.px = pointer.x
    s.py = pointer.y
    s.down = pointer.down
    const o = s.o
    let moving = false
    let leaves = 0
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.lineWidth = 1.8
    ctx.strokeStyle = color

    for (let j = 0; j < 2; j++) {
      const dir = j ? -1 : 1
      /** Point on this vine's stem `d` px from the root, with its gentle wander either side of the border. */
      const stem = (d: number) => {
        at(o, root + dir * d, bw, bh, r)
        const wob = Math.sin(d * 0.08 + j * 2) * 2.4 * Math.min(1, d / 24)
        o[0] += o[2] * wob
        o[1] += o[3] * wob
      }
      let len = s.len[j]
      if (reduced) len = max
      else if (!idle) len = Math.max(SPROUT, len - speed * 6 * dt)
      else if (s.wait[j] > 0) s.wait[j] -= dt
      else len += speed * dt
      len = Math.min(len, max)
      if (!reduced && (idle ? len < max : len > SPROUT)) moving = true

      let cut = 0
      ctx.beginPath()
      for (let d = 0; d <= len; d += 4) {
        stem(d)
        ctx.lineTo(o[0], o[1])
        // a moving pointer crossing the stem snips it
        if (swipe > 60 && !cut && d > SPROUT) {
          const f = clamp(((o[0] - x0) * dx + (o[1] - y0) * dy) / path, 0, 1)
          if (Math.hypot(o[0] - x0 - f * dx, o[1] - y0 - f * dy) < 10) cut = d
        }
      }
      ctx.stroke()

      for (let d = GAP, i = 1; d < len - 3 && leaves < MAX_LEAVES; d += GAP, i++, leaves++) {
        stem(d)
        if (cut && d > cut) {
          const b = s.next++ % BITS
          s.bx[b] = o[0]
          s.by[b] = o[1]
          s.bvx[b] = rand(-40, 40) + pointer.vx * 0.08
          s.bvy[b] = rand(-60, 0)
          s.br[b] = rand(0, TAU)
          s.bl[b] = 1.3
          continue
        }
        if (i % 6 === 4) {
          const bloom = clamp((len - d - 30) / 30, 0, 1)
          if (bloom > 0) {
            const fx = o[0] + o[2] * 4
            const fy = o[1] + o[3] * 4
            ctx.fillStyle = flower
            ctx.beginPath()
            ctx.arc(fx, fy, 3.4 * bloom, 0, TAU)
            ctx.fill()
            ctx.fillStyle = color
            ctx.beginPath()
            ctx.arc(fx, fy, 1.2 * bloom, 0, TAU)
            ctx.fill()
          }
        } else {
          const grow = clamp((len - d) / 28, 0, 1)
          ctx.fillStyle = leaf
          // leaves point along the direction of growth, splayed to alternate sides
          leafAt(ctx, o[0], o[1], Math.atan2(dir * o[2], -dir * o[3]) + (i & 1 ? 0.9 : -0.9), (6.5 + ((i * 7) % 4)) * grow * (2 - grow))
        }
      }
      if (cut) {
        len = cut
        s.wait[j] = 0.6
        moving = true
      }
      s.len[j] = len
    }

    // trimmings flutter down
    ctx.fillStyle = leaf
    for (let i = 0; i < BITS; i++) {
      if (s.bl[i] <= 0) continue
      s.bl[i] -= dt
      s.bvy[i] += 260 * dt
      s.bx[i] += (s.bvx[i] + Math.sin(s.bl[i] * 8 + i) * 40) * dt
      s.by[i] += s.bvy[i] * dt
      s.br[i] += 5 * dt
      // fade out over time, and before reaching the edge of the canvas
      ctx.globalAlpha = clamp(Math.min(s.bl[i] / 0.4, (h - s.by[i]) / 20, s.bx[i] / 9, (w - s.bx[i]) / 9), 0, 1)
      leafAt(ctx, s.bx[i], s.by[i], s.br[i], 7)
      moving = true
    }
    ctx.globalAlpha = 1
    return moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    const el = host.current
    if (!el || !enabled) return
    let timer = 0
    /** Something happened in the card: retreat now, and look again once it has been quiet long enough. */
    const stir = () => {
      s.last = performance.now()
      clearTimeout(timer)
      timer = window.setTimeout(wake, idleAfter * 1000 + 30)
      wake()
    }
    const events = ['keydown', 'pointerdown', 'wheel', 'input'] as const
    for (const type of events) el.addEventListener(type, stir, { passive: true })
    stir()
    return () => {
      clearTimeout(timer)
      for (const type of events) el.removeEventListener(type, stir)
    }
  }, [enabled, idleAfter])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[B, B, DROP, B]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
