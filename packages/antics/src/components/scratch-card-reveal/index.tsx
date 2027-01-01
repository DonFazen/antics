import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface ScratchCardRevealProps extends AnticProps {
  /** The reward or result hidden under the foil. */
  children: ReactNode
  /** Called once, when enough foil has been scratched off and the rest falls away. */
  onReveal?: () => void
  /** Change this to lay fresh foil over the content again. */
  resetKey?: number | string
  /** Set true to drop the foil without scratching (for example from a "Reveal" button). */
  revealed?: boolean
  /** Share of the foil (0 to 1) that must be scratched before the rest falls away. Default 0.6. */
  threshold?: number
  /** Scratch radius in px. Default 16. */
  brush?: number
  /** Foil colour. Default silver. */
  foil?: string
  /** Text printed on the foil. Default "Scratch here". */
  label?: string
  /** Corner radius of the foil in px; match the element you wrap. Default 12. */
  radius?: number
  /** Gap in px (up to 66) to the element below; shavings pile up on its top edge. Omit and they fall away. */
  ledge?: number
  /** How many shavings fly. Default `'medium'`. */
  intensity?: 'low' | 'medium' | 'high'
  className?: string
  style?: CSSProperties
}

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  vr: number
  w: number
  rest: boolean
}

const SIDE = 16 // canvas reach to each side of the element
const DROP = 72 // and below it, where shavings fall
const COLS = 64 // coverage grid, fine enough that the count matches what the eye sees
const ROWS = 32
const MAX_BITS = 140
const PILE = 64 // columns the resting shavings stack in
const RATE = { low: 0.5, medium: 1, high: 1.7 } // shavings per 1/128 of the foil
const NEVER = {} // "no foil painted yet", distinct from any resetKey

/**
 * Covers what you wrap with scratch-off foil. Press and drag to scratch;
 * shavings fall and collect on the element below, and once enough is gone
 * the rest of the foil crumbles away.
 */
