import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface AkashKandilSwingProps extends AnticProps {
  /** The card or panel the lantern hangs from. */
  children: ReactNode
  /** Paper colours: points, facets and trim. */
  colors?: [string, string, string]
  /** Colour of the light. Default `"#ffc45c"`. */
  glowColor?: string
  /** Lantern radius in px. Default 46. */
  size?: number
  /** String length in px. Default 58. */
  length?: number
  /** Start lit. Default false: the first tap lights it. */
  lit?: boolean
  /** How strong the pattern on the card is, 0 to 1. Default 0.55. */
  glow?: number
  /** Which top corner it hangs from. Default `"right"`. */
  corner?: 'left' | 'right'
  className?: string
  style?: CSSProperties
}

const PAPER: [string, string, string] = ['#ff4f6d', '#ff9a3c', '#ffe27a']
const ARM = 34 // how far the bracket sticks out past the corner
const POINTS = 8

/** The same colour, fully see-through: glows that end in plain `transparent` turn grey on the way out. */
const clear = (c: string) => (/^#(\w{3}|\w{6})$/.test(c) ? c + (c.length < 5 ? '0' : '00') : 'transparent')

/**
 * A paper star lantern hangs on a string from the corner of a card. Drag it,
 * throw it and it swings to a stop. Tap it to light the lamp inside: it casts
 * a star pattern that slides across the card as the lantern moves.
 */
export function AkashKandilSwing({
  children,
  colors = PAPER,
  glowColor = '#ffc45c',
  size = 46,
  length = 58,
  lit = false,
  glow = 0.55,
  corner = 'right',
  className,
  style,
  ...schedule
}: AkashKandilSwingProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement>(null)
  const hit = useRef<HTMLButtonElement>(null)
  const side = Math.round(size + ARM + 60)
  const below = Math.round(length + size * 4)
  const top = 34
  const s = useRef({ x: 0, y: 0, vx: 0, vy: 0, tail: 0, dtail: 0, key: '', held: false, gx: 0, gy: 0, moved: 0, on: lit, bright: lit ? 1 : 0 }).current
  const L = length + size // hook to the middle of the lantern

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    const el = hit.current
    if (!el) return false
    const flip = corner === 'left' ? -1 : 1
    const ax = corner === 'left' ? side - ARM : w - side + ARM
    const ay = top + 4
    const key = [Math.round(w), L, corner].join()
    if (s.key !== key || (reduced && !s.held)) {
      // a little off straight, so it is already swinging when you see it
      const a = s.key || reduced ? 0 : 0.35 * flip
      s.key = key
      s.x = ax + Math.sin(a) * L
      s.y = ay + Math.cos(a) * L
      s.vx = s.vy = 0
    }

    if (s.held && !pointer.down) {
      s.held = false
      s.vx = clamp(pointer.vx, -1100, 1100)
      s.vy = clamp(pointer.vy, -1100, 1100)
    }
    let ex = 0
    if (s.held) {
      let x = pointer.x - s.gx
      let y = pointer.y - s.gy
      // the string gives a little, then holds
      const d = Math.hypot(x - ax, y - ay)
      if (d > L) {
        const k = (L + 22 * (1 - Math.exp((L - d) / 60))) / d
        x = ax + (x - ax) * k
        y = ay + (y - ay) * k
      }
      x = clamp(x, size, w - size)
      y = Math.max(y, size * 0.9)
      s.moved += Math.hypot(x - s.x, y - s.y)
      ex = x - s.x
      s.x = x
      s.y = y
    } else if (!reduced) {
      const n = 4
      const q = dt / n
      for (let i = 0; i < n && q; i++) {
        s.vy += 1500 * q
        const drag = Math.exp(-q * (Math.hypot(s.vx, s.vy) < 90 ? 2.8 : 1.3))
        s.vx *= drag
        s.vy *= drag
        s.x += s.vx * q
        s.y += s.vy * q
        const dx = s.x - ax
        const dy = s.y - ay
        const d = Math.hypot(dx, dy)
        if (d > L) {
          // string pulls tight: lose the part of the speed that points away from the hook
          const out = (s.vx * dx + s.vy * dy) / d
          if (out > 0) {
            s.vx -= ((out * dx) / d) * (out > 200 ? 1.25 : 1)
            s.vy -= ((out * dy) / d) * (out > 200 ? 1.25 : 1)
          }
          s.x = ax + (dx / d) * L
          s.y = ay + (dy / d) * L
        }
        if (s.x < size || s.x > w - size) {
          s.x = clamp(s.x, size, w - size)
          s.vx *= -0.4
        }
        if (s.y < size * 0.9) {
          s.y = size * 0.9
          s.vy = Math.abs(s.vy) * 0.3
        }
      }
      ex = s.vx * dt
    }
    const tilt = clamp(Math.atan2(ax - s.x, Math.max(20, s.y - ay)), -1.3, 1.3)
    // paper tails trail behind
    if (!reduced) {
      s.dtail += ((clamp(-ex * 0.09, -1.2, 1.2) - s.tail) * 90 - s.dtail * 7) * dt
      s.tail += s.dtail * dt
      s.bright += ((s.on ? 1 : 0) - s.bright) * Math.min(1, dt * 7)
    } else s.bright = s.on ? 1 : 0
    el.style.transform = `translate(${(s.x - side - size).toFixed(1)}px,${(s.y - top - size).toFixed(1)}px)`

    ctx.clearRect(0, 0, w, h)
    ctx.lineJoin = ctx.lineCap = 'round'

    /* the light it throws on the card */
    const b = s.bright
    if (b > 0.01) {
      ctx.save()
      ctx.beginPath()
      const inner = host.current?.firstElementChild
      const r = inner ? parseFloat(getComputedStyle(inner).borderTopLeftRadius) || 0 : 0
      ctx.roundRect(side, top, w - side * 2, h - top - below, r)
      ctx.clip()
      ctx.globalCompositeOperation = 'lighter'
      const far = Math.max(260, (w - side * 2) * 0.85)
      const g = ctx.createRadialGradient(s.x, s.y, size * 0.5, s.x, s.y, far)
      g.addColorStop(0, glowColor)
      g.addColorStop(1, clear(glowColor))
      ctx.globalAlpha = b * glow * 0.45
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      // cut-paper stars, bigger and softer the further they fall
      ctx.globalAlpha = b * glow
      for (let ring = 0; ring < 6; ring++) {
        const R = size * 1.9 + ring * ring * 7 + ring * 38
        const n = 10 + ring * 3
        ctx.beginPath()
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + tilt * (1.6 + ring * 0.12) + ring * 0.4
          const x = s.x + Math.cos(a) * R
          const y = s.y + Math.sin(a) * R
          const q = 7 + ring * 3
          for (let k = 0; k <= 8; k++) {
            const u = a + (k / 8) * TAU
            const z = k % 2 ? q * 0.38 : q
            if (k) ctx.lineTo(x + Math.cos(u) * z, y + Math.sin(u) * z)
            else ctx.moveTo(x + Math.cos(u) * z, y + Math.sin(u) * z)
          }
        }
        ctx.fill()
      }
      ctx.restore()
      ctx.globalCompositeOperation = 'lighter'
      const H = size * 2.6
      const halo = ctx.createRadialGradient(s.x, s.y, size * 0.6, s.x, s.y, H)
      halo.addColorStop(0, glowColor)
      halo.addColorStop(1, clear(glowColor))
      ctx.globalAlpha = b * 0.5
      ctx.fillStyle = halo
      ctx.fillRect(s.x - H, s.y - H, H * 2, H * 2)
      ctx.globalCompositeOperation = 'source-over'
    }
    ctx.globalAlpha = 1

    /* brass bracket and string */
    ctx.strokeStyle = '#a87a33'
    ctx.lineWidth = 5
    const arm = () => {
      ctx.beginPath()
      ctx.moveTo(ax - flip * (ARM + 14), top + 1)
      ctx.lineTo(ax - flip * 4, top + 1)
      ctx.quadraticCurveTo(ax + flip * 6, top, ax + flip * 6, top - 7)
      ctx.moveTo(ax - flip * (ARM - 1), top + 22)
      ctx.quadraticCurveTo(ax - flip * (ARM - 4), top + 4, ax - flip * 14, top + 2)
      ctx.stroke()
    }
    arm()
    ctx.strokeStyle = '#ecc878'
    ctx.lineWidth = 1.6
    arm()
    const tx = s.x + Math.sin(tilt) * size * 0.98
    const ty = s.y - Math.cos(tilt) * size * 0.98
    const slack = Math.max(0, L - Math.hypot(s.x - ax, s.y - ay))
    ctx.strokeStyle = '#d9c9a4'
    ctx.beginPath()
    ctx.moveTo(ax, ay)
    ctx.quadraticCurveTo((ax + tx) / 2, (ay + ty) / 2 + slack * 0.9, tx, ty)
    ctx.stroke()

    /* the lantern */
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.rotate(tilt)
    // tails
    for (let i = -3; i <= 3; i++) {
      const x = i * size * 0.13
      const len = size * (1.55 - Math.abs(i) * 0.1)
      ctx.strokeStyle = colors[(i + 3) % 3]
      ctx.lineWidth = size * 0.11
      ctx.beginPath()
      ctx.moveTo(x, size * 0.6)
      ctx.quadraticCurveTo(x * 1.2, size * 0.8 + len * 0.4, x * 1.7 + s.tail * size * 0.9 + (reduced ? 0 : Math.sin(t * 3 + i) * clamp(Math.abs(s.vx) / 60, 0, 1)), size * 0.7 + len)
      ctx.stroke()
    }
    const lamp = (x0: number) => {
      // paper lit from behind
      if (b < 0.01) return
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, x0)
      g.addColorStop(0, '#fff8dc')
      g.addColorStop(0.45, glowColor)
      g.addColorStop(1, clear(glowColor))
      ctx.globalAlpha = b * 0.85
      ctx.fillStyle = g
      ctx.fill()
      ctx.globalAlpha = 1
    }
    const inner = size * 0.56
    for (let i = 0; i < POINTS; i++) {
      // each point is a folded cone: one light side, one in shade
      const a = (i / POINTS) * TAU - TAU / 4
      const half = TAU / POINTS / 2
      for (const f of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(Math.cos(a) * size, Math.sin(a) * size)
        ctx.lineTo(Math.cos(a + half * f) * inner, Math.sin(a + half * f) * inner)
        ctx.lineTo(Math.cos(a) * inner * 0.7, Math.sin(a) * inner * 0.7)
        ctx.closePath()
        ctx.fillStyle = colors[0]
        ctx.fill()
        ctx.fillStyle = f > 0 ? 'rgba(40,0,20,.28)' : 'rgba(255,255,255,.12)'
        ctx.fill()
        lamp(size)
      }
    }
    for (let i = 0; i < POINTS; i++) {
      const a = (i / POINTS) * TAU - TAU / 4 - TAU / POINTS / 2
      const e = a + TAU / POINTS
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(Math.cos(a) * inner, Math.sin(a) * inner)
      ctx.lineTo(Math.cos(e) * inner, Math.sin(e) * inner)
      ctx.closePath()
      ctx.fillStyle = colors[1]
      ctx.fill()
      ctx.fillStyle = `rgba(60,0,20,${0.05 + ((i * 3) % 8) * 0.025})`
      ctx.fill()
      lamp(size * 0.9)
      ctx.strokeStyle = colors[2]
      ctx.lineWidth = 1.5
      ctx.stroke()
    }
    // foil rosette in the middle
    ctx.fillStyle = colors[2]
    ctx.beginPath()
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * TAU
      const q = size * (0.25 + 0.05 * Math.cos(a * 8))
      ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q)
    }
    ctx.fill()
    ctx.fillStyle = b > 0.5 ? '#fff' : colors[0]
    ctx.beginPath()
    ctx.arc(0, 0, size * 0.1, 0, TAU)
    ctx.fill()
    ctx.restore()

    if (reduced) return false
    return s.held || Math.hypot(s.vx, s.vy) > 2.5 || Math.abs(s.x - ax) > 1 || Math.abs(s.tail) > 0.01 || Math.abs(s.dtail) > 0.02 || Math.abs((s.on ? 1 : 0) - b) > 0.01
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    s.on = lit
    wake()
  }, [lit])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[top, side, below, side]} className={className} style={style}>
      {children}
      {enabled && (
        <button
          ref={hit}
          type="button"
          aria-label="Paper lantern: switch the light"
          onPointerDown={(e) => {
            const c = ref.current!.getBoundingClientRect()
            s.held = !e.button
            s.gx = e.clientX - c.left - s.x
            s.gy = e.clientY - c.top - s.y
            s.moved = 0
          }}
          onClick={(e) => {
            // the click at the end of a drag is not a tap
            if (e.detail && s.moved > 6) return
            s.on = !s.on
            wake()
          }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: size * 2,
            height: size * 2,
            padding: 0,
            border: 0,
            borderRadius: '50%',
            background: 'none',
            cursor: 'grab',
            touchAction: 'none',
            zIndex: 2,
          }}
        />
      )}
    </AnticHost>
  )
}
