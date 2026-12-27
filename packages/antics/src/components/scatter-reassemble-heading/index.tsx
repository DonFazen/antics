import { useEffect, useRef, type CSSProperties } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ScatterReassembleHeadingProps extends AnticProps {
  /** The heading. It stays real, selectable text. */
  text?: string
  /** Tag to render. Default `'h2'`. */
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
  /** Colours the letters turn while they are in the air. */
  colors?: string[]
  /** How hard letters are knocked. Default 1. */
  power?: number
  /** Seconds the letters lie about before they hop home. Default 1.2. */
  hold?: number
  /** Pull of gravity, px/s². Default 1500. */
  gravity?: number
  /** Thickness of the flying letters, in px. Default 4. */
  depth?: number
  /** Change this to knock every letter loose from code. */
  burstKey?: unknown
  /** Called when the whole word is back together. */
  onReassemble?: () => void
  className?: string
  style?: CSSProperties
}

interface Letter {
  ch: string
  /** Home, the middle of the glyph box. */
  hx: number
  hy: number
  /** From the middle down to the baseline. */
  base: number
  r: number
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  /** Seconds left loose. Below zero it is on its way home. */
  loose: number
  /** How much of the flying colour shows, 0 to 1. */
  tint: number
}

const TOP = 150
const SIDE = 50
const BELOW = 26
const MAX = 80

/**
 * Swipe across the heading and the letters you hit are knocked flying. They
 * tumble, bounce along the ground, then hop back into the word. Pressing the
 * heading blows it apart from that point.
 */
