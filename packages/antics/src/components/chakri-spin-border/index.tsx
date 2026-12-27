import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, pick, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ChakriSpinBorderProps extends AnticProps {
  /** The element the firework sits on, usually a button. */
  children: ReactNode
  /** Diameter of the ground spinner in px. Default 52. */
  size?: number
  /** Colours of the sparks, from the middle of a spin outwards. */
  sparkColors?: string[]
  /** The two paper colours of the coil. */
  colors?: [string, string]
  /** How far the ring of sparks can reach, in px. Default 130. */
  reach?: number
  /** Seconds a hard spin keeps burning. Default 5. */
  burnSeconds?: number
  /** Which top corner it sits on. Default `"right"`. */
  corner?: 'left' | 'right'
  className?: string
  style?: CSSProperties
}

const MAX = 460
const SPARKS = ['#fff6d0', '#ffd23f', '#ff7a2f', '#ff3d81']
const PAPER: [string, string] = ['#e5263f', '#ffc928']

/** The same colour, fully see-through: glows that end in plain `transparent` turn grey on the way out. */
const clear = (c: string) => (/^#(\w{3}|\w{6})$/.test(c) ? c + (c.length < 5 ? '0' : '00') : 'transparent')

/**
 * A coiled ground firework sits on the corner of whatever you wrap. Flick or
 * drag it round and it lights: sparks fly off in a ring that widens with the
 * speed, and more of them race around the edge of the element.
 */
export function ChakriSpinBorder({
  children,
  size = 52,
  sparkColors = SPARKS,
  colors = PAPER,
  reach = 130,
  burnSeconds = 5,
  corner = 'right',
  className,
  style,
  ...schedule
}: ChakriSpinBorderProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement>(null)
  const s = useRef({
    a: 0,
    spin: 0,
    held: false,
    lit: false,
    fresh: true, // the pointer has left since the last flick
    px: -1e4,
    py: -1e4,
    owed: 0,
    lap: 0,
    sparks: [] as { x: number; y: number; vx: number; vy: number; life: number; c: string }[],
    racers: [] as { p: number; v: number; life: number; c: string }[],
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    const { sparks, racers } = s
    const r = size / 2
    const bw = w - reach * 2
    const bh = h - reach * 2
    const cx = corner === 'left' ? reach - r * 0.5 : reach + bw + r * 0.5
    const cy = reach - r * 0.5
    const hues = sparkColors.length ? sparkColors : SPARKS
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'

    if (s.held && !pointer.down) {
      s.held = false
      // any twist of the hand is enough to light it
      if (Math.abs(s.spin) > 1.5) s.spin = Math.sign(s.spin) * Math.max(24, Math.abs(s.spin) * 1.3)
    }
    // closest point of this frame's pointer move to the middle, so a fast flick cannot skip it
    const mx = pointer.x - s.px
    const my = pointer.y - s.py
    const u = clamp(((cx - s.px) * mx + (cy - s.py) * my) / (mx * mx + my * my || 1), 0, 1)
    const nx = s.px + mx * u - cx
    const ny = s.py + my * u - cy
    const near = s.px > -5e3 && Math.hypot(nx, ny) < r + 8
    if (near && !reduced && (mx || my)) {
      const d = Math.max(r * 0.45, Math.hypot(nx, ny))
      const speed = Math.hypot(pointer.vx, pointer.vy)
      let turn = (nx * pointer.vy - ny * pointer.vx) / (d * d)
      // right through the middle still counts as a flick
      if (Math.abs(turn) < (speed / r) * 0.5) turn = (speed / r) * 0.5 * (Math.sign(turn) || 1)
      // a flick can only speed it up, unless it goes against the spin
      if (s.held || turn * s.spin < 0 || Math.abs(turn) > Math.abs(s.spin)) s.spin += (turn - s.spin) * 0.4
    }
    s.px = pointer.x
    s.py = pointer.y
    const top = 46
    s.spin = clamp(s.spin, -top, top)
    if (!s.held) s.spin *= Math.exp((-dt * 2.4) / burnSeconds)
    if (Math.abs(s.spin) < 2.5) s.spin *= 1 - Math.min(1, dt * 2)
    if (reduced) s.spin = 0
    s.a += s.spin * dt
    const power = clamp((Math.abs(s.spin) - 4) / 20, 0, 1)

    /* sparks leave the rim at three nozzles, along the direction of travel */
    const dir = Math.sign(s.spin) || 1
    if (power) {
      s.owed += dt * (90 + power * 640)
      for (; s.owed > 1; s.owed--) {
        if (sparks.length >= MAX) continue
        const a = s.a + ((Math.random() * 3) | 0) * (TAU / 3) - dir * rand(0, 0.35)
        // drag stops them at about v / 3 from the rim: the size of the ring
        const v = (reach - r - 8) * 4.6 * (0.3 + power * 0.7) * rand(0.45, 1)
        const out = rand(0.35, 0.8)
        sparks.push({
          x: cx + Math.cos(a) * r,
          y: cy + Math.sin(a) * r,
          vx: (Math.cos(a) * out - Math.sin(a) * dir) * v * 0.8,
          vy: (Math.sin(a) * out + Math.cos(a) * dir) * v * 0.8,
          life: 1,
          c: '',
        })
      }
      s.lap += dt * (3 + power * 16)
      for (; s.lap > 1; s.lap--) {
        if (racers.length < 28) racers.push({ p: corner === 'left' ? 0 : bw, v: (Math.random() < 0.7 ? dir : -dir) * rand(260, 480 + power * 400), life: 1, c: pick(hues) })
      }
    }
    ctx.globalCompositeOperation = 'lighter'
    if (power) {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r + power * (reach * 0.85 - r))
      g.addColorStop(0, hues[1 % hues.length])
      g.addColorStop(1, clear(hues[1 % hues.length]))
      ctx.globalAlpha = 0.12 + power * 0.2
      ctx.fillStyle = g
      // the glow stays off the element, so its label keeps its contrast
      ctx.beginPath()
      ctx.rect(0, 0, w, h)
      ctx.rect(reach, reach, bw, bh)
      ctx.fill('evenodd')
    }
    ctx.lineWidth = 1.9
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]
      p.life -= dt * 1.7
      if (p.life <= 0) {
        sparks.splice(i, 1)
        continue
      }
      const k = Math.exp(-dt * 3)
      p.vx *= k
      p.vy = p.vy * k + 60 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = Math.min(1, p.life * 2)
      ctx.strokeStyle = hues[Math.min(hues.length - 1, ((1 - p.life) * hues.length * 1.2) | 0)]
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06)
      ctx.stroke()
    }

    /* sparks racing round the edge of the element */
    const inner = host.current?.firstElementChild
    const cr = inner && racers.length ? Math.min(parseFloat(getComputedStyle(inner).borderTopLeftRadius) || 0, bh / 2, bw / 2) : 0
    const total = 2 * (bw + bh)
    const at = (p: number): [number, number] => {
      p = ((p % total) + total) % total
      let x = p < bw ? p : p < bw + bh ? bw : p < bw * 2 + bh ? bw * 2 + bh - p : 0
      let y = p < bw ? 0 : p < bw + bh ? p - bw : p < bw * 2 + bh ? bh : total - p
      // pull square corners in to the rounded ones
      const ix = clamp(x, cr, bw - cr)
      const iy = clamp(y, cr, bh - cr)
      const d = Math.hypot(x - ix, y - iy)
      if (x !== ix && y !== iy && d > cr) {
        x = ix + ((x - ix) / d) * cr
        y = iy + ((y - iy) / d) * cr
      }
      return [reach + x, reach + y]
    }
    for (let i = racers.length - 1; i >= 0; i--) {
      const q = racers[i]
      q.p += q.v * dt
      q.life -= dt * 0.9
      if (q.life <= 0) {
        racers.splice(i, 1)
        continue
      }
      ctx.strokeStyle = q.c
      for (let k = 0; k < 9; k++) {
        ctx.globalAlpha = Math.min(1, q.life * 2) * (1 - k / 9)
        ctx.lineWidth = 3.4 - k * 0.3
        ctx.beginPath()
        ctx.moveTo(...at(q.p - Math.sign(q.v) * k * 6))
        ctx.lineTo(...at(q.p - Math.sign(q.v) * (k + 1) * 6))
        ctx.stroke()
      }
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1

    if (reduced && s.lit) {
      // a still picture of the ring of sparks
      ctx.lineWidth = 2
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * TAU
        const q = r + 8 + (i % 3) * (reach - r) * 0.24
        ctx.strokeStyle = hues[(i % 3) % hues.length]
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q)
        ctx.lineTo(cx + Math.cos(a + 0.12) * (q + 14), cy + Math.sin(a + 0.12) * (q + 14))
        ctx.stroke()
      }
    }

    /* the coil: one long paper tube wound into a disc */
    ctx.save()
    ctx.translate(cx, cy)
    ctx.shadowColor = 'rgba(0,0,0,.45)'
    ctx.shadowBlur = 8
    ctx.shadowOffsetY = 3
    ctx.fillStyle = colors[0]
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, TAU)
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.rotate(s.a)
    const turns = 3.5
    const tube = r / (turns + 0.6)
    const coil = (width: number, c: string, shift: number) => {
      ctx.strokeStyle = c
      ctx.lineWidth = width
      ctx.beginPath()
      for (let i = 0; i <= 90; i++) {
        const k = i / 90
        const q = tube * 0.6 + k * (r - tube * 1.1) + shift
        ctx.lineTo(Math.cos(k * turns * TAU) * q, Math.sin(k * turns * TAU) * q)
      }
      ctx.stroke()
    }
    coil(tube * 0.86, 'rgba(0,0,0,.35)', 0)
    coil(tube * 0.7, colors[0], 0)
    // printed stripes along the tube
    ctx.lineCap = 'butt'
    ctx.setLineDash([size * 0.09, size * 0.09])
    coil(tube * 0.7, colors[1] ?? colors[0], 0)
    ctx.setLineDash([])
    ctx.lineCap = 'round'
    coil(tube * 0.16, 'rgba(255,255,255,.55)', -tube * 0.18)
    // the fuse sticks out of the last turn
    ctx.strokeStyle = '#8fd6a0'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(r - tube * 0.4, -2)
    ctx.quadraticCurveTo(r + 5, 1, r + 7, 8)
    ctx.stroke()
    if (power) {
      // spinning too fast to see: it blurs into rings of light
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = power
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i ? hues[i % hues.length] : '#fff'
        ctx.lineWidth = 4 - i
        ctx.beginPath()
        ctx.arc(0, 0, r - i * 3, (i * TAU) / 3, (i * TAU) / 3 + 1.7)
        ctx.stroke()
      }
    }
    ctx.restore()
    // hub
    const g = ctx.createRadialGradient(cx - 1.5, cy - 1.5, 0, cx, cy, tube * 0.8)
    g.addColorStop(0, '#fff')
    g.addColorStop(1, '#9099aa')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(cx, cy, tube * 0.75, 0, TAU)
    ctx.fill()
    return !reduced && (s.held || Math.abs(s.spin) > 0.05 || sparks.length > 0 || racers.length > 0)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={reach} className={className} style={{ width: 'fit-content', maxWidth: '100%', ...style }}>
      {children}
      {enabled && (
        <button
          type="button"
          aria-label="Spin the firework"
          onPointerDown={() => (s.held = true)}
          onClick={() => {
            // a tap or a key press gives it a good twist; a drag has done that already
            if (Math.abs(s.spin) < 12) s.spin = 34
            s.lit = !s.lit // only shown under reduced motion
            wake()
          }}
          style={{
            position: 'absolute',
            top: -size * 0.75,
            [corner]: -size * 0.75,
            width: size,
            height: size,
            padding: 0,
            border: 0,
            borderRadius: '50%',
            background: 'none',
            cursor: 'grab',
            touchAction: 'none',
            zIndex: 2,
          }}
        />
      )}
    </AnticHost>
  )
}
