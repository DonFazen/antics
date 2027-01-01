import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface CatNapCardProps extends AnticProps {
  /** The card or bar the cat sleeps on. */
  children: ReactNode
  /** Length of the curled-up cat in px. Default 112. */
  size?: number
  /** Fur colour. Default `"#f0a04b"`. */
  color?: string
  /** Colour of the muzzle, paws and tail tip. Default `"#fff3e0"`. */
  bellyColor?: string
  /** Heart colour. Default `"#ff6b8a"`. */
  heartColor?: string
  /** How far it stretches when lifted, 1 is normal. Default 1. */
  stretch?: number
  /** What it says when tapped. Empty for a silent cat. Default `"mrrp?"`. */
  says?: string
  /** Called when petting makes it purr. */
  onPurr?: () => void
  className?: string
  style?: CSSProperties
}

interface Puff { x: number; y: number; age: number; kind: 'heart' | 'z' | 'say' }

const { abs, cos, exp, hypot, max, min, sign, sin, PI } = Math
const TOP = 215
const SIDE = 30
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/**
 * A cat sleeps on top of a card. Stroke it slowly and it purrs; a sudden move
 * wakes it and it walks off to a quieter spot. Pick it up and it turns out to
 * be mostly liquid: it stretches, swings, and pools where you put it down.
 */
