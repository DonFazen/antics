import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SkippingStoneFlickProps extends AnticProps {
  /** Optional footer or card the water sits on top of. Without it the strip is a divider. */
  children?: ReactNode
  /** Height of the water strip, in px. Default 52. */
  height?: number
  /** Water colour. Default a lake blue. */
  color?: string
  /** Colour of ripples, glints and the skip count. Default a pale blue; go darker on light pages. */
  ripple?: string
  /** Stone colour. Default a light grey. */
  stone?: string
  /** Corner radius of the strip, in px. Default 10. */
  radius?: number
  /** Throw one stone when it first appears, to show how it works. Default true. */
  intro?: boolean
  /** Show the skip count of each throw and the best so far. Default true. */
  showCount?: boolean
  /** Word in front of the best count. Default "best". */
  bestLabel?: string
  /** Called when a stone sinks or leaves, with its number of skips. */
  onSkip?: (skips: number) => void
  className?: string
  style?: CSSProperties
}

interface Stone {
  x: number
  /** Where on the water it travels (screen y) and how high above it. */
  y: number
  h: number
  vx: number
  vy: number
  vh: number
  n: number
}
interface Ring {
  x: number
  y: number
  r: number
  age: number
  life: number
}
interface Tag {
  x: number
  y: number
  n: number
  age: number
}

const AIR = 26
const FLICK = 900 // px/s; slower than this is just the cursor passing by
const GRAVITY = 1800
const MAX_STONES = 4
const MAX_RINGS = 36

/** Cheap repeatable noise in [0, 1) for the glints. */
const speck = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}

/**
 * A strip of still water on a divider or the top of a footer. Flick the
 * cursor across it to send a stone skipping; faster flicks skip further.
 */
