import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface FireflyCupGatherProps extends AnticProps {
  /** The element the fireflies keep company. */
  children: ReactNode
  /** How many fireflies. Default 14, at most 40. */
  count?: number
  /** Glow colour, any opaque CSS colour. Default a warm yellow-green; pick something deeper on light pages. */
  color?: string
  /** How far around the element they roam, in px. Default 72. */
  spread?: number
  /** Radius of a full flash, in px. Default 16. */
  glow?: number
  /** Only come out while focus is inside the element. Default false. */
  focusOnly?: boolean
  className?: string
  style?: CSSProperties
}

interface Fly {
  x: number
  y: number
  vx: number
  vy: number
  /** Heading it wanders along. */
  a: number
  speed: number
  /** Blink phase and its own natural rate, rad and rad/s. */
  th: number
  rate: number
  /** Where it circles inside cupped hands: angle, radius, turn rate. */
  o: number
  r: number
  turn: number
}

const MAX = 40
const PAD = 28
const FLASH = 0.3 // share of each blink cycle spent lit

/**
 * Fireflies drift around whatever you wrap, blinking in loose sync. Hold the
 * mouse down nearby to cup them at the cursor; let go and they scatter.
 */
export function FireflyCupGather({
  children,
  count = 14,
  color = '#d9f76a',
  spread = 72,
  glow = 16,
  focusOnly = false,
  className,
  style,
  ...schedule
}: FireflyCupGatherProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    flies: [] as Fly[],
    cup: false,
    wasDown: false,
    /** How closed the hands are, 0 to 1. */
    hold: 0,
    /** Sum of every blink phase as a vector: what the swarm is doing on the whole. */
    mx: 0,
    my: 0,
    focus: false,
    vis: 0,
    light: null as CanvasGradient | null,
    lightOf: '',
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced, readColor }: Frame) => {
    if (w < 2 || h < 2) return
    const n = clamp(count | 0, 1, MAX)
    const flies = s.flies
    while (flies.length < n) {
      flies.push({
        x: rand(PAD, w - PAD),
        y: rand(PAD, h - PAD),
        vx: 0,
        vy: 0,
        a: rand(0, TAU),
        speed: rand(14, 30),
        th: rand(0, TAU),
        rate: rand(2, 2.8),
        o: rand(0, TAU),
        r: rand(5, 22),
        turn: rand(2, 5) * (flies.length & 1 ? 1 : -1),
      })
    }
    flies.length = n

    const show = !focusOnly || s.focus ? 1 : 0
    s.vis = reduced ? show : s.vis + (show - s.vis) * Math.min(1, dt * 2.5)
    ctx.clearRect(0, 0, w, h)
    if (!show && s.vis < 0.01) {
      s.vis = 0
      return false // gone until focus comes back
    }

    // hands dragged past the edge wait just inside it, so the swarm never leaves the canvas
    const px = clamp(pointer.x, 38, Math.max(38, w - 38))
    const py = clamp(pointer.y, 38, Math.max(38, h - 38))
    if (pointer.down && !s.wasDown && pointer.inside && !reduced) s.cup = true
    const release = s.cup && !pointer.down
    if (release) s.cup = false
    s.wasDown = pointer.down
    const cup = s.cup
    s.hold += ((cup ? 1 : 0) - s.hold) * Math.min(1, dt * (cup ? 4 : 8))
    // each fly's blink is tugged toward the swarm's: loosely when free, tightly when cupped
    const pull = (cup ? 3.2 : 0.9) / n
    let mx = 0
    let my = 0

    /* move them, and mark each with a dark speck so they exist on light pages too */
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      const f = flies[i]
      if (!reduced) {
        if (cup) {
          // spring toward a small orbit around the cursor
          f.o += f.turn * dt
          f.vx += ((px + Math.cos(f.o) * f.r - f.x) * 26 - f.vx * 8) * dt
          f.vy += ((py + Math.sin(f.o) * f.r * 0.75 - f.y) * 26 - f.vy * 8) * dt
        } else {
          if (release) {
            // burst out of the hands, all flashing at once
            f.a = Math.atan2(f.y - py, f.x - px)
            const v = rand(140, 340)
            f.vx = Math.cos(f.a) * v + clamp(pointer.vx, -600, 600) * 0.3
            f.vy = Math.sin(f.a) * v + clamp(pointer.vy, -600, 600) * 0.3
            f.th = rand(-0.4, 0.4)
          }
          f.a += rand(-14, 14) * dt
          // strayed too far: curve back toward the element
          if (f.x < PAD || f.x > w - PAD || f.y < PAD || f.y > h - PAD) {
            f.a += Math.sin(Math.atan2(h / 2 - f.y, w / 2 - f.x) - f.a) * 4 * dt
          }
          f.vx += (Math.cos(f.a) * f.speed - f.vx) * 2.2 * dt
          f.vy += (Math.sin(f.a) * f.speed - f.vy) * 2.2 * dt
        }
        f.x += f.vx * dt
        f.y += f.vy * dt
        // thrown at the edge of the canvas, it turns back instead of vanishing
        if (f.x < 12 || f.x > w - 12) {
          f.x = clamp(f.x, 12, w - 12)
          f.vx *= -0.5
        }
        if (f.y < 12 || f.y > h - 12) {
          f.y = clamp(f.y, 12, h - 12)
          f.vy *= -0.5
        }
        f.th += (f.rate + pull * (s.my * Math.cos(f.th) - s.mx * Math.sin(f.th))) * dt
      }
      mx += Math.cos(f.th)
      my += Math.sin(f.th)
      ctx.moveTo(f.x + 1.2, f.y)
      ctx.arc(f.x, f.y, 1.2, 0, TAU)
    }
    s.mx = mx
    s.my = my
    ctx.fillStyle = '#1a1c0e'
    ctx.globalAlpha = s.vis * 0.5
    ctx.fill()

    /* the light: one unit-radius gradient, scaled and placed per fly */
    if (!s.light || s.lightOf !== readColor(color)) {
      ctx.fillStyle = '#d9f76a'
      ctx.fillStyle = color // an unusable colour is ignored and the default stays
      const c = ctx.fillStyle
      const hex = typeof c === 'string' && c[0] === '#' ? c : '#d9f76a'
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, '#fff')
      g.addColorStop(0.1, hex)
      g.addColorStop(0.3, hex + '6e')
      g.addColorStop(0.62, hex + '1c')
      g.addColorStop(1, hex + '00')
      s.light = g
      s.lightOf = readColor(color)
    }
    ctx.fillStyle = s.light
    for (let i = 0; i < n; i++) {
      const f = flies[i]
      const p = (((f.th / TAU) % 1) + 1) % 1
      const flash = p < FLASH ? Math.sin((p / FLASH) * Math.PI) ** 2 : 0
      const b = reduced ? 0.6 : Math.min(1, Math.max(flash, 0.1) + s.hold * 0.3)
      const r = glow * (0.5 + 0.5 * b)
      ctx.save()
      ctx.globalAlpha = s.vis * (0.12 + 0.88 * b)
      ctx.translate(f.x, f.y)
      ctx.scale(r, r)
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
    if (s.hold > 0.02) {
      // light leaking between the fingers
      ctx.save()
      ctx.globalAlpha = s.vis * s.hold * 0.2
      ctx.translate(px, py)
      ctx.scale(glow * 3.2, glow * 3.2)
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
    ctx.globalAlpha = 1

    return !reduced
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // Follow focus moving in and out of the wrapped element.
  useEffect(() => {
    const el = host.current
    if (!el || !enabled || !focusOnly) return
    const sync = (e: FocusEvent) => {
      s.focus = e.type === 'focusin' || (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))
      wake()
    }
    s.focus = el.contains(document.activeElement)
    wake()
    el.addEventListener('focusin', sync)
    el.addEventListener('focusout', sync)
    return () => {
      el.removeEventListener('focusin', sync)
      el.removeEventListener('focusout', sync)
    }
  }, [enabled, focusOnly])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={spread} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
