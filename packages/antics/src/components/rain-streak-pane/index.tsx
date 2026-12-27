import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface RainStreakPaneProps extends AnticProps {
  /** The card seen through the wet glass. */
  children?: ReactNode
  /** How hard it rains, 0 (dry) to 3. Default 1. */
  rain?: number
  /** Size of the drops, 0.5 to 2. Default 1. */
  size?: number
  /** Width of your finger on the glass in px. Default 36. */
  finger?: number
  /** Tint of the drops. Default `"#a9d4ff"`. */
  color?: string
  /** Corner radius of the pane in px. Default 14. */
  radius?: number
  className?: string
  style?: CSSProperties
}

interface Drop {
  x: number
  y: number
  r: number
  /** Falling speed; 0 while it clings. */
  v: number
  /** Drawn length over width. */
  long: number
  /** Distance to the next bead it leaves behind. */
  shed: number
  sway: number
}

const { min, max, hypot, sin, PI } = Math
const MAX = 240
const BELOW = 70
const HEAVY = 8.5 // radius at which a drop lets go of the glass

/**
 * Rain on glass, in front of your card. Beads gather, merge and run. Wipe
 * across the pane and the drops pile up in front of your finger, then pour down
 * as one fat rivulet. Knock on the glass and everything near lets go at once.
 */
export function RainStreakPane({
  children,
  rain = 1,
  size = 1,
  finger = 36,
  color = '#a9d4ff',
  radius = 14,
  className,
  style,
  ...schedule
}: RainStreakPaneProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    drops: [] as Drop[],
    w: 0,
    spawn: 0,
    lx: -1e4,
    ly: 0,
    was: false,
    /** Water gathered by the finger, as a drop that rides along. */
    herd: null as Drop | null,
    still: 0,
    knock: { x: 0, y: 0, age: 9 },
    sprite: null as HTMLCanvasElement | null,
    tint: '',
  }).current

  const bead = (x: number, y: number, r: number): Drop => ({ x, y, r, v: 0, long: 1, shed: rand(8, 26), sway: rand(0, 7) })

  const draw = ({ ctx, w, h, dt, pointer: p, reduced, readColor }: Frame) => {
    const floor = h - BELOW
    if (w < 20 || floor < 20) return false
    const tint = readColor(color)
    if (s.tint !== tint || !s.sprite) {
      s.tint = tint
      s.sprite = lens(tint)
    }
    if (s.w !== w) {
      s.w = w
      s.drops = Array.from({ length: min(130, (w * floor) / 900) | 0 }, () => bead(rand(4, w - 4), rand(4, floor - 4), (1.3 + 5.5 * rand() ** 2.2) * size))
    }
    const heavy = HEAVY * size
    const run = (d: Drop) => {
      d.v ||= 30
    }

    /* a knock on the glass */
    const inside = p.inside && p.y < floor
    if (p.down && !s.was && inside) {
      s.knock = { x: p.x, y: p.y, age: 0 }
      for (const d of s.drops) {
        const far = hypot(d.x - p.x, d.y - p.y)
        if (far > 150) continue
        if (d.r > 2 * size) {
          d.r = max(d.r, heavy * (0.75 + 0.25 * (1 - far / 150)))
          if (!reduced) run(d)
        }
        d.x += (rand(-1, 1) * 160) / (far + 40)
      }
      if (reduced) s.drops = s.drops.filter((d) => hypot(d.x - p.x, d.y - p.y) > 150)
    }
    s.was = p.down

    /* the finger: everything along its path since the last frame is swept up */
    const mx = p.x - s.lx
    const my = p.y - s.ly
    const moved = hypot(mx, my)
    if (inside && moved > 0.5 && moved < 700) {
      const l2 = mx * mx + my * my
      let area = 0
      s.drops = s.drops.filter((d) => {
        const u = clamp(((d.x - s.lx) * mx + (d.y - s.ly) * my) / l2, 0, 1)
        if (hypot(d.x - s.lx - mx * u, d.y - s.ly - my * u) > finger * 0.5 + d.r) return true
        area += d.r ** 3
        return false
      })
      if (area) {
        s.herd ??= bead(p.x, p.y, 0)
        s.herd.r = min(19 * size, Math.cbrt(s.herd.r ** 3 + area))
      }
      s.still = 0
    } else s.still += dt
    s.lx = p.x
    s.ly = p.y
    const herd = s.herd
    if (herd) {
      const k = min(1, dt * 26)
      herd.x += (clamp(p.x, 6, w - 6) - herd.x) * k
      herd.y += (clamp(p.y, 0, floor) + finger * 0.5 - herd.y) * k
      if (s.still > 0.2 || !inside || herd.r > 18 * size || reduced) {
        if (herd.r > 2 && !reduced) {
          s.drops.push(herd)
          run(herd)
          herd.v = 120
        }
        s.herd = null
      }
    }

    if (!reduced) {
      s.spawn += dt * rain * (w * floor) * 0.00028
      while (s.spawn > 1) {
        s.spawn--
        if (s.drops.length < MAX) s.drops.push(bead(rand(3, w - 3), rand(3, floor - 3), rand(1.3, 4.5) * size))
      }
      s.drops = s.drops.filter((d) => {
        if (!d.v) {
          if (rain > 0) d.r += dt * rain * 0.12 * size
          if (d.r > heavy) run(d)
          return true
        }
        const inAir = d.y > floor
        d.v += (inAir ? 1500 : (60 + d.r * 40 - d.v) * 3) * dt
        const dy = d.v * dt
        d.y += dy
        if (!inAir) d.x = clamp(d.x + sin(d.y * 0.045 + d.sway) * dy * 0.16, 3, w - 3)
        d.long += (1 + min(1.5, d.v / 260) - d.long) * min(1, dt * 8)
        d.shed -= dy
        if (d.shed < 0 && !inAir && s.drops.length < MAX) {
          // leaves beads behind and gets smaller
          d.shed = rand(9, 30)
          const r = d.r * rand(0.16, 0.34)
          s.drops.push(bead(d.x + rand(-1, 1), d.y - d.r * d.long - 2, r))
          d.r = Math.cbrt(max(0, d.r ** 3 - r ** 3 * 1.5))
        }
        if (d.r < heavy * 0.42) d.v = 0
        return d.y < h + 12
      })
      /* running drops swallow what they touch */
      for (const d of s.drops) {
        if (!d.v || !d.r) continue
        for (const o of s.drops) {
          if (o === d || !o.r || o.y > floor || o.y < d.y - d.r || hypot(o.x - d.x, o.y - d.y) > d.r + o.r) continue
          d.x += ((o.x - d.x) * o.r ** 3) / (d.r ** 3 + o.r ** 3)
          d.r = min(19 * size, Math.cbrt(d.r ** 3 + o.r ** 3))
          o.r = 0
        }
      }
      s.drops = s.drops.filter((d) => d.r > 0)
    }

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(0, 0, w, floor, radius)
    ctx.rect(0, floor - 1, w, BELOW + 1)
    ctx.clip()
    const shine = ctx.createLinearGradient(0, 0, w, floor)
    shine.addColorStop(0, 'rgba(255,255,255,.1)')
    shine.addColorStop(0.35, 'rgba(255,255,255,.015)')
    shine.addColorStop(0.36, 'rgba(255,255,255,.05)')
    shine.addColorStop(0.55, 'rgba(255,255,255,0)')
    ctx.fillStyle = shine
    ctx.fillRect(0, 0, w, floor)
    const sprite = s.sprite
    const stamp = (d: Drop) => {
      const a = d.r * 1.15
      const b = a * d.long
      ctx.globalAlpha = clamp((h - d.y) / 50, 0, 1)
      ctx.drawImage(sprite, d.x - a, d.y - b * 1.25, a * 2, b * 2.2)
    }
    for (const d of s.drops) stamp(d)
    if (s.herd) stamp(s.herd)
    ctx.globalAlpha = 1
    const k = s.knock
    if (k.age < 0.45 && !reduced) {
      k.age += dt
      const u = min(1, k.age / 0.45)
      ctx.strokeStyle = color
      ctx.lineWidth = 3 * (1 - u) + 0.1
      ctx.globalAlpha = 0.7 * (1 - u)
      ctx.beginPath()
      ctx.arc(k.x, k.y, 12 + 130 * (1 - (1 - u) ** 3), 0, 7)
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    ctx.restore()
    return !reduced && (rain > 0 || !!s.herd || k.age < 0.45 || s.drops.some((d) => d.v))
  }

  const { ref } = useAnticCanvas(draw, enabled)
  return (
    <AnticHost
      canvasRef={ref}
      bleed={[0, 0, BELOW, 0]}
      className={className}
      style={{ touchAction: 'pan-y', userSelect: 'none', WebkitUserSelect: 'none', ...style }}
    >
      {children}
    </AnticHost>
  )
}

