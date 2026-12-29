import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface MirrorWorldModeProps extends AnticProps {
  /** The area that flips. Clicks still land on the right controls. */
  children: ReactNode
  /** Step through the mirror without typing (for a settings toggle or a demo button). When set, your app decides: update it in `onOpenChange`. */
  open?: boolean
  /** The mirror switched itself (word typed, Escape). */
  onOpenChange?: (open: boolean) => void
  /** Your app's name. Typing it backwards, outside any text field, toggles the mirror. Default `'mirror'`. */
  name?: string
  /** What the looking glass turns the right way round. Outermost match under the pointer wins. */
  selector?: string
  /** Show the looking-glass ring that follows the pointer. Default true. */
  lens?: boolean
  /** Colour of the looking glass. Default a pale silver-blue. */
  color?: string
  className?: string
  style?: CSSProperties
}

type Piece = HTMLElement | SVGElement

const PROPS = ['transform', 'transition', 'display']
const FLIP = 'perspective(900px) rotateY('

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

/**
 * Type the app's name backwards and the wrapped area swings round like a door
 * and stays mirrored, left to right. The pointer carries a looking glass that
 * turns whatever it hovers (or whatever has focus) the right way round again.
 * Escape, or the backwards name once more, steps back through.
 */
export function MirrorWorldMode({
  children,
  open,
  onOpenChange,
  name = 'mirror',
  selector = 'a, button, input, select, textarea, label, img, svg, h1, h2, h3, h4, h5, p, li, td, th, [data-mirror]',
  lens = true,
  color = '#cfe3ff',
  className,
  style,
  ...schedule
}: MirrorWorldModeProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const [own, setOn] = useState(false)
  const on = open ?? own // the app decides when it passes `open`
  const host = useRef<HTMLDivElement | null>(null)
  const glass = useRef<HTMLDivElement | null>(null)
  const flip = useRef<Animation | null>(null)
  const was = useRef(false)
  const change = useRef(onOpenChange)
  change.current = onOpenChange
  const live = enabled && on

  const toggle = (next: boolean) => {
    setOn(next)
    change.current?.(next)
  }

  // The secret: the name, typed backwards. Escape steps back.
  useEffect(() => {
    if (!enabled) return
    const word = [...name.toLowerCase()].reverse().join('')
    let typed = ''
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (on) toggle(false)
        return
      }
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return
      typed = (typed + e.key.toLowerCase()).slice(-word.length)
      if (typed === word) {
        typed = ''
        toggle(!on)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled, on, name])

  // Swing round like a door. The resting style is a plain scaleX(-1), which is where the swing ends.
  useEffect(() => {
    const el = host.current
    if (!el || was.current === live) return
    was.current = live
    if (!el.animate) return
    const a = flip.current
    if (a && a.playState === 'running' && !reduced) return a.reverse() // interrupted: swing back from where it is
    a?.cancel()
    flip.current = el.animate(
      reduced
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ transform: `${FLIP}${live ? 0 : 180}deg)` }, { transform: `${FLIP}${live ? 180 : 0}deg)` }],
      { duration: reduced ? 300 : 700, easing: reduced ? 'ease-out' : 'cubic-bezier(.6,0,.3,1)' },
    )
  }, [live, reduced])

  useEffect(() => () => flip.current?.cancel(), [])

  // The looking glass: whatever is hovered or focused reads the right way round.
  useEffect(() => {
    const el = host.current
    if (!el || !live) return
    let cur: Piece | null = null
    let saved: string[] = []
    let box = [0, 0, 0, 0] // where the turned piece sits, measured from the area's top left
    const pick = (target: EventTarget | null) => {
      let next: Piece | null = null
      for (let n = target instanceof Element ? target : null; n && n !== el; n = n.parentElement) {
        if (n.matches(selector) && 'style' in n) next = n as Piece
      }
      if (next === cur) return
      if (cur) {
        const st = cur.style
        PROPS.forEach((p, i) => (saved[i] ? st.setProperty(p, saved[i]) : st.removeProperty(p)))
        if (!cur.getAttribute('style')) cur.removeAttribute('style')
      }
      cur = next
      if (!next) return
      const o = el.getBoundingClientRect()
      const b = next.getBoundingClientRect()
      box = [b.left - o.left, b.top - o.top, b.right - o.left, b.bottom - o.top]
      const st = next.style
      saved = PROPS.map((p) => st.getPropertyValue(p))
      // transforms do not apply to inline boxes
      const inline = getComputedStyle(next).display === 'inline'
      if (inline && next.getClientRects().length > 1) {
        // a link that wraps over two lines would reflow: leave it mirrored
        cur = null
        return
      }
      if (inline) st.display = 'inline-block'
      st.transition = reduced ? 'none' : 'transform .22s ease-out'
      st.transform = 'scaleX(-1)'
    }
    // keyboard focus keeps its element readable when the pointer is elsewhere
    const rest = () => pick(el.querySelector(':focus-visible'))
    const onMove = (e: PointerEvent) => {
      const g = glass.current
      const r = el.getBoundingClientRect()
      if (g) {
        g.style.opacity = '1'
        // the area is mirrored, so its own x axis runs right to left
        g.style.transform = `translate(${(r.right - e.clientX).toFixed(1)}px,${(e.clientY - r.top).toFixed(1)}px)`
      }
      // half-way through its turn a piece is only a sliver wide: go by the space it fills, not by what is hit
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      if (cur && x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3]) return
      pick(e.target)
    }
    const onLeave = () => {
      if (glass.current) glass.current.style.opacity = '0'
      rest()
    }
    const onFocus = (e: FocusEvent) => pick(e.target)
    const onBlur = () => pick(null)
    rest()
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerdown', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave)
    el.addEventListener('focusin', onFocus)
    el.addEventListener('focusout', onBlur)
    return () => {
      pick(null)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onMove)
      el.removeEventListener('pointerleave', onLeave)
      el.removeEventListener('focusin', onFocus)
      el.removeEventListener('focusout', onBlur)
    }
  }, [live, selector, reduced])

  return (
    <div ref={host} className={className} style={{ position: 'relative', ...style, ...(live && { transform: 'scaleX(-1)' }) }} data-antic="">
      {children}
      {live && lens && (
        <div
          ref={glass}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 56,
            height: 56,
            margin: -28,
            boxSizing: 'border-box',
            borderRadius: '50%',
            border: `2px solid ${color}`,
            background: 'rgba(255,255,255,.07)',
            boxShadow: `0 0 12px ${color}, inset 0 0 10px rgba(255,255,255,.15)`,
            pointerEvents: 'none',
            opacity: 0,
            transition: 'opacity .2s',
            zIndex: 3,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 44,
              top: 43,
              width: 18,
              height: 5,
              borderRadius: 3,
              background: color,
              transformOrigin: '0 50%',
              transform: 'rotate(45deg)',
            }}
          />
        </div>
      )}
    </div>
  )
}