export function SkippingStoneFlick({
  children,
  height = 52,
  color = '#2c78a8',
  ripple = '#e6f4ff',
  stone = '#d9dee6',
  radius = 10,
  intro = true,
  showCount = true,
  bestLabel = 'best',
  onSkip,
  className,
  style,
  ...schedule
}: SkippingStoneFlickProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    stones: [] as Stone[],
    rings: [] as Ring[],
    tags: [] as Tag[],
    armed: true,
    /** How far this stroke has run through the water, and its top speed. */
    run: 0,
    peak: 0,
    did: false,
    best: 0,
    lx: 0,
    ly: 0,
    trail: 0,
    sheen: null as CanvasGradient | null,
    sh: 0,
  }).current

  const ring = (x: number, y: number, r: number, life: number) => {
    if (s.rings.length >= MAX_RINGS) s.rings.shift()
    s.rings.push({ x, y, r, age: 0, life })
  }
  const toss = (x: number, y: number, vx: number, vy: number) => {
    if (s.stones.length < MAX_STONES) s.stones.push({ x, y, h: 7, vx, vy, vh: 0, n: 0 })
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 2 || h < 2) return
    const { stones, rings, tags } = s
    const top = AIR
    const bot = AIR + height
    const px = pointer.x
    const py = pointer.y

    if (!reduced) {
      if (!s.did && t > 0.6) {
        s.did = true
        if (intro) toss(w * 0.1, top + height * 0.55, 600, 3)
      }
      const over = pointer.inside && py > top && py < bot
      const sp = Math.abs(pointer.vx)
      if (over) {
        const dx = px - s.lx
        // a stroke counts while it keeps going one way, mostly sideways
        if (dx * s.run < 0) s.run = s.peak = 0
        if (Math.abs(dx) < 600) s.run += dx
        if (sp > FLICK && sp > Math.abs(pointer.vy) * 1.3) s.peak = Math.max(s.peak, sp)
        // a hand trailing through the water
        const moved = Math.hypot(px - s.lx, py - s.ly)
        s.trail += moved < 120 ? moved : 0
        if (s.trail > 38) {
          s.trail = 0
          ring(px, py, 10, 0.7)
        }
      }
      if (s.armed && s.peak && Math.abs(s.run) > 40 && (!over || sp < s.peak * 0.9 || Math.abs(s.run) > 110)) {
        // a flick, let go at its fastest: the stone leaves the hand flat and quick
        s.armed = false
        const dir = Math.sign(s.run)
        toss(clamp(over ? px : s.lx, 4, w - 4), clamp(over ? py : s.ly, top + 8, bot - 6), dir * clamp(s.peak * 0.3, 260, 760), clamp(pointer.vy * 0.05, -10, 10))
      }
      if (!over || sp < 250) s.run = s.peak = 0
      if (sp < 250) s.armed = true
      s.lx = px
      s.ly = py
    } else s.did = true

    /* the water */
    ctx.clearRect(0, 0, w, h)
    ctx.save()
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(0, top, w, height, children ? [radius, radius, 0, 0] : radius)
    else ctx.rect(0, top, w, height)
    ctx.clip()
    ctx.fillStyle = color
    ctx.globalAlpha = 0.88
    ctx.fillRect(0, top, w, height)
    if (!s.sheen || s.sh !== height) {
      const g = ctx.createLinearGradient(0, top, 0, bot)
      g.addColorStop(0, 'rgba(255,255,255,.3)')
      g.addColorStop(0.45, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(0,0,0,.3)')
      s.sheen = g
      s.sh = height
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = s.sheen
    ctx.fillRect(0, top, w, height)
    // glints: short near the far bank, longer and quicker up close
    ctx.strokeStyle = ripple
    ctx.lineWidth = 1
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let i = 0; i < 16; i++) {
      const near = speck(i)
      const y = top + 5 + near * (height - 10)
      const x = ((speck(i + 0.6) * w + t * (3 + near * 8)) % (w + 30)) - 30
      ctx.moveTo(x, y)
      ctx.lineTo(x + 5 + near * 18 * speck(i + 0.3), y)
    }
    ctx.globalAlpha = 0.22
    ctx.stroke()

    /* ripples, squashed because we look across the water */
    ctx.lineWidth = 1.2
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]
      r.age += dt
      const k = r.age / r.life
      if (k >= 1) {
        rings.splice(i, 1)
        continue
      }
      const e = r.r * (1 - (1 - k) * (1 - k))
      ctx.globalAlpha = (1 - k) * 0.75
      ctx.beginPath()
      ctx.ellipse(r.x, r.y, e, e * 0.3, 0, 0, TAU)
      ctx.stroke()
      ctx.globalAlpha = (1 - k) * 0.4
      ctx.beginPath()
      ctx.ellipse(r.x, r.y, e * 0.55, e * 0.165, 0, 0, TAU)
      ctx.stroke()
    }
    ctx.restore()

    /* stones: each touch costs speed, and the next hop is lower and shorter */
    for (let i = stones.length - 1; i >= 0; i--) {
      const st = stones[i]
      st.vh -= GRAVITY * dt
      st.h += st.vh * dt
      st.x += st.vx * dt
      st.y = clamp(st.y + st.vy * dt, top + 6, bot - 5)
      let done = st.x < -8 || st.x > w + 8
      if (!done && st.h <= 0) {
        const v = Math.abs(st.vx)
        if (v < 100) {
          done = true
          ring(st.x, st.y, 22, 1.2)
        } else {
          st.n++
          st.h = 0
          st.vx *= rand(0.76, 0.87)
          st.vh = 60 + v * 0.1 // flat, short hops, so a fast stone skips more often instead of leaping off the end
          ring(st.x, st.y, 12 + v * 0.028, 0.85)
        }
      }
      if (done) {
        stones.splice(i, 1)
        tags.push({ x: clamp(st.x, 18, w - 18), y: st.y, n: st.n, age: 0 })
        if (st.n > s.best) s.best = st.n
        if (onSkip) onSkip(st.n)
        continue
      }
      ctx.fillStyle = '#000'
      ctx.globalAlpha = 0.3
      ctx.beginPath()
      ctx.ellipse(st.x, st.y, 4, 1.4, 0, 0, TAU)
      ctx.fill()
      ctx.fillStyle = stone
      ctx.globalAlpha = 1
      ctx.beginPath()
      ctx.ellipse(st.x, st.y - st.h - 2, 4.8, 2.5, st.vx > 0 ? -0.2 : 0.2, 0, TAU)
      ctx.fill()
    }

    /* the score of each throw floats up from where it ended */
    ctx.fillStyle = ripple
    ctx.font = '600 12px system-ui,sans-serif'
    ctx.textAlign = 'center'
    for (let i = tags.length - 1; i >= 0; i--) {
      const g = tags[i]
      g.age += dt
      const k = g.age / 1.7
      if (k >= 1) {
        tags.splice(i, 1)
        continue
      }
      if (showCount) {
        ctx.globalAlpha = Math.min(1, (1 - k) * 2.5)
        ctx.fillText('×' + g.n, g.x, g.y - 9 - k * 14)
      }
    }
    if (showCount && s.best) {
      ctx.globalAlpha = 0.5
      ctx.textAlign = 'right'
      ctx.fillText(bestLabel + ' ×' + s.best, w - 10, bot - 8)
    }
    ctx.globalAlpha = 1

    return !reduced && (!s.did || stones.length + rings.length + tags.length > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} bleed={[AIR, 0, 0, 0]} className={className} style={{ paddingTop: height, ...style }}>
      {children}
    </AnticHost>
  )
}
