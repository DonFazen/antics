import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface PaperBoatStreamProps extends AnticProps {
  /** The section above the stream. The stream runs along its bottom edge. */
  children?: ReactNode
  /** Depth of the stream in px. Default 34. */
  depth?: number
  /** Speed of the current in px per second. Default 46. */
  current?: number
  /** Length of a boat in px. Default 58. */
  size?: number
  /** Raindrops per second falling on the water. Default 5. */
  rain?: number
  /** Water colour. Default `"#2a93e8"`. */
  water?: string
  /** Paper colours, used in turn. */
  paperColors?: string[]
  /** Change this number to launch a boat. */
  launch?: number
  className?: string
  style?: CSSProperties
}

interface Boat {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  /** Folding: 0 is a flat sheet, 1 is a finished boat. */
  fold: number
  tint: number
  afloat: boolean
}
interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  r: number
}

const { min, max, abs, hypot, sin, floor } = Math
const TOP = 150
const FALL = 74 // drop of the waterfall at the end
const SIDE = 46
const STEP = 6
const Q = 1 / 120
const PAPER = ['#ffffff', '#ffd9e4', '#fff1b8', '#d3ecff']

/**
 * A little stream runs along the bottom of a section and over the edge at the
 * end. Click and a sheet of paper folds itself into a boat and drops in. Blow
 * the boats along with the cursor, lift one out and put it back upstream, or
 * watch it go over the waterfall. When the last one is gone, another sets off.
 */
