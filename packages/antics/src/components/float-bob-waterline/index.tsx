import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface FloatBobWaterlineProps extends AnticProps {
  /** The container that fills with water. */
  children?: ReactNode
  /** Labels of the floating chips. */
  items?: string[]
  /** How full it is, 0 to 1. Default 0.5. */
  level?: number
  /** Water colour. Default `"#1f8fff"`. */
  water?: string
  /** Chip colours, used in turn. */
  chipColors?: string[]
  /** How lively the chips float, 1 to 3. Default 2. */
  buoyancy?: number
  /** Corner radius of the container in px, so the water fits it. Default 14. */
  radius?: number
  /** Called when a chip is clicked (not dragged). */
  onPick?: (item: string) => void
  className?: string
  style?: CSSProperties
}

interface Chip {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  w: number
  h: number
  /** How deep it was a moment ago, to notice the splash. */
  wet: number
}
interface Drop {
  x: number
  y: number
  vx: number
  vy: number
  r: number
}

const { min, max, abs, sin, cos, hypot } = Math
const TOP = 130 // room above the container for jumps and splashes
const STEP = 5 // px between water columns
const Q = 1 / 120
const TINTS = ['#ffd23f', '#ff6b6b', '#3ecf8e', '#c792ff', '#ff9f45']
const ITEMS = ['Design', 'Travel', 'Music', 'Food']

/**
 * Water fills the lower part of a container and your chips float on it. Push
 * one under and let go: it shoots back out with a splash. Throw them around,
 * or drag the cursor through the water to make waves.
 */
