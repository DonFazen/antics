import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface OrnamentHangBadgesProps extends AnticProps {
  /** The card the ornaments hang from. */
  children: ReactNode
  /** How many ornaments. Default 5. */
  count?: number
  /** Width of an ornament in px. Default 46. */
  size?: number
  /** Length of the longest thread in px. Default 70. */
  length?: number
  /** Glass colours, used in turn. */
  colors?: string[]
  /** Colour of the metal caps and threads. Default gold. */
  capColor?: string
  /** Glass sounds when they touch or break. Default false. */
  sound?: boolean
  /** Called when an ornament breaks. */
  onSmash?: () => void
  className?: string
  style?: CSSProperties
}

interface Bauble {
  x: number
  y: number
  vx: number
  vy: number
  /** Which colour and pattern. */
  look: number
  /** Off its thread. */
  loose: boolean
  /** Thread let out so far, 0 to 1. Below 0 it is waiting to come down. */
  out: number
}
interface Shard {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  r: number
  life: number
  color: string
}

const { hypot, min, max, sin, cos, abs, exp, atan2 } = Math
const SIDE = 34
const FALL = 130 // room below the longest thread
const STRETCH = 80 // how far past its thread one can be pulled before it comes off
const GRAVITY = 1700
const LENGTHS = [0.62, 1, 0.45, 0.85, 0.55, 0.95, 0.5, 0.8]
const COLORS = ['#e11d48', '#f5b301', '#0f9d6b', '#2563eb', '#a855f7']

/**
 * Glass baubles hang on threads from the bottom edge of what you wrap. Bat
 * them about and they swing and knock together. Pull one hard and it comes off
 * its thread: drop it, or throw it at the others, and it shatters. A new one
 * is let down in its place.
 */