export function PaperBoatStream({
  children,
  depth = 34,
  current = 46,
  size = 58,
  rain = 5,
  water = '#2a93e8',
  paperColors = PAPER,
  launch,
  className,
  style,
  ...schedule
}: PaperBoatStreamProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    boats: [] as Boat[],
    bits: [] as Bit[],
    up: new Float32Array(0),
    v: new Float32Array(0),
    held: null as Boat | null,
    gx: 0,
    gy: 0,
    was: false,
    last: launch,
    next: 0,
    /** Seconds with nothing on the water. */
    lonely: 0,
    left: 0,
    rain: 0,
    w: 0,
    h: 0,
  }).current

  const skin = () => s.h - FALL - depth
  const find = (x: number, y: number) => s.boats.find((b) => b.fold >= 1 && abs(x - b.x) < size * 0.55 && y > b.y - size * 0.55 && y < b.y + size * 0.24)
  const inStream = (x: number, y: number) => x > SIDE && x < s.w - SIDE && y > skin() - 16 && y < skin() + depth
  const boat = (x: number, y: number): Boat => ({ x, y, vx: current, vy: 0, a: 0, va: 0, fold: 0, tint: s.next++, afloat: false })

  const draw = ({ ctx, w, h, dt, t, pointer: p, reduced }: Frame) => {
    s.w = w
    s.h = h
    const right = w - SIDE
    const n = Math.ceil((w - SIDE * 2) / STEP) + 1
    if (n < 6) return false
    if (s.up.length !== n) {
      const first = !s.up.length
      s.up = new Float32Array(n)
      s.v = new Float32Array(n)
      if (first) s.boats.push({ ...boat(SIDE + (w - SIDE * 2) * 0.3, 0), y: skin(), fold: 1, afloat: true })
    }
    const { up, v } = s
    const col = (x: number) => clamp(Math.round((x - SIDE) / STEP), 0, n - 1)
    const time = reduced ? 0 : t
    const surface = (x: number) => skin() - up[col(x)] - sin(x * 0.034 - time * 2.1) * 1.8 - sin(x * 0.083 - time * 3.4) * 0.9
    const push = (x: number, power: number, reach: number) => {
      const c = col(x)
      for (let i = max(0, c - reach); i <= min(n - 1, c + reach); i++) v[i] += power * (1 - abs(i - c) / (reach + 1))
    }
    const spray = (x: number, y: number, k: number, power: number) => {
      while (k-- > 0 && s.bits.length < 110) s.bits.push({ x: x + rand(-8, 8), y, vx: rand(-0.5, 0.5) * power, vy: -rand(0.3, 1) * power, r: rand(1.2, 2.8) })
    }

    /* pick a boat up, or launch one */
    const add = (x: number) => {
      s.boats.push(boat(clamp(x, SIDE + size * 0.6, right - size), skin() - 92))
      if (s.boats.length > 8) s.boats.shift()
    }
    s.lonely = s.boats.length ? 0 : s.lonely + dt
    if (launch !== s.last || s.lonely > 2.5) {
      s.last = launch
      add(SIDE + size)
    }
    if (p.down && !s.was) {
      const b = find(p.x, p.y)
      if (b) {
        s.held = b
        s.gx = p.x - b.x
        s.gy = p.y - b.y
      } else if (inStream(p.x, p.y)) add(p.x)
    }
    if (!p.down) s.held = null
    s.was = p.down
    const held = s.held

    s.left = reduced ? 0 : min(s.left + dt, 0.05)
    for (; s.left >= Q; s.left -= Q) {
      for (const b of s.boats) {
        if (b.fold < 1) {
          // folds in the air, hanging for a moment
          b.fold = min(1, b.fold + Q * 1.7)
          b.a = sin(b.fold * 12) * 0.16 * (1 - b.fold)
          continue
        }
        if (b === held) {
          const tx = clamp(p.x - s.gx, size * 0.5, w - size * 0.5)
          const ty = clamp(p.y - s.gy, size * 0.6, h - 20)
          b.vx = clamp(((tx - b.x) * 0.2) / Q, -1100, 1100)
          b.vy = clamp(((ty - b.y) * 0.2) / Q, -1100, 1100)
          b.x += b.vx * Q
          b.y += b.vy * Q
          b.va += (clamp(b.vx * 0.0006, -0.6, 0.6) - b.a) * 70 * Q - b.va * 10 * Q
          b.a += b.va * Q
          b.afloat = false
          continue
        }
        const sx = clamp(b.x, SIDE, right)
        const y = surface(sx)
        const over = b.x > right - size * 0.12 // the bow has nothing under it any more
        const deep = clamp((b.y - y) / 12, 0, 1.4)
        const wet = b.x > SIDE && !over && deep > 0
        b.vy += 1300 * Q
        if (wet) {
          if (!b.afloat) {
            b.afloat = true
            const hit = min(700, abs(b.vy))
            push(b.x, -hit * 0.5, 5)
            spray(b.x - size * 0.3, y, hit / 60, hit * 0.45)
            spray(b.x + size * 0.3, y, hit / 60, hit * 0.45)
          }
          b.vy -= (1300 * deep * 1.9 + b.vy * 9 * deep) * Q
          b.vx += (current - b.vx) * 1.1 * Q
          const slope = (surface(sx + size * 0.36) - surface(sx - size * 0.36)) / (size * 0.72)
          b.va += ((slope * 1.4 - b.a) * 90 - b.va * 9) * Q
        } else if (over && b.afloat && b.y < y + 14) {
          b.va += 9 * Q // tipping over the edge
          b.vx = max(b.vx, 50)
          b.y = min(b.y, y + 10 + max(0, b.x - right))
        } else b.vx *= 1 - 0.6 * Q
        // the breath of the cursor
        const away = hypot(p.x - b.x, p.y - b.y + size * 0.3)
        if (p.inside && !held && away < 95) b.vx += clamp(p.vx, -1300, 1300) * 1.5 * (1 - away / 95) * Q
        b.vx = clamp(b.vx, -600, 600)
        b.a += b.va * Q
        b.x += b.vx * Q
        b.y += b.vy * Q
        if (b.x < SIDE + size * 0.5 && b.y > skin() - 10 && !over) {
          b.x = SIDE + size * 0.5
          b.vx = abs(b.vx) * 0.4
        }
      }
      for (const a of s.boats) {
        for (const b of s.boats) {
          const d = b.x - a.x
          if (a === b || d <= 0 || d > size * 0.94 || !a.afloat || !b.afloat || abs(a.y - b.y) > 24) continue
          const lap = (size * 0.94 - d) * 0.2
          a.x -= lap
          b.x += lap
          const m = (a.vx + b.vx) / 2
          a.vx += (m - a.vx) * 0.3
          b.vx += (m - b.vx) * 0.3
        }
      }
      for (let i = 0; i < n; i++) v[i] += ((up[max(0, i - 1)] + up[min(n - 1, i + 1)] - 2 * up[i]) * 1900 - up[i] * 40 - v[i] * 2.4) * Q
      for (let i = 0; i < n; i++) up[i] = clamp(up[i] + v[i] * Q, -26, 26)
    }
    if (reduced) {
      for (const b of s.boats) {
        b.fold = 1
        b.a = 0
        if (b === held) [b.x, b.y] = [p.x - s.gx, p.y - s.gy]
        else [b.x, b.y] = [clamp(b.x, SIDE + size * 0.5, right - size * 0.5), surface(b.x)]
      }
    }
    s.boats = s.boats.filter((b) => {
      if (b.y < h - 14) return true
      spray(b.x, h - 12, 16, 260)
      return false
    })

    /* rain and the foot of the fall */
    if (!reduced) {
      s.rain += dt * rain
      while (s.rain > 1) {
        s.rain--
        s.bits.push({ x: rand(SIDE + 6, right - 6), y: 0, vx: -20, vy: 560, r: 0 })
      }
      if (rand() < dt * 34) spray(right + 14, h - 10, 1, 110)
    }

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    for (const b of s.boats) if (b !== held && b.x <= right) paint(ctx, b, size, paperColors[b.tint % (paperColors.length || 1)] ?? PAPER[0], h)
    const y0 = skin()
    const bed = y0 + depth
    const wide = 24
    const trace = (inset: number) => {
      ctx.beginPath()
      ctx.moveTo(SIDE, bed)
      for (let x = SIDE; x < right; x += STEP) ctx.lineTo(x, surface(x) + inset)
      const e = surface(right) + inset
      ctx.quadraticCurveTo(right + wide, e + 1, right + wide + 2 - inset * 0.4, y0 + 44)
      ctx.lineTo(right + wide + 5 - inset * 0.4, h)
    }
    trace(0)
    ctx.lineTo(right + 2, h)
    ctx.lineTo(right + 2, bed)
    ctx.closePath()
    ctx.globalAlpha = 0.82
    ctx.fillStyle = water
    ctx.fill()
    ctx.globalAlpha = 1
    const g = ctx.createLinearGradient(0, y0, 0, bed)
    g.addColorStop(0, 'rgba(255,255,255,.3)')
    g.addColorStop(0.4, 'rgba(255,255,255,0)')
    g.addColorStop(0.4, 'rgba(0,15,60,0)')
    g.addColorStop(1, 'rgba(0,15,60,.42)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.8)'
    ctx.lineWidth = 2
    ctx.save()
    ctx.beginPath()
    ctx.rect(SIDE + 1.5, 0, w, h)
    ctx.clip()
    trace(1)
    ctx.stroke()
    // streaks that show which way it flows, and run down the fall
    ctx.strokeStyle = 'rgba(255,255,255,.3)'
    ctx.setLineDash([26, 60])
    for (let i = 1; i < 4; i++) {
      ctx.lineDashOffset = -time * (current * 1.2 + 14) - i * 33
      trace(i * depth * 0.24)
      ctx.stroke()
    }
    ctx.restore()
    for (const b of s.boats) if (b === held || b.x > right) paint(ctx, b, size, paperColors[b.tint % (paperColors.length || 1)] ?? PAPER[0], h)
    // mist
    const fog = ctx.createRadialGradient(right + 16, h - 4, 2, right + 16, h - 4, 34)
    fog.addColorStop(0, 'rgba(235,247,255,.75)')
    fog.addColorStop(1, 'rgba(235,247,255,0)')
    ctx.fillStyle = fog
    ctx.fillRect(right - 20, h - 40, 72, 40)

    s.bits = s.bits.filter((b) => {
      if (reduced) return false
      if (b.r) b.vy += 900 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      ctx.fillStyle = ctx.strokeStyle = b.r ? 'rgba(225,243,255,.9)' : 'rgba(170,210,250,.6)'
      ctx.beginPath()
      if (b.r) {
        ctx.arc(b.x, b.y, b.r, 0, 7)
        ctx.fill()
      } else {
        ctx.lineWidth = 1.5
        ctx.moveTo(b.x, b.y)
        ctx.lineTo(b.x + 0.5, b.y - 13)
        ctx.stroke()
      }
      if (b.vy < 0 || b.y < (b.x > SIDE && b.x < right ? surface(b.x) : h)) return true
      if (!b.r) {
        push(b.x, -26, 1)
        spray(b.x, b.y - 2, 2, 90)
      }
      return false
    })
    return !reduced
  }

  const { ref } = useAnticCanvas(draw, enabled)
  useGrab(ref, enabled, (x, y) => (s.held ? 'grabbing' : find(x, y) ? 'grab' : inStream(x, y) && 'pointer'))

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, FALL, SIDE]} className={className} style={{ paddingBottom: depth, ...style }}>
      {children}
    </AnticHost>
  )
}

