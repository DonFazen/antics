import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface DeskPlantGrowthProps extends AnticProps {
  /** The element whose top edge the pot stands on (a card, a sidebar, a prompt box). */
  children: ReactNode
  /** An activity count from your app (days active, tasks done). One leaf each, up to `maxLeaves`. */
  growth?: number
  /** Leaves at full size. The plant flowers when it gets there. Default 10. */
  maxLeaves?: number
  /** The plant droops (it never dies) until someone waters it. Set after a long absence. */
  thirsty?: boolean
  /** `false` puts the plant away, leaving a small pot. Leave undefined to let the user decide. When set, your app decides: update it in `onOpenChange`. */
  open?: boolean
  /** The user put the plant away or brought it back (pot clicked, Escape). */
  onOpenChange?: (open: boolean) => void
  /** The plant was watered with a click. */
  onWater?: () => void
  /** Which end of the top edge it stands on. Default `'right'`. */
  side?: 'left' | 'right'
  /** Distance of the pot's centre from that end, in px. Default 44. */
  inset?: number
  /** Scale. Default 1 (about 100px tall when fully grown). */
  size?: number
  /** Leaf colour. */
  color?: string
  /** Pot colour. */
  potColor?: string
  /** Flower colour. */
  accent?: string
  /** Remember "put away" in `localStorage` under this key. Default: not remembered. */
  storageKey?: string
  className?: string
  style?: CSSProperties
}

interface Drop {
  x: number
  y: number
  v: number
}

const SIDE = 8 // canvas reach to each side
const MAX_DROPS = 14
const LINE = 'rgba(15,25,45,.4)'

const toward = (v: number, to: number, step: number) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step))

/**
 * A potted plant that stands on the top edge of whatever you wrap and grows a
 * leaf for every bit of activity you report. Brush it and it sways, click it
 * to water it, click the pot to put it away. It never dies and never speaks.
 */
