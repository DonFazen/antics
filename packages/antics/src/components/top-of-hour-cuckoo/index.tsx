import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface TopOfHourCuckooProps extends AnticProps {
  /** The card whose top edge has the hatch. */
  children: ReactNode
  /** Open the hatch now, without waiting for the hour (for a demo button). */
  open?: boolean
  /** The hatch opened (on the hour, or it was knocked on) or shut (finished, Escape). */
  onOpenChange?: (open: boolean) => void
  /** Calls per appearance, 1 to 12. Default: the hour on a 12-hour clock. */
  strikes?: number
  /** Come out by itself at the top of every hour. Default true. */
  hourly?: boolean
  /** Where along the top edge the hatch sits, any CSS length. Default `'50%'`. */
  position?: string
  /** Hatch colour. Default a warm wood. */
  color?: string
  /** Bird colour. Default yellow. */
  birdColor?: string
  /** A feather was caught by clicking the bird; `feathers` is the running total. */
  onCatch?: (feathers: number) => void
  className?: string
  style?: CSSProperties
}

const BEAT = 0.9 // seconds per call
const CSS =
  '@keyframes antic-cuckoo-pop{0%,82%,to{transform:translateY(105%)}20%{transform:translateY(-3%)}30%,62%{transform:translateY(4%)}40%{transform:translateY(4%) rotate(-8deg)}51%{transform:translateY(4%) rotate(8deg)}}' +
  '@keyframes antic-cuckoo-say{0%,15%,80%,to{opacity:0;transform:translateY(5px)}28%,60%{opacity:1;transform:none}}' +
  '@keyframes antic-cuckoo-feather{0%{transform:none;opacity:1}25%{transform:translate(11px,16px) rotate(28deg)}50%{transform:translate(-8px,34px) rotate(-22deg);opacity:1}75%{transform:translate(8px,52px) rotate(20deg)}to{transform:translate(0,70px);opacity:0}}' +
  '@keyframes antic-cuckoo-fade{0%,to{opacity:0}15%,85%{opacity:1}}'
const FEATHER = 'M2 14C4 6 9 2 14 2c0 5-4 10-12 12zM2 14l7-7'

/**
 * A tiny hatch on the top edge of a card. At the top of the hour it swings
 * open and a cuckoo pops up once per hour struck. Click the bird while it is
 * out to catch a feather; knock on the closed hatch for a single call.
 */
