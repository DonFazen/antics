import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SkeletonStringPluckProps extends AnticProps {
  /** The data has arrived: the skeleton is replaced by `children` in the same render. */
  done?: boolean
  /** The real content, shown once `done` is true. */
  children?: ReactNode
  /** One entry per placeholder line: its width as a fraction of the container (0 to 1). Up to 12 lines. */
  lines?: readonly number[]
  /** Line thickness in px. Default 10. */
  thickness?: number
  /** Space between lines in px. Default 12. */
  gap?: number
  /** Placeholder colour. Default a translucent grey that reads on dark and light pages. */
  color?: string
  /** Colour a line glows while it vibrates. */
  glow?: string
  /** Play a soft tone per pluck, pitched by line length. Needs an earlier click or key press on the page. Default false. */
  sound?: boolean
  /** Accessible name. Default "Loading". */
  label?: string
  className?: string
  style?: CSSProperties
}

const LINES = [0.94, 1, 0.8, 0.56]
const MAX_LINES = 12
const MODES = 3 // harmonics per string
const SEGMENTS = 28
const BLEED = 18 // canvas reach around the block, so a pulled line is not cut off
const DAMPING = 2.2
const PITCH = 34 // rad/s of the first harmonic of a full-width line

/**
 * Skeleton text lines that behave like strings: sweep the pointer across
 * them and each one is caught, stretched, released and left vibrating.
 * They stop and become the real content the moment it arrives.
 */
