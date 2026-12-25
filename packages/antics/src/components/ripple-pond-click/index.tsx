import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface RipplePondClickProps extends AnticProps {
  /** The area that behaves like a pond surface. */
  children: ReactNode
  /** CSS selector for the elements (inside the area) that bob as a wave passes under them. */
  floats?: string
  /** Ring colour. */
  color?: string
  /** How hard things bob: 0 is rings only, 2 is choppy. Default 1. */
  strength?: number
  /** Let one drop fall when it first appears. Default true. */
  intro?: boolean
  className?: string
  style?: CSSProperties
}

interface Ripple {
  x: number
  y: number
  age: number
}

const MAX_RIPPLES = 8
const MAX_FLOATS = 24
const SPEED = 240 // px/s
const LIFE = 2.4 // s
const FLOATS = '[data-float], button'

/**
 * Every click or tap inside the wrapped area drops a stone: rings spread from
 * that point and the real cards and buttons bob and tip as each wavefront
 * passes under them. Click twice and the two wave trains add up. Nothing is
 * intercepted, so whatever was clicked still gets its click.
 */
export function RipplePondClick({
  children,
  floats = FLOATS,
  color = '#7cc6fe',
  strength = 1,
  intro = true,
  className,
  style,
  ...schedule
}: RipplePondClickProps) {
  const enabled = useEnabled(schedule)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    ripples: [] as Ripple[],
    els: [] as HTMLElement[],
    /** Each float's own inline transform, put back when the water is calm. */
    orig: [] as string[],
    cx: new Float32Array(MAX_FLOATS),
    cy: new Float32Array(MAX_FLOATS),
    n: 0,
    started: false,
    /** The float under a press. It holds still until release, so the click cannot miss it. */
    held: null as HTMLElement | null,
    down: false,
    /** 0 while held, easing back to 1 (bobbing freely). */
    free: 1,
    lift: new Float32Array(MAX_FLOATS),
    tilt: new Float32Array(MAX_FLOATS),
  }).current

  const release = () => {
    for (let i = 0; i < s.n; i++) s.els[i].style.transform = s.orig[i]
    s.n = 0
  }
  /** Find the floats and where their centres are, measured without our own bobbing. */
  const scan = () => {
    const was = s.els.slice(0, s.n).map((el) => [el, el.style.transform] as const)
    const lift = s.lift.slice()
    const tilt = s.tilt.slice()
    release()
    const host = hostRef.current
    const canvas = ref.current
    if (!host || !canvas) return
    let found: NodeListOf<HTMLElement>
    try {
      found = host.querySelectorAll<HTMLElement>(floats)
    } catch {
      return // not a valid selector: rings only
    }
    const c = canvas.getBoundingClientRect()
    for (let i = 0; i < found.length && s.n < MAX_FLOATS; i++) {
      const r = found[i].getBoundingClientRect()
      s.els[s.n] = found[i]
      s.orig[s.n] = found[i].style.transform
      s.cx[s.n] = r.left + r.width / 2 - c.left
      s.cy[s.n] = r.top + r.height / 2 - c.top
      const k = was.findIndex(([el]) => el === found[i])
      s.lift[s.n] = k < 0 ? 0 : lift[k]
      s.tilt[s.n++] = k < 0 ? 0 : tilt[k]
    }
    // carry on from where each was, or a float could jump out from under the click that called us
    for (const [el, css] of was) if (s.els.slice(0, s.n).includes(el)) el.style.transform = css
  }
  /** Drop a stone at a point in canvas pixels. */
  const drop = (x: number, y: number) => {
    if (s.ripples.length >= MAX_RIPPLES) s.ripples.shift()
    s.ripples.push({ x, y, age: 0 })
    scan()
    wake()
  }

  const draw = ({ ctx, w, h, dt, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const { ripples } = s
    if (!s.started && w) {
      s.started = true
      if (intro && !reduced) drop(w * 0.3, h * 0.36)
    }
    const life = reduced ? 0.6 : LIFE
    const far = Math.hypot(w, h) + 60
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i]
      rp.age += dt
      if (rp.age > life || rp.age * SPEED > far) ripples.splice(i, 1)
    }
    if (!ripples.length) {
      if (!s.down) release()
      return false
    }

    ctx.strokeStyle = color
    for (let i = 0; i < ripples.length; i++) {
      const rp = ripples[i]
      const fade = 1 - rp.age / life
      for (let k = 0; k < 3; k++) {
        // reduced motion: a still mark that only fades
        const r = reduced ? 10 + k * 9 : rp.age * SPEED - k * 16
        if (r < 2) continue
        ctx.globalAlpha = fade * fade * (0.55 - k * 0.15)
        ctx.lineWidth = 1.8 - k * 0.4
        ctx.beginPath()
        ctx.arc(rp.x, rp.y, r, 0, TAU)
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
    if (reduced) return true

    if (!s.down) s.free = Math.min(1, s.free + dt * 4)
    for (let j = 0; j < s.n; j++) {
      let lift = 0
      let tilt = 0
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i]
        const dx = s.cx[j] - rp.x
        const dist = Math.hypot(dx, s.cy[j] - rp.y)
        const d = rp.age * SPEED - dist // how far the front is past this float
        if (d <= 0 || d > 170) continue
        const a = Math.sin(d / 13) * Math.exp(-d / 45) * (1 - rp.age / LIFE) * (220 / (220 + dist))
        lift += a
        tilt += (a * dx) / (dist + 20)
      }
      const g = s.els[j] === s.held ? s.free : 1
      s.lift[j] += (lift - s.lift[j]) * g
      s.tilt[j] += (tilt - s.tilt[j]) * g
      s.els[j].style.transform =
        `${s.orig[j]} translateY(${(-s.lift[j] * 5 * strength).toFixed(2)}px) rotate(${(s.tilt[j] * 1.4 * strength).toFixed(2)}deg)`
    }
    return true
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    const host = hostRef.current
    if (!host || !enabled) return
    const at = (clientX: number, clientY: number) => {
      const c = ref.current?.getBoundingClientRect()
      if (c) drop(clientX - c.left, clientY - c.top)
    }
    const onDown = (e: PointerEvent) => {
      if (e.button) return
      at(e.clientX, e.clientY)
      s.held = s.els.slice(0, s.n).find((el) => el.contains(e.target as Node)) ?? null
      s.down = true
      s.free = 0
    }
    const onUp = () => {
      s.down = false
    }
    // a click with no pointer behind it came from the keyboard: ripple from the control itself
    const onClick = (e: MouseEvent) => {
      if (e.detail) return
      const r = (e.target as Element).getBoundingClientRect()
      at(r.left + r.width / 2, r.top + r.height / 2)
    }
    host.addEventListener('pointerdown', onDown)
    host.addEventListener('click', onClick)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      host.removeEventListener('pointerdown', onDown)
      host.removeEventListener('click', onClick)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      s.down = false
      s.ripples.length = 0
      s.started = false
      release()
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={hostRef} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
