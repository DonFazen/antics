import { useEffect, useRef, type CSSProperties, type InputHTMLAttributes } from 'react'
import { AnticHost, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SloshingLiquidSliderProps
  extends AnticProps,
    Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'height' | 'style' | 'className'> {
  /** Liquid colour. Also used for the keyboard focus ring. */
  liquid?: string
  /** Colour of the glass tube. */
  glass?: string
  /** Colour of the plunger you drag. */
  plunger?: string
  /** Height of the control in px. Default 36. */
  height?: number
  /** Applied to the wrapper. Every other prop goes to the real `<input type="range">`. */
  className?: string
  style?: CSSProperties
}

const N = 40 // columns of liquid surface
const PAD = 8 // the native thumb is about 16 px wide, so its centre stops this far from each end

/**
 * A real `<input type="range">` drawn as a glass tube of liquid with a plunger
 * for a thumb. The plunger sits exactly on the value; the liquid behind it is
 * pushed and pulled by it, so a quick drag throws a wave that runs to the far
 * wall, bounces back and settles. Pointer, keyboard and forms work as native.
 */
export function SloshingLiquidSlider({
  liquid = '#4cc9f0',
  glass = '#9fb0d0',
  plunger = '#eef1f7',
  height = 36,
  className,
  style,
  active,
  from,
  to,
  ...input
}: SloshingLiquidSliderProps) {
  const enabled = useEnabled({ active, from, to })
  const inputRef = useRef<HTMLInputElement | null>(null)
  const s = useRef({ y: new Float32Array(N), v: new Float32Array(N), tx: -1, w: 0 }).current

  const draw = ({ ctx, w, h, dt, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const el = inputRef.current
    if (!el || w < 2 * PAD + 4) return false
    const { y, v } = s
    const min = +el.min || 0
    const max = el.max === '' ? 100 : +el.max
    const tx = PAD + clamp((el.valueAsNumber - min) / (max - min || 1), 0, 1) * (w - 2 * PAD)
    const top = 5
    const tall = h - 10
    const level = top + tall * 0.32
    const limit = tall * 0.26

    /* the plunger pushes the liquid next to it up when it closes in and lets it drop when it backs off */
    if (s.tx >= 0 && w === s.w && !reduced) {
      const push = clamp(s.tx - tx, -40, 40) * 0.6
      for (let j = 0; j < 6; j++) y[N - 1 - j] += push * (1 - j / 6)
    }
    s.tx = tx
    s.w = w

    let moving = false
    if (reduced) {
      y.fill(0)
      v.fill(0)
    } else {
      const sub = dt / 3
      for (let step = 0; step < 3; step++) {
        for (let i = 0; i < N; i++) {
          // both walls are solid: the surface is free to ride up and down them, so waves bounce back
          const l = y[i ? i - 1 : 0]
          const r = y[i < N - 1 ? i + 1 : i]
          v[i] += (2500 * (l + r - 2 * y[i]) - 30 * y[i] - 2.2 * v[i]) * sub
        }
        for (let i = 0; i < N; i++) y[i] = clamp(y[i] + v[i] * sub, -limit, limit)
      }
      for (let i = 0; i < N; i++) if (Math.abs(y[i]) > 0.05 || Math.abs(v[i]) > 1) moving = true
      if (!moving) {
        y.fill(0)
        v.fill(0)
      }
    }

    ctx.globalAlpha = el.disabled ? 0.45 : 1
    const dim = ctx.globalAlpha
    const tube = () => {
      ctx.beginPath()
      ctx.roundRect(0.75, top, w - 1.5, tall, 8)
    }
    const surface = (close: boolean) => {
      ctx.beginPath()
      if (close) ctx.moveTo(0, h)
      for (let i = 0; i < N; i++) ctx.lineTo((tx * i) / (N - 1), level - y[i])
      if (close) ctx.lineTo(tx, h)
    }

    /* glass */
    tube()
    ctx.fillStyle = ctx.strokeStyle = glass
    ctx.globalAlpha = dim * 0.14
    ctx.fill()

    /* liquid, clipped to the inside of the tube */
    ctx.save()
    tube()
    ctx.clip()
    ctx.fillStyle = liquid
    ctx.globalAlpha = dim * 0.9
    surface(true)
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1.5
    ctx.globalAlpha = dim * 0.55
    surface(false)
    ctx.stroke()
    ctx.restore()

    /* tube outline and a streak of light along the top */
    ctx.strokeStyle = glass
    ctx.lineWidth = 1.5
    ctx.globalAlpha = dim * 0.6
    tube()
    ctx.stroke()
    ctx.strokeStyle = '#fff'
    ctx.lineCap = 'round'
    ctx.globalAlpha = dim * 0.22
    ctx.beginPath()
    ctx.moveTo(10, top + 3.5)
    ctx.lineTo(w - 10, top + 3.5)
    ctx.stroke()

    /* plunger: exactly on the value */
    ctx.globalAlpha = dim
    ctx.fillStyle = plunger
    ctx.beginPath()
    ctx.roundRect(tx - 4.5, 3, 9, h - 6, 4.5)
    ctx.fill()
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 1
    ctx.globalAlpha = dim * 0.35
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(tx, h / 2 - 4)
    ctx.lineTo(tx, h / 2 + 4)
    ctx.stroke()
    if (el.matches(':focus-visible')) {
      ctx.globalAlpha = 1
      ctx.strokeStyle = liquid
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(tx - 7, 1, 14, h - 2, 7)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    return moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // a value set from props changes nothing the loop can see, so redraw after every render
  useEffect(wake)
  useEffect(() => {
    const el = inputRef.current
    if (!el || !enabled) return
    const events = ['input', 'change', 'focus', 'blur', 'keydown'] as const
    for (const type of events) el.addEventListener(type, wake)
    return () => {
      for (const type of events) el.removeEventListener(type, wake)
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} className={className} style={{ height, ...style }}>
      <input
        {...input}
        ref={inputRef}
        type="range"
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          margin: 0,
          cursor: 'pointer',
          // The native control stays in place and takes every event; only its paint is swapped for the canvas.
          opacity: enabled ? 0 : 1,
        }}
      />
    </AnticHost>
  )
}
