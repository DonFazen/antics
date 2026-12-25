import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { TAU, clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface AnniversaryTreeRingsProps extends AnticProps {
  /** Completed years, one ring each (up to 30 are drawn). A new ring is drawn in when this goes up. */
  years: number
  /** The year the account was opened, used to label the rings. Default: this year minus `years`. */
  since?: number
  /** Width and height in px. Default 96. */
  size?: number
  /** Wood colour. */
  wood?: string
  /** Ring line colour. */
  ring?: string
  /** Bark colour. */
  bark?: string
  /** Colour of a hovered ring and of a ring while it is being drawn. */
  highlight?: string
  className?: string
  style?: CSSProperties
}

const MAX_RINGS = 30
const POINTS = 48
const PATHS: string[] = []

/** A slightly lopsided unit circle. Every ring shares the lopsidedness, so they nest. */
const outline = (i: number) => {
  if (PATHS[i + 1]) return PATHS[i + 1]
  let d = ''
  for (let k = 0; k < POINTS; k++) {
    const a = (k / POINTS) * TAU - Math.PI / 2
    const r = 1 + 0.035 * Math.sin(2 * a + 1) + 0.022 * Math.sin(3 * a + 4) + (i < 0 ? 0 : 0.009 * Math.sin(5 * a + i * 1.7))
    d += `${k ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r).toFixed(3)}`
  }
  return (PATHS[i + 1] = d + 'Z')
}

/**
 * A "member since" badge drawn as a tree cross-section. Each anniversary the
 * trunk grows and a new ring is drawn around it. Hover a ring to see its year.
 */
export function AnniversaryTreeRings({
  years,
  since,
  size = 96,
  wood = '#dcae76',
  ring = '#7a4a21',
  bark = '#5a3a20',
  highlight = '#fff6d6',
  className,
  style,
  ...schedule
}: AnniversaryTreeRingsProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const svg = useRef<SVGSVGElement | null>(null)
  const [hover, setHover] = useState(-1)
  const total = Math.max(0, Math.floor(years) || 0)
  const n = Math.min(total, MAX_RINGS)
  const was = useRef(n)

  // In a 100-unit box: rings sit `gap` apart until the trunk fills the badge, then squeeze together.
  const gap = Math.min(4.2, 37 / Math.max(n, 1))
  const radius = (i: number) => 4 + (i + 1) * gap
  const trunk = radius(n - 1) + gap * 0.7
  const first = since ?? new Date().getFullYear() - total
  const lit = enabled && hover >= 0 && hover < n ? hover : -1
  const ease = enabled && !reduced ? 'transform .8s cubic-bezier(.3,1.5,.5,1),stroke-width .8s' : 'none'

  useEffect(() => {
    const from = was.current
    was.current = n
    if (!enabled || reduced || n <= from) return
    const rings = svg.current?.querySelectorAll('[data-ring]')
    for (let i = from; rings && i < n; i++) {
      rings[i]?.animate(
        [{ strokeDashoffset: 1, stroke: highlight, strokeOpacity: 1 }, { strokeDashoffset: 0, stroke: highlight, strokeOpacity: 1, offset: 0.65 }, { strokeDashoffset: 0 }],
        { duration: 1100, delay: (i - from) * 140, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'backwards' },
      )
    }
  }, [n])

  const point = (e: ReactPointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    const d = Math.hypot(((e.clientX - r.left) / r.width) * 100 - 50, ((e.clientY - r.top) / r.height) * 100 - 50)
    setHover(n && d <= trunk + 3 ? clamp(Math.round((d - 4) / gap) - 1, 0, n - 1) : -1)
  }

  const disc = (fill: string, r: number, opacity?: number) => (
    <path d={outline(-1)} fill={fill} opacity={opacity} style={{ transform: `scale(${r})`, transition: ease }} />
  )

  return (
    <span className={className} data-antic="" style={{ position: 'relative', display: 'inline-block', lineHeight: 0, ...style }}>
      <svg
        ref={svg}
        role="img"
        aria-label={`Member for ${total} year${total === 1 ? '' : 's'}`}
        width={size}
        height={size}
        viewBox="-50 -50 100 100"
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={() => setHover(-1)}
        style={{ display: 'block', overflow: 'visible' }}
      >
        {disc(bark, trunk + 2.6)}
        {disc(wood, trunk)}
        {disc(ring, trunk * 0.5, 0.13)}
        {Array.from({ length: n }, (_, i) => (
          <path
            key={i}
            data-ring=""
            d={outline(i)}
            pathLength={1}
            fill="none"
            stroke={i === lit ? highlight : ring}
            strokeOpacity={i === lit ? 1 : 0.45 + 0.3 * (i % 2)}
            strokeDasharray="1 1.1"
            strokeLinecap="round"
            style={{ transform: `scale(${radius(i)})`, strokeWidth: (i === lit ? 1.9 : 0.85) / radius(i), transition: ease }}
          />
        ))}
        <circle r={1.3} fill={ring} />
      </svg>
      {lit >= 0 && (
        <span
          style={{
            position: 'absolute',
            left: '50%',
            bottom: `${53 + trunk}%`,
            transform: 'translate(-50%,-4px)',
            padding: '3px 8px',
            borderRadius: 6,
            background: 'rgba(12,14,20,.92)',
            color: '#fff',
            font: '600 11px/1.3 system-ui,sans-serif',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          {first + lit + 1} · year {lit + 1}
        </span>
      )}
    </span>
  )
}
