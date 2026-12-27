import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface CorniceAvalancheCardProps extends AnticProps {
  /** A stack of things: snow overhangs the first and slides down onto the others. */
  children: ReactNode
  /** Which elements inside catch snow. Default: each direct child. */
  ledges?: string
  /** Depth of the overhang, in px. Default 34. */
  depth?: number
  /** Snow colour. */
  color?: string
  /** Colour of the shaded underside. */
  shade?: string
  /** Seconds for the overhang to build up again. Default 5. */
  regrow?: number
  /** Size of the powder cloud, 1 is normal. */
  powder?: number
  /** Change this value to set it off from code. */
  trigger?: unknown
  /** Called when a slab breaks loose. */
  onAvalanche?: () => void
  className?: string
  style?: CSSProperties
}

/** Snow lying along one top edge. */
interface Shelf {
  l: number
  r: number
  y: number
  /** Depth of each column, 0..1.4. */
  h: Float32Array
  /** Seconds until each column breaks off; 0 when it is not about to. */
  go: Float32Array
  /** Whole shelf shivers just before it goes. */
  shake: number
}
interface Chunk {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  r: number
  /** Shelf it came from: it falls past that one. */
  from: number
}
interface Powder {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  age: number
  life: number
}
interface Flake {
  x: number
  y: number
  r: number
}

