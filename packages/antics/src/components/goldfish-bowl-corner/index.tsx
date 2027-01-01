import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface GoldfishBowlCornerProps extends AnticProps {
  /** The card or bar the bowl stands on. */
  children: ReactNode
  /** Width of the bowl in px. Default 120. */
  size?: number
  /** Which top corner it stands on. Default `"right"`. */
  side?: 'left' | 'right'
  /** Fish colour. Default `"#ff7a1a"`. */
  color?: string
  /** Water colour. Default `"#4fb8e8"`. */
  waterColor?: string
  /** Pebble colours. */
  gravelColors?: string[]
  /** How high the fish leaps out of the bowl, in px. Default 70. */
  leap?: number
  /** Called each time the fish leaps. */
  onLeap?: () => void
  className?: string
  style?: CSSProperties
}

interface Drop { x: number; y: number; vx: number; vy: number; r: number }

const { abs, cos, exp, hypot, max, min, sign, sin, sqrt, tan } = Math
const N = 25 // columns of the water surface
const SIDE = 24
const MOUTH = 0.66 // half angle of the opening at the top
const BASE = 0.92 // the flat foot sits this far below the middle, in radii
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/**
 * A round goldfish bowl on the corner of a card. The fish follows the cursor
 * around the glass; tap the fish and it leaps out, somersaults and splashes
 * back in. Drag the bowl along and the water slops over the rim.
 */
