import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { rand, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface PraiseStickerSlapProps extends AnticProps {
  /** The message or card that gets the sticker. */
  children: ReactNode
  /** Is the sticker on? It is slapped on when this turns true and peeled off when it turns false. */
  stuck: boolean
  /** What the sticker says. Keep it to a word or two. Default "Nice!". */
  label?: ReactNode
  /** Who gave it. Shown on a small tag when the sticker is hovered. */
  giver?: string
  /** Which corner of the element it lands on. Default `'top-right'`. */
  corner?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  /** Sticker diameter in px. Default 64. */
  size?: number
  /** Sticker colour. Default a warm yellow. */
  color?: string
  /** Label colour. */
  ink?: string
  /** How hard the slap is: how far the sticker and the element give. Default `'medium'`. */
  intensity?: 'low' | 'medium' | 'high'
  className?: string
  style?: CSSProperties
}

const FORCE = { low: 0.5, medium: 1, high: 1.8 }
const fill: CSSProperties = { position: 'absolute', inset: 0, borderRadius: '50%' }

/**
 * Slaps a round sticker onto a teammate's message at a slight angle; the
 * message gives a little under the press. Hover the sticker and a corner
 * peels up to show who gave it. Click it to press it down again.
 */
export function PraiseStickerSlap({
  children,
  stuck,
  label = 'Nice!',
  giver,
  corner = 'top-right',
  size = 64,
  color = '#ffcc3d',
  ink = '#3b2600',
  intensity = 'medium',
  className,
  style,
  ...schedule
}: PraiseStickerSlapProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const [tilt, setTilt] = useState(-9)
  const [peek, setPeek] = useState(false)
  const body = useRef<HTMLDivElement | null>(null)
  const sticker = useRef<HTMLDivElement | null>(null)
  const ripple = useRef<HTMLDivElement | null>(null)
  const s = useRef({ was: null as boolean | null, anims: [] as Animation[] }).current

  const R = size / 2
  const dir = corner.endsWith('left') ? -1 : 1
  const top = corner.startsWith('top')
  const k = FORCE[intensity]
  /** Distance from the centre to the fold line: R is flat, less is peeled. */
  const p = peek && stuck ? R * 0.34 : R
  const ease = reduced ? 'none' : 'clip-path .22s ease-out,transform .22s ease-out,opacity .18s'

  const play = (el: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions) => {
    if (el) s.anims.push(el.animate(frames, options))
  }
  const stop = () => {
    for (const a of s.anims) a.cancel()
    s.anims.length = 0
  }

  /** The sticker comes down (`full`) or is just pressed again, and the element gives under it. */
  const slap = (t: number, full: boolean) => {
    stop()
    const at = (scale: number) => `rotate(${t}deg) scale(${scale})`
    play(
      sticker.current,
      full
        ? [
            { transform: `translate(${dir * 16}px,-28px) rotate(${t + dir * 26}deg) scale(${1.4 + 0.3 * k})`, opacity: 0, easing: 'cubic-bezier(.5,0,1,.6)' },
            { transform: at(1 - 0.1 * k), opacity: 1, offset: 0.5, easing: 'ease-out' },
            { transform: at(1 + 0.05 * k), opacity: 1, offset: 0.78 },
            { transform: at(1), opacity: 1 },
          ]
        : [
            { transform: at(1), easing: 'ease-in' },
            { transform: at(1 - 0.12 * k), offset: 0.3, easing: 'ease-out' },
            { transform: at(1 + 0.05 * k), offset: 0.7 },
            { transform: at(1) },
          ],
      { duration: full ? 440 : 300 },
    )
    const hit = full ? 220 : 90
    play(ripple.current, [{ transform: 'scale(.7)', opacity: 0.7 }, { transform: `scale(${1.3 + 0.3 * k})`, opacity: 0 }], {
      duration: 380,
      delay: hit,
      easing: 'ease-out',
    })
    play(
      body.current,
      [
        { transform: 'translateY(0) rotate(0deg)' },
        { transform: `translateY(${(top ? 1.5 : -1.5) * k}px) rotate(${dir * (top ? 0.35 : -0.35) * k}deg)`, offset: 0.25 },
        { transform: `translateY(0) rotate(${dir * (top ? -0.12 : 0.12) * k}deg)`, offset: 0.6 },
        { transform: 'translateY(0) rotate(0deg)' },
      ],
      { duration: 420, delay: hit, easing: 'ease-out' },
    )
  }

  useEffect(() => {
    if (!enabled) {
      s.was = null
      return
    }
    // only animate a change we watched happen, not a sticker that was already there
    if (s.was !== null && s.was !== stuck && !reduced) {
      if (stuck) {
        const t = rand(5, 14) * (Math.random() < 0.5 ? -1 : 1)
        setTilt(t)
        slap(t, true)
      } else {
        // it may be lifted while it is still coming down
        const now = sticker.current && getComputedStyle(sticker.current)
        const from = now ? { transform: now.transform, opacity: now.opacity } : {}
        stop()
        play(
          sticker.current,
          [
            from,
            { transform: `translate(${dir * 12}px,-18px) rotate(${tilt + dir * 30}deg) scale(1.15)`, opacity: 0 },
          ],
          { duration: 240, easing: 'ease-in' },
        )
      }
    }
    s.was = stuck
  }, [stuck, enabled])

  useEffect(() => stop, [])

  return (
    <div className={className} data-antic="" style={{ position: 'relative', ...style }}>
      <div ref={body}>{children}</div>
      {enabled && (
        <div
          role="img"
          aria-label={giver ? `Sticker from ${giver}` : 'Sticker'}
          aria-hidden={!stuck}
          onPointerEnter={(e) => e.pointerType !== 'touch' && setPeek(true)}
          onPointerLeave={(e) => e.pointerType !== 'touch' && setPeek(false)}
          onClick={(e) => {
            // pressed flat until the cursor comes back; on a touch screen a tap opens and closes the peel
            setPeek((e.nativeEvent as PointerEvent).pointerType === 'touch' && !peek)
            if (!reduced) slap(tilt, false)
          }}
          style={{
            position: 'absolute',
            [top ? 'top' : 'bottom']: -size * 0.3,
            [dir > 0 ? 'right' : 'left']: -size * 0.16,
            width: size,
            height: size,
            borderRadius: '50%',
            zIndex: 1,
            pointerEvents: stuck ? 'auto' : 'none',
          }}
        >
          <div ref={ripple} style={{ ...fill, border: `2px solid ${color}`, opacity: 0 }} />
          {giver && (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                padding: '3px 8px',
                borderRadius: 6,
                background: 'rgba(12,14,20,.92)',
                color: '#fff',
                font: '600 11px/1.3 system-ui,sans-serif',
                whiteSpace: 'nowrap',
                opacity: p < R ? 1 : 0,
                transform: `translate(-50%,-50%) translateY(${p < R ? (top ? R + 14 : -R - 14) : 0}px)`,
                transition: ease,
              }}
            >
              from {giver}
            </div>
          )}
          <div
            ref={sticker}
            style={{ ...fill, transform: `rotate(${tilt}deg)`, opacity: stuck ? 1 : 0, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.38))' }}
          >
            {/* turned 45 degrees, so the fold runs straight up and down in here */}
            <div style={{ ...fill, borderRadius: 0, transform: 'rotate(45deg)' }}>
              <div
                style={{
                  ...fill,
                  background: `radial-gradient(circle at 50% 12%,rgba(255,255,255,.4),transparent 55%),${color}`,
                  boxShadow: 'inset 0 0 0 3px rgba(255,255,255,.7)',
                  clipPath: `inset(0 ${R - p}px 0 0)`,
                  transition: ease,
                }}
              >
                <div
                  style={{
                    ...fill,
                    transform: 'rotate(-45deg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: size * 0.14,
                    boxSizing: 'border-box',
                    color: ink,
                    font: `800 ${Math.round(size * 0.22)}px/1.05 system-ui,sans-serif`,
                  }}
                >
                  {label}
                </div>
              </div>
              {/* the peeled corner: the cut-off piece mirrored across the fold, showing the pale back and shading the sticker under it */}
              <div style={{ ...fill, filter: 'drop-shadow(-2px 1px 2px rgba(0,0,0,.4))' }}>
                <div
                  style={{
                    ...fill,
                    background: `linear-gradient(90deg,#fff,color-mix(in srgb,${color} 45%,#ddd) ${R - p + 1}px)`,
                    transform: `translateX(${2 * p}px)`,
                    clipPath: `inset(0 ${R + p}px 0 0)`,
                    transition: ease,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
