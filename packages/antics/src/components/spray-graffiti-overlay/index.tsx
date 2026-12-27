import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SprayGraffitiOverlayProps extends AnticProps {
  /** What to paint on. It works as normal until a can is picked up. */
  children: ReactNode
  /** One spray can for each colour. */
  colors?: string[]
  /** Width of the spray, in px. Default 34. */
  nozzle?: number
  /** How thickly the paint goes on. Default 1. */
  flow?: number
  /** How readily thick paint runs, 0 to 1. Default 0.6. */
  drip?: number
  /** Text of the button that rinses the paint off. */
  washLabel?: string
  /** Height of the cans on the shelf, in px. Default 58. */
  canSize?: number
  className?: string
  style?: CSSProperties
}

interface Run {
  x: number
  y: number
  r: number
  left: number
  color: string
}

const BLEED = 26
const CELL = 12
const at = (o: CSSProperties): CSSProperties => ({ position: 'absolute', ...o })

/** One spray can, drawn with CSS boxes. */
function Can({ color, h }: { color: string; h: number }) {
  const w = h * 0.42
  return (
    <span aria-hidden="true" style={{ position: 'relative', display: 'block', width: w, height: h }}>
      <span style={at({ left: '34%', top: 0, width: '32%', height: '13%', borderRadius: '3px 3px 0 0', background: `linear-gradient(90deg,#fff6,#0003),${color}` })} />
      <span style={at({ left: '12%', top: '12%', width: '76%', height: '12%', borderRadius: '45% 45% 0 0', background: 'linear-gradient(90deg,#8d95a4,#f4f6fa 35%,#7c8494)' })} />
      <span style={at({ left: 0, top: '23%', right: 0, bottom: 0, borderRadius: '4px 4px 6px 6px', background: `linear-gradient(90deg,#0004,#fff9 26%,#fff0 45%,#0005),${color}`, boxShadow: '0 4px 8px #0006' })} />
      <span style={at({ left: 0, right: 0, top: '45%', height: '26%', background: 'linear-gradient(90deg,#0004,#fff 26%,#fff0 45%,#0005),#f3f1ea' })} />
    </span>
  )
}

/**
 * A shelf of spray cans under any piece of UI. Pick one up and paint straight
 * over the interface: soft edges, speckles, and runs where it goes on thick.
 * Wash sends a sheet of water down and rinses it clean.
 */
