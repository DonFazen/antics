import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, pick, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface HoliBalloonTossProps extends AnticProps {
  /** The part of the page you can throw balloons at. */
  children: ReactNode
  /** One balloon on the tray per colour. */
  balloonColors?: string[]
  /** Which elements inside a balloon bursts on, as a CSS selector. */
  targets?: string
  /** Balloon radius in px. Default 19. */
  size?: number
  /** Size of a splat in px. Default 62. */
  splat?: number
  /** Seconds before a splat has dried. 0 keeps it. Default 16. */
  drySeconds?: number
  /** Colour of the tray. Default `"#8b5a34"`. */
  trayColor?: string
  /** Called with the element that was hit. */
  onSplat?: (element: Element) => void
  className?: string
  style?: CSSProperties
}

const WATER = ['#ff3b7f', '#ffb81c', '#22c08a', '#2f9bff', '#a05bff']
const PAD = 46
const ROW = 74
const G = 1300
const MAX_DROPS = 150
const MAX_SPLATS = 16

interface Balloon {
  i: number
  x: number
  y: number
  vx: number
  vy: number
  a: number
  /** Squash along the direction of travel, and its speed: the wobble of the water. */
  q: number
  dq: number
  /** 0 on the tray, 1 in the hand, 2 in the air. */
  state: number
  deep: number
  /** Seconds until a new one is on the tray. */
  gone: number
}
interface Splat {
  el: Element
  x: number
  y: number
  r: number
  c: string
  age: number
  shape: number[]
  drips: number[]
}

/**
 * A wooden tray of water balloons. Pick one up and throw it: it wobbles
 * through the air and bursts on the first element it hits, leaving a wet splat
 * that stays inside that element and runs down before it dries.
 */