export function ScatterReassembleHeading({
  text = 'Swipe right through',
  as: Tag = 'h2',
  colors = ['#ff5d73', '#ffb020', '#3ecf8e', '#4aa8ff', '#b07cff'],
  power = 1,
  hold = 1.2,
  gravity = 1500,
  depth = 4,
  burstKey,
  onReassemble,
  className,
  style,
  ...schedule
}: ScatterReassembleHeadingProps) {
  const enabled = useEnabled(schedule)
  const real = useRef<HTMLSpanElement | null>(null)
  const s = useRef({ letters: [] as Letter[], font: '', ink: '', px: -1e4, py: -1e4, was: false, burst: false, key: burstKey }).current

  /** Read where every glyph sits, straight from the real text. */
  const measure = (ctx: CanvasRenderingContext2D, canvas: HTMLElement) => {
    s.letters = []
    const el = real.current
    const node = el?.firstChild
    if (!el || !node) return
    const css = getComputedStyle(el)
    s.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
    ctx.font = s.font
    const m = ctx.measureText('x')
    const shift = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2
    const at = canvas.getBoundingClientRect()
    const range = document.createRange()
    let i = 0
    for (const ch of text) {
      range.setStart(node, i)
      range.setEnd(node, (i += ch.length))
      const b = range.getBoundingClientRect()
      if (!ch.trim() || s.letters.length >= MAX) continue
      const hx = b.left - at.left + b.width / 2
      const hy = b.top - at.top + b.height / 2
      s.letters.push({ ch, hx, hy, base: shift, r: Math.max(b.width, b.height * 0.55) * 0.45, x: hx, y: hy, vx: 0, vy: 0, a: 0, va: 0, loose: 0, tint: 0 })
    }
  }
  const away = (l: Letter) => l.tint > 0
  const show = (on: boolean) => {
    const el = real.current
    if (!el) return
    el.style.color = on ? '' : 'transparent'
    el.style.userSelect = on ? '' : 'none' // selected text would show through the hidden letters
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    if (!s.letters.some(away)) {
      show(true)
      measure(ctx, canvas)
      s.ink = real.current ? getComputedStyle(real.current).color : '#fff'
    }
    const { letters } = s
    const ground = h - BELOW

    /** Knock one letter loose. */
    const knock = (l: Letter, vx: number, vy: number, i: number) => {
      l.tint = Math.max(l.tint, 0.01)
      l.loose = hold + i * 0.05 + rand(0, 0.15)
      if (reduced) return
      l.vx = clamp(vx * power, -900, 900)
      l.vy = clamp(vy * power, -760, 300)
      l.va = clamp(vx / 60 + rand(-5, 5), -16, 16)
    }

    // a fast pointer can cross several letters in one frame: test the whole path
    const speed = Math.hypot(pointer.vx, pointer.vy)
    const dx = pointer.x - s.px
    const dy = pointer.y - s.py
    if (s.px > -1e3 && speed > 260) {
      letters.forEach((l, i) => {
        if (l.loose > hold - 0.12) return // already hit by this swipe
        const k = clamp(((l.x - s.px) * dx + (l.y - s.py) * dy) / (dx * dx + dy * dy || 1), 0, 1)
        const ox = l.x - s.px - dx * k
        const oy = l.y - s.py - dy * k
        const d = Math.hypot(ox, oy)
        if (d > l.r * 1.5 + 4) return
        knock(l, pointer.vx * 0.2 + (ox / (d + 1)) * 120 + rand(-230, 230), pointer.vy * 0.4 - rand(240, 560), i)
      })
    }
    s.px = pointer.x
    s.py = pointer.y

    const pressed = pointer.down && !s.was
    s.was = pointer.down
    if (s.burst || (pressed && letters.some((l) => Math.hypot(pointer.x - l.x, pointer.y - l.y) < l.r + 8))) {
      const cx = s.burst ? w / 2 : pointer.x
      const cy = s.burst ? ground : pointer.y + 14
      letters.forEach((l, i) => {
        const d = Math.hypot(l.x - cx, l.y - cy) + 20
        const push = s.burst ? 560 : 620 * Math.exp(-d / 170)
        if (push > 60) knock(l, ((l.x - cx) / d) * push + rand(-70, 70), -push * rand(0.7, 1.2), i)
      })
    }
    s.burst = false
    if (!letters.some(away)) return false

    show(false)
    const steps = dt > 0.017 ? 2 : 1
    const q = dt / steps
    for (let n = 0; n < steps; n++) {
      for (const l of letters) {
        if (!away(l)) continue
        l.loose -= q
        if (reduced) {
          l.tint = l.loose > 0 ? 1 : 0
          continue
        }
        if (l.loose > 0) {
          l.tint = Math.min(1, l.tint + q * 8)
          l.vy += gravity * q
          l.x += l.vx * q
          l.y += l.vy * q
          l.a += l.va * q
          if (l.x < l.r || l.x > w - l.r) {
            l.x = clamp(l.x, l.r, w - l.r)
            l.vx *= -0.6
          }
          if (l.y > ground - l.r) {
            l.y = ground - l.r
            l.vy = l.vy > 90 ? l.vy * -0.45 : 0
            l.vx *= Math.exp(-5 * q)
            l.va = lerp(l.va, l.vx / l.r, 0.3)
          }
        } else {
          // spring home, unwinding to the nearest upright angle
          const up = Math.round(l.a / TAU) * TAU
          l.vx += ((l.hx - l.x) * 190 - l.vx * 17) * q
          l.vy += ((l.hy - l.y) * 190 - l.vy * 17) * q
          l.va += ((up - l.a) * 190 - l.va * 17) * q
          l.x += l.vx * q
          l.y += l.vy * q
          l.a += l.va * q
          l.tint = Math.max(0.01, l.tint - q * 2.2)
          if (l.tint < 0.02 && Math.hypot(l.hx - l.x, l.hy - l.y) < 0.4 && Math.hypot(l.vx, l.vy) < 8 && Math.abs(up - l.a) < 0.01) {
            l.x = l.hx
            l.y = l.hy
            l.a = l.va = l.vx = l.vy = l.tint = 0
          }
        }
      }
      // letters in the air shoulder each other aside
      for (let i = 0; i < letters.length; i++) {
        const a = letters[i]
        if (a.loose <= 0 || reduced) continue
        for (let j = i + 1; j < letters.length; j++) {
          const b = letters[j]
          if (b.loose <= 0) continue
          const ex = b.x - a.x
          const ey = b.y - a.y
          const d = Math.hypot(ex, ey) || 1
          const lap = (a.r + b.r) * 0.8 - d
          if (lap <= 0) continue
          const nx = ex / d
          const ny = ey / d
          const into = Math.max(0, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * 0.7
          a.x -= nx * lap * 0.3
          a.y -= ny * lap * 0.3
          b.x += nx * lap * 0.3
          b.y += ny * lap * 0.3
          a.vx -= nx * into
          a.vy -= ny * into
          b.vx += nx * into
          b.vy += ny * into
        }
      }
    }

    ctx.font = s.font
    ctx.textAlign = 'center'
    letters.forEach((l, i) => {
      const color = colors[i % colors.length] ?? s.ink
      const glyph = (fill: string, off: number, alpha = 1) => {
        ctx.save()
        ctx.translate(l.x + off * 0.4, l.y + off)
        ctx.rotate(l.a)
        ctx.globalAlpha = alpha
        ctx.fillStyle = fill
        ctx.fillText(l.ch, 0, l.base)
        ctx.restore()
      }
      if (l.tint) {
        if (l.y < ground && !reduced) {
          // a soft shadow on the ground tells how high it is
          ctx.globalAlpha = 0.28 * l.tint * clamp(1 - (ground - l.y) / 220, 0, 1)
          ctx.fillStyle = '#000'
          ctx.beginPath()
          ctx.ellipse(l.x, ground + 2, l.r, 3, 0, 0, TAU)
          ctx.fill()
          ctx.globalAlpha = 1
        }
        for (let d = Math.round(depth * l.tint); d > 0; d--) {
          glyph(color, d)
          glyph('#000', d, 0.42)
        }
      }
      glyph(s.ink, 0)
      if (l.tint) glyph(color, 0, l.tint)
    })
    if (letters.some(away)) return
    ctx.clearRect(0, 0, w, h)
    show(true)
    onReassemble?.()
    return false
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (s.key === burstKey) return
    s.key = burstKey
    s.burst = true
    wake()
  }, [burstKey])

  // new wording or switched off: forget the old letters
  useEffect(() => {
    s.letters = []
    wake()
    return () => {
      s.letters = []
      show(true)
    }
  }, [text, enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      <Tag style={{ margin: 0, font: 'inherit', letterSpacing: 'inherit' }}>
        <span ref={real}>{text}</span>
      </Tag>
    </AnticHost>
  )
}
