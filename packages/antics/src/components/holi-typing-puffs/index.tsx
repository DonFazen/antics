import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import {
  AnticHost,
  TAU,
  clamp,
  prefersReducedMotion,
  rand,
  useAnticCanvas,
  useEnabled,
  type AnticProps,
  type Frame,
} from '../../core'

export interface HoliTypingPuffsProps extends AnticProps {
  /** A text input, textarea, or a box that contains one. */
  children: ReactNode
  /** Powder colours, used in turn: one per word. */
  colors?: string[]
  /** How deep the settled dust line can get, in px. Default 7. */
  maxDust?: number
  /** Keep the dust this far from the left and right ends (for rounded corners). Default 10. */
  inset?: number
  /** Open with a short run of puffs so the box starts out dusted. Default true. */
  greet?: boolean
  className?: string
  style?: CSSProperties
}

interface Grain {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  /** Index into `colors`. */
  c: number
  /** Above 0: a soft cloud that fades out. 0: a grain that falls. */
  life: number
  /** For a grain: 1 settles on the line, 2 was wiped off and falls past it. */
  max: number
}

const TOP = 48 // canvas reach above the element
const SIDE = 14
const BOTTOM = 16
const STEP = 3 // width of one dust column
const MAX_GRAINS = 150
const GULAL = ['#ff3f8e', '#ffb81f', '#25d0a2', '#4b8dff', '#b267ff']

/**
 * Every keystroke puffs coloured powder out of the caret, a new colour for
 * each word. It settles as a dust line along the bottom edge of the box, and
 * the cursor can wipe it off.
 */