export function SkeletonStringPluck({
  done = false,
  children,
  lines = LINES,
  thickness = 10,
  gap = 12,
  color = 'rgba(128,140,165,.32)',
  glow = '#6ea8fe',
  sound = false,
  label = 'Loading',
  className,
  style,
  ...schedule
}: SkeletonStringPluckProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    /** Per line, per harmonic: displacement and velocity (divided by angular speed), in px. */
    q: new Float32Array(MAX_LINES * MODES * 2),
    hold: -1,
    px: NaN,
    py: NaN,
    next: 0,
    clock: 0,
    audio: null as AudioContext | null,
  }).current
  const count = Math.min(lines.length, MAX_LINES)

  const tone = (freq: number, volume: number) => {
    try {
      const audio = (s.audio ??= new AudioContext())
      if (audio.state !== 'running') {
        void audio.resume() // only succeeds after a user gesture; stay silent until then
        return
      }
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      const now = audio.currentTime
      osc.type = 'triangle'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9)
      osc.connect(gain).connect(audio.destination)
      osc.start(now)
      osc.stop(now + 0.95)
    } catch {
      // no Web Audio here: the strings stay silent
    }
  }

  /** Let go of line `i` from a triangle `height` px tall with its peak at `p` (0 to 1 along the line). */
  const pluck = (i: number, height: number, p: number) => {
    for (let m = 1; m <= MODES; m++) {
      const k = (i * MODES + m - 1) * 2
      s.q[k] = ((2 * height) / (m * m * Math.PI * Math.PI * p * (1 - p))) * Math.sin(m * Math.PI * p)
      s.q[k + 1] = 0
    }
    if (sound) tone(196 / clamp(lines[i], 0.2, 1), Math.min(0.09, Math.abs(height) * 0.012))
  }

  const lineY = (i: number) => BLEED + thickness / 2 + i * (thickness + gap)

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const bw = w - BLEED * 2
    const pull = Math.min(10, (thickness + gap) * 0.45) // how far a line stretches before it slips off
    const px = pointer.x
    const py = pointer.y
    const q = s.q
    let moving = false

    if (!reduced) {
      // Test the pointer's whole path since the last frame, so a fast sweep skips no line.
      const from = s.py
      const ends = (i: number) => [BLEED + thickness / 2, BLEED + lines[i] * bw - thickness / 2]
      const held = s.hold
      if (held >= 0 && held < count) {
        const d = py - lineY(held)
        const [xa, xb] = ends(held)
        if (Math.abs(d) > pull || px < xa - 8 || px > xb + 8) {
          pluck(held, clamp(d, -pull, pull), clamp((px - xa) / (xb - xa), 0.06, 0.94))
          s.hold = -1
        }
      }
      if (from === from && s.px > -1e3 && from !== py) {
        for (let i = 0; i < count; i++) {
          const y = lineY(i)
          const [xa, xb] = ends(i)
          if (i === held || xb - xa < 4 || (from - y) * (py - y) > 0) continue
          const x = s.px + ((px - s.px) * (y - from)) / (py - from) // where it crossed
          if (x < xa || x > xb) continue
          // caught if the pointer is still on it, otherwise already let go
          if (s.hold < 0 && Math.abs(py - y) <= pull && px >= xa - 8 && px <= xb + 8) s.hold = i
          else pluck(i, py > y ? pull : -pull, clamp((x - xa) / (xb - xa), 0.06, 0.94))
        }
      }
      s.px = px
      s.py = py
    }
    ctx.clearRect(0, 0, w, h)
    ctx.lineWidth = thickness
    ctx.lineCap = ctx.lineJoin = 'round'

    // a strum on arrival shows that these are strings
    if (!reduced && s.next < count) {
      s.clock += dt
      while (s.next < count && s.clock > 0.35 + s.next * 0.11) {
        pluck(s.next, (s.next % 2 ? -0.8 : 0.8) * pull, 0.3)
        s.next++
      }
      moving = true
    }

    for (let i = 0; i < count; i++) {
      const y = lineY(i)
      const xa = BLEED + thickness / 2
      const len = lines[i] * bw - thickness
      if (len < 4) continue
      const xb = xa + len
      const o = i * MODES * 2
      let amp = 0
      let peak = NaN // x of the pointer's grip while the line is held

      if (!reduced) {
        if (s.hold === i) {
          peak = xa + clamp((px - xa) / len, 0.06, 0.94) * len
          amp = Math.abs(py - y)
        } else {
          // each harmonic is a damped oscillator, advanced exactly so any dt is stable
          const base = PITCH / Math.sqrt(clamp(lines[i], 0.2, 1))
          let energy = 0
          for (let m = 0; m < MODES; m++) {
            const k = o + m * 2
            const a = q[k]
            const b = q[k + 1]
            if (a || b) {
              const turn = base * (m + 1) * dt
              const cos = Math.cos(turn)
              const sin = Math.sin(turn)
              const decay = Math.exp(-DAMPING * (m + 1) * dt)
              q[k] = (a * cos + b * sin) * decay
              q[k + 1] = (b * cos - a * sin) * decay
              energy += q[k] * q[k] + q[k + 1] * q[k + 1]
            }
          }
          if (energy < 0.02) q.fill(0, o, o + MODES * 2)
          else {
            amp = Math.sqrt(energy)
            moving = true
          }
        }
      }

      ctx.beginPath()
      ctx.moveTo(xa, y)
      if (peak === peak) ctx.lineTo(peak, py)
      else if (amp > 0) {
        for (let j = 1; j < SEGMENTS; j++) {
          const u = (j / SEGMENTS) * Math.PI
          let d = 0
          for (let m = 0; m < MODES; m++) d += q[o + m * 2] * Math.sin((m + 1) * u)
          ctx.lineTo(xa + (j / SEGMENTS) * len, y + d)
        }
      }
      ctx.lineTo(xb, y)
      ctx.strokeStyle = color
      ctx.stroke()
      if (amp > 0.3) {
        ctx.globalAlpha = Math.min(1, amp / pull) * 0.85
        ctx.strokeStyle = glow
        ctx.stroke()
        ctx.globalAlpha = 1
      }
    }
    return moving
  }

  const { ref } = useAnticCanvas(draw, enabled && !done)

  // Every new wait starts with still strings and a fresh strum.
  useEffect(() => {
    s.q.fill(0)
    s.hold = -1
    s.px = s.py = NaN
    s.next = s.clock = 0
  }, [done])

  useEffect(
    () => () => {
      void s.audio?.close()
      s.audio = null
    },
    [],
  )

  if (done) return <>{children}</>

  return (
    <div role="status" aria-busy="true" aria-label={label} className={className} style={style}>
      <AnticHost canvasRef={ref} bleed={BLEED}>
        {lines.slice(0, MAX_LINES).map((width, i) => (
          <div
            key={i}
            style={{
              width: `${clamp(width, 0, 1) * 100}%`,
              height: thickness,
              marginTop: i ? gap : 0,
              borderRadius: thickness / 2,
              background: color,
              // The canvas draws the lines (so they can bend) while the antic is on.
              opacity: enabled ? 0 : 1,
            }}
          />
        ))}
      </AnticHost>
    </div>
  )
}
