import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame, inert } from '../../core'

export interface GiftWrapCardProps extends AnticProps {
  /** What is inside. */
  children: ReactNode
  /** Colour of the wrapping paper. Default red. */
  paperColor?: string
  /** Colour of the print on the paper. Default cream. */
  printColor?: string
  /** Colour of the ribbon. Default gold. */
  ribbonColor?: string
  /** Print on the paper. Default "stars". */
  pattern?: 'stars' | 'dots' | 'stripes' | 'plain'
  /** Width of the bow in px. Default 120. */
  bowSize?: number
  /** Width of a tear in px. Default 62. */
  tearSize?: number
  /** Change it to wrap the present again. */
  resetKey?: string | number
  /** Called when the last of the paper is off. */
  onOpen?: () => void
  className?: string
  style?: CSSProperties
}

interface Scrap {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  /** The part of the paper it was torn from. */
  sx: number
  sy: number
  w: number
  h: number
  /** Ragged outline, or none for a big straight piece. */
  edge: number[] | null
}

const { hypot, sin, cos, min, max, PI } = Math
const AIR = 46 // room around the present for paper to fly in
const COLS = 18
const ROWS = 12

const sheet = () => document.createElement('canvas')

/**
 * Your card arrives as a present. Pull the bow and it comes undone and the
 * ribbon whips off; drag across the paper and it rips open under your cursor,
 * scraps flying, until the rest falls away and the card is free.
 */
