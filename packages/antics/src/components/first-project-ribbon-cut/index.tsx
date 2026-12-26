import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface FirstProjectRibbonCutProps extends AnticProps {
  /** The card the ribbon is tied across. */
  children: ReactNode
  /** Ribbon colour. Default `"#e11d48"`. */
  color?: string
  /** Colour of the edge lines, the knot and the scissor handles. Default `"#ffd166"`. */
  trim?: string
  /** Ribbon width in px. Default 34. */
  thickness?: number
  /** Where it crosses the card, from 0 (top) to 1 (bottom). Default 0.55. */
  position?: number
  /** Scraps of ribbon thrown up by the cut. Default 40. */
  scraps?: number
  /** Change it to tie a new ribbon. */
  resetKey?: string | number
  /** Called when the ribbon is cut. */
  onCut?: () => void
  className?: string
  style?: CSSProperties
}

interface Scrap {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  spin: number
  gold: boolean
}

const N = 33 // ribbon nodes; the bow sits on the middle one
const MID = 16
const TOP = 90
const SIDE = 130
const DROP = 180 // room below the card for the halves to fall through
const { abs, atan2, cos, hypot, max, min, sin } = Math

/**
 * A satin ribbon tied across a card. Swipe or click through it and a pair of
 * scissors cuts it: both halves whip apart, swing from the edges and fall away.
 */
