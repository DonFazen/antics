import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { TAU, useEnabled, type AnticProps } from '../../core'

export interface SafeDial403Props extends AnticProps {
  /** The forbidden message and the request-access or switch-account action. Always visible next to the dial. */
  children?: ReactNode
  /** Access was granted: the lamps turn green and the dial spins itself open. */
  granted?: boolean
  /** The slip that slides out once all three pins are set. It should say that access is a permissions matter. */
  note?: ReactNode
  /** Line shown until the pins are set. */
  hint?: string
  /** Text of the button on the slip that sets a new combination. */
  resetLabel?: string
  /** Dial diameter in px. Default 116. */
  size?: number
  /** Dial body colour. */
  color?: string
  /** Colour of ticks, numbers and unlit lamps. */
  ink?: string
  /** Colour of lit lamps, the signal bars and the pointer when it is on a pin. */
  accent?: string
  className?: string
  style?: CSSProperties
}

const STEP = TAU / 40
const NUMS = [0, 5, 10, 15, 20, 25, 30, 35]
const mod = (n: number) => ((n % 40) + 40) % 40

const CSS =
  '.antic-sd{display:flex;flex-wrap:wrap;align-items:center;align-content:center;gap:14px 18px}' +
  '.antic-sd-d{flex:none;border-radius:50%;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}' +
  '.antic-sd-d:active{cursor:grabbing}' +
  '.antic-sd-d:focus-visible{outline:2px solid var(--a);outline-offset:3px}' +
  '.antic-sd-d svg{display:block}' +
  '.antic-sd-k{transform-origin:50px 50px;transition:rotate .1s cubic-bezier(.3,1.7,.5,1)}' +
  '.antic-sd-p{animation:antic-sd-a .12s;transition:fill .15s}' +
  '.antic-sd-b{flex:1 1 120px;min-width:0;display:flex;flex-direction:column;gap:10px}' +
  '.antic-sd-m{display:flex;align-items:center;gap:7px;color:var(--i)}' +
  '.antic-sd-m i{width:10px;height:10px;border-radius:50%;box-shadow:inset 0 0 0 1.5px;opacity:.45;transition:.2s}' +
  '.antic-sd-m i.on{background:var(--a);box-shadow:0 0 8px var(--a);opacity:1}' +
  '.antic-sd-m span{display:flex;align-items:flex-end;gap:2px;margin-left:8px}' +
  '.antic-sd-m b{width:4px;border-radius:2px;background:currentColor;opacity:.22;transition:.1s}' +
  '.antic-sd-m b.on{background:var(--a);opacity:1}' +
  '.antic-sd-s{flex:1 0 100%;display:flex;flex-direction:column}' +
  '.antic-sd-h{font-size:.85em;opacity:.65}' +
  '.antic-sd-n{align-self:flex-start;padding:8px 11px;border-radius:3px;font-size:.85em;line-height:1.4;color:#2b2620;background:#f1e8d4;box-shadow:0 2px 6px rgba(0,0,0,.3);rotate:-.6deg;animation:antic-sd-n .45s cubic-bezier(.2,.9,.3,1)}' +
  '.antic-sd-n button{display:block;margin:6px 0 0;padding:0;border:0;background:none;font:inherit;font-weight:700;color:inherit;text-decoration:underline;cursor:pointer}' +
  '@keyframes antic-sd-a{50%{translate:0 -1.5px}}' +
  '@keyframes antic-sd-b{50%{translate:0 -1.5px}}' +
  '@keyframes antic-sd-n{from{opacity:0;translate:-18px 0;clip-path:inset(0 0 0 100%)}to{clip-path:inset(-9px)}}' +
  '@media (prefers-reduced-motion:reduce){.antic-sd-k,.antic-sd-m *{transition:none!important}.antic-sd-p,.antic-sd-n{animation:none!important}}'

/**
 * A combination dial for a forbidden page. Turn it by dragging or with the
 * arrow keys; it clicks from number to number. The signal bars rise as you
 * near a hidden number: stop on the peak and reverse to set a pin. Three pins
 * do not open anything, they slide out a slip saying access is a permissions
 * matter. The real request-access action sits beside the dial throughout.
 */