export function GiftWrapCard({
  children,
  paperColor = '#c8203a',
  printColor = '#ffe9c9',
  ribbonColor = '#f2b632',
  pattern = 'stars',
  bowSize = 120,
  tearSize = 62,
  resetKey,
  onOpen,
  className,
  style,
  ...schedule
}: GiftWrapCardProps) {
  const enabled = useEnabled(schedule)
  const [open, setOpen] = useState(false)
  const s = useRef({
    /** The printed paper, the holes torn in it, and the paper with the holes. */
    paper: null as HTMLCanvasElement | null,
    holes: null as HTMLCanvasElement | null,
    torn: null as HTMLCanvasElement | null,
    key: '',
    dirty: true,
    cells: new Uint8Array(COLS * ROWS),
    scraps: [] as Scrap[],
    /** How far the bow has been pulled undone, 0 to 1; above 1 the ribbon is flying off. */
    pull: 0,
    mode: '' as '' | 'bow' | 'tear',
    down: false,
    lx: 0,
    ly: 0,
    sx: 0,
    sy: 0,
    walked: 0,
    open: false,
    w: 0,
    h: 0,
  }).current

  const scrap = (sx: number, sy: number, w: number, h: number, vx: number, vy: number, ragged: boolean) => {
    if (s.scraps.length > 44) s.scraps.shift()
    const edge = ragged ? Array.from({ length: 11 }, () => rand(0.55, 1)) : null
    s.scraps.push({ x: AIR + sx + w / 2, y: AIR + sy + h / 2, vx, vy, a: 0, va: rand(-5, 5), sx, sy, w, h, edge })
  }

  const finish = () => {
    if (s.open) return
    s.open = true
    s.mode = ''
    if (s.pull < 1) s.pull = 1
    // what is left comes away in big pieces
    for (let i = 0; i < 8; i++) {
      const w = s.w / 4
      const h = s.h / 2
      const c = i % 4
      const r = i >> 2
      scrap(c * w, r * h, w, h, (c - 1.5) * rand(90, 150), r ? rand(-60, 60) : rand(-330, -200), false)
    }
    setOpen(true)
    onOpen?.()
  }

  /** Rip a hole at a point of the present. */
  const rip = (x: number, y: number) => {
    const g = s.holes?.getContext('2d')
    if (!g) return
    const r = tearSize / 2
    g.beginPath()
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU
      const d = r * rand(0.72, 1.18)
      g.lineTo(x + cos(a) * d, y + sin(a) * d)
    }
    g.fill()
    s.dirty = true
    for (let i = 0; i < COLS * ROWS; i++) {
      const cx = (((i % COLS) + 0.5) / COLS) * s.w
      const cy = ((((i / COLS) | 0) + 0.5) / ROWS) * s.h
      if (hypot(cx - x, cy - y) < r) s.cells[i] = 1
    }
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced, readColor }: Frame) => {
    const W = (s.w = w - AIR * 2)
    const H = (s.h = h - AIR * 2)
    const cx = W * 0.5
    const cy = H * 0.42
    const px = pointer.x - AIR
    const py = pointer.y - AIR
    ctx.clearRect(0, 0, w, h)
    if (W < 10 || H < 10) return false

    /* the paper is drawn once, and again when its look or size changes */
    const paper = readColor(paperColor)
    const ink = readColor(printColor)
    const key = [W, H, paper, ink, pattern].join()
    if (key !== s.key || !s.paper || !s.holes || !s.torn) {
      const old = s.holes
      s.paper = sheet()
      s.holes = sheet()
      s.torn = sheet()
      for (const c of [s.paper, s.holes, s.torn]) {
        c.width = W * 2
        c.height = H * 2
        c.getContext('2d')?.scale(2, 2)
      }
      s.key = key
      s.dirty = true
      if (old) s.holes.getContext('2d')?.drawImage(old, 0, 0, W, H)
      const g = s.paper.getContext('2d')
      if (g) print(g, W, H, paper, ink, pattern)
    }

    /* the hand */
    const grip = bowSize * 0.55
    if (pointer.down && !s.down && !s.open && px > -8 && py > -8 && px < W + 8 && py < H + 8) {
      s.mode = s.pull < 1 && hypot(px - cx, (py - cy) * 0.8) < grip ? 'bow' : 'tear'
      s.lx = s.sx = px
      s.ly = s.sy = py
      s.walked = 0
    }
    if (s.mode === 'bow') {
      s.pull = max(s.pull, min(1, hypot(px - s.sx, py - s.sy) / (bowSize * 0.75)))
    } else if (s.mode === 'tear') {
      const d = hypot(px - s.lx, py - s.ly)
      const n = Math.ceil(d / (tearSize * 0.2))
      for (let i = 1; i <= n; i++) rip(s.lx + ((px - s.lx) * i) / n, s.ly + ((py - s.ly) * i) / n)
      s.walked += d
      if (s.walked > tearSize * 0.6 && !reduced) {
        s.walked = 0
        const z = tearSize * rand(0.7, 1.1)
        scrap(clamp(px - z / 2, 0, W - z), clamp(py - z / 2, 0, H - z), z, z, clamp(pointer.vx * 0.25, -260, 260) + rand(-60, 60), clamp(pointer.vy * 0.2, -260, 100) - 150, true)
      }
      s.lx = px
      s.ly = py
      let gone = 0
      for (const c of s.cells) gone += c
      if (gone > COLS * ROWS * 0.62) finish()
    }
    if (!pointer.down && s.down) {
      if (s.mode === 'bow' && hypot(px - s.sx, py - s.sy) < 5) s.pull = 1 // a tap undoes it
      s.mode = ''
    }
    s.down = pointer.down
    // let go early and the bow springs back
    if (s.mode !== 'bow' && s.pull > 0 && s.pull < 1) s.pull = max(0, s.pull - dt * 3)
    if (s.pull >= 1 && s.pull < 2) s.pull = reduced ? 2 : min(2, s.pull + dt * 1.7)

    if (!s.open) {
      if (s.dirty) {
        s.dirty = false
        const g = s.torn.getContext('2d')
        if (g) {
          // white paper first with slightly smaller holes, so every tear has a white edge
          g.globalCompositeOperation = 'source-over'
          g.clearRect(0, 0, W, H)
          g.drawImage(s.paper, 0, 0, W, H)
          g.globalCompositeOperation = 'destination-out'
          for (let i = 0; i < 8; i++) g.drawImage(s.holes, cos((i * PI) / 4) * 3.5, sin((i * PI) / 4) * 3.5, W, H)
          g.globalCompositeOperation = 'destination-over'
          g.fillStyle = '#fff7ec'
          g.beginPath()
          g.roundRect(0.5, 0.5, W - 1, H - 1, 8)
          g.fill()
          g.globalCompositeOperation = 'destination-out'
          g.drawImage(s.holes, 0, 0, W, H)
        }
      }
      ctx.save()
      ctx.shadowColor = 'rgba(0,0,0,.4)'
      ctx.shadowBlur = 12
      ctx.shadowOffsetY = 4
      ctx.drawImage(s.torn, AIR, AIR, W, H)
      ctx.restore()
    }
    if (s.pull < 2) {
      ctx.save()
      ctx.translate(AIR, AIR)
      ribbon(ctx, W, H, cx, cy, bowSize, ribbonColor, s.pull, s.mode === 'bow' ? px : null, py)
      ctx.restore()
    }

    for (let i = s.scraps.length - 1; i >= 0; i--) {
      const p = s.scraps[i]
      p.vx *= 1 - 1.2 * dt
      p.vy = p.vy * (1 - 1.1 * dt) + 760 * dt
      p.x += (p.vx + sin(t * 5 + p.sx) * 30) * dt
      p.y += p.vy * dt
      p.a += p.va * dt
      const fade = clamp((h - p.y) / 60, 0, 1) * clamp(min(p.x, w - p.x) / 30, 0, 1)
      if (fade <= 0 || reduced) {
        s.scraps.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.globalAlpha = fade
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a)
      // it tumbles, showing its white back
      const flip = p.edge ? cos(p.a * 1.7) : 1
      ctx.scale(1, flip)
      if (p.edge) {
        ctx.beginPath()
        p.edge.forEach((d, k) => ctx.lineTo((cos((k / 11) * TAU) * d * p.w) / 2, (sin((k / 11) * TAU) * d * p.h) / 2))
        ctx.fillStyle = '#fff7ec'
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = '#fff7ec'
        ctx.lineWidth = 3
        ctx.stroke()
        ctx.clip()
      }
      if (flip > 0) ctx.drawImage(p.edge ? s.paper : s.torn, p.sx * 2, p.sy * 2, p.w * 2, p.h * 2, -p.w / 2, -p.h / 2, p.w, p.h)
      ctx.restore()
    }
    if (reduced) return false
    return s.scraps.length > 0 || (s.pull > 0 && s.pull < 2 && s.mode !== 'bow')
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    s.open = false
    s.pull = 0
    s.key = ''
    s.holes = null
    s.cells.fill(0)
    s.scraps = []
    setOpen(false)
    wake()
  }, [resetKey, enabled])

  const wrapped = enabled && !open
  return (
    <AnticHost canvasRef={ref} bleed={AIR} className={className} style={style}>
      <div ref={inert(wrapped)}>{children}</div>
      {wrapped && (
        <button
          type="button"
          aria-label="Unwrap the present"
          onClick={(e) => {
            // the pointer has already done its part; this is for the keyboard
            if (e.detail) return
            if (s.pull < 1) s.pull = 1
            else finish()
            wake()
          }}
          style={{ position: 'absolute', inset: 0, padding: 0, border: 0, borderRadius: 10, background: 'none', cursor: 'grab', touchAction: 'none' }}
        />
      )}
    </AnticHost>
  )
}

