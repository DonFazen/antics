import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface DaylightHourglassFlipProps extends AnticProps {
  /** The card or bar the hourglass stands on. */
  children: ReactNode
  /** Sunrise, `"HH:MM"`. Default `"06:30"`. */
  sunrise?: string
  /** Sunset, `"HH:MM"`. Default `"19:30"`. */
  sunset?: string
  /** Height of the hourglass in px. Default 150. */
  size?: number
  /** Where it stands, 0 left to 1 right. Default 0.2. */
  at?: number
  /** Sand by day. Default `"#ffc04d"`. */
  dayColor?: string
  /** Sand by night. Default `"#8f8bff"`. */
  nightColor?: string
  /** Frame colour. Default `"#a8683c"`. */
  frameColor?: string
  /** Show the time left beside the glass. Default true. */
  caption?: boolean
  /** Called when it has been turned over. */
  onFlip?: (shows: 'day' | 'night') => void
  className?: string
  style?: CSSProperties
}

type Pt = [number, number]
const { abs, atan2, cos, hypot, max, min, round, sin, PI } = Math
const SIDE = 44
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`
const mins = (v: string) => {
  const [a, b] = v.split(':')
  return ((+a || 0) * 60 + (+b || 0) + 1440) % 1440
}

/** Half width of the glass at height y, for y from 0 (neck) to 1 (end). */
const girth = (y: number) => 0.022 + 0.235 * sin(min(1, y * 1.22) * PI * 0.5) ** 1.5 * (y > 0.86 ? Math.sqrt(1 - ((y - 0.86) / 0.17) ** 2) : 1)
/** The lower bulb as a polygon; the upper one is the same, mirrored. */
const BULB: Pt[] = []
for (let i = 0; i <= 14; i++) BULB.push([girth(i / 14), (i / 14) * 0.4])
for (let i = 14; i >= 0; i--) BULB.push([-girth(i / 14), (i / 14) * 0.4])

/** The part of a polygon on the low side of a level, `p · g > c`. */
const below = (poly: Pt[], gx: number, gy: number, c: number) => {
  const out: Pt[] = []
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]
    const a = p[0] * gx + p[1] * gy - c
    const b = q[0] * gx + q[1] * gy - c
    if (a >= 0) out.push(p)
    if (a >= 0 !== b >= 0) out.push([lerp(p[0], q[0], a / (a - b)), lerp(p[1], q[1], a / (a - b))])
  })
  return out
}
const area = (poly: Pt[]) => abs(poly.reduce((sum, p, i) => sum + p[0] * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * p[1], 0)) / 2
const FULL = area(BULB)

/**
 * An hourglass that holds as much sand as there is daylight left today. Turn
 * it over, with a tap or by hand, and the sand tumbles to the other end and
 * shows the hours of night instead.
 */
export function DaylightHourglassFlip({
  children,
  sunrise = '06:30',
  sunset = '19:30',
  size = 150,
  at = 0.2,
  dayColor = '#ffc04d',
  nightColor = '#8f8bff',
  frameColor = '#a8683c',
  caption = true,
  onFlip,
  className,
  style,
  ...schedule
}: DaylightHourglassFlipProps) {
  const enabled = useEnabled(schedule)
  const S = size
  const TOP = round(size * 1.12 + 30)
  const [night, setNight] = useState(false)
  const [text, setText] = useState('')
  const label = useRef<HTMLDivElement | null>(null)
  const key = useRef<HTMLButtonElement | null>(null)
  const s = useRef({
    a: 0, // how far it is turned
    va: 0,
    half: 0,
    to: 0, // the half turn it is heading for
    held: false,
    ga: 0,
    moved: 0,
    was: false,
    up: 0.6, // sand in the upper bulb, 0..1
    slosh: 0, // the sand's own idea of which way is down
    vslosh: 0,
    tint: 0,
    night: false,
    begun: false,
    stream: 0,
    lift: 0,
    x: 0,
    cursor: '',
  }).current

  /** Share left, and the words for it. */
  const read = (dark: boolean): [number, string] => {
    const d = new Date()
    const now = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60
    const [from, till] = dark ? [mins(sunset), mins(sunrise)] : [mins(sunrise), mins(sunset)]
    const whole = (till - from + 1440) % 1440 || 1440
    const gone = (now - from + 1440) % 1440
    const inside = gone < whole
    const left = inside ? whole - gone : whole
    const hours = `${Math.floor(left / 60)} h ${round(left % 60)} min`
    return [left / whole, `${hours} of ${dark ? 'night' : 'daylight'} ${inside ? 'left' : 'to come'}`]
  }
  const turn = (by: number) => {
    s.to = round((s.to + by) / PI) * PI
    wake()
  }
  const hit = (x: number, y: number) => hypot((x - s.x) * 1.5, y - (TOP - S * 0.5)) < S * 0.56

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 140) return false // no room, or not laid out yet
    s.x = lerp(SIDE + S * 0.3, w - SIDE - S * 0.3, clamp(at, 0, 1))
    const cy = TOP - S * 0.5
    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const over = hit(px, py)
    const angle = atan2(py - cy, px - s.x)
    if (!s.begun) {
      s.begun = true
      const m = mins(`${new Date().getHours()}:${new Date().getMinutes()}`)
      const dark = (m - mins(sunrise) + 1440) % 1440 >= (mins(sunset) - mins(sunrise) + 1440) % 1440
      s.night = dark
      s.tint = +dark
      setNight(dark)
      s.up = read(dark)[0]
    }

    /* turn it by hand, or tap it */
    if (pressed && over) {
      s.held = true
      s.ga = angle
      s.moved = 0
    }
    if (s.held) {
      const d = atan2(sin(angle - s.ga), cos(angle - s.ga))
      s.ga = angle
      // near the middle a small move is a big turn: ignore that
      if (hypot(px - s.x, py - cy) > S * 0.08) {
        s.a += d
        s.va = lerp(s.va, d / (dt || 1), 0.4)
        s.moved += abs(d)
      }
      if (!pointer.down) {
        s.held = false
        s.to = round((s.moved < 0.08 ? s.to + PI : s.a + clamp(s.va, -14, 14) * 0.22) / PI) * PI
      }
    } else if (reduced) s.a = s.to
    else {
      s.va += ((s.to - s.a) * 62 - s.va * 9.5) * dt
      s.a += s.va * dt
    }
    const tilted = abs(sin(s.a))
    s.lift = reduced ? 0 : lerp(s.lift, max(0, (S * 0.5) * (abs(cos(s.a)) - 1) + tilted * S * 0.34), min(1, dt * 20))

    /* which way up it is decides what it shows */
    const half = round(s.a / PI)
    if (abs(half - s.half) % 2) {
      s.night = !s.night
      setNight(s.night)
      onFlip?.(s.night ? 'night' : 'day')
      // what was below is now above, and it all runs through again
      s.up = reduced ? read(s.night)[0] : max(0.94, 1 - s.up)
    }
    s.half = half
    const [share, words] = read(s.night)
    if (text !== words) setText(words)
    const upright = tilted < 0.35
    const running = s.up - share > 0.004 && upright
    if (s.up < share) s.up = share
    if (running) s.up = max(share, s.up - dt * (0.16 + (s.up - share) * 0.75))
    s.stream = lerp(s.stream, upright && s.up > 0.004 ? 1 : 0, min(1, dt * 14))
    s.tint = reduced ? +s.night : clamp(s.tint + (s.night ? 1 : -1) * dt * 1.7, 0, 1)
    // the sand lags behind the glass, then slumps level
    const down = s.a
    s.vslosh += ((down - s.slosh) * 150 - s.vslosh * 13) * dt
    s.slosh = reduced ? down : s.slosh + s.vslosh * dt

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const sand = mix(dayColor, nightColor, s.tint * 100)
    ctx.fillStyle = `rgba(0,0,0,${0.3 * (1 - s.lift / S)})`
    ctx.beginPath()
    ctx.ellipse(s.x, TOP, S * 0.27, 3, 0, 0, TAU)
    ctx.fill()
    ctx.save()
    ctx.translate(s.x, cy - s.lift)
    ctx.rotate(s.a)
    ctx.scale(S, S)
    const halo = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 0.62)
    halo.addColorStop(0, mix(sand, 'transparent', 78))
    halo.addColorStop(1, mix(sand, 'transparent', 99.9))
    ctx.fillStyle = halo
    ctx.fillRect(-0.6, -0.6, 1.2, 1.2)

    const outline = new Path2D()
    for (const k of [-1, 1]) {
      BULB.forEach(([x, y], i) => (i ? outline.lineTo(x, y * k) : outline.moveTo(x, y * k)))
      outline.closePath()
    }
    ctx.fillStyle = 'rgba(190,220,255,.13)'
    ctx.fill(outline)

    /* sand: whatever part of each bulb is below the level that fits the amount */
    const gx = sin(s.slosh)
    const gy = cos(s.slosh)
    const top = cos(s.a) >= 0 ? -1 : 1 // which bulb is the upper one, in the glass's own frame
    const fill = ctx.createLinearGradient(-0.24, 0, 0.24, 0)
    fill.addColorStop(0, mix(sand, '#3a1500', 26))
    fill.addColorStop(0.35, mix(sand, '#fff', 34))
    fill.addColorStop(0.65, sand)
    fill.addColorStop(1, mix(sand, '#3a1500', 34))
    for (const [k, amount] of [[top, s.up], [-top, 1 - s.up]]) {
      const want = clamp(amount, 0, 1) * FULL * 0.86
      if (want < 0.0004) continue
      const poly = BULB.map(([x, y]) => [x * 0.93, y * k * 0.975] as Pt)
      let lo = -0.6
      let hi = 0.6
      for (let i = 0; i < 13; i++) {
        const c = (lo + hi) / 2
        if (area(below(poly, gx, gy, c)) > want) lo = c
        else hi = c
      }
      const part = below(poly, gx, gy, lo)
      if (part.length < 3) continue
      ctx.fillStyle = fill
      ctx.beginPath()
      part.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.fill()
      if (upright && s.up > 0.004) {
        // a dimple above, a heap below
        const y = lo / (gy || 1)
        const r = girth(abs(y) / 0.4) * 0.8
        ctx.beginPath()
        if (k === top) {
          ctx.fillStyle = mix(sand, '#3a1500', 38)
          ctx.ellipse(0, y, r * 0.72, 0.016, 0, 0, TAU)
        } else if (y > 0 === gy > 0) {
          ctx.moveTo(-r, y)
          ctx.quadraticCurveTo(0, y - 0.085 * Math.sign(gy) * s.stream, r, y)
        }
        ctx.fill()
      }
      // a few brighter grains
      ctx.fillStyle = mix(sand, '#fff', 55)
      for (let i = 0; i < 26; i++) {
        const x = sin(i * 12.9) * 0.2
        const y = (0.03 + ((i * 0.618) % 1) * 0.35) * k
        if (x * gx + y * gy > lo + 0.012 && abs(x) < girth(abs(y) / 0.4) * 0.85) ctx.fillRect(x, y, 0.007, 0.007)
      }
      if (k !== top && s.stream > 0.05) {
        /* the stream, with grains you can follow down */
        const end = lo * Math.sign(gy)
        const dir = Math.sign(gy)
        ctx.strokeStyle = sand
        ctx.lineWidth = (running ? 0.017 : 0.007) * s.stream
        ctx.beginPath()
        ctx.moveTo(0, -0.03 * dir)
        ctx.lineTo(0, end * dir - 0.03 * dir)
        ctx.stroke()
        ctx.fillStyle = mix(sand, '#fff', 40)
        for (let i = 0; i < 7; i++) {
          const f = (t * 1.6 + i / 7) % 1
          ctx.fillRect(sin(i * 9 + t * 7) * 0.012 - 0.004, f * f * end * dir, 0.009, 0.014)
        }
      }
    }
    /* glass */
    ctx.strokeStyle = 'rgba(205,228,250,.75)'
    ctx.lineWidth = 0.014
    ctx.stroke(outline)
    ctx.strokeStyle = 'rgba(255,255,255,.7)'
    ctx.lineWidth = 0.02
    ctx.beginPath()
    for (const k of [-1, 1]) {
      ctx.moveTo(-0.18, 0.31 * k)
      ctx.quadraticCurveTo(-0.185, 0.22 * k, -0.125, 0.145 * k)
    }
    ctx.stroke()
    /* frame: two plates, two posts, a sun on one and a moon on the other */
    const wood = ctx.createLinearGradient(-0.3, 0, 0.3, 0)
    wood.addColorStop(0, mix(frameColor, '#1f0c04', 34))
    wood.addColorStop(0.3, mix(frameColor, '#fff', 32))
    wood.addColorStop(0.6, frameColor)
    wood.addColorStop(1, mix(frameColor, '#1f0c04', 42))
    ctx.fillStyle = wood
    for (const k of [-1, 1]) {
      ctx.beginPath()
      ctx.roundRect(k * 0.268 - 0.017, -0.42, 0.034, 0.84, 0.01)
      ctx.roundRect(k * 0.268 - 0.026, -0.03, 0.052, 0.06, 0.02)
      ctx.roundRect(-0.315, k > 0 ? 0.405 : -0.5, 0.63, 0.095, 0.025)
      ctx.fill()
      ctx.save()
      ctx.translate(0, k * 0.4525)
      ctx.fillStyle = k < 0 !== s.night === cos(s.a) >= 0 ? dayColor : nightColor
      ctx.beginPath()
      ctx.arc(0, 0, 0.026, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()

    if (label.current) label.current.style.left = `${s.x - SIDE + S * 0.6}px`
    if (key.current) key.current.style.left = `${s.x - SIDE - S * 0.32}px`
    const want = s.held ? 'grabbing' : over ? 'grab' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    const still = !s.held && abs(s.to - s.a) + abs(s.va) < 0.005 && abs(s.slosh - down) + abs(s.vslosh) < 0.01
    if (reduced || (still && !running && !over && s.tint === +s.night)) return false
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      if (hit(p.clientX - r.left, p.clientY - r.top)) e.preventDefault()
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    const tick = setInterval(wake, 15e3) // real time goes by
    return () => {
      clearInterval(tick)
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
    }
  }, [enabled, size])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
      {enabled && (
        <>
          <button
            ref={key}
            type="button"
            aria-label={`Hourglass, ${text}. Turn it over`}
            onClick={() => turn(PI)}
            style={{ position: 'absolute', bottom: '100%', width: S * 0.64, height: S, padding: 0, border: 0, borderRadius: 10, background: 'none', pointerEvents: 'none' }}
          />
          {caption && (
            <div ref={label} aria-hidden="true" style={{ position: 'absolute', bottom: `calc(100% + ${S * 0.3}px)`, right: 0, font: '600 15px/1.35 system-ui, sans-serif', color: mix(night ? nightColor : dayColor, '#8a8f9c', 15), pointerEvents: 'none' }}>
              {text}
            </div>
          )}
        </>
      )}
    </AnticHost>
  )
}
