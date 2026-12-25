import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PlateSpinner503Props extends AnticProps {
  /** The "we are busy" message and its retry action. Shown under the plates the whole time. */
  children?: ReactNode
  /** The service has capacity again: the plates steady themselves, take a bow and stay level. */
  ready?: boolean
  /** How many plates, 2 to 6. Default 4. */
  plates?: number
  /** Height of the plate area in px. Default 120. */
  height?: number
  /** Plate colour. */
  plate?: string
  /** Rim colour. */
  rim?: string
  /** Rim colour of a plate that is about to stop. */
  warn?: string
  /** Stick colour. */
  stick?: string
  className?: string
  style?: CSSProperties
}

interface Plate {
  /** Spin left, 1 → 0. */
  e: number
  /** Wobble phase. */
  ph: number
  /** Rotation of the rim pattern. */
  spin: number
  /** 0 → 1 as a stopped plate tips over to hang on its stick. */
  slump: number
  /** Which way it tipped. */
  dir: number
}

/** Spin lost per second. Every plate tires at its own pace. */
const RATE = [0.085, 0.11, 0.07, 0.095]
/** Until someone plays, the plates tire this far and then just keep wobbling. */
const WAIT = [0.3, 0.2, 0.36, 0.25]
const FLICK = 250 // px/s across a plate that counts as a flick
const TOP = 28 // plate centre, px from the top

/**
 * Busy servers as plates wobbling on sticks. Click or flick a plate to spin
 * it back up and see how long you can keep them all going. When `ready` turns
 * true they steady themselves and take a bow.
 */
