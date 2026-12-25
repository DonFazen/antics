import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { clamp, rand, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface FormStampApprovedProps extends AnticProps {
  /** The submitted form or card that gets stamped. */
  children: ReactNode
  /** Show the stamp. Turning it on thuds a fresh impression onto the card; turning it off clears the ink. Default `false`. */
  stamped?: boolean
  /** While stamped, changing this value clears the card and stamps it again. */
  trigger?: number | string
  /** The word on the stamp. Default `'APPROVED'`. */
  text?: string
  /** How hard it lands: a soft press, a thud with a small card shake, or a slam. Default `'medium'`. */
  intensity?: 'low' | 'medium' | 'high'
  /** Where the first impression lands, as fractions of the card `[x, y]`. Default `[0.7, 0.5]`. */
  at?: [number, number]
  /** Ink colour. */
  color?: string
  /** Letter size in px. Default 20. */
  size?: number
  className?: string
  style?: CSSProperties
}

interface Mark {
  id: number
  x: number
  y: number
  rot: number
  seed: number
  /** 0 is a freshly inked stamp, 2 is nearly dry. */
  ink: number
}

const MAX_MARKS = 3
const AT: [number, number] = [0.7, 0.5]
const DROP = { low: 1.5, medium: 2.2, high: 3 }
const SHAKE = { low: 0, medium: 2, high: 4 }
/** How much of the noise becomes bare patches, and how pale the ink is, as the stamp dries. */
const DRY = [-2.4, -3.15, -3.7]
const PALE = [1, 0.85, 0.7]
const CONTROLS = 'a,button,input,select,textarea,label,summary,[role=button],[contenteditable]'
let ids = 0

/**
 * A rubber stamp thuds onto a submitted form with a patchy ink impression
 * that is different every time. There is ink for two more: click an empty
 * part of the card to stamp it again, a little drier each time.
 */
export function FormStampApproved({
  children,
  stamped = false,
  trigger,
  text = 'APPROVED',
  intensity = 'medium',
  at = AT,
  color = '#f0505a',
  size = 20,
  className,
  style,
  ...schedule
}: FormStampApprovedProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const uid = useId().replace(/:/g, '')
  const host = useRef<HTMLDivElement | null>(null)
  const last = useRef<HTMLSpanElement | null>(null)
  const seen = useRef(trigger)
  const ready = useRef(false) // was enabled on the previous run
  const has = useRef(false)
  const thud = useRef(false)
  const shake = useRef<Animation | null>(null)
  /** Where the press started, to tell a click from a drag that selects text. */
  const from = useRef([0, 0])
  const [marks, setMarks] = useState<Mark[]>([])

  const mark = (x: number, y: number, ink: number, rot: number): Mark => ({
    id: ++ids,
    x,
    y,
    rot,
    seed: (Math.random() * 1000) | 0,
    ink,
  })

  useEffect(() => {
    const fresh = seen.current !== trigger
    seen.current = trigger
    const first = !ready.current
    ready.current = enabled
    if (!enabled || !stamped) {
      has.current = false
      shake.current?.cancel()
      setMarks((m) => (m.length ? [] : m))
      return
    }
    if (has.current && !fresh) return
    has.current = true
    // a card that is already stamped when it first shows up just has the ink on it
    thud.current = !first && !reduced
    setMarks([mark(clamp(at[0] + rand(-0.03, 0.03), 0.2, 0.8), clamp(at[1] + rand(-0.03, 0.03), 0.2, 0.8), 0, rand(-15, -5))])
  }, [enabled, stamped, trigger])

  const newest = marks[marks.length - 1]

  useEffect(() => {
    const el = last.current
    const card = host.current
    if (!el || !card || !newest || !thud.current) return
    thud.current = false
    const base = `translate(-50%,-50%) rotate(${newest.rot}deg) scale(`
    const opacity = PALE[newest.ink]
    // the stamp comes down fast, squashes into the paper and lifts
    el.animate(
      [
        { opacity: 0, transform: `${base}${DROP[intensity]})`, easing: 'cubic-bezier(.6,0,.9,.5)' },
        { opacity, transform: `${base}.93)`, offset: 0.6 },
        { opacity, transform: `${base}1)` },
      ],
      250,
    )
    const k = SHAKE[intensity] / (newest.ink ? 2 : 1)
    shake.current?.cancel()
    if (k)
      shake.current = card.animate(
        [
          { transform: 'none' },
          { transform: `translate(${k / 2}px,${k}px) rotate(${k * 0.12}deg)`, offset: 0.25 },
          { transform: `translate(${-k / 3}px,${-k / 2}px)`, offset: 0.6 },
          { transform: 'none' },
        ],
        { duration: 260, delay: 150, easing: 'ease-out' },
      )
  }, [newest?.id])

  /** While there is ink left, a click on a bare part of the card stamps it there. */
  const press = (e: MouseEvent<HTMLDivElement>) => {
    const n = marks.length
    if (!n || n >= MAX_MARKS || (e.target as Element).closest(CONTROLS)) return
    if (Math.hypot(e.clientX - from.current[0], e.clientY - from.current[1]) > 6) return
    const r = e.currentTarget.getBoundingClientRect()
    // land under the cursor, moved in only as far as it takes to keep the stamp on the card
    const put = (p: number, box: number, mark = 0) => clamp(p, Math.min(mark / 2, box / 2), Math.max(box - mark / 2, box / 2)) / box
    thud.current = !reduced
    setMarks([...marks, mark(put(e.clientX - r.left, r.width, last.current?.offsetWidth), put(e.clientY - r.top, r.height, last.current?.offsetHeight), n, rand(-18, 18))])
  }

  return (
    <div ref={host} className={className} data-antic="" onPointerDown={(e) => (from.current = [e.clientX, e.clientY])} onClick={press} style={{ position: 'relative', ...style }}>
      {children}
      {marks.map((m, i) => {
        const fid = `${uid}s${m.id}`
        return (
          <Fragment key={m.id}>
            {/* noise thresholded into bare patches: this is what makes each impression imperfect */}
            <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
              <filter id={fid} x="-5%" y="-10%" width="110%" height="120%" colorInterpolationFilters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency="0.04 0.07" numOctaves="4" seed={m.seed} result="n" />
                <feColorMatrix in="n" values={`0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 7 0 0 0 ${DRY[m.ink]}`} result="m" />
                <feComposite in="SourceGraphic" in2="m" operator="in" />
              </filter>
            </svg>
            <span
              ref={i === marks.length - 1 ? last : undefined}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: `${m.x * 100}%`,
                top: `${m.y * 100}%`,
                zIndex: 1,
                transform: `translate(-50%,-50%) rotate(${m.rot}deg)`,
                pointerEvents: 'none',
                userSelect: 'none',
                WebkitUserSelect: 'none',
                filter: `url(#${fid})`,
                opacity: PALE[m.ink],
                color,
                font: `800 ${size}px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`,
                whiteSpace: 'nowrap',
                border: '.07em solid',
                borderRadius: '.5em',
                padding: '.12em',
              }}
            >
              <span
                style={{
                  display: 'block',
                  border: '.16em solid',
                  borderRadius: '.34em',
                  padding: '.24em .4em .2em .54em',
                  letterSpacing: '.14em',
                }}
              >
                {text}
              </span>
            </span>
          </Fragment>
        )
      })}
    </div>
  )
}