export function SprayGraffitiOverlay({
  children,
  colors = ['#ff3d81', '#ffd23f', '#2ee6a6', '#3fa9ff', '#ffffff'],
  nozzle = 34,
  flow = 1,
  drip = 0.6,
  washLabel = 'Wash',
  canSize = 58,
  className,
  style,
  ...schedule
}: SprayGraffitiOverlayProps) {
  const enabled = useEnabled(schedule)
  const [can, setCan] = useState(-1)
  const [painted, setPainted] = useState(false)
  const wall = useRef<HTMLDivElement | null>(null)
  const ghost = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    paint: null as HTMLCanvasElement | null,
    w: 0,
    h: 0,
    wet: new Map<number, number>(),
    runs: [] as Run[],
    /** Where the water has got to, or -1. */
    wash: -1,
    on: false,
    x: 0,
    y: 0,
    lx: 0,
    ly: 0,
    fresh: false,
  }).current
  const chosen = colors[can] ?? ''

  const draw = ({ ctx, w, h, dt, t, reduced, readColor }: Frame) => {
    const color = readColor(chosen)
    const scale = Math.min(devicePixelRatio || 1, 2)
    if (!s.paint || s.w !== w || s.h !== h) {
      // keep the picture when the element changes size
      const next = document.createElement('canvas')
      next.width = Math.max(1, Math.round(w * scale))
      next.height = Math.max(1, Math.round(h * scale))
      if (s.paint) next.getContext('2d')!.drawImage(s.paint, 0, 0)
      s.paint = next
      s.w = w
      s.h = h
    }
    const p = s.paint.getContext('2d')!
    p.setTransform(scale, 0, 0, scale, 0, 0)
    const real = Math.max(dt, 0.008)

    if (s.on && color) {
      const d = Math.hypot(s.x - s.lx, s.y - s.ly)
      const n = clamp(Math.ceil(d / 3), 1, 160)
      const r = nozzle / 2
      const mist = p.createRadialGradient(0, 0, 0, 0, 0, r)
      mist.addColorStop(0, color)
      mist.addColorStop(0.45, color)
      mist.addColorStop(1, `color-mix(in srgb,${color} 0%,transparent)`)
      for (let i = 1; i <= n; i++) {
        const x = s.lx + ((s.x - s.lx) * i) / n
        const y = s.ly + ((s.y - s.ly) * i) / n
        p.save()
        p.translate(x, y)
        p.globalAlpha = clamp(0.34 * flow, 0.04, 0.8)
        p.fillStyle = mist
        p.fillRect(-r, -r, r * 2, r * 2)
        p.restore()
        // speckles thrown wide of the nozzle
        p.fillStyle = color
        for (let k = 0; k < 3; k++) {
          const a = rand(0, TAU)
          const far = r * (0.7 + Math.random() ** 2 * 1.1)
          p.globalAlpha = rand(0.25, 0.8)
          p.beginPath()
          p.arc(x + Math.cos(a) * far, y + Math.sin(a) * far, rand(0.4, 1.3), 0, TAU)
          p.fill()
        }
        // thick paint starts to run
        const cell = Math.floor(x / CELL) + Math.floor(y / CELL) * 4096
        const wet = (s.wet.get(cell) ?? 0) + flow * (d < 2 ? real * 60 : 1)
        s.wet.set(cell, wet)
        if (drip > 0 && wet > 16 - 9 * drip && s.runs.length < 40 && Math.random() < 0.5 * drip) {
          s.wet.set(cell, -30)
          s.runs.push({ x: x + rand(-r, r) * 0.5, y, r: rand(1.4, 3.2) * clamp(nozzle / 34, 0.6, 1.8), left: rand(0.3, 1) * 190 * drip, color })
        }
      }
      p.globalAlpha = 1
      s.lx = s.x
      s.ly = s.y
      if (!s.fresh) {
        s.fresh = true
        setPainted(true)
      }
    }
    s.runs = s.runs.filter((o) => {
      const go = reduced ? o.left : Math.min(o.left, (18 + o.left * 0.9) * real)
      p.strokeStyle = o.color
      p.lineCap = 'round'
      p.lineWidth = o.r * 2 * clamp(0.6 + o.left / 200, 0.6, 1)
      p.beginPath()
      p.moveTo(o.x, o.y)
      o.y += go
      o.left -= go
      p.lineTo(o.x, o.y)
      p.stroke()
      if (o.left > 0.5 && o.y < h) return true
      // a bead hangs at the end
      p.fillStyle = o.color
      p.beginPath()
      p.arc(o.x, o.y, o.r * 1.25, 0, TAU)
      p.fill()
      p.fillStyle = 'rgba(255,255,255,.55)'
      p.beginPath()
      p.arc(o.x - o.r * 0.4, o.y - o.r * 0.2, o.r * 0.35, 0, TAU)
      p.fill()
      return false
    })

    const edge = (x: number) => s.wash + Math.sin(x / 23 + t * 7) * 7 + Math.sin(x / 9 - t * 5) * 3 + Math.sin(x / 61) * 14
    if (s.wash > -1) {
      s.runs = []
      s.wash = reduced ? h + 60 : s.wash + real * Math.max(240, h * 0.75)
      // smear downwards just ahead of the water, then wipe behind it
      const y = Math.max(0, s.wash)
      p.globalAlpha = 0.3
      p.drawImage(s.paint, 0, y * scale, w * scale, 46 * scale, 0, y + rand(1, 5), w, 60)
      p.globalAlpha = 1
      p.globalCompositeOperation = 'destination-out'
      p.beginPath()
      p.moveTo(0, 0)
      for (let x = 0; x <= w + 6; x += 6) p.lineTo(x, edge(x))
      p.lineTo(w + 6, 0)
      p.fill()
      p.globalCompositeOperation = 'source-over'
    }

    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(s.paint, 0, 0, w, h)
    if (s.wash > -1) {
      // the sheet of water and its foam
      const g = ctx.createLinearGradient(0, s.wash - 90, 0, s.wash + 14)
      g.addColorStop(0, 'rgba(140,205,255,0)')
      g.addColorStop(0.75, 'rgba(140,205,255,.35)')
      g.addColorStop(1, 'rgba(225,244,255,.75)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(0, s.wash - 90)
      for (let x = 0; x <= w + 6; x += 6) ctx.lineTo(x, edge(x) + 6)
      ctx.lineTo(w + 6, s.wash - 90)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.85)'
      for (let x = 4; x < w; x += 9) {
        const k = Math.sin(x * 12.9) * 0.5 + 0.5
        ctx.beginPath()
        ctx.arc(x, edge(x) + 2 - k * 9, 1.5 + k * 4, 0, TAU)
        ctx.fill()
      }
      if (s.wash > h + 40) {
        s.wash = -1
        s.wet.clear()
        s.fresh = false
        p.clearRect(0, 0, w, h)
        ctx.clearRect(0, 0, w, h)
        setPainted(false)
      }
    }
    return s.on || s.runs.length > 0 || s.wash > -1
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // while a can is in hand the wall takes the pointer; otherwise the UI is untouched
  useEffect(() => {
    const el = wall.current
    if (!el || can < 0 || !enabled) return
    const place = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      s.x = e.clientX - r.left + BLEED
      s.y = e.clientY - r.top + BLEED
      if (ghost.current) {
        ghost.current.style.transform = `translate(${(s.x - BLEED).toFixed(1)}px,${(s.y - BLEED).toFixed(1)}px) rotate(${s.on ? -24 : -14}deg)`
        ghost.current.style.opacity = '1'
      }
    }
    const down = (e: PointerEvent) => {
      if (e.button) return
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      s.on = true
      place(e)
      s.lx = s.x
      s.ly = s.y
      wake()
    }
    const move = (e: PointerEvent) => {
      place(e)
      if (s.on) wake()
    }
    const up = (e: PointerEvent) => {
      s.on = false
      place(e)
    }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setCan(-1)
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    window.addEventListener('keydown', key)
    return () => {
      s.on = false
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', key)
    }
  }, [can, enabled])

  const plain: CSSProperties = { font: 'inherit', color: 'inherit', background: 'none', border: 0, padding: 0, cursor: 'pointer' }
  return (
    <div className={className} data-antic="" style={style}>
      <AnticHost canvasRef={ref} bleed={BLEED}>
        {children}
        {enabled && can >= 0 && (
          <div ref={wall} aria-label="Paint here. Escape puts the can back" style={at({ inset: -BLEED, padding: BLEED, zIndex: 2, cursor: 'crosshair', touchAction: 'none', userSelect: 'none' })}>
            <div ref={ghost} style={at({ left: BLEED, top: BLEED, opacity: 0, pointerEvents: 'none', transformOrigin: '0 0' })}>
              {/* the nozzle sits on the pointer */}
              <div style={{ marginLeft: 5, marginTop: -4 }}>
                <Can color={chosen} h={canSize * 1.35} />
              </div>
            </div>
          </div>
        )}
      </AnticHost>
      {enabled && (
        <div style={{ position: 'relative', zIndex: 3, display: 'flex', alignItems: 'flex-end', gap: 12, marginTop: 26, paddingBottom: 7, borderBottom: '7px solid #7a5638', borderRadius: 3 }}>
          {colors.map((c, i) => (
            <button
              key={i}
              type="button"
              aria-label={i === can ? 'Put the can back' : `Pick up spray can ${i + 1}, ${c}`}
              aria-pressed={i === can}
              onClick={() => setCan(i === can ? -1 : i)}
              style={{ ...plain, marginBottom: -7, opacity: i === can ? 0.22 : 1 }}
            >
              <Can color={c} h={canSize} />
            </button>
          ))}
          <button
            type="button"
            disabled={!painted}
            onClick={() => {
              s.wash = 0
              wake()
            }}
            style={{ ...plain, marginLeft: 'auto', marginBottom: 6, padding: '8px 14px', borderRadius: 99, fontWeight: 700, fontSize: 14, color: '#06263d', background: 'linear-gradient(#c9ecff,#7cc8f7)', opacity: painted ? 1 : 0.4 }}
          >
            {washLabel}
          </button>
        </div>
      )}
    </div>
  )
}