export function SafeDial403({
  children,
  granted = false,
  note = 'Nicely cracked, but the lock was never the problem. Access here is a permission, so ask the owner.',
  hint = 'Turn the dial. When the bars peak, turn back the other way.',
  resetLabel = 'Scramble the lock',
  size = 116,
  color = '#222938',
  ink = '#e8ecf3',
  accent = '#ffc857',
  className,
  style,
  ...schedule
}: SafeDial403Props) {
  const enabled = useEnabled(schedule)
  const dial = useRef<HTMLDivElement | null>(null)
  const [pos, setPos] = useState(0) // clicks turned clockwise since mount
  const [pins, setPins] = useState(0)
  const [combo, setCombo] = useState<number[] | null>(null)
  const s = useRef({ pos: 0, dir: 0, pins: 0, combo, drag: false, a: 0, acc: 0 }).current

  const value = mod(-pos) // the number under the pointer
  const far = combo && pins < 3 ? Math.abs(((value - combo[pins] + 60) % 40) - 20) : 6
  const bars = granted ? 0 : Math.max(0, 6 - far)
  const open = pins > 2 && !granted

  /** Three new numbers, each a good turn away from the one before. */
  const scramble = () => {
    let v = mod(-s.pos)
    s.combo = [0, 1, 2].map(() => (v = (v + 8 + ((Math.random() * 25) | 0)) % 40))
    s.pins = s.dir = 0
    setCombo(s.combo)
    setPins(0)
  }
  useEffect(scramble, [])

  // Granted: one slow full turn, like the bolt drawing back.
  useEffect(() => {
    if (granted) setPos((s.pos += 40))
  }, [granted])

  const step = (d: number) => {
    if (!enabled || granted) return
    // Reversing while resting on the hidden number sets the pin.
    if (s.combo && s.pins < 3 && s.dir === -d && mod(-s.pos) === s.combo[s.pins]) setPins(++s.pins)
    s.dir = d
    setPos((s.pos += d))
  }

  const angle = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2)
  }
  const down = (e: PointerEvent) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    s.drag = true
    s.a = angle(e)
    s.acc = 0
  }
  const move = (e: PointerEvent) => {
    if (!s.drag) return
    const a = angle(e)
    // Too close to the hub the angle flips about wildly, so wait for the hand to move out again.
    const r = e.currentTarget.getBoundingClientRect()
    if (Math.hypot(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) < r.width * 0.08) return
    let da = a - s.a
    if (da > Math.PI) da -= TAU
    if (da < -Math.PI) da += TAU
    s.a = a
    s.acc += da
    while (Math.abs(s.acc) >= STEP) {
      const d = Math.sign(s.acc)
      s.acc -= d * STEP
      step(d)
    }
  }
  const key = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!d) return
    e.preventDefault()
    step(d)
  }

  return (
    <div
      className={className ? `antic-sd ${className}` : 'antic-sd'}
      style={{ '--a': granted ? '#4ade80' : accent, '--i': ink, ...style } as CSSProperties}
      data-antic=""
    >
      <style>{CSS}</style>
      <div
        ref={dial}
        className="antic-sd-d"
        role="slider"
        tabIndex={0}
        aria-label="Safe dial. Arrow keys turn it."
        aria-valuemin={0}
        aria-valuemax={39}
        aria-valuenow={value}
        aria-valuetext={`${value}${bars > 5 ? ', on a pin: turn back' : bars ? `, signal ${bars} of 6` : ''}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => (s.drag = false)}
        onPointerCancel={() => (s.drag = false)}
        onKeyDown={key}
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
          <circle cx="50" cy="50" r="49" fill={color} stroke={ink} strokeOpacity=".2" />
          <g className="antic-sd-k" style={{ rotate: `${pos * 9}deg`, transition: granted ? 'rotate 1.3s ease-in-out' : undefined }}>
            <circle cx="50" cy="50" r="42" fill={ink} fillOpacity=".07" />
            <circle cx="50" cy="50" r="39" fill="none" stroke={ink} strokeOpacity=".5" strokeWidth="4" strokeDasharray=".8 5.326" strokeDashoffset=".4" />
            <circle cx="50" cy="50" r="38" fill="none" stroke={ink} strokeWidth="6" strokeDasharray="1.4 28.445" strokeDashoffset=".7" />
            {NUMS.map((n) => (
              <text key={n} x="50" y="29.5" textAnchor="middle" fontSize="8" fontWeight="700" fill={ink} transform={`rotate(${n * 9} 50 50)`}>
                {n}
              </text>
            ))}
            <circle cx="50" cy="50" r="15" fill={color} stroke={ink} strokeOpacity=".35" />
            <circle cx="50" cy="40.5" r="2" fill={ink} fillOpacity=".6" />
          </g>
          <path
            className="antic-sd-p"
            d="M50 9l-4.5-8h9z"
            style={{ fill: bars > 5 || granted ? 'var(--a)' : ink, animationName: pos & 1 ? 'antic-sd-b' : 'antic-sd-a' }}
          />
        </svg>
      </div>
      <div className="antic-sd-b">
        {children}
        {enabled && (
          <div className="antic-sd-m" aria-hidden="true">
            {[0, 1, 2].map((n) => (
              <i key={n} className={n < pins || granted ? 'on' : undefined} />
            ))}
            <span>
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <b key={n} className={n < bars ? 'on' : undefined} style={{ height: 5 + n * 2 }} />
              ))}
            </span>
          </div>
        )}
      </div>
      {enabled && !granted && (
        <div className="antic-sd-s" role="status">
          {open ? (
            <div className="antic-sd-n">
              {note}
              <button
                type="button"
                onClick={() => {
                  scramble()
                  dial.current?.focus()
                }}
              >
                {resetLabel}
              </button>
            </div>
          ) : (
            <div className="antic-sd-h">{pins ? `${pins} of 3 pins set. ` : ''}{hint}</div>
          )}
        </div>
      )}
    </div>
  )
}