export function HoliBalloonToss({
  children,
  balloonColors = WATER,
  targets = '[data-splat],button',
  size = 19,
  splat = 62,
  drySeconds = 16,
  trayColor = '#8b5a34',
  onSplat,
  className,
  style,
  ...schedule
}: HoliBalloonTossProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement>(null)
  const hues = (balloonColors.length ? balloonColors : WATER).slice(0, 7)
  const s = useRef({
    balls: [] as Balloon[],
    drops: [] as { x: number; y: number; vx: number; vy: number; r: number; life: number; c: string }[],
    splats: [] as Splat[],
    held: null as Balloon | null,
    moved: 0,
    gx: 0,
    gy: 0,
  }).current
  const aims = () => [...(host.current?.querySelectorAll<HTMLElement>(targets) ?? [])].filter((el) => !('toy' in el.dataset)).reverse()

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    ctx.clearRect(0, 0, w, h)
    const c0 = canvas.getBoundingClientRect()
    const boxes = aims().map((el) => {
      const r = el.getBoundingClientRect()
      const css = getComputedStyle(el).borderTopLeftRadius
      const round = parseFloat(css) * (css.endsWith('%') ? r.width / 100 : 1) || 0
      return { el, x: r.left - c0.left, y: r.top - c0.top, w: r.width, h: r.height, round: Math.min(round, r.width / 2, r.height / 2) }
    })
    const floor = h - PAD - 14
    const step = size * 2.12
    const restX = (i: number) => w / 2 + (i - (hues.length - 1) / 2) * step
    const restY = floor - size * 0.8
    while (s.balls.length < hues.length) {
      const i = s.balls.length
      s.balls.push({ i, x: restX(i), y: restY, vx: 0, vy: 0, a: 0, q: 0, dq: 0, state: 0, deep: 0, gone: 0 })
    }
    s.balls.length = hues.length

    const burst = (b: Balloon, box?: (typeof boxes)[number]) => {
      const c = hues[b.i]
      const v = Math.hypot(b.vx, b.vy)
      if (box) {
        // a round pool with arms thrown out, longest the way it was flying
        const shape: number[] = []
        const n = 26
        const dir = Math.atan2(b.vy, b.vx)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU
          const along = Math.max(0, Math.cos(a - dir)) * Math.min(0.5, v / 2600)
          shape.push(i % 2 ? rand(0.5, 0.66) : rand(0.8, 1.35) + along)
        }
        const drips: number[] = []
        for (let i = 0; i < 4; i++) drips.push(rand(-0.6, 0.6), rand(0.6, 2.2), rand(2, 4.4))
        if (s.splats.length >= MAX_SPLATS) s.splats.shift()
        s.splats.push({ el: box.el, x: b.x - box.x, y: b.y - box.y, r: splat, c, age: 0, shape, drips })
        onSplat?.(box.el)
      }
      if (!reduced) {
        for (let i = 0; i < 46 && s.drops.length < MAX_DROPS; i++) {
          const a = rand(0, TAU)
          const u = rand(60, 430)
          s.drops.push({ x: b.x, y: b.y, vx: Math.cos(a) * u + b.vx * 0.15, vy: Math.sin(a) * u - 90, r: rand(1.5, 5), life: rand(0.5, 1.1), c })
        }
      }
      b.state = 0
      b.gone = reduced ? 0 : 1.1
      b.q = b.dq = b.a = 0
      if (s.held === b) s.held = null
      if (reduced) {
        b.x = restX(b.i)
        b.y = restY
      }
    }
    const under = (x: number, y: number) => boxes.find((o) => x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h)

    let busy = false
    for (const b of s.balls) {
      if (b.gone > 0) {
        b.gone -= dt
        busy = true
        if (b.gone <= 0) {
          b.x = restX(b.i)
          b.y = restY
          b.dq = 9
        }
      } else if (b.state === 0) {
        b.x = restX(b.i)
        b.y = restY
        // nudged by the cursor going past
        if (!reduced && !s.held && Math.hypot(pointer.x - b.x, pointer.y - b.y) < size + 6) b.dq += clamp(Math.abs(pointer.vx) * dt * 0.12, 0, 1.4)
      } else if (b.state === 1) {
        busy = true
        const x = pointer.x - s.gx
        const y = pointer.y - s.gy
        s.moved += Math.hypot(x - b.x, y - b.y)
        b.dq += clamp((x - b.x) * 0.25, -3, 3)
        b.x = x
        b.y = y
        b.a = clamp(pointer.vx * 0.0006, -0.7, 0.7)
        if (!pointer.down) {
          s.held = null
          b.state = 2
          b.deep = 0
          b.vx = clamp(pointer.vx, -1500, 1500)
          b.vy = clamp(pointer.vy, -1600, 1200)
          if (s.moved < 6) {
            const o = boxes[(Math.random() * boxes.length) | 0]
            if (reduced && o) {
              b.x = o.x + o.w / 2
              b.y = o.y + o.h / 2
            } else lob(b, w, o)
          }
          if (reduced) burst(b, under(b.x, b.y))
        }
      } else {
        busy = true
        b.vy += G * dt
        const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 8))
        for (let i = 0; i < n && b.state === 2; i++) {
          b.x += (b.vx * dt) / n
          b.y += (b.vy * dt) / n
          const box = under(b.x, b.y)
          if (box) b.deep += (Math.hypot(b.vx, b.vy) * dt) / n + 2
          if (box && (reduced || b.deep > Math.min(box.h * 0.4, 80))) burst(b, box)
          else if (b.x < size || b.x > w - size || b.y < size || (b.y > floor - size && b.vy > 0)) {
            b.x = clamp(b.x, size, w - size)
            b.y = clamp(b.y, size, floor)
            burst(b)
          }
        }
        b.a += b.vx * dt * 0.006
      }
      if (!reduced) {
        b.dq += (-b.q * 420 - b.dq * 7) * dt
        b.q = clamp(b.q + b.dq * dt, -0.32, 0.32)
        if (Math.abs(b.q) + Math.abs(b.dq) * 0.05 > 0.004) busy = true
      }
    }

    /* splats, clipped to their element */
    for (let i = s.splats.length - 1; i >= 0; i--) {
      const k = s.splats[i]
      const b = boxes.find((o) => o.el === k.el)
      k.age += dt
      const wet = drySeconds ? clamp((drySeconds - k.age) / (drySeconds * 0.35), 0, 1) : 1
      if (!b || wet <= 0) {
        s.splats.splice(i, 1)
        continue
      }
      if (drySeconds || k.age < 4) busy = true
      const grow = reduced ? 1 : 1 - Math.exp(-k.age * 20)
      const r = k.r * grow
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(b.x, b.y, b.w, b.h, b.round)
      ctx.clip()
      ctx.translate(b.x + k.x, b.y + k.y)
      const outline = (m: number) => {
        ctx.beginPath()
        const n = k.shape.length
        for (let j = 0; j <= n; j++) {
          const a = (j / n) * TAU
          const e = ((j + 0.5) / n) * TAU
          const p = k.shape[j % n] * r * m
          const p2 = ((k.shape[j % n] + k.shape[(j + 1) % n]) / 2) * r * m
          if (j) ctx.quadraticCurveTo(Math.cos(a) * p, Math.sin(a) * p, Math.cos(e) * p2, Math.sin(e) * p2)
          else ctx.moveTo(Math.cos(e) * p2, Math.sin(e) * p2)
        }
      }
      ctx.fillStyle = ctx.strokeStyle = k.c
      ctx.globalAlpha = 0.7 * wet
      outline(1)
      // loose drops beyond the arms, and drips running down
      for (let j = 0; j < k.shape.length; j += 4) {
        const a = (j / k.shape.length) * TAU
        const p = r * (k.shape[j] + 0.24)
        ctx.moveTo(Math.cos(a) * p + 5, Math.sin(a) * p)
        ctx.arc(Math.cos(a) * p, Math.sin(a) * p, r * 0.05 + (j % 3), 0, TAU)
      }
      const run = reduced ? 1 : 1 - Math.exp(-k.age * 0.8)
      for (let j = 0; j < k.drips.length; j += 3) {
        const x = k.drips[j] * r
        const y = r * 0.4 + k.drips[j + 1] * r * run
        ctx.roundRect(x - k.drips[j + 2], 0, k.drips[j + 2] * 2, y, k.drips[j + 2])
      }
      ctx.fill()
      // thicker in the middle, with a wet highlight
      ctx.globalAlpha = 0.45 * wet
      outline(0.7)
      ctx.fill()
      ctx.globalAlpha = 0.65 * wet * clamp(1.2 - k.age / 6, 0.15, 1)
      ctx.strokeStyle = '#fff'
      ctx.lineCap = 'round'
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.arc(0, 0, r * 0.42, 3.5, 4.5)
      ctx.stroke()
      ctx.restore()
    }
    ctx.globalAlpha = 1

    for (let i = s.drops.length - 1; i >= 0; i--) {
      const d = s.drops[i]
      d.life -= dt
      d.vy += 800 * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      if (d.life <= 0) {
        s.drops.splice(i, 1)
        continue
      }
      ctx.globalAlpha = Math.min(1, d.life * 4, Math.max(0, (h - d.y) / 24))
      ctx.fillStyle = d.c
      ctx.beginPath()
      ctx.ellipse(d.x, d.y, d.r, d.r * (1 + Math.min(0.9, Math.abs(d.vy) / 700)), Math.atan2(-d.vx, d.vy), 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    const balloon = (b: Balloon) => {
      const c = hues[b.i]
      ctx.save()
      ctx.translate(b.x, b.y + (b.state ? 0 : size * b.q * 0.8))
      ctx.rotate(b.a)
      ctx.scale(1 + b.q, 1 - b.q)
      const g = ctx.createRadialGradient(-size * 0.35, -size * 0.35, size * 0.1, 0, 0, size * 1.15)
      g.addColorStop(0, 'rgba(255,255,255,.75)')
      g.addColorStop(0.35, 'rgba(255,255,255,.12)')
      g.addColorStop(0.75, 'rgba(0,0,0,.06)')
      g.addColorStop(1, 'rgba(20,0,40,.5)')
      ctx.beginPath()
      // heavy with water: fuller at the bottom, knot at the top
      ctx.moveTo(0, -size * 1.12)
      ctx.bezierCurveTo(size * 0.62, -size * 1.05, size * 1.02, -size * 0.4, size, size * 0.12)
      ctx.bezierCurveTo(size * 0.98, size * 0.72, size * 0.5, size, 0, size)
      ctx.bezierCurveTo(-size * 0.5, size, -size * 0.98, size * 0.72, -size, size * 0.12)
      ctx.bezierCurveTo(-size * 1.02, -size * 0.4, -size * 0.62, -size * 1.05, 0, -size * 1.12)
      ctx.fillStyle = c
      ctx.globalAlpha = 0.94
      ctx.fill()
      ctx.fillStyle = g
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.moveTo(0, -size * 1.05)
      ctx.lineTo(size * 0.24, -size * 1.4)
      ctx.quadraticCurveTo(0, -size * 1.28, -size * 0.24, -size * 1.4)
      ctx.fill()
      ctx.fillStyle = 'rgba(0,0,0,.22)'
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.85)'
      ctx.beginPath()
      ctx.ellipse(-size * 0.42, -size * 0.42, size * 0.13, size * 0.26, 0.6, 0, TAU)
      ctx.fill()
      ctx.restore()
    }

    /* the tray: back edge, balloons, front edge */
    const half = (hues.length * step) / 2 + 14
    const board = (y: number, tall: number, dark: number) => {
      ctx.fillStyle = trayColor
      ctx.beginPath()
      ctx.roundRect(w / 2 - half, y, half * 2, tall, 4)
      ctx.fill()
      ctx.fillStyle = `rgba(20,8,0,${dark})`
      ctx.fill()
    }
    board(floor - size * 0.9, size * 0.9, 0.45)
    for (const b of s.balls) if (!b.state && b.gone <= 0) balloon(b)
    board(floor - size * 0.5, size * 0.5 + 12, 0)
    ctx.fillStyle = 'rgba(255,255,255,.22)'
    ctx.fillRect(w / 2 - half + 3, floor - size * 0.5 + 1, half * 2 - 6, 1.5)
    ctx.strokeStyle = 'rgba(30,10,0,.3)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    for (let i = 0; i < 3; i++) {
      const y = floor - size * 0.5 + 6 + i * 5
      ctx.moveTo(w / 2 - half + 12 + i * 17, y)
      ctx.quadraticCurveTo(w / 2, y + (i - 1) * 3, w / 2 + half - 30 + i * 9, y)
    }
    ctx.stroke()
    for (const b of s.balls) if (b.state) balloon(b)
    return !reduced && (busy || s.drops.length > 0)
  }

  /** Throw it in an arc so that it comes down on an element. */
  const lob = (b: Balloon, w: number, box?: { x: number; y: number; w: number; h: number }) => {
    const tx = box ? box.x + box.w * rand(0.3, 0.7) : w / 2
    const ty = box ? box.y + box.h * 0.45 : 60
    b.vx = (tx - b.x) / 0.55
    b.vy = (ty - b.y) / 0.55 - G * 0.275
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(
    () => () => {
      s.balls = []
      s.drops = []
      s.splats = []
      s.held = null
    },
    [enabled],
  )

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={PAD} className={className} style={{ paddingBottom: ROW, minWidth: 260, ...style }}>
      {children}
      {enabled &&
        hues.map((_, i) => (
          <button
            key={i}
            type="button"
            data-toy=""
            aria-label={`Throw water balloon ${i + 1} of ${hues.length}`}
            onPointerDown={(e) => {
              const b = s.balls[i]
              if (e.button || !b || b.state || b.gone > 0) return
              b.state = 1
              s.held = b
              s.moved = 0
              const c = ref.current!.getBoundingClientRect()
              s.gx = e.clientX - c.left - b.x
              s.gy = e.clientY - c.top - b.y
            }}
            onClick={(e) => {
              const b = s.balls[i]
              if (e.detail || !b || b.state || b.gone > 0) return
              const c = ref.current!.getBoundingClientRect()
              const r = pick(aims())?.getBoundingClientRect()
              const box = r && { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height }
              if (matchMedia('(prefers-reduced-motion: reduce)').matches && box) {
                b.x = box.x + box.w / 2
                b.y = box.y + box.h / 2
              } else lob(b, c.width, box)
              b.state = 2
              b.deep = 0
              wake()
            }}
            style={{
              position: 'absolute',
              bottom: 12,
              left: `calc(50% + ${(i - (hues.length - 1) / 2) * size * 2.12 - size * 1.06}px)`,
              width: size * 2.12,
              height: size * 2.5,
              padding: 0,
              border: 0,
              background: 'none',
              cursor: 'grab',
              touchAction: 'none',
              zIndex: 2,
            }}
          />
        ))}
    </AnticHost>
  )
}
