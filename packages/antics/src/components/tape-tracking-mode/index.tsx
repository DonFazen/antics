import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface TapeTrackingModeProps extends AnticProps {
  /** What is on the tape. It stays fully usable. */
  children: ReactNode
  /** Push the tape in (or eject it) from code. When set, your app decides: update it in `onOpenChange`. */
  open?: boolean
  /** The tape went in or came out. */
  onOpenChange?: (open: boolean) => void
  /** Secret word that loads the tape. Default `'tape'`. */
  word?: string
  /** Handwriting on the tape label. */
  tapeLabel?: string
  /** Colour of the tape label. */
  labelColor?: string
  /** Colour of the player. */
  deckColor?: string
  /** How worn the tape is, 0 to 1. Default 0.5. */
  wear?: number
  /** Show the player under the picture. Default true. */
  deck?: boolean
  className?: string
  style?: CSSProperties
}

type Mode = 'play' | 'pause' | 'rew' | 'ff'
const { abs, floor } = Math
const LCD = '#7dffc8'
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(t.tagName))
const clock = (t: number) => [t / 3600, (t / 60) % 60, t % 60].map((n) => String(floor(n)).padStart(2, '0')).join(':')

/**
 * A video player under your UI, with a cassette half in the slot. Push it in
 * and the page plays like a worn tape: bent lines, colour bleed, rolling
 * noise. Turn the tracking wheel until the picture clears, pause it, wind it
 * back and forth, or eject it to get the page back.
 */
