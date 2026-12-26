import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface FootprintStepTrailProps extends AnticProps {
  /** The page or area to walk on. */
  children: ReactNode
  /** Whose feet: bare feet, boots, cat paws or a bird. Default `'bare'`. */
  feet?: 'bare' | 'boot' | 'paw' | 'bird'
  /** Colour of the prints. */
  color?: string
  /** Length of one print in px. Default 36. */
  size?: number
  /** Length of a walking step in px. Running makes it longer. Default 42. */
  stride?: number
  /** Seconds a print lasts. Default 4. */
  life?: number
  className?: string
  style?: CSSProperties
}

interface Print {
  x: number
  y: number
  a: number
  side: number
  age: number
  /** 1 for a step, more for a stomp. */
  deep: number
}
interface Dust {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  life: number
}

const MAX_PRINTS = 90
const MAX_DUST = 60

/** One left print, one unit long, toes towards -y. The big toe is on the right. */
const SHAPES: Record<string, (c: CanvasRenderingContext2D) => void> = {
  bare(c) {
    c.moveTo(0.02, -0.24)
    c.bezierCurveTo(0.2, -0.24, 0.19, -0.06, 0.13, 0.08)
    c.bezierCurveTo(0.09, 0.18, 0.13, 0.25, 0.12, 0.35)
    c.bezierCurveTo(0.1, 0.53, -0.13, 0.53, -0.14, 0.34)
    c.bezierCurveTo(-0.15, 0.2, -0.17, 0.12, -0.19, -0.02)
    c.bezierCurveTo(-0.21, -0.17, -0.13, -0.24, 0.02, -0.24)
    for (const [x, y, r] of [[0.12, -0.35, 0.082], [-0.02, -0.38, 0.056], [-0.12, -0.345, 0.05], [-0.195, -0.28, 0.044], [-0.245, -0.2, 0.038]]) {
      c.moveTo(x + r, y)
      c.ellipse(x, y, r, r * 1.2, 0, 0, TAU)
    }
  },
  boot(c) {
    // treads: bars cut across the sole, then a separate heel
    for (let i = 0; i < 6; i++) {
      const y = -0.46 + i * 0.1
      const half = [0.11, 0.17, 0.19, 0.185, 0.16, 0.13][i]
      c.roundRect(-half - 0.02, y, half * 2, 0.07, 0.03)
    }
    c.roundRect(-0.14, 0.2, 0.25, 0.09, 0.03)
    c.roundRect(-0.14, 0.32, 0.25, 0.15, 0.06)
  },
  paw(c) {
    c.moveTo(0, -0.08)
    c.bezierCurveTo(0.17, -0.08, 0.34, 0.2, 0.24, 0.32)
    c.bezierCurveTo(0.16, 0.41, 0.08, 0.32, 0, 0.32)
    c.bezierCurveTo(-0.08, 0.32, -0.16, 0.41, -0.24, 0.32)
    c.bezierCurveTo(-0.34, 0.2, -0.17, -0.08, 0, -0.08)
    for (const [x, y, a] of [[-0.31, -0.06, -0.5], [-0.12, -0.27, -0.12], [0.12, -0.27, 0.12], [0.31, -0.06, 0.5]]) {
      c.moveTo(x, y)
      c.ellipse(x, y, 0.09, 0.13, a, 0, TAU)
    }
  },
  bird(c) {
    for (const [a, l] of [[-0.62, 0.52], [0, 0.6], [0.62, 0.52], [Math.PI, 0.32]]) {
      const x = Math.sin(a)
      const y = -Math.cos(a)
      c.moveTo(-y * 0.045, 0.1 + x * 0.045)
      c.lineTo(x * l, 0.1 + y * l)
      c.lineTo(y * 0.045, 0.1 - x * 0.045)
      c.arc(0, 0.1, 0.06, 0, TAU)
    }
  },
}

/**
 * Someone invisible walks under your pointer: left, right, left, right. Hurry
 * and they run, with a longer stride and dust at their heels. Stop and they
 * stand still with their feet together. Click and they stomp.
 */
