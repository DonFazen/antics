import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface WindChimeHangProps extends AnticProps {
  /** The bar the chime hangs from. */
  children?: ReactNode
  /** How many tubes. Default 6. */
  tubes?: number
  /** Length of the longest tube in px. Default 150. */
  length?: number
  /** Where it hangs along the bar, 0 (left) to 1 (right). Default 0.5. */
  position?: number
  /** Tube colours, used in turn from left to right. */
  tubeColors?: string[]
  /** Colour of the wooden parts. Default `"#b0713a"`. */
  wood?: string
  /** Ring softly when tubes touch. Default false. */
  sound?: boolean
  /** Loudness of the ringing, 0 to 1. Default 0.4. */
  volume?: number
  className?: string
  style?: CSSProperties
}

/** A tube, or the clapper in the middle of the row. */
interface Rod {
  /** Pivot, from the centre of the disc. */
  x: number
  len: number
  /** Half width. */
  r: number
  a: number
  va: number
  /** How hard it is ringing, 0..1. */
  ring: number
  /** Index of the tube, -1 for the clapper. */
  n: number
}

const { min, max, abs, sin, cos, atan2, exp } = Math
const SIDE = 60
const DISC = 34 // disc below the bar
const THREAD = 20
const STEP = 25
const COLORS = ['#b9c6dc', '#d8c08a', '#b9c6dc', '#d8c08a']
const SCALE = [0, 2, 4, 7, 9]

/**
 * A wind chime under your navbar. Run the cursor through the tubes, or pull the
 * wooden sail and let go: the clapper knocks them, they knock each other, and
 * each one shimmers as it rings. Scrolling the page is a gust of wind.
 */