export function TapeTrackingMode({
  children,
  open,
  onOpenChange,
  word = 'tape',
  tapeLabel = 'Summer 91, do not erase',
  labelColor = '#ffd65c',
  deckColor = '#23252d',
  wear = 0.5,
  deck = true,
  className,
  style,
  ...schedule
}: TapeTrackingModeProps) {
  const enabled = useEnabled(schedule)
  const [own, setOn] = useState(false)
  const on = open ?? own // the app decides when it passes `open`
  const change = useRef(onOpenChange)
  change.current = onOpenChange
  const [mode, setMode] = useState<Mode>('play')
  const [dial, setDial] = useState(12)
  const live = enabled && on
  const id = `antic-tape-${useId().replace(/\W/g, '')}`
  const picture = useRef<HTMLDivElement | null>(null)
  const bend = useRef<SVGFEDisplacementMapElement | null>(null)
  const noise = useRef<SVGFETurbulenceElement | null>(null)
  const bleed = useRef<SVGFEOffsetElement | null>(null)
  const count = useRef<HTMLSpanElement | null>(null)
  const s = useRef({ time: 754, sweet: 64, next: 0, load: 0 }).current

  const toggle = (next: boolean) => {
    setOn(next)
    change.current?.(next)
  }
  useEffect(() => {
    if (!on) return
    // every tape sits a little differently
    s.sweet = rand(55, 80)
    s.load = 1
    setDial(12)
    setMode('play')
  }, [on])
  useEffect(() => {
    if (!enabled) return
    let typed = ''
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return on ? toggle(false) : undefined
      if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return
      if (e.key === ' ' && on) {
        e.preventDefault()
        return setMode((m) => (m === 'pause' ? 'play' : 'pause'))
      }
      typed = (typed + e.key.toLowerCase()).slice(-word.length)
      if (word && typed === word.toLowerCase()) {
        typed = ''
        toggle(!on)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [enabled, on, word])

  const draw = ({ ctx, w, h, dt, t, reduced }: Frame) => {
    if (!reduced && t < s.next) return
    // twelve pictures a second is plenty for a tape, and cheap
    s.next = t + 0.08
    ctx.clearRect(0, 0, w, h)
    const el = picture.current
    if (!el || w < 2) return false
    const wind = mode === 'rew' ? -1 : mode === 'ff' ? 1 : 0
    s.time = Math.max(0, s.time + (mode === 'pause' ? 0 : wind ? wind * 1.7 : 0.08))
    s.load = Math.max(0, s.load - Math.max(dt, 0.08) * 1.3)
    if (count.current) count.current.textContent = clock(s.time)
    // how far the heads are off the track
    const off = clamp(abs(dial - s.sweet) / 45 - 0.06, 0, 1)
    const bad = clamp(off + s.load + (wind ? 0.75 : 0) + wear * 0.1, 0, 1.3)

    noise.current?.setAttribute('seed', String(reduced ? 3 : floor(rand(1, 900))))
    noise.current?.setAttribute('baseFrequency', `0.0008 ${(0.012 + off * 0.05 + (wind ? 0.03 : 0)).toFixed(4)}`)
    bend.current?.setAttribute('scale', (bad * bad * 74 + wear * 5).toFixed(1))
    bleed.current?.setAttribute('dx', (wear * 3 + bad * 7).toFixed(1))
    el.style.transform = reduced ? '' : `translateY(${(mode === 'pause' ? rand(-1.5, 1.5) : s.load * rand(-30, 30)).toFixed(1)}px)`

    /* bands of snow roll through where the tracking is off */
    const band = (y: number, tall: number, thick: number) => {
      for (let i = 0; i < thick; i++) {
        const v = rand(150, 255)
        ctx.fillStyle = `rgba(${v},${v},${v},${rand(0.25, 0.9)})`
        ctx.fillRect(rand(-30, w), y + rand(0, tall), rand(4, 70), rand(1, 2.6))
      }
      ctx.fillStyle = 'rgba(255,255,255,.09)'
      ctx.fillRect(0, y, w, tall)
    }
    const bands = Math.round(clamp(bad * 4, 0, 5))
    for (let i = 0; i < bands; i++) {
      const go = wind ? -wind * 260 : 46
      const y = ((((reduced ? 0 : t * go) + (i * h) / bands) % (h + 40)) + h + 40) % (h + 40) - 30
      band(y, 8 + bad * 20, 16 + bad * 46)
    }
    if (mode === 'pause') band(h * 0.72 + rand(-3, 3), 22, 80)
    band(h - 9, 10, 26) // the ragged bottom edge every tape has
    for (let i = 0; i < wear * 9; i++) {
      ctx.fillStyle = `rgba(255,255,255,${rand(0.2, 0.8)})`
      ctx.fillRect(rand(0, w), rand(0, h), rand(3, 34), 1.4)
    }
    ctx.fillStyle = 'rgba(0,0,0,.13)'
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1)

    /* what the player writes on the picture */
    ctx.font = '700 19px ui-monospace,Menlo,Consolas,monospace'
    const say = (text: string, x: number, y: number) => {
      const j = reduced ? 0 : rand(-1, 1) * bad * 3
      ctx.fillStyle = 'rgba(0,0,0,.75)'
      ctx.fillText(text, x + 2 + j, y + 2)
      ctx.fillStyle = '#fff'
      ctx.fillText(text, x + j, y)
    }
    ctx.textAlign = 'left'
    say({ play: 'PLAY ▶', pause: 'PAUSE ❚❚', rew: 'REW ◀◀', ff: 'FF ▶▶' }[mode], 16, 30)
    ctx.textAlign = 'right'
    say(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), w - 16, 30)
    if (off > 0.04) {
      ctx.textAlign = 'left'
      const n = 14
      const at = Math.round((dial / 100) * n)
      say(`TRACKING ${'-'.repeat(at)}|${'-'.repeat(n - at)}`, 16, h - 18)
    }
    return !reduced
  }
  const { ref, wake } = useAnticCanvas(draw, live)
  useEffect(wake, [mode, dial])

  const key: CSSProperties = { flex: '1 1 0', minWidth: 0, height: 26, border: 0, borderRadius: 4, cursor: 'pointer', color: '#e8ebf2', font: '700 11px/1 system-ui,sans-serif', background: 'linear-gradient(#5b606e,#393d49)', boxShadow: '0 3px 0 #0009,inset 0 1px 0 #fff5' }
  const pushed: CSSProperties = { transform: 'translateY(2px)', background: 'linear-gradient(#30343f,#444957)', boxShadow: `0 1px 0 #0009,inset 0 0 0 1px ${LCD}88` }
  const button = (m: Mode, sign: string, name: string) => (
    <button type="button" disabled={!live} aria-label={name} aria-pressed={live && mode === m} onClick={() => setMode(m === 'pause' && mode === 'pause' ? 'play' : m)} style={{ ...key, ...(live && mode === m && pushed) }}>
      {sign}
    </button>
  )
  return (
    <div className={className} data-antic="" style={style}>
      <AnticHost canvasRef={ref} style={{ overflow: 'hidden', background: live ? '#000' : undefined }}>
        <div ref={picture} style={live ? { filter: `url(#${id}) contrast(1.12) saturate(1.3)` } : undefined}>
          {children}
        </div>
      </AnticHost>
      {live && (
        <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
          <filter id={id} x="-6%" width="112%" y="0" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence ref={noise} type="fractalNoise" baseFrequency="0.0008 0.02" numOctaves="2" result="n" />
            <feDisplacementMap ref={bend} in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" result="b" />
            <feColorMatrix in="b" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r" />
            <feOffset ref={bleed} in="r" dx="2" result="ro" />
            <feColorMatrix in="b" values="0 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0" result="gb" />
            <feBlend in="ro" in2="gb" mode="screen" />
          </filter>
        </svg>
      )}
      {enabled && deck && (
        <div style={{ position: 'relative', marginTop: 34, borderRadius: 9, padding: '12px 14px 13px', background: `linear-gradient(#ffffff2e,#fff0 12%,#0000 80%,#0006),${deckColor}`, boxShadow: '0 14px 26px #0008,inset 0 0 0 1px #ffffff1a' }}>
          {/* the cassette: half out until it is pushed in */}
          <div style={{ position: 'absolute', left: '50%', bottom: '100%', width: 210, height: 34, marginLeft: -105, overflow: 'hidden', pointerEvents: live ? 'none' : undefined }}>
            <button
              type="button"
              tabIndex={live ? -1 : 0}
              aria-label={`Push in the tape: ${tapeLabel}`}
              onClick={() => toggle(true)}
              style={{ position: 'absolute', inset: '3px 0 -40px', border: 0, padding: 0, cursor: 'pointer', borderRadius: '6px 6px 0 0', background: 'linear-gradient(#4a4e59,#17191f 30%)', boxShadow: 'inset 0 0 0 1px #ffffff30', transform: `translateY(${live ? 40 : 0}px)`, transition: 'transform .5s cubic-bezier(.4,0,.3,1)' }}
            >
              <span style={{ position: 'absolute', left: 12, right: 12, top: 7, height: 24, borderRadius: 3, background: `linear-gradient(#fff0 80%,#0002),${labelColor}`, color: '#2b2438', font: '600 14px/24px "Bradley Hand","Segoe Print","Comic Sans MS",cursive', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: '0 8px' }}>{tapeLabel}</span>
            </button>
          </div>
          <div style={{ height: 9, width: 220, maxWidth: '100%', margin: '-8px auto 12px', borderRadius: 3, background: '#050608', boxShadow: 'inset 0 2px 4px #000,0 1px 0 #fff3' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span ref={count} aria-hidden="true" style={{ font: '700 17px/1 ui-monospace,Menlo,Consolas,monospace', color: LCD, padding: '7px 9px', borderRadius: 5, background: '#06100d', textShadow: `0 0 8px ${LCD}`, opacity: live ? 1 : 0.35 }}>
              {clock(s.time)}
            </span>
            <div style={{ flex: '1 1 180px', display: 'flex', gap: 5 }}>
              {button('rew', '◀◀', 'Rewind')}
              {button('play', '▶', 'Play')}
              {button('pause', '❚❚', 'Pause')}
              {button('ff', '▶▶', 'Fast forward')}
              <button type="button" disabled={!live} aria-label="Eject" onClick={() => toggle(false)} style={key}>
                &#9167;
              </button>
            </div>
            <label style={{ position: 'relative', flex: '1 1 120px', height: 28, borderRadius: 6, overflow: 'hidden', background: '#000' }}>
              {/* a ridged thumb wheel that turns as you drag it */}
              <span aria-hidden="true" style={{ position: 'absolute', inset: 2, borderRadius: 5, background: `linear-gradient(90deg,#000c,#0000 30% 70%,#000c),repeating-linear-gradient(90deg,#8a90a0 0 3px,#30343f 3px 8px) ${dial * 1.6}px 0/8px 100%` }} />
              <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: 8, textAlign: 'center', pointerEvents: 'none', color: '#fff', font: '700 10px/1.2 system-ui,sans-serif', letterSpacing: '.14em', textShadow: '0 0 4px #000,0 0 4px #000,0 0 6px #000' }}>TRACKING</span>
              <input type="range" min={0} max={100} value={dial} disabled={!live} aria-label="Tracking" onChange={(e) => setDial(Number(e.target.value))} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, opacity: 0, cursor: live ? 'ew-resize' : 'default' }} />
            </label>
          </div>
        </div>
      )}
    </div>
  )
}