export function FloatBobWaterline({
  children,
  items = ITEMS,
  level = 0.5,
  water = '#1f8fff',
  chipColors = TINTS,
  buoyancy = 2,
  radius = 14,
  onPick,
  className,
  style,
  ...schedule
}: FloatBobWaterlineProps) {
  const enabled = useEnabled(schedule)
  const box = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    chips: [] as Chip[],
    drops: [] as Drop[],
    up: new Float32Array(0),
    v: new Float32Array(0),
    held: -1,
    /** Where on the chip it is held, and whether this press became a drag. */
    gx: 0,
    gy: 0,
    moved: false,
    left: 0,
    /** Client position of the press. */
    from: [0, 0],
    lx: 0,
    under: false,
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer: p, reduced }: Frame) => {
    const els = box.current?.children
    if (!els || w < 40) return false
    const n = Math.ceil(w / STEP) + 1
    if (s.up.length !== n) {
      s.up = new Float32Array(n)
      s.v = new Float32Array(n)
    }
    const { up, v, chips } = s
    const flat = h - (h - TOP) * clamp(level, 0, 1)
    const col = (x: number) => clamp(Math.round(x / STEP), 0, n - 1)
    const surface = (x: number) => flat - up[col(x)]
    const push = (x: number, power: number, reach = 3) => {
      const c = col(x)
      for (let i = max(0, c - reach); i <= min(n - 1, c + reach); i++) v[i] += power * (1 - abs(i - c) / (reach + 1))
    }
    const splash = (x: number, power: number) => {
      for (let i = min(16, power / 38); i > 0 && s.drops.length < 90; i--) {
        s.drops.push({ x: x + rand(-14, 14), y: surface(x) - 2, vx: rand(-0.35, 0.35) * power, vy: -rand(0.25, 0.85) * power, r: rand(1.5, 3.6) })
      }
    }

    /* chips are real elements: keep one body per element */
    chips.length = min(chips.length, els.length)
    for (let i = 0; i < els.length; i++) {
      const el = els[i] as HTMLElement
      const c = (chips[i] ??= { x: (w * (i + 0.7)) / (els.length + 0.4), y: reduced ? flat - 8 : TOP - 10 - i * 26, vx: 0, vy: 0, a: rand(-0.4, 0.4), va: 0, w: 0, h: 0, wet: 0 })
      c.w = el.offsetWidth
      c.h = el.offsetHeight
      if (reduced && s.held !== i) Object.assign(c, { y: flat - 8, a: 0, vx: 0, vy: 0 })
    }

    let live = 0
    s.left = reduced ? Q : min(s.left + dt, 0.05)
    while (s.left >= Q) {
      s.left -= Q
      chips.forEach((c, i) => {
        if (i === s.held) {
          // carried on a stiff spring, so it still tilts and drags water along
          const tx = clamp(p.x - s.gx, c.w / 2, w - c.w / 2)
          const ty = clamp(p.y - s.gy, 12, h - c.h / 2)
          const k = reduced ? 1 : 0.22
          c.vx = clamp(((tx - c.x) * k) / Q, -2200, 2200)
          c.vy = clamp(((ty - c.y) * k) / Q, -2200, 2200)
          c.va += (-c.a * 90 + c.vx * 0.012 - c.va * 12) * Q
        } else if (!reduced) {
          let deep = 0
          let turn = 0
          for (const side of [-1, 1]) {
            const ex = c.x + cos(c.a) * c.w * 0.36 * side
            const ey = c.y + sin(c.a) * c.w * 0.36 * side
            const d = clamp((ey + c.h / 2 - surface(ex)) / c.h, 0, 1)
            deep += d / 2
            turn -= d * side
          }
          c.vy += (1500 - 1500 * (1 + buoyancy * 0.95) * deep) * Q
          c.va += (turn * 46 - c.a * 14 * deep) * Q
          const thick = 1 - deep * 3.4 * Q
          c.vx = c.vx * thick + (surface(c.x - c.w / 2) - surface(c.x + c.w / 2)) * -deep * 3 * Q
          c.vy *= thick
          c.va *= 1 - (0.6 + deep * 5) * Q
        }
        c.x += c.vx * Q
        c.y += c.vy * Q
        c.a = clamp(c.a + c.va * Q, -1.2, 1.2)
        const hw = c.w / 2
        if (c.x < hw || c.x > w - hw) {
          c.x = clamp(c.x, hw, w - hw)
          c.vx *= -0.5
        }
        if (c.y > h - c.h / 2) {
          c.y = h - c.h / 2
          c.vy = min(0, c.vy)
        }
        if (c.y < 14) {
          c.y = 14
          c.vy = max(0, c.vy)
        }
        // it shoves the water it moves through, and splashes when it breaks the surface fast
        const deep = clamp((c.y + c.h / 2 - surface(c.x)) / c.h, 0, 1.5)
        if (deep > 0 && deep < 1.5) push(c.x, -c.vy * 0.011, Math.round(hw / STEP))
        if ((deep > 0.5) !== (c.wet > 0.5) && abs(c.vy) > 170 && !reduced) {
          splash(c.x, min(620, abs(c.vy)))
          push(c.x, -c.vy * 0.2, Math.round(hw / STEP))
        }
        c.wet = deep
        live = max(live, abs(c.vx) + abs(c.vy) + abs(c.va) * 20)
      })
      /* chips shoulder each other aside */
      for (let i = 0; i < chips.length; i++) {
        for (let j = i + 1; j < chips.length; j++) {
          const [a, b] = [chips[i], chips[j]]
          const ox = (a.w + b.w) / 2 + 3 - abs(b.x - a.x)
          const oy = (a.h + b.h) / 2 - abs(b.y - a.y)
          if (ox <= 0 || oy <= 0) continue
          const wa = i === s.held ? 0 : j === s.held ? 1 : 0.5
          if (ox < oy * 1.6 || reduced) {
            const d = (b.x < a.x ? -1 : 1) * ox
            a.x -= d * wa * 0.5
            b.x += d * (1 - wa) * 0.5
            const m = (a.vx + b.vx) / 2
            a.vx += (m - a.vx) * wa
            b.vx += (m - b.vx) * (1 - wa)
          } else {
            const d = (b.y < a.y ? -1 : 1) * oy
            a.y -= d * wa * 0.3
            b.y += d * (1 - wa) * 0.3
            b.vx += (b.x < a.x ? -1 : 1) * 6
          }
        }
      }
      if (reduced) continue
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < n; i++) {
          const l = up[max(0, i - 1)]
          const r = up[min(n - 1, i + 1)]
          v[i] += ((l + r - 2 * up[i]) * 2600 - up[i] * 60 - v[i] * 3.2) * Q * 0.5
        }
        for (let i = 0; i < n; i++) up[i] = clamp(up[i] + v[i] * Q * 0.5, -40, 40)
      }
    }
    for (let i = 0; i < n; i += 3) live = max(live, abs(up[i]) * 12, abs(v[i]) * 0.6)

    /* the cursor in the water */
    const under = p.inside && p.y > surface(p.x) && s.held < 0
    if (!reduced && p.inside && s.held < 0 && (under || s.under)) {
      const speed = hypot(p.vx, p.vy)
      if (under !== s.under && speed > 350) splash(p.x, min(420, speed * 0.4))
      if (p.y < flat + 70 && speed > 20) {
        const c0 = min(col(p.x), col(s.lx))
        const c1 = max(col(p.x), col(s.lx))
        for (let i = c0; i <= c1; i++) push(i * STEP, clamp(abs(p.vx) * 0.05 - p.vy * 0.05, -60, 60) / (1 + (c1 - c0) * 0.3), 3)
      }
    }
    s.under = under
    s.lx = p.x

    for (let i = 0; i < els.length; i++) {
      const c = chips[i]
      ;(els[i] as HTMLElement).style.transform = `translate(${(c.x - c.w / 2).toFixed(1)}px,${(c.y - TOP - c.h / 2).toFixed(1)}px) rotate(${c.a.toFixed(3)}rad)`
    }

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(0, -radius, w, h + radius, radius)
    ctx.clip()
    const skin = (dy: number) => {
      ctx.beginPath()
      for (let i = 0; i < n; i++) ctx.lineTo(i * STEP, flat - up[i] + dy)
    }
    skin(0)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.closePath()
    ctx.globalAlpha = 0.5
    ctx.fillStyle = water
    ctx.fill()
    ctx.globalAlpha = 1
    const g = ctx.createLinearGradient(0, flat, 0, h)
    g.addColorStop(0, 'rgba(255,255,255,.22)')
    g.addColorStop(0.3, 'rgba(255,255,255,0)')
    g.addColorStop(0.3, 'rgba(0,10,60,0)')
    g.addColorStop(1, 'rgba(0,10,60,.5)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(255,255,255,.75)'
    skin(1)
    ctx.stroke()
    ctx.lineWidth = 7
    ctx.strokeStyle = 'rgba(255,255,255,.13)'
    skin(7)
    ctx.stroke()
    ctx.fillStyle = water
    s.drops = s.drops.filter((d) => {
      if (reduced) return false
      d.vy += 1300 * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      ctx.beginPath()
      ctx.arc(d.x, d.y, d.r, 0, 7)
      ctx.fillStyle = water
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.55)'
      ctx.fillRect(d.x - d.r * 0.5, d.y - d.r * 0.5, d.r * 0.7, d.r * 0.7)
      if (d.vy < 0 || d.y < surface(d.x)) return true
      push(d.x, -14, 1)
      return false
    })
    ctx.restore()
    return !reduced && (t < 1 || live > 4 || s.held >= 0 || s.drops.length > 0)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const up = () => {
      const c = s.chips[s.held]
      if (c) {
        c.vx = clamp(c.vx, -900, 900)
        c.vy = clamp(c.vy, -900, 900)
      }
      s.held = -1
      wake()
    }
    const move = (e: PointerEvent) => {
      if (s.held >= 0 && hypot(e.clientX - s.from[0], e.clientY - s.from[1]) > 5) s.moved = true
    }
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    addEventListener('pointermove', move)
    return () => {
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      removeEventListener('pointermove', move)
      s.held = -1
      s.chips = []
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, 0, 0, 0]} className={className} style={style}>
      {children}
      <div ref={box} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {enabled &&
          items.map((item, i) => (
            <button
              key={item + i}
              type="button"
              onPointerDown={(e) => {
                const r = ref.current!.getBoundingClientRect()
                const c = s.chips[i]
                if (!c || e.button) return
                s.held = i
                s.moved = false
                s.gx = e.clientX - r.left - c.x
                s.gy = e.clientY - r.top - c.y
                s.from = [e.clientX, e.clientY]
                wake()
              }}
              onClick={() => {
                if (s.moved) return
                // a tap or the keyboard gives it a dunk
                const c = s.chips[i]
                if (c) c.vy += 520
                onPick?.(item)
                wake()
              }}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                font: 'inherit',
                fontSize: 14,
                fontWeight: 700,
                lineHeight: 1,
                whiteSpace: 'nowrap',
                padding: '11px 16px',
                border: 0,
                borderRadius: 99,
                color: '#1b1430',
                background: `linear-gradient(#ffffff80,#fff0 45%,#0000002e),${chipColors[i % chipColors.length] ?? TINTS[0]}`,
                boxShadow: 'inset 0 1px 0 #ffffffa0,0 3px 8px #0004',
                cursor: 'grab',
                pointerEvents: 'auto',
                touchAction: 'none',
                userSelect: 'none',
                WebkitUserSelect: 'none',
              }}
            >
              {item}
            </button>
          ))}
      </div>
    </AnticHost>
  )
}