/** A folded boat with its keel at (x, y), or the sheet it is being folded from. */
function paint(ctx: CanvasRenderingContext2D, b: Boat, size: number, color: string, h: number) {
  const k = size / 2
  // sheet -> hat -> boat: every corner glides from fold to fold
  const f = b.fold * 2
  const i = min(1, floor(f))
  const u = (f - i) ** 2 * (3 - 2 * (f - i))
  const at = (list: number[][]) => {
    ctx.beginPath()
    for (let j = 0; j < list[0].length; j += 2) {
      const mix = (n: number) => (list[i][n] + (list[i + 1][n] - list[i][n]) * u) * k
      ctx.lineTo(mix(j), mix(j + 1))
    }
    ctx.closePath()
  }
  ctx.save()
  ctx.globalAlpha = clamp((h - b.y) / 26, 0, 1)
  ctx.translate(b.x, b.y - 5)
  ctx.rotate(b.a)
  const face = (list: number[][], shade: string) => {
    at(list)
    ctx.fillStyle = color
    ctx.fill()
    ctx.fillStyle = shade
    ctx.fill()
    ctx.strokeStyle = 'rgba(40,60,110,.35)'
    ctx.lineWidth = 1.1
    ctx.stroke()
  }
  // the peak in the middle, its shaded half, then the hull
  face([[-0.8, 0.2, 0, -1.2, 0.8, 0.2], [-0.8, 0.1, 0, -0.95, 0.8, 0.1], [-0.42, -0.2, 0, -1.02, 0.42, -0.2]], 'rgba(60,90,150,.12)')
  face([[0, 0.2, 0, -1.2, 0.8, 0.2], [0, 0.1, 0, -0.95, 0.8, 0.1], [0, -0.2, 0, -1.02, 0.42, -0.2]], 'rgba(40,60,120,.26)')
  face(
    [
      [-0.8, -1.2, 0, -1.2, 0.8, -1.2, 0.8, 0.2, -0.8, 0.2],
      [-1, 0.02, 0, 0.02, 1, 0.02, 1, 0.26, -1, 0.26],
      [-1, -0.44, 0, -0.16, 1, -0.44, 0.58, 0.24, -0.58, 0.24],
    ],
    'rgba(255,255,255,.1)',
  )
  if (b.fold >= 1) {
    ctx.fillStyle = 'rgba(40,60,120,.16)'
    ctx.beginPath()
    ctx.moveTo(0, -0.16 * k)
    ctx.lineTo(k, -0.44 * k)
    ctx.lineTo(0.58 * k, 0.24 * k)
    ctx.lineTo(0, 0.24 * k)
    ctx.fill()
  }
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
