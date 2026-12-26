import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticOverlay, clamp, pick, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface CheckboxRocketLaunchProps extends AnticProps {
  /** Anything with checkboxes in it. */
  children: ReactNode
  /** Rocket height in px. Default 54. */
  size?: number
  /** Body colour. Default `"#f4f6fb"`. */
  color?: string
  /** Colour of the nose, fins and window ring. Default `"#ff4d5e"`. */
  accent?: string
  /** Flame colour. Default `"#ffb020"`. */
  flame?: string
  /** Colours of the firework at the end. */
  sparkColors?: string[]
  /** Flight speed. 1 is normal. Default 1. */
  speed?: number
  /** Called when a rocket bursts. */
  onBurst?: () => void
  className?: string
  style?: CSSProperties
}

interface Rocket {
  x: number
  y: number
  vx: number
  vy: number
  /** Heading, 0 is straight up. */
  a: number
  age: number
  held: boolean
  gone: boolean
}
interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  age: number
  life: number
  /** Empty for smoke. */
  color: string
}

const COLORS = ['#ffd166', '#ff5d8f', '#4cc9f0', '#80ed99', '#ffffff']
const WAIT = 0.5 // seconds of shaking on the pad
const { atan2, cos, exp, hypot, min, sin } = Math

/**
 * Tick a checkbox and a rocket blasts off from it, up past the list, to burst
 * into a firework. Catch it on the way and throw it somewhere else.
 */