export function OrnamentHangBadges({
  children,
  count = 5,
  size = 46,
  length = 70,
  colors = COLORS,
  capColor = '#e3b34c',
  sound = false,
  onSmash,
  className,
  style,
  ...schedule
}: OrnamentHangBadgesProps) {
  const enabled = useEnabled(schedule)
  const audio = useRef<AudioContext | null>(null)
  const s = useRef({
    list: [] as Bauble[],
    shards: [] as Shard[],
    held: null as Bauble | null,
    down: false,
    lx: 0,
    ly: 0,
    kick: 0,
    looks: 0,
    /** Bottom edge of the wrapped element, in canvas px. */
    base: 0,
  }).current
  const r = size / 2

  const ping = (hz: number, loud: number) => {
    const a = audio.current
    if (!sound || !a) return
    const o = a.createOscillator()
    const g = a.createGain()
    o.frequency.value = hz
    g.gain.setValueAtTime(min(0.06, loud), a.currentTime)
    g.gain.exponentialRampToValueAtTime(1e-4, a.currentTime + 0.35)
    o.connect(g).connect(a.destination)
    o.start()
    o.stop(a.currentTime + 0.36)
  }

  const hit = (x: number, y: number) => s.list.find((b) => b.out > 0.5 && hypot(x - b.x, y - s.base - b.y) < r + 6)

  const smash = (b: Bauble) => {
    const color = colors[b.look % colors.length] ?? COLORS[0]
    for (let i = 0; i < 20 && s.shards.length < 90; i++) {
      const a = rand(0, TAU)
      const v = rand(60, 330)
      s.shards.push({
        x: b.x + cos(a) * r * 0.5,
        y: b.y + sin(a) * r * 0.5,
        vx: cos(a) * v + b.vx * 0.25,
        vy: sin(a) * v - 90 - abs(b.vy) * 0.2,
        a,
        va: rand(-14, 14),
        r: rand(0.14, 0.42) * r,
        life: rand(0.6, 1.1),
        color: i % 4 ? color : '#f1f5f9',
      })
    }
    if (s.held === b) s.held = null
    b.loose = false
    b.out = -0.7
    b.look = s.looks++
    for (const k of [2900, 4300, 5700]) ping(k * rand(0.9, 1.1), 0.05)
    onSmash?.()
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    if (w <= SIDE * 2) return false // hidden for now
    const span = w - SIDE * 2
    const hook = (i: number) => SIDE + (span * (i + 0.5)) / count
    const thread = (i: number) => LENGTHS[i % 8] * length + r + 8
    while (s.list.length < count) {
      s.list.push({ x: hook(s.list.length), y: 0, vx: 0, vy: 0, look: s.looks++, loose: false, out: 0.4 })
    }
    s.list.length = count

    // y counts down from the bottom edge of the wrapped element
    s.base = h - length - size - FALL
    const floor = h - s.base
    const px = pointer.x
    const py = pointer.y - s.base
    if (pointer.down && !s.down) s.held = hit(px, pointer.y) ?? null
    if (!pointer.down && s.held) {
      s.held.vx = clamp(pointer.vx, -1500, 1500)
      s.held.vy = clamp(pointer.vy, -1300, 1300)
      s.held = null
    }
    s.down = pointer.down

    let busy = !!s.held || s.shards.length > 0
    const steps = reduced ? 1 : 3
    const q = dt / steps
    for (let k = 0; k < steps; k++) {
      s.list.forEach((b, i) => {
        const hx = hook(i)
        if (b.out < 1) {
          b.out = reduced ? 1 : min(1, b.out + q * 1.6)
          busy = true
        }
        const len = thread(i) * (1 - (1 - max(0, b.out)) ** 3)
        if (b.out <= 0) {
          b.x = hx
          b.y = -r
          b.vx = b.vy = 0
          return
        }
        if (s.held === b) {
          let x = px
          let y = py
          const d = hypot(x - hx, y)
          if (!b.loose && d > len) {
            if (d > len + STRETCH) {
              b.loose = true
              ping(900, 0.05)
            } else {
              // the thread gives a little, so it drags behind the cursor
              const f = (len + (d - len) * 0.35) / d
              x = hx + (x - hx) * f
              y *= f
            }
          }
          x = clamp(x, r, w - r)
          y = clamp(y, r + 12 - s.base, floor - r)
          b.vx = (x - b.x) / (q + 0.004)
          b.vy = (y - b.y) / (q + 0.004)
          b.x = x
          b.y = y
          return
        }
        if (reduced && !b.loose) {
          b.x = hx
          b.y = len
          return
        }
        b.vy += GRAVITY * q
        b.x += b.vx * q
        b.y += b.vy * q
        if (b.loose) {
          if (reduced || b.y > floor - r || b.x < r || b.x > w - r) smash(b)
          return
        }
        const slow = hypot(b.vx, b.vy) < 120 ? 4 : 1.2
        b.vx *= exp(-slow * q)
        b.vy *= exp(-slow * q)
        const d = hypot(b.x - hx, b.y) || 1
        const nx = (b.x - hx) / d
        const ny = b.y / d
        if (d > len) {
          b.x = hx + nx * len
          b.y = ny * len
          const out = b.vx * nx + b.vy * ny
          if (out > 0) {
            b.vx -= out * nx
            b.vy -= out * ny
          }
        }
        if (b.x < r || b.x > w - r) {
          b.x = clamp(b.x, r, w - r)
          b.vx *= -0.5
        }
        // keep them below the edge they hang from
        if (b.y < r + 6) {
          b.y = r + 6
          b.vy = abs(b.vy) * 0.3
        }
        if (abs(b.vx) > 3 || abs(b.x - hx) > 0.6) busy = true
      })
      // knock into each other
      for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
          const a = s.list[i]
          const b = s.list[j]
          if (a.out <= 0.2 || b.out <= 0.2) continue
          const dx = b.x - a.x
          const dy = b.y - a.y
          const d = hypot(dx, dy) || 1
          if (d >= size) continue
          const nx = dx / d
          const ny = dy / d
          const lap = (size - d) / 2
          a.x -= nx * lap
          a.y -= ny * lap
          b.x += nx * lap
          b.y += ny * lap
          const into = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
          if (into <= 0) continue
          a.vx -= into * nx * 0.93
          a.vy -= into * ny * 0.93
          b.vx += into * nx * 0.93
          b.vy += into * ny * 0.93
          if (into > 60) ping(2400 + (a.look % 5) * 260, into / 9000)
          if ((a.loose || b.loose) && into > 420) {
            smash(a)
            smash(b)
          }
        }
      }
    }
    // the cursor bats whatever it crosses, however fast it goes
    if (!reduced && !s.held && s.lx > -1e3) {
      const mx = px - s.lx
      const my = py - s.ly
      const go = mx * mx + my * my
      if (go > 1) {
        for (const b of s.list) {
          const u = clamp(((b.x - s.lx) * mx + (b.y - s.ly) * my) / go, 0, 1)
          if (b.loose || hypot(s.lx + mx * u - b.x, s.ly + my * u - b.y) > r + 2) continue
          b.vx = clamp(b.vx * 0.4 + pointer.vx * 0.55, -900, 900)
          b.vy = clamp(b.vy * 0.4 + pointer.vy * 0.4, -700, 500)
          busy = true
        }
      }
    }
    s.lx = px
    s.ly = py
    if (s.kick && !reduced) {
      s.list.forEach((b, i) => (b.vx += s.kick * (i % 2 ? 1 : 0.7)))
      busy = true
    }
    s.kick = 0

    ctx.clearRect(0, 0, w, h)
    ctx.save()
    ctx.translate(0, s.base)
    s.list.forEach((b, i) => {
      if (b.out <= 0) return
      const hx = hook(i)
      const a = b.loose ? 0 : atan2(hx - b.x, b.y)
      const top = r + 9
      if (!b.loose) {
        ctx.strokeStyle = capColor
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(hx, 0)
        ctx.lineTo(b.x + sin(a) * top, b.y - cos(a) * top)
        ctx.stroke()
      }
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(a)
      ctx.scale(r / 24, r / 24)
      glass(ctx, colors[b.look % colors.length] ?? COLORS[0], capColor, b.look % 4, clamp((px - b.x) / 240, -1, 1), clamp((py - b.y) / 240, -1, 1))
      ctx.restore()
    })
    for (let i = s.shards.length - 1; i >= 0; i--) {
      const p = s.shards[i]
      p.life -= reduced ? 1 : dt
      if (p.life <= 0) {
        s.shards.splice(i, 1)
        continue
      }
      p.vy += 900 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.a += p.va * dt
      ctx.globalAlpha = min(1, p.life * 3) * clamp((floor - p.y) / 24, 0, 1)
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.moveTo(p.x + cos(p.a) * p.r, p.y + sin(p.a) * p.r)
      ctx.lineTo(p.x + cos(p.a + 2) * p.r, p.y + sin(p.a + 2) * p.r)
      ctx.lineTo(p.x + cos(p.a + 3.6) * p.r * 1.3, p.y + sin(p.a + 3.6) * p.r)
      ctx.fill()
      // each piece catches the light as it turns
      ctx.fillStyle = `rgba(255,255,255,${max(0, sin(p.a * 2)) * 0.8})`
      ctx.fill()
    }
    ctx.restore()
    return reduced ? !!s.held : busy
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useGrab(ref, hit, enabled)

  // scrolling the page sets them swinging
  useEffect(() => {
    if (!enabled) return
    let last = window.scrollY
    const onScroll = () => {
      s.kick = clamp((window.scrollY - last) * 4, -160, 160)
      last = window.scrollY
      wake()
    }
    const unlock = () => {
      if (sound) audio.current ??= new AudioContext()
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pointerdown', unlock)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointerdown', unlock)
      audio.current?.close()
      audio.current = null
    }
  }, [enabled, sound])

  return (
    <AnticHost canvasRef={ref} bleed={[0, SIDE, length + size + FALL, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** One bauble, 24 units in radius, centred on the origin. */
function glass(ctx: CanvasRenderingContext2D, color: string, cap: string, kind: number, lx: number, ly: number) {
  // cap and ring
  ctx.strokeStyle = cap
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.arc(0, -31, 3.4, 0, TAU)
  ctx.stroke()
  ctx.fillStyle = cap
  ctx.fillRect(-6.5, -29, 13, 7)
  ctx.fillStyle = 'rgba(60,30,0,.35)'
  for (let i = -5; i < 6; i += 3) ctx.fillRect(i, -29, 1.2, 7)
  ctx.fillStyle = 'rgba(255,255,255,.5)'
  ctx.fillRect(-4, -29, 2, 7)

  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, 24, 0, TAU)
  ctx.fillStyle = color
  ctx.fill()
  ctx.clip()
  // painted decoration, bent round the ball
  ctx.strokeStyle = ctx.fillStyle = 'rgba(255,255,255,.88)'
  if (kind === 1) {
    ctx.lineWidth = 2
    for (const y of [-7, 7]) {
      ctx.beginPath()
      ctx.ellipse(0, y - 5, 25, 7, 0, 0.1, Math.PI - 0.1)
      ctx.stroke()
    }
    ctx.beginPath()
    for (let i = -5; i <= 5; i++) ctx.lineTo(i * 4.8, (i & 1 ? -2.5 : 4) + 2 - i * i * 0.12)
    ctx.stroke()
  } else if (kind === 2) {
    ctx.lineWidth = 1.7
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6
      const x = Math.cos(a)
      const y = Math.sin(a)
      ctx.moveTo(0, 1)
      ctx.lineTo(x * 13, y * 13 + 1)
      for (const k of [-1, 1]) {
        ctx.moveTo(x * 7, y * 7 + 1)
        ctx.lineTo(x * 10 - y * k * 4, y * 10 + x * k * 4 + 1)
      }
    }
    ctx.stroke()
  } else if (kind === 3) {
    ctx.lineWidth = 2.6
    for (const x of [4, 12, 19]) {
      ctx.beginPath()
      ctx.ellipse(0, 0, x, 24, 0, 0, TAU)
      ctx.globalAlpha = 0.55
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  // roundness: dark away from the light, a soft bounce along the bottom
  const g = ctx.createRadialGradient(-7, -9, 4, 0, 0, 25)
  g.addColorStop(0, 'rgba(255,255,255,.38)')
  g.addColorStop(0.4, 'rgba(255,255,255,0)')
  g.addColorStop(0.8, 'rgba(10,0,30,.32)')
  g.addColorStop(1, 'rgba(10,0,30,.6)')
  ctx.fillStyle = g
  ctx.fillRect(-24, -24, 48, 48)
  ctx.strokeStyle = 'rgba(255,255,255,.35)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, 21.5, 0.5, 1.9)
  ctx.stroke()
  // the highlight slides towards the cursor
  ctx.translate(-8 + lx * 5, -10 + ly * 5)
  ctx.rotate(-0.6)
  ctx.fillStyle = 'rgba(255,255,255,.85)'
  ctx.beginPath()
  ctx.ellipse(0, 0, 7, 3.6, 0, 0, TAU)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(-10, 3, 1.6, 0, TAU)
  ctx.fill()
  ctx.restore()
}

/** A press that lands on the toy is the toy's: no text selection and no scrolling. */
function useGrab(ref: RefObject<HTMLCanvasElement | null>, hit: (x: number, y: number) => unknown, enabled: boolean) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !enabled) return
    const root = document.documentElement
    const events = ['mousedown', 'mousemove', 'touchstart'] as const
    let shown = ''
    const on = (e: MouseEvent | TouchEvent) => {
      const p = 'touches' in e ? e.touches[0] : e
      const r = canvas.getBoundingClientRect()
      const over = latest.current(p.clientX - r.left, p.clientY - r.top) ? 'grab' : ''
      if (e.type === 'mousemove') {
        if (over !== shown) root.style.cursor = shown = over
      } else if (over && !isCovered(e, canvas)) e.preventDefault()
    }
    for (const type of events) window.addEventListener(type, on, { passive: false })
    return () => {
      for (const type of events) window.removeEventListener(type, on)
      if (shown) root.style.cursor = ''
    }
  }, [enabled, ref])
}
