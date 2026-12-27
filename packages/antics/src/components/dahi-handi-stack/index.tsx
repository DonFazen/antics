import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface DahiHandiStackProps extends AnticProps {
  /** The card the crowd stands on. */
  children: ReactNode
  /** People in the bottom row: 2, 3 or 4. The pyramid narrows to one. Default 3. */
  base?: number
  /** Shirt colours, used in turn. */
  shirtColors?: string[]
  /** Colour of the clay pot. Default `"#c4592d"`. */
  potColor?: string
  /** Colour of the curd. Default `"#fffdf4"`. */
  curdColor?: string
  /** Size of the figures, 1 is about 41 px tall. Default 1. */
  size?: number
  /** Called when the pot breaks. */
  onBreak?: () => void
  className?: string
  style?: CSSProperties
}

const SKIN = ['#b97a4f', '#8d5636', '#d9a273', '#a5683f']
const BAND = ['#ffd23f', '#fff3df', '#ff8a2e']
const SHIRTS = ['#ff5a4f', '#ffb52e', '#2fb8a6', '#4f7dff', '#c75bff']
const SIDE = 30
const LOW = 20
const AFTER = 4.6 // seconds from the splash to a fresh pot

interface Climber {
  x: number
  y: number
  sx: number
  sy: number
  /** 0 in the crowd, 0..1 jumping, 1 in place. */
  t: number
  going: boolean
  squash: number
}

