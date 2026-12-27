import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PichkariPumpSprayProps extends AnticProps {
  /** The part of the page you can spray. */
  children: ReactNode
  /** Water colours, one per shot, in turn. */
  waterColors?: string[]
  /** Which elements inside get wet, as a CSS selector. */
  targets?: string
  /** How hard a full pump sprays. Default 1. */
  power?: number
  /** Seconds before stains have dried. 0 keeps them. Default 14. */
  drySeconds?: number
  /** Colour of the metal. Default `"#d9a13b"`. */
  metalColor?: string
  /** Length of the barrel in px. Default 98. */
  size?: number
  className?: string
  style?: CSSProperties
}

const WATER = ['#ff2e8a', '#19b5ff', '#ffb700', '#25c26e', '#9a4dff']
const PAD = 52
const ROW = 118
const AXIS = 74 // the pump turns this far above the bottom of the wrapper
const MAX_DROPS = 160
const MAX_STAINS = 110

interface Drop {
  x: number
  y: number
  vx: number
  vy: number
  c: string
  r: number
  deep: number
  /** Next to the one before it in the stream. */
  joined: boolean
}
interface Stain {
  el: Element
  x: number
  y: number
  r: number
  run: number // how far it drips
  age: number
  c: string
  squash: number
}

/**
 * A brass water pump docked under your content. Pull the handle back, like a
 * slingshot, to fill it and aim; let go and it sprays an arc of coloured water.
 * Whatever it hits gets stained, and the stains run down before they dry.
 */
