import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface PianoNavItem {
  label: string
  href?: string
  onClick?: (e: MouseEvent) => void
}

export interface PianoKeyNavbarProps extends AnticProps {
  /** The links. Each one is a white key, left to right. */
  items?: PianoNavItem[]
  /** Label of the current page. Its key is marked with a dot. */
  current?: string
  /** White keys in all. Keys without a link fill up the row where there is room. Default 10. */
  keys?: number
  /** Height of the keys, in px. Default 128. */
  height?: number
  /** Colour of the case. */
  caseColor?: string
  /** Colour of the felt along the top of the keys. */
  feltColor?: string
  /** Colours of the notes that fly up. */
  noteColors?: string[]
  /**
   * When keys sound. `'hover'` (default) plays as you sweep across, but only
   * after a first press, `'press'` only while pressing, `'off'` never.
   */
  sound?: 'hover' | 'press' | 'off'
  /** Loudness, 0 to 1. Default 0.35. */
  volume?: number
  /** Label for the navigation. Default `'Main'`. */
  label?: string
  className?: string
  style?: CSSProperties
}

const STEPS = [0, 2, 4, 5, 7, 9, 11]
/** Semitones above middle C of white key `i`, and whether a black key follows it. */
const semi = (i: number) => Math.floor(i / 7) * 12 + STEPS[i % 7]
const hasBlack = (i: number) => i % 7 !== 2 && i % 7 !== 6
const LINKS = [{ label: 'Home' }, { label: 'Lessons' }, { label: 'Studio' }, { label: 'Prices' }, { label: 'Contact' }]

/**
 * A navigation bar that is a piano. Every link is a white key: press one, or
 * hold and slide for a run, black keys included. Links work as normal, and a
 * slide never follows one by accident.
 */