const TOP = 70
const SIDE = 44
const BELOW = 60
const STEP = 7
/** The same colour, see-through. Plain `transparent` would fade through grey. */
const clear = (c: string) => (/^#[\da-f]{6}$/i.test(c) ? c + '00' : 'transparent')
const { sin, cos, min, max, abs, hypot, ceil } = Math

/**
 * Snow has built up into a heavy overhang along the top of your card. Touch
 * it and it cracks, breaks off slab by slab and thunders down the page in a
 * cloud of powder, burying whatever is below. Then it snows again.
 */
export function CorniceAvalancheCard({
  children,
  ledges,
  depth = 34,
  color = '#f7fbff',
  shade = '#9dbbe0',
  regrow = 5,
  powder = 1,
  trigger,
  onAvalanche,
  className,
  style,
  ...schedule
}: CorniceAvalancheCardProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    shelves: [] as Shelf[],
    chunks: [] as Chunk[],
    clouds: [] as Powder[],
    flakes: [] as Flake[],
    qx: -1e4,
    qy: 0,
    /** Set by a hard scroll or the trigger prop. */
    all: false,
    still: 0,
    last: trigger,
  }).current

  const measure = (canvas: HTMLCanvasElement) => {
    const el = host.current
    if (!el) return
    const own = ':scope > :not(canvas)'
    let list = el.querySelectorAll(own)
    try {
      list = el.querySelectorAll(ledges || own)
    } catch {
      // not a valid selector: keep to the direct children
    }
    const box = canvas.getBoundingClientRect()
    s.shelves = [...list].slice(0, 6).map((e, i) => {
      const r = e.getBoundingClientRect()
      const n = max(4, ceil(r.width / STEP) + 1)
      const was = s.shelves[i]
      const keep = was?.h.length === n
      return {
        l: r.left - box.left,
        r: r.right - box.left,
        y: r.top - box.top,
        h: keep ? was.h : new Float32Array(n).fill(i ? 0 : 1),
        go: keep ? was.go : new Float32Array(n),
        shake: was?.shake ?? 0,
      }
    })
  }
  /** Rounded ends and a lumpy top, so it never looks like a bar. */
  const shape = (S: Shelf, i: number) => {
    const e = min(1, (min(i, S.h.length - 1 - i) + 0.6) / 4)
    return S.h[i] * Math.sqrt(e) * (0.84 + 0.16 * sin(i * 0.43 + S.y) + 0.07 * sin(i * 1.3))
  }
  const puff = (x: number, y: number, vx: number, vy: number, r: number) => {
    if (s.clouds.length < 130) s.clouds.push({ x, y, vx, vy, r: r * powder, age: 0, life: rand(0.9, 2) })
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    measure(canvas)
    const { shelves, chunks, clouds, flakes } = s
    ctx.clearRect(0, 0, w, h)
    const { x: px, y: py } = pointer

    let busy = false
    shelves.forEach((S, n) => {
      /* touched anywhere along the snow? */
      const deep = depth * (n ? 0.55 : 1)
      const fromX = s.qx < -1e3 ? px : s.qx
      const fromY = s.qx < -1e3 ? py : s.qy
      const steps = ceil(hypot(px - fromX, py - fromY) / 6) + 1
      let hit = s.all && !n ? S.l + (S.r - S.l) * 0.5 : -1
      if (pointer.inside && (px !== fromX || py !== fromY || pointer.down)) {
        for (let k = 0; k <= steps; k++) {
          const x = fromX + ((px - fromX) * k) / steps
          const y = fromY + ((py - fromY) * k) / steps
          const i = Math.round((x - S.l) / STEP)
          const high = S.h[i] > 0.25 ? shape(S, i) * deep : 0
          if (high && y > S.y - high - 3 && y < S.y + high * 0.4 + 2) hit = x
        }
      }
      if (hit >= 0 && !S.go.some((g) => g > 0) && S.h.some((v) => v > 0.25)) {
        // it cracks where you touched it and the break runs outwards both ways
        const at = (hit - S.l) / STEP
        S.go.forEach((_, i) => (S.go[i] = S.h[i] > 0.05 ? 0.16 + (abs(i - at) * 0.011 + rand(0, 0.05)) : 0))
        S.shake = 1
        if (!n) onAvalanche?.()
      }
      S.shake = max(0, S.shake - dt * 2.2)

      S.go.forEach((g, i) => {
        if (!g) return
        busy = true
        S.go[i] = reduced ? 0 : max(0, g - dt)
        if (S.go[i]) return
        const x = S.l + i * STEP
        const amount = shape(S, i) * deep
        S.h[i] = 0
        if (reduced) {
          // no fall: the snow is simply lying on the next thing down
          if (shelves[n + 1]) shelves[n + 1].h.fill(0.8)
          return
        }
        for (let k = 0; k < 1 + amount / 17 && chunks.length < 280; k++) {
          chunks.push({ x, y: S.y - rand(0, amount), vx: rand(-34, 34), vy: rand(0, 60), a: rand(0, TAU), va: rand(-5, 5), r: rand(0.24, 0.46) * min(amount, 26) + 1, from: n })
        }
        if (i % 2) puff(x, S.y + 4, rand(-20, 20), rand(60, 190), rand(9, 17))
      })

      /* the first shelf snows full again */
      if (!n && !S.go.some((g) => g > 0) && !chunks.length) {
        let short = 0
        for (let i = 0; i < S.h.length; i++) {
          if (S.h[i] >= 1) continue
          short = max(short, 1 - S.h[i])
          S.h[i] = reduced ? S.h[i] : min(1, S.h[i] + (dt / max(0.5, regrow)) * (0.75 + 0.5 * abs(sin(i * 1.7))))
        }
        if (short && !reduced) {
          busy = true
          if (short > 0.12 && flakes.length < 60 && Math.random() < dt * 40) flakes.push({ x: rand(S.l - 10, S.r + 10), y: 0, r: rand(1, 2.6) })
        }
        if (short && reduced) {
          clearTimeout(s.still)
          s.still = window.setTimeout(() => {
            for (const q of s.shelves) q.h.fill(q === s.shelves[0] ? 1 : 0)
            wake()
          }, 2500)
        }
      }
    })
    s.all = false
    s.qx = pointer.inside ? px : -1e4
    s.qy = py

    /* chunks tumble, burst on the next edge and pile up there */
    for (let i = chunks.length - 1; i >= 0; i--) {
      const c = chunks[i]
      const oy = c.y
      c.vy += 1150 * dt
      c.x += c.vx * dt
      c.y += c.vy * dt
      c.a += c.va * dt
      const n = shelves.findIndex((S, k) => k !== c.from && c.x > S.l && c.x < S.r && oy <= S.y + 1 && c.y > S.y - 3)
      if (n > 0) {
        const S = shelves[n]
        const j = clamp(Math.round((c.x - S.l) / STEP), 0, S.h.length - 1)
        for (let k = -2; k <= 2; k++) if (S.h[j + k] !== undefined) S.h[j + k] = min(1.35, S.h[j + k] + c.r * 0.011 * (3 - abs(k)))
        if (i % 2) puff(c.x, S.y - 6, rand(-110, 110), rand(-75, -10), rand(9, 19))
        chunks.splice(i, 1)
        continue
      }
      if (c.y > h + c.r) {
        chunks.splice(i, 1)
        continue
      }
      if (Math.random() < dt * 1.5) puff(c.x, c.y, rand(-20, 20), c.vy * 0.3, rand(5, 12))
      ctx.save()
      ctx.translate(c.x, c.y)
      ctx.rotate(c.a)
      ctx.globalAlpha = clamp((h - c.y) / 40, 0, 1)
      ctx.beginPath()
      for (let k = 0; k < 6; k++) {
        const r = c.r * (0.8 + 0.3 * abs(sin(k * 2.7 + c.r * 9)))
        ctx.lineTo(cos((k * TAU) / 6) * r, sin((k * TAU) / 6) * r)
      }
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
      ctx.rotate(-c.a)
      ctx.globalAlpha *= 0.5
      ctx.beginPath()
      ctx.arc(c.r * 0.15, c.r * 0.35, c.r * 0.55, 0, TAU)
      ctx.fillStyle = shade
      ctx.fill()
      ctx.restore()
    }

    /* lying snow: a rounded bank on top and a drooping lip in front */
    shelves.forEach((S, n) => {
      const deep = depth * (n ? 0.55 : 1)
      const jig = S.shake ? sin(t * 90) * S.shake * 1.6 : 0
      const lip = (i: number) => shape(S, i) * deep * (n ? 0.12 : 0.24 + 0.13 * sin(i * 0.55 + 2) + 0.05 * sin(i * 1.5))
      let i = 0
      while (i < S.h.length) {
        // draw each unbroken stretch on its own, so a torn edge shows
        while (i < S.h.length && S.h[i] < 0.02) i++
        const a = i
        while (i < S.h.length && S.h[i] >= 0.02) i++
        if (i - a < 2) continue
        const X = (k: number) => min(S.l + k * STEP, S.r) + jig
        const trace = (squash: number, drop: number) => {
          ctx.beginPath()
          ctx.moveTo(X(a), S.y + drop)
          for (let k = a; k < i; k++) ctx.lineTo(X(k), S.y - shape(S, k) * deep * squash + drop)
          for (let k = i - 1; k >= a; k--) ctx.lineTo(X(k), S.y + lip(k) + drop)
          ctx.closePath()
        }
        ctx.lineJoin = 'round'
        trace(0.5, 3)
        ctx.fillStyle = 'rgba(10,25,60,.35)'
        ctx.fill()
        trace(1, 0)
        ctx.fillStyle = color
        ctx.fill()
        ctx.save()
        ctx.clip()
        const g = ctx.createLinearGradient(0, S.y - deep, 0, S.y + deep * 0.4)
        g.addColorStop(0.55, clear(shade))
        g.addColorStop(1, shade)
        ctx.fillStyle = g
        ctx.fillRect(S.l - 4, S.y - deep * 1.5, S.r - S.l + 8, deep * 2.2)
        ctx.restore()
        // the crack, just before it goes
        if (S.shake) {
          ctx.beginPath()
          for (let k = a; k < i; k++) ctx.lineTo(X(k), S.y - shape(S, k) * deep * (0.42 + 0.16 * sin(k * 2.3)))
          ctx.strokeStyle = shade
          ctx.globalAlpha = S.shake
          ctx.lineWidth = 2
          ctx.stroke()
          ctx.globalAlpha = 1
        }
      }
    })

    /* powder billows out and thins away */
    for (let i = clouds.length - 1; i >= 0; i--) {
      const p = clouds[i]
      p.age += dt
      if (p.age > p.life || reduced) {
        clouds.splice(i, 1)
        continue
      }
      const drag = Math.exp(-2.2 * dt)
      p.vx *= drag
      p.vy *= drag
      p.x += p.vx * dt
      p.y += p.vy * dt
      const u = p.age / p.life
      const edge = clamp(min(p.x, w - p.x, h - p.y) / 40, 0, 1)
      const r = p.r * (1.3 + u * 2.8)
      const soft = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
      soft.addColorStop(0, color)
      soft.addColorStop(1, clear(color))
      ctx.fillStyle = soft
      ctx.globalAlpha = 0.7 * (1 - u) * edge * min(1, u * 9)
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2)
    }
    ctx.fillStyle = color
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i]
      f.y += (45 + f.r * 18) * dt
      f.x += sin(t * 2 + f.r * 30) * 12 * dt
      const floor = shelves[0]?.y ?? 0
      if (f.y > floor - 4) {
        flakes.splice(i, 1)
        continue
      }
      ctx.globalAlpha = min(1, f.y / 14)
      ctx.beginPath()
      ctx.arc(f.x, f.y, f.r, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    return !reduced && (busy || shelves.some((S) => S.shake > 0) || chunks.length + clouds.length + flakes.length > 0)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (s.last === trigger) return
    s.last = trigger
    s.all = true
    wake()
  }, [trigger])

  useEffect(() => {
    if (!enabled) return
    let from = 0
    let stamp = 0
    const scroll = () => {
      const now = performance.now()
      if (!ref.current) return
      const top = ref.current.getBoundingClientRect().top
      if (now - stamp > 160) {
        from = top
        stamp = now
      } else if (abs(top - from) > 180) {
        s.all = true
        stamp = 0
        wake()
      }
    }
    window.addEventListener('scroll', scroll, { passive: true, capture: true })
    return () => {
      window.removeEventListener('scroll', scroll, true)
      clearTimeout(s.still)
      s.shelves.length = s.chunks.length = s.clouds.length = s.flakes.length = 0
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
