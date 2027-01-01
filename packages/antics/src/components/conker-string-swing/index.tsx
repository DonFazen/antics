import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface ConkerStringSwingProps extends AnticProps {
  /** The bar the conkers hang from. */
  children?: ReactNode
  /** Length of the strings in px. Default 120. */
  length?: number
  /** Conker radius in px. Default 25. */
  size?: number
  /** Good hard hits a conker survives before it smashes. Default 4. */
  toughness?: number
  /** Where the pair hangs along the bar, 0 (left) to 1 (right). Default 0.5. */
  position?: number
  /** Conker colour. Default `"#8f3d16"`. */
  color?: string
  /** String colour. Default `"#e6dcc4"`. */
  stringColor?: string
  /** Play a wooden knock on every hit. Default false. */
  sound?: boolean
  /** Called when a conker smashes. */
  onSmash?: () => void
  className?: string
  style?: CSSProperties
}

interface Nut {
  x: number
  y: number
  vx: number
  vy: number
  /** Damage: 0 is fresh, 1 smashes. */
  hurt: number
  /** String let out so far, 0..1. */
  out: number
  /** Seconds until a new one is lowered in, after a smash. */
  gone: number
  /** Crack directions. */
  seed: number
}
interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  r: number
}

const { min, max, hypot, atan2, sin, cos, abs, PI } = Math
const SIDE = 60
const GRAVITY = 2300
const fresh = (): Nut => ({ x: 0, y: 0, vx: 0, vy: 0, hurt: 0, out: 1, gone: 0, seed: rand(0, 9) })

/**
 * Two conkers on strings under a bar. Pull one back and let it swing into the
 * other. Every hard knock cracks them a little more, until one smashes and a
 * fresh conker is let down on the empty string.
 */