export function TopOfHourCuckoo({
  children,
  open,
  onOpenChange,
  strikes,
  hourly = true,
  position = '50%',
  color = '#b9804d',
  birdColor = '#f6c64f',
  onCatch,
  className,
  style,
  ...schedule
}: TopOfHourCuckooProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const [n, setN] = useState(0) // calls in the current appearance; 0 means shut
  const [run, setRun] = useState(0)
  const [feathers, setFeathers] = useState(0)
  const [flying, setFlying] = useState<number[]>([])
  const live = useRef({ n, strikes, onOpenChange })
  live.current = { n, strikes, onOpenChange }

  const begin = () => {
    if (live.current.n) return false
    live.current.n = clamp(Math.round(live.current.strikes ?? (new Date().getHours() % 12 || 12)), 1, 12)
    setN(live.current.n)
    setRun((r) => r + 1)
    return true
  }
  const start = () => {
    if (begin()) live.current.onOpenChange?.(true)
  }
  const stop = () => {
    if (!live.current.n) return
    live.current.n = 0
    setN(0)
    live.current.onOpenChange?.(false)
  }

  useEffect(() => {
    if (open === undefined) return
    if (open) begin()
    else setN(0)
  }, [open])

  // The trigger: the top of every hour.
  useEffect(() => {
    if (!enabled || !hourly) return
    let id = 0
    const arm = () => {
      const d = new Date()
      id = window.setTimeout(
        () => {
          if (new Date().getMinutes() === 0) start()
          arm()
        },
        3600040 - (d.getMinutes() * 60 + d.getSeconds()) * 1000 - d.getMilliseconds(),
      )
    }
    arm()
    return () => clearTimeout(id)
  }, [enabled, hourly])

  useEffect(() => {
    if (!n) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stop()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [n])

  const tap = () => {
    if (!n) return start()
    const total = feathers + 1
    setFeathers(total)
    setFlying((f) => [...f.slice(-5), total])
    onCatch?.(total)
  }

  const flap = (right: boolean): CSSProperties => ({
    position: 'absolute',
    bottom: 0,
    [right ? 'right' : 'left']: 0,
    width: 21,
    height: 6,
    borderRadius: 2,
    background: color,
    boxShadow: 'inset 0 1px rgba(255,255,255,.45), inset 0 -1px rgba(0,0,0,.25)',
    transformOrigin: right ? '100% 100%' : '0 100%',
    transform: n ? `rotate(${right ? 100 : -100}deg)` : 'none',
    transition: reduced ? 'none' : 'transform .3s cubic-bezier(.3,1.6,.5,1)',
  })
  const timing = reduced ? 'antic-cuckoo-fade 2.4s both' : `${BEAT}s ease-in-out .25s ${n} both`

  return (
    <div className={className} style={{ position: 'relative', ...style }} data-antic="">
      {children}
      {enabled && (
        <button
          type="button"
          onClick={tap}
          aria-label={n ? 'Catch a feather from the cuckoo' : 'Knock on the cuckoo hatch'}
          style={{
            position: 'absolute',
            left: position,
            bottom: '100%',
            width: 44,
            height: n ? 46 : 14,
            marginLeft: -22,
            padding: 0,
            border: 0,
            background: 'none',
            color: 'inherit',
            cursor: 'pointer',
            overflow: 'visible',
            zIndex: 1,
          }}
        >
          <style>{CSS}</style>
          {n > 0 && (
            <span style={{ position: 'absolute', left: 6, bottom: 0, width: 32, height: 40, overflow: 'hidden' }}>
              <svg
                key={run}
                onAnimationEnd={stop}
                viewBox="0 0 32 34"
                width="32"
                height="34"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: 0,
                  transformOrigin: '50% 100%',
                  animation: reduced ? timing : 'antic-cuckoo-pop ' + timing,
                }}
              >
                <path d="M16 9q-3-5 0-7q-1 4 2 6" fill="none" stroke={birdColor} strokeWidth="2" strokeLinecap="round" />
                <ellipse cx="16" cy="21" rx="11" ry="13" fill={birdColor} />
                <ellipse cx="16" cy="27" rx="6" ry="6" fill="rgba(255,255,255,.4)" />
                <path d="M5.500 18q-4 5 0 10M26.500 18q4 5 0 10" fill="none" stroke="rgba(0,0,0,.28)" strokeWidth="1.500" strokeLinecap="round" />
                <circle cx="11.500" cy="16" r="1.700" fill="#1b1b22" />
                <circle cx="20.500" cy="16" r="1.700" fill="#1b1b22" />
                <path d="M12.500 19h7l-3.500 5z" fill="#f2683c" />
              </svg>
            </span>
          )}
          <span style={flap(false)} />
          <span style={flap(true)} />
          {n > 0 && (
            <span
              key={run}
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: '100%',
                bottom: 20,
                marginRight: 6,
                font: 'italic 600 11px/1 Georgia,serif',
                whiteSpace: 'nowrap',
                opacity: 0,
                animation: reduced ? timing : 'antic-cuckoo-say ' + timing,
              }}
            >
              {reduced ? `cuckoo ×${n}` : 'cuckoo!'}
            </span>
          )}
          {flying.map((id) => (
            <svg
              key={id}
              onAnimationEnd={() => setFlying((f) => f.filter((x) => x !== id))}
              viewBox="0 0 16 16"
              width="14"
              height="14"
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 15 + ((id % 3) - 1) * 9,
                bottom: 22,
                pointerEvents: 'none',
                animation: reduced ? 'antic-cuckoo-fade 1.4s both' : 'antic-cuckoo-feather 1.7s ease-in-out both',
              }}
            >
              <path d={FEATHER} fill={birdColor} stroke="rgba(0,0,0,.35)" strokeWidth="1" strokeLinejoin="round" />
            </svg>
          ))}
          {feathers > 0 && (
            <span
              style={{
                position: 'absolute',
                left: '100%',
                bottom: 1,
                marginLeft: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 3,
                font: '600 11px/1 ui-sans-serif,system-ui,sans-serif',
                whiteSpace: 'nowrap',
                opacity: 0.8,
              }}
            >
              <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">
                <path d={FEATHER} fill={birdColor} />
              </svg>
              ×{feathers}
            </span>
          )}
        </button>
      )}
    </div>
  )
}