function print(g: CanvasRenderingContext2D, w: number, h: number, paper: string, ink: string, pattern: string) {
  g.beginPath()
  g.roundRect(0, 0, w, h, 8)
  g.clip()
  g.fillStyle = paper
  g.fillRect(0, 0, w, h)
  g.fillStyle = ink
  if (pattern === 'stripes') {
    g.save()
    g.rotate(-0.6)
    for (let x = -h; x < w + h; x += 34) {
      g.fillRect(x, -10, 11, w + h * 2)
      g.fillRect(x + 16, -10, 2, w + h * 2)
    }
    g.restore()
  } else if (pattern !== 'plain') {
    for (let r = 0; r * 26 < h + 20; r++) {
      for (let c = 0; c * 46 < w + 30; c++) {
        const x = c * 46 + (r % 2 ? 33 : 10)
        const y = r * 26 + 8
        const big = (c + r) % 3 ? 5 : 9
        g.beginPath()
        if (pattern === 'dots') g.arc(x, y, big * 0.8, 0, TAU)
        else {
          for (let i = 0; i < 10; i++) {
            const a = (i * PI) / 5 - PI / 2 + c
            g.lineTo(x + cos(a) * big * (i % 2 ? 0.45 : 1), y + sin(a) * big * (i % 2 ? 0.45 : 1))
          }
        }
        g.fill()
      }
    }
  }
  // light from the top left, and the folds at each end
  const l = g.createLinearGradient(0, 0, w * 0.6, h)
  l.addColorStop(0, 'rgba(255,255,255,.28)')
  l.addColorStop(0.5, 'rgba(255,255,255,0)')
  l.addColorStop(1, 'rgba(0,0,30,.32)')
  g.fillStyle = l
  g.fillRect(0, 0, w, h)
  for (const k of [0, 1]) {
    const x = k ? w : 0
    const f = min(46, w * 0.16) * (k ? -1 : 1)
    g.beginPath()
    g.moveTo(x, 0)
    g.lineTo(x + f, h * 0.36)
    g.lineTo(x + f, h * 0.64)
    g.lineTo(x, h)
    g.fillStyle = k ? 'rgba(0,0,30,.16)' : 'rgba(255,255,255,.1)'
    g.fill()
    g.strokeStyle = 'rgba(0,0,30,.2)'
    g.stroke()
  }
}

