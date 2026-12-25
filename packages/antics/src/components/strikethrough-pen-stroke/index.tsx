import { useEffect, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { clamp, rand, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface StrikethroughPenStrokeProps extends AnticProps {
  /** The task text (one line). */
  children: ReactNode
  /** Is the task done? The line is drawn when this turns true and lifts when it turns false. */
  checked: boolean
  /** Called when the user strikes the text out by dragging across it. Set `checked` in response. Omit to turn dragging off. */
  onComplete?: () => void
  /** `'low'` is one calm line, `'medium'` a wobbly one, `'high'` a three-pass scribble. Default `'medium'`. */
  intensity?: 'low' | 'medium' | 'high'
  /** Ink colour. Default `currentColor`. */
  color?: string
  /** Line thickness in px. Default: scales with the text. */
  thickness?: number
  className?: string
  style?: CSSProperties
}

const EDGE = 8 // a drag may start this far before or after the text
const PAD = 4 // the line overshoots the text by this much on each side
const MAX_POINTS = 400 // numbers, so 200 points of a hand-drawn line

/**
 * Strikes a finished task out with a hand-drawn ink line that wobbles
 * differently every time. Drag across an open task to draw the line yourself.
 */
export function StrikethroughPenStroke({
  children,
  checked,
  onComplete,
  intensity = 'medium',
  color = 'currentColor',
  thickness,
  className,
  style,
  ...schedule
}: StrikethroughPenStrokeProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const box = useRef<HTMLSpanElement | null>(null)
  const path = useRef<SVGPathElement | null>(null)
  const live = useRef(checked)
  live.current = checked
  const s = useRef({
    /** The line as x, y pairs in fractions of the box, so it survives a resize. */
    pts: [] as number[],
    was: null as boolean | null,
    /** The line on screen was drawn by the user: keep it instead of scribbling a new one. */
    mine: false,
    /** 0 idle, 1 pressed, 2 drawing. */
    drag: 0,
    sx: 0,
    sy: 0,
    lo: 0,
    hi: 0,
    timer: 0,
    unswallow: null as (() => void) | null,
    release: null as (() => void) | null,
  }).current

  /** Write the stored line into the path at the box's current size. */
  const trace = () => {
    const el = box.current
    const p = path.current
    if (!el || !p) return
    const w = el.offsetWidth + PAD * 2
    const h = el.offsetHeight
    const q = s.pts
    let d = ''
    for (let i = 0; i < q.length; i += 2) {
      const x = q[i] * w - PAD
      const y = q[i + 1] * h
      if (!i) d = `M${x} ${y}`
      else if (i + 2 < q.length) d += `Q${x} ${y} ${(x + q[i + 2] * w - PAD) / 2} ${(y + q[i + 3] * h) / 2}`
      else d += `L${x} ${y}`
    }
    p.setAttribute('d', d)
    p.style.strokeWidth = `${thickness ?? Math.max(1.5, h * 0.085)}px`
  }

  /** Invent a new line: left to right, and for big wins back and across again. */
  const scribble = () => {
    const passes = intensity === 'high' ? 3 : 1
    const wobble = intensity === 'low' ? 0.025 : 0.07
    const mid = rand(0.52, 0.58)
    const tilt = rand(-0.06, 0.06)
    const q = s.pts
    q.length = 0
    for (let k = 0; k < passes; k++) {
      for (let i = k ? 1 : 0; i <= 5; i++) {
        const u = i / 5
        q.push(k % 2 ? 1 - u : u, mid + tilt * (u - 0.5) + rand(-wobble, wobble) + (k - (passes - 1) / 2) * 0.14)
      }
    }
  }

  const ink = (animate: boolean) => {
    const p = path.current
    if (!p) return
    trace()
    const st = p.style
    st.transition = 'none'
    st.opacity = '1'
    st.strokeDashoffset = animate ? '1.02' : '0'
    if (animate) {
      p.getBoundingClientRect() // commit the hidden state before animating away from it
      st.transition = `stroke-dashoffset ${intensity === 'high' ? 620 : 260}ms cubic-bezier(.45,0,.25,1)`
      st.strokeDashoffset = '0'
    }
  }

  const lift = () => {
    const p = path.current
    if (!p) return
    // lifted while still being drawn: fade what is there, do not finish the line first
    p.style.strokeDashoffset = getComputedStyle(p).strokeDashoffset
    p.style.transition = 'opacity .2s'
    p.style.opacity = '0'
    s.mine = false
  }

  useEffect(() => {
    if (!enabled) {
      if (path.current) path.current.style.opacity = '0'
      s.was = null
      return
    }
    if (checked) {
      if (!s.mine) {
        scribble()
        // only animate a change we watched happen, not a task that was already done
        ink(s.was === false && !reduced)
      }
    } else if (s.drag < 2) lift()
    s.was = checked
  }, [checked, enabled])

  useEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(trace)
    ro.observe(el)
    return () => ro.disconnect()
  }, [thickness])

  useEffect(
    () => () => {
      clearTimeout(s.timer)
      s.unswallow?.()
      s.release?.()
    },
    [],
  )

  const draggable = enabled && !!onComplete && !checked

  const down = (e: ReactPointerEvent) => {
    if (!draggable || e.button) return
    s.drag = 1
    s.sx = e.clientX
    s.sy = e.clientY
    // follow the press on the window: a fast pull can be off the text before its first move arrives
    s.release?.()
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    s.release = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      s.release = null
    }
  }

  const move = (e: PointerEvent) => {
    const el = box.current
    const p = path.current
    if (!s.drag || !el || !p) return
    if (!e.buttons) return up(e)
    const r = el.getBoundingClientRect()
    if (s.drag === 1) {
      if (Math.abs(e.clientX - s.sx) < 6) return
      s.drag = 2
      s.pts.length = 0
      s.lo = s.hi = s.sx
      add(s.sx, s.sy, r) // the line starts at the press, however far the first move jumped
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* the pointer is already gone */
      }
      p.style.transition = 'none'
      p.style.opacity = '1'
      p.style.strokeDashoffset = '0'
    }
    s.lo = Math.min(s.lo, e.clientX)
    s.hi = Math.max(s.hi, e.clientX)
    add(e.clientX, e.clientY, r)
  }

  /** Add a point to the hand-drawn line, kept on the text however far the cursor strays. */
  const add = (cx: number, cy: number, r: DOMRect) => {
    const q = s.pts
    const n = q.length
    const x = clamp((cx - r.left + PAD) / (r.width + PAD * 2), 0, 1)
    const y = clamp((cy - r.top) / r.height, -0.25, 1.25)
    if (n < MAX_POINTS && (!n || Math.hypot((x - q[n - 2]) * r.width, (y - q[n - 1]) * r.height) > 3)) {
      q.push(x, y)
      trace()
    }
  }

  const up = (e: PointerEvent) => {
    const el = box.current
    const drawing = s.drag === 2
    s.drag = 0
    s.release?.()
    if (!drawing || !el) return
    // the press was a drawing, not a click: keep it from toggling a label or checkbox
    s.unswallow?.()
    const eat = (ev: Event) => {
      ev.preventDefault()
      ev.stopPropagation()
      s.unswallow?.() // one drawing, one click
    }
    const timer = window.setTimeout(() => s.unswallow?.(), 60)
    s.unswallow = () => {
      clearTimeout(timer)
      window.removeEventListener('click', eat, true)
      s.unswallow = null
    }
    window.addEventListener('click', eat, true)

    if (e.type === 'pointerup' && onComplete && s.hi - s.lo >= el.offsetWidth * 0.6) {
      s.mine = true
      onComplete()
      // if the app did not accept it, do not leave a line on an open task
      clearTimeout(s.timer)
      s.timer = window.setTimeout(() => {
        if (!live.current && s.drag < 2) lift()
      }, 600)
    } else lift()
  }

  return (
    <span
      ref={box}
      className={className}
      data-antic=""
      onPointerDown={down}
      style={{
        position: 'relative',
        display: 'inline-block',
        isolation: 'isolate',
        ...(draggable ? { touchAction: 'pan-y', userSelect: 'none', WebkitUserSelect: 'none' } : null),
        ...style,
      }}
    >
      {draggable && <span aria-hidden="true" style={{ position: 'absolute', inset: `0 ${-EDGE}px`, zIndex: -1 }} />}
      {children}
      <svg
        aria-hidden="true"
        style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}
      >
        <path
          ref={path}
          pathLength={1}
          fill="none"
          stroke={color}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1 1.1"
          style={{ opacity: 0 }}
        />
      </svg>
    </span>
  )
}