export function HoliTypingPuffs({
  children,
  colors = GULAL,
  maxDust = 7,
  inset = 10,
  greet = true,
  className,
  style,
  ...schedule
}: HoliTypingPuffsProps) {
  const enabled = useEnabled(schedule)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    h: null as Float32Array | null,
    c: new Uint8Array(0),
    grains: [] as Grain[],
    word: 0,
    hello: 0,
    helloT: 0.25,
    x0: 0,
    cap: maxDust,
    /** Cursor position last frame: dust is wiped along the whole stretch it covered. */
    qx: -1e4,
    qy: 0,
  }).current

  const puff = (x: number, y: number, c: number, n: number) => {
    const g = s.grains
    for (let i = 0; i < n + 2 && g.length < MAX_GRAINS; i++) {
      if (i < n) {
        const a = rand(-3, -0.14) // anywhere in the upper half
        const sp = rand(30, 135)
        g.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, r: rand(1, 2.5), c, life: 0, max: 1 })
      } else {
        const max = rand(0.5, 0.9)
        g.push({ x: x + rand(-4, 4), y: y + rand(-4, 2), vx: rand(-28, 28), vy: rand(-50, -12), r: rand(5, 8), c, life: max, max })
      }
    }
  }

  /** Add powder to the dust line at canvas x. False if it missed the line. */
  const settle = (x: number, r: number, c: number) => {
    const H = s.h
    const j = Math.round((x - s.x0) / STEP)
    if (!H || j < 0 || j >= H.length) return false
    for (let d = -2; d <= 2; d++) {
      const k = j + d
      if (k < 0 || k >= H.length) continue
      H[k] = Math.min(s.cap, H[k] + r * (0.6 - Math.abs(d) * 0.2))
      s.c[k] = c
    }
    return true
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const x0 = SIDE + inset
    const span = w - x0 * 2
    if (span <= 0) return
    const n = Math.ceil(span / STEP) + 1
    if (!s.h || s.h.length !== n) {
      s.h = new Float32Array(n)
      s.c = new Uint8Array(n)
    }
    const H = s.h
    const C = s.c
    const floor = h - BOTTOM - 1
    const midY = (TOP + h - BOTTOM) / 2
    s.x0 = x0
    s.cap = maxDust
    ctx.clearRect(0, 0, w, h)

    /* opening: a run of puffs across the box, or still bands of dust */
    if (greet && s.hello < 6) {
      if (reduced) {
        for (let j = 0; j < n; j++) {
          H[j] = maxDust * (0.5 + 0.28 * Math.sin(j * 0.21) + 0.14 * Math.sin(j * 0.57))
          C[j] = (j * 6) / n
        }
        s.hello = 6
      } else if ((s.helloT -= dt) <= 0) {
        puff(x0 + span * (0.1 + 0.16 * s.hello), midY, s.hello, 7)
        s.hello++
        s.helloT = 0.11
      }
    }

    /* the cursor wipes dust off and kicks a little of it back up */
    const px = pointer.x
    const mx = s.qx < -1e3 ? 0 : px - s.qx
    const my = s.qx < -1e3 ? 0 : pointer.y - s.qy
    s.qx = px
    s.qy = pointer.y
    const moved = Math.hypot(mx, my)
    // work along the stretch in short steps, so a pass wipes the same at any speed
    const steps = Math.min(400, Math.ceil(moved / 6))
    for (let i = 0; i < steps && Math.hypot(pointer.vx, pointer.vy) > 40; i++) {
      const u = i / steps
      if (Math.abs(pointer.y - my * u - floor + 2) >= 14) continue
      const x = px - mx * u
      const j0 = Math.round((x - x0) / STEP)
      let got = 0
      let c = 0
      for (let d = -4; d <= 4; d++) {
        const j = j0 + d
        if (j < 0 || j >= n) continue
        const cut = H[j] < 0.3 ? H[j] : H[j] * (1 - Math.abs(d) / 5) * (moved / steps) * 0.11
        H[j] -= cut
        got += cut
        if (cut > 0.01) c = C[j]
      }
      if (got > 0.4 && !reduced && s.grains.length < MAX_GRAINS) {
        s.grains.push({
          x,
          y: floor - 2,
          vx: pointer.vx * 0.35 + rand(-40, 40),
          vy: -rand(50, 130),
          r: clamp(got * 0.4, 0.9, 2.2),
          c,
          life: 0,
          max: 2,
        })
      }
    }

    drawDust(ctx, H, C, colors, x0, floor)

    /* powder in the air */
    const g = s.grains
    for (let i = g.length - 1; i >= 0; i--) {
      const p = g[i]
      let gone = false
      if (p.max < 1 || p.life > 0) {
        // cloud: swells and fades where it is
        p.life -= dt
        p.r += 16 * dt
        gone = p.life <= 0
        ctx.globalAlpha = Math.max(0, p.life / p.max) * 0.22
      } else {
        p.vy += 230 * dt
        gone = (p.max === 1 && p.vy > 0 && p.y >= floor - H[clamp(Math.round((p.x - x0) / STEP), 0, n - 1)] && settle(p.x, p.r, p.c)) || p.y > h + 4
        ctx.globalAlpha = 0.9
      }
      const drag = 1 - 2.6 * dt
      p.vx *= drag
      p.vy *= drag
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (gone) {
        g[i] = g[g.length - 1]
        g.pop()
        continue
      }
      ctx.fillStyle = colors[p.c % colors.length]
      ctx.beginPath()
      ctx.arc(p.x, p.y, Math.max(p.r, 0.8), 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    return !reduced && (g.length > 0 || (greet && s.hello < 6))
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // Typing anywhere inside the wrapper puffs at the caret.
  useEffect(() => {
    const host = hostRef.current
    if (!enabled || !host) return
    const onInput = (e: Event) => {
      const el = e.target as HTMLInputElement
      const cv = ref.current
      const ctx = cv?.getContext('2d')
      if (!cv || !ctx || !el.getBoundingClientRect) return
      const r = el.getBoundingClientRect()
      const c = cv.getBoundingClientRect()
      let x = r.left + r.width / 2
      const at = el.selectionStart
      if (typeof at === 'number') {
        // measure the text before the caret in the field's own font
        const cs = getComputedStyle(el)
        const pad = parseFloat(cs.paddingLeft) || 0
        const text = el.value.slice(0, at)
        ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
        let tw = ctx.measureText(text.slice(text.lastIndexOf('\n') + 1)).width
        if (el.tagName === 'TEXTAREA') tw %= Math.max(1, el.clientWidth - pad * 2)
        x = r.left + pad + (parseFloat(cs.borderLeftWidth) || 0) + tw - el.scrollLeft
      }
      x = clamp(x, r.left + 4, r.right - 4) - c.left
      const { data, inputType = '' } = e as InputEvent
      if (prefersReducedMotion()) settle(x, 3, s.word)
      else puff(x, r.top + r.height / 2 - c.top, s.word, inputType.startsWith('delete') ? 3 : 6)
      // the next word gets the next colour
      if (/\s$/.test(data ?? '') || /Break|Paragraph/.test(inputType)) s.word = (s.word + 1) % 250
      wake()
    }
    host.addEventListener('input', onInput)
    return () => host.removeEventListener('input', onInput)
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={hostRef} bleed={[TOP, SIDE, BOTTOM, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** The settled line: one filled shape per run of same-coloured columns. */
function drawDust(ctx: CanvasRenderingContext2D, H: Float32Array, C: Uint8Array, colors: string[], x0: number, floor: number) {
  const n = H.length
  const top = (k: number) => floor - H[k] * Math.min(1, Math.min(k, n - 1 - k) / 3) // taper to the ends
  ctx.globalAlpha = 0.92
  for (let j = 0; j < n; ) {
    const c = C[j]
    let k = j
    ctx.beginPath()
    ctx.moveTo(x0 + j * STEP, floor)
    while (k < n && C[k] === c) ctx.lineTo(x0 + k * STEP, top(k++))
    // reach to the next run's first column so neighbours meet without a gap
    const end = Math.min(k, n - 1)
    ctx.lineTo(x0 + end * STEP, top(end))
    ctx.lineTo(x0 + end * STEP, floor)
    ctx.fillStyle = colors[c % colors.length]
    ctx.fill()
    j = k
  }
  ctx.globalAlpha = 1
}
