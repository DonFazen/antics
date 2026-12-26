import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface MysteryEggCrackProps extends AnticProps {
  /** What hatches out of the egg. */
  children: ReactNode
  /** Cracks made by your app, for example tasks done. Taps add to it. Default 0. */
  cracks?: number
  /** Cracks needed to hatch. Default 5. */
  steps?: number
  /** Let taps crack the egg too. Default true. */
  tap?: boolean
  /** Height of the egg in px. Default 190. */
  size?: number
  /** Shell colour. Default `"#bfe3e0"`. */
  color?: string
  /** Colour of the speckles. Default `"#5b8f97"`. */
  speckle?: string
  /** Light that shows through the cracks. Default `"#ffc53d"`. */
  glow?: string
  /** Change it for a new egg. */
  resetKey?: string | number
  /** Called when the egg opens. */
  onHatch?: () => void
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
  r: number
  lit: boolean
}

const TOP = 150
const SIDE = 200
const FOOT = 40
const { abs, exp, min, PI, sin } = Math
/** Where the shell will break: a ragged line across a 1 by 1 egg, x from the middle. */
const CRACK = [
  [-0.52, -0.02], [-0.42, 0.03], [-0.35, -0.06], [-0.26, 0.05], [-0.18, -0.04], [-0.09, 0.05], [0, -0.05],
  [0.08, 0.05], [0.16, -0.05], [0.25, 0.04], [0.33, -0.06], [0.42, 0.02], [0.52, -0.03],
] as const
const BRANCH = [
  [6, 0.04, -0.17, -0.02, -0.26], [3, -0.24, 0.17, -0.18, 0.24], [9, 0.29, 0.14, 0.24, 0.22],
  [4, -0.2, -0.16, -0.27, -0.24], [8, 0.2, -0.18, 0.27, -0.23],
] as const
const SPOTS = [
  [-0.2, -0.24, 0.035], [0.12, -0.32, 0.024], [0.25, -0.12, 0.04], [-0.3, 0.02, 0.028], [-0.07, -0.13, 0.02], [0.05, 0.13, 0.042],
  [-0.22, 0.22, 0.036], [0.24, 0.2, 0.026], [-0.03, 0.34, 0.03], [0.33, 0.06, 0.02], [-0.12, 0.09, 0.018], [0.14, 0.37, 0.018],
] as const

/**
 * A speckled egg that rocks when you brush it. Every tap or finished action
 * cracks it further and lets out more light, until the shell bursts open.
 */
