import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface CrackIceButtonProps extends AnticProps {
  /** The button (or anything else) under the ice. Every click still reaches it. */
  children: ReactNode
  /** Clicks it takes to shatter the ice. Default 4. */
  hits?: number
  /** Ice colour. */
  color?: string
  /** How see-through the ice is, 0 to 1. Default 0.6. */
  clear?: number
  /** Length of the icicles along the bottom, in px. */
  icicles?: number
  /** Seconds before it freezes over again. 0 leaves it thawed. Default 3. */
  refreeze?: number
  /** Called when the ice shatters. */
  onShatter?: () => void
  className?: string
  style?: CSSProperties
}

/** One piece of ice: a flat list of x, y corners round its own middle. */
interface Shard {
  p: number[]
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  /** Tumbling towards and away from you. */
  flip: number
  vf: number
  size: number
}
interface Chip {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  life: number
}

const SIDE = 120 // canvas reach
const ABOVE = 70
const BELOW = 230
const LIP = 6 // the ice reaches this far past the button
const { cos, sin, min, max, abs, PI } = Math

/** Splits a corner list along the line through (x, y) at angle `a`. */
function cut(p: number[], x: number, y: number, a: number): number[][] {
  const nx = -sin(a)
  const ny = cos(a)
  const one: number[] = []
  const two: number[] = []
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length
    const d = (p[i] - x) * nx + (p[i + 1] - y) * ny
    const e = (p[j] - x) * nx + (p[j + 1] - y) * ny
    ;(d >= 0 ? one : two).push(p[i], p[i + 1])
    if (d >= 0 !== e >= 0) {
      const k = d / (d - e)
      const qx = p[i] + (p[j] - p[i]) * k
      const qy = p[i + 1] + (p[j + 1] - p[i + 1]) * k
      one.push(qx, qy)
      two.push(qx, qy)
    }
  }
  return [one, two].filter((q) => q.length >= 6)
}

/**
 * Your button, frozen under a sheet of ice with icicles hanging off it. Each
 * click works as usual and also cracks the ice, until it shatters and the
 * shards tumble down the page. After a while it freezes over again.
 */
