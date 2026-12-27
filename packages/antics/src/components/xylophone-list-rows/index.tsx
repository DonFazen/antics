import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface XylophoneListRowsProps extends AnticProps {
  /** One entry per bar, top to bottom. Links and buttons inside keep working. */
  items: ReactNode[]
  /** Colours of the bars, repeated if there are more rows. */
  colors?: string[]
  /** Colour of the lettering. */
  textColor?: string
  /** Height of a bar, in px. Default 40. */
  rowHeight?: number
  /** Width of the last bar compared with the first. Default 0.62. */
  taper?: number
  /** Colour of the head of the beater. */
  malletColor?: string
  /**
   * When bars ring. `'hover'` (default) rings as the pointer passes, but only
   * after a first press, `'press'` only on press, `'off'` never.
   */
  sound?: 'hover' | 'press' | 'off'
  /** Loudness, 0 to 1. Default 0.35. */
  volume?: number
  /** Label for the list. */
  label?: string
  /** A bar was struck. */
  onStrike?: (index: number) => void
  className?: string
  style?: CSSProperties
}

const SCALE = [0, 2, 4, 7, 9]

/**
 * A list whose rows are the bars of a xylophone, long and low at the top,
 * short and high at the bottom. A beater follows the cursor and every bar it
 * crosses jumps on its cords and rings, so running down the list plays a
 * glissando.
 */
