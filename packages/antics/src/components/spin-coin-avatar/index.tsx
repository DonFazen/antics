import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface SpinCoinAvatarProps extends AnticProps {
  /** Full name. Used for the initials on the back and as the label. */
  name?: string
  /** Photo URL for the front. */
  photo?: string
  /** Your own front, instead of the photo. */
  children?: ReactNode
  /** Your own back. The default is the initials, struck into the metal. */
  back?: ReactNode
  /** Small text around the bottom of the back, such as a status. */
  backText?: string
  /** Width of the coin, in px. Default 120. */
  size?: number
  /** Colour of the metal. */
  metal?: string
  /** How long a spin lasts. Default 1. */
  spinTime?: number
  /** Called when it comes to rest. */
  onLand?: (side: 'front' | 'back') => void
  className?: string
  style?: CSSProperties
}

const { PI } = Math
const G = 1900

/**
 * An avatar struck on a coin. Flick it sideways and it spins on its edge until
 * friction lays it down; flick it upwards and it flips through the air. A slow
 * push only rocks it, and a tap turns it over.
 */
export function SpinCoinAvatar({
  name = 'Ines Duarte',
  photo,
  children,
  back,
  backText = 'Online',
  size = 120,
  metal = '#e7b549',
  spinTime = 1,
  onLand,
  className,
  style,
  ...schedule
}: SpinCoinAvatarProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const coin = useRef<HTMLDivElement | null>(null)
  const shadow = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    yaw: 0,
    dyaw: 0,
    /** Resting angle: a whole number of half turns. */
    goal: 0,
    free: false,
    pitch: 0,
    dpitch: 0,
    z: 0,
    dz: 0,
    held: false,
    moved: false,
    px: 0,
    py: 0,
    vx: 0,
    vy: 0,
    t: 0,
    raf: 0,
    last: 0,
    live: false,
  }).current

  const paint = () => {
    const el = coin.current
    if (!el) return
    // a coin losing speed leans and wobbles round its edge
    const slow = s.free ? clamp(1 - Math.abs(s.dyaw) / 16, 0, 1) : 0
    const lean = Math.sin(s.yaw * 0.5) * slow * 0.16
    el.style.transform = `translateY(${(-s.z).toFixed(1)}px) rotateZ(${lean.toFixed(3)}rad) rotateX(${s.pitch.toFixed(3)}rad) rotateY(${s.yaw.toFixed(3)}rad)`
    el.style.setProperty('--glint', `${(50 + Math.sin(s.yaw) * 120 + Math.sin(s.pitch) * 90).toFixed(1)}%`)
    if (shadow.current) {
      const wide = 0.25 + 0.75 * Math.abs(Math.cos(s.yaw))
      const far = 1 + s.z / 200
      shadow.current.style.transform = `scale(${(wide * far).toFixed(3)},1)`
      shadow.current.style.opacity = (0.55 / far).toFixed(2)
    }
  }

  const step = (now: number) => {
    const dt = clamp((now - s.last) / 1000, 0.001, 0.033)
    s.last = now
    if (s.held) {
      // turns with your finger, like a coin held at its sides
    } else if (s.free) {
      // spinning freely: friction, then the nearest face wins
      s.dyaw *= Math.exp((-0.75 / spinTime) * dt)
      s.dyaw -= Math.sign(s.dyaw) * Math.min(Math.abs(s.dyaw), (2.2 / spinTime) * dt)
      s.yaw += s.dyaw * dt
      if (Math.abs(s.dyaw) < 5 && !s.z) {
        s.free = false
        s.goal = Math.round((s.yaw + s.dyaw * 0.22) / PI)
      }
    } else {
      s.dyaw += ((s.goal * PI - s.yaw) * 70 - s.dyaw * 7.5) * dt
      s.yaw += s.dyaw * dt
    }
    if (s.z > 0 || s.dz > 0) {
      s.dz -= G * dt
      s.z += s.dz * dt
      s.pitch += s.dpitch * dt
      if (s.z <= 0) {
        s.z = 0
        if (s.dz < -260) {
          // clink, clink
          s.dz *= -0.32
          s.dpitch = 0
        } else s.dz = 0
        s.pitch = Math.abs(s.pitch % (2 * PI)) < 0.01 ? 0 : s.pitch
      }
    } else if (s.pitch) {
      s.dpitch += (-s.pitch * 210 - s.dpitch * 11) * dt
      s.pitch += s.dpitch * dt
      if (Math.abs(s.pitch) + Math.abs(s.dpitch) < 0.01) s.pitch = s.dpitch = 0
    }
    paint()
    const still = !s.held && !s.free && !s.z && !s.dz && !s.pitch && Math.abs(s.dyaw) < 0.03 && Math.abs(s.goal * PI - s.yaw) < 0.004
    // call it as soon as the face is certain, not after the last tremble
    if (s.live && !s.held && !s.free && !s.z && !s.pitch && Math.abs(s.dyaw) < 0.8 && Math.abs(s.goal * PI - s.yaw) < 0.12) {
      s.live = false
      onLand?.(s.goal % 2 ? 'back' : 'front')
    }
    if (still) {
      s.yaw = s.goal * PI
      paint()
    }
    s.raf = still ? 0 : requestAnimationFrame((t) => stepRef.current(t))
  }
  const stepRef = useRef(step)
  stepRef.current = step
  const wake = () => {
    s.live = true
    if (s.raf) return
    s.last = performance.now()
    s.raf = requestAnimationFrame((t) => stepRef.current(t))
  }

  const turnOver = () => {
    s.goal = Math.round(s.yaw / PI) + 1
    s.free = false
    if (reduced) {
      s.yaw = s.goal * PI
      paint()
      onLand?.(s.goal % 2 ? 'back' : 'front')
    } else wake()
  }
  /** Up it goes. `up` px/s decides the height; the face it lands on is luck. */
  const toss = (up: number) => {
    s.dz = clamp(up, 440, 610)
    s.z = 1
    const air = (2 * s.dz) / G
    s.pitch = 0
    // whole turns, so it comes down level
    s.dpitch = (2 * PI * Math.round(s.dz / 210)) / air
    s.free = false
    s.goal = Math.round(s.yaw / PI) + (Math.random() < 0.5 ? 1 : 2)
    wake()
  }

  useEffect(() => {
    if (!enabled) return
    paint()
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      s.held = s.free = false
      s.yaw = s.goal = s.z = s.pitch = s.dyaw = s.dz = 0
      paint()
    }
  }, [enabled])

  const down = (e: PointerEvent) => {
    if (e.button || !enabled) return
    e.currentTarget.setPointerCapture(e.pointerId)
    s.held = true
    s.moved = s.free = false
    s.px = e.clientX
    s.py = e.clientY
    s.vx = s.vy = s.dyaw = 0
    s.t = e.timeStamp
    if (!reduced) wake()
  }
  const move = (e: PointerEvent) => {
    if (!s.held) return
    const dx = e.clientX - s.px
    const dy = e.clientY - s.py
    if (!s.moved && Math.hypot(dx, dy) < 4) return
    s.moved = true
    const dt = Math.max(0.004, (e.timeStamp - s.t) / 1000)
    s.t = e.timeStamp
    s.vx += (dx / dt - s.vx) * 0.45
    s.vy += (dy / dt - s.vy) * 0.45
    s.px = e.clientX
    s.py = e.clientY
    if (!reduced) s.yaw += (dx / size) * 2.2
  }
  const up = (e: PointerEvent) => {
    if (!s.held) return
    s.held = false
    if (e.type === 'pointercancel') s.vx = s.vy = 0
    else if (!s.moved) return turnOver()
    if (reduced) return Math.hypot(s.vx, s.vy) > 200 ? turnOver() : undefined
    if (e.timeStamp - s.t > 90) s.vx = s.vy = 0
    if (s.vy < -420 && -s.vy > Math.abs(s.vx)) return toss(-s.vy * 0.8)
    if (Math.abs(s.vx) > 260) {
      s.free = true
      s.dyaw = clamp((s.vx / size) * 3.2, -46, 46)
    } else s.goal = Math.round(s.yaw / PI)
    wake()
  }

  const initials = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  const disc: CSSProperties = { position: 'absolute', inset: 0, borderRadius: '50%', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }
  const rim = `conic-gradient(from 210deg,#fff8,#0003 18%,#fff6 34%,#0004 52%,#fff9 70%,#0003 86%,#fff8),${metal}`
  const glint = (
    <div
      aria-hidden="true"
      style={{ ...disc, background: 'linear-gradient(115deg,#fff0 38%,#ffffffb0 50%,#fff0 62%)', backgroundSize: '300% 100%', backgroundPosition: 'var(--glint,0%) 0', mixBlendMode: 'soft-light', pointerEvents: 'none' }}
    />
  )
  const layers = 9
  const thick = size * 0.075
  return (
    <div className={className} data-antic="" style={{ position: 'relative', width: size, height: size, perspective: size * 5, ...style }}>
      <div
        ref={shadow}
        aria-hidden="true"
        style={{ position: 'absolute', left: '8%', right: '8%', bottom: -size * 0.12, height: size * 0.12, borderRadius: '50%', opacity: 0.55, background: 'radial-gradient(closest-side,#000,#0000)' }}
      />
      <div
        ref={coin}
        role="button"
        tabIndex={enabled ? 0 : undefined}
        aria-label={`${name}${backText ? `, ${backText}` : ''}. Spin the coin`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onDragStart={(e) => e.preventDefault()}
        onKeyDown={(e: KeyboardEvent) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          if (reduced) turnOver()
          else toss(760)
        }}
        style={{ position: 'absolute', inset: 0, borderRadius: '50%', transformStyle: 'preserve-3d', cursor: 'grab', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
      >
        {/* the edge: a stack of discs, milled */}
        {Array.from({ length: layers }, (_, i) => (
          <div
            key={i}
            aria-hidden="true"
            style={{
              ...disc,
              backfaceVisibility: 'visible',
              WebkitBackfaceVisibility: 'visible',
              transform: `translateZ(${((i / (layers - 1) - 0.5) * thick).toFixed(2)}px)`,
              background: `repeating-conic-gradient(#0005 0 1.6deg,#fff3 1.6deg 3.2deg),${metal}`,
            }}
          />
        ))}
        <div style={{ ...disc, transform: `translateZ(${thick / 2 + 0.6}px)`, background: rim, display: 'grid', placeItems: 'center' }}>
          <div style={{ width: '84%', height: '84%', borderRadius: '50%', overflow: 'hidden', display: 'grid', background: photo ? `center/cover url(${JSON.stringify(photo)})` : metal, boxShadow: `0 0 0 ${size * 0.014}px #0004,0 0 0 ${size * 0.03}px #fff5` }}>
            {children}
          </div>
          {glint}
        </div>
        <div style={{ ...disc, transform: `rotateY(180deg) translateZ(${thick / 2 + 0.6}px)`, background: rim, display: 'grid', placeItems: 'center' }}>
          <div
            style={{
              width: '84%',
              height: '84%',
              borderRadius: '50%',
              overflow: 'hidden',
              display: 'grid',
              placeContent: 'center',
              textAlign: 'center',
              color: '#3a2a06',
              background: `radial-gradient(circle at 35% 28%,#fff9,#fff0 55%,#0003),${metal}`,
              boxShadow: `inset 0 2px 6px #0006,0 0 0 ${size * 0.02}px #0003`,
              textShadow: '0 1px 0 #fff9,0 -1px 0 #0003',
            }}
          >
            {back ?? (
              <>
                <span style={{ font: `900 ${size * 0.32}px/1 Georgia,serif` }}>{initials}</span>
                <span style={{ font: `700 ${Math.max(9, size * 0.092)}px/1.5 system-ui,sans-serif`, letterSpacing: '.08em', textTransform: 'uppercase' }}>{backText}</span>
              </>
            )}
          </div>
          {glint}
        </div>
      </div>
    </div>
  )
}
