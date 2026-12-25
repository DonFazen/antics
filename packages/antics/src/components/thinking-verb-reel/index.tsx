import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { clamp, lerp, prefersReducedMotion, rand, useEnabled, type AnticProps } from '../../core'

export interface ThinkingVerbReelProps extends AnticProps {
  /**
   * The real step the assistant is on, e.g. "Searching the web". Whenever this
   * is set the reel locks onto it; playful verbs only cycle while it is empty.
   */
  status?: string
  /** The first token has arrived: render nothing. */
  done?: boolean
  /** Playful verbs to cycle through while there is no real status. */
  verbs?: readonly string[]
  /** Appended to each playful verb (never to `status`). Default "…". */
  suffix?: string
  /** Milliseconds between automatic spins. Default 2600. */
  interval?: number
  /** Colour of the highlight that sweeps across the text. */
  shine?: string
  /** What assistive technology hears while there is no real status. Default "Thinking". */
  label?: string
  className?: string
  style?: CSSProperties
}

const VERBS = [
  'Thinking',
  'Pondering',
  'Noodling',
  'Rummaging',
  'Percolating',
  'Untangling',
  'Daydreaming',
  'Simmering',
  'Tinkering',
  'Brewing',
  'Doodling',
  'Mulling',
]

const CSS =
  '@keyframes antic-tvr{from{background-position:100% 0}to{background-position:-100% 0}}' +
  '.antic-tvr{animation:antic-tvr 2.4s linear infinite}' +
  '@media (prefers-reduced-motion:reduce){.antic-tvr{animation:none}}'

const FADE = 'linear-gradient(#0000,#000 18%,#000 82%,#0000)'
const HIDDEN: CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * The reel itself: a position measured in words, moved by friction and a
 * snap spring, painted into two stacked rows. Kept outside React so a spin
 * never re-renders anything.
 */
function createReel() {
  let box: HTMLElement | null = null
  let rowA: HTMLElement | null = null
  let rowB: HTMLElement | null = null
  let verbs: readonly string[] = VERBS
  let suffix = ''
  let pos = 0 // whole numbers are words at rest
  let vel = 0 // words per second
  let goal: number | null = null
  let lock: number | null = null // the index holding the real status
  let lockText = ''
  let keep = NaN // one index that keeps the text it had before a lock change
  let keepText = ''
  let shown = NaN
  let widthA = 0
  let widthB = 0
  let blur = 0
  let raf = 0
  let last = 0
  let reduced = false
  let held = false
  let startY = 0
  let startPos = 0
  let lastY = 0
  let lastT = 0
  let travel = 0
  let dragVel = 0
  let line = 1

  const word = (i: number) => {
    if (i === lock) return lockText
    if (i === keep) return keepText
    const n = verbs.length
    return lock !== null || !n ? '' : verbs[((i % n) + n) % n] + suffix
  }

  const render = () => {
    if (!box || !rowA || !rowB) return
    const i = Math.floor(pos)
    const f = pos - i
    if (lock === null && i !== keep && i + 1 !== keep) keep = NaN
    if (i !== shown) {
      shown = i
      rowA.textContent = word(i)
      rowB.textContent = word(i + 1)
      widthA = rowA.offsetWidth + 1
      widthB = rowB.offsetWidth + 1
    }
    rowA.style.transform = `translateY(${-f * 100}%)`
    rowB.style.transform = `translateY(${(1 - f) * 100}%)`
    box.style.width = `${Math.ceil(widthA + (widthB - widthA) * f)}px`
    const b = held ? 0 : Math.min(2, Math.round(Math.abs(vel) * 0.12))
    if (b !== blur) box.style.filter = (blur = b) ? `blur(${b * 0.6}px)` : ''
  }

  const tick = (now: number) => {
    raf = 0
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    if (reduced) {
      // no rolling: step straight to the next word, or to the real status
      pos = lock ?? Math.round(pos + Math.sign(vel))
      vel = 0
      goal = null
      render()
      return
    }
    if (lock !== null) goal = lock
    else if (goal === null && Math.abs(vel) < 2.5) {
      goal = Math.abs(vel) < 0.6 ? Math.round(pos) : vel > 0 ? Math.ceil(pos) : Math.floor(pos)
    }
    if (goal === null) vel *= Math.exp(-3 * dt)
    else {
      vel += ((goal - pos) * 120 - vel * 13) * dt
      if (Math.abs(goal - pos) < 0.003 && Math.abs(vel) < 0.08) {
        pos = goal
        vel = 0
        goal = null
        render()
        return // settled: the loop stops here
      }
    }
    pos += vel * dt
    render()
    raf = requestAnimationFrame(tick)
  }

  const start = () => {
    if (raf || !box) return
    reduced = prefersReducedMotion()
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }

  const kick = () => {
    if (held) return
    vel = lock !== null ? 3.5 : rand(13, 19) // a locked reel only jiggles
    goal = null
    start()
  }

  return {
    attach(el: HTMLElement, a: HTMLElement, b: HTMLElement, status?: string) {
      box = el
      rowA = a
      rowB = b
      pos = vel = blur = 0
      goal = null
      keep = shown = NaN
      held = false
      lock = status == null ? null : 0
      lockText = status ?? ''
      render()
    },
    detach() {
      cancelAnimationFrame(raf)
      raf = 0
      held = false
      box = rowA = rowB = null
    },
    words(list: readonly string[], end: string) {
      if (list === verbs && end === suffix) return
      verbs = list
      suffix = end
      shown = NaN
      render()
    },
    status(text?: string) {
      if (text != null) {
        if (lock !== null && text === lockText) return
        const i = Math.floor(pos)
        keepText = word(i)
        keep = i
        lock = i + 1
        lockText = text
        vel = clamp(vel, -4, 8)
        held = false
      } else if (lock !== null) {
        // the real status is gone: roll it away to a playful verb at once
        keep = lock
        keepText = lockText
        lock = goal = null
        held = false
        vel = 8
      } else return
      shown = NaN
      render()
      start()
    },
    auto() {
      if (held || raf || lock !== null || document.hidden) return
      vel = rand(7, 11)
      start()
    },
    kick,
    down(y: number, t: number) {
      held = true
      cancelAnimationFrame(raf)
      raf = 0
      startY = lastY = y
      lastT = t
      startPos = pos
      travel = dragVel = vel = 0
      goal = null
      line = box?.offsetHeight || 1
      render()
    },
    move(y: number, t: number) {
      if (!held) return
      const off = (startY - y) / line
      travel = Math.max(travel, Math.abs(y - startY))
      // a locked reel stretches a little and no further
      pos = lock !== null ? lock + 0.35 * Math.tanh(off * 1.5) : startPos + off
      dragVel = lerp(dragVel, ((lastY - y) / line / Math.max(t - lastT, 8)) * 1000, 0.5)
      lastY = y
      lastT = t
      render()
    },
    up(t: number) {
      if (!held) return
      held = false
      if (travel < 4) return kick()
      const max = lock !== null ? 6 : 40
      vel = t - lastT > 90 ? 0 : clamp(dragVel, -max, max)
      start()
    },
  }
}

