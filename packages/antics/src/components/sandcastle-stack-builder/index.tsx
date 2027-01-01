import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface SandcastleStackBuilderProps extends AnticProps {
  /** The element that gets a sandy top. */
  children?: ReactNode
  /** Width of the bucket, and so of a ground floor tower, in px. Default 50. */
  size?: number
  /** How many towers can be stacked before the next one brings them down. Default 3. */
  maxFloors?: number
  /** Seconds without building before a wave comes. 0 for never. Default 30. */
  tide?: number
  /** Change this number to send a wave right now. */
  wave?: number
  /** Start with a small castle already built. Default true. */
  starter?: boolean
  /** Sand colour. Default `"#e9c27b"`. */
  sand?: string
  /** Bucket colour. Default `"#ff5a5f"`. */
  bucket?: string
  /** Colours of the flags. */
  flagColors?: string[]
  className?: string
  style?: CSSProperties
}

interface Tower {
  x: number
  floors: number
  /** Falling down: 0 stands, 1 is flat. -1 until something hits it. */
  fall: number
  flag: number
}
interface Grain {
  x: number
  y: number
  vx: number
  vy: number
  r: number
}

const { min, max, abs, sin, cos, PI } = Math
const TOP = 210
const SIDE = 40
const BED = 13 // depth of the sand
const FLAGS = ['#3aa0ff', '#ffd23f', '#ff5a9e', '#3ecf8e']
const scale = (floor: number) => 0.8 ** floor

/**
 * A sandy ledge and a bucket that follows your cursor. Click to stamp out a
 * tower, click a tower to stack another on it, and the last floor gets a flag.
 * Neighbours are joined by a wall. One floor too many and it all comes down;
 * leave it alone and a wave washes the ledge smooth.
 */
