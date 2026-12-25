import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import {
  AnticHost,
  TAU,
  clamp,
  prefersReducedMotion,
  rand,
  useAnticCanvas,
  useEnabled,
  type AnticProps,
  type Frame,
} from '../../core'

export interface CorkPopButtonProps extends AnticProps {
  /** The button that gets the cork. */
  children: ReactNode
  /** Seconds of holding to reach full pressure. Default 1.1. */
  charge?: number
  /** How far above the button the cork may fly, in px. Default 180. */
  reach?: number
  /** Cork colour. */
  cork?: string
  /** Foil collar colour. */
  foil?: string
  /** Foam colour. */
  foam?: string
  /** Called when the cork fires, with the pressure from 0 to 1. */
  onPop?: (pressure: number) => void
  className?: string
  style?: CSSProperties
}

interface Cork {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  spin: number
  age: number
  rest: boolean
}
interface Bubble {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  age: number
  life: number
}

const SIDE = 72 // canvas reach left and right of the button
const BOTTOM = 64 // and below, for foam drips and corks that roll off
const R = 7 // cork collision radius
const SEAT = 14 // seated cork centre, px above the button
const MAX_CORKS = 5
const MAX_BUBBLES = 48
const GRAVITY = 1500
const CORK_LIFE = 4.5
const FOAM_LIFE = 3.2

/**
 * Puts a wired cork on top of a button. Hold the button to build pressure
 * and let go to fire it: the cork flies up, bounces on the button and rolls,
 * while foam spills over the edge and drips down the front.
 */
