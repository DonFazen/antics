import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, rand, useAnticCanvas, useEnabled, useReducedMotion, type AnticProps, type Frame } from '../../core'

export interface UploadPhotoDevelopProps extends AnticProps {
  /** Real upload progress, 0 to 1. The picture is as clear as this. */
  value: number
  /** The image. It stays mounted throughout. */
  children: ReactNode
  /** Space between the print and the walls of the tray, in px. Default 34. */
  margin?: number
  liquidColor?: string
  trayColor?: string
  paperColor?: string
  /** Strength of the ripples. Default 1. */
  ripples?: number
  /** Accessible name of the progressbar. Default "Uploading photo". */
  label?: string
  className?: string
  style?: CSSProperties
}

const CELL = 4 // px per point of the liquid's surface
const BORDER = 8 // white edge of the print
const WALL = 10
const LIFT = 0.95 // seconds the print takes to come out
const { abs, max, min, hypot } = Math

/**
 * An uploading photo as a print in a darkroom tray. It develops exactly as far
 * as the upload has got, and can be swished about in the liquid meanwhile.
 */
export function UploadPhotoDevelop({
  value,
  children,
  margin = 34,
  liquidColor = '#c22f3f',
  trayColor = '#d9dee8',
  paperColor = '#fdfbf4',
  ripples = 1,
  label = 'Uploading photo',
  className,
  style,
  ...schedule
}: UploadPhotoDevelopProps) {
  const enabled = useEnabled(schedule)
  const still = useReducedMotion()
  const v = clamp(value || 0, 0, 1)
  const done = v >= 1
  const [dry, setDry] = useState(done)
  const wet = !done || !dry
  const host = useRef<HTMLDivElement | null>(null)
  const print = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    x: 0, // the print, away from the middle of the tray
    y: 0,
    a: -0.03,
    vx: 60,
    vy: -30,
    va: 0.1,
    held: false,
    gx: 0,
    gy: 0,
    px: 0,
    py: 0,
    cols: 0,
    rows: 0,
    now: new Float32Array(0), // height of the liquid, this step and the last
    old: new Float32Array(0),
    tile: null as HTMLCanvasElement | null,
    out: 0,
    drips: [] as number[][],
  }).current
  useEffect(() => {
    if (!done) setDry(false)
    else if (still) setDry(true)
  }, [done, still])

  /** Push the surface down along a line, so a quick stroke leaves no gaps. */
  const stir = (x0: number, y0: number, x1: number, y1: number, r: number, power: number) => {
    const n = Math.ceil(hypot(x1 - x0, y1 - y0) / 8) + 1
    for (let k = 0; k < n; k++) {
      const cx = (x0 + ((x1 - x0) * (k + 1)) / n) / CELL
      const cy = (y0 + ((y1 - y0) * (k + 1)) / n) / CELL
      const q = r / CELL
      for (let j = max(1, Math.ceil(cy - q)); j < min(s.rows - 1, cy + q); j++) {
        for (let i = max(1, Math.ceil(cx - q)); i < min(s.cols - 1, cx + q); i++) {
          const d = hypot(i - cx, j - cy) / q
          if (d < 1) s.now[j * s.cols + i] -= ((1 - d) * power) / n ** 0.5
        }
      }
    }
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const el = print.current
    if (!el) return false
    ctx.clearRect(0, 0, w, h)
    s.out = done ? s.out + dt : 0
    if (done && s.out > LIFT) {
      el.style.transform = ''
      setDry(true)
      return false
    }

    /* the print glides, turns, and bumps into the walls */
    const room = margin - WALL - 3
    const roomX = max(3, room - abs(s.a) * el.offsetHeight * 0.5) // a tilted print needs more space
    const roomY = max(3, room - abs(s.a) * el.offsetWidth * 0.5)
    if (!pointer.down) s.held = false
    const ox = s.x
    const oy = s.y
    if (s.held) {
      const nx = clamp(pointer.x + s.gx, -roomX, roomX)
      const ny = clamp(pointer.y + s.gy, -roomY, roomY)
      const k = reduced ? 1 : min(1, dt * 22)
      s.x += (nx - s.x) * k
      s.y += (ny - s.y) * k
      if (dt) {
        s.vx = (s.x - ox) / dt
        s.vy = (s.y - oy) / dt
      }
      s.va += (-(pointer.vx * s.gy - pointer.vy * s.gx) * 0.00005 - s.a * 6) * dt * 10
    } else if (done || reduced) {
      const k = reduced ? 0 : min(1, dt * 10)
      s.x -= s.x * k
      s.y -= s.y * k
      s.a -= s.a * k
    } else {
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (abs(s.x) > roomX) {
        s.x = clamp(s.x, -roomX, roomX)
        s.va += s.vx * s.vy * 0.00002
        s.vx *= -0.45
      }
      if (abs(s.y) > roomY) {
        s.y = clamp(s.y, -roomY, roomY)
        s.vy *= -0.45
      }
      const drag = Math.exp(-dt * 1.7)
      s.vx *= drag
      s.vy *= drag
    }
    s.va = clamp(s.va * Math.exp(-dt * 3), -1.6, 1.6)
    s.a = clamp(s.a + s.va * dt, -0.12, 0.12)
    if (reduced) s.a = 0
    const lift = done ? Math.sin(min(1, s.out / 0.5) * (Math.PI / 2)) * (1 - clamp((s.out - 0.5) / 0.45, 0, 1)) : 0
    el.style.transform = `translate(${s.x.toFixed(1)}px,${(s.y - lift * 16).toFixed(1)}px) rotate(${(s.a + lift * 0.03).toFixed(4)}rad) scale(${(1 + lift * 0.09).toFixed(3)})`

    /* liquid */
    const cols = Math.ceil(w / CELL)
    const rows = Math.ceil(h / CELL)
    if (s.cols !== cols || s.rows !== rows || !s.tile) {
      s.cols = cols
      s.rows = rows
      s.now = new Float32Array(cols * rows)
      s.old = new Float32Array(cols * rows)
      s.tile = document.createElement('canvas')
      s.tile.width = cols
      s.tile.height = rows
      s.px = pointer.x
      s.py = pointer.y
    }
    let calm = true
    if (!reduced) {
      const moved = hypot(s.x - ox, s.y - oy)
      if (moved > 0.15) {
        // the print drags a wave along at its leading edges
        const hw = el.offsetWidth / 2
        const hh = el.offsetHeight / 2
        const cx = w / 2 + s.x
        const cy = h / 2 + s.y
        const f = min(9, moved * 1.5)
        const sx = Math.sign(s.x - ox) * hw
        const sy = Math.sign(s.y - oy) * hh
        if (abs(s.x - ox) > 0.1) stir(cx + sx, cy - hh, cx + sx, cy + hh, 12, -f * 0.6)
        if (abs(s.y - oy) > 0.1) stir(cx - hw, cy + sy, cx + hw, cy + sy, 12, -f * 0.6)
      }
      if (enabled && pointer.inside && !done && hypot(pointer.x - s.px, pointer.y - s.py) < 200) {
        const d = hypot(pointer.x - s.px, pointer.y - s.py)
        if (d > 0.5) stir(s.px, s.py, pointer.x, pointer.y, 15, min(9, d * 0.5 + 1))
      }
      for (let step = 0; step < 2; step++) {
        const { now, old } = s
        for (let j = 1; j < rows - 1; j++) {
          for (let i = 1; i < cols - 1; i++) {
            const k = j * cols + i
            const next = (now[k] * 2 - old[k] + (now[k - 1] + now[k + 1] + now[k - cols] + now[k + cols] - now[k] * 4) * 0.22) * 0.974
            old[k] = next
            if (abs(next) > 0.12) calm = false
          }
        }
        s.now = old
        s.old = now
        // the walls send waves back
        for (let i = 0; i < cols; i++) {
          s.now[i] = s.now[cols + i]
          s.now[(rows - 1) * cols + i] = s.now[(rows - 2) * cols + i]
        }
        for (let j = 0; j < rows; j++) {
          s.now[j * cols] = s.now[j * cols + 1]
          s.now[j * cols + cols - 1] = s.now[j * cols + cols - 2]
        }
      }
    }
    s.px = pointer.x
    s.py = pointer.y

    const tc = s.tile.getContext('2d')!
    const img = tc.createImageData(cols, rows)
    for (let j = 1; j < rows - 1; j++) {
      for (let i = 1; i < cols - 1; i++) {
        const k = j * cols + i
        const slope = (s.now[k - 1] - s.now[k + 1] + (s.now[k - cols] - s.now[k + cols]) * 1.3) * ripples
        const o = k * 4
        // slopes towards the lamp catch the light, the others darken
        img.data[o] = slope > 0 ? 255 : 30
        img.data[o + 1] = slope > 0 ? 225 : 0
        img.data[o + 2] = slope > 0 ? 215 : 15
        img.data[o + 3] = min(slope > 0 ? 130 : 90, abs(slope) * 17)
      }
    }
    tc.putImageData(img, 0, 0)

    const fade = done ? clamp(1 - s.out * 2, 0, 1) : 1
    const pool = () => {
      ctx.beginPath()
      ctx.roundRect(WALL, WALL, w - WALL * 2, h - WALL * 2, 14)
    }
    ctx.save()
    pool()
    ctx.clip()
    ctx.globalAlpha = fade * 0.3
    ctx.fillStyle = liquidColor
    ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = fade
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(s.tile, 0, 0, w, h)
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, 'rgba(255,255,255,.22)')
    g.addColorStop(0.3, 'rgba(255,255,255,0)')
    g.addColorStop(0.72, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,.2)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.restore()

    /* drips off the print as it comes out */
    if (done && s.out < 0.55 && s.drips.length < 24 && Math.random() < 0.5) {
      s.drips.push([w / 2 + rand(-0.5, 0.5) * el.offsetWidth, h / 2 + el.offsetHeight * 0.52, 0, rand(2, 4)])
    }
    ctx.fillStyle = liquidColor
    s.drips = s.drips.filter((d) => {
      d[2] += 900 * dt
      d[1] += d[2] * dt
      ctx.globalAlpha = clamp((h - d[1]) / 20, 0, 1) * clamp((LIFT - s.out) * 4, 0, 1)
      ctx.beginPath()
      ctx.ellipse(d[0], d[1], d[3], d[3] * (1.2 + d[2] / 500), 0, 0, TAU)
      ctx.fill()
      return d[1] < h
    })
    ctx.globalAlpha = 1
    return !reduced && (done || s.held || !calm || hypot(s.vx, s.vy) > 1.5 || abs(s.va) > 0.01)
  }
  const { ref, wake } = useAnticCanvas(draw, wet)

  useEffect(() => {
    const el = host.current
    if (!el || !enabled || done) return
    const down = (e: PointerEvent) => {
      if (e.button) return
      const r = ref.current!.getBoundingClientRect()
      s.held = true
      s.gx = s.x - (e.clientX - r.left)
      s.gy = s.y - (e.clientY - r.top)
      wake()
    }
    const no = (e: Event) => e.preventDefault() // the whole tray is the toy: no scrolling, no image dragging
    el.addEventListener('pointerdown', down)
    el.addEventListener('touchstart', no, { passive: false })
    el.addEventListener('dragstart', no)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('touchstart', no)
      el.removeEventListener('dragstart', no)
    }
  }, [enabled, done])

  const blur = (1 - v) * 7
  return (
    <div
      ref={host}
      className={className}
      data-antic=""
      style={{
        position: 'relative',
        display: 'inline-block',
        verticalAlign: 'middle',
        padding: margin,
        borderRadius: 20,
        maxWidth: '100%',
        boxSizing: 'border-box',
        ...(!done && { userSelect: 'none', WebkitUserSelect: 'none', cursor: enabled ? 'grab' : undefined }),
        ...style,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 20,
          opacity: done ? 0 : 1,
          transition: still ? undefined : 'opacity .45s',
          background: `radial-gradient(at 30% 20%,#fff3,#0000 60%),linear-gradient(#0007,#0009),${liquidColor}`,
          boxShadow: `inset 0 0 0 ${WALL}px ${trayColor},inset 0 0 0 ${WALL + 1.5}px #0005,inset 0 ${WALL + 8}px 14px #0007,0 10px 24px #0006`,
        }}
      />
      <div
        ref={print}
        style={{
          position: 'relative',
          background: done && dry ? undefined : paperColor,
          padding: BORDER,
          borderRadius: 3,
          boxShadow: done && dry ? undefined : done ? '0 18px 30px #0008' : '0 2px 6px #0007',
        }}
      >
        <div
          style={{
            display: 'flow-root',
            lineHeight: 0,
            opacity: done ? 1 : 0.04 + 0.96 * v ** 0.8,
            filter: done ? undefined : `blur(${blur.toFixed(2)}px) saturate(${(v * v).toFixed(2)}) contrast(${(0.35 + 0.65 * v).toFixed(2)}) brightness(${(1.45 - 0.45 * v).toFixed(2)})`,
          }}
        >
          {children}
        </div>
      </div>
      {!done && (
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(v * 100)}
          tabIndex={enabled ? 0 : undefined}
          onKeyDown={(e: KeyboardEvent) => {
            const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], ' ': [0.7, 0.7] }[e.key]
            if (!way) return
            e.preventDefault()
            s.vx += way[0] * 240
            s.vy += way[1] * 240
            wake()
          }}
          style={{ position: 'absolute', inset: 0, borderRadius: 20 }}
        />
      )}
      {wet && <canvas ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />}
    </div>
  )
}