/** One drop of water, drawn once: dark at the top, bright at the bottom, like a tiny upside-down world. */
function lens(color: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')!
  const shape = () => {
    x.beginPath()
    x.moveTo(32, 3)
    x.bezierCurveTo(44, 8, 60, 24, 60, 39)
    x.bezierCurveTo(60, 54, 47, 61, 32, 61)
    x.bezierCurveTo(17, 61, 4, 54, 4, 39)
    x.bezierCurveTo(4, 24, 20, 8, 32, 3)
  }
  shape()
  x.globalAlpha = 0.4
  x.fillStyle = color
  x.fill()
  x.globalAlpha = 1
  const g = x.createLinearGradient(20, 4, 36, 62)
  g.addColorStop(0, 'rgba(4,10,30,.62)')
  g.addColorStop(0.5, 'rgba(120,160,220,.12)')
  g.addColorStop(1, 'rgba(255,255,255,.9)')
  x.fillStyle = g
  x.fill()
  x.save()
  x.clip()
  x.lineWidth = 7
  x.strokeStyle = 'rgba(3,8,26,.4)'
  shape()
  x.stroke()
  x.restore()
  x.fillStyle = '#fff'
  x.beginPath()
  x.ellipse(22, 25, 5.5, 8.5, 0.55, 0, PI * 2)
  x.fill()
  return c
}