export function PianoKeyNavbar({
  items = LINKS,
  current,
  keys = 10,
  height = 128,
  caseColor = '#1b1518',
  feltColor = '#b3243b',
  noteColors = ['#ff7a90', '#ffc857', '#5fd6a2', '#6cb8ff', '#c79bff'],
  sound = 'hover',
  volume = 0.35,
  label = 'Main',
  className,
  style,
  ...schedule
}: PianoKeyNavbarProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const bed = useRef<HTMLDivElement | null>(null)
  const air = useRef<HTMLDivElement | null>(null)
  const audio = useRef<AudioContext | null>(null)
  const [room, setRoom] = useState(0)
  const s = useRef({ key: null as HTMLElement | null, down: false, slid: false }).current
  const count = Math.max(items.length, room ? Math.min(keys, Math.floor(room / 50)) : items.length)

  useEffect(() => {
    const el = bed.current
    if (!el) return
    const ro = new ResizeObserver(() => el.offsetWidth && setRoom(el.offsetWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!enabled) return
    const up = () => {
      if (s.down) press(null)
      s.down = false
    }
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      press(null)
      audio.current?.close()
      audio.current = null
    }
  }, [enabled])

  /** A struck string: a few partials, the high ones dying first. */
  const play = (n: number) => {
    const ac = audio.current
    if (!ac || sound === 'off') return
    const now = ac.currentTime
    const f = 261.63 * 2 ** (n / 12)
    const out = ac.createGain()
    out.gain.value = volume * 0.5
    out.connect(ac.destination)
    ;[1, 0.45, 0.2, 0.1, 0.05].forEach((loud, i) => {
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      const len = 1.7 / (1 + i * 0.7)
      osc.frequency.value = f * (i + 1) * (1 + i * i * 0.0004)
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(loud, now + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + len)
      osc.connect(gain).connect(out)
      osc.start(now)
      osc.stop(now + len)
    })
  }

  const note = (key: HTMLElement, n: number) => {
    const layer = air.current
    if (!layer || reduced || layer.childElementCount > 24) return
    const at = layer.getBoundingClientRect()
    const r = key.getBoundingClientRect()
    const el = document.createElement('span')
    el.textContent = n % 3 ? '♪' : '♫'
    el.style.cssText = `position:absolute;left:${r.left - at.left + r.width / 2 - 9}px;top:${r.top - at.top - 6}px;font:700 26px/1 serif;color:${noteColors[n % noteColors.length] ?? '#fff'};text-shadow:0 2px 6px #0008`
    layer.append(el)
    const side = (n % 2 ? 1 : -1) * (10 + Math.random() * 22)
    el.animate(
      [
        { transform: 'translateY(16px) scale(.3)', opacity: 0 },
        { transform: `translate(${side * 0.5}px,-28px) rotate(${side / 3}deg) scale(1.1)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${side}px,-92px) rotate(${-side / 2}deg)`, opacity: 0 },
      ],
      { duration: 1200, easing: 'ease-out' },
    ).onfinish = () => el.remove()
  }

  /** Let the last key up and put this one down. */
  const press = (key: HTMLElement | null, loud = true) => {
    if (s.key === key) return
    if (s.key) s.key.style.transform = s.key.style.filter = ''
    s.key = key
    if (!key || !enabled) return
    const n = Number(key.dataset.note)
    const black = 'black' in key.dataset
    key.style.filter = 'brightness(.93)'
    if (!reduced) key.style.transform = black ? 'scaleY(.96) translateY(-1px)' : 'perspective(500px) rotateX(-5deg)'
    if (loud) {
      play(n)
      note(key, n)
    }
  }
  const under = (e: PointerEvent) => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-note]') ?? null
  const mine = (key: HTMLElement | null) => (key && bed.current?.contains(key) ? key : null)

  const down = (e: PointerEvent) => {
    if (e.button || !enabled) return
    if (sound !== 'off') {
      audio.current ??= new AudioContext()
      audio.current.resume()
    }
    // touch would otherwise keep every move on the first key
    ;(e.target as Element).releasePointerCapture?.(e.pointerId)
    s.down = true
    s.slid = false
    press(null)
    press(mine(under(e)))
  }
  const move = (e: PointerEvent) => {
    if (!enabled) return
    if (s.down) {
      const next = mine(under(e))
      if (next && next !== s.key) s.slid = true
      if (next) press(next)
    } else if (e.pointerType === 'mouse') press(mine(under(e)), sound === 'hover')
  }
  const onKey = (e: KeyboardEvent) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!dir) return
    const links = [...(bed.current?.querySelectorAll<HTMLElement>('a,button') ?? [])]
    const i = links.indexOf(document.activeElement as HTMLElement)
    if (i < 0) return
    e.preventDefault()
    if (sound !== 'off') audio.current ??= new AudioContext()
    links[clamp(i + dir, 0, links.length - 1)].focus()
  }

  const white: CSSProperties = {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
    padding: '0 1px 14px',
    boxSizing: 'border-box',
    border: 0,
    borderRadius: '0 0 6px 6px',
    background: 'linear-gradient(90deg,#0002,#fff0 8% 90%,#0002),linear-gradient(#d9d6cf,#fffef9 18%,#f6f3ea 90%,#d8d2c2)',
    boxShadow: 'inset 0 -5px 0 #cfc8b6,0 3px 5px #0007',
    color: '#272029',
    font: `700 ${room / count < 56 ? 10 : 12.5}px/1.2 system-ui,sans-serif`,
    textAlign: 'center',
    textDecoration: 'none',
    transformOrigin: '50% 0',
    transition: 'transform .16s,filter .16s',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
  }
  return (
    <nav aria-label={label} className={className} data-antic="" style={{ position: 'relative', ...style }}>
      <div ref={air} aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }} />
      <div style={{ padding: '12px 14px 12px', borderRadius: 12, background: `linear-gradient(#ffffff2e,#fff0 14%,#0000 70%,#0006),${caseColor}`, boxShadow: '0 16px 30px #0007,inset 0 0 0 1px #ffffff1c' }}>
        <div style={{ height: 5, background: `linear-gradient(#0005,#fff2),${feltColor}`, borderRadius: 2 }} />
        <div
          ref={bed}
          onPointerDown={down}
          onPointerMove={move}
          onPointerLeave={() => !s.down && press(null)}
          onDragStart={(e) => e.preventDefault()}
          onKeyDown={onKey}
          onClickCapture={(e) => {
            // a run up the keys is not a click on a link
            if (!s.slid) return
            s.slid = false
            e.preventDefault()
            e.stopPropagation()
          }}
          style={{ display: 'flex', gap: 2, height, touchAction: enabled ? 'pan-y' : undefined, userSelect: 'none', WebkitUserSelect: 'none', background: '#0b080a' }}
        >
          {Array.from({ length: count }, (_, i) => {
            const item = items[i]
            const here = item && item.label === current
            const inside = item && (
              <span style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {here && <span aria-hidden="true" style={{ display: 'block', width: 7, height: 7, borderRadius: '50%', margin: '0 auto 5px', background: feltColor }} />}
                {item.label}
              </span>
            )
            const common = { 'data-note': semi(i), style: white, onFocus: (e: { currentTarget: HTMLElement }) => !s.down && press(e.currentTarget), onBlur: () => press(null), 'aria-current': here ? ('page' as const) : undefined }
            return (
              <div key={i} style={{ position: 'relative', flex: 1, minWidth: 0 }}>
                {!item ? (
                  <span aria-hidden="true" {...common} />
                ) : item.href ? (
                  <a href={item.href} onClick={item.onClick} {...common}>
                    {inside}
                  </a>
                ) : (
                  <button type="button" onClick={item.onClick} {...common}>
                    {inside}
                  </button>
                )}
                {hasBlack(i) && i < count - 1 && (
                  <span
                    aria-hidden="true"
                    data-note={semi(i) + 1}
                    data-black=""
                    style={{
                      position: 'absolute',
                      zIndex: 1,
                      top: 0,
                      right: 'calc(-29% - 1px)',
                      width: '58%',
                      maxWidth: 34,
                      height: '58%',
                      transformOrigin: '50% 0',
                      transition: 'transform .16s,filter .16s',
                      borderRadius: '0 0 4px 4px',
                      background: 'linear-gradient(90deg,#000,#0000 16% 84%,#000),linear-gradient(#26232a,#4a4650 84%,#17151a 86%,#2c2930)',
                      boxShadow: '0 5px 5px #0008,inset 0 1px 0 #fff3',
                      cursor: 'pointer',
                    }}
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