export function SandcastleStackBuilder({
  children,
  size = 50,
  maxFloors = 3,
  tide = 30,
  wave,
  starter = true,
  sand = '#e9c27b',
  bucket = '#ff5a5f',
  flagColors = FLAGS,
  className,
  style,
  ...schedule
}: SandcastleStackBuilderProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    towers: [] as Tower[],
    grains: [] as Grain[],
    w: 0,
    was: false,
    /** Where the bucket is, and how it leans. */
    bx: 0,
    by: 0,
    lean: 0,
    /** Stamp in progress: seconds since the click, or -1. */
    stamp: -1,
    target: null as Tower | null,
    size: 1,
    from: [0, 0],
    /** Front of the wave in px, or NaN. */
    sea: NaN,
    wet: 0,
    flags: 0,
    last: wave,
    timer: 0,
  }).current

  const tall = (floors: number) => {
    let y = 0
    for (let i = 0; i < floors; i++) y += size * 0.8 * scale(i)
    return y
  }
  const ground = TOP - BED + 3
  const near = (x: number) => s.towers.find((t) => t.fall < 0 && abs(t.x - x) < size * 0.62)
  const over = (x: number, y: number) => {
    if (x < SIDE + 4 || x > s.w - SIDE - 4 || y > TOP + 2) return false
    const t = near(x)
    return y > ground - (t ? tall(t.floors) : 0) - size * 1.5
  }

  const spill = (x: number, y: number, n: number, wide: number) => {
    while (n-- > 0 && s.grains.length < 160) {
      s.grains.push({ x: x + rand(-wide, wide), y: y + rand(-8, 8), vx: rand(-90, 90), vy: rand(-170, 10), r: rand(1, 2.6) })
    }
  }
  const crumble = (t: Tower) => {
    t.fall = 0
    for (let i = 0; i < t.floors; i++) spill(t.x, ground - tall(i) - size * 0.4, 14, size * 0.4)
  }

  /** The sand is out of the bucket: put the tower there. */
  const place = () => {
    const t = s.target
    s.target = null
    if (!t) return
    if (!s.towers.includes(t)) s.towers.push(t)
    if (++t.floors > maxFloors) crumble(t)
    else {
      spill(t.x, ground - tall(t.floors - 1), 7, size * 0.5)
      if (t.floors === maxFloors) t.flag = ++s.flags
    }
  }

  const draw = ({ ctx, w, h, dt, t: time, pointer: p, reduced }: Frame) => {
    if (w <= SIDE * 2) return false // not laid out yet
    if (s.w !== w) {
      const f = s.w ? (w - SIDE * 2) / (s.w - SIDE * 2) : 0
      for (const t of s.towers) t.x = SIDE + (t.x - SIDE) * f
      if (!f && starter && w > 260) {
        const x = SIDE + (w - SIDE * 2) * 0.22
        s.towers = [
          { x, floors: 1, fall: -1, flag: 0 },
          { x: x + size * 1.75, floors: maxFloors, fall: -1, flag: ++s.flags },
        ]
      }
      s.w = w
    }
    if (wave !== s.last) {
      s.last = wave
      s.sea = SIDE - 60
    }
    const home = w - SIDE - size * 0.9
    const hover = p.inside && over(p.x, p.y)

    /* click: aim at the tower under the cursor, or a free spot beside it */
    if (p.down && !s.was && hover) {
      place() // a quick second click finishes the first stamp
      let t = near(p.x)
      if (!t) {
        t = { x: clamp(p.x, SIDE + size * 0.55, w - SIDE - size * 0.55), floors: 0, fall: -1, flag: 0 }
        for (const o of s.towers) {
          const d = t.x - o.x
          if (o.fall < 0 && abs(d) < size * 1.06) t.x = o.x + (d < 0 ? -1 : 1) * size * 1.06
        }
        if (t.x < SIDE + size * 0.4 || t.x > w - SIDE - size * 0.4) t = near(p.x + (p.x < w / 2 ? 1 : -1) * size * 0.5) ?? t
      }
      s.target = t
      s.stamp = 0
      s.size = scale(min(t.floors, maxFloors))
      s.from = [s.bx, s.by]
      clearTimeout(s.timer)
      if (tide > 0) {
        s.timer = window.setTimeout(() => {
          s.sea = SIDE - 60
          wake()
        }, tide * 1000)
      }
    }
    s.was = p.down

    /* the bucket: following, stamping or parked */
    let busy = false
    const seatX = s.target?.x ?? s.bx
    if (reduced) {
      place()
      s.stamp = -1
      s.bx = home
      s.by = ground
      s.size = 1
    } else if (s.stamp >= 0) {
      busy = true
      s.stamp += dt
      const seat = s.target ? ground - tall(s.target.floors) : s.by
      if (s.target) {
        const u = min(1, s.stamp / 0.13)
        s.bx = lerp(s.from[0], seatX, u)
        s.by = lerp(s.from[1], seat, u * u) - sin(u * PI) * 10
        s.lean *= 0.7
        if (s.stamp > 0.22) place()
      } else {
        s.by -= 190 * dt
        s.lean = sin(s.stamp * 50) * 0.05
        if (s.stamp > 0.5) s.stamp = -1
      }
    } else {
      const t = hover ? near(p.x) : undefined
      const lift = hover ? ground - tall(t ? t.floors : 0) - size * 0.35 : ground
      const x = hover ? (t ? t.x : clamp(p.x, SIDE + size * 0.5, w - SIDE - size * 0.5)) : home
      const k = min(1, dt * (hover ? 20 : 7))
      if (!s.bx) s.bx = home
      if (!s.by) s.by = ground
      const dx = (x - s.bx) * k
      s.bx += dx
      s.by += (min(p.y + size * 0.4, lift) * +hover + lift * +!hover - s.by) * k
      s.lean += (clamp(dx * 0.05, -0.4, 0.4) - s.lean) * min(1, dt * 12)
      s.size += ((t ? scale(min(t.floors, maxFloors)) : 1) - s.size) * k
      busy = abs(x - s.bx) + abs(s.lean) * 40 > 0.4
    }

    /* the sea */
    if (s.sea === s.sea) {
      busy = true
      s.sea += reduced ? 1e4 : 430 * dt
      s.wet = 1
      for (const t of s.towers) {
        if (t.fall < 0 && s.sea > t.x) {
          t.fall = 0
          spill(t.x, ground - size * 0.3, 9, size * 0.5)
        }
      }
      if (s.sea > w + 260) s.sea = NaN
    } else if (s.wet > 0) {
      s.wet = reduced ? 0 : max(0, s.wet - dt / 3)
      busy = true
    }
    s.towers = s.towers.filter((t) => {
      if (t.fall < 0) return true
      busy = true
      t.fall += reduced ? 1 : dt * 1.7
      return t.fall < 1
    })

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineJoin = 'round'
    const right = w - SIDE
    ctx.beginPath()
    ctx.moveTo(SIDE - 1, TOP + 2)
    for (let x = SIDE; x <= right; x += 6) {
      const e = min(1, min(x - SIDE, right - x) / 22)
      ctx.lineTo(x, TOP + 2 - BED * Math.sqrt(e) - sin(x * 0.07) * 1.2 - sin(x * 0.19) * 0.7)
    }
    ctx.lineTo(right + 1, TOP + 2)
    ctx.fillStyle = sand
    ctx.fill()
    ctx.fillStyle = `rgba(110,60,10,${0.1 + s.wet * 0.25})`
    ctx.fill()

    const standing = s.towers.slice().sort((a, b) => a.x - b.x)
    for (let i = 1; i < standing.length; i++) {
      const [a, b] = [standing[i - 1], standing[i]]
      const gap = b.x - a.x
      const f = 1 - max(0, a.fall, b.fall)
      if (gap < size * 2.3) wall(ctx, a.x, b.x, ground + 3, size * 0.42 * f, sand, gap > size * 1.5)
    }
    for (const t of standing) {
      const f = max(0, t.fall)
      let y = ground
      for (let i = 0; i < t.floors; i++) {
        const k = scale(i) * size
        tower(ctx, t.x + (f && i ? sin(f * 9 + i) * f * 7 : 0), y + 3, k * (1 + f * 0.7), k * 0.8 * (1 - f) + 3, sand, i, f)
        y -= k * 0.8 * (1 - f)
      }
      if (t.flag && t.floors === maxFloors) {
        const c = flagColors[t.flag % (flagColors.length || 1)] ?? FLAGS[0]
        flag(ctx, t.x, y + 1, size * 0.62, c, reduced ? 0 : time, f)
      }
    }

    ctx.fillStyle = sand
    ctx.beginPath()
    s.grains = s.grains.filter((g) => {
      if (reduced) return false
      g.vy += 900 * dt
      g.x += g.vx * dt
      g.y += g.vy * dt
      ctx.rect(g.x, g.y, g.r, g.r)
      return g.y < (g.x > SIDE && g.x < right ? ground : h)
    })
    ctx.fill()

    if (s.stamp < 0 || !reduced) pail(ctx, s.bx, s.by + 3, size * s.size, s.lean, bucket)
    if (s.sea === s.sea) surf(ctx, s.sea, w, time)
    return !reduced && (busy || s.grains.length > 0)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useGrab(ref, enabled, (x, y) => over(x, y) && 'pointer')

  useEffect(
    () => () => {
      clearTimeout(s.timer)
      s.sea = NaN
    },
    [enabled],
  )

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 30, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** Light from the left, shade on the right, over whatever path is current. */
function shade(ctx: CanvasRenderingContext2D, x: number, half: number) {
  const g = ctx.createLinearGradient(x - half, 0, x + half, 0)
  g.addColorStop(0, 'rgba(255,255,255,.28)')
  g.addColorStop(0.4, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(110,55,0,.42)')
  ctx.fillStyle = g
  ctx.fill()
}

function tower(ctx: CanvasRenderingContext2D, x: number, y: number, wide: number, high: number, sand: string, floor: number, fall: number) {
  const a = wide * 0.5
  const b = wide * (0.41 - fall * 0.2)
  const notch = high * 0.17 * (1 - fall)
  const top = y - high
  ctx.beginPath()
  ctx.moveTo(x - a, y)
  ctx.lineTo(x - b, top)
  for (let i = 0; i < 5; i++) {
    const l = x - b + (i * b * 2) / 5
    const r = l + (b * 2) / 5
    const d = i % 2 ? 0 : notch
    ctx.lineTo(l, top - d)
    ctx.lineTo(r, top - d)
  }
  ctx.lineTo(x + b, top)
  ctx.lineTo(x + a, y)
  ctx.closePath()
  ctx.fillStyle = sand
  ctx.fill()
  shade(ctx, x, a)
  if (high < 12) return
  // speckles, a pressed-in band, and a door or a window
  ctx.fillStyle = 'rgba(120,65,10,.3)'
  for (let i = 0; i < 16; i++) ctx.fillRect(x + sin(i * 5.1 + floor) * b * 0.85, y - high * (0.08 + ((i * 0.37) % 0.85)), 1.6, 1.6)
  ctx.fillRect(x - b * 1.03, top + high * 0.13, b * 2.06, 2)
  ctx.fillStyle = 'rgba(80,38,5,.72)'
  const d = wide * (floor ? 0.08 : 0.13)
  const base = floor ? y - high * 0.3 : y - 2
  ctx.beginPath()
  ctx.moveTo(x - d, base)
  ctx.lineTo(x - d, base - high * 0.24)
  ctx.arc(x, base - high * 0.24, d, PI, 0)
  ctx.lineTo(x + d, base)
  ctx.fill()
}

function wall(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, high: number, sand: string, gate: boolean) {
  const n = max(3, Math.round((x1 - x0) / 9) | 1)
  const step = (x1 - x0) / n
  ctx.beginPath()
  ctx.moveTo(x0, y)
  for (let i = 0; i < n; i++) {
    const d = i % 2 ? 0 : high * 0.2
    ctx.lineTo(x0 + i * step, y - high - d)
    ctx.lineTo(x0 + (i + 1) * step, y - high - d)
  }
  ctx.lineTo(x1, y)
  ctx.closePath()
  ctx.fillStyle = sand
  ctx.fill()
  ctx.fillStyle = 'rgba(120,60,0,.24)'
  ctx.fill()
  if (!gate) return
  const m = (x0 + x1) / 2
  const r = high * 0.26
  ctx.fillStyle = 'rgba(80,38,5,.72)'
  ctx.beginPath()
  ctx.moveTo(m - r, y - 2)
  ctx.arc(m, y - high * 0.42, r, PI, 0)
  ctx.lineTo(m + r, y - 2)
  ctx.fill()
}

function flag(ctx: CanvasRenderingContext2D, x: number, y: number, high: number, color: string, t: number, fall: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(fall * 1.5)
  ctx.strokeStyle = '#8a5a2b'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, -high)
  ctx.stroke()
  const k = high * 0.75
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(1, -high)
  ctx.quadraticCurveTo(k * 0.5, -high + sin(t * 7) * 3 - 2, k, -high * 0.76 + cos(t * 7) * 2)
  ctx.quadraticCurveTo(k * 0.5, -high * 0.66 + sin(t * 7) * 3, 1, -high * 0.5)
  ctx.fill()
  ctx.restore()
}

/** The bucket, upside down with its rim on (x, y). */
function pail(ctx: CanvasRenderingContext2D, x: number, y: number, wide: number, lean: number, color: string) {
  const a = wide * 0.55
  const b = wide * 0.43
  const high = wide * 0.98
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(lean)
  ctx.strokeStyle = '#f4f6fa'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.moveTo(-a, 0)
  ctx.lineTo(-b, -high + 5)
  ctx.quadraticCurveTo(-b, -high, -b + 6, -high)
  ctx.lineTo(b - 6, -high)
  ctx.quadraticCurveTo(b, -high, b, -high + 5)
  ctx.lineTo(a, 0)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  shade(ctx, 0, a)
  ctx.fillStyle = 'rgba(255,255,255,.35)'
  ctx.fillRect(-b * 0.72, -high * 0.86, wide * 0.07, high * 0.62)
  ctx.beginPath()
  ctx.moveTo(-a * 0.98, -7)
  ctx.quadraticCurveTo(0, high * -0.78, a * 0.98, -7)
  ctx.stroke()
  ctx.beginPath()
  ctx.roundRect(-a - 3, -7, a * 2 + 6, 8, 3)
  ctx.fillStyle = color
  ctx.fill()
  shade(ctx, 0, a)
  ctx.restore()
}

/** A wave running left to right over the ledge. */
function surf(ctx: CanvasRenderingContext2D, x: number, w: number, t: number) {
  const high = 46
  ctx.save()
  ctx.globalAlpha = clamp((w + 200 - x) / 200, 0, 1)
  ctx.beginPath()
  ctx.rect(SIDE, 0, w - SIDE * 2, TOP + 3)
  ctx.clip()
  const line = (up: number) => {
    ctx.beginPath()
    ctx.moveTo(x + 30, TOP + 3)
    ctx.bezierCurveTo(x + 24, TOP - high * 0.2, x + 46, TOP - high * up, x + 20, TOP - high * up)
    ctx.bezierCurveTo(x - 30, TOP - high * up, x - 90, TOP - 16, x - 250, TOP - 4 + sin(t * 6) * 2)
    ctx.lineTo(x - 250, TOP + 3)
    ctx.closePath()
  }
  const g = ctx.createLinearGradient(0, TOP - high, 0, TOP)
  g.addColorStop(0, 'rgba(120,225,240,.95)')
  g.addColorStop(1, 'rgba(24,132,196,.85)')
  line(1)
  ctx.fillStyle = g
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,.55)'
  ctx.lineWidth = 2
  line(0.62)
  ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  for (let i = 0; i < 15; i++) {
    const u = i / 14
    const fx = x + 34 - u * 130
    const fy = TOP - high * (i < 3 ? 0.45 + i * 0.25 : 1 - (u - 0.2) * 0.75) + sin(t * 14 + i * 2) * 2
    const r = 7 * (1 - u * 0.65)
    ctx.moveTo(fx + r, fy)
    ctx.arc(fx, fy, r, 0, 7)
  }
  ctx.fill()
  ctx.restore()
}

/** Cursor and touch manners: a press on the toy must not select text or scroll the page. */
function useGrab(
  ref: RefObject<HTMLCanvasElement | null>,
  on: boolean,
  hit: (x: number, y: number) => string | false | undefined,
) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    if (!on) return
    const root = document.documentElement.style
    let shown = ''
    const at = (p: MouseEvent | Touch) => {
      const r = ref.current!.getBoundingClientRect()
      return latest.current(p.clientX - r.left, p.clientY - r.top) || ''
    }
    const press = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      if (at('touches' in e ? e.touches[0] : e)) e.preventDefault()
    }
    const move = (e: PointerEvent) => {
      const c = at(e)
      if (c !== shown) root.cursor = shown = c
    }
    addEventListener('mousedown', press)
    addEventListener('touchstart', press, { passive: false })
    addEventListener('pointermove', move)
    return () => {
      removeEventListener('mousedown', press)
      removeEventListener('touchstart', press)
      removeEventListener('pointermove', move)
      if (shown) root.cursor = ''
    }
  }, [on])
}
