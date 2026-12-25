import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { rand, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface LiveStatusNeonFlickerProps extends AnticProps {
  /** The badge. It inherits the tube colour as its text colour, so draw borders and dots with `currentColor`. */
  children: ReactNode
  /** Is it live? The tube stutters on when this is true and cools down when it turns false. */
  on: boolean
  /** Tube colour. Default a warm neon pink. */
  color?: string
  /** How long it stutters and how far the glow reaches. Default `'medium'`. */
  intensity?: 'low' | 'medium' | 'high'
  /** Let a click on the lit badge make it flicker again. Default `true`. */
  interactive?: boolean
  className?: string
  style?: CSSProperties
}

const GLOW = { low: 7, medium: 11, high: 16 } // blur of the tube's own glow, px
const REACH = { low: 26, medium: 46, high: 76 } // how far the light falls on the neighbours, px
const STUTTER = { low: 1, medium: 3, high: 5 }

/**
 * Lights a "Live" badge like a neon tube: a few uneven stutters, then a
 * steady glow that falls on whatever sits next to it. Click it to flicker.
 */
export function LiveStatusNeonFlicker({
  children,
  on,
  color = '#ff4f81',
  intensity = 'medium',
  interactive = true,
  className,
  style,
  ...schedule
}: LiveStatusNeonFlickerProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const tube = useRef<HTMLSpanElement | null>(null)
  const halo = useRef<HTMLSpanElement | null>(null)
  const s = useRef({ timer: 0 }).current
  const g = GLOW[intensity]
  const reach = REACH[intensity]

  const mix = (a: number) => `color-mix(in srgb,${color} ${Math.round(a * 100)}%,transparent)`

  /** Set the tube's brightness, 0 (cold glass) to 1 (fully lit). */
  const set = (b: number, ms = 45) => {
    const t = tube.current
    const h = halo.current
    if (!t || !h) return
    t.style.transition = h.style.transition = reduced ? 'none' : `filter ${ms}ms,text-shadow ${ms}ms,opacity ${ms}ms`
    t.style.filter = `grayscale(${1 - b}) brightness(${0.55 + 0.45 * b}) drop-shadow(0 0 ${g * 0.2}px ${mix(b)}) drop-shadow(0 0 ${g}px ${mix(b * 0.75)})`
    t.style.textShadow = `0 0 ${g * 0.6}px ${mix(b * 0.8)}`
    h.style.opacity = `${b}`
  }

  /** `k` steps left, alternating dark (even) and lit (odd), then steady. */
  const run = (k: number) => {
    clearTimeout(s.timer)
    if (k <= 0) return set(1, 120)
    const dark = k % 2 === 0
    set(dark ? rand(0, 0.2) : rand(0.55, 1))
    s.timer = window.setTimeout(() => run(k - 1), dark ? rand(40, 130) : rand(30, 85))
  }

  useEffect(() => {
    if (!enabled) {
      const t = tube.current
      if (t) t.style.filter = t.style.textShadow = ''
      if (halo.current) halo.current.style.opacity = '0'
      return
    }
    if (!on) set(0, 280)
    else if (reduced) set(1)
    else run(STUTTER[intensity] * 2 - 1)
    return () => clearTimeout(s.timer)
  }, [on, enabled, reduced, color, intensity])

  return (
    <span
      className={className}
      data-antic=""
      onClick={() => {
        if (enabled && interactive && on && !reduced) run(4)
      }}
      style={{ position: 'relative', display: 'inline-block', ...style }}
    >
      <span
        ref={halo}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: -reach,
          background: `radial-gradient(closest-side,${mix(0.3)},${mix(0.1)} 55%,transparent)`,
          pointerEvents: 'none',
          opacity: 0,
        }}
      />
      <span ref={tube} style={{ position: 'relative', display: 'inline-block', color: enabled ? color : undefined }}>
        {children}
      </span>
    </span>
  )
}
