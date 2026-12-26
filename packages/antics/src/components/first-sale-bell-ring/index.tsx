import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface FirstSaleBellRingProps extends AnticProps {
  /** The card the bell is mounted on. */
  children: ReactNode
  /** Number of sales so far. Going from 0 to 1 rings the bell; later sales only make it twitch. */
  sales?: number
  /** Bell size in px. Default 84. */
  size?: number
  /** Bell colour. Default `"#f2b632"`. */
  color?: string
  /** Colour of the iron bracket. Default `"#8b95a8"`. */
  bracket?: string
  /** Colour of the pull cord. Default `"#e5484d"`. */
  cord?: string
  /** Gold stars thrown out by the first sale. Default 34. */
  stars?: number
  /** Which corner it is mounted on. Default `"right"`. */
  side?: 'left' | 'right'
  /** Play a soft chime. Default false. */
  sound?: boolean
  /** Called each time the clapper strikes, with the strength from 0 to 1. */
  onRing?: (strength: number) => void
  className?: string
  style?: CSSProperties
}

interface Star {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  r: number
  age: number
}

const SIDE = 70
const HEAD = 30
const FOOT = 60
const { abs, cos, exp, hypot, max, min, PI, sin } = Math

/**
 * A brass shop bell on an iron bracket. The first sale rings it with all its
 * might. After that you can tug the cord or swing the bell yourself.
 */