export function CorkPopButton({
  children,
  charge = 1.1,
  reach = 180,
  cork = '#dfb98a',
  foil = '#e2b93b',
  foam = '#fff6e0',
  onPop,
  className,
  style,
  ...schedule
}: CorkPopButtonProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    corks: [] as Cork[],
    bubbles: [] as Bubble[],
    hold: false,
    power: 0,
    seat: 1, // how far the next cork has grown in, 0 to 1
    wait: 0,
    fizz: 0,
    foam: 0, // how much foam the last pop made, 0 = none showing
    foamAge: 0,
    still: false, // reduced motion: showing the popped picture
    w: 0,
  }).current

  const bubble = (x: number, y: number, vx: number, vy: number, r: number) => {
    if (s.bubbles.length < MAX_BUBBLES) s.bubbles.push({ x, y, vx, vy, r, age: 0, life: rand(0.5, 1.1) })
  }

  const draw = ({ ctx, w, h, dt: raw, t, reduced }: Frame) => {
    const dt = Math.max(raw, 0)
    const cx = w / 2
    const top = reach // y of the button's top edge
    s.w = w
    ctx.clearRect(0, 0, w, h)
    if (w <= SIDE * 2) return false

    if (reduced) {
      // Two still pictures: corked, or popped with the cork lying beside the neck.
      if (!s.still) drawCork(ctx, cx, top - SEAT, 0, 1, 1, cork, cx, top)
      drawNeck(ctx, cx, top, foil)
      if (s.still) {
        drawFoam(ctx, cx, top, 1, 1.6, foam)
        drawCork(ctx, cx + 34, top - R, 1.4, 1, 1, cork)
      }
      return false
    }

    /* pressure builds while held; the next cork grows in after a pop */
    if (s.hold && s.seat >= 1) {
      s.power = Math.min(1, s.power + dt / charge)
      s.fizz += dt * 34 * s.power * s.power
      while (s.fizz >= 1) {
        s.fizz--
        bubble(cx + rand(-8, 8), top - 12, rand(-34, 34), -rand(20, 110), rand(1, 2.2))
      }
    } else if (s.seat < 1 && (s.wait -= dt) <= 0) s.seat = Math.min(1, s.seat + dt * 2.6)

    if (s.seat > 0) {
      // a cork under pressure rattles and creeps up
      const p = s.seat - 1
      drawCork(
        ctx,
        cx + Math.sin(t * 55) * s.power * 1.3,
        top - SEAT - s.power * 3,
        Math.sin(t * 43) * s.power * 0.07,
        1 + 2.7 * p * p * p + 1.7 * p * p,
        1,
        cork,
        s.seat < 1 ? 0 : cx,
        top,
      )
    }
    drawNeck(ctx, cx, top, foil)

    if (s.foam) {
      s.foamAge += dt
      if (s.foamAge < FOAM_LIFE) drawFoam(ctx, cx, top, s.foam, s.foamAge, foam)
      else s.foam = 0
    }

    /* flown corks: bounce on the button, then roll to a stop or drop off the end */
    for (let i = s.corks.length - 1; i >= 0; i--) {
      const c = s.corks[i]
      const onTop = c.x > SIDE && c.x < w - SIDE
      c.age += dt
      if (c.rest) {
        c.vx *= Math.exp(-2.2 * dt)
        if (Math.abs(c.vx) < 5) c.vx = 0
        c.x += c.vx * dt
        c.a += (c.vx / R) * dt
        if (!onTop) {
          // rolled off the end: clear the side of the button and fall
          c.rest = false
          c.vx = (c.x < cx ? -1 : 1) * Math.max(60, Math.abs(c.vx))
          c.spin = c.vx / R
        }
      } else {
        c.vy += GRAVITY * dt
        c.x += c.vx * dt
        c.y += c.vy * dt
        c.a += c.spin * dt
        // landing: only when it came down onto the top edge from above
        if (onTop && c.vy > 0 && c.y + R >= top && c.y + R - c.vy * dt <= top + 1) {
          c.y = top - R
          c.vy *= -0.42
          c.vx *= 0.75
          c.spin = c.vx / R
          if (c.vy > -70) {
            c.vy = 0
            c.rest = true
          }
        }
      }
      const fade = clamp((CORK_LIFE - c.age) / 0.5, 0, 1) * clamp((h - R - c.y) / 34, 0, 1)
      if (!fade) s.corks.splice(i, 1)
      else drawCork(ctx, c.x, c.y, c.a, 1, fade, cork)
    }

    /* spray */
    ctx.fillStyle = foam
    for (let i = s.bubbles.length - 1; i >= 0; i--) {
      const b = s.bubbles[i]
      b.age += dt
      b.vy += 520 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      const k = 1 - b.age / b.life
      if (k <= 0 || (b.vy > 0 && b.y > top - 1 && b.x > SIDE && b.x < w - SIDE)) {
        s.bubbles[i] = s.bubbles[s.bubbles.length - 1]
        s.bubbles.pop()
        continue
      }
      ctx.globalAlpha = Math.min(1, k * 2) * 0.9
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.r * (0.6 + 0.4 * k), 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    return s.hold || s.seat < 1 || s.foam > 0 || s.corks.length > 0 || s.bubbles.length > 0
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  const press = () => {
    s.hold = true // if a new cork is still growing in, pressure starts building once it is seated
    wake()
  }
  const pop = () => {
    if (!s.hold) return
    s.hold = false
    if (s.seat < 1) return
    if (prefersReducedMotion()) {
      s.still = !s.still
      if (s.still) onPop?.(1)
      return wake()
    }
    const p = Math.max(s.power, 0.18)
    // full pressure tops out just inside `reach`; the drift brings it down on the button, more or less
    const up = Math.sqrt(2 * GRAVITY * Math.max(20, reach - SEAT - 16) * (0.15 + 0.85 * p))
    const drift = clamp((rand(-0.7, 0.7) * (s.w / 2 - SIDE) * GRAVITY) / (2 * up), -240, 240)
    const x = s.w / 2
    const y = reach - SEAT
    if (s.corks.length >= MAX_CORKS) s.corks.shift()
    s.corks.push({ x, y, vx: drift, vy: -up, a: 0, spin: rand(-14, 14), age: 0, rest: false })
    for (let i = 10 + 22 * p; i > 0; i--) bubble(x + rand(-6, 6), y, rand(-110, 110), -rand(90, 300) * (0.5 + p), rand(1.4, 3.4))
    s.foam = 0.45 + 0.55 * p
    s.foamAge = s.power = s.seat = 0
    s.wait = 0.7
    wake()
    onPop?.(p)
  }
  // The listeners are attached once; this keeps them calling the latest closures.
  const live = useRef({ press, pop })
  live.current = { press, pop }

  useEffect(() => {
    const el = host.current
    if (!enabled || !el) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return
      if (e.type === 'keyup') live.current.pop()
      else if (!e.repeat) live.current.press()
    }
    const down = (e: PointerEvent) => {
      if (!e.button) live.current.press()
    }
    const up = () => live.current.pop()
    el.addEventListener('pointerdown', down)
    el.addEventListener('keydown', key)
    el.addEventListener('keyup', key)
    el.addEventListener('focusout', up) // Tab away with the key still held
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('keydown', key)
      el.removeEventListener('keyup', key)
      el.removeEventListener('focusout', up)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [enabled])

  return (
    <AnticHost
      canvasRef={ref}
      hostRef={host}
      bleed={[reach, SIDE, BOTTOM, SIDE]}
      className={className}
      style={{ display: 'inline-block', userSelect: 'none', WebkitUserSelect: 'none', ...style }}
    >
      {children}
    </AnticHost>
  )
}

/** A champagne cork centred on (x, y). Pass `cageX`/`cageY` (neck centre, button top) to wire it down. */
function drawCork(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  scale: number,
  alpha: number,
  color: string,
  cageX = 0,
  cageY = 0,
) {
  if (cageX) {
    // the wire cage: up one side of the neck, over the head, down the other
    ctx.beginPath()
    ctx.moveTo(cageX - 7.5, cageY - 11)
    ctx.arc(x, y - 5, 8.6, Math.PI, 0)
    ctx.lineTo(cageX + 7.5, cageY - 11)
    ctx.strokeStyle = 'rgba(190,198,210,.9)'
    ctx.lineWidth = 1
    ctx.stroke()
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(scale, scale)
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(-5, -3)
  ctx.lineTo(5, -3)
  ctx.lineTo(4, 9)
  ctx.lineTo(-4, 9)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(0, -5, 7.5, 5.5, 0, 0, TAU)
  ctx.fill()
  ctx.fillStyle = 'rgba(96,54,12,.2)'
  ctx.fillRect(1.2, 0, 3, 9)
  ctx.fillStyle = 'rgba(255,255,255,.32)'
  ctx.beginPath()
  ctx.ellipse(-2.6, -6.6, 3, 1.7, -0.3, 0, TAU)
  ctx.fill()
  ctx.restore()
}

/** The foil-wrapped bottle neck poking out of the button's top edge. */
function drawNeck(ctx: CanvasRenderingContext2D, cx: number, top: number, foil: string) {
  ctx.fillStyle = foil
  ctx.beginPath()
  ctx.moveTo(cx - 9, top + 0.5)
  ctx.lineTo(cx - 7, top - 12)
  ctx.lineTo(cx + 7, top - 12)
  ctx.lineTo(cx + 9, top + 0.5)
  ctx.fill()
  ctx.fillRect(cx - 8, top - 13.5, 16, 3.5)
  ctx.fillStyle = 'rgba(255,255,255,.34)'
  ctx.fillRect(cx - 8, top - 13.5, 16, 3.5)
  ctx.fillStyle = 'rgba(70,40,0,.16)'
  ctx.fillRect(cx + 2.5, top - 10, 4.5, 10.5)
}

/** Foam welling out of the neck, mounding on the top edge and dripping down the front. */
function drawFoam(ctx: CanvasRenderingContext2D, cx: number, top: number, amount: number, age: number, color: string) {
  const swell = 1 - (1 - Math.min(1, age / 0.22)) ** 2
  const run = 1 - (1 - Math.min(1, age / 1.5)) ** 2
  const k = amount * swell
  ctx.save()
  ctx.globalAlpha = clamp((FOAM_LIFE - age) / 1.1, 0, 1) * 0.96
  ctx.fillStyle = ctx.strokeStyle = color
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let j = -3; j <= 3; j++) {
    const d = Math.abs(j)
    ctx.moveTo(cx + j * 6.4 * k, top)
    ctx.arc(cx + j * 6.4 * k, top - 1 - (3 - d) * 1.1 * k, (6.2 - d * 1.3) * k, 0, TAU)
  }
  ctx.moveTo(cx, top - 13)
  ctx.arc(cx, top - 13, 5.4 * k, 0, TAU)
  ctx.arc(cx - 4.5, top - 8, 3.6 * k, 0, TAU)
  ctx.arc(cx + 5, top - 6.5, 3.2 * k, 0, TAU)
  ctx.fill()
  for (const [dx, len, wide] of [
    [-15, 15, 4.6],
    [8, 24, 5.2],
    [19, 11, 3.6],
  ]) {
    ctx.beginPath()
    ctx.lineWidth = wide * k
    ctx.moveTo(cx + dx * k, top)
    ctx.lineTo(cx + dx * k, top + len * k * run)
    ctx.stroke()
  }
  ctx.restore()
}