export function MysteryEggCrack({
  children,
  cracks = 0,
  steps = 5,
  tap = true,
  size = 190,
  color = '#bfe3e0',
  speckle = '#5b8f97',
  glow = '#ffc53d',
  resetKey,
  onHatch,
  className,
  style,
  ...schedule
}: MysteryEggCrackProps) {
  const enabled = useEnabled(schedule)
  const hit = useRef<HTMLButtonElement | null>(null)
  const inside = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    taps: 0,
    seen: 0, // cracks already shown
    line: 0, // how far the crack has run, 0 to 1
    a: 0.05,
    va: 0,
    jolt: 0,
    age: -1, // seconds since it hatched
    rise: 0,
    vrise: 0,
    cap: { x: 0, y: 0, vx: 0, vy: 0, a: 0, spin: 0, rest: false },
    shards: [] as Shard[],
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const { cap } = s
    const H = size
    const W = H * 0.78
    const cx = w / 2
    const floor = h - FOOT
    const total = min(steps, cracks + s.taps)
    ctx.clearRect(0, 0, w, h)

    if (total > s.seen) {
      s.jolt = 1
      s.va += (Math.random() < 0.5 ? -1 : 1) * 3.4
      if (!reduced) for (let i = 0; i < 5; i++) chip(cx + rand(-0.2, 0.2) * W, floor - H * 0.48, 0.5, H)
      if (total >= steps && s.age < 0) {
        s.age = 0
        cap.vy = -H * 3.6
        cap.vx = rand(0.5, 0.75) * H * (Math.random() < 0.5 ? -1 : 1)
        cap.spin = cap.vx * 0.045
        if (reduced) {
          s.rise = 1
          s.age = 9 // skip to the open egg
          cap.rest = true
          cap.x = H * 0.82
          cap.y = H * 0.5
          cap.a = PI
        } else for (let i = 0; i < 44; i++) chip(cx + rand(-0.4, 0.4) * W, floor - H * 0.5, 1, H, i % 3 === 0)
        onHatch?.()
      }
    }
    s.seen = total
    const open = s.age >= 0
    const goal = total / steps
    s.line += (goal - s.line) * (reduced ? 1 : min(1, dt * 16))

    /* rocking about the bottom, pushed by the pointer */
    if (pointer.inside && !open && abs(pointer.x - cx) < W / 2 && abs(pointer.y - floor + H / 2) < H / 2) s.va += clamp(pointer.vx, -900, 900) * 0.022 * dt * 3
    s.va += (-s.a * 70 - s.va * 2.6) * dt
    s.a = clamp(s.a + s.va * dt, -0.4, 0.4)
    if (reduced) s.a = 0
    s.jolt *= exp(-dt * 9)

    if (open) {
      s.age += dt
      s.vrise += ((1 - s.rise) * 75 - s.vrise * 8) * dt
      s.rise += s.vrise * dt
      if (!cap.rest) {
        cap.vy += 1700 * dt
        cap.x += cap.vx * dt
        cap.y += cap.vy * dt
        cap.a += cap.spin * dt
        // the cap lands on the floor and settles upside down, like a cup
        const ground = H * 0.5
        if (cap.y > ground && cap.vy > 0) {
          cap.y = ground
          cap.vy *= -0.35
          cap.vx *= 0.45
          cap.spin *= 0.3
          if (abs(cap.vy) < 60) cap.vy = 0
        }
        if (cap.y > ground - 2 && !cap.vy) {
          cap.vx *= exp(-dt * 6)
          // roll clear of the lower half
          const side = (cap.x < 0 ? -0.82 : 0.82) * H
          if (abs(cap.x) < abs(side)) cap.x += (side - cap.x) * min(1, dt * 7)
          const to = Math.round((cap.a - PI) / (2 * PI)) * 2 * PI + PI
          cap.a += (to - cap.a) * min(1, dt * 8)
          if (abs(to - cap.a) < 0.02 && abs(cap.vx) < 2 && abs(cap.x) > H * 0.81) cap.rest = true
        }
      }
    }
    if (hit.current) hit.current.style.display = open ? 'none' : ''
    const el = inside.current
    if (el) {
      el.style.visibility = open ? 'visible' : 'hidden'
      el.style.transform = `translate(-50%,${((1 - s.rise) * H * 0.42).toFixed(1)}px) scale(${(0.3 + 0.7 * s.rise).toFixed(3)})`
      el.style.clipPath = s.rise < 0.8 ? `inset(-40px -40px ${clamp((0.8 - s.rise) * 90, 0, 100).toFixed(1)}% -40px)` : ''
    }

    ctx.fillStyle = 'rgba(0,0,0,.35)'
    ctx.beginPath()
    ctx.ellipse(cx, floor, W * 0.42, 9, 0, 0, 7)
    ctx.fill()

    if (open) {
      // light pouring out of the shell
      const g = ctx.createRadialGradient(cx, floor - H * 0.45, 4, cx, floor - H * 0.45, H * 0.6)
      g.addColorStop(0, glow)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.globalAlpha = 0.12 + 0.75 * exp(-s.age * 2.4)
      ctx.fillStyle = g
      ctx.fillRect(cx - H, floor - H * 1.45, H * 2, H * 1.45)
      ctx.globalAlpha = 1
    }

    const egg = (part: number) => {
      ctx.save()
      if (part) {
        // keep one side of the crack
        ctx.beginPath()
        for (const [x, y] of CRACK) ctx.lineTo(x * W, y * H)
        ctx.lineTo(W, part * H)
        ctx.lineTo(-W, part * H)
        ctx.closePath()
        ctx.clip()
      }
      shell(ctx, W, H)
      ctx.restore()
    }

    ctx.save()
    ctx.translate(cx + s.jolt * sin(s.jolt * 40) * 5, floor)
    ctx.rotate(s.a)
    ctx.translate(0, -H / 2)
    if (open) {
      // the hollow inside of the lower half
      ctx.fillStyle = '#fff6df'
      ctx.beginPath()
      ctx.ellipse(0, 0, W * 0.485, H * 0.055, 0, PI, 0)
      ctx.fill()
      egg(1)
    } else {
      egg(0)
      fissure(ctx, W, H)
    }
    ctx.restore()

    if (open) {
      ctx.save()
      ctx.translate(cx + cap.x, floor - H * 0.75 + cap.y)
      // turn about the middle of the cap, not of the whole egg
      ctx.rotate(cap.a)
      ctx.translate(0, H * 0.25)
      egg(-1)
      ctx.restore()
    }

    for (let i = s.shards.length - 1; i >= 0; i--) {
      const p = s.shards[i]
      p.vy += (p.lit ? 420 : 1300) * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.a += p.spin * dt
      if (p.y > floor + 6) {
        s.shards.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.globalAlpha = clamp((floor + 6 - p.y) / 30, 0, 1)
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a)
      ctx.fillStyle = p.lit ? glow : color
      ctx.beginPath()
      ctx.moveTo(-p.r, p.r * 0.6)
      ctx.lineTo(0, -p.r)
      ctx.lineTo(p.r, p.r * 0.4)
      ctx.lineTo(p.r * 0.1, p.r)
      ctx.fill()
      ctx.restore()
    }

    if (reduced) return false
    return (
      s.shards.length > 0 || abs(s.a) + abs(s.va) * 0.1 > 0.004 || abs(goal - s.line) > 0.002 || s.jolt > 0.02 ||
      (open && (!cap.rest || abs(1 - s.rise) + abs(s.vrise) > 0.01))
    )
  }

  const chip = (x: number, y: number, power: number, H: number, lit = false) =>
    s.shards.push({ x, y, vx: rand(-2, 2) * H * power, vy: rand(-3.4, -0.8) * H * power, a: rand(0, 6), spin: rand(-12, 12), r: rand(0.018, 0.05) * H, lit })

  const outline = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    ctx.beginPath()
    ctx.moveTo(0, -H / 2)
    ctx.bezierCurveTo(W * 0.34, -H / 2, W / 2, -H * 0.06, W / 2, H * 0.1)
    ctx.bezierCurveTo(W / 2, H * 0.36, W * 0.28, H / 2, 0, H / 2)
    ctx.bezierCurveTo(-W * 0.28, H / 2, -W / 2, H * 0.36, -W / 2, H * 0.1)
    ctx.bezierCurveTo(-W / 2, -H * 0.06, -W * 0.34, -H / 2, 0, -H / 2)
  }

  const shell = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    outline(ctx, W, H)
    ctx.fillStyle = color
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.fillStyle = speckle
    ctx.globalAlpha = 0.75
    for (const [x, y, r] of SPOTS) {
      ctx.beginPath()
      ctx.ellipse(x * H, y * H, r * H, r * H * 0.8, x * 5, 0, 7)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    const g = ctx.createRadialGradient(-W * 0.18, -H * 0.2, H * 0.04, 0, 0, H * 0.62)
    g.addColorStop(0, 'rgba(255,255,255,.75)')
    g.addColorStop(0.35, 'rgba(255,255,255,.12)')
    g.addColorStop(0.65, 'rgba(10,20,60,.08)')
    g.addColorStop(1, 'rgba(10,15,60,.62)')
    ctx.fillStyle = g
    ctx.fillRect(-W, -H, W * 2, H * 2)
    ctx.restore()
  }

  /** The crack so far, growing from the middle out, with light behind it. */
  const fissure = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    const p = s.line
    if (p < 0.01) return
    ctx.save()
    outline(ctx, W, H)
    ctx.clip()
    ctx.beginPath()
    for (const d of [-1, 1]) {
      const reach = p * 6.4
      ctx.moveTo(CRACK[6][0] * W, CRACK[6][1] * H)
      for (let i = 1; i <= 6 && i - 1 < reach; i++) {
        const u = min(1, reach - i + 1)
        const [ax, ay] = CRACK[6 + d * (i - 1)]
        const [bx, by] = CRACK[6 + d * i]
        ctx.lineTo((ax + (bx - ax) * u) * W, (ay + (by - ay) * u) * H)
      }
    }
    BRANCH.forEach(([at, x1, y1, x2, y2], i) => {
      const u = clamp(p * 6 - i, 0, 1)
      if (!u) return
      const [x, y] = CRACK[at]
      ctx.moveTo(x * W, y * H)
      ctx.lineTo((x + (x1 - x) * u) * W, (y + (y1 - y) * u) * H)
      if (u > 0.8) ctx.lineTo(x2 * W, y2 * H)
    })
    ctx.lineJoin = 'round'
    ctx.shadowColor = glow
    ctx.shadowBlur = 8 + p * 26
    ctx.strokeStyle = '#33302e'
    ctx.lineWidth = 2.5 + p * 4.5
    ctx.stroke()
    ctx.lineWidth = 0.6 + p * 3.6
    ctx.strokeStyle = glow
    ctx.stroke()
    ctx.restore()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(() => {
    s.taps = s.seen = s.line = s.rise = s.vrise = 0
    s.age = -1
    s.shards.length = 0
    s.cap = { x: 0, y: 0, vx: 0, vy: 0, a: 0, spin: 0, rest: false }
    s.va = 1.6
    wake()
  }, [resetKey, enabled])

  return (
    <AnticHost
      canvasRef={ref}
      bleed={[TOP, SIDE, FOOT, SIDE]}
      className={className}
      style={{ width: size * 0.78, height: size, margin: '0 auto', ...style }}
    >
      <div ref={inside} style={{ position: 'absolute', left: '50%', bottom: '52%', transform: 'translateX(-50%)', visibility: enabled ? 'hidden' : 'visible' }}>
        {children}
      </div>
      {enabled && tap && (
        <button
          ref={hit}
          type="button"
          aria-label="Tap the egg"
          onClick={() => {
            if (cracks + s.taps < steps) s.taps++
            wake()
          }}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            padding: 0,
            border: 0,
            borderRadius: '50%',
            background: 'none',
            cursor: 'pointer',
            pointerEvents: 'auto',
            touchAction: 'manipulation',
          }}
        />
      )}
    </AnticHost>
  )
}
