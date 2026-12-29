import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from 'react'
import { TAU, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface CrtScanlineModeProps extends AnticProps {
  /** The area that becomes the screen. It stays fully usable. */
  children: ReactNode
  /** Switch the mode on without the secret word (for a settings toggle or a demo button). When set, your app decides: update it in `onOpenChange`. */
  open?: boolean
  /** The mode switched itself (word typed, Escape, the OFF button). */
  onOpenChange?: (open: boolean) => void
  /** Secret word to type anywhere outside a text field. Typing it again switches off. Default `'crt'`. */
  word?: string
  /** Phosphor glow colour. Default a cool blue-white. */
  color?: string
  /** Height of one scanline pair in px. Default 3. */
  lineSize?: number
  /** How heavy the effect is, 0 to 1. Default 0.6. */
  strength?: number
  /** Corner radius of the glass, in px. Match the wrapped element. Default 12. */
  radius?: number
  /** Show the small DEGAUSS and OFF buttons in the corner. Default true. */
  controls?: boolean
  className?: string
  style?: CSSProperties
}

const OFF_MS = 700
const FILL: CSSProperties = { position: 'absolute', inset: 0, pointerEvents: 'none' }
// Power on: a bright line opens into the picture. Power off: the picture
// collapses to a line, then a dot, and the normal page fades back.
const CSS =
  '@keyframes antic-crt-on{0%{transform:scale(.4,.01)}35%{transform:scale(1,.01)}}' +
  '@keyframes antic-crt-off{40%{transform:scale(1,.01)}68%{transform:scale(.01);opacity:1}78%{transform:scale(.01);opacity:0}79%{transform:none;opacity:0}}' +
  '@keyframes antic-crt-flash{0%,30%{opacity:.85}}' +
  '@keyframes antic-crt-burn{40%{opacity:.9}68%{opacity:1}78%,to{opacity:0}}' +
  '@keyframes antic-crt-cut{0%,78%{opacity:1}79%,to{opacity:0}}' +
  '@keyframes antic-crt-in{0%{opacity:0}}' +
  '@keyframes antic-crt-out{to{opacity:0}}' +
  '@keyframes antic-crt-roll{0%{transform:translateY(-100%)}to{transform:translateY(340%)}}'

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

/**
 * Turns whatever you wrap into an old tube screen: scanlines, an aperture
 * mask, glass glare, colour fringing on text and a slow rolling band, with a
 * degauss button that wobbles the picture. Typing the secret word toggles it;
 * Escape powers it down to a line and a dot and the page comes back untouched.
 */
export function CrtScanlineMode({
  children,
  open,
  onOpenChange,
  word = 'crt',
  color = '#a8e6ff',
  lineSize = 3,
  strength = 0.6,
  radius = 12,
  controls = true,
  className,
  style,
  ...schedule
}: CrtScanlineModeProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const [own, setOn] = useState(false)
  const on = open ?? own // the app decides when it passes `open`
  const [shown, setShown] = useState(false) // glass stays mounted while powering down
  const host = useRef<HTMLDivElement | null>(null)
  const glass = useRef<HTMLDivElement | null>(null)
  const wobble = useRef<Animation | null>(null)
  const before = useRef<EventTarget | null>(null) // what had focus before our buttons took it
  const change = useRef(onOpenChange)
  change.current = onOpenChange
  const live = enabled && on
  const closing = shown && !live
  const s = strength

  const toggle = (next: boolean) => {
    setOn(next)
    change.current?.(next)
  }

  useEffect(() => {
    if (live) {
      setShown(true)
      return
    }
    wobble.current?.cancel()
    // Hand focus back if it is sitting on a button that is about to disappear.
    if (glass.current?.contains(document.activeElement)) (before.current as HTMLElement | null)?.focus?.()
    const id = setTimeout(() => setShown(false), reduced ? 220 : OFF_MS)
    return () => clearTimeout(id)
  }, [live, reduced])

  useEffect(() => () => wobble.current?.cancel(), [])

  // The secret: type the word anywhere outside a text field.
  useEffect(() => {
    if (!enabled) return
    let typed = ''
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (on) toggle(false)
        return
      }
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return
      typed = (typed + e.key.toLowerCase()).slice(-word.length)
      if (typed === word.toLowerCase()) {
        typed = ''
        toggle(!on)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled, on, word])

  /** The picture swims and settles, as if the tube were demagnetised. */
  const degauss = () => {
    const el = host.current
    if (!el?.animate) return
    wobble.current?.cancel()
    if (reduced) {
      wobble.current = el.animate([{ filter: 'hue-rotate(0deg)' }, { filter: 'hue-rotate(50deg)' }, { filter: 'hue-rotate(0deg)' }], 800)
      return
    }
    const frames: Keyframe[] = []
    for (let i = 0; i <= 30; i++) {
      const p = i / 30
      const a = (1 - p) ** 2
      const swing = Math.sin(p * TAU * 4) * a
      frames.push({
        transform: `translate(${(swing * 7).toFixed(2)}px,${(Math.sin(p * TAU * 8) * a * 2).toFixed(2)}px) skewX(${(swing * 5).toFixed(2)}deg) scale(${(1 + swing * 0.03).toFixed(3)})`,
        filter: `hue-rotate(${(Math.sin(p * Math.PI) * a * 240).toFixed(0)}deg) saturate(${(1 + a).toFixed(2)})`,
      })
    }
    wobble.current = el.animate(frames, 1300)
  }

  const keep = (e: FocusEvent) => {
    if (!glass.current?.contains(e.relatedTarget)) before.current = e.relatedTarget
  }
  const button: CSSProperties = {
    font: '700 9px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace',
    letterSpacing: 1,
    padding: '4px 6px',
    color,
    background: 'rgba(0,0,0,.6)',
    border: `1px solid ${color}`,
    borderRadius: 4,
    cursor: 'pointer',
  }

  return (
    <div
      ref={host}
      className={className}
      data-antic=""
      style={{
        position: 'relative',
        ...style,
        ...(live && {
          filter: 'contrast(1.08) saturate(1.25) brightness(1.06)',
          textShadow: `1px 0 rgba(255,50,90,${0.55 * s}), -1px 0 rgba(40,200,255,${0.55 * s}), 0 0 5px currentColor`,
        }),
        ...((live || shown) && !reduced && { animation: closing ? `antic-crt-off ${OFF_MS}ms ease-in-out` : 'antic-crt-on .5s ease-out' }),
      }}
    >
      {children}
      {(live || shown) && (
        <div
          ref={glass}
          style={{
            ...FILL,
            zIndex: 2,
            overflow: 'hidden',
            borderRadius: radius,
            textShadow: 'none',
            // tube vignette and a soft glare across the glass
            background: `radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,${0.6 * s}) 105%),linear-gradient(165deg,rgba(255,255,255,${0.1 * s}),transparent 28%)`,
            boxShadow: `inset 0 0 30px rgba(0,0,0,${0.7 * s})`,
            // the power-on line must be bright from its first frame, so only the reduced path fades in
            animation: closing
              ? reduced
                ? 'antic-crt-out .2s forwards'
                : `antic-crt-cut ${OFF_MS}ms forwards`
              : reduced
                ? 'antic-crt-in .25s'
                : undefined,
          }}
        >
          <style>{CSS}</style>
          {/* scanlines and a faint red-green-blue aperture mask */}
          <div
            aria-hidden="true"
            style={{
              ...FILL,
              background: `repeating-linear-gradient(rgba(0,0,0,${0.5 * s}) 0 ${lineSize / 2}px,rgba(255,255,255,${0.07 * s}) ${lineSize / 2}px ${lineSize}px),repeating-linear-gradient(90deg,rgba(255,0,0,${0.1 * s}) 0 1px,rgba(0,255,0,${0.06 * s}) 1px 2px,rgba(0,0,255,${0.1 * s}) 2px 3px)`,
            }}
          />
          {/* phosphor glow, so the screen looks lit on a dark page */}
          <div
            aria-hidden="true"
            style={{ ...FILL, background: `radial-gradient(ellipse at center,${color},transparent 72%)`, opacity: 0.14 * s, mixBlendMode: 'screen' }}
          />
          {/* one soft band rolling slowly down the tube */}
          {!reduced && (
            <div
              aria-hidden="true"
              style={{
                ...FILL,
                bottom: 'auto',
                height: '30%',
                background: `linear-gradient(transparent,${color},transparent)`,
                opacity: 0.1 * s,
                animation: 'antic-crt-roll 7s linear infinite',
              }}
            />
          )}
          {/* the bright line and dot of the tube powering on and off */}
          {!reduced && (
            <div
              aria-hidden="true"
              style={{ ...FILL, background: color, opacity: 0, animation: closing ? `antic-crt-burn ${OFF_MS}ms ease-in-out` : 'antic-crt-flash .5s ease-out' }}
            />
          )}
          {controls && !closing && (
            <div onMouseDown={(e) => e.preventDefault()} style={{ position: 'absolute', right: 8, bottom: 8, display: 'flex', gap: 6, pointerEvents: 'auto' }}>
              <button type="button" onClick={degauss} onFocus={keep} style={button} aria-label="Degauss the screen">
                DEGAUSS
              </button>
              <button type="button" onClick={() => toggle(false)} onFocus={keep} style={button} aria-label="Turn the retro screen off">
                OFF
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
