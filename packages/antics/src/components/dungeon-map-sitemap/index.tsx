import { useEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type MouseEvent, type ReactNode } from 'react'
import { useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface DungeonMapSitemapProps extends AnticProps {
  /** The area the map covers while it is open. */
  children: ReactNode
  /** Your pages, up to six. The first one is where the explorer starts. */
  rooms: readonly { id: string; label: string }[]
  /** Open the map without the secret word (for a menu item or a demo button). When set, your app decides: update it in `onOpenChange`. */
  open?: boolean
  /** The map opened or closed itself (word typed, Escape, the ESC button). */
  onOpenChange?: (open: boolean) => void
  /** The explorer walked through a door into a room. `first` is true the first time. Navigate here if you like. */
  onEnter?: (id: string, first: boolean) => void
  /** Secret word to type anywhere outside a text field. Default `'map'`. */
  word?: string
  /** Map ink colour. Default phosphor green. */
  color?: string
  /** Colour of the explorer. */
  accent?: string
  /** Backdrop colour. */
  background?: string
  /** Corner radius of the backdrop in px. Match the wrapped element. Default 12. */
  radius?: number
  /** Remember discovered rooms in `localStorage` under this key. Default: in memory only. */
  storageKey?: string
  className?: string
  style?: CSSProperties
}

interface Level {
  n: number
  W: number
  H: number
  ch: string[]
  /** 0 nothing, 1 wall, 2 floor, 3 corridor, 4 door */
  kind: Uint8Array
  /** which room a cell belongs to, or -1 */
  own: Int8Array
}

const CSS =
  '@keyframes antic-dm-in{0%{opacity:0;transform:scale(1.04)}}' +
  '@keyframes antic-dm-fade{0%{opacity:0}}' +
  '@keyframes antic-dm-out{to{opacity:0}}' +
  '@keyframes antic-dm-blink{50%{opacity:.4}}'
const DIRS: Record<string, number> = { arrowup: -2, w: -2, arrowdown: 2, s: 2, arrowleft: -1, a: -1, arrowright: 1, d: 1 }
const HELLO = 'Arrow keys or WASD to walk. Click a room.'

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

/** Rooms are 13 x 5 character boxes on a 3-wide grid, joined by short corridors. */
function build(labels: string[]): Level {
  const n = Math.min(labels.length, 6)
  const W = Math.min(n, 3) * 16 - 3
  const H = Math.ceil(n / 3) * 6 - 1
  const ch = Array<string>(W * H).fill(' ')
  const kind = new Uint8Array(W * H)
  const own = new Int8Array(W * H).fill(-1)
  const put = (x: number, y: number, c: string, k: number, o: number) => {
    const i = y * W + x
    ch[i] = c
    kind[i] = k
    own[i] = o
  }
  for (let r = 0; r < n; r++) {
    const x0 = (r % 3) * 16
    const y0 = ((r / 3) | 0) * 6
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 13; x++) {
        const flat = y % 4 === 0
        const edge = flat || x % 12 === 0
        put(x0 + x, y0 + y, edge ? (flat ? '-' : '|') : '.', edge ? 1 : 2, r)
      }
    }
    const s = labels[r].slice(0, 9)
    for (let j = 0; j < s.length; j++) put(x0 + 6 - (s.length >> 1) + j, y0 + 1, s[j] === '.' ? ' ' : s[j], 2, r)
  }
  for (let r = 0; r < n; r++) {
    const x0 = (r % 3) * 16
    const y0 = ((r / 3) | 0) * 6
    if (r % 3 < 2 && r + 1 < n) for (let j = 12; j < 17; j++) put(x0 + j, y0 + 2, j % 4 ? '#' : '+', j % 4 ? 3 : 4, j % 4 ? -1 : j > 12 ? r + 1 : r)
    if (r + 3 < n) for (let j = 4; j < 7; j++) put(x0 + 6, y0 + j, j === 5 ? '#' : '+', j === 5 ? 3 : 4, j === 5 ? -1 : j > 5 ? r + 3 : r)
  }
  return { n, W, H, ch, kind, own }
}

