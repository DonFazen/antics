import { useEffect, useMemo, useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { TAU, prefersReducedMotion, useEnabled, type AnticProps } from '../../core'

export interface NoResultsSonarPingProps extends AnticProps {
  /** The search that found nothing. Shown at the centre of the scope. */
  query: string
  /** Near matches or suggestions you already have (up to 8). Nothing is fetched. */
  terms: readonly string[]
  /** Called with the term when a blip is pressed: run that search. */
  onPick?: (term: string) => void
  /** The "no results" message and the clear-search action. Shown under the scope the whole time. */
  children?: ReactNode
  /** Scope height in px. Default 190. */
  height?: number
  /** Line, blip and label colour. */
  color?: string
  /** Scope background. */
  background?: string
  className?: string
  style?: CSSProperties
}

const MAX = 8
const SWEEP = 1500 // ms for a ring to cross the scope
const REACH = 1.3 // how far a ring grows; 1 touches the edges

const CSS =
  '.antic-sp-s{position:relative;overflow:hidden;border-radius:14px;background:var(--b);color:var(--c);cursor:crosshair;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}' +
  '.antic-sp-g,.antic-sp-r{position:absolute;inset:0;pointer-events:none}' +
  '.antic-sp-g{opacity:.2;background:linear-gradient(var(--c),var(--c)) 50% 0/1px 100% no-repeat,linear-gradient(var(--c),var(--c)) 0 50%/100% 1px no-repeat,repeating-radial-gradient(ellipse closest-side at 50% 50%,transparent 0 calc(33.3% - 1px),var(--c) calc(33.3% - 1px) 33.3%)}' +
  '.antic-sp-r{border:2px solid;border-radius:50%;opacity:0}' +
  '.antic-sp-s button{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:6px;margin:0;padding:5px 10px 5px 7px;border:0;border-radius:99px;background:color-mix(in srgb,var(--c) 14%,var(--b));color:inherit;font:600 12px/1.2 system-ui,sans-serif;white-space:nowrap;cursor:pointer}' +
  '.antic-sp-s button:hover{background:color-mix(in srgb,var(--c) 30%,var(--b))}' +
  '.antic-sp-s button:focus-visible{outline:2px solid;outline-offset:2px}' +
  '.antic-sp-s button[data-term]{max-width:112px;box-sizing:border-box}' +
  '.antic-sp-s button span{overflow:hidden;text-overflow:ellipsis}' +
  '.antic-sp-s button i{flex:none;border-radius:50%;background:currentColor}' +
  '.antic-sp-s .antic-sp-o{left:50%;top:50%;padding:5px 10px;box-shadow:inset 0 0 0 1px}'

/** Edit distance between two words: how many letters you must change to get from one to the other. */
function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = keep
    }
  }
  return row[b.length]
}

/**
 * A sonar scope for a search with no results. Click it (or press the query at
 * its centre) to send out a ring; your near-match terms are blips that light
 * up as it passes, closer to the centre the closer they are to the query.
 * Pressing a blip searches for it.
 */
export function NoResultsSonarPing({
  query,
  terms,
  onPick,
  children,
  height = 190,
  color = '#5eead4',
  background = '#0b1517',
  className,
  style,
  ...schedule
}: NoResultsSonarPingProps) {
  const enabled = useEnabled(schedule)
  const scope = useRef<HTMLDivElement | null>(null)
  const turn = useRef(0)
  const list = terms.slice(0, MAX).join('\n')

  const blips = useMemo(() => {
    const words = list ? list.split('\n') : []
    const ds = words.map((term) => distance(query.toLowerCase(), term.toLowerCase()))
    const lo = Math.min(...ds)
    const hi = Math.max(...ds)
    return words.map((term, i) => {
      // 0 for the closest term, 1 for the farthest
      const far = hi > lo ? (ds[i] - lo) / (hi - lo) : 0.5
      // An even number of places round the scope keeps the top and bottom centre free.
      const a = ((i + 0.5) / (words.length + (words.length & 1))) * TAU - TAU / 4
      // Up and down the distance counts for less, so labels on one side never close up on each other.
      const x = Math.cos(a) * (0.5 + 0.3 * far)
      const y = Math.sin(a) * (0.6 + 0.1 * far)
      return { term, d: ds[i], r: Math.hypot(x, y), far, x: 50 + x * 50, y: 50 + y * 50 }
    })
  }, [query, list])

  /** One ring out from the centre; each blip flashes when the ring reaches it. */
  const ping = () => {
    const el = scope.current
    if (!el || !enabled || prefersReducedMotion()) return
    const kids = el.children
    kids[1 + (turn.current++ % 3)].animate(
      { transform: ['scale(0)', `scale(${REACH})`], opacity: [0.9, 0.5, 0] },
      { duration: SWEEP },
    )
    blips.forEach((b, i) => {
      const hit = { duration: 900, delay: (b.r / REACH) * SWEEP, easing: 'ease-out' }
      const blip = kids[5 + i]
      if (!blip) return
      blip.animate({ transform: ['translate(-50%,-50%) scale(1.22)', 'translate(-50%,-50%) scale(1)'], filter: ['brightness(1.6)', 'brightness(1)'] }, hit)
      blip.firstElementChild?.animate({ boxShadow: ['0 0 0 0 currentColor', '0 0 0 14px transparent'] }, hit)
    })
  }

  // One ping when it appears and whenever the search changes.
  useEffect(() => {
    const id = setTimeout(ping, 350)
    return () => clearTimeout(id)
  }, [enabled, blips])

  const click = (e: MouseEvent) => {
    if (!(e.target as Element).closest('[data-term]')) ping()
  }

  return (
    <div className={className} style={style} data-antic="">
      <style>{CSS}</style>
      <div ref={scope} className="antic-sp-s" style={{ height, '--c': color, '--b': background } as CSSProperties} onClick={click}>
        <div className="antic-sp-g" />
        <div className="antic-sp-r" />
        <div className="antic-sp-r" />
        <div className="antic-sp-r" />
        <button type="button" className="antic-sp-o" aria-label={`Ping for searches close to ${query}`}>
          “{query}”
        </button>
        {blips.map((b) => (
          <button
            key={b.term}
            type="button"
            data-term=""
            title={`${b.d} ${b.d === 1 ? 'letter' : 'letters'} from “${query}”`}
            aria-label={`Search for ${b.term}`}
            style={{
              // each label stays on its own half and inside the scope
              left: b.x < 50 ? `clamp(58px, ${b.x}%, calc(50% - 58px))` : `clamp(calc(50% + 58px), ${b.x}%, calc(100% - 58px))`,
              top: `${b.y}%`,
            }}
            onClick={() => onPick?.(b.term)}
          >
            <i style={{ width: 10 - 4 * b.far, height: 10 - 4 * b.far }} />
            <span>{b.term}</span>
          </button>
        ))}
      </div>
      {children}
    </div>
  )
}
