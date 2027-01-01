import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { AnticHost, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface WindowBlindPullProps extends AnticProps {
  /** The panel behind the blind. */
  children: ReactNode
  /** How far down the blind hangs, 0 up to 1 down. Changing it moves the blind. Default 0.62. */
  lowered?: number
  /** Slat colour. Default `"#e9dcc3"`. */
  color?: string
  /** Colour of the cord and its knob. Default `"#c98a4b"`. */
  cordColor?: string
  /** Colour of the sunlight. Default `"#ffe2a0"`. */
  lightColor?: string
  /** Height of a slat in px. Default 17. */
  slat?: number
  /** How far the slats are turned open, 0 to 1. Default 0.45. */
  tilt?: number
  /** Hour of the day, 0 to 24, which sets the angle of the light. Defaults to now. */
  hour?: number
  /** Called when the blind comes to rest, with how far down it is, 0 to 1. */
  onSettle?: (lowered: number) => void
  className?: string
  style?: CSSProperties
}

const { abs, max, min, round, sin } = Math
const TOP = 14 // the head rail sits above the panel
const SIDE = 58 // room for the cord on the right
const BELOW = 60
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/**
 * A slatted blind over a panel, with the sun coming through it. Pull the cord
 * and it climbs a bit at a time; yank it and the whole thing rattles to the
 * top. Tap the knob and it lets go and drops. You can also take hold of the
 * bottom rail and move it yourself.
 */
export function WindowBlindPull({
  children,
  lowered = 0.62,
  color = '#e9dcc3',
  cordColor = '#c98a4b',
  lightColor = '#ffe2a0',
  slat = 17,
  tilt = 0.45,
  hour,
  onSettle,
  className,
  style,
  ...schedule
}: WindowBlindPullProps) {
  const enabled = useEnabled(schedule)
  const knob = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    prop: NaN,
    d: 0, // how far down the bottom rail is, in px
    v: 0,
    to: 0,
    mode: 'held' as 'held' | 'drop' | 'zip',
    H: 0,
    grab: '' as '' | 'cord' | 'rail',
    gy: 0,
    pull: 0, // how far the knob is pulled down
    vpull: 0,
    far: 0,
    swing: 0,
    vswing: 0,
    turn: new Float32Array(0), // each slat's own wobble
    vturn: new Float32Array(0),
    lean: 0,
    vlean: 0,
    was: false,
    moving: false,
    cursor: '',
    kx: 0,
    ky: 0,
    W: 0,
  }).current

  const hitKnob = (x: number, y: number) => abs(x - s.kx) < 20 && y > s.ky - 34 && y < s.ky + 26
  const hitRail = (x: number, y: number) => x > 0 && x < s.W && abs(y - TOP - s.d) < 13
  /** Send it somewhere: 0 up, 1 down. */
  const go = (k: number) => {
    s.to = clamp(k, 0, 1) * s.H
    s.mode = 'held'
    s.moving = true
    wake()
  }
  const flip = () => {
    if (s.d > s.H * 0.5) s.mode = 'zip'
    else s.mode = 'drop'
    s.moving = true
    wake()
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const W = (s.W = w - SIDE)
    const H = h - TOP - BELOW
    if (H < 20) return
    if (s.H !== H) {
      s.d = s.H ? (s.d / s.H) * H : clamp(lowered, 0, 1) * H
      s.to = s.d
      s.H = H
      s.prop = lowered
    }
    if (s.prop !== lowered) {
      s.prop = lowered
      go(lowered)
    }
    const pitch = max(8, slat)
    const n = Math.ceil(H / pitch)
    if (s.turn.length !== n) {
      s.turn = new Float32Array(n)
      s.vturn = new Float32Array(n)
    }
    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const over = hitKnob(px, py) ? 'cord' : hitRail(px, py) ? 'rail' : ''
    const rattle = (power: number) => {
      for (let i = 0; i < n; i++) s.vturn[i] += rand(-power, power)
      s.vlean += rand(-1, 1) * power * 0.05
    }

    if (pressed && over) {
      s.grab = over
      s.gy = over === 'cord' ? py - s.pull : py - s.d
      s.far = 0
      s.mode = 'held'
      s.to = s.d
    }
    if (s.grab === 'cord') {
      const before = s.pull
      s.pull = clamp(py - s.gy, -6, 110)
      s.far = max(s.far, abs(s.pull))
      s.vswing += clamp(pointer.vx, -700, 700) * dt * 0.02
      // only pulling lifts it; easing off leaves it where it is
      if (s.pull > before) s.to = max(0, s.to - (s.pull - before) * 2.1)
      if (pointer.vy > 1300 && s.pull > 26) {
        s.mode = 'zip'
        s.grab = ''
        s.moving = true
      }
    } else if (s.grab === 'rail') {
      s.to = clamp(py - s.gy, 0, H)
      s.far = 9
    }
    if (!pointer.down && s.grab) {
      // a tap on the knob lets the blind go, or sends it back up
      if (s.grab === 'cord' && s.far < 5) flip()
      s.grab = ''
      s.moving = true
    }

    /* the blind */
    const was = s.d
    if (reduced) {
      if (s.mode !== 'held') s.to = s.mode === 'zip' ? 0 : H
      s.mode = 'held'
      s.d = s.to
    } else if (s.mode === 'drop') {
      s.v += 1500 * dt
      s.d += s.v * dt
      if (s.d >= H) {
        s.d = s.to = H
        rattle(min(18, s.v * 0.016))
        if (s.v < 130) {
          s.mode = 'held'
          s.v = 0
        } else s.v *= -0.2
      }
    } else if (s.mode === 'zip') {
      s.v = max(-1500, s.v - 5200 * dt)
      s.d += s.v * dt
      if (Math.random() < 0.6) rattle(3)
      if (s.d <= 0) {
        s.d = s.to = 0
        s.v = 0
        s.mode = 'held'
        rattle(16)
      }
    } else {
      s.d = lerp(s.d, s.to, min(1, dt * 20))
      if (abs(s.d - s.to) < 0.3) s.d = s.to
      s.v = 0
    }
    const speed = (s.d - was) / (dt || 1)
    if (s.moving && s.mode === 'held' && s.d === s.to && !s.grab) {
      s.moving = false
      onSettle?.(round((s.d / H) * 100) / 100)
    }

    /* the knob springs back up, the cord swings */
    if (s.grab !== 'cord') {
      s.vpull += (-s.pull * 210 - s.vpull * 13) * dt
      s.pull += s.vpull * dt
    } else s.vpull = 0
    s.vswing += (-s.swing * 42 - s.vswing * 2.4) * dt
    s.swing += s.vswing * dt
    s.vlean += (-s.lean * 160 - s.vlean * 5) * dt
    s.lean += s.vlean * dt
    if (reduced) s.pull = s.grab ? s.pull : 0
    let stir = abs(s.pull) + abs(s.vpull) * 0.05 + (abs(s.swing) + abs(s.vswing) + abs(s.lean)) * 8
    for (let i = 0; i < n; i++) {
      const y = TOP + (i + 0.5) * pitch
      // the cursor strums the slats
      if (pointer.inside && !s.grab && px > 0 && px < W && y < TOP + s.d && abs(py - y) < pitch) s.vturn[i] += clamp(pointer.vy, -900, 900) * dt * 0.09
      s.vturn[i] += (-s.turn[i] * 230 - s.vturn[i] * 6) * dt
      s.turn[i] = reduced ? 0 : clamp(s.turn[i] + s.vturn[i] * dt, -0.9, 0.9)
      stir = max(stir, abs(s.turn[i]) * 9 + abs(s.vturn[i]) * 0.5)
    }

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    const slack = 4 // how tightly slats stack on the bottom rail
    const at = (i: number) => TOP + 5 + min(i * pitch, max(0, s.d - (n - i) * slack))
    const rail = TOP + max(6, s.d)

    /* light through the gaps, falling across the panel */
    const now = new Date()
    const clock = hour ?? now.getHours() + now.getMinutes() / 60
    const day = clock > 5.5 && clock < 19.5
    const sun = clamp((clock - 12.5) / 7, -1, 1) // -1 at dawn, 1 at dusk
    const slope = day ? -sun * 0.42 : 0.2
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, TOP, W, H)
    ctx.clip()
    ctx.fillStyle = mix(day ? lightColor : mix(lightColor, '#7fa4ff', 80), 'transparent', day ? 74 : 84)
    const throwY = 20 + abs(sun) * 34
    const beam = (y0: number, y1: number) => {
      if (y1 - y0 < 1) return
      const a = y0 + throwY - slope * W * 0.5
      const b = y1 + throwY - slope * W * 0.5
      ctx.moveTo(0, a)
      ctx.lineTo(W, a + slope * W)
      ctx.lineTo(W, b + slope * W)
      ctx.lineTo(0, b)
    }
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      const y = at(i)
      const gap = min(pitch, at(i + 1) - y)
      const shade = pitch * (1 - clamp(tilt, 0, 1) * 0.8) * (1 - abs(s.turn[i]) * 0.4)
      if (y < rail) beam(y + shade, y + gap)
    }
    beam(rail + 6, h + 200)
    ctx.fill()
    ctx.restore()

    /* slats: each one a shallow curve that catches the light */
    ctx.save()
    ctx.translate(W / 2, 0)
    for (let i = n - 1; i >= 0; i--) {
      const y = at(i)
      if (y > rail - 2) continue
      const packed = clamp((at(i + 1) - y) / pitch, 0, 1)
      const open = clamp(tilt * packed + s.turn[i] * 0.7, -0.4, 1)
      const face = pitch * lerp(1.02, 0.2, abs(open)) * lerp(0.45, 1, packed)
      ctx.save()
      ctx.translate(0, y)
      ctx.rotate(s.turn[i] * 0.012 + s.lean * 0.02 * (i / n))
      const g = ctx.createLinearGradient(0, 0, 0, face)
      g.addColorStop(0, mix(color, '#fff', 45))
      g.addColorStop(0.45, color)
      g.addColorStop(1, mix(color, '#2a1c10', 38))
      ctx.fillStyle = g
      ctx.fillRect(-W / 2 + 1, 0, W - 2, max(2.2, face))
      ctx.fillStyle = 'rgba(20,12,6,.3)'
      ctx.fillRect(-W / 2 + 1, max(2.2, face), W - 2, 1.4)
      ctx.restore()
    }
    /* ladder tapes, bottom rail, head rail */
    ctx.strokeStyle = mix(cordColor, '#fff', 25)
    ctx.lineWidth = 2
    ctx.beginPath()
    for (const k of W > 380 ? [-0.38, 0, 0.38] : [-0.34, 0.34]) {
      ctx.moveTo(k * W, TOP)
      ctx.lineTo(k * W, rail)
    }
    ctx.stroke()
    const bar = (y: number, tall: number, wide: number, c: string) => {
      const g = ctx.createLinearGradient(0, y, 0, y + tall)
      g.addColorStop(0, mix(c, '#fff', 50))
      g.addColorStop(0.5, c)
      g.addColorStop(1, mix(c, '#2a1c10', 45))
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.roundRect(-wide / 2, y, wide, tall, 4)
      ctx.fill()
    }
    ctx.save()
    ctx.translate(0, rail)
    ctx.rotate(s.lean * 0.02)
    bar(-5, 11, W + 4, mix(color, cordColor, over === 'rail' || s.grab === 'rail' ? 34 : 14))
    ctx.restore()
    bar(0, TOP + 5, W + 10, color)
    ctx.restore()

    /* the cord, longer the higher the blind, with a turned wooden knob */
    const x0 = W + 20
    ctx.fillStyle = mix(color, '#2a1c10', 22)
    ctx.beginPath()
    ctx.roundRect(W - 4, 3, 30, 10, 4)
    ctx.fill()
    const len = min(H * 0.42, 110) + (1 - s.d / H) * min(H * 0.3, 70)
    s.kx = x0 + sin(s.swing) * len
    s.ky = min(h - 24, 10 + len + s.pull)
    ctx.strokeStyle = cordColor
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.moveTo(x0, 9)
    ctx.quadraticCurveTo(x0, 10 + len * 0.5, s.kx, s.ky - 12)
    ctx.stroke()
    ctx.save()
    ctx.translate(s.kx, s.ky)
    ctx.rotate(-s.swing)
    const g = ctx.createLinearGradient(-9, 0, 9, 0)
    g.addColorStop(0, mix(cordColor, '#2a1004', 30))
    g.addColorStop(0.4, mix(cordColor, '#fff', over === 'cord' || s.grab === 'cord' ? 60 : 42))
    g.addColorStop(1, mix(cordColor, '#2a1004', 45))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(-3.5, -15)
    ctx.lineTo(3.5, -15)
    ctx.bezierCurveTo(4, -6, 10, -2, 9.5, 7)
    ctx.quadraticCurveTo(9, 15, 0, 15)
    ctx.quadraticCurveTo(-9, 15, -9.5, 7)
    ctx.bezierCurveTo(-10, -2, -4, -6, -3.5, -15)
    ctx.fill()
    ctx.strokeStyle = 'rgba(60,24,4,.45)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(-8.6, 3)
    ctx.quadraticCurveTo(0, 6, 8.6, 3)
    ctx.stroke()
    ctx.restore()

    const el = knob.current
    if (el) {
      el.style.transform = `translate(${s.kx - 17}px,${s.ky - TOP - 20}px)`
      el.setAttribute('aria-valuenow', `${round((s.d / H) * 100)}`)
    }
    const want = s.grab ? 'grabbing' : over ? (over === 'rail' ? 'ns-resize' : 'grab') : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    if (reduced || (!s.grab && s.mode === 'held' && s.d === s.to && abs(speed) < 1 && stir < 0.08)) return false
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      const x = p.clientX - r.left
      const y = p.clientY - r.top
      if (hitKnob(x, y) || hitRail(x, y)) e.preventDefault()
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
    }
  }, [enabled])

  const onKeyDown = (e: KeyboardEvent) => {
    const k = s.to / (s.H || 1)
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') go(k - 0.12)
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') go(k + 0.12)
    else if (e.key === 'Enter' || e.key === ' ') flip()
    else return
    e.preventDefault()
  }

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, 0]} className={className} style={style}>
      {children}
      {enabled && (
        <div
          ref={knob}
          role="slider"
          tabIndex={0}
          aria-label="Blind, percent lowered"
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={round(lowered * 100)}
          onKeyDown={onKeyDown}
          style={{ position: 'absolute', top: 0, left: 0, width: 34, height: 40, borderRadius: 12, pointerEvents: 'none' }}
        />
      )}
    </AnticHost>
  )
}
