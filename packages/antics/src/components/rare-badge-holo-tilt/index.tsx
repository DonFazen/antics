import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface RareBadgeHoloTiltProps extends AnticProps {
  /** The badge. */
  children: ReactNode
  /** Whether the badge is earned. Locked badges are grey with no foil; unlocking plays one sweep. Default `true`. */
  unlocked?: boolean
  /** Changing this value replays the unlock sweep. */
  trigger?: number | string
  /** Rarity: a faint sheen, a clear foil band with glare, or strong foil with glitter. Default `'medium'`. */
  intensity?: 'low' | 'medium' | 'high'
  /** Corner radius of the badge, so the foil follows its shape. Default `'50%'`. */
  radius?: number | string
  /** The three colours of the foil band. */
  colors?: [string, string, string]
  className?: string
  style?: CSSProperties
}

const SHEEN = { low: 0.4, medium: 0.65, high: 0.95 }
const TILT = { low: 8, medium: 13, high: 18 }
const GLARE = { low: '3', medium: '6', high: '9' } // alpha, as one hex digit
const COLORS: [string, string, string] = ['#6ef3ff', '#ff7ad9', '#ffe66d']
const VIEW = 'perspective(500px) '

/**
 * A foil sheen for rare badges. It sweeps across once when the badge is
 * unlocked; after that the badge tilts toward the cursor and the foil band
 * and glare follow it.
 */
export function RareBadgeHoloTilt({
  children,
  unlocked = true,
  trigger,
  intensity = 'medium',
  radius = '50%',
  colors = COLORS,
  className,
  style,
  ...schedule
}: RareBadgeHoloTiltProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const host = useRef<HTMLSpanElement | null>(null)
  /** The part that tilts. The host around it stays flat, so tilting never moves the edge out from under the cursor. */
  const card = useRef<HTMLSpanElement | null>(null)
  const foil = useRef<HTMLSpanElement | null>(null)
  const seen = useRef(trigger)
  const ready = useRef(false) // was enabled on the previous run
  const was = useRef(false)
  const anims = useRef<(Animation | undefined)[]>([]).current
  const on = enabled && unlocked

  const flat = (el: HTMLElement) => {
    for (const k of ['--tx', '--ty', '--o']) el.style.removeProperty(k)
  }

  useEffect(() => {
    const fresh = seen.current !== trigger
    seen.current = trigger
    const first = !ready.current
    ready.current = enabled
    // one sweep when it is unlocked (not when an earned badge merely shows up) or when asked to
    const go = on && !first && (fresh || !was.current)
    was.current = on
    const el = card.current
    if (!on && host.current) flat(host.current)
    if (go || !on) for (const a of anims.splice(0)) a?.cancel()
    if (!go || reduced || !el) return
    anims[0] = el.animate(
      [
        { transform: `${VIEW}rotateY(-24deg) scale(.88)` },
        { transform: `${VIEW}rotateY(14deg) scale(1.07)`, offset: 0.45 },
        { transform: `${VIEW}rotateY(0deg) scale(1)` },
      ],
      { duration: 750, easing: 'cubic-bezier(.3,.7,.3,1)' },
    )
    // the band crosses the whole badge and comes to rest where the foil normally sits
    anims[1] = foil.current?.animate([{ backgroundPosition: '10% 10%,0 0', opacity: 0 }, { opacity: 1, offset: 0.3 }, {}], {
      duration: 950,
      easing: 'ease-in-out',
    })
  }, [on, trigger, enabled])

  const move = (e: PointerEvent<HTMLSpanElement>) => {
    if (!on) return
    const r = e.currentTarget.getBoundingClientRect()
    const fx = clamp((e.clientX - r.left) / r.width, 0, 1)
    const fy = clamp((e.clientY - r.top) / r.height, 0, 1)
    const st = e.currentTarget.style
    // the band is 3x the badge, so these put its middle under the cursor
    st.setProperty('--mx', `${(1.5 - fx) * 50}%`)
    st.setProperty('--my', `${(1.5 - fy) * 50}%`)
    st.setProperty('--gx', `${fx * 100}%`)
    st.setProperty('--gy', `${fy * 100}%`)
    st.setProperty('--o', '1')
    if (reduced) return
    const t = TILT[intensity] * 2
    st.setProperty('--tx', `${(0.5 - fy) * t}deg`)
    st.setProperty('--ty', `${(fx - 0.5) * t}deg`)
  }

  const layer: CSSProperties = {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    pointerEvents: 'none',
    opacity: on ? `calc(var(--o,.5)*${SHEEN[intensity]})` : 0,
    transition: 'opacity .4s',
  }
  const spot = 'circle at var(--gx,30%) var(--gy,30%)'

  return (
    <span
      ref={host}
      className={className}
      data-antic=""
      onPointerMove={move}
      onPointerLeave={(e) => flat(e.currentTarget)}
      style={{ position: 'relative', display: 'inline-block', borderRadius: radius, ...style }}
    >
      <span
        ref={card}
        style={{
          position: 'relative',
          display: 'block',
          borderRadius: 'inherit',
          transform: `${VIEW}rotateX(var(--tx,0deg)) rotateY(var(--ty,0deg))`,
          transition: 'transform .25s ease-out,filter .5s',
          filter: unlocked ? 'grayscale(0) brightness(1)' : 'grayscale(1) brightness(.75)',
        }}
      >
        {children}
        {enabled && (
          <span
            ref={foil}
            aria-hidden="true"
            style={{
              ...layer,
              mixBlendMode: 'screen',
              backgroundImage: `linear-gradient(115deg,#0000 28%,${colors[0]} 41%,${colors[1]} 50%,${colors[2]} 59%,#0000 72%),radial-gradient(${spot},#fff${GLARE[intensity]},#fff0 50%)`,
              backgroundSize: '300% 300%,100% 100%',
              backgroundPosition: 'var(--mx,60%) var(--my,60%),0 0',
            }}
          />
        )}
        {enabled && intensity === 'high' && (
          // glitter: a field of specks that only shows where the light falls
          <span
            aria-hidden="true"
            style={{
              ...layer,
              backgroundImage: 'radial-gradient(#fff .7px,#fff0 1.3px),radial-gradient(#fff .6px,#fff0 1.1px)',
              backgroundSize: '7px 7px,11px 11px',
              maskImage: `radial-gradient(${spot},#000,#0000 40%)`,
              WebkitMaskImage: `radial-gradient(${spot},#000,#0000 40%)`,
            }}
          />
        )}
      </span>
    </span>
  )
}