export function PichkariPumpSpray({
  children,
  waterColors = WATER,
  targets = '[data-wet],button',
  power = 1,
  drySeconds = 14,
  metalColor = '#d9a13b',
  size = 98,
  className,
  style,
  ...schedule
}: PichkariPumpSprayProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement>(null)
  const hit = useRef<HTMLButtonElement>(null)
  const s = useRef({
    held: false,
    aim: -0.95, // direction of the nozzle
    pull: 0.16, // how far the plunger is out, 0 to 1
    left: 0, // water still to spray
    push: 0, // pressure of this shot
    shot: 0,
    owed: 0,
    drops: [] as Drop[],
    stains: [] as Stain[],
    moved: false,
  }).current
  const hues = waterColors.length ? waterColors : WATER
  const stroke = size * 0.44 // travel of the plunger

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const c0 = canvas.getBoundingClientRect()
    const boxes = [...(host.current?.querySelectorAll<HTMLElement>(targets) ?? [])]
      .filter((el) => el !== hit.current)
      .reverse()
      .map((el) => {
        const r = el.getBoundingClientRect()
        return { el, x: r.left - c0.left, y: r.top - c0.top, w: r.width, h: r.height, round: Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, r.height / 2) }
      })
    const px = w / 2
    const py = h - PAD - AXIS // the pump turns around the middle of its barrel
    const color = hues[s.shot % hues.length]

    if (s.held) {
      // the handle follows the hand; the nozzle points the other way
      const dx = px - pointer.x
      const dy = py - pointer.y
      const d = Math.hypot(dx, dy)
      if (d > size * 0.3) {
        let a = Math.atan2(dy, dx)
        if (a > 0) a = a > Math.PI / 2 ? -Math.PI : 0
        s.aim += (clamp(a, -2.9, -0.24) - s.aim) * (reduced ? 1 : Math.min(1, dt * 20))
      }
      const want = clamp((d - size * 0.62) / stroke, 0, 1)
      if (Math.abs(want - s.pull) > 0.02) s.moved = true
      s.pull = want
      if (!pointer.down) {
        s.held = false
        if (s.moved && s.pull > 0.1) shoot()
      }
    }
    const nx = Math.cos(s.aim)
    const ny = Math.sin(s.aim)
    const tipX = px + nx * size * 0.66
    const tipY = py + ny * size * 0.66

    /* spraying: the plunger goes home as the water leaves */
    if (s.left > 0) {
      const go = reduced ? s.left : Math.min(s.left, dt * 1.15)
      s.left -= go
      s.pull = s.left
      s.owed += go * 105
      let first = s.left + go >= s.push - 0.001
      for (; s.owed > 1; s.owed--) {
        if (s.drops.length >= MAX_DROPS) s.drops.shift()
        const v = (430 + 620 * s.push) * power * rand(0.96, 1.04)
        const a = s.aim + rand(-0.045, 0.045)
        const back = (s.owed - 1) / 105
        s.drops.push({ x: tipX + Math.cos(a) * v * back, y: tipY + Math.sin(a) * v * back, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: color, r: rand(3.4, 5.4), deep: rand(20, 230), joined: !first })
        first = false
      }
      if (s.left <= 0.001) {
        s.left = 0
        s.shot++
      }
    } else if (!s.held) s.pull += (0.16 - s.pull) * Math.min(1, dt * 5)

    /* the stream */
    const soak = (d: Drop) => {
      const b = boxes.find((o) => d.x > o.x && d.x < o.x + o.w && d.y > o.y && d.y < o.y + o.h)
      if (!b) return d.x < 6 || d.x > w - 6 || d.y > h - 6
      if ((d.deep -= Math.hypot(d.vx, d.vy) * 0.016) > 0) return false
      const near = s.stains.find((k) => k.el === b.el && k.c === d.c && Math.hypot(k.x - d.x + b.x, k.y - d.y + b.y) < k.r * 0.6)
      if (near) {
        near.r = Math.min(30, near.r + 1.6)
        near.run = Math.min(150, near.run + 7)
      } else {
        if (s.stains.length >= MAX_STAINS) s.stains.shift()
        const r = rand(7, 17)
        s.stains.push({ el: b.el, x: d.x - b.x, y: d.y - b.y, r, run: Math.random() < 0.35 ? rand(20, 90) : 0, age: 0, c: d.c, squash: rand(0.8, 1.2) })
      }
      return true
    }
    for (let i = s.drops.length - 1; i >= 0; i--) {
      const d = s.drops[i]
      let done = false
      for (let k = reduced ? 160 : 1; k > 0 && !done; k--) {
        const q = reduced ? 0.016 : dt
        d.vy += 900 * q
        d.x += d.vx * q
        d.y += d.vy * q
        done = soak(d)
      }
      if (!done) continue
      if (s.drops[i + 1]) s.drops[i + 1].joined = false
      s.drops.splice(i, 1)
    }

    /* stains, each kept inside the element it is on */
    for (const b of boxes) {
      if (!s.stains.some((k) => k.el === b.el)) continue
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(b.x, b.y, b.w, b.h, b.round)
      ctx.clip()
      // one outline per colour, so overlapping marks join up like liquid
      const mine = s.stains.filter((k) => k.el === b.el)
      for (const c of new Set(mine.map((k) => k.c))) {
        let wet = 0
        ctx.beginPath()
        for (const k of mine) {
          if (k.c !== c) continue
          const x = b.x + k.x
          const y = b.y + k.y
          const dry = drySeconds ? clamp((drySeconds - k.age) / (drySeconds * 0.4), 0, 1) : 1
          wet = Math.max(wet, dry)
          const r = k.r * (reduced ? 1 : 1 - Math.exp(-k.age * 16) * 0.8) * (0.6 + dry * 0.4)
          const end = y + r + k.run * (reduced ? 1 : 1 - Math.exp(-k.age * 0.9))
          ctx.moveTo(x + r * k.squash, y)
          ctx.ellipse(x, y, r * k.squash, r / k.squash, 0, 0, TAU)
          if (k.run) {
            // a drip: thin neck, round bead at the end
            const t = Math.max(1.4, r * 0.18)
            ctx.moveTo(x + t * 2, y)
            ctx.quadraticCurveTo(x + t * 0.6, (y + end) / 2, x + t, end)
            ctx.arc(x, end, t * 1.3, 0, Math.PI)
            ctx.quadraticCurveTo(x - t * 0.6, (y + end) / 2, x - t * 2, y)
          }
        }
        ctx.globalAlpha = 0.68 * wet
        ctx.fillStyle = c
        ctx.fill()
      }
      ctx.fillStyle = '#fff'
      for (const k of mine) {
        ctx.globalAlpha = 0.55 * clamp(1 - k.age / 5, 0, 1)
        ctx.beginPath()
        ctx.ellipse(b.x + k.x - k.r * 0.35, b.y + k.y - k.r * 0.4, k.r * 0.22, k.r * 0.12, -0.6, 0, TAU)
        ctx.fill()
      }
      ctx.restore()
    }
    s.stains = s.stains.filter((k) => ((k.age += dt), (!drySeconds || k.age < drySeconds) && k.el.isConnected))
    ctx.globalAlpha = 1

    for (let i = 0; i < s.drops.length; i++) {
      const d = s.drops[i]
      const e = d.joined && s.drops[i - 1]
      ctx.strokeStyle = ctx.fillStyle = d.c
      ctx.beginPath()
      if (e && Math.hypot(e.x - d.x, e.y - d.y) < 60) {
        ctx.lineWidth = d.r * 1.5
        ctx.moveTo(e.x, e.y)
        ctx.lineTo(d.x, d.y)
        ctx.stroke()
        ctx.strokeStyle = 'rgba(255,255,255,.55)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(e.x - 1, e.y - 1.5)
        ctx.lineTo(d.x - 1, d.y - 1.5)
        ctx.stroke()
      } else {
        ctx.arc(d.x, d.y, d.r, 0, TAU)
        ctx.fill()
      }
    }

    /* the pump */
    const el = hit.current
    const R = size * 0.13
    const outer = size * 0.5 + 12 + s.pull * stroke
    if (el) el.style.transform = `translate(-50%,0) translate(${(-nx * outer * 0.6).toFixed(1)}px,${(-ny * outer * 0.6).toFixed(1)}px) rotate(${s.aim.toFixed(3)}rad)`
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(s.aim)
    const upside = Math.cos(s.aim) < 0 ? -1 : 1
    ctx.scale(1, upside) // keep the shine on top
    const metal = (y: number) => {
      const g = ctx.createLinearGradient(0, -y, 0, y)
      g.addColorStop(0, 'rgba(255,255,255,.15)')
      g.addColorStop(0.28, 'rgba(255,255,255,.75)')
      g.addColorStop(0.5, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(50,20,0,.6)')
      return g
    }
    const part = (x: number, y: number, len: number, tall: number, round: number, c = metalColor) => {
      ctx.beginPath()
      ctx.roundRect(x, -y, len, tall, round)
      ctx.fillStyle = c
      ctx.fill()
      ctx.fillStyle = metal(y)
      ctx.fill()
    }
    // rod and its ring handle
    part(-outer, R * 0.24, outer, R * 0.48, 2, '#cfd6e2')
    ctx.lineWidth = 7
    ctx.strokeStyle = metalColor
    ctx.beginPath()
    ctx.ellipse(-outer - 7, 0, 8, R * 1.05, 0, 0, TAU)
    ctx.stroke()
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(255,255,255,.6)'
    ctx.beginPath()
    ctx.ellipse(-outer - 7, 0, 9.5, R * 1.15, 0, 3.4, 4.9)
    ctx.stroke()
    // barrel with a window showing the water
    part(-size * 0.5, R, size * 0.96, R * 2, R * 0.35)
    const win = size * 0.6
    ctx.fillStyle = 'rgba(20,12,4,.65)'
    ctx.beginPath()
    ctx.roundRect(-size * 0.32, -R * 0.42, win, R * 0.84, R * 0.4)
    ctx.fill()
    if (s.pull > 0.02) {
      ctx.save()
      ctx.clip()
      ctx.fillStyle = color
      ctx.fillRect(size * 0.28 - win * s.pull, -R, win, R * 2)
      ctx.fillStyle = 'rgba(255,255,255,.45)'
      ctx.fillRect(size * 0.28 - win * s.pull, -R * 0.3, win, R * 0.16)
      ctx.restore()
    }
    for (const x of [-0.52, -0.4, 0.34, 0.42]) part(size * x, R * 1.16, size * 0.05, R * 2.32, 3)
    // cone and nozzle
    ctx.beginPath()
    ctx.moveTo(size * 0.46, -R * 0.9)
    ctx.lineTo(size * 0.58, -R * 0.3)
    ctx.lineTo(size * 0.67, -R * 0.26)
    ctx.lineTo(size * 0.67, R * 0.26)
    ctx.lineTo(size * 0.58, R * 0.3)
    ctx.lineTo(size * 0.46, R * 0.9)
    ctx.fillStyle = metalColor
    ctx.fill()
    ctx.fillStyle = metal(R)
    ctx.fill()
    ctx.restore()

    if (reduced) return false
    return s.held || s.left > 0 || s.drops.length > 0 || Math.abs(s.pull - 0.16) > 0.01 || s.stains.some((k) => drySeconds > 0 || k.age < 6)
  }

  const shoot = () => {
    s.push = s.left = s.pull
    s.owed = 1
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(
    () => () => {
      s.drops = []
      s.stains = []
      s.held = false
    },
    [enabled],
  )

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={PAD} className={className} style={{ paddingBottom: ROW, minWidth: 260, ...style }}>
      {children}
      {enabled && (
        <button
          ref={hit}
          type="button"
          aria-label="Pump coloured water"
          onPointerDown={(e) => {
            if (e.button || s.left) return
            s.held = true
            s.moved = false
          }}
          onClick={(e) => {
            // a tap or a key press fills it and fires where it points
            if ((e.detail && s.moved) || s.left) return
            s.aim = lerp(-2.1, -1.05, Math.random())
            s.pull = 0.75
            shoot()
            wake()
          }}
          style={{
            position: 'absolute',
            bottom: AXIS - 26,
            left: '50%',
            width: size * 1.1,
            height: 52,
            padding: 0,
            border: 0,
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