export function CatNapCard({
  children,
  size = 112,
  color = '#f0a04b',
  bellyColor = '#fff3e0',
  heartColor = '#ff6b8a',
  stretch = 1,
  says = 'mrrp?',
  onPurr,
  className,
  style,
  ...schedule
}: CatNapCardProps) {
  const enabled = useEnabled(schedule)
  const S = size
  const s = useRef({
    x: -1,
    y: 0, // feet, 0 on the edge
    vy: 0,
    face: -1,
    dir: -1,
    head: 0, // 0 asleep, 1 head up
    stand: 0, // 0 lying, 1 on its feet
    awake: 0, // seconds until it dozes off again
    to: NaN,
    step: 0,
    pet: 0,
    purr: false,
    next: 0,
    down: false, // pressed
    held: false,
    lx: 0,
    ly: 0,
    pvx: 0,
    px: 0,
    a: 0,
    va: 0,
    len: 0.5,
    vlen: 0,
    squash: 0,
    vsq: 0,
    was: false,
    puffs: [] as Puff[],
    quiet: 0,
    cursor: '',
  }).current
  const hit = (x: number, y: number) => abs(x - s.x) < S * 0.52 && y > TOP + s.y - S * (0.5 + s.stand * 0.35) && y < TOP + 3

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 140) return false // no room, or not laid out yet
    const lo = SIDE + S * 0.5
    const hi = w - SIDE - S * 0.5
    if (s.x < 0) s.x = lerp(lo, hi, 0.72)
    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const over = hit(px, py)
    const pace = hypot(pointer.vx, pointer.vy)
    const near = pointer.inside && hypot(px - s.x, py - TOP + S * 0.3) < S * 1.25
    const puff = (kind: Puff['kind'], x: number, y: number) => s.puffs.length < 14 && s.puffs.push({ kind, x, y, age: 0 })

    if (pressed && over) {
      s.down = true
      s.lx = px
      s.ly = py
      s.vsq = 5
      s.awake = 4
    }
    if (s.down && !s.held && hypot(px - s.lx, py - s.ly) > 7) {
      s.held = true
      s.len = 0.45
      s.vlen = s.va = s.pvx = 0
      s.a = 0
      s.px = px
    }
    if (!pointer.down && s.down) {
      s.down = false
      if (s.held) {
        s.held = false
        s.x = clamp(px, lo, hi)
        s.y = min(0, py - TOP + S * 0.5)
        s.vy = 40
        s.stand = 1
        s.to = NaN
      } else if (says) puff('say', s.x + s.dir * S * 0.3, TOP - S * 0.8)
    }

    /* petting: slow strokes. A dash past it is rude. */
    const stroking = over && !pointer.down && pace > 12 && pace < 700
    s.pet = clamp(s.pet + (stroking ? 1.6 : -0.7) * dt, 0, 1.6)
    if (s.pet > 0.5 !== s.purr) {
      s.purr = !s.purr
      if (s.purr) onPurr?.()
    }
    if (near && pace > 1500 && !s.down && !s.y && !(s.to === s.to) && s.pet < 1 && !reduced) {
      s.vy = -260
      s.awake = 6
      s.pet = 0
      s.to = px > (lo + hi) / 2 ? lerp(lo, hi, rand(0.02, 0.22)) : lerp(lo, hi, rand(0.78, 0.98))
    }
    s.awake -= dt
    s.next -= dt
    if (s.next <= 0 && !reduced) {
      const hx = s.x + s.dir * S * 0.28
      if (s.purr) {
        puff('heart', hx + rand(-20, 20), TOP - S * 0.62)
        s.next = 0.35
      } else if (s.awake < 0 && !s.stand) {
        puff('z', hx + s.dir * S * 0.12, TOP - S * 0.36)
        s.next = 1.7
      }
    }

    let walk = 0
    if (s.held) {
      /* a rope with paws */
      const vx = clamp((px - s.px) / (dt || 1), -1600, 1600)
      s.px = px
      const pull = vx - s.pvx
      s.pvx = lerp(s.pvx, vx, 0.35)
      s.va = (s.va + (-34 * sin(s.a) - clamp(pull, -500, 500) * 0.08) * dt) * exp(-2.8 * dt)
      s.a = clamp(s.a + s.va * dt, -1.2, 1.2)
      const room = max(0.24, (TOP - py) / S - 0.2)
      s.vlen += ((1.05 * stretch - s.len) * 120 - s.vlen * 9) * dt
      s.len = min(s.len + s.vlen * dt, room, 2)
      if (reduced) {
        s.a = 0
        s.len = min(1.05 * stretch, room)
      }
      s.x = clamp(px, lo, hi)
      s.awake = 3
      s.next = 1
    } else {
      if (s.y < 0 || s.vy) {
        s.vy += 1500 * dt
        s.y += s.vy * dt
        if (s.y >= 0 || reduced) {
          s.vsq = min(9, abs(s.vy) * 0.014)
          s.y = s.vy = 0
        }
      }
      const gap = s.to - s.x
      if (abs(gap) > 3 && !s.y) {
        s.stand = min(1, s.stand + dt * 6)
        s.dir = sign(gap)
        if (s.stand > 0.8) {
          walk = clamp(gap * 4, -1, 1) * S * 1.05
          s.x += walk * dt
          s.step += dt * 9
        }
        s.awake = max(s.awake, 2)
      } else if (!s.y) {
        s.to = NaN
        s.stand = s.awake > 2.2 && s.stand > 0.5 ? 1 : max(0, s.stand - dt * 3)
      }
      s.x = clamp(s.x, lo, hi)
    }
    const wide = s.awake > 0 || s.pet > 0.3
    s.head = reduced ? +wide : lerp(s.head, wide ? 1 : 0, min(1, dt * 7))
    s.face = reduced ? s.dir : clamp(s.face + sign(s.dir - s.face) * dt * 6, min(s.face, s.dir), max(s.face, s.dir))
    s.vsq += (-s.squash * 260 - s.vsq * 13) * dt
    s.squash = reduced ? 0 : s.squash + s.vsq * dt
    s.quiet = near || s.awake > 0 || s.puffs.some((p) => p.kind !== 'z') ? 0 : s.quiet + dt

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const dark = mix(color, '#5a2508', 32)
    const line = mix(color, '#3a1405', 55)
    const look = (hx: number, hy: number): [number, number] => {
      const dx = px - hx
      const dy = py - hy
      const k = 1 / max(60, hypot(dx, dy))
      return [dx * k, dy * k]
    }
    const blink = (t * 0.21) % 1 > 0.965
    const oval = (x: number, y: number, rx: number, ry: number, fill: string, rot = 0) => {
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, rot, 0, TAU)
      ctx.fill()
    }
    const stroke = (d: number[], width: number, c: string) => {
      ctx.strokeStyle = c
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(d[0], d[1])
      ctx.bezierCurveTo(d[2], d[3], d[4], d[5], d[6], d[7])
      ctx.stroke()
    }
    /** `mood`: 0 asleep, 1 awake, 2 bliss. */
    const head = (x: number, y: number, mood: number, lx: number, ly: number, tilt: number) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(tilt)
      for (const k of [-1, 1]) {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.moveTo(k * 0.2, 0)
        ctx.quadraticCurveTo(k * 0.23, -0.2, k * 0.17, -0.28)
        ctx.quadraticCurveTo(k * 0.09, -0.22, k * 0.03, -0.13)
        ctx.fill()
        ctx.fillStyle = '#f7a3a0'
        ctx.beginPath()
        ctx.moveTo(k * 0.18, -0.08)
        ctx.quadraticCurveTo(k * 0.195, -0.18, k * 0.16, -0.23)
        ctx.quadraticCurveTo(k * 0.1, -0.18, k * 0.08, -0.11)
        ctx.fill()
      }
      oval(0, 0, 0.225, 0.18, color)
      for (const k of [-1, 0, 1]) stroke([k * 0.05, -0.165, k * 0.05, -0.13, k * 0.045, -0.12, k * 0.04, -0.1], 0.022, dark)
      oval(-0.045, 0.07, 0.075, 0.06, bellyColor)
      oval(0.045, 0.07, 0.075, 0.06, bellyColor)
      for (const k of [-1, 1]) {
        const ex = k * 0.1
        ctx.strokeStyle = line
        ctx.lineWidth = 0.02
        ctx.beginPath()
        if (mood === 1 && !blink) {
          oval(ex, -0.01, 0.045, 0.052, '#fff')
          oval(ex + lx * 0.014, -0.01 + ly * 0.014, 0.034, 0.044, '#23180f')
          oval(ex + lx * 0.014 + 0.012, -0.03 + ly * 0.014, 0.012, 0.012, '#fff')
        } else {
          if (mood === 2) ctx.arc(ex, 0.015, 0.042, PI + 0.25, TAU - 0.25)
          else ctx.arc(ex, -0.02, 0.042, 0.25, PI - 0.25)
          ctx.stroke()
        }
        oval(k * 0.155, 0.055, 0.035, 0.022, 'rgba(255,100,90,.35)')
        for (const j of [0, 1]) stroke([k * 0.13, 0.07 + j * 0.022, k * 0.2, 0.05 + j * 0.03, k * 0.24, 0.05 + j * 0.035, k * 0.29, 0.045 + j * 0.05], 0.008, 'rgba(255,255,255,.7)')
      }
      ctx.fillStyle = '#e8687a'
      ctx.beginPath()
      ctx.moveTo(-0.024, 0.03)
      ctx.lineTo(0.024, 0.03)
      ctx.lineTo(0, 0.056)
      ctx.fill()
      ctx.strokeStyle = line
      ctx.lineWidth = 0.013
      ctx.beginPath()
      ctx.arc(-0.024, 0.06, 0.024, 0.1, PI)
      ctx.moveTo(0.048, 0.06)
      ctx.arc(0.024, 0.06, 0.024, 0, PI - 0.1)
      ctx.stroke()
      ctx.restore()
    }

    if (s.held) {
      const L = s.len
      const pool = clamp(0.75 - L, 0, 0.5) // how much of it has nowhere to go
      ctx.save()
      ctx.translate(clamp(px, lo, hi), max(py, S * 0.3))
      ctx.rotate(s.a)
      ctx.scale(S, S)
      const wag = sin(t * 5) * 0.08
      const end = 0.12 + L
      const thin = clamp(0.17 / Math.sqrt(max(0.5, L)), 0.13, 0.2)
      stroke([0.02, end - 0.1, 0.1 + pool, end + 0.1, 0.25 + pool, end - 0.05, 0.27 + pool + wag, end - 0.22], 0.075, dark)
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(-0.13, 0.08)
      ctx.bezierCurveTo(-thin, 0.12 + L * 0.5, -0.19 - pool, end - 0.2, -0.19 - pool, end - 0.04)
      ctx.quadraticCurveTo(0, end + 0.1 - pool * 0.12, 0.19 + pool, end - 0.04)
      ctx.bezierCurveTo(0.19 + pool, end - 0.2, thin, 0.12 + L * 0.5, 0.13, 0.08)
      ctx.fill()
      oval(0, 0.2 + L * 0.46, 0.085 + pool * 0.3, L * 0.36, bellyColor)
      for (const k of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const y = 0.36 + i * L * 0.17
          if (L > 0.5) stroke([k * 0.17, y, k * 0.14, y + 0.01, k * 0.12, y + 0.02, k * 0.1, y + 0.02], 0.025, dark)
        }
        const kick = sin(t * 9 + k) * 0.02
        stroke([k * 0.1, 0.17, k * 0.16, 0.24, k * 0.17, 0.28, k * 0.15 + kick, 0.36], 0.085, color)
        oval(k * 0.15 + kick, 0.37, 0.052, 0.05, bellyColor)
        stroke([k * (0.12 + pool), end - 0.08, k * (0.15 + pool), end, k * (0.15 + pool), end, k * (0.14 + pool) - kick, end + 0.1 - pool * 0.14], 0.1, color)
        oval(k * (0.14 + pool) - kick, end + 0.11 - pool * 0.14, 0.06, 0.05, bellyColor)
      }
      head(0, 0.08, 1, 0, 0.4, -s.a * 0.4)
      ctx.restore()
    } else {
      const up = s.stand
      const breath = sin(t * 1.9) * 0.012 * (1 - up)
      ctx.fillStyle = 'rgba(0,0,0,.28)'
      ctx.beginPath()
      ctx.ellipse(s.x, TOP, S * 0.48, 3, 0, 0, TAU)
      ctx.fill()
      ctx.save()
      ctx.translate(s.x, TOP + s.y)
      const purr = s.purr ? sin(t * 60) * 0.006 : 0
      ctx.scale((abs(s.face) < 0.15 ? 0.15 : s.face) * S * (1 + s.squash * 0.35 + purr), S * (1 - s.squash * 0.45 + breath))
      const rise = up * 0.24 + (walk ? abs(sin(s.step)) * 0.015 : 0)
      const wag = sin(t * (walk ? 4 : 2.2)) * 0.05
      /* far legs */
      const leg = (x: number, phase: number, c: string) => {
        const f = walk ? cos(s.step + phase) * 0.1 : s.y ? 0.08 : 0
        const l = walk ? max(0, sin(s.step + phase)) * 0.05 : 0
        stroke([x, -0.28, x, -0.16, x + f * 0.4, -0.12, x + f, -0.04 - l], 0.085, c)
        oval(x + f + 0.012, -0.035 - l, 0.055, 0.035, bellyColor)
      }
      if (up > 0.15) {
        leg(-0.24, PI, dark)
        leg(0.24, 0, dark)
      }
      if (up > 0.05) stroke([-0.36, -0.36, -0.52, -0.42, -0.5, -0.62, -0.46 + wag, -0.36 - 0.42 * up], 0.075, dark)
      /* body: a loaf that turns into a cat on its feet */
      ctx.fillStyle = color
      ctx.beginPath()
      const base = -rise
      ctx.moveTo(-0.4, base)
      ctx.bezierCurveTo(-0.52, base - 0.3 + up * 0.04, -0.3, base - 0.47 + up * 0.17, 0.02, base - 0.42 + up * 0.13)
      ctx.bezierCurveTo(0.3, base - 0.4 + up * 0.1, 0.48, base - 0.24, 0.42, base - 0.04)
      ctx.quadraticCurveTo(0.4, base, 0.34, base)
      ctx.quadraticCurveTo(0, base + up * 0.02, -0.4, base)
      ctx.fill()
      for (let i = 0; i < 4; i++) {
        const x = -0.26 + i * 0.11
        const y = base - 0.41 + up * 0.13 + abs(i - 2.2) * 0.018
        stroke([x, y + 0.01, x - 0.02, y + 0.06, x - 0.015, y + 0.09, x + 0.005, y + 0.12], 0.032, dark)
      }
      if (up > 0.15) {
        leg(-0.32, 0, color)
        leg(0.32, PI, color)
      } else {
        /* haunch, and the tail wrapped round the front */
        stroke([-0.12, -0.02, -0.02, -0.14, -0.1, -0.27, -0.24, -0.25], 0.018, dark)
      }
      const hy = lerp(-0.17, -0.5 - up * 0.1, s.head)
      const hx = lerp(0.27, 0.33 + up * 0.06, s.head)
      const [lx, ly] = look(s.x + s.dir * hx * S, TOP + hy * S)
      if (s.head > 0.1) {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.moveTo(0.14, base - 0.26)
        ctx.quadraticCurveTo(0.18, hy, hx, hy)
        ctx.lineTo(hx + 0.1, hy)
        ctx.quadraticCurveTo(0.47, base - 0.2, 0.41, base - 0.05)
        ctx.fill()
        if (up < 0.5) oval(0.36, -0.04, 0.09, 0.04, bellyColor)
      }
      if (up < 0.15) {
        const flick = s.head > 0.5 ? max(0, sin(t * 3)) * 0.05 : 0
        stroke([-0.4, -0.06, -0.3, 0.01, -0.1, -0.02, 0.06, -0.045 - flick], 0.08, dark)
        stroke([0.0, -0.037 - flick * 0.7, 0.02, -0.04 - flick, 0.05, -0.045 - flick, 0.07, -0.047 - flick], 0.08, bellyColor)
      }
      const bliss = s.pet > 0.35
      head(hx + (bliss ? sin(t * 4) * 0.012 : 0), hy, bliss ? 2 : s.head > 0.45 ? 1 : 0, lx * s.dir, ly, lerp(0.16, 0, s.head) + (bliss ? sin(t * 4) * 0.08 : 0))
      ctx.restore()
    }

    s.puffs = s.puffs.filter((p) => {
      p.age += dt
      const a = clamp(min(p.age * 5, (1.7 - p.age) * 2), 0, 1)
      const y = p.y - p.age * 26
      const x = p.x + sin(p.age * 4 + p.y) * 5
      ctx.globalAlpha = a
      ctx.textAlign = 'center'
      if (p.kind === 'heart') {
        const r = S * 0.05
        ctx.fillStyle = heartColor
        ctx.beginPath()
        ctx.moveTo(x, y + r * 1.5)
        ctx.bezierCurveTo(x - r * 2.6, y - r * 0.4, x - r * 1.1, y - r * 2, x, y - r * 0.6)
        ctx.bezierCurveTo(x + r * 1.1, y - r * 2, x + r * 2.6, y - r * 0.4, x, y + r * 1.5)
        ctx.fill()
      } else {
        ctx.font = p.kind === 'z' ? `700 ${10 + p.age * 5}px system-ui, sans-serif` : `600 ${S * 0.14}px system-ui, sans-serif`
        ctx.fillStyle = p.kind === 'z' ? '#8fa3c7' : heartColor
        ctx.fillText(p.kind === 'z' ? 'z' : says, clamp(x, 40, w - 40), y)
      }
      ctx.globalAlpha = 1
      return p.age < 1.7
    })

    const want = s.held ? 'grabbing' : over ? 'grab' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    if (reduced || (s.quiet > 14 && !s.y && !s.stand && s.puffs.length < 1)) return false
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
  }, [enabled, size])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