export function CrackIceButton({
  children,
  hits = 4,
  color = '#a9e1ff',
  clear = 0.6,
  icicles = 20,
  refreeze = 3,
  onShatter,
  className,
  style,
  ...schedule
}: CrackIceButtonProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    key: '',
    /** Pieces still stuck to the button, as corner lists. */
    sheet: [] as number[][],
    shards: [] as Shard[],
    chips: [] as Chip[],
    count: 0,
    /** Frost cover 0..1 while it forms. */
    grow: 1,
    jolt: 0,
    blows: [] as { x: number; y: number }[],
    timer: 0,
  }).current

  /** A fresh sheet: a rounded box with a wavy, dripping lower edge. */
  const freeze = (bw: number, bh: number) => {
    const p: number[] = []
    const L = -LIP
    const r = 12
    const corner = (cx: number, cy: number, from: number) => {
      for (let i = 0; i <= 3; i++) p.push(cx + cos(from + (i * PI) / 6) * r, cy + sin(from + (i * PI) / 6) * r)
    }
    corner(L + r, L + r, PI)
    corner(bw - L - r, L + r, -PI / 2)
    corner(bw - L - r, bh - L - r, 0)
    // icicles, right to left
    const n = max(3, Math.round(bw / 26))
    const step = (bw - 24) / n
    for (let i = 0; i < n; i++) {
      const x = bw - 12 - step * (i + 0.5)
      const len = icicles * (0.35 + 0.65 * abs(sin(i * 2.4 + 1)))
      p.push(x + step * 0.36, bh - L, x + step * 0.13, bh - L + len * 0.45, x, bh - L + len, x - step * 0.15, bh - L + len * 0.4, x - step * 0.4, bh - L)
    }
    corner(L + r, bh - L - r, PI / 2)
    s.sheet = [p]
    s.count = 0
  }

  const hit = (x: number, y: number) => {
    if (!host.current || !s.sheet.length || s.grow < 0.5) return
    s.count++
    s.jolt = 1
    for (let i = 0; i < 12; i++) s.chips.push({ x, y, vx: rand(-190, 190), vy: rand(-250, 20), r: rand(1, 3.4), life: rand(0.5, 0.9) })
    const last = s.count >= max(1, Math.round(hits))
    // cracks run right across, and fork close to the blow
    const lines = last ? 5 : 2
    const turn = rand(0, PI)
    for (let k = 0; k < lines; k++) {
      const a = turn + (k * PI) / lines + rand(-0.3, 0.3)
      const ox = x + rand(-9, 9)
      const oy = y + rand(-5, 5)
      s.sheet = s.sheet.flatMap((q) => (s.sheet.length < 44 && Math.random() < 0.86 ? cut(q, ox, oy, a) : [q]))
    }
    if (!last) return
    // break the big pieces up too, so there are no long slabs
    for (let k = 1; k < 7; k++) {
      s.sheet = s.sheet.flatMap((q) => cut(q, (host.current!.offsetWidth * k) / 7, y, PI / 2 + rand(-0.5, 0.5)))
    }
    for (const q of s.sheet.slice(0, 70)) {
      let mx = 0
      let my = 0
      for (let i = 0; i < q.length; i += 2) {
        mx += (q[i] * 2) / q.length
        my += (q[i + 1] * 2) / q.length
      }
      const d = Math.hypot(mx - x, my - y) + 12
      const v = 90 + 5200 / (d + 14)
      s.shards.push({
        p: q.map((c, i) => c - (i % 2 ? my : mx)),
        x: mx,
        y: my,
        vx: ((mx - x) / d) * v + rand(-30, 30),
        vy: ((my - y) / d) * v - rand(50, 190),
        a: 0,
        va: rand(-7, 7),
        flip: 0,
        vf: rand(-9, 9),
        size: 1,
      })
    }
    s.sheet = []
    onShatter?.()
    clearTimeout(s.timer)
    if (refreeze > 0) {
      s.timer = window.setTimeout(() => {
        s.key = ''
        s.grow = 0
        wake()
      }, refreeze * 1000)
    }
  }

  const draw = ({ ctx, w, h, dt, reduced }: Frame) => {
    const bw = w - SIDE * 2
    const bh = h - ABOVE - BELOW
    if (bw <= 0) return
    const key = `${bw}|${bh}|${icicles}`
    if (key !== s.key) {
      // new size: a fresh sheet, unless it is broken right now
      if (s.sheet.length || !s.key) freeze(bw, bh)
      s.key = key
    }
    for (const b of s.blows.splice(0)) hit(b.x - SIDE, b.y - ABOVE)
    if (reduced) {
      s.grow = 1
      s.shards.length = s.chips.length = s.jolt = 0
    }
    s.grow = min(1, s.grow + dt / 1.2)
    s.jolt = max(0, s.jolt - dt * 6)

    ctx.clearRect(0, 0, w, h)
    ctx.save()
    ctx.translate(SIDE, ABOVE)
    ctx.lineJoin = 'round'
    const body = 0.3 + (1 - clamp(clear, 0, 1)) * 0.65

    const ice = (q: number[], light: number) => {
      ctx.beginPath()
      for (let i = 0; i < q.length; i += 2) ctx.lineTo(q[i], q[i + 1])
      ctx.closePath()
      ctx.globalAlpha = min(1, body * light)
      ctx.fillStyle = color
      ctx.fill()
      // each piece catches the light differently
      ctx.globalAlpha = 0.16 * light
      ctx.fillStyle = '#fff'
      ctx.fill()
      // a crack is a dark gap with a bright lip
      ctx.globalAlpha = 0.5
      ctx.lineWidth = 3
      ctx.strokeStyle = '#1d5f8f'
      ctx.stroke()
      ctx.globalAlpha = 0.9
      ctx.lineWidth = 1.2
      ctx.strokeStyle = '#f4fcff'
      ctx.stroke()
    }

    if (s.sheet.length) {
      const g = s.grow
      ctx.save()
      if (g < 1) {
        // frost creeps in from both ends
        const reach = (bw / 2 + LIP) * (1 - (1 - g) ** 2)
        ctx.beginPath()
        ctx.rect(-LIP, -LIP - 9, reach, bh + 90)
        ctx.rect(bw + LIP - reach, -LIP - 9, reach, bh + 90)
        ctx.clip()
      }
      ctx.translate(sin(s.jolt * 20) * s.jolt * 2, 0)
      const loose = s.sheet.length > 1
      s.sheet.forEach((q, i) => {
        // cracked pieces sit a hair out of line
        const o = loose ? sin(i * 7.3) * min(2, s.count * 0.5) : 0
        ctx.save()
        ctx.translate(o * 0.6, abs(o) * 0.5)
        ice(q, loose ? 0.82 + 0.36 * abs(sin(i * 3.1)) : 1)
        // glossy top and frosty streaks, cut to this piece
        ctx.clip()
        const shine = ctx.createLinearGradient(0, -LIP, 0, bh + LIP)
        shine.addColorStop(0, 'rgba(255,255,255,.85)')
        shine.addColorStop(0.25, 'rgba(255,255,255,.12)')
        shine.addColorStop(0.75, 'rgba(255,255,255,0)')
        shine.addColorStop(1, 'rgba(20,90,150,.35)')
        ctx.globalAlpha = 0.75
        ctx.fillStyle = shine
        ctx.fillRect(-LIP, -LIP, bw + 2 * LIP, bh + 2 * LIP)
        ctx.fillStyle = 'rgba(255,255,255,.3)'
        for (let x = -bh; x < bw; x += 74) {
          ctx.beginPath()
          ctx.moveTo(x + bh, -LIP)
          ctx.lineTo(x + bh + 15, -LIP)
          ctx.lineTo(x + 15 - LIP, bh + LIP)
          ctx.lineTo(x - LIP, bh + LIP)
          ctx.fill()
        }
        // rounded gleam down each icicle
        const drip = ctx.createLinearGradient(0, bh + LIP, 0, bh + LIP + icicles + 1)
        drip.addColorStop(0, 'rgba(255,255,255,0)')
        drip.addColorStop(1, 'rgba(255,255,255,.7)')
        ctx.fillStyle = drip
        ctx.fillRect(-LIP, bh + LIP, bw + 2 * LIP, icicles + 1)
        ctx.restore()
      })
      ctx.restore()
    }

    for (let i = s.shards.length - 1; i >= 0; i--) {
      const p = s.shards[i]
      p.vy += 950 * dt
      p.vx *= 1 - 0.5 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.a += p.va * dt
      p.flip += p.vf * dt
      const left = min(h - ABOVE - p.y, p.x + SIDE, w - SIDE - p.x)
      if (left < 0) {
        s.shards.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a)
      const c = cos(p.flip)
      ctx.scale(1, abs(c) < 0.08 ? 0.08 : c)
      const fade = clamp(left / 45, 0, 1)
      ctx.beginPath()
      for (let k = 0; k < p.p.length; k += 2) ctx.lineTo(p.p[k], p.p[k + 1])
      ctx.closePath()
      ctx.fillStyle = color
      ctx.globalAlpha = 0.8 * fade
      ctx.fill()
      // flashes white as its face turns to the light
      ctx.fillStyle = '#fff'
      ctx.globalAlpha = abs(c) ** 6 * 0.6 * fade
      ctx.fill()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 1.2
      ctx.globalAlpha = fade
      ctx.stroke()
      ctx.restore()
    }

    ctx.fillStyle = '#eefaff'
    for (let i = s.chips.length - 1; i >= 0; i--) {
      const p = s.chips[i]
      p.life -= dt
      p.vy += 800 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.life <= 0) {
        s.chips.splice(i, 1)
        continue
      }
      ctx.globalAlpha = min(1, p.life * 3)
      ctx.beginPath()
      for (let k = 0; k < 3; k++) {
        const a = p.x * 0.05 + (k * TAU) / 3
        ctx.lineTo(p.x + cos(a) * p.r, p.y + sin(a) * p.r)
      }
      ctx.fill()
    }
    ctx.restore()
    return !reduced && (s.grow < 1 || s.jolt > 0 || s.shards.length + s.chips.length > 0)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // Listen for real clicks, so the keyboard cracks the ice too.
  useEffect(() => {
    const el = host.current
    if (!el || !enabled) return
    const click = (e: MouseEvent) => {
      const r = ref.current?.getBoundingClientRect()
      if (!r) return
      const real = e.detail > 0 // a key press has no position: hit it somewhere near the middle
      if (s.blows.length < 9) {
        s.blows.push({
          x: real ? e.clientX - r.left : r.width / 2 + rand(-0.3, 0.3) * (r.width - SIDE * 2),
          y: real ? e.clientY - r.top : (ABOVE + r.height - BELOW) / 2,
        })
      }
      wake()
    }
    el.addEventListener('click', click, true)
    return () => {
      el.removeEventListener('click', click, true)
      clearTimeout(s.timer)
      s.key = ''
      s.grow = 1
      s.sheet.length = s.shards.length = s.chips.length = 0
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[ABOVE, SIDE, BELOW, SIDE]} className={className} style={{ display: 'inline-block', ...style }}>
      {children}
    </AnticHost>
  )
}