/** Two bands and a bow. `pull` runs from tied (0) to undone (1) to gone (2). */
function ribbon(ctx: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, size: number, color: string, pull: number, hx: number | null, hy: number) {
  const band = size * 0.2
  const off = max(0, pull - 1)
  const gone = off * off
  ctx.globalAlpha = 1 - gone
  const strip = (sx: number, sy: number, sw: number, sh: number, across: boolean) => {
    ctx.fillStyle = color
    ctx.fillRect(sx, sy, sw, sh)
    const g = across ? ctx.createLinearGradient(0, sy, 0, sy + sh) : ctx.createLinearGradient(sx, 0, sx + sw, 0)
    g.addColorStop(0, 'rgba(0,0,0,.28)')
    g.addColorStop(0.3, 'rgba(255,255,255,.45)')
    g.addColorStop(0.55, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(0,0,0,.3)')
    ctx.fillStyle = g
    ctx.fillRect(sx, sy, sw, sh)
  }
  // once undone, each half slides off its own edge
  const go = 1 - off ** 1.5
  const lx = x * go
  strip(0, y - band / 2, lx, band, true)
  strip(w - (w - x) * go, y - band / 2, (w - x) * go, band, true)
  strip(x - band / 2, 0, band, y * go, false)
  strip(x - band / 2, h - (h - y) * go, band, (h - y) * go, false)
  if (pull >= 1.6) return

  const tied = 1 - min(1, pull)
  ctx.save()
  ctx.translate(x, y + gone * 160)
  ctx.rotate(gone * 0.8)
  const r = size / 2
  ctx.lineJoin = ctx.lineCap = 'round'
  // tails; the one being pulled runs out to the hand
  for (const k of [-1, 1]) {
    const held = k > 0 && hx !== null
    const ex = held ? hx - x : k * r * (0.62 + pull * 0.4)
    const ey = held ? hy - y : r * (0.95 + pull * 0.5)
    const len = hypot(ex, ey) || 1
    const nx = (-ey / len) * band * 0.42
    const ny = (ex / len) * band * 0.42
    const mx = ex * 0.4 + (held ? 0 : k * 7)
    const my = ey * 0.6
    ctx.beginPath()
    ctx.moveTo(-nx * 0.5, -ny * 0.5)
    ctx.quadraticCurveTo(mx - nx, my - ny, ex - nx, ey - ny)
    // a notch cut in the end
    ctx.lineTo(ex - (ex / len) * band * 0.5, ey - (ey / len) * band * 0.5)
    ctx.lineTo(ex + nx, ey + ny)
    ctx.quadraticCurveTo(mx + nx, my + ny, nx * 0.5, ny * 0.5)
    ctx.fillStyle = color
    ctx.fill()
    ctx.fillStyle = k < 0 ? 'rgba(0,0,0,.2)' : 'rgba(0,0,0,.08)'
    ctx.fill()
  }
  // loops, shrinking as the bow comes undone
  for (const k of [-1, 1]) {
    ctx.save()
    ctx.scale(k * (0.12 + tied * 0.88), 0.35 + tied * 0.65)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(r * 0.35, -r * 0.95, r * 1.08, -r * 0.8, r, -r * 0.12)
    ctx.bezierCurveTo(r * 0.95, r * 0.4, r * 0.4, r * 0.34, 0, 0)
    ctx.shadowColor = 'rgba(0,0,0,.35)'
    ctx.shadowBlur = 6
    ctx.shadowOffsetY = 3
    ctx.fillStyle = color
    ctx.fill()
    ctx.shadowColor = 'transparent'
    const g = ctx.createLinearGradient(0, -r * 0.7, r * 0.3, r * 0.3)
    g.addColorStop(0, 'rgba(255,255,255,.5)')
    g.addColorStop(0.5, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(0,0,0,.35)')
    ctx.fillStyle = g
    ctx.fill()
    // looking into the loop
    ctx.beginPath()
    ctx.moveTo(r * 0.2, -r * 0.14)
    ctx.bezierCurveTo(r * 0.45, -r * 0.6, r * 0.9, -r * 0.5, r * 0.82, -r * 0.14)
    ctx.bezierCurveTo(r * 0.75, r * 0.12, r * 0.45, r * 0.08, r * 0.2, -r * 0.14)
    ctx.fillStyle = 'rgba(60,20,0,.42)'
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(-band * 0.55, -band * 0.6, band * 1.1, band * 1.2, band * 0.35)
  ctx.fill()
  const k = ctx.createLinearGradient(-band / 2, -band / 2, band / 2, band / 2)
  k.addColorStop(0, 'rgba(255,255,255,.55)')
  k.addColorStop(1, 'rgba(0,0,0,.35)')
  ctx.fillStyle = k
  ctx.fill()
  ctx.restore()
}
