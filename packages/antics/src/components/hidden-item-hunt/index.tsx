import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { prefersReducedMotion, useEnabled, type AnticProps } from '../../core'

export interface HiddenItemHuntProps extends AnticProps {
  /** The area to hide things in. Items tuck behind the top edges of its real elements. */
  children: ReactNode
  /** How many items to hide, 1 to 10. Default 5. Fewer are hidden if there are not enough places. */
  count?: number
  /** Selector for the elements an item may hide behind. Default: buttons, links, headings, images and `[data-hunt]`. */
  targets?: string
  /** Changes where things hide. The same seed and page give the same spots. Default 1. */
  seed?: number
  /** `false` puts the hunt away (items and counter). Leave undefined to start it straight away. When set, your app decides: update it in `onOpenChange`. */
  open?: boolean
  /** The hunt was put away from its counter chip or with Escape. */
  onOpenChange?: (open: boolean) => void
  /** An item was collected: its index, how many are found now, and the total. */
  onFound?: (index: number, found: number, total: number) => void
  /** The last item was collected. */
  onComplete?: () => void
  /** Counter chip text colour. */
  color?: string
  /** Counter chip background. */
  background?: string
  /** Remember found items in `localStorage` under this key. Default: in memory only. */
  storageKey?: string
  className?: string
  style?: CSSProperties
}