/**
 * The assistant's status word on a slot-style reel. With no real status it
 * rolls through playful verbs and can be pulled or clicked to spin; when a
 * real `status` arrives it locks onto it, and at `done` it is gone.
 */
export function ThinkingVerbReel({
  status,
  done = false,
  verbs = VERBS,
  suffix = '…',
  interval = 2600,
  shine = '#6ea8fe',
  label = 'Thinking',
  className,
  style,
  ...schedule
}: ThinkingVerbReelProps) {
  const enabled = useEnabled(schedule)
  const [reel] = useState(createReel)
  // Rendered once; after that the reel owns the text of both rows.
  const [first] = useState(() => status ?? (verbs[0] ?? '') + suffix)
  const box = useRef<HTMLSpanElement | null>(null)
  const rowA = useRef<HTMLSpanElement | null>(null)
  const rowB = useRef<HTMLSpanElement | null>(null)

  useIsoLayoutEffect(() => {
    if (done || !box.current || !rowA.current || !rowB.current) return
    reel.words(verbs, suffix)
    reel.attach(box.current, rowA.current, rowB.current, status)
    return reel.detach
  }, [reel, done])

  useIsoLayoutEffect(() => {
    reel.words(verbs, suffix)
    reel.status(status)
  })

  const idle = enabled && !done && status == null
  useEffect(() => {
    if (!idle) return
    const id = setInterval(reel.auto, interval)
    return () => clearInterval(id)
  }, [reel, idle, interval])

  if (done) return null

  const row: CSSProperties = {
    display: 'inline-block',
    verticalAlign: 'top',
    whiteSpace: 'nowrap',
    backgroundImage: `linear-gradient(90deg,currentColor 38%,${shine} 50%,currentColor 62%)`,
    backgroundSize: '200% 100%',
    backgroundPosition: '150% 0',
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    willChange: 'transform',
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (!enabled || e.button) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    reel.down(e.clientY, e.timeStamp)
  }
  const onPointerUp = (e: ReactPointerEvent) => reel.up(e.timeStamp)
  const onKeyDown = (e: KeyboardEvent) => {
    if (!enabled || (e.key !== 'Enter' && e.key !== ' ')) return
    e.preventDefault()
    reel.kick()
  }

  return (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', ...style }} data-antic="">
      <style>{CSS}</style>
      <span role="status" style={HIDDEN}>
        {status ?? label}
      </span>
      <span
        ref={box}
        role={enabled ? 'button' : undefined}
        aria-label={enabled ? 'Spin to another word' : undefined}
        tabIndex={enabled ? 0 : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={(e) => reel.move(e.clientY, e.timeStamp)}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        style={{
          position: 'relative',
          display: 'inline-block',
          height: '1.5em',
          lineHeight: '1.5em',
          overflow: 'hidden',
          borderRadius: 4,
          outlineOffset: 3,
          cursor: enabled ? 'grab' : undefined,
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTapHighlightColor: 'transparent',
          maskImage: FADE,
          WebkitMaskImage: FADE,
        }}
      >
        <span ref={rowA} aria-hidden="true" className="antic-tvr" style={row}>
          {first}
        </span>
        <span ref={rowB} aria-hidden="true" className="antic-tvr" style={{ ...row, position: 'absolute', left: 0, top: 0 }} />
      </span>
    </span>
  )
}
