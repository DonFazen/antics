import { useCallback, useEffect, useRef, useState, type CSSProperties, type InputHTMLAttributes, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface WeightedLeverToggleProps extends AnticProps, Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'onChange' | 'color' | 'style' | 'className'> {
  /** On or off, when you control it. */
  checked?: boolean
  /** Starting state, when you do not. */
  defaultChecked?: boolean
  /** The switch has moved. */
  onChange?: (checked: boolean) => void
  /** Text beside the lever. */
  label?: ReactNode
  /** Colour of the knob. */
  color?: string
  /** Colour of the lamp when on. */
  lampColor?: string
  /** Colour of the housing. */
  baseColor?: string
  /** Width of the lever in px. Default 150. */
  size?: number
  /** How heavy the knob feels, 0.4 to 2.5: heavier swings slower and lands harder. Default 1. */
  weight?: number
  className?: string
  style?: CSSProperties
}

const STOP = 0.86 // radians either side of upright

/** A frame loop that sleeps as soon as `step` returns false. */
function useLoop(step: (dt: number) => boolean) {
  const fn = useRef(step)
  fn.current = step
  const raf = useRef(0)
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current)
      raf.current = 0
    },
    [],
  )
  return useCallback(() => {
    if (raf.current) return
    let last = performance.now()
    const tick = (now: number) => {
      const dt = clamp((now - last) / 1000, 0, 0.033)
      last = now
      raf.current = fn.current(dt) ? requestAnimationFrame(tick) : 0
    }
    raf.current = requestAnimationFrame(tick)
  }, [])
}

/**
 * A switch that is a heavy lever. Click and it heaves itself over the top,
 * falls, and lands with a thunk that shakes the housing and lights the lamp.
 * Or grab the knob: past the middle its own weight takes over. Underneath it
 * is a real checkbox with the switch role.
 */