export function DeskPlantGrowth({
  children,
  growth = 0,
  maxLeaves = 10,
  thirsty = false,
  open,
  onOpenChange,
  onWater,
  side = 'right',
  inset = 44,
  size = 1,
  color = '#5fc98a',
  potColor = '#d9825b',
  accent = '#ff9ebb',
  storageKey,
  className,
  style,
  ...schedule
}: DeskPlantGrowthProps) {
  const enabled = useEnabled(schedule)
  const [own, setOut] = useState(true)
  const out = open ?? own // the app decides when it passes `open`
  const k = size
  const max = clamp(Math.round(maxLeaves), 1, 16)
  const top = Math.round((30 + max * 5.2 + 36) * k) // canvas reach above the element
  const c = useRef({ g: 0, out: 1, droop: 0, bloom: 0, sw: 0, v: 0, n: 0, wet: false, was: false, hover: false, drops: [] as Drop[], px: -1e4, py: -1e4 }).current

  const toggle = (next: boolean) => {
    setOut(next)
    onOpenChange?.(next)
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, next ? '1' : '0')
      } catch {
        /* storage blocked: it just will not be remembered */
      }
    }
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const px = side === 'left' ? SIDE + inset : w - SIDE - inset
    const dir = side === 'left' ? 1 : -1 // it leans a little towards the middle
    const want = clamp(Math.floor(growth), 0, max)
    const dry = thirsty && !c.wet ? 1 : 0
    const goal = out ? 1 : 0
    const flower = want >= max && c.g >= want ? 1 : 0
    if (reduced) {
      c.g = want
      c.out = goal
      c.droop = dry
      c.bloom = want >= max ? 1 : 0
      c.sw = c.v = c.drops.length = 0
    } else {
      c.out = toward(c.out, goal, dt * 2.2)
      c.g = toward(c.g, want, dt * Math.max(3, Math.abs(want - c.g) * 2.5))
      c.droop = toward(c.droop, dry, dt * (dry ? 0.5 : 1.6))
      c.bloom = toward(c.bloom, flower, dt * 2)
    }

    const e = c.out * c.out * (3 - 2 * c.out)
    const G = Math.max(c.g * e, 0.3) // put away, a tiny sprout still shows above the pot
    const ps = k * lerp(0.62, 1, e)
    const base = top - 20.5 * ps
    const H = (12 * Math.min(1, G) + G * 5.2) * (1 - 0.12 * c.droop) * k
    const dx = pointer.x - px
    const reach = pointer.y > base - H - 18 * k
    const over = Math.abs(dx) < 26 * k && pointer.y < top - 22 * k && reach
    c.hover = pointer.inside && Math.abs(dx) < 30 * k && pointer.y < top && reach
    // a fast swipe can jump right over the plant between two frames
    const f = pointer.x === c.px ? 0 : (px - c.px) / (pointer.x - c.px)
    const cy = lerp(c.py, pointer.y, f)
    const swept = !c.hover && c.px > -1e3 && f > 0 && f < 1 && cy < top && cy > base - H - 18 * k
    c.px = pointer.x
    c.py = pointer.y

    /* a press on the leaves waters it */
    if (pointer.down && !c.was && over && out) {
      c.wet = true
      c.v += 45 * dir
      if (reduced) c.droop = 0
      else {
        for (let i = 0; i < 7 && c.drops.length < MAX_DROPS; i++) {
          c.drops.push({ x: px + rand(-13, 13) * k, y: base - H - rand(16, 44) * k, v: rand(30, 90) })
        }
      }
      onWater?.()
    }
    c.was = pointer.down

    if (!reduced) {
      /* the stem is a soft spring: the cursor brushes it, new leaves nudge it */
      if (e > 0.9) {
        if (c.hover) c.v += clamp(pointer.vx, -900, 900) * dt * 1.1
        else if (swept) c.v += 90 * Math.sign(pointer.vx)
      }
      if ((G | 0) > c.n) c.v += 14 * dir
      c.v += (-c.sw * 70 - c.v * 4.5) * dt
      c.sw = clamp(c.sw + c.v * dt, -12, 12)
      if (Math.abs(c.sw) < 0.05 && Math.abs(c.v) < 0.6) c.sw = c.v = 0
    }
    c.n = G | 0

    /* pot */
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.lineWidth = 1
    ctx.strokeStyle = LINE
    ctx.fillStyle = potColor
    ctx.beginPath()
    ctx.moveTo(px - 11 * ps, top - 15 * ps)
    ctx.lineTo(px + 11 * ps, top - 15 * ps)
    ctx.lineTo(px + 8 * ps, top - 0.5)
    ctx.lineTo(px - 8 * ps, top - 0.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = 'rgba(0,0,0,.14)'
    ctx.beginPath()
    ctx.moveTo(px + 3 * ps, top - 15 * ps)
    ctx.lineTo(px + 11 * ps, top - 15 * ps)
    ctx.lineTo(px + 8 * ps, top - 0.5)
    ctx.lineTo(px + 2 * ps, top - 0.5)
    ctx.fill()
    ctx.fillStyle = potColor
    ctx.beginPath()
    ctx.roundRect(px - 13.5 * ps, top - 21 * ps, 27 * ps, 6.5 * ps, 2 * ps)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#4a342a'
    ctx.beginPath()
    ctx.ellipse(px, base, 10 * ps, 1.7 * ps, 0, 0, TAU)
    ctx.fill()

    /* stem: a curve whose height runs linearly with t, so leaves can sit on it */
    const lean = (c.sw + (3 + c.droop * 9) * dir) * k * Math.min(1, G)
    ctx.beginPath()
    ctx.moveTo(px, base)
    ctx.quadraticCurveTo(px, base - H / 2, px + lean, base - H)
    ctx.lineWidth = 2.2 * k
    ctx.strokeStyle = color
    ctx.stroke()
    ctx.strokeStyle = 'rgba(0,0,0,.2)'
    ctx.stroke()

    /* leaves, oldest at the bottom, each unfurling as the count passes it */
    for (let i = 0; i < G; i++) {
      const age = Math.min(G - i, 5)
      const q = Math.min(1, age)
      const t = Math.min(1, ((8 + i * 5.2) * (1 - 0.12 * c.droop) * k) / H)
      const sgn = i % 2 ? 1 : -1
      leaf(ctx, px + lean * t * t, base - H * t, sgn * (0.95 + 0.06 * age + 0.55 * c.droop) + c.sw * 0.035, (10 + age * 1.6) * q * (2 - q) * k, color)
    }
    const tipX = px + lean
    const tipY = base - H
    leaf(ctx, tipX, tipY, c.sw * 0.05 + dir * (0.15 + c.droop * 0.8), 7 * k * Math.min(1, G) * (1 - c.bloom * 0.5), color)
    if (c.bloom > 0) {
      const b = c.bloom * (2 - c.bloom) * k
      ctx.fillStyle = accent
      for (let a = 0; a < 5; a++) {
        const ang = (a / 5) * TAU + c.sw * 0.05
        ctx.beginPath()
        ctx.arc(tipX + Math.cos(ang) * 3.6 * b, tipY - 4 * b + Math.sin(ang) * 3.6 * b, 3 * b, 0, TAU)
        ctx.fill()
      }
      ctx.fillStyle = '#ffd166'
      ctx.beginPath()
      ctx.arc(tipX, tipY - 4 * b, 2.1 * b, 0, TAU)
      ctx.fill()
    }

    /* water */
    ctx.fillStyle = '#8fd3ff'
    for (let i = c.drops.length - 1; i >= 0; i--) {
      const d = c.drops[i]
      d.v += 520 * dt
      d.y += d.v * dt
      if (d.y > base) {
        c.drops[i] = c.drops[c.drops.length - 1]
        c.drops.pop()
        continue
      }
      ctx.beginPath()
      ctx.moveTo(d.x, d.y - 5 * k)
      ctx.arc(d.x, d.y, 1.8 * k, -0.6, Math.PI + 0.6)
      ctx.fill()
    }

    // Nothing left to grow, settle or fall: sleep until the pointer or a prop wakes it.
    return (
      !reduced &&
      (c.out !== goal ||
        c.g !== want ||
        c.droop !== dry ||
        c.bloom !== flower ||
        c.sw !== 0 ||
        c.v !== 0 ||
        c.drops.length > 0 ||
        (c.hover && Math.abs(pointer.vx) > 5))
    )
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!storageKey || open !== undefined) return
    try {
      if (localStorage.getItem(storageKey) === '0') setOut(false)
    } catch {
      /* ignore */
    }
  }, [storageKey])

  // It gets thirsty again only when the app says so again.
  useEffect(() => {
    c.wet = false
  }, [thirsty])

  useEffect(() => wake(), [growth, thirsty, out, max, side, inset, size])

  // Escape puts it away, but only while the pointer or focus is on the plant.
  const button = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    if (!enabled || !out) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (c.hover || document.activeElement === button.current)) toggle(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const label = out ? 'Put the plant away' : 'Bring the plant back'
  return (
    <AnticHost canvasRef={ref} bleed={[top, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
      {enabled && (
        <button
          ref={button}
          type="button"
          aria-label={label}
          title={label}
          onClick={() => toggle(!out)}
          style={{
            position: 'absolute',
            bottom: '100%',
            [side]: inset - 15 * k,
            width: 30 * k,
            height: 22 * k,
            padding: 0,
            border: 0,
            borderRadius: 6,
            background: 'transparent',
            cursor: 'pointer',
            zIndex: 2,
          }}
        />
      )}
    </AnticHost>
  )
}

/** One leaf growing from (x, y), pointing up before it is turned by `rot`. */
function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number, len: number, color: string) {
  if (len < 0.6) return
  const wd = len * 0.6
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(wd, -len * 0.45, 0, -len)
  ctx.quadraticCurveTo(-wd, -len * 0.45, 0, 0)
  ctx.fillStyle = color
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = LINE
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(wd, -len * 0.45, 0, -len)
  ctx.fillStyle = 'rgba(0,0,0,.13)'
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(0, -len * 0.12)
  ctx.lineTo(0, -len * 0.8)
  ctx.strokeStyle = 'rgba(255,255,255,.4)'
  ctx.stroke()
  ctx.restore()
}
