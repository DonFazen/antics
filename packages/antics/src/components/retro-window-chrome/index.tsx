import { Children, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface RetroWindowChromeProps extends AnticProps {
  /** Each child becomes a window. Its title comes from the first heading inside it. */
  children: ReactNode
  /** Switch it on without the secret word. When set, your app decides: update it in `onOpenChange`. */
  open?: boolean
  /** It switched itself (word typed, Escape, shut down). */
  onOpenChange?: (open: boolean) => void
  /** Secret word to type outside a text field. Default `'retro'`. */
  word?: string
  /** Colour of the desktop behind the windows. */
  desktopColor?: string
  /** Title bar of the window in front. */
  titleColor?: string
  /** Colour of the window frames and the taskbar. */
  chromeColor?: string
  /** Text of the button in the corner of the taskbar. */
  menuLabel?: string
  /** A dragged window leaves a trail, as if the computer had hung. Default true. */
  trails?: boolean
  className?: string
  style?: CSSProperties
}

interface Win {
  title: string
  x: number
  y: number
  w: number
  h: number
  z: number
  mode: 'open' | 'min' | 'max' | 'closed'
}

const BAR = 32
const HEAD = 24
const EDGE = 4
const font = '700 12px/1 Tahoma,"MS Sans Serif",Verdana,sans-serif'
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
const out = 'inset -1px -1px #0a0a0a,inset 1px 1px #fff,inset -2px -2px #808080,inset 2px 2px #ffffff90'
const inn = 'inset 1px 1px #0a0a0a,inset -1px -1px #fff,inset 2px 2px #808080'

/** The little pictures on the title bar buttons. */
const GLYPH = {
  min: 'M2 8h5v2H2z',
  max: 'M1 1h9v9H1zM2 3v6h7V3z',
  back: 'M3 1h7v6H8v3H1V4h2zM4 3v1h4v2h1V3zM2 6v3h5V6z',
  close: 'M1 2h2l2.5 2.5L8 2h2L6.5 5.5 10 9H8L5.5 6.5 3 9H1l3.5-3.5z',
}

/**
 * Every card you wrap turns into a window from an old computer, with its own
 * heading in the title bar. Drag, stack, minimise, maximise and close them;
 * the taskbar and the desktop icons bring them back. Shutting down puts the
 * page back exactly as it was.
 */
export function RetroWindowChrome({
  children,
  open,
  onOpenChange,
  word = 'retro',
  desktopColor = '#1d8080',
  titleColor = '#14148c',
  chromeColor = '#c3c6cb',
  menuLabel = 'Begin',
  trails = true,
  className,
  style,
  ...schedule
}: RetroWindowChromeProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const [own, setOn] = useState(false)
  const on = open ?? own // the app decides when it passes `open`
  const changed = useRef(onOpenChange)
  changed.current = onOpenChange
  const [wins, setWins] = useState<Win[]>([])
  const [height, setHeight] = useState(0)
  const [menu, setMenu] = useState(false)
  const host = useRef<HTMLDivElement | null>(null)
  const ghosts = useRef<HTMLDivElement | null>(null)
  const drag = useRef<{ i: number; dx: number; dy: number; lx: number; ly: number } | null>(null)
  const kids = Children.toArray(children)
  const live = enabled && on && wins.length === kids.length

  const toggle = (next: boolean) => {
    setOn(next)
    setMenu(false)
    changed.current?.(next)
  }
  useEffect(() => {
    if (!enabled) return
    let typed = ''
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return on ? toggle(false) : undefined
      if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return
      typed = (typed + e.key.toLowerCase()).slice(-word.length)
      if (word && typed === word.toLowerCase()) {
        typed = ''
        toggle(!on)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [enabled, on, word])

  // read the real layout just before the windows take over
  useLayoutEffect(() => {
    const el = host.current
    if (!enabled || !on || !el) return setWins([])
    const at = el.getBoundingClientRect()
    const range = document.createRange()
    setHeight(Math.max(at.height, 250))
    setWins(
      [...el.querySelectorAll(':scope > [data-win]')].map((slot, i) => {
        range.selectNodeContents(slot)
        const r = range.getBoundingClientRect()
        const w = Math.max(150, r.width + EDGE * 2)
        return {
          title: slot.querySelector('h1,h2,h3,h4,legend,[data-title]')?.textContent?.trim() || `Window ${i + 1}`,
          x: clamp(r.left - at.left - EDGE, 0, Math.max(0, at.width - w)),
          y: clamp(r.top - at.top - HEAD + i * 18, 0, Math.max(0, Math.max(at.height, 250) - BAR - r.height - HEAD - EDGE * 2)),
          w: Math.min(w, at.width),
          h: r.height + HEAD + EDGE * 2,
          z: i + 1,
          mode: 'open' as const,
        }
      }),
    )
  }, [enabled, on, kids.length])

  const top = Math.max(0, ...wins.map((w) => (w.mode === 'open' || w.mode === 'max' ? w.z : 0)))
  const change = (i: number, next: Partial<Win>) => setWins((all) => all.map((w, j) => (j === i ? { ...w, ...next } : w)))
  const front = (i: number) => wins[i].z < top && change(i, { z: top + 1 })

  /** A title bar flies between two places, the way they used to. */
  const zoom = (i: number, w: Win, away: boolean) => {
    const el = host.current
    if (!el || reduced) return
    const tab = el.querySelector(`[data-tab="${i}"]`)?.getBoundingClientRect()
    const at = el.getBoundingClientRect()
    const bar = document.createElement('div')
    bar.style.cssText = `position:absolute;left:0;top:0;height:${HEAD}px;z-index:9998;pointer-events:none;background:${titleColor}`
    el.append(bar)
    const big = w.mode === 'max' ? { x: 0, y: 0, w: el.offsetWidth } : w
    const frames = [
      { transform: `translate(${big.x}px,${big.y}px)`, width: `${big.w}px` },
      { transform: `translate(${tab ? tab.left - at.left : 60}px,${el.offsetHeight - BAR + 4}px)`, width: `${tab?.width ?? 100}px` },
    ]
    bar.animate(away ? frames : frames.reverse(), { duration: 230 }).finished.then(
      () => bar.remove(),
      () => bar.remove(),
    )
  }
  const show = (i: number) => {
    const w = wins[i]
    if (w.mode === 'min' || w.mode === 'closed') {
      zoom(i, w, false)
      change(i, { mode: 'open', z: top + 1 })
    } else if (w.z === top) {
      zoom(i, w, true)
      change(i, { mode: 'min' })
    } else front(i)
  }

  const down = (e: PointerEvent, i: number) => {
    if (e.button || (e.target as Element).closest('button') || wins[i].mode === 'max') return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { i, dx: e.clientX - wins[i].x, dy: e.clientY - wins[i].y, lx: wins[i].x, ly: wins[i].y }
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    const el = host.current
    if (!d || !el) return
    const w = wins[d.i]
    // the title bar always stays within reach
    const x = clamp(e.clientX - d.dx, 50 - w.w, el.offsetWidth - 50)
    const y = clamp(e.clientY - d.dy, 0, el.offsetHeight - BAR - HEAD)
    const trail = ghosts.current
    if (trails && !reduced && trail && Math.hypot(x - d.lx, y - d.ly) > 14) {
      const g = document.createElement('div')
      g.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w.w}px;height:${w.h}px;box-shadow:${out};background:linear-gradient(${titleColor},${titleColor}) ${EDGE}px ${EDGE}px/calc(100% - ${EDGE * 2}px) ${HEAD - 2}px no-repeat,${chromeColor}`
      trail.append(g)
      if (trail.childElementCount > 40) trail.firstElementChild?.remove()
      d.lx = x
      d.ly = y
    }
    change(d.i, { x, y })
  }
  const up = () => {
    if (!drag.current) return
    drag.current = null
    // the computer catches up
    const all = [...(ghosts.current?.children ?? [])] as HTMLElement[]
    all.forEach((g, n) => g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 60, delay: 250 + n * 14, fill: 'both' }).finished.then(() => g.remove(), () => {}))
  }

  const face: CSSProperties = { font, color: '#111', background: chromeColor, border: 0, borderRadius: 0, boxShadow: out, cursor: 'pointer', padding: 0 }
  const tool = (d: string, name: string, act: () => void) => (
    <button type="button" aria-label={name} onClick={act} style={{ ...face, width: 19, height: 17, flex: 'none', display: 'grid', placeItems: 'center' }}>
      <svg width="11" height="11" aria-hidden="true">
        <path d={d} fill="#111" fillRule="evenodd" />
      </svg>
    </button>
  )
  const icon = (size: number) => (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ flex: 'none' }}>
      <path fill="#fff" stroke="#111" d="M2.5 1.5h7l4 4v9h-11z" />
      <path stroke={titleColor} d="M5 7.5h6M5 9.5h6M5 11.5h4" />
    </svg>
  )

  return (
    <div
      ref={host}
      className={className}
      data-antic=""
      style={{ position: 'relative', ...style, ...(live && { height, boxSizing: 'border-box', overflow: 'hidden', isolation: 'isolate', background: desktopColor }) }}
    >
      {live && <div ref={ghosts} key="ghosts" aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: top, pointerEvents: 'none' }} />}
      {live && (
        <div key="icons" style={{ position: 'absolute', left: 10, top: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {wins.map(
            (w, i) =>
              w.mode === 'closed' && (
                <button key={i} type="button" onClick={() => show(i)} style={{ font, fontWeight: 400, color: '#fff', background: 'none', border: 0, padding: 4, width: 84, display: 'grid', justifyItems: 'center', gap: 6, cursor: 'pointer' }}>
                  {icon(34)}
                  <span style={{ overflowWrap: 'anywhere', lineHeight: 1.2 }}>{w.title}</span>
                </button>
              ),
          )}
        </div>
      )}
      {kids.map((kid, i) => {
        const w = live ? wins[i] : undefined
        const max = w?.mode === 'max'
        const lead = w && w.z === top
        return (
          <div
            key={i}
            data-win=""
            role={w ? 'group' : undefined}
            aria-label={w?.title}
            onPointerDownCapture={w ? () => front(i) : undefined}
            style={
              w
                ? {
                    position: 'absolute',
                    left: max ? 0 : w.x,
                    top: max ? 0 : w.y,
                    width: max ? '100%' : w.w,
                    height: max ? height - BAR : w.h,
                    zIndex: w.z,
                    boxSizing: 'border-box',
                    padding: EDGE,
                    background: chromeColor,
                    boxShadow: `${out},3px 3px 0 #0003`,
                    display: w.mode === 'min' || w.mode === 'closed' ? 'none' : 'flex',
                    flexDirection: 'column',
                  }
                : { display: 'contents' }
            }
          >
            {w && (
              <div
                onPointerDown={(e) => down(e, i)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
                onDoubleClick={() => change(i, { mode: max ? 'open' : 'max' })}
                style={{ flex: 'none', height: HEAD - 2, marginBottom: 2, display: 'flex', alignItems: 'center', gap: 5, padding: '0 3px 0 5px', color: '#fff', font, background: lead ? `linear-gradient(90deg,${titleColor},color-mix(in srgb,${titleColor},#58a6ff 65%))` : '#7d8086', cursor: 'move', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
              >
                {icon(14)}
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', lineHeight: 1.3 }}>{w.title}</span>
                {tool(GLYPH.min, 'Minimise', () => {
                  zoom(i, w, true)
                  change(i, { mode: 'min' })
                })}
                {tool(max ? GLYPH.back : GLYPH.max, max ? 'Restore' : 'Maximise', () => change(i, { mode: max ? 'open' : 'max', z: top + 1 }))}
                {tool(GLYPH.close, 'Close', () => change(i, { mode: 'closed' }))}
              </div>
            )}
            <div key="body" style={w ? { flex: 1, minHeight: 0, overflow: 'auto', display: 'grid', boxShadow: inn } : { display: 'contents' }}>
              {kid}
            </div>
          </div>
        )
      })}
      {live && (
        <div key="bar" style={{ ...face, cursor: 'default', position: 'absolute', left: 0, right: 0, bottom: 0, height: BAR, zIndex: 9999, display: 'flex', gap: 5, padding: '4px 5px', boxSizing: 'border-box' }}>
          <button type="button" aria-expanded={menu} onClick={() => setMenu(!menu)} style={{ ...face, boxShadow: menu ? inn : out, padding: '0 9px', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span aria-hidden="true" style={{ width: 13, height: 13, borderRadius: '50%', background: 'conic-gradient(#e5484d 0 33%,#f5b83d 0 66%,#3fa66b 0)' }} />
            {menuLabel}
          </button>
          {menu && (
            <button type="button" onClick={() => toggle(false)} style={{ ...face, position: 'absolute', left: 4, bottom: BAR - 2, padding: '14px 26px 14px 16px', borderLeft: `8px solid ${titleColor}` }}>
              Shut down
            </button>
          )}
          {wins.map(
            (w, i) =>
              w.mode !== 'closed' && (
                <button
                  key={i}
                  type="button"
                  data-tab={i}
                  onClick={() => show(i)}
                  style={{ ...face, flex: '0 1 130px', minWidth: 0, padding: '0 8px', textAlign: 'left', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', lineHeight: 1.3, boxShadow: w.z === top && w.mode !== 'min' ? inn : out, fontWeight: w.z === top && w.mode !== 'min' ? 700 : 400 }}
                >
                  {w.title}
                </button>
              ),
          )}
        </div>
      )}
    </div>
  )
}