export function FirstProjectRibbonCut({
  children,
  color = '#e11d48',
  trim = '#ffd166',
  thickness = 34,
  position = 0.55,
  scraps = 40,
  resetKey,
  onCut,
  className,
  style,
  ...schedule
}: FirstProjectRibbonCutProps) {
  const enabled = useEnabled(schedule)
  const strip = useRef<HTMLButtonElement | null>(null)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    x: new Float64Array(N),
    y: new Float64Array(N),
    ox: new Float64Array(N),
    oy: new Float64Array(N),
    w: 0,
    at: 0, // height of the ribbon
    cut: -1, // index of the last node of the left half
    age: 0, // seconds since the cut
    gone: false,
    want: -1, // a cut asked for at this x
    px: -1e4, // pointer last frame
    py: 0,
    sx: 0, // scissors
    sy: 0,
    open: 0.32,
    scraps: [] as Scrap[],
  }).current

  const tie = () => {
    s.w = s.age = s.scraps.length = 0
    s.cut = s.want = -1
    s.gone = false
    s.open = 0.32
    if (strip.current) strip.current.style.display = ''
    select('none') // a swipe across the card must not select its text
  }

  const select = (v: string) => host.current?.style.setProperty('user-select', v)

  const snip = (at: number, reduced: boolean) => {
    const { x, y, ox } = s
    let c = 1
    while (c < N - 3 && x[c + 1] < at) c++
    // a cut through the knot goes just beside it, so the bow stays whole
    if (abs(c + 0.5 - MID) < 2.5) c = c < MID ? MID - 3 : MID + 2
    s.cut = c
    s.age = 0
    strip.current!.style.display = 'none'
    if (reduced) s.gone = true
    else {
      // the tension lets go: both halves spring back from the cut
      for (let i = 1; i < N - 1; i++) {
        const near = 1 - min(1, abs(i - c - 0.5) / 9)
        ox[i] += (i <= c ? 1 : -1) * near * near * 1.8
      }
      for (let i = 0; i < scraps; i++)
        s.scraps.push({ x: x[c], y: y[c] + rand(-12, 12), vx: rand(-260, 260), vy: rand(-420, -60), a: rand(0, 6), spin: rand(-12, 12), gold: i % 3 === 0 })
    }
    select('')
    onCut?.()
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const { x, y, ox, oy } = s
    const left = SIDE
    const right = w - SIDE
    const seg = (right - left) / (N - 1)
    const base = TOP + (h - TOP - DROP) * position
    ctx.clearRect(0, 0, w, h)
    if (s.w !== w || s.at !== base) {
      if (s.cut < 0)
        for (let i = 0; i < N; i++) {
          x[i] = ox[i] = left + i * seg
          y[i] = oy[i] = base
        }
      s.w = w
      s.at = base
      s.sx = s.sx || left + (right - left) * 0.2
      s.sy = base + 8
    }

    /* does the pointer go through the ribbon? */
    if (s.cut < 0) {
      const inside = pointer.x > left && pointer.x < right
      if (s.want >= 0) snip(clamp(s.want, left, right), reduced)
      else if (pointer.down && inside && s.px > -1e3 && s.py < base !== pointer.y < base) snip((s.px + pointer.x) / 2, reduced)
    }
    s.px = pointer.x
    s.py = pointer.y
    if (s.gone) return false

    /* cloth */
    let busy = 0
    const steps = max(1, Math.ceil(dt / 0.008))
    const q = reduced ? 0 : dt / steps
    if (s.cut >= 0) s.age += dt
    const free = s.age > 0.95 // the ends let go of the card
    for (let k = 0; k < steps && q; k++) {
      const drag = Math.exp(-q * (s.cut < 0 ? 5 : 1.7))
      for (let i = 0; i < N; i++) {
        if (!free && (i === 0 || i === N - 1)) continue
        const vx = clamp((x[i] - ox[i]) * drag, -14, 14)
        const vy = clamp((y[i] - oy[i]) * drag, -14, 14)
        ox[i] = x[i]
        oy[i] = y[i]
        x[i] += vx
        y[i] += vy + (s.cut < 0 ? (base - y[i]) * 160 : 1500) * q * q
        if (s.cut >= 0) x[i] += sin(s.age * 9 + i * 0.5) * 260 * q * q // flutter
        else if (pointer.inside && abs(pointer.x - x[i]) < 60 && abs(pointer.y - y[i]) < thickness) y[i] += clamp(pointer.vy, -900, 900) * q * q * 3
      }
      for (let it = 0; it < 10; it++)
        for (let i = 0; i < N - 1; i++) {
          if (i === s.cut) continue
          const dx = x[i + 1] - x[i]
          const dy = y[i + 1] - y[i]
          const d = hypot(dx, dy) || 1
          const a = !free && i === 0 ? 0 : 1
          const b = !free && i === N - 2 ? 0 : 1
          const e = (d - seg) / d / (a + b)
          x[i] += dx * e * a
          y[i] += dy * e * a
          x[i + 1] -= dx * e * b
          y[i + 1] -= dy * e * b
        }
      for (let i = 0; i < N; i++) busy = max(busy, abs(y[i] - oy[i]) + abs(x[i] - ox[i]))
    }

    let high = 1e4
    for (let i = 0; i < N; i++) high = min(high, y[i])
    ctx.save()
    // fade out before the edge of the canvas
    ctx.globalAlpha = free ? clamp((h - 10 - high) / 90, 0, 1) : 1
    if (s.cut < 0) piece(ctx, 0, N - 1)
    else {
      piece(ctx, 0, s.cut)
      piece(ctx, s.cut + 1, N - 1)
    }
    bow(ctx, x[MID], y[MID], atan2(y[MID + 1] - y[MID - 1], x[MID + 1] - x[MID - 1]))
    ctx.restore()

    for (let i = s.scraps.length - 1; i >= 0; i--) {
      const p = s.scraps[i]
      p.vy += 700 * dt
      p.vx *= Math.exp(-1.6 * dt)
      p.vy *= Math.exp(-1.6 * dt)
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.a += p.spin * dt
      if (p.y > h - 4) {
        s.scraps.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.globalAlpha = clamp((h - p.y) / 60, 0, 1)
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a)
      ctx.scale(1, 0.25 + abs(cos(p.a * 1.7)) * 0.75)
      ctx.fillStyle = p.gold ? trim : color
      ctx.fillRect(-5, -3, 10, 6)
      ctx.restore()
    }

    /* scissors: wait on the ribbon, follow the pointer when it comes near */
    let glide = 0
    if (s.age < 0.7) {
      const near = s.cut < 0 && pointer.inside && pointer.x > left - 20 && pointer.x < right + 20 && abs(pointer.y - base) < 90
      if (near) {
        const k = reduced ? 1 : 1 - Math.exp(-dt * 24)
        const gx = pointer.x - s.sx
        const gy = pointer.y + 6 - s.sy
        s.sx += gx * k
        s.sy += gy * k
        glide = abs(gx) + abs(gy)
      }
      const want = s.cut >= 0 ? 0.02 : near ? 0.36 + sin(t * 9) * 0.1 : 0.32
      s.open += (want - s.open) * min(1, dt * (s.cut >= 0 ? 40 : 14))
      ctx.globalAlpha = s.cut < 0 ? 1 : clamp((0.7 - s.age) / 0.3, 0, 1)
      scissors(ctx, s.sx, s.sy + (s.cut >= 0 ? s.age * -30 : 0), s.open)
      ctx.globalAlpha = 1
      if (near && !reduced) glide = max(glide, 1)
    }
    if (free && ctx.globalAlpha && high > h && !s.scraps.length) s.gone = true
    if (reduced) return false
    return s.cut >= 0 ? !s.gone : busy > 0.04 || glide > 0.5
  }

  /** Nodes a..b as one band of satin: shaded by slope, with a stitched line along both edges. */
  const piece = (ctx: CanvasRenderingContext2D, a: number, b: number) => {
    const { x, y } = s
    const nx: number[] = []
    const ny: number[] = []
    for (let i = a; i <= b; i++) {
      const p = max(a, i - 1)
      const n = min(b, i + 1)
      const d = hypot(x[n] - x[p], y[n] - y[p]) || 1
      nx[i] = -(y[n] - y[p]) / d
      ny[i] = (x[n] - x[p]) / d
    }
    const side = (o: number) => {
      ctx.beginPath()
      for (let i = a; i <= b; i++) ctx.lineTo(x[i] + nx[i] * o, y[i] + ny[i] * o)
    }
    const T = thickness / 2
    side(-T)
    for (let i = b; i >= a; i--) ctx.lineTo(x[i] + nx[i] * T, y[i] + ny[i] * T)
    ctx.fillStyle = color
    ctx.shadowColor = 'rgba(0,0,0,.4)'
    ctx.shadowBlur = 10
    ctx.shadowOffsetY = 5
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.lineWidth = T * 0.5
    ctx.strokeStyle = 'rgba(255,255,255,.17)'
    side(-T * 0.45)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(40,0,20,.16)'
    side(T * 0.62)
    ctx.stroke()
    // folds where it is not lying flat
    for (let i = a; i < b; i++) {
      const lean = clamp((ny[i + 1] - ny[i]) * 5 + nx[i] * 0.35, -0.4, 0.4)
      if (abs(lean) < 0.02) continue
      ctx.fillStyle = lean > 0 ? `rgba(255,255,255,${lean})` : `rgba(20,0,20,${-lean})`
      ctx.beginPath()
      ctx.moveTo(x[i] - nx[i] * T, y[i] - ny[i] * T)
      ctx.lineTo(x[i + 1] - nx[i + 1] * T, y[i + 1] - ny[i + 1] * T)
      ctx.lineTo(x[i + 1] + nx[i + 1] * T, y[i + 1] + ny[i + 1] * T)
      ctx.lineTo(x[i] + nx[i] * T, y[i] + ny[i] * T)
      ctx.fill()
    }
    ctx.lineWidth = max(1.2, T * 0.11)
    ctx.strokeStyle = trim
    for (const o of [-T * 0.8, T * 0.8]) {
      side(o)
      ctx.stroke()
    }
  }

  const bow = (ctx: CanvasRenderingContext2D, x: number, y: number, a: number) => {
    const k = 0.55 + thickness / 60
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.scale(k, k)
    ctx.lineWidth = 2
    for (const d of [-1, 1]) {
      ctx.save()
      ctx.scale(d, 1)
      // tail
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(2, 2)
      ctx.quadraticCurveTo(26, 16, 25, 54)
      ctx.lineTo(16, 46)
      ctx.lineTo(6, 53)
      ctx.quadraticCurveTo(8, 24, -2, 6)
      ctx.fill()
      ctx.fillStyle = 'rgba(30,0,20,.25)'
      ctx.fill()
      // loop, open enough to see its darker inside
      ctx.fillStyle = color
      ctx.shadowColor = 'rgba(0,0,0,.35)'
      ctx.shadowBlur = 8
      ctx.shadowOffsetY = 3
      ctx.beginPath()
      ctx.moveTo(0, -4)
      ctx.bezierCurveTo(18, -34, 60, -34, 56, -2)
      ctx.bezierCurveTo(56, 22, 22, 16, 0, 6)
      ctx.fill()
      ctx.shadowColor = 'transparent'
      ctx.fillStyle = 'rgba(30,0,20,.38)'
      ctx.beginPath()
      ctx.moveTo(16, 0)
      ctx.bezierCurveTo(28, -14, 47, -16, 47, -3)
      ctx.bezierCurveTo(47, 9, 28, 7, 16, 0)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,.45)'
      ctx.beginPath()
      ctx.moveTo(14, -16)
      ctx.quadraticCurveTo(33, -29, 48, -18)
      ctx.stroke()
      ctx.restore()
    }
    ctx.fillStyle = trim
    ctx.beginPath()
    ctx.roundRect(-10, -12, 20, 24, 7)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.4)'
    ctx.fillRect(-5, -8, 3, 15)
    ctx.restore()
  }

  const scissors = (ctx: CanvasRenderingContext2D, x: number, y: number, open: number) => {
    ctx.save()
    ctx.translate(x, y + 20)
    ctx.shadowColor = 'rgba(0,0,0,.45)'
    ctx.shadowBlur = 8
    ctx.shadowOffsetY = 4
    for (const d of [-1, 1]) {
      ctx.save()
      ctx.scale(d, 1)
      ctx.rotate(open)
      ctx.strokeStyle = trim
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.moveTo(-1, 4)
      ctx.quadraticCurveTo(-2, 14, -7, 21)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(-12, 33, 9, 13, 0.25, 0, 7)
      ctx.stroke()
      ctx.fillStyle = d < 0 ? '#aab4c5' : '#e9eef6'
      ctx.beginPath()
      ctx.moveTo(-5, 7)
      ctx.lineTo(4, 7)
      ctx.quadraticCurveTo(7, -20, 0, -58)
      ctx.quadraticCurveTo(-4, -22, -5, 7)
      ctx.fill()
      ctx.restore()
    }
    ctx.shadowColor = 'transparent'
    ctx.fillStyle = '#5f6b80'
    ctx.beginPath()
    ctx.arc(0, 1, 3.4, 0, 7)
    ctx.fill()
    ctx.restore()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    tie()
    wake()
    return () => select('')
  }, [resetKey, enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[TOP, SIDE, DROP, SIDE]} className={className} style={style}>
      {children}
      {enabled && (
        <button
          ref={strip}
          type="button"
          aria-label="Cut the ribbon"
          onPointerDown={(e) => {
            if (e.button) return
            s.want = e.clientX - ref.current!.getBoundingClientRect().left
            wake()
          }}
          onClick={(e) => {
            if (e.detail) return // the press already cut it
            s.want = s.w * 0.36
            s.sx = s.want
            wake()
          }}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: `${position * 100}%`,
            height: thickness + 14,
            marginTop: -thickness / 2 - 7,
            width: '100%',
            padding: 0,
            border: 0,
            background: 'none',
            cursor: 'pointer',
            touchAction: 'none',
          }}
        />
      )}
    </AnticHost>
  )
}
