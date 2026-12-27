import { useEffect, useRef, type CSSProperties } from 'react'
import { AnticHost, TAU, clamp, lerp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface MeltingLetterDripProps extends AnticProps {
  /** The words. They stay real, selectable text. */
  text?: string
  /** Tag to render. Default `'h2'`. */
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
  /** Colour the letters turn as they soften. */
  meltColor?: string
  /** Width of the hot spot under the pointer, in px. Default 70. */
  radius?: number
  /** How fast letters melt. Default 1. */
  speed?: number
  /** How far the longest drips run, in px. Default 60. */
  dripLength?: number
  /** How quickly they set again once you leave. Default 1. */
  recover?: number
  className?: string
  style?: CSSProperties
}

/** One line of text, as 1 px wide strips that can each sag on their own. */
interface Line {
  top: number
  base: number
  /** Ink above and below, per strip. `bot` is 0 where there is no ink. */
  up: Float32Array
  bot: Float32Array
  /** Ink thickness smeared sideways: the shape of the puddle. */
  soft: Float32Array
  /** Melt per strip, 0 to 1, and its speed. */
  m: Float32Array
  v: Float32Array
  drips: Drip[]
}
interface Drip {
  x: number
  /** Share of `dripLength`. */
  len: number
  r: number
  /** A drop that has let go: distance fallen, or -1. */
  fall: number
  wait: number
}

const PAD = 14
const BELOW = 120

/**
 * Hold the pointer over a word and its letters soften, sag and run in long
 * drips until they are a puddle on the line. Move away and they pull
 * themselves back up into shape with a wobble.
 */
export function MeltingLetterDrip({
  text = 'Too hot to handle',
  as: Tag = 'h2',
  meltColor = '#ff4f81',
  radius = 70,
  speed = 1,
  dripLength = 60,
  recover = 1,
  className,
  style,
  ...schedule
}: MeltingLetterDripProps) {
  const enabled = useEnabled(schedule)
  const real = useRef<HTMLSpanElement | null>(null)
  const s = useRef({ lines: [] as Line[], pic: null as HTMLCanvasElement | null, ink: '', scale: 1, stale: true, w: 0 }).current

  const show = (on: boolean) => {
    const el = real.current
    if (!el) return
    el.style.color = on ? '' : 'transparent'
    el.style.userSelect = on ? '' : 'none' // selected text would show through the hidden letters
  }

  /** Photograph the text and note where the ink is in every strip. */
  const measure = (canvas: HTMLCanvasElement, w: number) => {
    s.lines = []
    const el = real.current
    const node = el?.firstChild
    if (!el || !node) return
    show(true)
    const css = getComputedStyle(el)
    s.ink = css.color
    s.scale = canvas.width / w
    const pic = (s.pic ??= document.createElement('canvas'))
    pic.width = canvas.width
    pic.height = canvas.height
    const c = pic.getContext('2d', { willReadFrequently: true })!
    c.scale(s.scale, s.scale)
    c.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
    c.fillStyle = s.ink
    const size = parseFloat(css.fontSize)
    const f = c.measureText('x')
    const at = canvas.getBoundingClientRect()
    const range = document.createRange()
    const seeds: [Line, number, number][] = []
    let line: Line | undefined
    let i = 0
    for (const ch of text) {
      range.setStart(node, i)
      range.setEnd(node, (i += ch.length))
      const b = range.getBoundingClientRect()
      if (!b.width || !ch.trim()) continue
      const base = b.top - at.top + (b.height + f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2
      if (!line || Math.abs(base - line.base) > size / 2) {
        const n = () => new Float32Array(Math.ceil(w))
        line = { top: base - size, base, up: n(), bot: n(), soft: n(), m: n(), v: n(), drips: [] }
        s.lines.push(line)
      }
      c.fillText(ch, b.left - at.left, base)
      seeds.push([line, b.left - at.left, b.width])
    }
    for (const l of s.lines) {
      const y0 = Math.max(0, Math.floor((l.top - 6) * s.scale))
      const rows = Math.min(pic.height - y0, Math.ceil(size * 1.45 * s.scale))
      const { data } = c.getImageData(0, y0, pic.width, rows)
      const thick = new Float32Array(l.m.length)
      for (let x = 0; x < l.m.length; x++) {
        const px = Math.min(pic.width - 1, Math.floor((x + 0.5) * s.scale))
        let count = 0
        for (let y = 0; y < rows; y++) {
          if (data[(y * pic.width + px) * 4 + 3] < 40) continue
          if (!count++) l.up[x] = (y0 + y) / s.scale
          l.bot[x] = (y0 + y + 1) / s.scale
        }
        thick[x] = count / s.scale
      }
      const reach = Math.round(size * 0.22)
      for (let x = 0; x < thick.length; x++) {
        let sum = 0
        for (let d = -reach; d <= reach; d++) sum += (thick[x + d] || 0) * (reach + 1 - Math.abs(d))
        l.soft[x] = (sum / (reach + 1) ** 2) * 0.62
      }
    }
    // one or two drips under each letter, always in the same places
    seeds.forEach(([l, x, width], k) => {
      const n = width > size * 0.45 ? 2 : 1
      for (let j = 0; j < n; j++) {
        const q = ((k * 7 + j * 3) % 10) / 10
        l.drips.push({ x: x + width * (n > 1 ? 0.22 + j * 0.52 : 0.5), len: 0.3 + 0.7 * q, r: size * (0.045 + 0.03 * (1 - q)), fall: -1, wait: q * 0.8 })
      }
    })
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const resting = !s.lines.some((l) => l.m.some((m) => m !== 0))
    if (s.stale || s.w !== w || resting) {
      measure(canvas, w)
      s.stale = false
      s.w = w
    }
    const { lines, pic } = s
    if (!pic || !lines.length) return false

    let busy = false
    for (const l of lines) {
      const size = l.base - l.top
      const near = pointer.inside && pointer.y > l.top - 12 && pointer.y < l.base + size * 0.5
      for (let x = 0; x < l.m.length; x++) {
        const heat = near ? clamp(1.25 - Math.abs(x - pointer.x) / radius, 0, 1) : 0
        if (reduced) {
          l.m[x] = heat
        } else if (heat > 0) {
          l.v[x] = 0
          l.m[x] = Math.min(1, Math.max(0, l.m[x]) + Math.max(dt, 0.004) * heat * speed * 0.75)
        } else if (l.m[x] || l.v[x]) {
          // setting: an underdamped spring, so letters overshoot and wobble upright
          l.v[x] += (-l.m[x] * 60 * recover - l.v[x] * 7) * dt
          l.m[x] += l.v[x] * dt
          if (Math.abs(l.m[x]) < 0.002 && Math.abs(l.v[x]) < 0.03) l.m[x] = l.v[x] = 0
        }
        if (l.m[x]) busy = true
      }
    }
    show(!busy)
    if (!busy) return false

    const k = s.scale
    for (const l of lines) {
      const { m, up, bot, soft, base } = l
      const size = base - l.top
      const last = m.length - 1
      const ease = (x: number) => (reduced ? 0 : m[x] < 0 ? m[x] * 0.5 : m[x] * m[x] * (1.6 - 0.6 * m[x]))
      /* the letters, sinking strip by strip */
      for (let x = 0; x <= last; x++) {
        if (!bot[x]) continue
        const e = ease(x)
        const t = lerp(up[x], base - soft[x], e)
        const b = lerp(bot[x], Math.max(base, lerp(bot[x], base, 0.7)), Math.max(0, e))
        const sy = Math.floor((up[x] - 1) * k)
        const sh = Math.ceil((bot[x] - up[x] + 2) * k)
        ctx.drawImage(pic, Math.round(x * k), sy, Math.ceil(k), sh, x, t - 1, 1, Math.max(1, b - t + 2))
      }
      /* the puddle they make, rising between them */
      ctx.fillStyle = s.ink
      if (!reduced) {
        ctx.beginPath()
        ctx.moveTo(0, base)
        for (let x = 0; x <= last; x += 2) ctx.lineTo(x, base - soft[x] * Math.max(0, ease(x)))
        for (let x = last; x >= 0; x -= 2) ctx.lineTo(x, base + clamp(soft[x], 0, 6) * Math.max(0, ease(x) - 0.2) * 0.75)
        ctx.fill()
      }
      /* drips: a neck that thins, and a heavy bead at the end */
      for (const d of l.drips) {
        const e = Math.max(0, m[clamp(Math.round(d.x), 0, last)])
        const run = reduced ? 0 : Math.max(0, e - 0.25) * 1.33 * d.len * dripLength
        if (run > 1) {
          const r = d.r * clamp(run / 12, 0.4, 1)
          const y = base + run
          ctx.beginPath()
          ctx.moveTo(d.x - r * 2.6, base - 1)
          ctx.quadraticCurveTo(d.x - r * 0.7, base + 1, d.x - r * 0.62, base + run * 0.45)
          ctx.lineTo(d.x - r, y)
          ctx.arc(d.x, y, r, Math.PI, 0, true)
          ctx.lineTo(d.x + r * 0.62, base + run * 0.45)
          ctx.quadraticCurveTo(d.x + r * 0.7, base + 1, d.x + r * 2.6, base - 1)
          ctx.fill()
        }
        // when it is really hot, drops let go
        if (d.fall < 0 && e > 0.85 && !reduced) {
          d.wait -= dt
          if (d.wait < 0) {
            d.fall = 0
            d.wait = 0.7 + d.len * 1.2
          }
        }
        if (d.fall >= 0) {
          d.fall += dt
          const y = base + run + d.fall * d.fall * 520
          ctx.globalAlpha = clamp((h - 6 - y) / 40, 0, 1)
          ctx.beginPath()
          ctx.ellipse(d.x, y, d.r * 0.85, d.r * 1.25, 0, 0, TAU)
          ctx.fill()
          ctx.globalAlpha = 1
          if (y > h) d.fall = -1
        }
      }
      /* the hotter, the more melt colour */
      ctx.globalCompositeOperation = 'source-atop'
      ctx.fillStyle = meltColor
      const y0 = l.top - size * 0.3
      for (let x = 0; x <= last; x++) {
        if (m[x] <= 0) continue
        ctx.globalAlpha = Math.min(1, m[x] * 1.5)
        ctx.fillRect(x, y0, 1, l === lines[lines.length - 1] ? h - y0 : size * 1.6)
      }
      ctx.globalCompositeOperation = 'source-over'
      /* wet shine */
      ctx.strokeStyle = ctx.fillStyle = '#fff'
      ctx.lineCap = 'round'
      for (const d of l.drips) {
        const x = clamp(Math.round(d.x), 0, last)
        const e = reduced ? 0 : Math.max(0, m[x])
        if (e < 0.4) continue
        ctx.globalAlpha = (e - 0.4) * 0.95
        ctx.lineWidth = 1.6
        ctx.beginPath()
        const y = base - soft[x] * ease(x) + 3.5
        ctx.moveTo(d.x - 5, y + 0.8)
        ctx.quadraticCurveTo(d.x, y - 0.6, d.x + 4, y)
        ctx.stroke()
        const run = (e - 0.25) * 1.33 * d.len * dripLength
        ctx.beginPath()
        ctx.arc(d.x - d.r * 0.35, base + run - d.r * 0.2, d.r * 0.28, 0, TAU)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }
    return reduced ? false : undefined
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    s.stale = true
    wake()
    return () => {
      s.lines = []
      show(true)
    }
  }, [text, enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[PAD, PAD, BELOW, PAD]} className={className} style={style}>
      <Tag style={{ margin: 0, font: 'inherit', letterSpacing: 'inherit' }}>
        <span ref={real}>{text}</span>
      </Tag>
    </AnticHost>
  )
}
