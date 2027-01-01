import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface TuhoArrowPotProps extends AnticProps {
  /** The element whose top edge is the playing field. */
  children: ReactNode
  /** Arrows in the pot that count as a full game, 1 to 8. The pot then empties. Default 5. */
  goal?: number
  /** Arrow shaft colour. Default pale wood. */
  color?: string
  /** Arrow tip and feather colour. Default red. */
  accent?: string
  /** Pot colour. Default bronze. */
  pot?: string
  /** Called when an arrow lands in the pot, with how many are in it. */
  onScore?: (inPot: number) => void
  className?: string
  style?: CSSProperties
}

interface Arrow {
  /** Centre of the shaft. */
  x: number
  y: number
  vx: number
  vy: number
  /** Direction the tip points. */
  a: number
  spin: number
  st: number
  /** Settle progress in the pot, or remaining fade for one lying on the edge. */
  c: number
  x0: number
  y0: number
  a0: number
  lean: number
}

const TOP = 210 // canvas reach above the element, room for a high lob
const SIDE = 40
const G = 900
const L = 34 // arrow length
const MAX_ARROWS = 12
const MOUTH = 44 // pot height: the mouth is this far above the edge
// arrow states
const FLY = 0
const LIE = 1
const POT = 2
const OUT = 3 // falling away, touches nothing

/**
 * Tuho, the arrow-toss game: a narrow-necked pot stands on the top edge of
 * whatever you wrap. Pull back from the waiting arrow to aim, let go to lob
 * it. Arrows that drop into the mouth stay; misses clatter along the edge.
 */