export function GoldfishBowlCorner({
  children,
  size = 120,
  side = 'right',
  color = '#ff7a1a',
  waterColor = '#4fb8e8',
  gravelColors = ['#f4c95d', '#e8e2d0', '#6fc3a8', '#e58a7b'],
  leap = 70,
  onLeap,
  className,
  style,
  ...schedule
}: GoldfishBowlCornerProps) {
  const enabled = useEnabled(schedule)
  const R = size / 2
  const TOP = size + 110
  const s = useRef({
    x: 0, // middle of the bowl
    lift: 0,
    vy: 0,
    vx: 0,
    tilt: 0,
    set: '',
    held: false,
    was: false,
    gx: 0,
    gy: 0,
    h: new Float32Array(N), // surface height, and how fast it moves
    v: new Float32Array(N),
    full: 1,
    fish: { x: 0, y: 10, vx: 0, vy: 0, face: 1, wag: 0, air: -1, x0: 0, y0: 0, look: 0 },
    drops: [] as Drop[],
    rings: [] as { x: number; y: number; r: number }[],
    quiet: 0,
    scroll: 0,
    cursor: '',
  }).current

  const middle = () => TOP - R * BASE + s.lift
  const hit = (x: number, y: number) => hypot(x - s.x, y - middle()) < R + 3 && y < TOP + s.lift + 2

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 140) return false // no room, or not laid out yet
    const f = s.fish
    const key = side + w + size
    if (s.set !== key) {
      s.set = key
      s.x = side === 'left' ? SIDE + R + 8 : w - SIDE - R - 8
    }
    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const over = hit(px, py)
    const level = R * lerp(0.1, -0.42, s.full) // water line, from the middle of the bowl
    const hw = sqrt(R * R - level * level) - 2
    const poke = (x: number, power: number) => {
      const c = (x / hw + 1) * 12
      for (let i = 0; i < N; i++) s.v[i] += power * exp(-((i - c) ** 2) / 5)
    }
    const splash = (x: number, y: number, n: number, up: number) => {
      while (n-- > 0 && s.drops.length < 60) s.drops.push({ x: x + rand(-8, 8), y, vx: rand(-90, 90), vy: -rand(up * 0.4, up), r: rand(1.5, 3.6) })
    }

    if (pressed && over) {
      s.held = true
      s.gx = px - s.x
      s.gy = py - s.lift
      const lx = px - s.x
      const ly = py - middle()
      s.rings.push({ x: lx, y: ly, r: 4 })
      s.quiet = 0
      if (!reduced && f.air < 0) {
        if (ly < level + 6 || hypot(lx - f.x, ly - f.y) < R * 0.42) {
          f.air = 0
          f.x0 = f.x
          f.y0 = f.y
          onLeap?.()
        } else {
          // a knock on the glass: off it darts
          f.vx = sign(f.x - lx || 1) * R * 9
          f.vy = (f.y - ly) * 5
          poke(lx, -R * 1.5)
        }
      }
    }
    if (!pointer.down) s.held = false

    /* the bowl: carried by the pointer, otherwise it drops back onto the edge */
    const from = s.x
    if (s.held) {
      s.x = clamp(px - s.gx, SIDE + R * 0.5, w - SIDE - R * 0.5)
      s.lift = clamp(py - s.gy, -38, 0)
      s.vy = 0
      s.quiet = 0
    } else if (s.lift < 0 || s.vy) {
      s.vy += 1500 * dt
      s.lift += s.vy * dt
      if (s.lift >= 0) {
        // the landing shakes the water
        for (let i = 0; i < N; i++) s.v[i] += sin(i * 1.3) * s.vy * 0.4
        s.lift = s.vy = 0
      }
    }
    if (reduced) s.lift = s.vy = 0
    const vx = (s.x - from) / (dt || 1)
    const push = vx - s.vx
    s.vx = lerp(s.vx, vx, min(1, dt * 14))
    s.tilt = lerp(s.tilt, clamp(s.vx * 0.00035, -0.3, 0.3), min(1, dt * 12))

    /* water: a row of springs. Moving the bowl leaves it behind, scrolling lifts it. */
    let stir = 0
    if (!reduced) {
      const steps = 3
      const q = dt / steps
      const { h: H, v: V } = s
      for (let i = 0; i < N; i++) V[i] += clamp(push, -500, 500) * (i / 12 - 1) * dt * -9 + s.scroll * sin(i * 0.6)
      s.scroll = 0
      for (let k = 0; k < steps; k++) {
        for (let i = 0; i < N; i++) {
          const l = H[max(0, i - 1)]
          const r = H[min(N - 1, i + 1)]
          V[i] = (V[i] + ((l + r - 2 * H[i]) * 2600 - H[i] * 90) * q) * exp(-2.6 * q)
        }
        for (let i = 0; i < N; i++) H[i] = clamp(H[i] + V[i] * q, -R * 0.34, R * 0.34)
      }
      for (let i = 0; i < N; i++) stir = max(stir, abs(H[i]) + abs(V[i]) * 0.04)
      // slops over the rim
      if (abs(H[1]) > R * 0.26 && s.full > 0.55) {
        const e = H[1] < 0 ? -1 : 1
        splash(s.x + e * R * 0.6, middle() - R * 0.8, 2, 220)
        s.full -= 0.012
      } else s.full = min(1, s.full + dt * 0.05)
    }

    /* the fish */
    s.quiet = over || (pointer.inside && hypot(pointer.vx, pointer.vy) > 20) ? 0 : s.quiet + dt
    const asleep = s.quiet > 9
    if (f.air >= 0) {
      const was = f.air
      f.air += dt / 0.95
      const u = min(1, f.air)
      const land = level + R * 0.3
      f.x = lerp(lerp(f.x0, -f.face * R * 0.3, min(1, u * 5)), f.face * R * 0.28, u)
      const y = lerp(f.y0, land, u) - 4 * (leap + R * 0.7) * u * (1 - u)
      const wet = y > level
      if (wet !== f.y > level && was > 0) {
        poke(f.x, R * (wet ? 6 : -5))
        splash(s.x + f.x, middle() + level, wet ? 16 : 9, wet ? 330 : 240)
      }
      f.y = y
      f.wag += dt * 26
      if (f.air >= 1) {
        f.air = -1
        f.vx = f.face * R
        f.vy = R * 2
      }
    } else {
      let tx = clamp((px - s.x) * 0.9, -R * 0.6, R * 0.6)
      let ty = clamp(py - middle(), level + R * 0.3, R * 0.42)
      if (asleep || !pointer.inside) {
        tx = asleep ? f.x : sin(t * 0.7) * R * 0.5
        ty = asleep ? R * 0.5 : sin(t * 1.1) * R * 0.2
      }
      const lim = sqrt(max(0, 0.44 * R * R - ty * ty))
      tx = clamp(tx, -lim, lim)
      if (!reduced) {
        f.vx += ((tx - f.x) * 26 - f.vx * 6) * dt
        f.vy += ((ty - f.y) * 26 - f.vy * 6) * dt
        f.x += f.vx * dt
        f.y += f.vy * dt
        // the glass is round: slide along it
        const d = hypot(f.x, f.y)
        if (d > R * 0.66) {
          f.x *= (R * 0.66) / d
          f.y *= (R * 0.66) / d
        }
        f.y = max(f.y, level + R * 0.24)
        f.wag += dt * (asleep ? 1.5 : 5 + min(22, hypot(f.vx, f.vy) * 0.12))
      }
      const dir = abs(f.vx) > 14 ? sign(f.vx) : abs(px - s.x - f.x) > 12 && !asleep ? sign(px - s.x - f.x) : sign(f.face)
      f.face = reduced ? dir : f.face + clamp(dir - f.face, -dt * 7, dt * 7)
    }
    f.look = lerp(f.look, asleep ? 1 : 0, reduced ? 1 : min(1, dt * 3))

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    const cy = middle()
    ctx.fillStyle = '#0004'
    ell(ctx, s.x, TOP, R * 0.6 - s.lift / 3, 3)

    ctx.save()
    ctx.translate(s.x, TOP + s.lift)
    ctx.rotate(s.tilt)
    ctx.translate(0, -R * BASE)
    const glass = new Path2D()
    const foot = Math.acos(BASE)
    glass.arc(0, 0, R, -TAU / 4 + MOUTH, TAU / 4 - foot)
    glass.arc(0, 0, R, TAU / 4 + foot, TAU * 0.75 - MOUTH)
    glass.closePath()
    ctx.fillStyle = 'rgba(200,228,255,.1)'
    ctx.fill(glass)
    // back of the rim
    const lipY = -R * cos(MOUTH)
    const lipX = R * sin(MOUTH)
    ctx.strokeStyle = 'rgba(170,205,235,.75)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(0, lipY, lipX, R * 0.12, 0, Math.PI, TAU)
    ctx.stroke()

    const slope = -tan(s.tilt)
    const wx = (i: number) => (i / 12 - 1) * (hw + 2)
    const wy = (i: number, front: number) => {
      const u = i / 12 - 1
      return level + s.h[i] + slope * wx(i) + front * R * 0.11 * sqrt(max(0, 1 - u * u))
    }
    const surface = (front: number, back: boolean) => {
      for (let j = 0; j < N; j++) {
        const i = back ? N - 1 - j : j
        if (j || back) ctx.lineTo(wx(i), wy(i, front))
        else ctx.moveTo(wx(i), wy(i, front))
      }
    }

    ctx.save()
    ctx.clip(glass)
    const water = ctx.createLinearGradient(0, level, 0, R)
    water.addColorStop(0, mix(waterColor, 'transparent', 62))
    water.addColorStop(1, mix(waterColor, 'transparent', 25))
    ctx.fillStyle = water
    ctx.beginPath()
    surface(-1, false)
    ctx.lineTo(R, R)
    ctx.lineTo(-R, R)
    ctx.fill()

    /* a bit of weed, and pebbles */
    ctx.strokeStyle = '#3fa56b'
    ctx.lineWidth = R * 0.07
    for (let i = 0; i < 3; i++) {
      const sway = sin(t * 1.4 + i) * R * 0.05 + s.h[4] * 0.4
      ctx.beginPath()
      ctx.moveTo(-R * (0.5 - i * 0.09), R * 0.8)
      ctx.quadraticCurveTo(-R * (0.66 - i * 0.14), R * 0.4, -R * (0.52 - i * 0.12) + sway, R * (0.12 + i * 0.13))
      ctx.stroke()
    }
    for (let i = 0; i < 26 && gravelColors.length; i++) {
      const u = ((i * 7) % 26) / 12.5 - 1
      ctx.fillStyle = gravelColors[i % gravelColors.length]
      ell(ctx, u * R * 0.72, R * (0.88 - (i > 12 ? 0.12 * (1 - u * u) : 0)), R * (0.07 + (i % 3) * 0.012), R * 0.055)
    }
    const swim = f.air < 0 || f.y > level
    if (swim) goldfish(ctx, f, R, color, px - s.x, py - cy)
    // tint in front of the fish, then the top of the water
    ctx.fillStyle = mix(waterColor, 'transparent', 84)
    ctx.beginPath()
    surface(1, false)
    ctx.lineTo(R, R)
    ctx.lineTo(-R, R)
    ctx.fill()
    ctx.beginPath()
    surface(-1, false)
    surface(1, true)
    ctx.closePath()
    ctx.fillStyle = mix(waterColor, '#fff9', 60)
    ctx.fill()
    ctx.strokeStyle = '#fffb'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    surface(1, false)
    ctx.stroke()
    /* knocks on the glass */
    s.rings = s.rings.filter((k) => (k.r += dt * R * 2.2) < R * 1.3 && !reduced)
    for (const k of s.rings) {
      ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - k.r / (R * 1.3))})`
      ctx.beginPath()
      ctx.arc(k.x, k.y, k.r, 0, TAU)
      ctx.stroke()
    }
    ctx.restore()

    /* glass: outline, shine, front of the rim */
    ctx.strokeStyle = 'rgba(170,205,235,.75)'
    ctx.lineWidth = 2
    ctx.stroke(glass)
    ctx.strokeStyle = '#fff9'
    ctx.lineWidth = R * 0.075
    ctx.beginPath()
    ctx.arc(0, 0, R * 0.84, 3.35, 3.95)
    ctx.stroke()
    ctx.strokeStyle = '#d7ebfa'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(0, lipY, lipX, R * 0.12, 0, 0, Math.PI)
    ctx.stroke()
    if (!swim) goldfish(ctx, f, R, color, px - s.x, py - cy)
    ctx.restore()

    ctx.fillStyle = mix(waterColor, '#fff', 40)
    s.drops = s.drops.filter((d) => {
      d.vy += 900 * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      ctx.globalAlpha = clamp((h - d.y) / 20, 0, 0.9)
      ell(ctx, d.x, d.y, d.r, d.r)
      return d.y < h && !(abs(d.x - s.x) < lipX && d.vy > 0 && d.y > cy + lipY)
    })
    ctx.globalAlpha = 1

    const want = s.held ? 'grabbing' : over ? 'grab' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    // it nods off after a while, and then nothing is drawn until you come back
    if (reduced || (s.quiet > 12 && !s.drops.length && stir < 0.3 && f.air < 0)) return false
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    let y = scrollY
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      if (hit(p.clientX - r.left, p.clientY - r.top)) e.preventDefault()
    }
    const scroll = () => {
      s.scroll += clamp((scrollY - y) * 0.7, -60, 60)
      y = scrollY
      wake()
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
      window.removeEventListener('scroll', scroll)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
    }
  }, [enabled, size])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 30, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU)
  ctx.fill()
}

function goldfish(
  ctx: CanvasRenderingContext2D,
  f: { x: number; y: number; vx: number; vy: number; face: number; wag: number; air: number; look: number },
  R: number,
  color: string,
  lx: number,
  ly: number,
) {
  const L = R * 0.36
  const face = abs(f.face) < 0.15 ? 0.15 * (sign(f.face) || 1) : f.face
  const wag = sin(f.wag) * 0.35
  ctx.save()
  ctx.translate(f.x, f.y)
  ctx.scale(face * L, L)
  ctx.rotate(f.air >= 0 ? -1.1 + f.air * (TAU + 2.2) : clamp(f.vy / (abs(f.vx) + 60), -0.5, 0.5))
  /* fan tail: two veils that swing with the wag */
  const pale = mix(color, '#fff', 30)
  ctx.fillStyle = pale
  for (const k of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(-0.6, 0)
    ctx.bezierCurveTo(-1.1, k * 0.2, -1.4, k * 0.95 + wag, -2 - wag * 0.3, k * 0.85 + wag * 1.4)
    ctx.bezierCurveTo(-1.75, k * 0.4 + wag, -1.6, k * 0.1 + wag, -0.8, -k * 0.12)
    ctx.fill()
  }
  /* back fin */
  ctx.beginPath()
  ctx.moveTo(0.35, -0.5)
  ctx.bezierCurveTo(0.1, -1.15, -0.5, -1.05, -0.75 - wag * 0.2, -0.75)
  ctx.lineTo(-0.5, -0.3)
  ctx.fill()
  /* body */
  const body = ctx.createLinearGradient(0, -0.7, 0, 0.7)
  body.addColorStop(0, mix(color, '#7a1500', 22))
  body.addColorStop(0.4, color)
  body.addColorStop(1, mix(color, '#fff', 62))
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.moveTo(1, 0.05)
  ctx.bezierCurveTo(0.85, -0.55, 0, -0.95, -0.85, -0.16)
  ctx.quadraticCurveTo(-0.95, 0, -0.85, 0.16)
  ctx.bezierCurveTo(0, 0.95, 0.85, 0.6, 1, 0.05)
  ctx.fill()
  /* scales */
  ctx.strokeStyle = '#fff5'
  ctx.lineWidth = 0.05
  ctx.beginPath()
  for (const [x, y] of [[0, -0.22], [0, 0.16], [-0.28, -0.02], [-0.3, 0.28]]) {
    ctx.moveTo(x, y - 0.14)
    ctx.arc(x, y, 0.14, -TAU / 4, -TAU * 0.75, true)
  }
  ctx.stroke()
  /* side fin */
  ctx.fillStyle = pale
  ctx.beginPath()
  ctx.ellipse(-0.08, 0.36, 0.34, 0.15, 2.5 + wag, 0, TAU)
  ctx.fill()
  /* face */
  ctx.fillStyle = '#ff5a5a73'
  ell(ctx, 0.5, 0.18, 0.14, 0.09)
  ctx.strokeStyle = '#5a1c08'
  ctx.lineWidth = 0.07
  ctx.beginPath()
  ctx.arc(0.86, 0.12, 0.13, 0.7, 2.1)
  ctx.stroke()
  const ex = 0.52
  const ey = -0.17
  if (f.look > 0.6) {
    ctx.beginPath()
    ctx.arc(ex, ey, 0.17, 0.2, Math.PI - 0.2)
    ctx.stroke()
  } else {
    const dx = (lx - f.x) * sign(face)
    const dy = ly - f.y
    const n = 0.09 / max(R * 0.3, hypot(dx, dy))
    const ox = dx * n
    const oy = dy * n
    ctx.fillStyle = '#fff'
    ell(ctx, ex, ey, 0.25, 0.25)
    ctx.fillStyle = '#1b1420'
    ell(ctx, ex + ox, ey + oy, 0.155, 0.155)
    ctx.fillStyle = '#fff'
    ell(ctx, ex + ox + 0.06, ey + oy - 0.06, 0.05, 0.05)
  }
  ctx.restore()
}