export function CheckboxRocketLaunch({
  children,
  size = 54,
  color = '#f4f6fb',
  accent = '#ff4d5e',
  flame = '#ffb020',
  sparkColors = COLORS,
  speed = 1,
  onBurst,
  className,
  style,
  ...schedule
}: CheckboxRocketLaunchProps) {
  const enabled = useEnabled(schedule)
  const hit = useRef<HTMLSpanElement | null>(null)
  const s = useRef({ rockets: [] as Rocket[], bits: [] as Bit[] }).current

  const bit = (x: number, y: number, vx: number, vy: number, r: number, life: number, c = '') => {
    if (s.bits.length < 320) s.bits.push({ x, y, vx, vy, r, age: 0, life, color: c })
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const Z = size / 54
    for (const p of s.rockets) {
      p.age += dt
      if (p.held) {
        if (!pointer.down) {
          // let go: it flies where it was thrown
          p.held = false
          if (hypot(pointer.vx, pointer.vy) > 120) p.a = atan2(pointer.vx, -pointer.vy)
          p.vx = clamp(pointer.vx, -900, 900)
          p.vy = clamp(pointer.vy, -900, 900)
          p.age = WAIT
        } else {
          const k = min(1, dt * 26)
          const dx = pointer.x - p.x
          p.x += dx * k
          p.y += (pointer.y - p.y) * k
          // the engine still runs, so it strains in the hand
          p.a += (clamp(dx * 0.03, -1, 1) + sin(t * 31) * 0.12 - p.a) * min(1, dt * 10)
          p.vx = p.vy = 0
          p.age = min(p.age, WAIT + 0.4)
        }
      }
      const lit = p.age > WAIT * 0.35
      if (reduced) {
        p.gone = p.age > 1.4
      } else if (!p.held && p.age > WAIT) {
        const fly = p.age - WAIT
        // passing the cursor close by knocks it off course
        const d = hypot(p.x - pointer.x, p.y - pointer.y)
        if (pointer.inside && d < 90 && fly > 0.35 && hypot(pointer.vx, pointer.vy) > 60) p.a += (sin(p.a) * (pointer.y - p.y) + cos(p.a) * (p.x - pointer.x) > 0 ? 1 : -1) * (1 - d / 90) * dt * 5
        // left alone it straightens up, with a wobble
        p.a += (sin(p.age * 6) * 0.22 - atan2(sin(p.a), cos(p.a))) * dt * 2.2
        const push = (260 + 900 * min(1, fly)) * speed
        const drag = exp(-dt * 1.5)
        p.vx = p.vx * drag + sin(p.a) * push * dt
        p.vy = p.vy * drag - cos(p.a) * push * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        const top = size * 0.8 + 14
        if (p.y < top || p.x < 24 || p.x > w - 24 || p.y > h - 24 || fly > 3.2) {
          p.gone = true
          burst(clamp(p.x, 24, w - 24), clamp(p.y, 40, h - 24))
        }
      }
      // smoke: rolls out sideways on the pad, trails behind in the air
      if (lit && !reduced && Math.random() < dt * 60) {
        const bx = p.x - sin(p.a) * size * 0.55
        const by = p.y + cos(p.a) * size * 0.55
        if (p.age < WAIT + 0.15) bit(bx, by, rand(-90, 90), rand(-16, 12), rand(3, 6) * Z, rand(0.6, 1))
        else bit(bx, by, rand(-18, 18) - p.vx * 0.05, rand(10, 60), rand(2, 5) * Z, rand(0.5, 0.9))
      }
    }
    s.rockets = s.rockets.filter((p) => !p.gone)

    for (let i = s.bits.length - 1; i >= 0; i--) {
      const b = s.bits[i]
      b.age += dt / b.life
      if (b.age >= 1) {
        s.bits.splice(i, 1)
        continue
      }
      const k = exp(-dt * (b.color ? 2.2 : 3))
      b.vx *= k
      b.vy = b.vy * k + (b.color ? 170 : -20) * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.color) {
        ctx.globalAlpha = min(1, 2 * (1 - b.age)) * (b.age > 0.6 ? 0.5 + 0.5 * sin(t * 50 + i) : 1)
        ctx.strokeStyle = b.color
        ctx.lineWidth = b.r
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(b.x, b.y)
        ctx.lineTo(b.x - b.vx * 0.06, b.y - b.vy * 0.06)
        ctx.stroke()
      } else {
        ctx.globalAlpha = 0.42 * (1 - b.age)
        ctx.fillStyle = '#c9d1de'
        ctx.beginPath()
        ctx.arc(b.x, b.y, b.r * (1 + b.age * 2), 0, 7)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1

    for (const p of s.rockets) {
      const pad = p.age < WAIT
      const grow = reduced ? 1 : min(1, p.age / 0.16)
      ctx.save()
      ctx.translate(p.x + (pad && !reduced ? sin(t * 90) * 1.6 : 0), p.y)
      ctx.rotate(p.a)
      ctx.scale(Z * grow * (1 + (pad ? 0.12 * sin(grow * 3.14) : 0)), Z * grow)
      rocket(ctx, p.age > WAIT * 0.35 && !reduced ? (pad ? 0.45 : 1) * (0.85 + 0.25 * sin(t * 67)) : 0)
      ctx.restore()
    }

    const last = s.rockets[s.rockets.length - 1]
    if (hit.current) {
      hit.current.style.display = last && !reduced ? '' : 'none'
      if (last) hit.current.style.transform = `translate(${last.x - 38}px,${last.y - 38}px)`
    }
    return s.rockets.length + s.bits.length > 0
  }

  const burst = (x: number, y: number) => {
    for (let i = 0; i < 76; i++) {
      const a = (i / 76) * 6.283 + rand(-0.05, 0.05)
      const v = i % 3 ? rand(230, 430) : rand(60, 210)
      bit(x, y, cos(a) * v, sin(a) * v, rand(1.6, 3.2), rand(0.8, 1.5), pick(sparkColors.length ? sparkColors : COLORS))
    }
    onBurst?.()
  }

  /** A stubby rocket, 54 px tall, pointing up. */
  const rocket = (ctx: CanvasRenderingContext2D, fire: number) => {
    if (fire) {
      for (const [r, l, c] of [[7, 30, accent], [5.4, 23, flame], [3, 13, '#fff6cf']] as const) {
        ctx.fillStyle = c
        ctx.beginPath()
        ctx.moveTo(-r, 20)
        ctx.quadraticCurveTo(-r, 24 + l * fire * 0.5, 0, 22 + l * fire)
        ctx.quadraticCurveTo(r, 24 + l * fire * 0.5, r, 20)
        ctx.fill()
      }
    }
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.moveTo(-9, 4)
    ctx.quadraticCurveTo(-19, 10, -17, 25)
    ctx.quadraticCurveTo(-12, 18, -6, 18)
    ctx.lineTo(6, 18)
    ctx.quadraticCurveTo(12, 18, 17, 25)
    ctx.quadraticCurveTo(19, 10, 9, 4)
    ctx.fill()
    ctx.fillStyle = '#5a6478'
    ctx.fillRect(-6, 17, 12, 5)
    const body = () => {
      ctx.beginPath()
      ctx.moveTo(0, -29)
      ctx.bezierCurveTo(11, -20, 14, -2, 8, 19)
      ctx.lineTo(-8, 19)
      ctx.bezierCurveTo(-14, -2, -11, -20, 0, -29)
    }
    ctx.save()
    body()
    ctx.clip()
    ctx.fillStyle = color
    ctx.fillRect(-15, -30, 30, 50)
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.moveTo(-15, -30)
    ctx.lineTo(-15, -15)
    ctx.quadraticCurveTo(0, -10, 15, -15)
    ctx.lineTo(15, -30)
    ctx.fill()
    const g = ctx.createLinearGradient(-12, 0, 12, 0)
    g.addColorStop(0, 'rgba(255,255,255,.1)')
    g.addColorStop(0.3, 'rgba(255,255,255,.55)')
    g.addColorStop(0.55, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(20,30,70,.42)')
    ctx.fillStyle = g
    ctx.fillRect(-15, -30, 30, 50)
    ctx.restore()
    ctx.fillStyle = '#2b5f9e'
    ctx.strokeStyle = accent
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.arc(0, -3, 5.2, 0, 7)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,.75)'
    ctx.beginPath()
    ctx.arc(-1.6, -4.8, 1.5, 0, 7)
    ctx.fill()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(() => {
    if (!enabled) s.rockets.length = s.bits.length = 0
  }, [enabled])

  return (
    <div
      data-antic=""
      className={className}
      style={style}
      onChange={(e) => {
        const box = e.target as unknown as HTMLInputElement
        if (!enabled || box.type !== 'checkbox' || !box.checked || !ref.current) return
        const c = ref.current.getBoundingClientRect()
        const r = box.getBoundingClientRect()
        if (s.rockets.length > 4) s.rockets.shift()
        s.rockets.push({ x: r.left - c.left + r.width / 2, y: r.top - c.top + r.height / 2 - size * 0.3, vx: 0, vy: 0, a: 0, age: 0, held: false, gone: false })
        wake()
      }}
    >
      {children}
      {enabled && (
        <>
          <AnticOverlay canvasRef={ref} />
          <span
            ref={hit}
            onPointerDown={(e) => {
              const p = s.rockets[s.rockets.length - 1]
              if (e.button || !p) return
              p.held = true
              wake()
            }}
            style={{ position: 'fixed', left: 0, top: 0, width: 76, height: 76, borderRadius: 38, cursor: 'grab', touchAction: 'none', zIndex: 9999, display: 'none', userSelect: 'none' }}
          />
        </>
      )}
    </div>
  )
}
