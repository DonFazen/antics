import { Children, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { clamp, lerp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface ShakeDevelopPhotoProps extends AnticProps {
  /** One picture, or several to take one after another. */
  children: ReactNode
  /** Handwriting under the picture: one line, or one per picture. */
  caption?: string | string[]
  /** Width of the photo, in px. Default 220. */
  width?: number
  /** Seconds to develop if you leave it alone. Default 16. */
  seconds?: number
  /** How much shaking helps. Default 1. */
  shakeBoost?: number
  /** Colour of the card. */
  frameColor?: string
  /** Colour of the undeveloped film. */
  filmColor?: string
  /** Colour of the handwriting. */
  inkColor?: string
  /** Called once a photo has fully developed. */
  onDeveloped?: (index: number) => void
  className?: string
  style?: CSSProperties
}

/**
 * An instant photo, still blank. It develops slowly by itself; grab it and
 * shake it and the picture comes up in seconds. Tap a finished one to toss it
 * aside and take the next. Assistive tech can read the picture from the start.
 */
export function ShakeDevelopPhoto({
  children,
  caption = '',
  width = 220,
  seconds = 16,
  shakeBoost = 1,
  frameColor = '#f7f4ec',
  filmColor = '#20302f',
  inkColor = '#39405a',
  onDeveloped,
  className,
  style,
  ...schedule
}: ShakeDevelopPhotoProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const shots = Children.toArray(children)
  const [shot, setShot] = useState(0)
  const [ready, setReady] = useState(false)
  const card = useRef<HTMLDivElement | null>(null)
  const pic = useRef<HTMLDivElement | null>(null)
  const film = useRef<HTMLDivElement | null>(null)
  const props = useRef({ seconds, shakeBoost, onDeveloped })
  props.current = { seconds, shakeBoost, onDeveloped }
  const s = useRef({ x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, held: false, sx: 0, sy: 0, tx: 0, ty: 0, moved: false, dev: 0, raf: 0, timer: 0, last: 0, shake: 0 }).current

  const look = () => {
    const k = s.dev
    // shadows come first, colour last
    const tone = clamp(k * 1.5, 0, 1)
    const hue = clamp((k - 0.35) / 0.65, 0, 1)
    if (pic.current) {
      pic.current.style.filter = k >= 1 ? '' : `sepia(${(1 - hue).toFixed(3)}) saturate(${lerp(0.5, 1, hue).toFixed(3)}) contrast(${lerp(0.35, 1, tone).toFixed(3)}) brightness(${lerp(0.55, 1, tone).toFixed(3)}) blur(${((1 - tone) * 2.5).toFixed(2)}px)`
    }
    if (film.current) {
      // the chemistry clears from the middle outwards
      film.current.style.opacity = (clamp(1 - k, 0, 1) ** 0.7).toFixed(3)
      const r = k * 130
      const mask = `radial-gradient(ellipse at 46% 54%,#0000 ${(r - 45).toFixed(1)}%,#000 ${(r + 12).toFixed(1)}%)`
      film.current.style.maskImage = film.current.style.webkitMaskImage = k > 0.12 ? mask : ''
    }
  }

  const step = (now: number) => {
    const real = clamp((now - s.last) / 1000, 0.001, 0.25)
    const dt = Math.min(real, 0.04)
    s.last = now
    const stiff = s.held ? 420 : 130
    const damp = s.held ? 26 : 13
    const { vx, vy } = s
    s.vx += ((s.held ? s.tx : 0) - s.x) * stiff * dt - s.vx * damp * dt
    s.vy += ((s.held ? s.ty : 0) - s.y) * stiff * dt - s.vy * damp * dt
    s.va += (clamp(s.vx * 0.016, -26, 26) - s.a) * 150 * dt - s.va * 13 * dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.a += s.va * dt
    if (reduced) s.x = s.y = s.a = s.vx = s.vy = s.va = 0
    // changes of direction count, so shaking beats dragging
    s.shake = Math.hypot(s.vx - vx, s.vy - vy)
    if (s.dev < 1) {
      s.dev = Math.min(1, s.dev + real / props.current.seconds + (s.held ? s.shake * 0.000055 * props.current.shakeBoost : 0))
      look()
      if (s.dev >= 1) {
        setReady(true)
        props.current.onDeveloped?.(shot % shots.length)
        if (!reduced) card.current?.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 380, easing: 'ease-out' })
      }
    }
    if (card.current) card.current.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) rotate(${(s.a - 2).toFixed(2)}deg)`
    const moving = Math.hypot(s.vx, s.vy) > 1 || Math.hypot(s.x, s.y) > 0.3 || Math.abs(s.va) > 0.1
    s.raf = s.held || moving ? requestAnimationFrame(loop) : 0
    // left alone it only needs a look ten times a second
    if (!s.raf && s.dev < 1) s.timer = window.setTimeout(() => loop(performance.now()), 100)
  }
  const stepRef = useRef(step)
  stepRef.current = step
  const loop = (t: number) => stepRef.current(t)
  const wake = () => {
    if (s.raf) return
    clearTimeout(s.timer)
    s.last = performance.now()
    s.raf = requestAnimationFrame(loop)
  }

  useEffect(() => {
    if (!enabled) return
    s.dev = 0
    setReady(false)
    look()
    wake()
    // slides out of the camera, wet and blank
    const intro = reduced ? undefined : card.current?.animate([{ translate: '0 -70px', opacity: 0, clipPath: 'inset(60% -20px -40px)' }, { translate: '0 0', opacity: 1, clipPath: 'inset(-20px -20px -40px)' }], { duration: 620, easing: 'cubic-bezier(.3,.8,.4,1)' })
    return () => {
      cancelAnimationFrame(s.raf)
      clearTimeout(s.timer)
      s.raf = 0
      s.held = false
      s.dev = 1
      look()
      intro?.cancel()
    }
  }, [enabled, shot, reduced])

  const next = () => {
    const el = card.current
    const go = () => setShot((n) => n + 1)
    if (!el || reduced) return go()
    el.animate([{ translate: '0 0', rotate: '0deg' }, { translate: '260px -60px', rotate: '38deg', opacity: 0 }], { duration: 380, easing: 'ease-in' }).finished.then(go, () => {})
  }
  /** Enter gives it a good shake. */
  const jolt = () => {
    if (ready) return next()
    s.dev = Math.min(0.999, s.dev + 0.2)
    if (!reduced) s.vx += 900 * (Math.random() < 0.5 ? -1 : 1)
    wake()
  }

  const down = (e: PointerEvent) => {
    if (e.button || !enabled) return
    e.currentTarget.setPointerCapture(e.pointerId)
    s.held = true
    s.moved = false
    s.sx = e.clientX - s.x
    s.sy = e.clientY - s.y
    s.tx = s.x
    s.ty = s.y
    wake()
  }
  const move = (e: PointerEvent) => {
    if (!s.held) return
    s.tx = e.clientX - s.sx
    s.ty = e.clientY - s.sy
    if (Math.hypot(s.tx - s.x, s.ty - s.y) > 6) s.moved = true
    if (reduced) {
      // nothing moves, but shaking still develops it
      s.dev = Math.min(0.999, s.dev + (Math.abs(e.movementX) + Math.abs(e.movementY)) * 0.0004 * shakeBoost)
    }
  }
  const up = (e: PointerEvent) => {
    if (!s.held) return
    s.held = false
    if (ready && !s.moved && e.type === 'pointerup') next()
    wake()
  }

  const n = shot % (shots.length || 1)
  const words = typeof caption === 'string' ? caption : (caption[n % caption.length] ?? '')
  return (
    <div className={className} data-antic="" style={{ width, maxWidth: '100%', ...style }}>
      <div
        ref={card}
        role="button"
        tabIndex={enabled ? 0 : undefined}
        aria-label={ready ? 'Instant photo, developed. Press Enter for the next one' : 'Instant photo, developing. Press Enter to shake it'}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onDragStart={(e) => e.preventDefault()}
        onKeyDown={(e: KeyboardEvent) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          jolt()
        }}
        style={{
          padding: '7% 7% 0',
          background: `linear-gradient(160deg,#fff8,#fff0 40%,#00000014),${frameColor}`,
          borderRadius: 5,
          boxShadow: '0 1px 0 #fff9 inset,0 16px 34px #0008,0 2px 5px #0005',
          transform: 'rotate(-2deg)',
          cursor: 'grab',
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
      >
        <div style={{ position: 'relative', aspectRatio: '1', overflow: 'hidden', borderRadius: 2, background: filmColor }}>
          <div ref={pic} style={{ position: 'absolute', inset: 0, display: 'grid' }}>
            {shots[n]}
          </div>
          <div ref={film} aria-hidden="true" style={{ position: 'absolute', inset: 0, opacity: enabled ? 1 : 0, background: `linear-gradient(140deg,#ffffff1f,#0000 45%,#ffffff0d),${filmColor}` }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(118deg,#ffffff30,#ffffff12 28%,#0000 28.5%)', boxShadow: 'inset 0 1px 5px #0007' }} />
        </div>
        <div style={{ height: width * 0.23, display: 'grid', placeItems: 'center', color: inkColor, font: `600 ${Math.max(13, width * 0.082)}px "Bradley Hand","Segoe Print","Comic Sans MS",cursive` }}>
          {words}
        </div>
      </div>
    </div>
  )
}