// Gem, star, heart, mushroom, coin: [fill, path, second fill, second path] on a 24 x 24 grid.
const KINDS = [
  ['#6fd3ff', 'M12 2 21 10 12 23 3 10Z', '#d4f3ff', 'M12 2 16 10 12 23 8 10Z'],
  ['#ffd23f', 'M12 2l3 7 7.5.6-5.7 5 1.8 7.4L12 18l-6.6 4 1.8-7.4-5.7-5L9 9Z', '#fff2b0', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'],
  ['#ff6b8b', 'M12 22C-2 12 5 1 12 7c7-6 14 5 0 15Z', '#ffc2d1', 'M8 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z'],
  ['#f5e9d8', 'M9 12h6v8a3 3 0 0 1-6 0Z', '#ff7a59', 'M2 13a10 10 0 0 1 20 0Z'],
  ['#f5b83d', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z', '#ffe08a', 'M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z'],
]
const CSS =
  '.antic-hh{all:unset;position:absolute;left:3px;top:0;width:20px;height:24px;padding-bottom:20px;cursor:pointer;pointer-events:auto;transform:translateY(15px);transition:transform .35s cubic-bezier(.3,1.5,.5,1)}' +
  '.antic-hh:focus-visible{transform:translateY(1px)!important;outline:2px solid #fff;outline-offset:-2px;border-radius:6px}' +
  '.antic-hh-w{transform-origin:50% 100%;animation:antic-hh-w .45s ease-in-out infinite}' +
  '@keyframes antic-hh-w{0%,to{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}' +
  '@keyframes antic-hh-in{0%{opacity:0;transform:translateY(-6px)}}' +
  '@keyframes antic-hh-pop{0%{transform:scale(0)}60%{transform:scale(1.6)}}' +
  '@media (prefers-reduced-motion:reduce){.antic-hh{transition:none}.antic-hh-w{animation:none}}'

const icon = (i: number, size: number) => {
  const k = KINDS[i % 5]
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block' }}>
      <path d={k[1]} fill={k[0]} stroke="rgba(15,25,45,.5)" />
      <path d={k[3]} fill={k[2]} stroke={i % 5 === 3 ? 'rgba(15,25,45,.5)' : undefined} />
    </svg>
  )
}

/**
 * Hides a handful of tiny objects behind the real elements of whatever you
 * wrap. Only a tip shows until the cursor comes near; then the item peeks out
 * and wiggles, and a click sends it flying into a "2 of 5" counter chip.
 */
export function HiddenItemHunt({
  children,
  count = 5,
  targets = 'button, a, h1, h2, h3, h4, img, [data-hunt]',
  seed = 1,
  open,
  onOpenChange,
  onFound,
  onComplete,
  color = '#e8ecf3',
  background = 'rgba(20,24,33,.96)',
  storageKey,
  className,
  style,
  ...schedule
}: HiddenItemHuntProps) {
  const enabled = useEnabled(schedule)
  const [own, setOn] = useState(true)
  const on = open ?? own // the app decides when it passes `open`
  const [round, setRound] = useState(0)
  const [spots, setSpots] = useState<{ x: number; y: number }[]>([])
  const [found, setFound] = useState<number[]>([])
  const [flying, setFlying] = useState<number[]>([])
  const hostRef = useRef<HTMLDivElement | null>(null)
  const slots = useRef<HTMLSpanElement | null>(null)
  const close = useRef<HTMLButtonElement | null>(null)
  const before = useRef<EventTarget | null>(null) // what had focus before our buttons took it
  const cb = useRef({ onOpenChange, onFound, onComplete })
  cb.current = { onOpenChange, onFound, onComplete }
  const live = enabled && on
  const n = Math.max(1, Math.min(10, Math.round(count)))
  const run = seed + round

  const toggle = (next: boolean) => {
    // our buttons are about to disappear: hand focus back first
    const a = document.activeElement
    if (!next && a?.closest('[data-hh]') && hostRef.current?.contains(a)) (before.current as HTMLElement | null)?.focus?.()
    setOn(next)
    cb.current.onOpenChange?.(next)
  }
  const save = (list: number[]) => {
    if (!storageKey) return
    try {
      localStorage.setItem(storageKey, JSON.stringify({ s: run, f: list }))
    } catch {
      /* storage blocked: keep it in memory */
    }
  }

  useEffect(() => {
    if (!storageKey) return
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}')
      if (saved.s === seed && Array.isArray(saved.f)) setFound(saved.f.filter((v: unknown) => typeof v === 'number'))
    } catch {
      /* ignore */
    }
  }, [storageKey, seed])

  // Choose the hiding places: a seeded shuffle of the real elements, one item on each top edge.
  useEffect(() => {
    const host = hostRef.current
    if (!host || !live) return
    const place = () => {
      const o = host.getBoundingClientRect()
      let a = Math.imul(run, 2654435761)
      const rnd = () => {
        a = (a + 0x6d2b79f5) | 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
      }
      const els = [...host.querySelectorAll(targets)].filter((el) => !el.closest('[data-hh]') && el.getBoundingClientRect().width >= 30)
      const next: { x: number; y: number }[] = []
      while (next.length < n && els.length) {
        const el = els.splice((rnd() * els.length) | 0, 1)[0]
        // a heading is as wide as its column: hide behind its words, not behind the empty space after them
        const words = document.createRange()
        words.selectNodeContents(el)
        const r = (/^H\d$/.test(el.tagName) ? words : el).getBoundingClientRect()
        next.push({ x: r.left - o.left + 14 + rnd() * (r.width - 28), y: r.top - o.top })
      }
      setSpots(next)
    }
    const ro = new ResizeObserver(place)
    ro.observe(host)
    return () => ro.disconnect()
  }, [live, run, n, targets])

  // Items rise as the pointer gets close. Styles are written directly: no renders, no frames.
  useEffect(() => {
    const host = hostRef.current
    if (!host || !live) return
    const onMove = (e: PointerEvent) => {
      const o = host.getBoundingClientRect()
      host.querySelectorAll<HTMLElement>('.antic-hh').forEach((b) => {
        const s = spots[+b.dataset.i!]
        if (!s) return
        const d = Math.hypot(e.clientX - o.left - s.x, e.clientY - o.top - s.y + 8)
        b.style.transform = d < 28 ? 'translateY(1px)' : d < 85 ? 'translateY(10px)' : ''
        b.firstElementChild?.classList.toggle('antic-hh-w', d >= 28 && d < 85)
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onMove, { passive: true })
    // the mouse left the window: everything ducks back down
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget && e.pointerType === 'mouse') host.querySelectorAll<HTMLElement>('.antic-hh').forEach((b) => (b.style.transform = ''))
    }
    window.addEventListener('pointerout', onOut)
    return () => {
      window.removeEventListener('pointerout', onOut)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
    }
  }, [live, spots])

  // Escape puts the hunt away, but only while the pointer or focus is inside the area.
  useEffect(() => {
    if (!live) return
    const onKey = (e: KeyboardEvent) => {
      const host = hostRef.current
      if (e.key === 'Escape' && host && (host.matches(':hover') || host.contains(document.activeElement))) toggle(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [live])

  const collect = (i: number, btn: HTMLButtonElement, viaKey: boolean) => {
    if (found.includes(i)) return
    const next = [...found, i]
    setFound(next)
    save(next)
    cb.current.onFound?.(i, next.length, spots.length)
    if (next.length === spots.length) cb.current.onComplete?.()
    const slot = slots.current?.children[i]
    if (viaKey) close.current?.focus()
    if (!slot || !btn.animate || prefersReducedMotion()) return
    // Out from behind its element, up, then across to its place in the chip.
    const a = btn.getBoundingClientRect()
    const b = slot.getBoundingClientRect()
    const ty = new DOMMatrix(getComputedStyle(btn).transform).m42
    const dx = b.left + b.width / 2 - a.left - a.width / 2
    const dy = b.top + b.height / 2 - a.top - a.height / 2 + ty
    btn.parentElement!.style.overflow = 'visible'
    setFlying((f) => [...f, i])
    btn.animate(
      [
        { transform: `translateY(${ty}px)` },
        { transform: `translate(${dx * 0.15}px,-22px) scale(1.4) rotate(-14deg)`, offset: 0.35 },
        { transform: `translate(${dx}px,${dy}px) scale(.6)` },
      ],
      { duration: 700, easing: 'ease-in-out' },
    ).onfinish = () => setFlying((f) => f.filter((v) => v !== i))
  }

  const total = spots.length
  const landed = found.filter((i) => i < total && !flying.includes(i)).length
  const done = total > 0 && landed === total
  const mini: CSSProperties = {
    font: 'inherit',
    color: 'inherit',
    padding: '4px 7px',
    border: '1px solid rgba(128,140,160,.4)',
    borderRadius: 999,
    background: 'transparent',
    cursor: 'pointer',
  }

  return (
    <div
      ref={hostRef}
      onFocus={(e) => {
        const from = e.relatedTarget
        if (e.target.closest('[data-hh]') && !from?.closest('[data-hh]')) before.current = from
      }}
      className={className}
      data-antic=""
      style={{ position: 'relative', ...style }}>
      {children}
      {live && total > 0 && (
        <>
          <style>{CSS}</style>
          {spots.map(
            (s, i) =>
              (!found.includes(i) || flying.includes(i)) && (
                // a little window whose bottom edge is the element's top edge: the item hides below it
                <div
                  key={run + ':' + i}
                  data-hh=""
                  style={{ position: 'absolute', left: s.x - 13, top: s.y - 26, width: 26, height: 26, overflow: 'hidden', pointerEvents: 'none', zIndex: 1 }}
                >
                  <button type="button" className="antic-hh" data-i={i} aria-label="Something is hiding here. Collect it." onClick={(e) => collect(i, e.currentTarget, !e.detail)}>
                    {icon(i, 20)}
                  </button>
                </div>
              ),
          )}
          <div
            data-hh=""
            style={{
              position: 'absolute',
              top: '100%',
              right: 0,
              marginTop: 8,
              zIndex: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '4px 5px 4px 10px',
              borderRadius: 999,
              border: '1px solid rgba(128,140,160,.35)',
              background,
              color,
              font: '600 12px/1 system-ui,sans-serif',
              whiteSpace: 'nowrap',
              animation: 'antic-hh-in .3s',
            }}
          >
            <span ref={slots} style={{ display: 'flex', gap: 3 }}>
              {spots.map((_, i) => (
                <span
                  key={i}
                  style={found.includes(i) && !flying.includes(i) ? { animation: 'antic-hh-pop .35s' } : { opacity: 0.3, filter: 'grayscale(1)' }}
                >
                  {icon(i, 14)}
                </span>
              ))}
            </span>
            <span aria-live="polite">{done ? 'All found!' : `${landed} of ${total}`}</span>
            {done && (
              <button
                type="button"
                style={mini}
                onClick={() => {
                  setFound([])
                  save([])
                  setRound(round + 1)
                  close.current?.focus() // this button is about to disappear
                }}
              >
                Hide again
              </button>
            )}
            <button ref={close} type="button" aria-label="Put the hunt away" style={mini} onClick={() => toggle(false)}>
              ×
            </button>
          </div>
        </>
      )}
    </div>
  )
}