export function WeightedLeverToggle({
  checked,
  defaultChecked = false,
  onChange,
  label,
  color = '#ff4d4d',
  lampColor = '#7dff6b',
  baseColor = '#6d7890',
  size = 150,
  weight = 1,
  disabled,
  className,
  style,
  active,
  from,
  to,
  ...input
}: WeightedLeverToggleProps) {
  const enabled = useEnabled({ active, from, to })
  const reduced = useReducedMotion()
  const [own, setOwn] = useState(defaultChecked)
  const on = checked ?? own
  const still = reduced || !enabled
  const box = useRef<HTMLInputElement | null>(null)
  const svg = useRef<SVGSVGElement | null>(null)
  const arm = useRef<SVGGElement | null>(null)
  const body = useRef<SVGGElement | null>(null)
  const sparks = useRef<SVGPathElement | null>(null)
  const s = useRef({ a: (on ? 1 : -1) * STOP, v: 0, held: false, thrown: false, to: 0, jolt: 0, bang: 0, side: 1, at: 0 }).current

  const paint = () => {
    arm.current?.setAttribute('transform', `rotate(${((s.a * 180) / Math.PI).toFixed(2)} 75 78)`)
    body.current?.setAttribute('transform', `translate(${(s.jolt * 0.5).toFixed(2)} ${Math.abs(s.jolt).toFixed(2)})`)
    const p = sparks.current
    if (p) {
      p.style.opacity = String(s.bang)
      const r = 15 + (1 - s.bang) * 13
      const x = 75 + Math.sin(STOP) * 56 * s.side
      const y = 78 - Math.cos(STOP) * 56
      let d = ''
      for (let i = 0; i < 5; i++) {
        const k = s.side * (0.5 + i * 0.5)
        d += `M${x + Math.sin(k) * r} ${y - Math.cos(k) * r}L${x + Math.sin(k) * (r + 3 + 7 * s.bang)} ${y - Math.cos(k) * (r + 3 + 7 * s.bang)}`
      }
      p.setAttribute('d', d)
    }
  }

  const step = (dt: number) => {
    const el = box.current
    if (!el) return false
    const want = el.checked ? 1 : -1
    const n = 6
    const q = dt / n
    for (let k = 0; k < n; k++) {
      if (s.held) {
        const was = s.a
        s.a += (s.to - s.a) * (1 - Math.exp((-q * 34) / weight))
        s.v = s.v * 0.8 + ((s.a - was) / Math.max(q, 1e-4)) * 0.2
        continue
      }
      // an upside-down pendulum: it always wants to fall to one side
      const g = 46 / weight
      let push = 0
      if (!s.thrown && Math.sign(s.a || -want) !== want) push = want * 105 // heave it back over the top
      s.v += (g * Math.sin(s.a) + push - s.v * 0.5) * q
      s.a += s.v * q
      if (Math.abs(s.a) >= STOP && s.v * s.a > 0) {
        const hit = Math.abs(s.v)
        s.a = Math.sign(s.a) * STOP
        s.v *= -0.34
        if (hit > 2.4) {
          s.jolt = Math.sign(s.a) * clamp(hit * 0.42 * weight, 0, 6)
          if (hit > 4) {
            s.bang = 1
            s.side = Math.sign(s.a)
          }
        }
        if (hit < 0.5) s.v = 0
        if (s.thrown) {
          s.thrown = false
          // landed on the other side by hand: that is a change
          if (Math.sign(s.a) !== want) el.click()
        }
      }
    }
    s.jolt *= -Math.exp(-dt * 13) * 0.86
    if (Math.abs(s.jolt) < 0.08) s.jolt = 0
    s.bang = Math.max(0, s.bang - dt * 4.5)
    paint()
    const settled = !s.held && !s.thrown && Math.abs(s.a) === STOP && !s.v && Math.sign(s.a) === (el.checked ? 1 : -1)
    return !settled || s.jolt !== 0 || s.bang > 0
  }
  const wake = useLoop(step)

  useEffect(() => {
    if (still) {
      s.a = (on ? 1 : -1) * STOP
      s.v = s.jolt = s.bang = 0
      s.held = s.thrown = false
      paint()
    } else wake()
  }, [on, still, size])

  useEffect(() => {
    const el = box.current
    if (!el || still || disabled) return
    let from = 0
    let startA = 0
    let moved = false
    let eat = false
    let timer = 0
    const angle = (e: PointerEvent) => {
      const r = svg.current!.getBoundingClientRect()
      const k = r.width / 150
      // measured round the pivot, but never let the hand get closer than the arm is long
      return Math.atan2(e.clientX - r.left - 75 * k, Math.max(22 * k, 78 * k - (e.clientY - r.top)))
    }
    const down = (e: PointerEvent) => {
      if (e.button) return
      from = e.clientX
      startA = s.a - angle(e)
      moved = false
      s.held = true
      s.thrown = false
      s.to = s.a
      wake()
    }
    const move = (e: PointerEvent) => {
      if (!s.held) return
      if (Math.abs(e.clientX - from) > 4) moved = true
      if (!moved) return
      // slides from wherever you took hold of it to right under your finger
      startA *= 0.9
      s.to = clamp(angle(e) + startA, -STOP, STOP)
      wake()
    }
    const up = () => {
      if (!s.held) return
      s.held = false
      if (moved) {
        s.thrown = true
        s.v = clamp(s.v, -16, 16)
        if (Math.abs(s.a) < 0.02) s.a = 0.02 * Math.sign(s.v || 1)
        if (Math.abs(s.a) === STOP) s.a *= 0.999
        eat = true
        timer = window.setTimeout(() => (eat = false), 0)
      }
      wake()
    }
    // the drag has decided already, so the click that ends it must not toggle again
    const click = (e: MouseEvent) => eat && e.isTrusted && e.preventDefault()
    el.addEventListener('pointerdown', down)
    el.addEventListener('click', click)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      clearTimeout(timer)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('click', click)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      s.held = false
    }
  }, [still, disabled, weight])

  const mix = (c: string, other: string, part: number) => `color-mix(in srgb,${c},${other} ${part}%)`
  return (
    <label className={className} data-antic="" style={{ display: 'inline-flex', alignItems: 'center', gap: 14, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1, userSelect: 'none', WebkitUserSelect: 'none', ...style }}>
      <span style={{ position: 'relative', flex: 'none', width: size, height: size * 0.76 }}>
        <input
          {...input}
          ref={box}
          type="checkbox"
          role="switch"
          disabled={disabled}
          checked={on}
          onChange={(e) => {
            setOwn(e.target.checked)
            onChange?.(e.target.checked)
          }}
          onKeyDown={(e) => {
            const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
            if (dir) {
              e.preventDefault()
              if (dir > 0 !== on) e.currentTarget.click()
            }
            input.onKeyDown?.(e)
          }}
          style={{ position: 'absolute', inset: 0, zIndex: 1, width: '100%', height: '100%', margin: 0, appearance: 'none', WebkitAppearance: 'none', borderRadius: 16, cursor: 'inherit', touchAction: 'pan-y' }}
        />
        <svg ref={svg} aria-hidden="true" viewBox="0 0 150 114" style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible' }}>
          <path ref={sparks} stroke={mix(color, '#fff', 45)} strokeWidth="2.6" strokeLinecap="round" style={{ opacity: 0 }} />
          <g ref={body}>
            {/* housing */}
            <rect x="13" y="100" width="124" height="11" rx="5" fill={mix(baseColor, '#000', 58)} />
            <path d="M25 102V84Q25 62 48 62H102Q125 62 125 84V102Z" fill={mix(baseColor, '#000', 30)} />
            <path d="M28 99V84Q28 65 48 65H102Q122 65 122 84V99Z" fill={baseColor} />
            <path d="M31 82Q32 68 48 68H102Q118 68 119 82Q104 74 75 74T31 82Z" fill={mix(baseColor, '#fff', 38)} />
            {/* the slot it swings in */}
            <path d="M44 74Q75 58 106 74V80Q75 66 44 80Z" fill="#0c0e14" />
            <circle cx="36" cy="93" r="2.6" fill={mix(baseColor, '#000', 45)} />
            <circle cx="114" cy="93" r="2.6" fill={mix(baseColor, '#000', 45)} />
            {/* lamp */}
            <g style={{ transition: 'opacity .15s', opacity: on ? 1 : 0 }}>
              <ellipse cx="75" cy="91" rx="33" ry="15" fill={lampColor} opacity=".22" />
              <ellipse cx="75" cy="91" rx="24" ry="10" fill={lampColor} opacity=".35" />
            </g>
            <rect x="57" y="85" width="36" height="12" rx="6" fill="#0c0e14" />
            <rect x="59" y="87" width="32" height="8" rx="4" fill={on ? lampColor : mix(lampColor, '#10131c', 80)} />
            <rect x="62" y="88" width="26" height="2.4" rx="1.2" fill="#fff" opacity={on ? 0.75 : 0.12} />
          </g>
          {/* arm and knob; the group turns about the pivot */}
          <g ref={arm} transform={`rotate(${((on ? 1 : -1) * STOP * 180) / Math.PI} 75 78)`}>
            <path d="M70.5 78L71.5 30H78.5L79.5 78Z" fill="#8a93a6" />
            <path d="M72.6 76L73.2 30H75L75 76Z" fill="#f2f5fb" />
            <path d="M77 76V30H78.5L79.5 78Z" fill="#4d5568" />
            <rect x="68.5" y="33" width="13" height="6" rx="2" fill="#5d667a" />
            <circle cx="75" cy="20" r="17" fill={mix(color, '#000', 42)} />
            <circle cx="75" cy="19.4" r="16" fill={color} />
            <ellipse cx="75" cy="13" rx="11.5" ry="8" fill={mix(color, '#fff', 42)} />
            <ellipse cx="70.5" cy="10.5" rx="4.6" ry="3" fill="#fff" opacity=".9" transform="rotate(-24 70.5 10.5)" />
          </g>
          <path d="M44 80Q75 66 106 80V84Q75 71 44 84Z" fill={mix(baseColor, '#000', 14)} />
        </svg>
      </span>
      {label != null && <span>{label}</span>}
    </label>
  )
}