export function WindChimeHang({
  children,
  tubes = 6,
  length = 150,
  position = 0.5,
  tubeColors = COLORS,
  wood = '#b0713a',
  sound = false,
  volume = 0.4,
  className,
  style,
  ...schedule
}: WindChimeHangProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    rods: [] as Rod[],
    key: '',
    cx: 0,
    top: 0,
    held: null as Rod | null,
    was: false,
    lx: -1e4,
    ly: 0,
    gust: 0,
    audio: null as AudioContext | null,
  }).current

  const strike = (rod: Rod, power: number) => {
    if (rod.n < 0) return
    rod.ring = max(rod.ring, min(1, power))
    const a = s.audio
    if (!sound || !a) return
    const up = tubes - 1 - Math.round(((rod.len - length * 0.62) / (length * 0.38 || 1)) * (tubes - 1))
    const f = 523 * 2 ** ((SCALE[up % 5] + 12 * Math.floor(up / 5)) / 12)
    for (const [k, level, time] of [[1, 0.2, 1.8], [2.76, 0.07, 0.8]]) {
      const osc = a.createOscillator()
      const gain = a.createGain()
      osc.frequency.value = f * k
      gain.gain.setValueAtTime(level * volume * min(1, power) + 1e-4, a.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + time)
      osc.connect(gain).connect(a.destination)
      osc.start()
      osc.stop(a.currentTime + time)
    }
  }

  /** The rod at a point: a tube, or the clapper's string and sail. */
  const find = (x: number, y: number) => {
    const dx = x - s.cx
    const dy = y - s.top
    return s.rods.find((r) => {
      const along = dx * sin(r.a) + dy * cos(r.a) - r.x * sin(r.a)
      const across = (dx - r.x) * cos(r.a) - dy * sin(r.a)
      if (r.n < 0) return along > length * 0.5 && along < r.len + 26 && abs(across) < (along > r.len - 26 ? 26 : 9)
      return along > THREAD - 6 && along < r.len + THREAD + 6 && abs(across) < r.r + 5
    })
  }

  const draw = ({ ctx, w, h, dt, pointer: p, reduced }: Frame) => {
    if (w <= SIDE * 2) return false // not laid out yet
    const key = [tubes, length].join()
    if (key !== s.key) {
      s.key = key
      s.held = null
      const left = Math.ceil(tubes / 2)
      s.rods = []
      const wide = (tubes - 1) * STEP + 26
      for (let i = 0; i < tubes; i++) {
        if (i === left) s.rods.push({ x: left * STEP + 0.5 - wide / 2, len: length + 62, r: 11, a: 0, va: 0, ring: 0, n: -1 })
        const k = tubes > 1 ? i / (tubes - 1) : 0
        s.rods.push({ x: i * STEP + (i >= left ? 26 : 0) - wide / 2, len: length * (1 - 0.38 * k), r: 8, a: 0, va: 0, ring: 0, n: i })
      }
      if (!s.rods.some((r) => r.n < 0)) s.rods.push({ x: STEP, len: length + 62, r: 11, a: 0, va: 0, ring: 0, n: -1 })
      if (!reduced) for (const r of s.rods) r.va = 0.7 // hung up a moment ago
    }
    const rods = s.rods
    const half = (rods.at(-1)!.x - rods[0].x) / 2 + 16
    s.cx = SIDE + half + max(0, w - SIDE * 2 - half * 2) * position
    s.top = h - length - 62 - 50
    const reach = length * 0.42 // the height at which they meet

    if (p.down && !s.was) s.held = find(p.x, p.y) ?? null
    if (!p.down) s.held = null
    s.was = p.down
    const dx = p.x - s.lx
    for (const r of rods) {
      r.va += s.gust * (r.n < 0 ? 1.4 : 0.8 + (r.n % 3) * 0.2)
      // the cursor's path since the last frame against this tube
      if (s.held || r.n < 0 || !dx || abs(dx) > 600) continue
      const y = p.y - s.top
      const at = s.cx + r.x + sin(r.a) * y
      if (y < THREAD || y > r.len + THREAD || (s.lx - at) * (p.x - at) > 0) continue
      if (reduced) r.ring = 0
      else {
        r.va += clamp(p.vx * 0.0035, -3, 3) * clamp(y / 90, 0.4, 1)
        strike(r, abs(p.vx) / 900)
      }
    }
    s.gust = 0
    s.lx = p.x
    s.ly = p.y

    let busy = !!s.held
    const steps = max(1, Math.ceil(dt / 0.006))
    const q = dt / steps
    for (let k = 0; k < steps; k++) {
      for (const r of rods) {
        if (r === s.held) {
          const want = clamp(atan2(p.x - s.cx - r.x, max(30, p.y - s.top)), -0.95, 0.95)
          const step = (want - r.a) * min(1, reduced ? 1 : q * 40)
          r.a += step
          r.va = clamp(step / (q + 1e-4), -7, 7)
        } else if (reduced) r.a = r.va = 0
        else {
          r.va += (-(1900 / (r.len * 0.8)) * sin(r.a) - r.va * (abs(r.va) + abs(r.a) < 0.25 ? 3.2 : 1.1)) * q
          r.a += r.va * q
          if (abs(r.a) > 1) r.va *= 0.8
        }
      }
      if (reduced) continue
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < rods.length - 1; i++) {
          const [a, b] = [rods[i], rods[i + 1]]
          const gap = b.x + sin(b.a) * reach - a.x - sin(a.a) * reach - a.r - b.r
          if (gap >= 0) continue
          const share = a === s.held ? 0 : b === s.held ? 1 : 0.5
          a.a += (gap / reach) * share
          b.a -= (gap / reach) * (1 - share)
          const v = a.va - b.va
          if (v <= 0) continue
          a.va -= v * 1.75 * share
          b.va += v * 1.75 * (1 - share)
          if (v > 0.25) {
            strike(a, v / 3)
            strike(b, v / 3)
          }
        }
      }
    }

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.save()
    ctx.translate(s.cx, s.top)
    ctx.lineCap = 'round'
    const cord = 'rgba(226,216,194,.9)'
    ctx.strokeStyle = cord
    ctx.lineWidth = 1.6
    ctx.beginPath()
    for (const x of [-half * 0.85, 0, half * 0.85]) {
      ctx.moveTo(0, -DISC + 2)
      ctx.lineTo(x, 0)
    }
    ctx.stroke()
    ctx.fillStyle = '#8a92a3'
    ctx.beginPath()
    ctx.roundRect(-5, -DISC - 1, 10, 7, 2)
    ctx.fill()

    for (const r of rods) {
      ctx.save()
      ctx.translate(r.x, 0)
      ctx.rotate(-r.a)
      ctx.strokeStyle = cord
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(0, r.n < 0 ? r.len : THREAD + 6)
      ctx.stroke()
      if (r.n < 0) {
        lathe(ctx, 0, reach, r.r, r.r, wood)
        sail(ctx, r.len, wood)
      } else tube(ctx, r, tubeColors[r.n % (tubeColors.length || 1)] ?? COLORS[0])
      ctx.restore()
      r.ring = r.ring < 0.02 ? 0 : r.ring * exp(-dt * 1.7)
      if (r.ring || abs(r.va) + abs(r.a) > 0.006) busy = true
    }
    lathe(ctx, 0, 0, half + 4, 8, wood)
    ctx.restore()
    return !reduced && busy
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useGrab(ref, enabled, (x, y) => (s.held ? 'grabbing' : find(x, y) && 'grab'))

  useEffect(() => {
    if (!enabled) return
    let last = scrollY
    const blow = () => {
      s.gust += clamp((scrollY - last) * 0.006, -1.2, 1.2)
      last = scrollY
      wake()
    }
    addEventListener('scroll', blow, { passive: true })
    return () => removeEventListener('scroll', blow)
  }, [enabled])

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
    <AnticHost canvasRef={ref} bleed={[0, SIDE, length + 62 + 50 + DISC, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** Rounded wood: the disc and the clapper. */
function lathe(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
  ctx.fillStyle = color
  ctx.fill()
  const g = ctx.createLinearGradient(0, y - ry, 0, y + ry)
  g.addColorStop(0, 'rgba(255,225,180,.55)')
  g.addColorStop(0.45, 'rgba(255,200,140,0)')
  g.addColorStop(1, 'rgba(50,20,0,.65)')
  ctx.fillStyle = g
  ctx.fill()
}

function sail(ctx: CanvasRenderingContext2D, y: number, color: string) {
  ctx.beginPath()
  ctx.moveTo(0, y - 26)
  ctx.bezierCurveTo(24, y - 12, 22, y + 10, 0, y + 28)
  ctx.bezierCurveTo(-22, y + 10, -24, y - 12, 0, y - 26)
  ctx.fillStyle = color
  ctx.fill()
  const g = ctx.createLinearGradient(-18, 0, 18, 0)
  g.addColorStop(0, 'rgba(255,225,180,.5)')
  g.addColorStop(1, 'rgba(50,20,0,.5)')
  ctx.fillStyle = g
  ctx.fill()
  ctx.strokeStyle = 'rgba(60,25,0,.4)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  for (let i = -1; i < 2; i++) {
    ctx.moveTo(i * 3, y - 20)
    ctx.quadraticCurveTo(i * 17, y, i * 3, y + 21)
  }
  ctx.stroke()
}

function tube(ctx: CanvasRenderingContext2D, r: Rod, color: string) {
  const y = THREAD
  const shake = sin(performance.now() * 0.09) * r.ring * 1.6
  ctx.save()
  ctx.translate(shake, 0)
  ctx.beginPath()
  ctx.roundRect(-r.r, y, r.r * 2, r.len, 3)
  ctx.fillStyle = color
  if (r.ring) {
    ctx.shadowColor = color
    ctx.shadowBlur = 26 * r.ring
  }
  ctx.fill()
  ctx.shadowBlur = 0
  const g = ctx.createLinearGradient(-r.r, 0, r.r, 0)
  g.addColorStop(0, 'rgba(15,20,45,.55)')
  g.addColorStop(0.28, 'rgba(255,255,255,.75)')
  g.addColorStop(0.45, 'rgba(255,255,255,.05)')
  g.addColorStop(0.8, 'rgba(15,20,45,.5)')
  g.addColorStop(1, 'rgba(255,255,255,.2)')
  ctx.fillStyle = g
  ctx.fill()
  // open end, and the hole the thread runs through
  ctx.fillStyle = 'rgba(12,14,26,.75)'
  ctx.beginPath()
  ctx.ellipse(0, y + r.len - 1, r.r - 1, 2.6, 0, 0, TAU)
  ctx.arc(0, y + 7, 1.8, 0, TAU)
  ctx.fill()
  // rings of sound spreading from the tube
  if (r.ring > 0.1) {
    const d = (1 - r.ring) * 26
    ctx.strokeStyle = `rgba(255,255,255,${r.ring * 0.5})`
    ctx.lineWidth = 1.6
    for (const k of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(k * (r.r + d - 10), y + r.len * 0.9, 14, k > 0 ? -0.7 : Math.PI - 0.7, k > 0 ? 0.7 : Math.PI + 0.7)
      ctx.stroke()
    }
  }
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
