import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { AnticHost, HeightMap, TAU, clamp, prefersReducedMotion, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PlateSmashDoorstepProps extends AnticProps {
  /** The card that plays the door. */
  children: ReactNode
  /** Plate colour. */
  color?: string
  /** Colour of the painted ring. */
  rim?: string
  /** Plate size in px. Default 46. */
  size?: number
  /** Plates shown in the stack. It never runs out. Default 5. */
  stack?: number
  /** Most broken pieces kept in the heap. Default 110. */
  maxPieces?: number
  /** Called on every smash with the total so far. */
  onSmash?: (total: number) => void
  className?: string
  style?: CSSProperties
}

interface Shard {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  spin: number
  from: number
  to: number
  inner: boolean
  rest: boolean
  hops: number
}

const STEP = 54 // the doorstep under the card
const SIDE = 60
const TOP = 60
const G = 1500

/**
 * A stack of plates waits on the step under your card. Throw one at the card
 * and it shatters; the pieces drop and heap up on the step. In Denmark the
 * biggest heap on New Year's morning means the most friends.
 */
export function PlateSmashDoorstep({
  children,
  color = '#f4f1ea',
  rim = '#3f6fb5',
  size = 46,
  stack = 5,
  maxPieces = 110,
  onSmash,
  className,
  style,
  ...schedule
}: PlateSmashDoorstepProps) {
  const enabled = useEnabled(schedule)
  const R = size / 2
  const s = useRef({
    plate: null as null | { x: number; y: number; vx: number; vy: number; a: number; near: number; held: boolean; aim: number },
    shards: [] as Shard[],
    heap: null as HeightMap | null,
    w: 0,
    h: 0,
    total: 0,
    shake: 0,
    moved: false,
  }).current

  const home = () => ({ x: SIDE + R + 14, y: s.h - 8 - stack * 5 })

  const smash = (x: number, y: number, vx: number, vy: number) => {
    s.plate = null
    s.total++
    s.shake = 1
    const still = prefersReducedMotion()
    const cut = [0]
    while (cut[cut.length - 1] < TAU - 0.9) cut.push(cut[cut.length - 1] + rand(0.55, 0.95))
    cut.push(TAU)
    for (let i = 0; i < cut.length + 2; i++) {
      const inner = i >= cut.length - 1
      const from = inner ? ((i - cut.length + 1) * TAU) / 3 : cut[i]
      const to = inner ? from + TAU / 3 : cut[i + 1]
      const mid = (from + to) / 2
      const d: Shard = {
        x: x + Math.cos(mid) * R * 0.5,
        y: y + Math.sin(mid) * R * 0.5,
        vx: Math.cos(mid) * rand(60, 230) + vx * 0.15,
        vy: Math.sin(mid) * rand(60, 200) - 90 + vy * 0.1,
        a: 0,
        spin: rand(-9, 9),
        from,
        to,
        inner,
        rest: false,
        hops: 0,
      }
      if (still) settle(d)
      s.shards.push(d)
    }
    s.shards.splice(0, s.shards.length - maxPieces)
    onSmash?.(s.total)
  }

  const settle = (d: Shard) => {
    const heap = s.heap!
    d.x = clamp(d.x, SIDE + 6, s.w - SIDE - 6)
    d.y = s.h - 5 - heap.at(d.x - SIDE)
    d.rest = true
    heap.add(d.x - SIDE, 2.2, STEP - 14)
  }

  const draw = ({ ctx, w, h, dt, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    if (!s.heap || w !== s.w) {
      s.heap = new HeightMap(Math.max(8, w - SIDE * 2))
      s.shards = []
    }
    s.w = w
    s.h = h
    const door = h - STEP

    // the step
    ctx.fillStyle = 'rgba(128,132,145,.32)'
    ctx.beginPath()
    ctx.roundRect(SIDE - 4, h - 5, w - SIDE * 2 + 8, 5, 2)
    ctx.fill()

    // the stack, seen from the side
    const o = home()
    for (let i = 0; i < stack; i++) {
      const y = h - 9 - i * 5
      ctx.fillStyle = color
      ctx.strokeStyle = 'rgba(40,45,60,.4)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.ellipse(o.x, y, R, 4.6, 0, 0, TAU)
      ctx.fill()
      ctx.stroke()
      ctx.strokeStyle = rim
      ctx.beginPath()
      ctx.ellipse(o.x, y - 0.8, R * 0.74, 2.6, 0, 0, TAU)
      ctx.stroke()
    }

    let busy = false
    for (const d of s.shards) {
      if (!d.rest) {
        busy = true
        d.vy += G * dt
        d.x += d.vx * dt
        d.y += d.vy * dt
        d.a += d.spin * dt
        const onStep = d.x > SIDE && d.x < w - SIDE
        const floor = h - 5 - (onStep ? s.heap.at(d.x - SIDE) : 0)
        if (d.y > floor && d.vy > 0) {
          if (d.hops++ < 1) {
            d.y = floor
            d.vy *= -0.28
            d.vx *= 0.5
            d.spin *= 0.5
          } else settle(d)
        }
      }
      drawShard(ctx, d, R, color, rim)
    }

    const p = s.plate
    if (p) {
      busy = true
      if (!p.held) {
        p.vy += (p.aim ? G * 0.6 : G) * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.a += p.vx * 0.02 * dt
        p.aim = Math.max(0, p.aim - dt)
        const over = p.x > SIDE && p.x < w - SIDE && p.y > TOP && p.y < door
        // over the card it flies away from you, into the door
        if (over && !p.aim) p.near += dt / 0.11
        if (p.near >= 1 || (p.y > h - R * 0.5 && p.vy > 0)) smash(p.x, Math.min(p.y, h - R * 0.5), p.vx, p.vy)
        else if (p.x < -80 || p.x > w + 80) s.plate = null
      }
      if (s.plate) {
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.a)
        const k = 1.12 - 0.26 * p.near
        ctx.scale(k, k)
        ctx.shadowColor = 'rgba(0,0,0,.35)'
        ctx.shadowBlur = 12
        ctx.shadowOffsetY = 6 * (1 - p.near)
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(0, 0, R, 0, TAU)
        ctx.fill()
        ctx.shadowColor = 'transparent'
        ctx.strokeStyle = rim
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.arc(0, 0, R * 0.84, 0, TAU)
        ctx.stroke()
        ctx.strokeStyle = 'rgba(40,45,60,.2)'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(0, 0, R * 0.56, 0, TAU)
        ctx.stroke()
        ctx.restore()
      }
    }

    // the door takes the knock
    if (s.shake > 0) {
      s.shake = reduced ? 0 : Math.max(0, s.shake - dt * 5)
      const el = box.current
      if (el) el.style.transform = s.shake ? `translateX(${Math.sin(s.shake * 22) * 3 * s.shake}px)` : ''
      if (s.shake) busy = true
    }
    return busy && !reduced
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  const box = useRef<HTMLDivElement | null>(null)

  const local = (e: PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const last = useRef({ x: 0, y: 0, t: 0, vx: 0, vy: 0 }).current
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    s.moved = false
    if (e.button || prefersReducedMotion() || !ref.current || s.plate) return
    e.currentTarget.setPointerCapture(e.pointerId)
    Object.assign(last, local(e), { t: performance.now(), vx: 0, vy: 0 })
    s.plate = { ...home(), vx: 0, vy: 0, a: 0, near: 0, held: true, aim: 0 }
    wake()
  }
  const move = (e: PointerEvent) => {
    const p = s.plate
    if (!p?.held) return
    const at = local(e)
    const now = performance.now()
    const dt = Math.max(8, now - last.t) / 1000
    last.vx += ((at.x - last.x) / dt - last.vx) * 0.5
    last.vy += ((at.y - last.y) / dt - last.vy) * 0.5
    if (Math.hypot(at.x - home().x, at.y - home().y) > 14) s.moved = true
    Object.assign(last, at, { t: now })
    p.x = at.x
    p.y = at.y
    wake()
  }
  const up = () => {
    const p = s.plate
    if (!p?.held) return
    if (!s.moved) s.plate = null
    else {
      const still = performance.now() - last.t > 90
      p.held = false
      p.vx = still ? 0 : clamp(last.vx, -1300, 1300)
      p.vy = still ? 0 : clamp(last.vy, -1300, 1300)
    }
    wake()
  }
  const click = () => {
    if (s.moved) {
      s.moved = false
      return
    }
    if (s.plate || !s.heap) return
    const x = rand(SIDE + R, s.w - SIDE - R)
    const y = rand(TOP + R, s.h - STEP - R * 0.6)
    if (prefersReducedMotion()) smash(x, y, 0, 0)
    else {
      // lob it: a short arc that ends on the door
      const o = home()
      const T = 0.42
      s.plate = { ...o, vx: (x - o.x) / T, vy: (y - o.y - 0.3 * G * T * T) / T, a: 0, near: 0, held: false, aim: T - 0.05 }
    }
    wake()
  }

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={{ display: 'inline-block', paddingBottom: enabled ? STEP : 0, ...style }}>
      <div ref={box}>{children}</div>
      {enabled && (
        <button
          type="button"
          aria-label="Throw a plate"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onClick={click}
          style={{
            position: 'absolute',
            left: 8,
            bottom: 0,
            width: size + 12,
            height: Math.max(34, stack * 5 + 14),
            padding: 0,
            border: 0,
            borderRadius: 8,
            background: 'none',
            cursor: 'grab',
            touchAction: 'none',
          }}
        />
      )}
    </AnticHost>
  )
}

/** One broken piece, still carrying its part of the painted ring. */
function drawShard(ctx: CanvasRenderingContext2D, d: Shard, R: number, color: string, rim: string) {
  const mid = (d.from + d.to) / 2
  const [lo, hi] = d.inner ? [0, 0.42] : [0.42, 1]
  const c = R * (lo + hi) * 0.5
  ctx.save()
  ctx.translate(d.x, d.y)
  if (d.rest) ctx.scale(1, 0.62)
  ctx.rotate(d.a)
  ctx.translate(-Math.cos(mid) * c, -Math.sin(mid) * c)
  ctx.beginPath()
  ctx.arc(0, 0, R * hi, d.from, d.to)
  ctx.lineTo(Math.cos(d.to) * R * lo, Math.sin(d.to) * R * lo)
  ctx.lineTo(Math.cos(mid) * R * (lo + 0.09), Math.sin(mid) * R * (lo + 0.09))
  ctx.lineTo(Math.cos(d.from) * R * lo, Math.sin(d.from) * R * lo)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.strokeStyle = 'rgba(40,45,60,.45)'
  ctx.lineWidth = 0.9
  ctx.stroke()
  if (!d.inner) {
    ctx.strokeStyle = rim
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(0, 0, R * 0.84, d.from + 0.04, d.to - 0.04)
    ctx.stroke()
  }
  ctx.restore()
}
