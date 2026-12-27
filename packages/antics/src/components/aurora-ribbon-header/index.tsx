import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface AuroraRibbonHeaderProps extends AnticProps {
  /** The header, navbar or input the aurora rises behind. */
  children: ReactNode
  /** Ribbon colours, nearest first, up to 4 opaque CSS colours. Go deeper on light pages. */
  colors?: string[]
  /** How far the curtains reach above the element, in px. Default 96. */
  headroom?: number
  /** Brightness at rest, 0 to 1. Default 0.7. */
  intensity?: number
  /** Extra activity from the app, 0 to 1, for example while a reply streams. Default 0. */
  energy?: number
  /** Keystrokes inside the element brighten and ripple the ribbons. Default true. */
  typing?: boolean
  className?: string
  style?: CSSProperties
}

const COLS = 200
const GREEN = '#4df0a0'
const DEFAULTS = [GREEN, '#45c8f0', '#a878f5']

function init() {
  return {
    /** Lift of each column and its speed: a plucked string the ribbons hang from. */
    d: new Float32Array(COLS + 1),
    v: new Float32Array(COLS + 1),
    px: -1e4,
    n: 2,
    ph: Math.random() * 60,
    e: 0,
    grads: [] as CanvasGradient[],
    of: '',
  }
}

/**
 * Aurora curtains wave behind whatever you wrap. The cursor bends them and
 * the bend travels along the ribbons; typing makes them brighten and ripple.
 */
export function AuroraRibbonHeader({
  children,
  colors = DEFAULTS,
  headroom = 96,
  intensity = 0.7,
  energy = 0,
  typing = true,
  className,
  style,
  ...schedule
}: AuroraRibbonHeaderProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = (useRef<ReturnType<typeof init> | null>(null).current ??= init())

  const draw = ({ ctx, w, h, dt, pointer, reduced, readColor }: Frame) => {
    if (w < 2 || h < 2) return
    const { d, v } = s
    const g = headroom
    // whole-pixel columns, so neighbours meet without seams
    const step = Math.max(5, Math.ceil(w / COLS))
    const n = (s.n = Math.max(2, Math.min(COLS, Math.ceil(w / step))))

    /* one bottom-to-top fade per colour, in a unit box that is stretched per column */
    const of = colors.map(readColor).join()
    if (s.of !== of) {
      s.of = of
      s.grads = (colors.length ? colors : DEFAULTS).slice(0, 4).map((c) => {
        ctx.fillStyle = GREEN
        ctx.fillStyle = c // an unusable colour is ignored and the default stays
        const f = ctx.fillStyle
        const hex = typeof f === 'string' && f[0] === '#' ? f : GREEN
        const gr = ctx.createLinearGradient(0, 0, 0, 1)
        gr.addColorStop(0, hex + '00')
        gr.addColorStop(0.1, hex + 'd8')
        gr.addColorStop(0.38, hex + '5c')
        gr.addColorStop(1, hex + '00')
        return gr
      })
    }

    let en = clamp(energy, 0, 1)
    if (!reduced) {
      s.e = Math.max(0, s.e - dt * 0.5)
      en = clamp(s.e + energy, 0, 1)
      s.ph += dt * (0.6 + en * 1.8)
      // the cursor drags the curtain: up when it rises or sweeps past, down when it drops
      const push = pointer.inside ? clamp(Math.abs(pointer.vx) * 0.4 - pointer.vy, -900, 900) * 2 : 0
      // everything the cursor swept over since the last frame is dragged, however fast it goes
      const near = Math.abs(pointer.x - s.px) < 600 ? s.px : pointer.x
      const from = Math.min(near, pointer.x)
      const to = Math.max(near, pointer.x)
      s.px = pointer.x
      for (let i = 1; i < n; i++) {
        const fall = push ? Math.max(0, 1 - Math.abs(i * step - clamp(i * step, from, to)) / 70) : 0
        v[i] += ((d[i - 1] + d[i + 1] - 2 * d[i]) * 300 - d[i] * 5 - v[i] * 1.8 + push * fall) * dt
      }
      for (let i = 1; i < n; i++) d[i] = clamp(d[i] + v[i] * dt, -28, 34)
    }

    ctx.clearRect(0, 0, w, h)
    const ph = s.ph
    const bright = Math.min(1, clamp(intensity, 0, 1) * (0.75 + 0.25 * en) + en * 0.3)
    const m = ctx.getTransform()
    for (let r = 0; r < s.grads.length; r++) {
      ctx.fillStyle = s.grads[r]
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * step
        const ray = 0.5 + 0.5 * Math.sin(x * 0.09 + ph * 1.1 + r * 3) * Math.sin(x * 0.031 - ph * 0.5 + r)
        const a = bright * Math.min(1, x / 50, (w - x) / 50) * (0.3 + 0.7 * ray) * (0.95 - r * 0.18)
        if (a < 0.01) continue
        // the foot of the curtain sits just behind the element's top edge
        const foot =
          g + 6 - r * 13 - Math.sin(x * 0.011 * (1 + r * 0.3) + ph * 0.5 + r * 2) * 9 - Math.sin(x * 0.027 - ph * 0.3 + r) * 4 - d[i] * (1 - r * 0.22)
        // never past the top of the canvas, where it would end in a hard line
        const tall = Math.min(
          foot,
          g * (0.5 + r * 0.12) * (0.6 + 0.4 * Math.sin(x * 0.017 + ph * 0.7 + r * 1.7)) + en * 12 + Math.max(0, d[i]) * 0.4,
        )
        ctx.globalAlpha = a
        ctx.setTransform(m)
        ctx.transform(step, 0, 0, -tall, i * step, foot)
        ctx.fillRect(0, 0, 1, 1)
      }
    }
    ctx.setTransform(m)
    ctx.globalAlpha = 1

    return !reduced
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // Every keystroke inside the element adds light and plucks the curtain somewhere.
  useEffect(() => {
    const el = host.current
    if (!el || !enabled || !typing) return
    const key = () => {
      s.e = Math.min(1, s.e + 0.2)
      const i = 2 + ((Math.random() * Math.max(1, s.n - 4)) | 0)
      s.v[i] += 260
      s.v[i - 1] += 150
      s.v[i + 1] += 150
      wake()
    }
    el.addEventListener('keydown', key)
    return () => el.removeEventListener('keydown', key)
  }, [enabled, typing])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[headroom, 0, 0, 0]} behind className={className} style={{ isolation: 'isolate', ...style }}>
      {children}
    </AnticHost>
  )
}