/**
 * A secret word draws your sitemap over the wrapped area as a character-cell
 * dungeon: every page is a room, you are the @ sign. Walk with the arrow keys
 * or click a room; unexplored rooms stay dark until you step inside. Escape
 * folds the map away and the page is exactly as it was.
 */
export function DungeonMapSitemap({
  children,
  rooms,
  open,
  onOpenChange,
  onEnter,
  word = 'map',
  color = '#7cf5a5',
  accent = '#ffd23f',
  background = 'rgba(8,12,16,.96)',
  radius = 12,
  storageKey,
  className,
  style,
  ...schedule
}: DungeonMapSitemapProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const [own, setOn] = useState(false)
  const on = open ?? own // the app decides when it passes `open`
  const [shown, setShown] = useState(false) // stays mounted while fading out
  const [msg, setMsg] = useState(HELLO)
  const [, setTick] = useState(0)
  const panel = useRef<HTMLDivElement | null>(null)
  const before = useRef<EventTarget | null>(null) // what had focus before our button took it
  const cb = useRef({ onOpenChange, onEnter })
  cb.current = { onOpenChange, onEnter }
  const g = useRef({ at: 0, key: '', seen: new Set<string>(), walk: 0, typed: '' }).current

  const key = rooms.map((r) => r.label).join('\n')
  const lv = useMemo(() => build(key ? key.split('\n') : []), [key])
  if (g.key !== key) {
    g.key = key
    g.at = 2 * lv.W + 6 // the middle of the first room
  }
  const live = enabled && on && lv.n > 0
  const closing = shown && !live
  const seen = (r: number) => !r || g.seen.has(rooms[r].id)

  const toggle = (next: boolean) => {
    setOn(next)
    cb.current.onOpenChange?.(next)
  }
  const stop = () => {
    clearInterval(g.walk)
    g.walk = 0
  }

  const moveTo = (to: number) => {
    if (!(lv.kind[to] > 1)) return
    const from = g.at
    g.at = to
    if (lv.kind[to] === 2 && lv.kind[from] !== 2) {
      // through a door and onto the floor: that counts as entering the room
      const room = rooms[lv.own[to]]
      const first = !seen(lv.own[to])
      g.seen.add(room.id)
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, JSON.stringify([...g.seen]))
        } catch {
          /* storage blocked: keep it in memory */
        }
      }
      setMsg((first ? 'You discover ' : 'You enter ') + room.label + '.')
      cb.current.onEnter?.(room.id, first)
    }
    setTick((n) => n + 1)
  }

  /** Walk the shortest path to a cell, one step at a time. */
  const walk = (target: number) => {
    stop()
    const prev = new Int16Array(lv.W * lv.H).fill(-1)
    const queue = [g.at]
    prev[g.at] = g.at
    for (let i = 0; i < queue.length && prev[target] < 0; i++) {
      for (const d of [1, -1, lv.W, -lv.W]) {
        const n = queue[i] + d
        if (lv.kind[n] > 1 && prev[n] < 0) {
          prev[n] = queue[i]
          queue.push(n)
        }
      }
    }
    if (prev[target] < 0) return
    const path: number[] = []
    for (let c = target; c !== g.at; c = prev[c]) path.push(c)
    const next = () => {
      const c = path.pop()
      if (c === undefined) stop()
      else moveTo(c)
    }
    if (reduced) while (path.length) next()
    else g.walk = window.setInterval(next, 45)
  }

  const onMap = (e: MouseEvent<HTMLPreElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    const x = (((e.clientX - b.left) / b.width) * lv.W) | 0
    const y = (((e.clientY - b.top) / b.height) * lv.H) | 0
    let t = y * lv.W + x
    const o = lv.own[t]
    if (!(lv.kind[t] > 1)) {
      if (!(o >= 0)) return
      t = (((o / 3) | 0) * 6 + 2) * lv.W + (o % 3) * 16 + 6 // a wall: head for the middle of its room
    }
    walk(t)
  }

  useEffect(() => {
    if (!storageKey) return
    try {
      for (const id of JSON.parse(localStorage.getItem(storageKey) || '[]')) g.seen.add(String(id))
      setTick((n) => n + 1)
    } catch {
      /* ignore */
    }
  }, [storageKey])

  useEffect(() => {
    if (live) {
      setShown(true)
      return stop
    }
    // Hand focus back if it is sitting on a button that is about to disappear.
    if (panel.current?.contains(document.activeElement)) (before.current as HTMLElement | null)?.focus?.()
    const id = setTimeout(() => setShown(false), 180)
    return () => clearTimeout(id)
  }, [live])

  // The secret word opens it; while open, arrows and WASD walk and Escape leaves.
  useEffect(() => {
    if (!enabled) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (on) toggle(false)
        return
      }
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (on) {
        const d = DIRS[k]
        if (typeof d !== 'number') return
        e.preventDefault()
        stop()
        moveTo(g.at + (d % 2 ? d : (d / 2) * lv.W))
      } else if (k.length === 1) {
        g.typed = (g.typed + k).slice(-word.length)
        if (g.typed === word.toLowerCase()) {
          g.typed = ''
          toggle(true)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const lines: ReactNode[] = []
  let found = 0
  if (live || shown) {
    const tones: (CSSProperties | undefined)[] = [
      { opacity: 0.42 },
      undefined,
      { color: accent, fontWeight: 700, animation: reduced ? undefined : 'antic-dm-blink 1s steps(1) infinite' },
    ]
    for (let r = 0; r < lv.n; r++) if (seen(r)) found++
    for (let y = 0; y < lv.H; y++) {
      let run = ''
      let tone = 0
      const flush = () => {
        if (run) lines.push(<span key={lines.length} style={tones[tone]}>{run}</span>)
        run = ''
      }
      for (let x = 0; x < lv.W; x++) {
        const i = y * lv.W + x
        const o = lv.own[i]
        const lit = o >= 0 && seen(o)
        const next = i === g.at ? 2 : lit ? 1 : 0
        if (next !== tone) flush()
        tone = next
        // unexplored rooms keep their floor dark and their name a riddle
        run += i === g.at ? '@' : o >= 0 && !lit && lv.kind[i] === 2 ? (lv.ch[i] === '.' ? ' ' : '?') : lv.ch[i]
      }
      flush()
      if (y < lv.H - 1) lines.push('\n')
    }
  }

  return (
    <div className={className} data-antic="" style={{ position: 'relative', ...style }}>
      {children}
      {(live || shown) && (
        <div
          ref={panel}
          role="group"
          aria-label="Site map drawn as a dungeon. Arrow keys walk, Escape closes."
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 2,
            containerType: 'size',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            borderRadius: radius,
            background,
            color,
            font: '12px/1.25 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace',
            animation: closing ? 'antic-dm-out .18s forwards' : reduced ? 'antic-dm-fade .25s' : 'antic-dm-in .28s ease-out',
          }}
        >
          <style>{CSS}</style>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '.45em',
              // as large as fits: the map is W characters wide and H + 2 lines tall
              fontSize: `clamp(7px,min(${(100 / (lv.W * 0.64)).toFixed(2)}cqw,${(100 / ((lv.H + 4) * 1.3)).toFixed(2)}cqh),15px)`,
            }}
          >
            <div style={{ opacity: 0.7, letterSpacing: '.14em' }}>
              SITE DUNGEON {found}/{lv.n}
            </div>
            <pre onClick={onMap} style={{ margin: 0, font: 'inherit', cursor: 'pointer', userSelect: 'none' }}>
              {lines}
            </pre>
            <div key={msg} aria-live="polite" style={{ whiteSpace: 'nowrap', animation: 'antic-dm-fade .3s' }}>
              &gt; {msg}
            </div>
          </div>
          {!closing && (
            <button
              type="button"
              aria-label="Close the map"
              onClick={() => toggle(false)}
              onMouseDown={(e) => e.preventDefault()}
              onFocus={(e: FocusEvent) => {
                before.current = e.relatedTarget
              }}
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                font: '700 9px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace',
                letterSpacing: 1,
                padding: '4px 6px',
                color,
                background: 'transparent',
                border: `1px solid ${color}`,
                borderRadius: 4,
                cursor: 'pointer',
              }}
            >
              ESC
            </button>
          )}
        </div>
      )}
    </div>
  )
}