export function PlateSpinner503({
  children,
  ready = false,
  plates = 4,
  height = 120,
  plate = '#e8ecf3',
  rim = '#7aa2ff',
  warn = '#fbbf24',
  stick = '#7d8699',
  className,
  style,
  ...schedule
}: PlateSpinner503Props) {
  const enabled = useEnabled(schedule)
  const n = clamp(plates | 0, 2, 6)
  /** Seconds everything has been up × 8 + plates still spinning, or -1 before the game runs. */
  const [hud, setHud] = useState(-1)
  const s = useRef({ p: [] as Plate[], up: 0, bow: 9, hud: -1, played: false, x: 0, y: 0, at: 0 }).current

  const draw = ({ ctx, w, h, dt, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    if (w < 2) return false
    const P = s.p
    while (P.length < n) P.push({ e: 0.5 + ((P.length * 7) % 4) * 0.15, ph: P.length * 2, spin: 0, slump: 0, dir: 1 })
    P.length = n
    const rx = Math.min(34, (w / n) * 0.38)
    const foot = height - 8
    if (ready) s.bow += dt
    // The bow: all plates dip towards the audience together, once.
    const bow = ready && !reduced ? Math.sin(Math.PI * clamp((s.bow - 0.5) / 0.9, 0, 1)) : 0
    let live = ready && s.bow < 1.5
    let spinning = 0

    for (let i = 0; i < n; i++) {
      const p = P[i]
      if (reduced) {
        p.e = 1
        p.slump = 0
      } else if (ready) {
        p.e += (1 - p.e) * Math.min(1, dt * 3)
        if (p.e < 0.995) live = true
      } else if (p.e > 0) {
        p.e = Math.max(s.played ? 0 : WAIT[i % 4], p.e - dt * RATE[i % 4] * (1 + s.up / 45))
        if (!p.e) p.dir = Math.sin(p.ph) < 0 ? -1 : 1
        live = true
      }
      const e = p.e
      const down = e > 0 ? 0 : 1
      if (Math.abs(down - p.slump) > 0.004) {
        p.slump += (down - p.slump) * Math.min(1, dt * (down ? 5 : 10))
        live = true
      } else p.slump = down
      if (e > 0) {
        spinning++
        // A tiring plate wobbles wider and slower.
        p.ph += dt * (2.2 + 4.5 * e)
        p.spin += dt * (1.5 + 13 * e)
      }

      const cx = (w * (i + 0.5)) / n
      const amp = (1 - e) * (1 - e) * 0.5
      const sw = Math.sin(p.ph)
      const tilt = lerp(amp * sw, 0.42 * p.dir, p.slump)
      const x = cx + lerp(amp * sw * 16, 7 * p.dir, p.slump)
      const y = TOP + 5 * p.slump + 4 * bow
      const ry = Math.max(3, 9 + 5 * (1 - e) * Math.cos(p.ph) * (1 - p.slump) + 7 * bow)
      const oval = (dy: number, k: number, from = 0, to = TAU) => {
        ctx.beginPath()
        ctx.ellipse(x, y + dy, rx * k, ry * k, tilt, from, to)
      }

      // stand and stick
      ctx.globalAlpha = 0.5
      ctx.fillStyle = stick
      ctx.beginPath()
      ctx.ellipse(cx, foot, 14, 3.5, 0, 0, TAU)
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.strokeStyle = stick
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(cx, foot)
      ctx.quadraticCurveTo(cx, y + 24, x, y + 2)
      ctx.stroke()

      // plate: its thickness, its face, the coloured rim, then gaps in the rim that show the spin
      ctx.fillStyle = rim
      oval(2.5, 1)
      ctx.fill()
      ctx.fillStyle = plate
      oval(0, 1)
      ctx.fill()
      ctx.lineWidth = 3
      ctx.lineCap = 'butt'
      oval(0, 0.88)
      ctx.strokeStyle = rim
      ctx.stroke()
      ctx.globalAlpha = clamp(1 - e / 0.3, 0, 1)
      ctx.strokeStyle = warn
      ctx.stroke()
      ctx.globalAlpha = 1
      ctx.strokeStyle = plate
      ctx.lineWidth = 3.6
      for (let j = 0; j < 3; j++) {
        const a = p.spin + (j * TAU) / 3
        oval(0, 0.88, a, a + 0.5)
        ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(0,0,0,.14)'
      ctx.lineWidth = 1
      oval(0, 0.42)
      ctx.stroke()
    }

    if (reduced) return false
    // Score: whole seconds with every plate up. It starts again when one stops.
    if (!ready) s.up = s.played && spinning === n ? s.up + dt : 0
    const next = ready ? -2 : ((s.up | 0) << 3) + spinning
    if (next !== s.hud) setHud((s.hud = next))
    return live
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    s.bow = ready ? 0 : 9
    wake()
  }, [ready])

  const spin = (i: number) => {
    const p = s.p[i]
    if (!p || ready) return
    p.e = 1
    s.played = true
    wake()
  }
  /** A flick: spin every plate the hand crossed since the last event, however fast it went. */
  const flick = (e: PointerEvent) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    const ms = e.timeStamp - s.at
    const x0 = ms < 100 ? s.x : x
    const y0 = ms < 100 ? s.y : y
    s.x = x
    s.y = y
    s.at = e.timeStamp
    if ((Math.hypot(x - x0, y - y0) / Math.max(ms, 1)) * 1000 < FLICK) return
    for (let i = 0; i < n; i++) {
      const cx = (r.width * (i + 0.5)) / n
      const hit = x === x0 ? 0 : clamp((cx - x0) / (x - x0), 0, 1)
      if (Math.abs(lerp(x0, x, hit) - cx) < Math.min(46, r.width / n / 2) && Math.abs(lerp(y0, y, hit) - 31) < 31) spin(i)
    }
  }
  // On the window, so a swipe that starts or ends beside the plates still counts for the outer ones.
  const flickRef = useRef(flick)
  flickRef.current = flick
  useEffect(() => {
    if (!enabled || ready) return
    const move = (e: PointerEvent) => flickRef.current(e)
    window.addEventListener('pointerdown', move, { passive: true }) // where a touch swipe begins
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', move)
      window.removeEventListener('pointermove', move)
    }
  }, [enabled, ready])

  const hits = []
  if (enabled && !ready)
    for (let i = 0; i < n; i++)
      hits.push(
        <button
          key={i}
          type="button"
          aria-label={`Spin plate ${i + 1}`}
          onClick={() => spin(i)}
          style={{
            position: 'absolute',
            top: 0,
            left: `${((i + 0.5) / n) * 100}%`,
            width: `min(${100 / n}%, 92px)`,
            height: 62,
            transform: 'translateX(-50%)',
            padding: 0,
            border: 0,
            borderRadius: 12,
            background: 'none',
            cursor: 'pointer',
            touchAction: 'pan-y',
          }}
        />,
      )

  const count = hud & 7
  return (
    <div className={className} style={style} data-antic="">
      <AnticHost canvasRef={ref} style={{ height }}>
        {hits}
      </AnticHost>
      <div aria-hidden="true" style={{ margin: '2px 0 10px', textAlign: 'center', fontSize: 12, lineHeight: '16px', opacity: 0.65 }}>
        {hud < 0 ? ' ' : count < n || !s.played ? `${count} of ${n} spinning · flick a plate` : `All ${n} spinning · ${hud >> 3}s`}
      </div>
      {children}
    </div>
  )
}