export function XylophoneListRows({
  items,
  colors = ['#ff6b6b', '#ff9f43', '#ffd23f', '#5fd38d', '#3ec6c6', '#54a0ff', '#a78bfa'],
  textColor = '#221a2c',
  rowHeight = 40,
  taper = 0.62,
  malletColor = '#e8413c',
  sound = 'hover',
  volume = 0.35,
  label = 'Musical list',
  onStrike,
  className,
  style,
  ...schedule
}: XylophoneListRowsProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const list = useRef<HTMLUListElement | null>(null)
  const mallet = useRef<HTMLDivElement | null>(null)
  const audio = useRef<AudioContext | null>(null)
  const s = useRef({ y: null as number | null, on: -1, focus: -1, timers: new Set<number>() }).current

  useEffect(
    () => () => {
      for (const t of s.timers) clearTimeout(t)
      s.timers.clear()
      audio.current?.close()
      audio.current = null
    },
    [],
  )
  const unlock = () => {
    if (sound === 'off') return
    audio.current ??= new AudioContext()
    audio.current.resume()
  }

  /** A wooden bar: a clear tone, a bright click and one odd overtone. */
  const ring = (i: number, delay: number) => {
    const ac = audio.current
    if (!ac) return
    const at = ac.currentTime + delay
    const f = 392 * 2 ** ((Math.floor(i / 5) * 12 + SCALE[i % 5]) / 12)
    for (const [mult, loud, len] of [[1, 1, 0.75], [3.93, 0.28, 0.22], [9.2, 0.12, 0.05]]) {
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      osc.frequency.value = f * mult
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(loud * volume * 0.6 + 0.0002, at + 0.003)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + len)
      osc.connect(gain).connect(ac.destination)
      osc.start(at)
      osc.stop(at + len)
    }
  }

  /** `x` is where along the bar it was hit, -1 to 1. */
  const strike = (i: number, x: number, delay: number, heard: boolean, hard = 1) => {
    const bar = list.current?.children[i]?.firstElementChild as HTMLElement | undefined
    if (!bar || !enabled) return
    if (heard && sound !== 'off') ring(i, delay)
    onStrike?.(i)
    const t = { duration: 520, delay: delay * 1000 }
    bar.animate([{ filter: 'brightness(1.35)' }, { filter: 'brightness(1)' }], t)
    if (reduced) return
    const tilt = x * 2.4 * hard
    const hop = 9 * hard
    bar.animate(
      [
        { transform: 'none' },
        { transform: `translateY(${hop * 0.7}px) rotate(${tilt}deg)`, offset: 0.1 },
        { transform: `translateY(${-hop}px) rotate(${-tilt * 0.8}deg)`, offset: 0.32 },
        { transform: `translateY(${hop * 0.35}px) rotate(${tilt * 0.4}deg)`, offset: 0.56 },
        { transform: `translateY(${-hop * 0.15}px)`, offset: 0.78 },
        { transform: 'none' },
      ],
      { ...t, easing: 'ease-out' },
    )
    // a ring of light where the beater landed
    const spark = bar.lastElementChild as HTMLElement
    spark.style.left = `${50 + x * 50}%`
    spark.animate([{ transform: 'translate(-50%,-50%) scale(.1)', opacity: 0.95 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 480, delay: delay * 1000, easing: 'ease-out' })
    const head = mallet.current?.firstElementChild
    const id = window.setTimeout(() => {
      s.timers.delete(id)
      head?.animate([{ transform: 'rotate(-30deg)' }, { transform: 'rotate(7deg)', offset: 0.35 }, { transform: 'none' }], 150)
    }, delay * 1000)
    s.timers.add(id)
  }

  const follow = (e: PointerEvent, press: boolean) => {
    const el = list.current
    if (!el || !enabled) return
    const box = el.getBoundingClientRect()
    const y = e.clientY - box.top
    const m = mallet.current
    if (m) {
      m.style.opacity = e.pointerType === 'mouse' ? '1' : '0'
      m.style.transform = `translate(${e.clientX - box.left}px,${y}px)`
    }
    const pitch = box.height / items.length
    const last = s.y ?? y
    s.y = y
    const at = (i: number) => {
      const bar = (el.children[i].firstElementChild as HTMLElement).getBoundingClientRect()
      return clamp(((e.clientX - bar.left) / bar.width) * 2 - 1, -1, 1)
    }
    const now = clamp(Math.floor(y / pitch), 0, items.length - 1)
    if (press) {
      s.on = now
      return strike(now, at(now), 0, true, 1.5)
    }
    if (e.pointerType !== 'mouse' && !e.buttons) return
    if (now === s.on) return
    // a fast sweep jumps several rows between two events: ring every one of them
    const from = s.on < 0 ? clamp(Math.floor(last / pitch), 0, items.length - 1) : s.on
    const dir = Math.sign(now - from) || 1
    const hits = Math.abs(now - from)
    if (!hits) strike(now, at(now), 0, sound === 'hover')
    for (let k = 1; k <= hits; k++) strike(from + dir * k, at(from + dir * k), (k - 1) * 0.035, sound === 'hover' || e.buttons > 0)
    s.on = now
  }

  const key = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return
    const dir = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (!dir && e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    unlock()
    s.focus = clamp(s.focus + dir, 0, items.length - 1)
    strike(s.focus, 0.4, 0, true)
  }

  return (
    <div className={className} data-antic="" style={{ position: 'relative', ...style }}>
      {/* the frame the bars rest on narrows with them */}
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: -14, width: '100%', height: 'calc(100% + 28px)', overflow: 'visible', filter: 'drop-shadow(0 6px 6px #0006)' }}>
        {[1, -1].map((side) => {
          const a = 50 - side * 32
          const b = 50 - side * 32 * taper
          return (
            <g key={side}>
              <path fill="#6b4630" d={`M${a - 1.7} 0h3.4L${b + 1.7} 100h-3.4z`} />
              <path fill="#b9875a" d={`M${a - 0.9} 0h1.1L${b + 0.2} 100h-1.1z`} />
            </g>
          )
        })}
      </svg>
      <ul
        ref={list}
        aria-label={`${label}. Arrow keys play it`}
        tabIndex={enabled ? 0 : undefined}
        onKeyDown={key}
        onPointerDown={(e) => {
          if (e.button) return
          unlock()
          follow(e, true)
        }}
        onPointerMove={(e) => follow(e, false)}
        onPointerLeave={() => {
          s.y = null
          s.on = -1
          if (mallet.current) mallet.current.style.opacity = '0'
        }}
        style={{ listStyle: 'none', margin: 0, padding: 0, position: 'relative', userSelect: 'none', WebkitUserSelect: 'none', borderRadius: 8 }}
      >
        {items.map((item, i) => {
          const wide = 100 * (1 - (1 - taper) * (items.length > 1 ? i / (items.length - 1) : 0))
          const nail = <span aria-hidden="true" style={{ flex: 'none', width: 9, height: 9, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%,#fff,#b9bfcb 45%,#5b6170)', boxShadow: '0 1px 2px #0007' }} />
          return (
            <li key={i} style={{ padding: '4px 0' }}>
              <div
                style={{
                  position: 'relative',
                  width: `${wide}%`,
                  height: rowHeight - 8,
                  margin: '0 auto',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '0 12px',
                  borderRadius: 8,
                  overflow: 'hidden',
                  color: textColor,
                  font: '600 14px/1.2 system-ui,sans-serif',
                  background: `linear-gradient(#ffffffa0,#fff0 30%,#0000 62%,#0003),${colors[i % colors.length] ?? '#ccc'}`,
                  boxShadow: '0 4px 7px #0006,inset 0 0 0 1px #0002',
                }}
              >
                {nail}
                <div style={{ flex: 1, minWidth: 0 }}>{item}</div>
                {nail}
                <span aria-hidden="true" style={{ position: 'absolute', top: '50%', width: 150, height: 150, borderRadius: '50%', opacity: 0, pointerEvents: 'none', background: 'radial-gradient(closest-side,#fff,#ffffff80 55%,#fff0)' }} />
              </div>
            </li>
          )
        })}
      </ul>
      {/* the beater: its head is on the pointer, the stick goes off to the right */}
      <div ref={mallet} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, opacity: 0, pointerEvents: 'none', zIndex: 2, transition: 'opacity .15s' }}>
        <div style={{ transformOrigin: '150px 60px' }}>
          <span style={{ position: 'absolute', left: 6, top: -2, width: 150, height: 6, borderRadius: 3, transformOrigin: '0 50%', transform: 'rotate(24deg)', background: 'linear-gradient(#ffe3b3,#c08a4b)', boxShadow: '0 5px 6px #0005' }} />
          <span style={{ position: 'absolute', left: -13, top: -13, width: 26, height: 26, borderRadius: '50%', background: `radial-gradient(circle at 34% 28%,#fffc,#fff0 38%,#0005 100%),${malletColor}`, boxShadow: '0 5px 8px #0006' }} />
        </div>
      </div>
    </div>
  )
}