/** A small rounded climber, drawn from the feet up. `up` raises the arms, 0 to 1. */
const person = (ctx: CanvasRenderingContext2D, x: number, y: number, z: number, i: number, shirt: string, up: number, tilt: number, squash: number, wet: number) => {
  const skin = SKIN[i % SKIN.length]
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.scale(z * (1 + squash * 0.5), z * (1 - squash))
  ctx.lineCap = 'round'
  // legs and shorts
  ctx.strokeStyle = skin
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(-4.5, -9)
  ctx.lineTo(-5.5, -2.5)
  ctx.moveTo(4.5, -9)
  ctx.lineTo(5.5, -2.5)
  ctx.stroke()
  // arms
  ctx.lineWidth = 4.4
  ctx.beginPath()
  for (const f of [-1, 1]) {
    ctx.moveTo(f * 7, -20)
    ctx.quadraticCurveTo(f * 13, -17 - up * 10, f * (12 - up * 3), -12 - up * 29)
  }
  ctx.stroke()
  ctx.fillStyle = '#f4ead6'
  ctx.beginPath()
  ctx.roundRect(-8.5, -14, 17, 8, 3)
  ctx.fill()
  ctx.fillStyle = shirt
  ctx.beginPath()
  ctx.roundRect(-9, -26, 18, 15, 6)
  ctx.fill()
  ctx.fillStyle = 'rgba(0,0,0,.18)'
  ctx.beginPath()
  ctx.roundRect(2, -26, 7, 20, 5)
  ctx.fill()
  // head, headband, face
  ctx.fillStyle = skin
  ctx.beginPath()
  ctx.arc(0, -32, 8.4, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#221612'
  ctx.beginPath()
  ctx.arc(0, -33.4, 8.6, Math.PI * 1.02, -0.06)
  ctx.quadraticCurveTo(0, -38, -8.5, -33.6)
  ctx.fill()
  ctx.strokeStyle = BAND[i % BAND.length]
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.moveTo(-8, -34.8)
  ctx.quadraticCurveTo(0, -38, 8, -34.8)
  ctx.lineTo(11, -32)
  ctx.stroke()
  ctx.fillStyle = '#221612'
  ctx.beginPath()
  ctx.arc(-3, -31.5, 1.15, 0, TAU)
  ctx.arc(3, -31.5, 1.15, 0, TAU)
  ctx.fill()
  ctx.strokeStyle = '#221612'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(0, -30, 3, 0.35, Math.PI - 0.35)
  ctx.stroke()
  if (wet > 0) {
    // splashed with curd
    ctx.globalAlpha = Math.min(1, wet)
    ctx.fillStyle = '#fffdf4'
    ctx.beginPath()
    ctx.arc(-3, -39, 4, 0, TAU)
    ctx.arc(3, -39.5, 4.6, 0, TAU)
    ctx.arc(6.5, -35, 2.6, 0, TAU)
    ctx.arc(-5, -22, 3.2, 0, TAU)
    ctx.arc(3, -17, 2.4, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
}

/** A painted clay pot hanging by its neck, with its middle at 0, 0. */
const pot = (ctx: CanvasRenderingContext2D, r: number, clay: string, curd: string) => {
  ctx.fillStyle = curd
  ctx.beginPath()
  ctx.ellipse(0, -r * 0.98, r * 0.5, r * 0.26, 0, 0, TAU)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(-r * 0.5, -r * 0.8)
  ctx.bezierCurveTo(-r * 1.35, -r * 0.5, -r * 1.2, r * 0.95, 0, r * 0.95)
  ctx.bezierCurveTo(r * 1.2, r * 0.95, r * 1.35, -r * 0.5, r * 0.5, -r * 0.8)
  ctx.closePath()
  ctx.fillStyle = clay
  ctx.fill()
  const g = ctx.createRadialGradient(-r * 0.4, -r * 0.3, 0, 0, 0, r * 1.2)
  g.addColorStop(0, 'rgba(255,255,255,.5)')
  g.addColorStop(0.45, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(50,10,0,.55)')
  ctx.fillStyle = g
  ctx.fill()
  ctx.fillStyle = '#fff3d6'
  ctx.beginPath()
  for (let i = -3; i <= 3; i++) {
    const x = Math.sin(i * 0.42) * r * 0.98
    ctx.moveTo(x + r * 0.08, r * 0.08)
    ctx.arc(x, r * 0.08 + Math.cos(i * 0.42) * r * 0.1, r * 0.08, 0, TAU)
  }
  ctx.fill()
  ctx.strokeStyle = '#ffd24a'
  ctx.lineWidth = r * 0.09
  ctx.beginPath()
  ctx.moveTo(-r * 0.98, -r * 0.1)
  ctx.quadraticCurveTo(0, r * 0.12, r * 0.98, -r * 0.1)
  ctx.moveTo(-r * 0.86, r * 0.36)
  ctx.quadraticCurveTo(0, r * 0.62, r * 0.86, r * 0.36)
  ctx.stroke()
  ctx.fillStyle = clay
  ctx.beginPath()
  ctx.roundRect(-r * 0.62, -r * 0.98, r * 1.24, r * 0.24, r * 0.12)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.3)'
  ctx.fillRect(-r * 0.5, -r * 0.94, r, r * 0.07)
}

/**
 * A clay pot of curd hangs from a garland above a card, and a crowd waits
 * underneath. Every tap sends one more of them leaping up onto the pyramid.
 * The last one reaches the pot and smashes it, and curd runs down the card.
 */
export function DahiHandiStack({
  children,
  base = 3,
  shirtColors = SHIRTS,
  potColor = '#c4592d',
  curdColor = '#fffdf4',
  size = 1,
  onBreak,
  className,
  style,
  ...schedule
}: DahiHandiStackProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement>(null)
  const rows = clamp(Math.round(base), 2, 4)
  const count = (rows * (rows + 1)) / 2
  const stepY = 27 * size
  const R = 21 * Math.min(1, size + 0.1)
  const ledge = Math.round(rows * stepY + 40 * size + 24 * size + R * 2 + 44)
  const s = useRef({
    team: [] as Climber[],
    key: '',
    up: 0,
    wob: 0,
    dwob: 0,
    swing: 0,
    dswing: 0,
    hop: 0,
    t: 0,
    broke: 0, // seconds since the pot broke
    pour: [] as { x: number; w: number; l: number }[],
    bits: [] as { x: number; y: number; vx: number; vy: number; r: number; a: number; shard: boolean; life: number }[],
  }).current

  /** Row (0 at the bottom) and place in the pyramid of climber i. */
  const slot = (i: number): [number, number] => {
    let row = 0
    while (i >= rows - row) i -= rows - row++
    return [row, i - (rows - row - 1) / 2]
  }

  /** The pot goes to pieces and the curd flies. */
  const smash = (x: number, y: number, bw: number, still: boolean) => {
    s.broke = still ? 1.5 : 0.001
    onBreak?.()
    s.pour = []
    for (let i = 0; i < 9; i++) s.pour.push({ x: clamp(x - SIDE + (i - 4) * rand(9, 17), 8, bw - 8), w: rand(4, 11), l: rand(0.3, 1) })
    if (!still) for (let i = 0; i < 70; i++) {
      const a = rand(0, TAU)
      const v = rand(40, 420)
      s.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 170, r: i < 12 ? rand(6, 11) : rand(1.6, 5.5), a, shard: i < 12, life: 3 })
    }
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    const bw = w - SIDE * 2
    const cx = w / 2
    const potY = 34 + R
    const shirts = shirtColors.length ? shirtColors : SHIRTS
    /** Where climber i waits: split either side of the space for the pyramid. */
    const wait = (i: number): [number, number] => {
      const f = i % 2 ? 1 : -1
      const k = (i / 2) | 0
      return [cx + f * Math.min(bw / 2 - 14 - k * 3, (rows * 11 + 26 + k * 25) * size), ledge]
    }
    const key = [Math.round(w), count, size].join()
    if (s.key !== key) {
      s.key = key
      s.up = Math.min(s.up, count) // a resize keeps the pyramid
      s.team = Array.from({ length: count }, (_, i) => ({ x: wait(i)[0], y: ledge, sx: 0, sy: 0, t: 0, going: false, squash: 0 }))
    }
    s.t += dt
    if (pointer.inside && Math.abs(pointer.vx) + Math.abs(pointer.vy) > 20) s.hop = 3
    s.hop -= dt

    if (s.broke && !reduced) {
      s.broke += dt
      if (s.broke > AFTER) {
        // a new pot is hung and everyone climbs down
        s.broke = 0
        s.up = 0
        s.dswing = 1.5
        for (const p of s.team) Object.assign(p, { t: 0, going: true, sx: p.x, sy: p.y })
      }
    }
    if (!reduced) {
      s.dwob += (-s.wob * 55 - s.dwob * 3.2) * dt
      s.wob += s.dwob * dt
      s.dswing += (-s.swing * 34 - s.dswing * 1.7) * dt
      s.swing += s.dswing * dt
    }

    ctx.clearRect(0, 0, w, h)
    /* the line of marigolds the pot hangs from */
    const dip = 14
    const lineY = (x: number) => 9 + dip * (1 - ((x - cx) / (bw / 2 + 10)) ** 2)
    ctx.strokeStyle = '#e8d3a2'
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let x = SIDE - 10; x <= w - SIDE + 10; x += 10) ctx.lineTo(x, lineY(x))
    ctx.stroke()
    for (let x = SIDE - 6, i = 0; x < w - SIDE + 10; x += 15, i++) {
      ctx.fillStyle = i % 2 ? '#ffc42e' : '#ff8a1f'
      ctx.beginPath()
      for (let k = 0; k < 7; k++) ctx.arc(x + Math.cos((k / 7) * TAU) * 3.2, lineY(x) + 3 + Math.sin((k / 7) * TAU) * 3.2, 2.7, 0, TAU)
      ctx.fill()
    }
    const whole = !s.broke
    ctx.save()
    ctx.translate(cx, lineY(cx) + 2)
    ctx.rotate(s.swing)
    ctx.strokeStyle = '#d9bb7c'
    ctx.beginPath()
    if (whole) {
      const top = potY - lineY(cx) - 2 - R * 0.9
      ctx.moveTo(0, 0)
      ctx.lineTo(-R * 0.55, top)
      ctx.moveTo(0, 0)
      ctx.lineTo(R * 0.55, top)
    } else {
      ctx.moveTo(0, 0)
      ctx.lineTo(-5, 13)
      ctx.moveTo(0, 0)
      ctx.lineTo(6, 11)
    }
    ctx.stroke()
    if (whole) {
      ctx.translate(0, potY - lineY(cx) - 2)
      pot(ctx, R, potColor, curdColor)
    }
    ctx.restore()

    /* everyone: waiting, jumping, or standing in the pyramid */
    let moving = false
    let standing = 0
    for (let i = count - 1; i >= 0; i--) {
      const p = s.team[i]
      const [row, col] = slot(i)
      const joined = i < s.up
      const lean = s.wob * (row + 1) * 0.5
      const hx = joined ? cx + col * 23 * size + s.wob * (row * row + row) * 9 * size : wait(i)[0]
      const hy = joined ? ledge - row * stepY : ledge
      let up = 0
      if (p.going) {
        moving = true
        p.t = reduced ? 1 : Math.min(1, p.t + dt * 2.3)
        const e = p.t * p.t * (3 - 2 * p.t)
        p.x = p.sx + (hx - p.sx) * e
        p.y = p.sy + (hy - p.sy) * e - Math.sin(p.t * Math.PI) * (joined ? 34 : 14) * size
        up = 1
        if (p.t === 1) {
          p.going = false
          p.squash = 0.22
          if (joined) {
            s.dwob += (col > 0 ? -1 : col < 0 ? 1 : rand(-1, 1)) * (0.7 + row * 0.35)
            // the ones underneath feel it too
            for (let j = 0; j < i; j++) if (slot(j)[0] < row) s.team[j].squash += 0.1
          }
        }
      } else {
        p.x = hx
        p.y = hy
        if (joined) {
          standing++
          up = i === count - 1 || s.broke ? 1 : 0.85
        } else if (s.hop > 0 && !reduced && !s.broke) {
          // the next in line is the most eager
          const k = i === s.up ? 1 : 0.35
          p.y -= Math.abs(Math.sin(s.t * 6 + i)) * 7 * k
          up = i === s.up ? 1 : 0.3
        }
        if (s.broke && !reduced) p.y -= Math.abs(Math.sin(s.t * 9 + i * 0.6)) * 3
      }
      if (!reduced) p.squash += (0 - p.squash) * Math.min(1, dt * 11)
      else p.squash = 0
      person(ctx, p.x, p.y, size, i, shirts[i % shirts.length], up, joined ? lean * 0.22 : 0, p.squash, s.broke > 0.12 ? (AFTER - s.broke) * 2 : 0)
    }
    if (standing === count && !s.broke) {
      s.dswing += 5
      smash(cx, potY, bw, reduced)
    }

    /* shards and drops */
    for (let i = s.bits.length - 1; i >= 0; i--) {
      const p = s.bits[i]
      p.life -= dt
      p.vy += 1150 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.a += p.vx * dt * 0.04
      if (p.y > ledge - 3 && p.y < ledge + 14 && p.x > SIDE && p.x < SIDE + bw && p.vy > 0) {
        if (!p.shard) p.life = 0
        p.y = ledge - 3
        p.vy *= -0.32
        p.vx *= 0.55
        p.life = Math.min(p.life, 1.2)
      }
      if (p.life <= 0 || p.y > h + 12) {
        s.bits.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.shard ? p.a : Math.atan2(-p.vx, p.vy))
      ctx.globalAlpha = Math.min(1, p.life * 3)
      ctx.fillStyle = p.shard ? potColor : curdColor
      ctx.beginPath()
      if (p.shard) {
        ctx.moveTo(-p.r, -p.r * 0.5)
        ctx.quadraticCurveTo(0, -p.r, p.r, -p.r * 0.3)
        ctx.lineTo(p.r * 0.3, p.r * 0.8)
      } else ctx.ellipse(0, 0, p.r, p.r * (1 + Math.min(0.8, Math.abs(p.vy) / 600)), 0, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
    /* curd running down the front of the element */
    if (s.broke > 0.25 && s.pour.length) {
      const run = reduced ? 1 : 1 - Math.exp(-(s.broke - 0.25) * 1.3)
      ctx.save()
      ctx.beginPath()
      const inner = host.current?.firstElementChild
      ctx.roundRect(SIDE, ledge, bw, h - ledge - LOW, (inner && parseFloat(getComputedStyle(inner).borderTopLeftRadius)) || 0)
      ctx.clip()
      ctx.globalAlpha = clamp((AFTER - s.broke) * 1.2, 0, 1) * 0.94
      ctx.fillStyle = curdColor
      const xs = s.pour.map((p) => p.x)
      ctx.beginPath()
      ctx.roundRect(SIDE + Math.min(...xs) - 14, ledge - 8, Math.max(...xs) - Math.min(...xs) + 28, 8 + 9 * run, 8)
      for (const p of s.pour) ctx.roundRect(SIDE + p.x - p.w, ledge - 8, p.w * 2, 14 + p.l * run * (h - ledge - LOW) * 0.85, p.w)
      ctx.fill()
      ctx.fillStyle = 'rgba(150,130,90,.25)'
      for (const p of s.pour) ctx.fillRect(SIDE + p.x + p.w * 0.4, ledge, p.w * 0.3, p.l * run * (h - ledge - LOW) * 0.8)
      ctx.restore()
    }
    ctx.globalAlpha = 1

    if (reduced) {
      return false
    }
    return moving || s.broke > 0 || s.hop > 0 || s.bits.length > 0 || Math.abs(s.wob) + Math.abs(s.dwob) + Math.abs(s.swing) + Math.abs(s.dswing) > 0.004
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(
    () => () => {
      s.bits = []
      s.pour = []
      s.broke = 0
      s.key = ''
    },
    [enabled],
  )

  const climb = () => {
    if (s.broke) {
      // without animation the next tap clears the splash
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        s.broke = s.up = 0
      }
    } else if (s.up < count) {
      const p = s.team[s.up]
      if (p) {
        Object.assign(p, { t: 0, going: true, sx: p.x, sy: p.y })
        s.up++
      }
    }
    wake()
  }

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[ledge, SIDE, LOW, SIDE]} className={className} style={style}>
      {children}
      {enabled && (
        <button
          type="button"
          aria-label="Send the next climber up"
          onClick={climb}
          style={{ position: 'absolute', top: -ledge, left: 0, right: 0, width: '100%', height: ledge, padding: 0, border: 0, background: 'none', cursor: 'pointer', touchAction: 'manipulation', zIndex: 2 }}
        />
      )}
    </AnticHost>
  )
}