export function TuhoArrowPot({
  children,
  goal = 5,
  color = '#e3c590',
  accent = '#e0483e',
  pot = '#b58a4c',
  onScore,
  className,
  style,
  ...schedule
}: TuhoArrowPotProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    arrows: [] as Arrow[],
    potted: 0,
    aim: false,
    press: false,
    /** The waiting arrow growing back after a throw, 0 to 1. */
    grow: 1,
    /** Countdown to emptying a full pot, and the hop the pot makes when it does. */
    full: 0,
    hop: 0,
    seeded: false,
    hx: -1e4,
    hy: 0,
  }).current
  const need = clamp(Math.round(goal), 1, 8)

  const arrow = (x: number, y: number, vx: number, vy: number, a: number, st: number): Arrow => {
    const p = { x, y, vx, vy, a, spin: 0, st, c: st === POT ? 1 : 0, x0: x, y0: y, a0: a, lean: rand(-0.28, 0.28) }
    if (s.arrows.length >= MAX_ARROWS) s.arrows.splice(s.arrows.findIndex((q) => q.st !== POT), 1)
    s.arrows.push(p)
    return p
  }
  const nearHand = (x: number, y: number) => Math.hypot(x - s.hx, y - s.hy) < 28

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const bw = w - SIDE * 2
    if (bw <= 0) return
    const right = SIDE + bw
    const potX = right - Math.min(48, bw * 0.25)
    const hx = (s.hx = SIDE + Math.min(30, bw * 0.12))
    const hy = (s.hy = TOP - 20)
    const mouth = TOP - MOUTH
    ctx.clearRect(0, 0, w, h)

    if (!s.seeded) {
      // one in the pot and one miss on the edge already: the game is clearly under way
      s.seeded = true
      s.potted = 1
      arrow(0, 0, 0, 0, 0, POT)
      arrow(SIDE + bw * 0.52, TOP - 2.5, 0, 0, 0, LIE)
    }

    /** Advance every arrow. Returns true while anything is still moving. */
    const step = (dt: number) => {
      let moving = false
      let lying = 0
      for (let i = s.arrows.length - 1; i >= 0; i--) {
        const p = s.arrows[i]
        if (p.st === POT) {
          if (p.c < 1) {
            p.c = Math.min(1, p.c + dt * 3.5)
            moving = true
          }
          const e = p.c * (2 - p.c)
          // rest pose: tip down inside the neck, feathers sticking out of the mouth
          p.x = lerp(p.x0, potX + p.lean * 12, e)
          p.y = lerp(p.y0, TOP - 26 - L / 2, e)
          p.a = lerp(p.a0, Math.PI / 2 + p.lean, e) + Math.sin(p.c * 12) * (1 - p.c) * 0.25
          continue
        }
        if (p.st === LIE) {
          const ta = Math.cos(p.a) >= 0 ? 0 : Math.PI
          const turn = Math.atan2(Math.sin(ta - p.a), Math.cos(ta - p.a))
          p.a += turn * Math.min(1, dt * 16)
          p.y = TOP - 2.5
          p.vx *= 1 - Math.min(1, 5 * dt)
          p.x += p.vx * dt
          // it cannot slide through the pot
          const d = p.x - potX
          if (Math.abs(d) < 18 + L / 2) {
            p.x = potX + Math.sign(d || -1) * (18 + L / 2)
            p.vx = 0
          }
          if (p.x < SIDE || p.x > right) {
            // more than half over the end: it tips off
            p.st = OUT
            p.vy = 30
            p.spin = p.x < SIDE ? -5 : 5
          }
          if (p.c > 0 && (p.c -= dt) <= 0) {
            s.arrows.splice(i, 1)
            continue
          }
          // only the four latest misses stay; older ones fade
          if (!p.c && ++lying > 4) p.c = 0.6
          if (Math.abs(p.vx) > 3 || Math.abs(turn) > 0.01 || p.c > 0) moving = true
          continue
        }
        moving = true
        const ty0 = p.y + Math.sin(p.a) * (L / 2)
        p.vy += G * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (p.spin) p.a += p.spin * dt
        else p.a = Math.atan2(p.vy, p.vx)
        if (p.y > h + 40 || p.x < -60 || p.x > w + 60) {
          s.arrows.splice(i, 1)
          continue
        }
        if (p.st === OUT) continue
        const tx = p.x + Math.cos(p.a) * (L / 2)
        const ty = p.y + Math.sin(p.a) * (L / 2)
        const off = tx - potX
        if (p.vy > 0 && !p.spin && ty0 < mouth && ty >= mouth && Math.abs(off) < 8.5) {
          // tip first through the mouth: it stays
          p.st = POT
          p.c = 0
          p.x0 = p.x
          p.y0 = p.y
          p.a0 = p.a
          onScore?.(++s.potted)
          if (s.potted >= need) s.full = 1.1
        } else if (ty > mouth && ty < TOP && Math.abs(off) < (ty > TOP - 30 ? 18 : 8)) {
          // knocked the pot: bounce back and tumble
          const side = off < 0 ? -1 : 1
          p.x += side * 5
          p.vx = -p.vx * 0.3 + side * 50
          p.vy = -Math.abs(p.vy) * 0.25
          p.spin = side * rand(4, 9)
        } else if (p.vy > 0 && p.y < TOP + 6 && p.y + Math.abs(Math.sin(p.a)) * (L / 2) >= TOP - 2 && p.x > SIDE && p.x < right) {
          // clatter: slap flat onto the edge and slide
          p.st = LIE
          p.vx *= 0.45
          p.spin = 0
        }
      }
      return moving
    }

    /* aim and throw */
    const px = pointer.x
    const py = pointer.y
    if (s.press && s.grow >= 1) s.aim = true
    s.press = false
    // pull back like a slingshot: the throw goes the opposite way
    let vx = (hx - px) * 6
    let vy = (hy - py) * 6
    const pull = Math.hypot(vx, vy)
    const k = Math.min(1, 720 / (pull || 1))
    vx *= k
    vy *= k
    // a throw that would come down close to the mouth is nudged in, so a good aim is enough
    let e = 12
    for (let i = 0; i < 3; i++) {
      const q = vy * vy + 2 * G * (mouth - hy - e)
      if (q <= 0) break
      const fall = Math.sqrt(q)
      const T = (fall - vy) / G
      const v = Math.hypot(vx, fall)
      const off = hx + vx * T + ((L / 2) * vx) / v - potX
      if (Math.abs(off) > 26) break
      vx -= off / T
      e = ((L / 2) * fall) / v
    }
    if (s.aim && !pointer.down) {
      s.aim = false
      if (pull > 130) {
        if (reduced && s.potted >= need) {
          s.arrows = s.arrows.filter((p) => p.st !== POT)
          s.potted = 0
        }
        arrow(hx, hy, vx, vy, Math.atan2(vy, vx), FLY)
        s.grow = 0
      }
    }

    let moving = false
    if (reduced) {
      // no flight: jump straight to where everything ends up
      for (let i = 0; i < 1500 && step(1 / 120); i++);
      s.grow = 1
      s.full = 0
    } else {
      for (let i = 0; i < 3; i++) moving = step(dt / 3) || moving
      s.grow = Math.min(1, s.grow + dt * 3)
      s.hop = Math.max(0, s.hop - dt * 2.5)
      if (s.full > 0 && (s.full -= dt) <= 0) {
        // a full pot: it hops and tosses the arrows out to start again
        s.hop = 1
        s.potted = 0
        for (const p of s.arrows) {
          if (p.st !== POT) continue
          p.st = OUT
          p.vx = rand(-120, 120)
          p.vy = rand(-460, -320)
          p.spin = rand(-9, 9)
        }
      }
    }

    const shaft = (p: { x: number; y: number; a: number }, scale: number, alpha: number) => {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a)
      ctx.scale(scale, scale)
      ctx.globalAlpha = alpha
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(-L / 2 + 2, 0)
      ctx.lineTo(L / 2 - 3, 0)
      ctx.stroke()
      ctx.fillStyle = accent
      ctx.beginPath()
      ctx.arc(L / 2 - 2.5, 0, 2.5, 0, TAU) // blunt tip
      ctx.moveTo(-L / 2 + 9, 0) // feathers
      ctx.lineTo(-L / 2 + 2, -4)
      ctx.lineTo(-L / 2 - 2, -4)
      ctx.lineTo(-L / 2 + 2, 0)
      ctx.lineTo(-L / 2 - 2, 4)
      ctx.lineTo(-L / 2 + 2, 4)
      ctx.fill()
      ctx.restore()
    }

    /* arrows in the pot go behind it, so the pot hides their lower half */
    ctx.lineCap = 'round'
    for (const p of s.arrows) if (p.st === POT) shaft(p, 1, 1)

    const lift = Math.sin(s.hop * Math.PI) * 7
    ctx.save()
    ctx.translate(potX, TOP - lift)
    ctx.fillStyle = pot
    ctx.beginPath()
    ctx.moveTo(-9, -MOUTH)
    ctx.lineTo(-6.5, -MOUTH + 4)
    ctx.lineTo(-6.5, -30)
    ctx.bezierCurveTo(-21, -26, -21, -5, -11, 0)
    ctx.lineTo(11, 0)
    ctx.bezierCurveTo(21, -5, 21, -26, 6.5, -30)
    ctx.lineTo(6.5, -MOUTH + 4)
    ctx.lineTo(9, -MOUTH)
    ctx.fill()
    ctx.fillRect(-13, -MOUTH + 3, 4, 9) // the two ears beside the neck
    ctx.fillRect(9, -MOUTH + 3, 4, 9)
    ctx.strokeStyle = 'rgba(40,22,6,.45)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(-16.5, -18)
    ctx.quadraticCurveTo(0, -14, 16.5, -18)
    ctx.moveTo(-6.5, -30)
    ctx.lineTo(6.5, -30)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,240,205,.5)'
    ctx.beginPath()
    ctx.moveTo(-13, -23)
    ctx.quadraticCurveTo(-17, -14, -12, -6)
    ctx.stroke()
    ctx.fillStyle = 'rgba(30,16,4,.55)'
    ctx.beginPath()
    ctx.ellipse(0, -MOUTH, 8.5, 1.8, 0, 0, TAU)
    ctx.fill()
    ctx.restore()

    for (const p of s.arrows) if (p.st !== POT) shaft(p, 1, p.st === LIE && p.c > 0 ? p.c / 0.6 : 1)

    /* the waiting arrow, and the dotted arc while aiming */
    const aiming = s.aim && pull > 20
    const back = aiming ? Math.min(pull, 720) * 0.03 : 0
    const a = aiming ? Math.atan2(vy, vx) : -0.95
    shaft({ x: hx - Math.cos(a) * back, y: hy - Math.sin(a) * back, a }, s.grow, 1)
    ctx.fillStyle = ctx.strokeStyle = accent
    if (aiming) {
      for (let i = 1; i < 17; i++) {
        const tt = i * 0.055
        ctx.globalAlpha = 0.8 - i * 0.042
        ctx.beginPath()
        ctx.arc(hx + vx * tt, hy + vy * tt + (G / 2) * tt * tt, 1.6, 0, TAU)
        ctx.fill()
      }
    } else {
      // a quiet ring marks the thing to press
      ctx.globalAlpha = 0.35 * s.grow
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(hx, hy, 15, 0, TAU)
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    return !reduced && (moving || s.aim || s.grow < 1 || s.full > 0 || s.hop > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  // Pulling back from the arrow should not select text or scroll the page.
  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const r = ref.current?.getBoundingClientRect()
      const p = 'touches' in e ? e.touches[0] : e
      if (r && p && nearHand(p.clientX - r.left, p.clientY - r.top)) {
        e.preventDefault()
        s.press = true
      }
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