export function FirstSaleBellRing({
  children,
  sales = 0,
  size = 84,
  color = '#f2b632',
  bracket = '#8b95a8',
  cord = '#e5484d',
  stars = 34,
  side = 'right',
  sound = false,
  onRing,
  className,
  style,
  ...schedule
}: FirstSaleBellRingProps) {
  const enabled = useEnabled(schedule)
  const hit = useRef<HTMLButtonElement | null>(null)
  const audio = useRef<AudioContext | null>(null)
  const s = useRef({
    a: 0, // bell
    va: 0,
    c: 0, // clapper, measured from straight down
    vc: 0,
    held: false,
    grab: 0, // angle between the pointer and the bell when it was grabbed
    pulls: 0, // strokes still to come from the first sale
    wait: 0,
    cool: 0,
    glow: 0,
    seen: sales,
    rings: [] as { r: number; p: number }[],
    stars: [] as Star[],
  }).current

  const chime = (p: number) => {
    const ac = (audio.current ??= new AudioContext())
    const t = ac.currentTime
    ;[1, 2.01, 2.98, 4.2].forEach((k, i) => {
      const o = ac.createOscillator()
      const g = ac.createGain()
      o.frequency.value = 1180 * k
      g.gain.setValueAtTime((0.09 * p) / (i + 1), t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3 - i * 0.25)
      o.connect(g).connect(ac.destination)
      o.start(t)
      o.stop(t + 1.4)
    })
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const S = size
    const dir = side === 'right' ? 1 : -1
    const card = HEAD + S * 1.7 // top edge of the card
    const root = dir > 0 ? w - SIDE - S * 0.32 : SIDE + S * 0.32
    const px = root - dir * S * 0.72
    const py = card - S * 1.42
    ctx.clearRect(0, 0, w, h)

    if (s.pulls && (s.wait -= dt) <= 0) {
      s.va += (s.pulls % 2 ? -1 : 1) * 9.5
      s.wait = 0.3
      if (--s.pulls === 5 && !reduced)
        for (let i = 0; i < stars; i++)
          s.stars.push({ x: px, y: py + S * 0.6, vx: rand(-300, 300), vy: rand(-430, -60), a: rand(0, 6), r: rand(3, 7), age: 0 })
    }
    if (s.held && !pointer.down) s.held = false

    /* bell and clapper are two pendulums that knock into each other */
    const steps = max(1, Math.ceil(dt / 0.006))
    const q = dt / steps
    for (let i = 0; i < steps; i++) {
      if (s.held) {
        const to = clamp(Math.atan2(px - pointer.x, max(12, pointer.y - py)) - s.grab, -1.25, 1.25)
        const v = (to - s.a) * 26
        s.va += (v - s.va) * min(1, q * 60)
      } else s.va += (-sin(s.a) * 95 - s.va * 1.7) * q
      s.a = clamp(s.a + s.va * q, -1.35, 1.35)
      s.vc += (-sin(s.c) * 150 - s.vc * 1.6) * q
      s.c += s.vc * q
      s.cool -= q
      const gap = s.c - s.a
      if (abs(gap) > 0.4) {
        s.c = s.a + Math.sign(gap) * 0.4
        const blow = abs(s.vc - s.va)
        if ((s.vc - s.va) * gap > 0) {
          const m = s.vc
          s.vc = s.va - (m - s.va) * 0.45
          if (!s.held) s.va += (m - s.va) * 0.06
          if (blow > 1.6 && s.cool < 0) {
            const p = min(1, blow / 13)
            s.cool = 0.09
            s.glow = min(1, s.glow + p)
            if (s.rings.length < 8) s.rings.push({ r: S * 0.45, p })
            if (sound) chime(p)
            onRing?.(p)
          }
        }
      }
    }
    if (reduced) s.a = s.c = s.va = s.vc = 0
    s.glow *= exp(-dt * 4)

    /* sound you can see */
    ctx.lineCap = 'round'
    const mx = px - sin(s.a) * S * 0.55
    const my = py + cos(s.a) * S * 0.55
    for (let i = s.rings.length - 1; i >= 0; i--) {
      const r = s.rings[i]
      r.r += dt * 260
      const f = 1 - (r.r - S * 0.45) / (S * 1.1)
      if (f <= 0 || reduced) {
        s.rings.splice(i, 1)
        continue
      }
      ctx.globalAlpha = f * (0.35 + 0.65 * r.p)
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5 + 4 * f * r.p
      ctx.beginPath()
      for (const m of [0, PI]) {
        ctx.moveTo(mx + cos(m - 0.6) * r.r, my + sin(m - 0.6) * r.r)
        ctx.arc(mx, my, r.r, m - 0.6, m + 0.6)
      }
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    /* bracket: a scrolled iron arm bolted to the edge */
    const iron = (o: number, width: number, stroke: string) => {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(root + o, card)
      ctx.lineTo(root + o, py + S * 0.34)
      ctx.bezierCurveTo(root + o, py - S * 0.34, px + dir * S * 0.1, py - S * 0.4 + o, px, py - S * 0.14 + o)
      ctx.moveTo(root + o, py + S * 0.72)
      ctx.bezierCurveTo(root - dir * S * 0.06, py + S * 0.3, root - dir * S * 0.32, py + S * 0.22, root - dir * S * 0.28, py + S * 0.06 + o)
      ctx.bezierCurveTo(root - dir * S * 0.24, py - S * 0.06 + o, root - dir * S * 0.1, py + S * 0.02 + o, root - dir * S * 0.17, py + S * 0.1 + o)
      ctx.stroke()
    }
    iron(0, S * 0.075, bracket)
    iron(-S * 0.016, S * 0.018, 'rgba(255,255,255,.5)')
    ctx.fillStyle = bracket
    ctx.beginPath()
    ctx.roundRect(root - S * 0.15, card - S * 0.09, S * 0.3, S * 0.1, 3)
    ctx.fill()

    /* clapper and cord, then the bell over them */
    const swing = (a: number, f: () => void) => {
      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(a)
      f()
      ctx.restore()
    }
    swing(s.c, () => {
      ctx.strokeStyle = cord
      ctx.lineWidth = S * 0.035
      ctx.beginPath()
      ctx.moveTo(0, S * 0.8)
      ctx.lineTo(0, S * 1.16)
      ctx.stroke()
      ctx.fillStyle = cord
      ctx.beginPath()
      ctx.arc(0, S * 1.16, S * 0.055, 0, 7)
      ctx.moveTo(-S * 0.03, S * 1.18)
      ctx.lineTo(-S * 0.075, S * 1.36)
      ctx.lineTo(S * 0.075, S * 1.36)
      ctx.lineTo(S * 0.03, S * 1.18)
      ctx.fill()
      ctx.fillStyle = '#6b4a16'
      ctx.beginPath()
      ctx.arc(0, S * 0.83, S * 0.095, 0, 7)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.4)'
      ctx.beginPath()
      ctx.arc(-S * 0.03, S * 0.8, S * 0.028, 0, 7)
      ctx.fill()
    })
    swing(s.a, () => bell(ctx, S))

    for (let i = s.stars.length - 1; i >= 0; i--) {
      const p = s.stars[i]
      p.age += dt / 1.5
      if (p.age > 1) {
        s.stars.splice(i, 1)
        continue
      }
      p.vy += 620 * dt
      p.vx *= exp(-dt)
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.a += dt * 5
      ctx.globalAlpha = min(1, (1 - p.age) * 2.5)
      ctx.fillStyle = i % 4 ? color : '#fff3c4'
      ctx.beginPath()
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? p.r * 0.45 : p.r
        ctx.lineTo(p.x + cos(p.a + (k * PI) / 5) * r, p.y + sin(p.a + (k * PI) / 5) * r)
      }
      ctx.fill()
    }
    ctx.globalAlpha = 1

    // the grab area turns with the bell and covers the cord
    if (hit.current) hit.current.style.transform = `translate(${px - SIDE - S * 0.42}px,${py - card}px) rotate(${s.a.toFixed(3)}rad)`
    if (reduced) return false
    return s.held || s.pulls > 0 || s.stars.length + s.rings.length > 0 || abs(s.va) + abs(s.vc) > 0.04 || abs(s.a) + abs(s.c) > 0.006
  }

  const bell = (ctx: CanvasRenderingContext2D, S: number) => {
    ctx.strokeStyle = bracket
    ctx.lineWidth = S * 0.045
    ctx.beginPath()
    ctx.arc(0, -S * 0.02, S * 0.075, 0, 7)
    ctx.stroke()
    const trace = () => {
      ctx.beginPath()
      ctx.moveTo(0, S * 0.04)
      ctx.bezierCurveTo(S * 0.3, S * 0.04, S * 0.24, S * 0.5, S * 0.42, S * 0.7)
      ctx.quadraticCurveTo(S * 0.45, S * 0.79, S * 0.36, S * 0.8)
      ctx.quadraticCurveTo(0, S * 0.88, -S * 0.36, S * 0.8)
      ctx.quadraticCurveTo(-S * 0.45, S * 0.79, -S * 0.42, S * 0.7)
      ctx.bezierCurveTo(-S * 0.24, S * 0.5, -S * 0.3, S * 0.04, 0, S * 0.04)
    }
    trace()
    ctx.shadowColor = color
    ctx.shadowBlur = s.glow * 34
    ctx.fillStyle = color
    ctx.fill()
    ctx.shadowBlur = 0
    const g = ctx.createLinearGradient(-S * 0.42, 0, S * 0.42, 0)
    g.addColorStop(0, 'rgba(90,40,0,.5)')
    g.addColorStop(0.24, 'rgba(255,255,255,.15)')
    g.addColorStop(0.36, 'rgba(255,255,255,.85)')
    g.addColorStop(0.48, 'rgba(255,255,255,.05)')
    g.addColorStop(1, 'rgba(90,40,0,.62)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.strokeStyle = 'rgba(90,45,0,.5)'
    ctx.lineWidth = S * 0.02
    ctx.beginPath()
    ctx.moveTo(-S * 0.37, S * 0.66)
    ctx.quadraticCurveTo(0, S * 0.75, S * 0.37, S * 0.66)
    ctx.moveTo(-S * 0.2, S * 0.24)
    ctx.quadraticCurveTo(0, S * 0.29, S * 0.2, S * 0.24)
    ctx.stroke()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  const ring = () => {
    s.pulls = 6
    s.wait = 0
    wake()
  }
  useEffect(() => {
    if (sales > s.seen) {
      if (s.seen === 0) ring()
      else s.va += 1.7
      wake()
    }
    s.seen = sales
  }, [sales])
  useEffect(() => () => void audio.current?.close().then(() => (audio.current = null)), [])

  return (
    <AnticHost canvasRef={ref} bleed={[HEAD + size * 1.7, SIDE, FOOT, SIDE]} className={className} style={style}>
      {children}
      {enabled && (
        <button
          ref={hit}
          type="button"
          aria-label="Ring the bell"
          onPointerDown={(e) => {
            if (e.button) return
            const r = ref.current!.getBoundingClientRect()
            const x = side === 'right' ? r.width - SIDE - size * 1.04 : SIDE + size * 1.04
            const y = HEAD + size * 0.28
            const dx = x - e.clientX + r.left
            const dy = e.clientY - r.top - y
            s.grab = hypot(dx, dy) > 20 ? Math.atan2(dx, max(12, dy)) - s.a : 0
            s.held = true
            wake()
          }}
          onClick={(e) => {
            // a click without a drag gives it a good knock
            if (!e.detail || abs(s.va) < 2) s.va += (Math.random() < 0.5 ? -1 : 1) * 11
            wake()
          }}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: size * 0.84,
            height: size * 1.38,
            padding: 0,
            border: 0,
            borderRadius: 30,
            background: 'none',
            cursor: 'grab',
            touchAction: 'none',
            transformOrigin: '50% 0',
          }}
        />
      )}
    </AnticHost>
  )
}
