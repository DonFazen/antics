import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react'
import { useEnabled, useReducedMotion, type AnticProps } from '../../core'
import { isPrimaryPress } from '../../core/press'

export interface TypewriterCarriageInputProps extends AnticProps {
  /** Label for the text field. Default `'Type a line'`. */
  label?: string
  name?: string
  /** Grey hint shown in the empty field. */
  placeholder?: string
  /** Lines already on the paper. */
  defaultLines?: string[]
  /** Colour of the machine. */
  color?: string
  /** Colour of the paper. */
  paperColor?: string
  /** Colour of the ribbon, so of the typed text. */
  inkColor?: string
  /** Letters that fit on one line. Default 26. */
  columns?: number
  /** Lines on a sheet before it is pulled out and a fresh one goes in. Default 5. */
  maxLines?: number
  /** Key strikes and the bell. Default false. */
  sound?: boolean
  /** Loudness, 0 to 1. Default 0.3. */
  volume?: number
  /** The text on the current line changed. */
  onChange?: (value: string) => void
  /** Enter was pressed. */
  onLine?: (line: string) => void
  className?: string
  style?: CSSProperties
}

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM,.']
const LINE = 24
const MONO = 'ui-monospace,"Courier New",Courier,monospace'
const at = (o: CSSProperties): CSSProperties => ({ position: 'absolute', ...o })
const METAL = 'linear-gradient(#f4f6fa,#8b93a3 45%,#4d5463)'

/**
 * A text field that is a typewriter. A type arm strikes for every letter, the
 * carriage steps along so you always type at the middle, and Enter slides it
 * back and feeds the paper. A full sheet is whisked out and a new one goes in.
 * The field itself is an ordinary input, and the keys can be pressed too.
 */