export function ConkerStringSwing({
  children,
  length = 120,
  size = 25,
  toughness = 4,
  position = 0.5,
  color = '#8f3d16',
  stringColor = '#e6dcc4',
  sound = false,
  onSmash,
  className,
  style,
  ...schedule
}: ConkerStringSwingProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    nuts: [fresh(), fresh()],
    bits: [] as Bit[],
    held: null as Nut | null,
    was: false,
    key: '',
    /** Last knock: where, how hard, and seconds since. */
    hx: 0,
    hy: 0,
    hit: 0,
    ht: 1,
    audio: null as AudioContext | null,
  }).current

  const knock = (v: number) => {
    const a = s.audio
    if (!sound || !a) return
    for (const [f, level] of [[420, 0.14], [1150, 0.06]]) {
      const osc = a.createOscillator()
      const gain = a.createGain()
      osc.frequency.setValueAtTime(f * rand(0.95, 1.05), a.currentTime)
      gain.gain.setValueAtTime(level * min(1, v / 600), a.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.09)
      osc.connect(gain).connect(a.destination)
      osc.start()
      osc.stop(a.currentTime + 0.1)
    }
  }

  const smash = (n: Nut) => {
    n.gone = 1.1
    if (s.held === n) s.held = null
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + rand(0, 0.5)
      const v = rand(120, 380)
      s.bits.push({ x: n.x + cos(a) * size * 0.4, y: n.y + sin(a) * size * 0.4, vx: cos(a) * v + n.vx * 0.3, vy: sin(a) * v - 130, a, va: rand(-9, 9), r: size * rand(0.4, 0.75) })
    }
    if (s.bits.length > 36) s.bits.splice(0, 9)
    onSmash?.()
  }

  const draw = ({ ctx, w, h, dt, pointer: p, reduced }: Frame) => {
    if (w <= SIDE * 2) return false // not laid out yet
    const top = h - length - size - 90 // underside of the bar
    const mid = SIDE + size * 2.2 + (w - SIDE * 2 - size * 4.4) * position
    const ax = (n: Nut) => mid + (n === s.nuts[0] ? -1 : 1) * (size + 1)
    const reach = (n: Nut) => max(size + 4, length * n.out)
    const key = [w, h, length, size, position].join()
    if (key !== s.key) {
      s.key = key
      for (const n of s.nuts) {
        n.x = ax(n)
        n.y = top + length
        n.vx = n.vy = 0
      }
    }

    if (p.down && !s.was) s.held = s.nuts.find((n) => !n.gone && hypot(p.x - n.x, p.y - n.y) < size + 9) ?? null
    if (!p.down) s.held = null
    s.was = p.down

    let busy = !!s.held
    const steps = reduced ? 1 : max(1, Math.ceil(dt / 0.004))
    const q = dt / steps
    for (let k = 0; k < steps; k++) {
      for (const n of s.nuts) {
        if (n.gone) {
          n.gone = max(0, n.gone - (reduced ? 9 : q))
          busy = true
          if (!n.gone) Object.assign(n, fresh(), { x: ax(n), y: top + size + 4, out: reduced ? 1 : 0.2 })
          continue
        }
        if (n.out < 1) {
          n.out = min(1, n.out + q * 2)
          busy = true
        }
        const x0 = n.x
        const y0 = n.y
        if (s.held === n) {
          n.x += (p.x - n.x) / (steps - k)
          n.y += (p.y - n.y) / (steps - k)
        } else if (reduced) {
          n.x = ax(n)
          n.y = top + length
        } else {
          n.vy += GRAVITY * q
          n.x += n.vx * q
          n.y += n.vy * q
        }
        // the string can go slack but never stretches
        const dx = n.x - ax(n)
        const dy = n.y - top
        const d = hypot(dx, dy) || 1
        const L = reach(n)
        if (d > L) {
          n.x = ax(n) + (dx / d) * L
          n.y = top + (dy / d) * L
          const out = (n.vx * dx + n.vy * dy) / d
          if (out > 0) {
            n.vx -= (out * dx) / d
            n.vy -= (out * dy) / d
          }
        }
        if (n.y < top + size) {
          n.y = top + size
          n.vy = abs(n.vy) * 0.4
        }
        if (s.held === n) {
          n.vx = clamp((n.x - x0) / (q + 1e-4), -900, 900)
          n.vy = clamp((n.y - y0) / (q + 1e-4), -900, 900)
        } else {
          const drag = Math.exp(-q * (hypot(n.vx, n.vy) < 60 ? 3 : 0.7))
          n.vx *= drag
          n.vy *= drag
        }
      }
      /* the knock */
      const [a, b] = s.nuts
      const dx = b.x - a.x
      const dy = b.y - a.y
      const d = hypot(dx, dy) || 1
      if (a.gone || b.gone || d >= size * 2) continue
      const nx = dx / d
      const ny = dy / d
      const share = s.held === a ? 0 : s.held === b ? 1 : 0.5 // a held conker does not give way
      const lap = size * 2 - d
      a.x -= nx * lap * share
      a.y -= ny * lap * share
      b.x += nx * lap * (1 - share)
      b.y += ny * lap * (1 - share)
      const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
      if (v <= 0) continue
      const struck = abs(a.vx * nx + a.vy * ny) > abs(b.vx * nx + b.vy * ny) ? b : a
      const j = v * 0.93 * 2
      a.vx -= nx * j * share
      a.vy -= ny * j * share
      b.vx += nx * j * (1 - share)
      b.vy += ny * j * (1 - share)
      if (v < 90 || s.ht < 0.06) continue
      s.hx = a.x + nx * size
      s.hy = a.y + ny * size
      s.hit = min(1, v / 650)
      s.ht = 0
      knock(v)
      if (v > 240) {
        for (const n of s.nuts) n.hurt += (min(1.2, v / 620) * (n === struck ? 1 : 0.35)) / toughness
        for (const n of s.nuts) if (n.hurt >= 0.99) smash(n)
      }
    }

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    for (const n of s.nuts) {
      const x = n.gone ? ax(n) : n.x
      const y = n.gone ? top + length * 0.8 : n.y
      const slack = max(0, reach(n) - hypot(x - ax(n), y - top))
      const a = n.gone ? 0 : atan2(ax(n) - x, y - top)
      ctx.strokeStyle = stringColor
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(ax(n), top - 1)
      ctx.quadraticCurveTo((ax(n) + x) / 2 + slack * 0.2, (top + y) / 2 + slack * 0.6, x, y - size * (n.gone ? 0 : 0.5))
      ctx.stroke()
      ctx.fillStyle = '#7d8596'
      ctx.beginPath()
      ctx.roundRect(ax(n) - 5, top - 2, 10, 6, 2)
      ctx.fill()
      if (!n.gone) paint(ctx, n, a, size, color, stringColor)
      if (!s.held && (hypot(n.vx, n.vy) > 4 || abs(x - ax(n)) > 1.5)) busy = true
    }
    s.bits = s.bits.filter((b) => {
      if (reduced) return false
      b.vy += 1500 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.a += b.va * dt
      ctx.save()
      ctx.globalAlpha = clamp((h - b.y) / 60, 0, 1)
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a)
      ctx.beginPath() // a wedge: skin on the curve, pale flesh inside
      ctx.moveTo(-b.r * 0.5, 0)
      ctx.lineTo(b.r * 0.4, -b.r * 0.55)
      ctx.quadraticCurveTo(b.r * 0.95, 0, b.r * 0.4, b.r * 0.55)
      ctx.closePath()
      ctx.fillStyle = '#f3e2b8'
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(b.r * 0.4, -b.r * 0.55)
      ctx.quadraticCurveTo(b.r * 0.95, 0, b.r * 0.4, b.r * 0.55)
      ctx.strokeStyle = color
      ctx.lineWidth = b.r * 0.28
      ctx.stroke()
      ctx.restore()
      return b.y < h
    })
    if (s.ht < 0.28 && !reduced) {
      s.ht += dt
      const u = min(1, s.ht / 0.28)
      ctx.strokeStyle = `rgba(255,226,150,${(1 - u) * 0.95})`
      ctx.lineWidth = 3 * (1 - u) + 0.5
      ctx.beginPath()
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + 0.3
        const r = 8 + u * 46 * s.hit
        ctx.moveTo(s.hx + cos(a) * r, s.hy + sin(a) * r)
        ctx.lineTo(s.hx + cos(a) * (r + 16 * s.hit * (1 - u)), s.hy + sin(a) * (r + 16 * s.hit * (1 - u)))
      }
      ctx.stroke()
      busy = true
    } else s.ht = 1
    return !reduced && (busy || s.bits.length > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)
  useGrab(ref, enabled, (x, y) => (s.held ? 'grabbing' : s.nuts.some((n) => !n.gone && hypot(x - n.x, y - n.y) < size + 9) && 'grab'))

  useEffect(() => {
    if (!sound || !enabled) return
    const start = () => void (s.audio ??= new AudioContext()).resume()
    addEventListener('pointerdown', start)
    return () => {
      removeEventListener('pointerdown', start)
      s.audio?.close()
      s.audio = null
    }
  }, [sound, enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[0, SIDE, length + size + 90, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function paint(ctx: CanvasRenderingContext2D, n: Nut, a: number, r: number, color: string, string: string) {
  ctx.save()
  ctx.translate(n.x, n.y)
  ctx.rotate(a)
  ctx.beginPath()
  ctx.moveTo(0, -r * 0.94)
  ctx.bezierCurveTo(r * 0.8, -r * 1.02, r * 1.16, -r * 0.2, r * 0.98, r * 0.3)
  ctx.bezierCurveTo(r * 0.76, r * 0.92, r * 0.3, r, 0, r)
  ctx.bezierCurveTo(-r * 0.3, r, -r * 0.76, r * 0.92, -r * 0.98, r * 0.3)
  ctx.bezierCurveTo(-r * 1.16, -r * 0.2, -r * 0.8, -r * 1.02, 0, -r * 0.94)
  ctx.fillStyle = color
  ctx.fill()
  ctx.save()
  ctx.clip()
  // polished wood: grain, then round shading
  ctx.strokeStyle = 'rgba(30,8,0,.2)'
  ctx.lineWidth = r * 0.07
  for (let i = -3; i < 4; i++) {
    ctx.beginPath()
    ctx.moveTo(i * r * 0.16, -r)
    ctx.quadraticCurveTo(i * r * 0.44, 0, i * r * 0.16, r)
    ctx.stroke()
  }
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.15)
  g.addColorStop(0, 'rgba(255,196,130,.6)')
  g.addColorStop(0.45, 'rgba(255,150,80,.08)')
  g.addColorStop(1, 'rgba(25,4,0,.72)')
  ctx.fillStyle = g
  ctx.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4)
  // the pale scar on top
  ctx.fillStyle = '#e9d3a6'
  ctx.beginPath()
  ctx.ellipse(0, -r * 0.92, r * 0.62, r * 0.33, 0, 0, TAU)
  ctx.fill()
  // cracks
  ctx.strokeStyle = '#f3e2b8'
  ctx.lineWidth = r * 0.08
  ctx.beginPath()
  for (let i = 0; i < min(7, n.hurt * 8 + (n.hurt > 0 ? 0.99 : 0)) - 0.5; i++) {
    let c = n.seed + i * 2.4
    let x = cos(n.seed) * r * 0.25
    let y = r * 0.1 + sin(n.seed) * r * 0.2
    ctx.moveTo(x, y)
    for (let k = 0; k < 3; k++) {
      c += k % 2 ? 0.8 : -0.8
      x += cos(c) * r * 0.36
      y += sin(c) * r * 0.36
      ctx.lineTo(x, y)
    }
  }
  ctx.stroke()
  ctx.restore()
  ctx.fillStyle = 'rgba(255,255,255,.75)'
  ctx.beginPath()
  ctx.ellipse(-r * 0.45, -r * 0.3, r * 0.2, r * 0.11, -0.8, 0, PI * 2)
  ctx.fill()
  // the knot underneath
  ctx.fillStyle = ctx.strokeStyle = string
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(-3, r + 9)
  ctx.lineTo(0, r + 2)
  ctx.lineTo(4, r + 10)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, r + 2, 3.6, 0, TAU)
  ctx.fill()
  ctx.restore()
}

/** Cursor and touch manners: a press on the toy must not select text or scroll the page. */
function useGrab(
  ref: RefObject<HTMLCanvasElement | null>,
  on: boolean,
  hit: (x: number, y: number) => string | false | undefined,
) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    if (!on) return
    const root = document.documentElement.style
    let shown = ''
    const at = (p: MouseEvent | Touch) => {
      const r = ref.current!.getBoundingClientRect()
      return latest.current(p.clientX - r.left, p.clientY - r.top) || ''
    }
    const press = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      if (at('touches' in e ? e.touches[0] : e)) e.preventDefault()
    }
    const move = (e: PointerEvent) => {
      const c = at(e)
      if (c !== shown) root.cursor = shown = c
    }
    addEventListener('mousedown', press)
    addEventListener('touchstart', press, { passive: false })
    addEventListener('pointermove', move)
    return () => {
      removeEventListener('mousedown', press)
      removeEventListener('touchstart', press)
      removeEventListener('pointermove', move)
      if (shown) root.cursor = ''
    }
  }, [on])
}
