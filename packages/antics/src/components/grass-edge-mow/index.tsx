import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface GrassEdgeMowProps extends AnticProps {
  /** The footer or card the lawn grows on. */
  children: ReactNode
  /** Height of the uncut grass in px. Default 34. */
  height?: number
  /** Length of the mower in px. Default 78. */
  size?: number
  /** Grass colours, mixed at random. */
  grassColors?: string[]
  /** Mower colour. Default `"#e5483c"`. */
  mowerColor?: string
  /** Seconds cut grass takes to grow back. Default 14. */
  regrow?: number
  /** Dandelions per 100 px of lawn. Default 2. */
  dandelions?: number
  /** Called when the whole lawn has been cut. */
  onMown?: () => void
  className?: string
  style?: CSSProperties
}

interface Bit { x: number; y: number; vx: number; vy: number; a: number; age: number; c: string; seed: boolean }

const { abs, cos, exp, max, min, round, sign, sin } = Math
const TOP = 150
const SIDE = 44
const GAP = 3 // between blades
const SHORT = 0.2 // cut grass, as a share of full height
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`
const noise = (n: number) => abs(sin(n * 91.7 + 3) * 43758.5) % 1

/**
 * A strip of lawn grows along the top edge of a footer, with a mower parked
 * on it. Drag the mower and it cuts: clippings fly, dandelion clocks burst
 * and light and dark stripes follow the way you went. Then it all grows back.
 */
export function GrassEdgeMow({
  children,
  height = 34,
  size = 78,
  grassColors = ['#4e9f3d', '#68b84a', '#3d8a3a'],
  mowerColor = '#e5483c',
  regrow = 14,
  dandelions = 2,
  onMown,
  className,
  style,
  ...schedule
}: GrassEdgeMowProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    tall: new Float32Array(0), // 0 cut .. 1 full
    bend: new Float32Array(0),
    dir: new Int8Array(0), // the way it was last mown
    bits: [] as Bit[],
    x: -1,
    v: 0,
    face: 1,
    turn: 1,
    wheel: 0,
    held: false,
    gx: 0,
    was: false,
    done: false,
    hop: 0,
    vhop: 0,
    px: -1e4,
    cursor: '',
  }).current
  const M = size
  const hit = (x: number, y: number) => {
    const on = y > TOP - M * 0.72 && y < TOP + 2 && x > s.x - M * (s.face > 0 ? 0.95 : 0.55) && x < s.x + M * (s.face > 0 ? 0.55 : 0.95)
    // pressing on tall grass calls the mower over
    const i = round((x - SIDE) / GAP)
    return on ? 2 : y < TOP + 3 && y > TOP - height && s.tall[i] > 0.5 ? 1 : 0
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 140) return false // no room, or not laid out yet
    const span = w - SIDE * 2
    const n = Math.floor(span / GAP) + 1
    if (n < 4) return
    if (s.tall.length !== n) {
      s.tall = new Float32Array(n).fill(1)
      s.bend = new Float32Array(n)
      s.dir = new Int8Array(n)
      s.x = SIDE + M * 0.75
      // one strip already done, to show how
      for (let i = 0; i * GAP < M * 1.2; i++) {
        s.tall[i] = 0
        s.dir[i] = 1
      }
    }
    const lo = SIDE + M * 0.3
    const hi = w - SIDE - M * 0.3
    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const over = hit(px, py)
    if (pressed && over) {
      s.held = true
      s.gx = over === 2 ? px - s.x : 0
    }
    if (!pointer.down) s.held = false

    /* the mower drives to the pointer; it has some weight */
    const from = s.x
    if (s.held) {
      const to = clamp(px - s.gx, lo, hi)
      s.x = reduced ? to : lerp(s.x, to, min(1, dt * 16))
      if (abs(to - s.x) > 6) s.face = sign(to - s.x)
    }
    s.v = lerp(s.v, (s.x - from) / (dt || 1), min(1, dt * 20))
    s.wheel += s.x - from
    s.turn = reduced ? s.face : clamp(s.turn + sign(s.face - s.turn) * dt * 9, min(s.turn, s.face), max(s.turn, s.face))
    const running = s.held

    /* cut everything between the last place and this one */
    const a = min(from, s.x) - M * 0.36
    const b = max(from, s.x) + M * 0.36
    const spit = (x: number, y: number, seed: boolean, c: string) => {
      if (s.bits.length > 210 || reduced) return
      s.bits.push({ x, y, vx: seed ? rand(-70, 70) : -s.face * rand(40, 260) + s.v * 0.2, vy: seed ? -rand(20, 110) : -rand(110, 380), a: rand(0, TAU), age: 0, c, seed })
    }
    const bloom = (i: number) => noise(i * 1.7) < (dandelions * GAP) / 100
    let uncut = 0
    let busy = running || s.bits.length > 0 || abs(s.hop) + abs(s.vhop) > 0.05
    const passing = pointer.inside && py > TOP - height - 12 && py < TOP + 6 && !s.held && s.px > -1e3
    const sweep = passing ? px - s.px : 0
    for (let i = 0; i < n; i++) {
      const x = SIDE + i * GAP
      if (running && x > a && x < b && s.tall[i] > 0) {
        if (s.tall[i] > 0.25) {
          const c = grassColors[i % max(1, grassColors.length)] ?? '#4e9f3d'
          for (let k = 0; k < 2; k++) spit(s.x - s.face * M * 0.25, TOP - 12, false, k ? mix(c, '#fff', 25) : c)
          if (bloom(i) && s.tall[i] > 0.7) for (let k = 0; k < 12; k++) spit(x, TOP - height * 1.2, true, '#f4f7ff')
        }
        s.tall[i] = 0
        s.dir[i] = s.face
      } else if (s.tall[i] < 1 && !(running && x > a - 20 && x < b + 20)) {
        s.tall[i] = min(1, s.tall[i] + (dt / max(1, regrow)) * (0.7 + noise(i) * 0.6))
        if (!reduced || s.tall[i] < 1) busy = true
      }
      if (s.tall[i] > 0.12) uncut++
      // blades lean away from a passing cursor, and spring back
      if (sweep && x > min(s.px, px) - 16 && x < max(s.px, px) + 16) s.bend[i] = clamp(s.bend[i] + sweep * 0.035, -1.1, 1.1)
      s.bend[i] *= exp(-4 * dt)
      if (abs(s.bend[i]) > 0.01) busy = true
    }
    s.px = pointer.inside ? px : -1e4
    if (uncut > n * 0.4) s.done = false
    if (uncut < n * 0.06 && !s.done) {
      // the last blade: a little jump for joy, and grass everywhere
      s.done = true
      s.vhop = -230
      for (let k = 0; k < 90; k++) {
        spit(rand(SIDE, w - SIDE), TOP - 4, k % 5 === 0, k % 5 ? (grassColors[k % max(1, grassColors.length)] ?? '#4e9f3d') : '#fff')
      }
      onMown?.()
    }
    if (s.hop < 0 || s.vhop) {
      s.vhop += 1100 * dt
      s.hop += s.vhop * dt
      if (s.hop >= 0 || reduced) s.hop = s.vhop = 0
    }

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    /* turf, striped by the way it was mown */
    for (let i = 0; i < n - 1; i++) {
      const c = grassColors[0] ?? '#4e9f3d'
      ctx.fillStyle = s.dir[i] > 0 ? mix(c, '#f2ffb0', 30 * (1 - s.tall[i])) : s.dir[i] < 0 ? mix(c, '#06280f', 28 * (1 - s.tall[i])) : c
      ctx.fillRect(SIDE + i * GAP, TOP - 4, GAP + 0.6, 5)
    }
    const blades = (back: boolean) => {
      grassColors.forEach((c, g) => {
        for (const stripe of [0, 1, -1]) {
          ctx.strokeStyle = back ? mix(c, '#06280f', 42) : stripe ? mix(c, stripe > 0 ? '#f2ffb0' : '#06280f', 28) : c
          ctx.lineWidth = back ? 2.6 : 2.2
          ctx.beginPath()
          for (let i = back ? 1 : 0; i < n; i += 2) {
            const k = floorHash(i) % grassColors.length
            const cut = s.tall[i] < 0.5 ? s.dir[i] : 0
            if (k !== g || cut !== stripe) continue
            const x = SIDE + i * GAP
            const len = height * (SHORT + s.tall[i] * (1 - SHORT)) * (0.72 + noise(i) * 0.42) * (back ? 1.12 : 1)
            const wind = reduced ? 0 : sin(t * 1.6 + x * 0.02) * 0.09 * s.tall[i]
            const lean = (noise(i + 50) - 0.5) * 0.5 + wind + s.bend[i]
            ctx.moveTo(x, TOP)
            ctx.quadraticCurveTo(x, TOP - len * 0.6, x + sin(lean) * len, TOP - len * cos(lean * 0.9))
          }
          ctx.stroke()
        }
      })
    }
    blades(true)
    for (let i = 0; i < n; i++) {
      if (!bloom(i) || s.tall[i] < 0.55) continue
      const up = height * (0.6 + s.tall[i] * 0.75)
      const x = SIDE + i * GAP + sin(s.bend[i] + (reduced ? 0 : sin(t * 1.6 + i) * 0.06)) * up
      const y = TOP - up
      ctx.strokeStyle = '#8fbf6a'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(SIDE + i * GAP, TOP)
      ctx.quadraticCurveTo(SIDE + i * GAP, TOP - up * 0.5, x, y)
      ctx.stroke()
      const r = height * 0.24 * clamp((s.tall[i] - 0.55) * 4, 0, 1)
      if (i % 3) {
        // a clock
        ctx.fillStyle = 'rgba(240,246,255,.32)'
        dot(ctx, x, y, r)
        ctx.strokeStyle = 'rgba(255,255,255,.85)'
        ctx.lineWidth = 0.9
        ctx.beginPath()
        for (let k = 0; k < 12; k++) {
          ctx.moveTo(x, y)
          ctx.lineTo(x + cos(k * 0.524) * r, y + sin(k * 0.524) * r)
        }
        ctx.stroke()
      } else {
        ctx.fillStyle = '#e8a91c'
        dot(ctx, x, y, r * 0.8)
        ctx.fillStyle = '#ffd84a'
        dot(ctx, x, y - r * 0.12, r * 0.6)
      }
    }

    /* mower, cutting to the right and mirrored when needed */
    ctx.save()
    ctx.translate(s.x, TOP + s.hop)
    ctx.scale((abs(s.turn) < 0.2 ? 0.2 : s.turn) * M, M)
    ctx.rotate(clamp(-abs(s.v) * 0.00006, -0.08, 0) + (s.hop ? -0.12 : 0))
    if (running && !reduced) ctx.translate(sin(t * 90) * 0.006, sin(t * 113) * 0.008)
    const red = ctx.createLinearGradient(0, -0.36, 0, -0.08)
    red.addColorStop(0, mix(mowerColor, '#fff', 38))
    red.addColorStop(0.4, mowerColor)
    red.addColorStop(1, mix(mowerColor, '#20000a', 42))
    ctx.strokeStyle = '#aab3c5'
    ctx.lineWidth = 0.035
    ctx.beginPath()
    ctx.moveTo(-0.24, -0.2)
    ctx.lineTo(-0.74, -0.66)
    ctx.lineTo(-0.88, -0.66)
    ctx.stroke()
    ctx.strokeStyle = '#2b2f3d'
    ctx.lineWidth = 0.055
    ctx.beginPath()
    ctx.moveTo(-0.78, -0.66)
    ctx.lineTo(-0.9, -0.66)
    ctx.stroke()
    // grass box
    ctx.fillStyle = '#4a5268'
    ctx.beginPath()
    ctx.moveTo(-0.24, -0.3)
    ctx.lineTo(-0.58, -0.36)
    ctx.quadraticCurveTo(-0.62, -0.12, -0.5, -0.1)
    ctx.lineTo(-0.24, -0.12)
    ctx.fill()
    // deck and engine
    ctx.fillStyle = red
    ctx.beginPath()
    ctx.moveTo(-0.34, -0.07)
    ctx.quadraticCurveTo(-0.34, -0.26, -0.16, -0.27)
    ctx.lineTo(0.18, -0.27)
    ctx.quadraticCurveTo(0.42, -0.24, 0.44, -0.07)
    ctx.fill()
    ctx.fillStyle = '#343a4b'
    ctx.beginPath()
    ctx.roundRect(-0.13, -0.42, 0.27, 0.17, 0.04)
    ctx.fill()
    ctx.fillStyle = '#8791a8'
    ctx.beginPath()
    ctx.roundRect(-0.09, -0.47, 0.19, 0.07, 0.03)
    ctx.fill()
    ctx.fillStyle = '#cfd6e4'
    for (const k of [0, 1, 2]) ctx.fillRect(-0.08 + k * 0.065, -0.375, 0.03, 0.07)
    ctx.fillStyle = 'rgba(255,255,255,.45)'
    ctx.beginPath()
    ctx.roundRect(0.18, -0.235, 0.14, 0.03, 0.015)
    ctx.fill()
    for (const [x, r] of [[-0.25, 0.115], [0.3, 0.095]]) {
      ctx.fillStyle = '#20232f'
      dot(ctx, x, -r, r)
      ctx.fillStyle = '#e8ebf2'
      dot(ctx, x, -r, r * 0.52)
      ctx.strokeStyle = '#6f788e'
      ctx.lineWidth = 0.02
      ctx.beginPath()
      for (let k = 0; k < 3; k++) {
        const q = (s.wheel / (M * r)) * s.face + k * 1.047
        ctx.moveTo(x - cos(q) * r * 0.5, -r - sin(q) * r * 0.5)
        ctx.lineTo(x + cos(q) * r * 0.5, -r + sin(q) * r * 0.5)
      }
      ctx.stroke()
    }
    ctx.restore()

    blades(false)

    s.bits = s.bits.filter((p) => {
      p.age += dt
      if (p.seed) {
        p.vx = lerp(p.vx, sin(p.age * 2 + p.a) * 40, min(1, dt * 1.5))
        p.vy = lerp(p.vy, -16 + sin(p.a) * 14, min(1, dt * 1.6))
      } else {
        p.vx *= exp(-1.2 * dt)
        p.vy += 760 * dt
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      const life = p.seed ? 3 : 1.6
      ctx.save()
      ctx.globalAlpha = clamp(min((life - p.age) * 2, min(p.x, w - p.x, p.y) / 20), 0, 1)
      ctx.translate(p.x, p.y)
      ctx.rotate(p.seed ? p.vx * 0.01 : p.a + p.age * 9)
      ctx.strokeStyle = p.c
      ctx.lineWidth = p.seed ? 1 : 2.4
      ctx.beginPath()
      if (p.seed) {
        ctx.moveTo(0, 7)
        ctx.lineTo(0, 0)
        for (const k of [-4, -1.5, 1.5, 4]) {
          ctx.moveTo(0, 0)
          ctx.lineTo(k, -4)
        }
      } else {
        ctx.moveTo(-4, 0)
        ctx.quadraticCurveTo(0, -2, 4.5, 0)
      }
      ctx.stroke()
      ctx.restore()
      return p.age < life && (p.seed || p.y < TOP || p.vy < 0)
    })

    const want = s.held ? 'grabbing' : over === 2 ? 'grab' : over ? 'pointer' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    if (reduced || !busy) return false
  }

  const { ref } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      if (hit(p.clientX - r.left, p.clientY - r.top)) e.preventDefault()
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
    }
  }, [enabled, size, height])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** A steady scramble of whole numbers, so neighbours differ. */
const floorHash = (i: number) => (i * 7 + (i >> 3) * 5) % 97

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}