export function TypewriterCarriageInput({
  label = 'Type a line',
  name,
  placeholder = 'Start typing',
  defaultLines = [],
  color = '#2f8f83',
  paperColor = '#fbf6e9',
  inkColor = '#2a2530',
  columns = 26,
  maxLines = 5,
  sound = false,
  volume = 0.3,
  onChange,
  onLine,
  className,
  style,
  ...schedule
}: TypewriterCarriageInputProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const move = enabled && !reduced
  const [value, setValue] = useState('')
  const [lines, setLines] = useState(defaultLines)
  const [caret, setCaret] = useState(0)
  const [gone, setGone] = useState<{ id: number; lines: string[] } | null>(null)
  const input = useRef<HTMLInputElement | null>(null)
  const host = useRef<HTMLDivElement | null>(null)
  const sheet = useRef<HTMLDivElement | null>(null)
  const old = useRef<HTMLDivElement | null>(null)
  const audio = useRef<AudioContext | null>(null)

  useEffect(
    () => () => {
      audio.current?.close()
      audio.current = null
    },
    [],
  )

  /** A dry clack, or the bell at the end of a line. */
  const play = (bell: boolean) => {
    if (!sound || !enabled) return
    const ac = (audio.current ??= new AudioContext())
    const now = ac.currentTime
    for (const [freq, len, loud] of bell ? [[2093, 1.1, 0.5], [4430, 0.5, 0.18]] : [[190 + Math.random() * 50, 0.05, 0.9], [2600, 0.018, 0.35]]) {
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      osc.type = bell ? 'sine' : 'square'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(loud * volume * (bell ? 0.6 : 0.25), now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + len)
      osc.connect(gain).connect(ac.destination)
      osc.start(now)
      osc.stop(now + len)
    }
  }

  /** The key goes down, its arm swings up and hits the paper. */
  const strike = (ch: string) => {
    play(false)
    if (!enabled) return
    const root = host.current
    const key = root?.querySelector(`[data-key="${CSS.escape(ch.toUpperCase())}"]`)
    key?.animate([{ transform: 'translateY(5px)', filter: 'brightness(1.35)' }, { transform: 'none' }], 170)
    if (!move || ch === ' ') return
    const col = ROWS.map((r) => r.indexOf(ch.toUpperCase())).find((i) => i >= 0) ?? 5
    const side = (col - 4.5) * 14 || 8
    root
      ?.querySelector('[data-arm]')
      ?.animate([{ transform: `rotate(${side}deg) scaleY(.35)`, opacity: 1 }, { transform: 'rotate(0) scaleY(1)', opacity: 1, offset: 0.35 }, { transform: `rotate(${side}deg) scaleY(.35)`, opacity: 1 }], 130)
    sheet.current?.animate([{ translate: '0 0' }, { translate: '0 1.5px' }, { translate: '0 0' }], { duration: 90, delay: 40 })
  }

  const sync = () => setCaret(input.current?.selectionStart ?? 0)

  const typed = (next: string) => {
    if (next.length > value.length) strike(next[(input.current?.selectionStart ?? next.length) - 1] ?? ' ')
    setValue(next)
    sync()
    onChange?.(next)
  }

  const press = (ch: string) => {
    const el = input.current
    if (!el) return
    el.focus()
    if (value.length >= columns && el.selectionStart === el.selectionEnd) return newLine()
    el.setRangeText(ch, el.selectionStart ?? value.length, el.selectionEnd ?? value.length, 'end')
    typed(el.value)
  }

  const newLine = () => {
    play(true)
    onLine?.(value)
    const next = [...lines, value]
    if (next.length >= maxLines) {
      if (move) setGone({ id: Date.now(), lines: next })
      setLines([])
    } else setLines(next)
    setValue('')
    setCaret(0)
    onChange?.('')
  }

  // the paper feeds up one line, or a fresh sheet rolls in from below
  const count = useRef(lines.length)
  useLayoutEffect(() => {
    const before = count.current
    count.current = lines.length
    if (before === lines.length || !move) return
    const from = lines.length ? LINE : 90
    sheet.current?.animate([{ translate: `0 ${from}px` }, { translate: '0 0' }], { duration: lines.length ? 190 : 420, delay: lines.length ? 0 : 260, easing: 'ease-out', fill: 'backwards' })
  }, [lines, move])

  useLayoutEffect(() => {
    if (!gone) return
    const flight = old.current?.animate(
      [{ transform: 'none' }, { transform: 'translate(6px,-90px) rotate(2deg)', offset: 0.3, opacity: 1 }, { transform: 'translate(70px,-300px) rotate(16deg)', opacity: 0 }],
      { duration: 900, easing: 'ease-in' },
    )
    flight?.finished.then(() => setGone(null), () => {})
    return () => flight?.cancel()
  }, [gone])

  const paper = (rows: string[]) =>
    rows.map((l, i) => (
      <div key={i} style={{ height: LINE, whiteSpace: 'pre', overflow: 'hidden', opacity: 0.88 }}>
        {l}
      </div>
    ))
  const paperStyle: CSSProperties = {
    boxSizing: 'content-box',
    width: `${columns}ch`,
    padding: '14px 16px 0',
    minHeight: 34,
    background: `linear-gradient(90deg,#0001,#0000 8% 92%,#0001),${paperColor}`,
    borderRadius: '3px 3px 0 0',
    boxShadow: '0 -4px 18px #0005',
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault()
      newLine()
    }
  }

  return (
    <div ref={host} className={className} data-antic="" style={{ position: 'relative', width: 420, maxWidth: '100%', ...style }}>
      {/* carriage: paper and roller travel together, so the caret stays at the strike point */}
      <div style={{ position: 'relative', height: 48 + LINE * maxLines, overflow: 'clip', overflowClipMargin: 90, clipPath: 'inset(-90px -90px 0)', font: `600 16px/${LINE}px ${MONO}` }}>
        <div
          style={at({
            bottom: 0,
            left: '50%',
            translate: '-50% 0',
            color: inkColor,
            transform: `translateX(${enabled ? columns / 2 - caret : 0}ch)`,
            transition: move ? (caret ? 'transform .07s ease-out' : 'transform .38s cubic-bezier(.5,0,.6,1)') : undefined,
          })}
        >
          {gone && (
            <div key={gone.id} ref={old} aria-hidden="true" style={at({ ...paperStyle, bottom: 14, left: 14, zIndex: 1 })}>
              {paper(gone.lines)}
            </div>
          )}
          <div ref={sheet} style={{ ...paperStyle, margin: '0 14px' }}>
            <div aria-hidden="true">{paper(lines)}</div>
            <input
              ref={input}
              aria-label={label}
              name={name}
              value={value}
              maxLength={columns}
              placeholder={placeholder}
              autoComplete="off"
              spellCheck={false}
              onChange={(e: FormEvent<HTMLInputElement>) => typed(e.currentTarget.value)}
              onKeyDown={onKeyDown}
              onSelect={sync}
              style={{ display: 'block', width: '100%', height: LINE, padding: 0, border: 0, outline: 'none', background: 'none', font: 'inherit', color: 'inherit', caretColor: color }}
            />
          </div>
          <div
            aria-hidden="true"
            style={{ position: 'relative', height: 20, borderRadius: 5, background: 'linear-gradient(#5b6070,#23262f 50%,#101218)', boxShadow: '0 3px 6px #0006' }}
          >
            {[-13, 13].map((x) => (
              <span key={x} style={at({ width: 14, height: 26, top: -3, borderRadius: 4, background: METAL, [x < 0 ? 'left' : 'right']: -13 })} />
            ))}
          </div>
        </div>
      </div>
      {/* the machine */}
      <div
        aria-hidden="true"
        style={{
          position: 'relative',
          padding: '24px 5% 14px',
          borderRadius: '26px 26px 16px 16px',
          background: `linear-gradient(#fff5,#fff0 12%,#0000 60%,#0005),${color}`,
          boxShadow: '0 16px 30px #0007,inset 0 -5px 0 #0003',
          touchAction: 'manipulation',
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
      >
        <div style={at({ left: '50%', top: 0, width: 128, height: 17, marginLeft: -64, borderRadius: '0 0 60px 60px', background: 'radial-gradient(at 50% 0,#0c0e13 50%,#2b2f3a)', boxShadow: 'inset 0 2px 5px #000' })} />
        <div data-arm="" style={at({ left: '50%', bottom: '100%', marginLeft: -3, width: 6, height: 40, marginBottom: -14, opacity: 0, transformOrigin: '50% 100%', borderRadius: 2, background: `linear-gradient(#20242d 11px,#c9cfda 11px,#777f8f)`, zIndex: 2 })} />
        {ROWS.map((row, r) => (
          <div key={row} style={{ display: 'flex', justifyContent: 'center', gap: '1.6%', marginTop: r ? 6 : 0 }}>
            {[...row].map((ch) => (
              <span
                key={ch}
                data-key={ch}
                onPointerDown={(e) => {
                  if (!isPrimaryPress(e)) return
                  e.preventDefault()
                  press(lines.length || value ? ch.toLowerCase() : ch)
                }}
                style={{
                  width: '8.2%',
                  maxWidth: 32,
                  aspectRatio: '1',
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  font: '700 13px/1 system-ui,sans-serif',
                  color: '#20232b',
                  background: 'radial-gradient(circle at 38% 28%,#fff,#e9e4d6 60%,#c9c2ae)',
                  boxShadow: '0 0 0 2px #b9bfca,0 0 0 3px #4a505d,0 5px 0 2px #0006',
                }}
              >
                {ch}
              </span>
            ))}
          </div>
        ))}
        <div
          data-key=" "
          onPointerDown={(e) => {
            e.preventDefault()
            press(' ')
          }}
          style={{ height: 15, width: '52%', margin: '12px auto 0', borderRadius: 8, cursor: 'pointer', background: 'linear-gradient(#fff,#d5cfbf)', boxShadow: '0 4px 0 #0005' }}
        />
      </div>
    </div>
  )
}