export function ScratchCardReveal({
  children,
  onReveal,
  resetKey,
  revealed = false,
  threshold = 0.6,
  brush = 16,
  foil = '#b9c1cf',
  label = 'Scratch here',
  radius = 12,
  ledge,
  intensity = 'medium',
  className,
  style,
  ...schedule
}: ScratchCardRevealProps) {
  const enabled = useEnabled(schedule)
  const [mounted, setMounted] = useState(false)
  /** The `resetKey` whose foil is on screen. Until it matches, the content stays hidden. */
  const [painted, setPainted] = useState<unknown>(NEVER)
  const content = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    /** Scratch strokes as x, y fractions of the card; NaN lifts the pen. Only strokes that clear foil are kept, so the grid bounds the list. */
    pts: [] as number[],
    grid: new Uint8Array(COLS * ROWS),
    cleared: 0,
    done: false,
    alpha: 1,
    bits: [] as Bit[],
    pile: new Uint8Array(PILE),
    pen: false,
    /** The last pen position ended a kept stroke. */
    kept: false,
    lx: 0,
    ly: 0,
    owed: 0,
    key: NEVER as unknown,
    painted: NEVER as unknown,
    sheen: null as CanvasGradient | null,
    sw: 0,
    sh: 0,
  }).current

  // Fresh foil. Done while rendering, so the frame that paints it and the content it covers always agree.
  if (s.key !== resetKey) {
    s.key = resetKey
    s.pts.length = s.bits.length = s.cleared = s.owed = 0
    s.grid.fill(0)
    s.pile.fill(0)
    s.done = s.pen = s.kept = false
    s.alpha = 1
  }

  const shave = (x: number, y: number, vx: number, share: number) => {
    s.owed = Math.min(s.owed + RATE[intensity] * share, 3)
    for (; s.owed >= 1 && s.bits.length < MAX_BITS; s.owed--) {
      s.bits.push({
        x: SIDE + x + rand(-6, 6),
        y: y + rand(-6, 6),
        vx: clamp(vx * 0.12, -120, 120) + rand(-55, 55),
        vy: rand(-120, -20),
        r: rand(0, 6.3),
        vr: rand(-10, 10),
        w: rand(3, 6.5),
        rest: false,
      })
    }
  }

  /** Mark the grid cells under the brush; newly cleared cells shed shavings. */
  const scratch = (x: number, y: number, cw: number, ch: number, vx: number, quiet: boolean) => {
    const cx = cw / COLS
    const cy = ch / ROWS
    for (let gy = Math.max(0, ((y - brush) / cy) | 0); gy < ROWS && gy * cy < y + brush; gy++) {
      for (let gx = Math.max(0, ((x - brush) / cx) | 0); gx < COLS && gx * cx < x + brush; gx++) {
        const j = gy * COLS + gx
        const dx = (gx + 0.5) * cx - x
        const dy = (gy + 0.5) * cy - y
        if (s.grid[j] || dx * dx + dy * dy > brush * brush) continue
        s.grid[j] = 1
        s.cleared++
        if (!quiet) shave(x, y, vx, 128 / (COLS * ROWS))
      }
    }
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const cw = w - SIDE * 2
    const ch = h - DROP
    if (cw <= 0 || ch <= 0) return false
    const px = pointer.x - SIDE
    const py = pointer.y

    /* scratching */
    if (!s.done && pointer.down) {
      const fresh = !s.pen
      const moved = Math.hypot(px - s.lx, py - s.ly)
      if (fresh || moved > 3) {
        // follow the pen outside the card too, so a stroke that leaves or enters fast still reaches the edge
        const had = s.cleared
        const steps = fresh ? 0 : Math.ceil(moved / 4)
        for (let k = 0; k <= steps; k++) {
          const u = steps ? k / steps : 1
          scratch(lerp(s.lx, px, u), lerp(s.ly, py, u), cw, ch, pointer.vx, reduced)
        }
        const keep = s.cleared > had
        if (keep) {
          if (!s.kept) s.pts.push(NaN, 0, (fresh ? px : s.lx) / cw, (fresh ? py : s.ly) / ch)
          if (!fresh) s.pts.push(px / cw, py / ch)
        }
        s.kept = keep
        s.lx = px
        s.ly = py
      }
      s.pen = true
    } else s.pen = false

    const enough = s.cleared >= threshold * COLS * ROWS
    if (!s.done && (enough || revealed)) {
      s.done = true
      // the rest of the foil crumbles
      for (let j = 0; j < COLS * ROWS && !reduced; j++) {
        if (!s.grid[j] && Math.random() < 38 / (COLS * ROWS)) shave(((j % COLS) + 0.5) * (cw / COLS), (((j / COLS) | 0) + 0.5) * (ch / ROWS), 0, 1)
      }
      if (enough) onReveal?.()
    }
    lock(!s.done)
    if (s.done) s.alpha = reduced ? 0 : Math.max(0, s.alpha - dt * 3.5)

    /* foil, with the scratches cut out of it */
    ctx.clearRect(0, 0, w, h)
    if (s.alpha > 0) {
      if (!s.sheen || s.sw !== cw || s.sh !== ch) {
        const g = ctx.createLinearGradient(SIDE, 0, SIDE + cw, ch)
        g.addColorStop(0, 'rgba(255,255,255,.45)')
        g.addColorStop(0.35, 'rgba(255,255,255,0)')
        g.addColorStop(0.62, 'rgba(0,0,0,.14)')
        g.addColorStop(1, 'rgba(255,255,255,.3)')
        s.sheen = g
        s.sw = cw
        s.sh = ch
      }
      ctx.save()
      ctx.beginPath()
      if (ctx.roundRect) ctx.roundRect(SIDE, 0, cw, ch, radius)
      else ctx.rect(SIDE, 0, cw, ch)
      ctx.clip()
      ctx.globalAlpha = s.alpha
      ctx.fillStyle = foil
      ctx.fillRect(SIDE, 0, cw, ch)
      ctx.fillStyle = s.sheen
      ctx.fillRect(SIDE, 0, cw, ch)
      ctx.beginPath()
      for (let x = -ch; x < cw; x += 12) {
        ctx.moveTo(SIDE + x, ch)
        ctx.lineTo(SIDE + x + ch, 0)
      }
      ctx.strokeStyle = 'rgba(255,255,255,.16)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.fillStyle = 'rgba(0,0,0,.42)'
      ctx.font = '600 12px system-ui,sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label.toUpperCase(), SIDE + cw / 2, ch / 2)

      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'destination-out'
      ctx.strokeStyle = '#000' // fully opaque, so a scratch removes all of the foil
      ctx.lineWidth = brush * 2
      ctx.lineCap = ctx.lineJoin = 'round'
      ctx.beginPath()
      let up = true
      for (let i = 0; i < s.pts.length; i += 2) {
        if (Number.isNaN(s.pts[i])) {
          up = true
          continue
        }
        const x = SIDE + s.pts[i] * cw
        const y = s.pts[i + 1] * ch
        if (up) {
          ctx.moveTo(x, y)
          ctx.lineTo(x + 0.01, y) // a tap still leaves a dot
          up = false
        } else ctx.lineTo(x, y)
      }
      ctx.stroke()
      ctx.restore()
    }
    if (s.painted !== resetKey) {
      s.painted = resetKey
      setPainted(resetKey)
    }

    /* shavings */
    let moving = s.done && s.alpha > 0
    const floor = ledge === undefined ? 1e9 : ch + clamp(ledge, 0, DROP - 6)
    const drag = Math.exp(-2.5 * dt)
    ctx.fillStyle = foil
    ctx.strokeStyle = 'rgba(0,0,0,.28)'
    ctx.lineWidth = 0.5
    for (let i = s.bits.length - 1; i >= 0; i--) {
      const b = s.bits[i]
      if (!b.rest) {
        moving = true
        b.vx *= drag
        b.vy = b.vy * drag + 640 * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.r += b.vr * dt
        if (b.y >= floor && b.x >= SIDE && b.x <= SIDE + cw) {
          // lands on the element below and stacks on what is already there
          const c = clamp((((b.x - SIDE) / cw) * PILE) | 0, 0, PILE - 1)
          b.y = floor - 1 - s.pile[c] * 1.3
          if (s.pile[c] < 6) s.pile[c]++
          b.rest = true
          b.r = rand(-0.3, 0.3)
        } else if (b.y > h + 6) {
          s.bits[i] = s.bits[s.bits.length - 1]
          s.bits.pop()
          continue
        }
      }
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(b.r)
      ctx.globalAlpha = b.rest ? 1 : clamp((h - b.y) / 30, 0, 1)
      ctx.fillRect(-b.w / 2, -1, b.w, 2)
      ctx.strokeRect(-b.w / 2, -1, b.w, 2)
      ctx.restore()
    }
    return moving
  }

  /** What is under the foil cannot be selected by a stroke that started outside the card. */
  const lock = (on: boolean) => {
    const st = content.current?.style
    st?.setProperty('user-select', on ? 'none' : '')
    st?.setProperty('-webkit-user-select', on ? 'none' : '')
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => setMounted(true), [])

  useEffect(() => wake(), [resetKey, revealed, enabled])

  // Stop the press from selecting text or scrolling, but only when it lands on foil.
  useEffect(() => {
    if (!enabled) return lock(false)
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const c = ref.current
      const p = 'touches' in e ? e.touches[0] : e
      if (!c || !p || s.done) return
      const r = c.getBoundingClientRect()
      const x = p.clientX - r.left - SIDE
      const y = p.clientY - r.top
      if (x >= 0 && y >= 0 && x <= r.width - SIDE * 2 && y <= r.height - DROP) e.preventDefault()
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
    }
  }, [enabled])

  // Keep the content out of sight until the foil has been painted over it.
  const hide = painted !== resetKey && (enabled || !mounted)

  return (
    <AnticHost canvasRef={ref} bleed={[0, SIDE, DROP, SIDE]} className={className} style={style}>
      <div ref={content} style={{ display: 'contents', visibility: hide ? 'hidden' : undefined }}>{children}</div>
    </AnticHost>
  )
}