export function FootprintStepTrail({
  children,
  feet = 'bare',
  color = '#e6b877',
  size = 36,
  stride = 42,
  life = 4,
  className,
  style,
  ...schedule
}: FootprintStepTrailProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({ prints: [] as Print[], dust: [] as Dust[], x: -1, y: 0, a: 0, side: 1, gone: 0, still: 0, stand: 2, down: false, met: false, w: 0 }).current

  const step = (x: number, y: number, deep = 1) => {
    s.side = -s.side
    const gap = size * (feet === 'bird' ? 0.42 : 0.3) * deep ** 1.6
    if (s.prints.length >= MAX_PRINTS) s.prints.shift()
    s.prints.push({ x: x + Math.cos(s.a) * gap * s.side, y: y + Math.sin(s.a) * gap * s.side, a: s.a, side: s.side, age: 0, deep })
  }
  const puff = (x: number, y: number, n: number, v: number) => {
    for (let i = 0; i < n && s.dust.length < MAX_DUST; i++) {
      const a = rand(0, TAU)
      s.dust.push({ x, y, vx: Math.cos(a) * v * rand(0.4, 1), vy: Math.sin(a) * v * rand(0.3, 0.8), r: size * rand(0.05, 0.13), life: 1 })
    }
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    if (w < 20 || h < 20) return false // hidden for now: keep everything where it is
    const { prints, dust } = s
    ctx.clearRect(0, 0, w, h)
    if (!s.met && pointer.inside) {
      s.met = true
      s.x = -1
    }
    if (!s.met) {
      // somebody has been here already
      if (w !== s.w) {
        prints.length = 0
        const n = Math.min(40, Math.floor((w * 0.86) / stride))
        for (let i = 0; i <= n; i++) {
          const u = i / n
          s.a = Math.atan2(Math.cos(u * 5.5) * 5.5 * 0.17 * h, w * 0.86) + Math.PI / 2
          step(w * (0.07 + 0.86 * u), h * (0.5 + 0.17 * Math.sin(u * 5.5)))
        }
        for (const p of prints) p.age = 1
      }
    } else {
      for (const p of prints) p.age += dt
      while (prints.length && prints[0].age > life) prints.shift()
    }
    s.w = w

    if (pointer.inside) {
      if (s.x < 0 || (pointer.down && !s.down && Math.hypot(pointer.x - s.x, pointer.y - s.y) > 60)) {
        s.x = pointer.x
        s.y = pointer.y
      }
      let dx = pointer.x - s.x
      let dy = pointer.y - s.y
      let d = Math.hypot(dx, dy)
      const speed = Math.hypot(pointer.vx, pointer.vy)
      const reach = stride * (1 + clamp(speed / 900, 0, 1.6))
      if (d > 1.5) s.still = 0
      else s.still += dt
      // walk the whole way, even when the pointer jumps a long distance in one frame
      for (let n = 0; d >= reach && n < 24; n++) {
        const turn = Math.atan2(dy, dx) + Math.PI / 2
        // `s.a` is the way they face; feet stand to the left and right of it
        s.a = turn
        s.x += (dx / d) * reach
        s.y += (dy / d) * reach
        step(s.x, s.y)
        if (speed > 900 && !reduced) puff(s.x, s.y, 3, 60)
        s.stand = 0
        dx = pointer.x - s.x
        dy = pointer.y - s.y
        d = Math.hypot(dx, dy)
      }
      if (s.stand < 2 && speed < 60) {
        // stopped: bring the feet together
        s.gone += dt
        if (s.gone > 0.13) {
          s.gone = 0
          const last = prints[prints.length - 1]
          // the leading foot is already here: only the other one has to catch up
          s.stand += last && Math.hypot(last.x - pointer.x, last.y - pointer.y) < size * 0.6 ? 2 : 1
          s.x = pointer.x
          s.y = pointer.y
          step(s.x, s.y)
        }
      } else s.gone = 0
      if (pointer.down && !s.down) {
        s.x = pointer.x
        s.y = pointer.y
        step(s.x, s.y, 1.35)
        step(s.x, s.y, 1.35)
        s.stand = 2
        if (!reduced) puff(s.x, s.y, 18, 190)
      }
    } else s.x = -1
    s.down = pointer.down

    const trace = SHAPES[feet] ?? SHAPES.bare
    for (const p of prints) {
      const land = reduced ? 1 : clamp(p.age / 0.13, 0, 1)
      const k = size * (1 + (1 - land) * 0.45) * p.deep
      const fade = clamp((life - p.age) / (life * 0.45), 0, 1) * land
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a + p.side * 0.13)
      // a pressed-in print: light catches the far lip, the near side is in shade
      const c = Math.cos(p.a)
      const sn = Math.sin(p.a)
      ctx.scale(-p.side * k, k)
      const shape = (off: number, fill: string, alpha: number) => {
        ctx.save()
        ctx.translate((-p.side * sn * off) / k, (c * off) / k)
        ctx.beginPath()
        trace(ctx)
        ctx.fillStyle = fill
        ctx.globalAlpha = alpha * fade
        ctx.fill()
        ctx.restore()
      }
      shape(1.4 * p.deep, '#fff', 0.42)
      shape(-0.9 * p.deep, '#000', 0.4)
      shape(0, color, 1)
      ctx.restore()
    }

    ctx.fillStyle = color
    for (let i = dust.length - 1; i >= 0; i--) {
      const p = dust[i]
      p.life -= dt * 2.2
      if (p.life <= 0) {
        dust.splice(i, 1)
        continue
      }
      p.vx *= 1 - 5 * dt
      p.vy *= 1 - 5 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = p.life * 0.5
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r * (2.2 - p.life), 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    return s.met && (prints.length > 0 || dust.length > 0 || s.stand < 2)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
