import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface MarigoldToranNavbarProps extends AnticProps {
  /** The bar the garland hangs from. */
  children: ReactNode
  /** Flower colours, used in turn. */
  colors?: string[]
  /** Colour of the mango leaves. Default `"#2f9e4f"`. */
  leafColor?: string
  /** Flower radius in px. Default 9. */
  flowerSize?: number
  /** How far each loop hangs down, in px. Default 40. */
  sag?: number
  /** Width of one loop in px. Default 130. */
  loopWidth?: number
  /** Seconds before a plucked flower grows back. Default 4. */
  regrow?: number
  /** Which elements on the page dropped flowers land on and roll along, as a CSS selector. */
  landOn?: string
  /** How far below the bar flowers can fall, in px. Default 260. */
  drop?: number
  className?: string
  style?: CSSProperties
}

/** A bead on a string. `grow` is 0 just after its flower was plucked, 1 when full. */
interface Bead {
  x: number
  y: number
  ox: number
  oy: number
  pin: boolean
  grow: number
  /** Index of the bead above and the distance to it, -1 for none. */
  up: number
  len: number
  /** 0 string only, 1 flower, 2 leaf. */
  kind: number
  hue: number
}
interface Loose {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  hue: number
  rest: number
}

const SIDE = 48
const MAX = 24
const COLORS = ['#ff9d1c', '#ffcf33', '#ff7a1a']

/**
 * A garland of marigolds and mango leaves hangs under a bar. Run the cursor
 * through it and it swings like beads on a string; press a flower to pluck it,
 * and drop or throw it so it rolls along whatever is below. It grows back.
 */
export function MarigoldToranNavbar({
  children,
  colors = COLORS,
  leafColor = '#2f9e4f',
  flowerSize = 9,
  sag = 40,
  loopWidth = 130,
  regrow = 4,
  landOn = '[data-land]',
  drop = 260,
  className,
  style,
  ...schedule
}: MarigoldToranNavbarProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    key: '',
    beads: [] as Bead[],
    loose: [] as Loose[],
    held: null as Loose | null,
    px: -1e4,
    py: -1e4,
    scroll: 0,
    sprites: new Map<string, HTMLCanvasElement>(),
  }).current
  const R = flowerSize
  const hues = colors.length ? colors : COLORS

  /** A marigold: rings of ruffled petals, each ring a little lighter. */
  const sprite = (c: string) => {
    const key = c + R
    let k = s.sprites.get(key)
    if (k) return k
    if (s.sprites.size > 12) s.sprites.clear()
    k = document.createElement('canvas')
    const S = R * 1.25
    k.width = k.height = S * 6
    const g = k.getContext('2d')!
    g.scale(3, 3)
    g.translate(S, S)
    for (const [ring, n, size, shade] of [[0.82, 13, 0.32, 0.26], [0.58, 11, 0.3, 0.12], [0.34, 8, 0.27, 0], [0.1, 5, 0.2, -0.16]] as const) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + ring * 9
        const x = Math.cos(a) * ring * R
        const y = Math.sin(a) * ring * R
        g.beginPath()
        g.arc(x, y, size * R, 0, TAU)
        g.fillStyle = c
        g.fill()
        g.fillStyle = shade < 0 ? `rgba(255,255,255,${-shade})` : `rgba(120,30,0,${shade})`
        g.fill()
        g.strokeStyle = 'rgba(130,40,0,.28)'
        g.lineWidth = R * 0.05
        g.stroke()
      }
    }
    s.sprites.set(key, k)
    return k
  }

  const build = (bw: number, top: number) => {
    const beads: Bead[] = (s.beads = [])
    const add = (x: number, y: number, up: number, kind: number, pin = false) => {
      const o = beads[up]
      beads.push({ x, y, ox: x, oy: y, pin, grow: 1, up, len: o ? Math.hypot(x - o.x, y - o.y) : 0, kind, hue: beads.length })
      return beads.length - 1
    }
    const loops = clamp(Math.round(bw / loopWidth), 1, 8)
    const W = bw / loops
    const n = clamp(Math.round(Math.hypot(W, sag * 1.6) / (R * 1.95)), 5, 16)
    for (let i = 0; i <= loops; i++) {
      const x = SIDE + i * W
      let last = add(clamp(x, SIDE + R, SIDE + bw - R), top + 3, -1, 1, true)
      // a tassel of flowers ending in a leaf hangs where two loops meet
      const root = last
      for (let k = 1; k < 5; k++) last = add(beads[root].x, top + 3 + k * R * 1.75, last, k < 4 ? 1 : 2)
      if (i === loops) break
      last = root
      for (let k = 1; k <= n; k++) {
        const u = k / n
        // the end bead is pinned where the next loop starts
        last = add(clamp(x + u * W, SIDE + R, SIDE + bw - R), top + 3 + sag * 4 * u * (1 - u), last, 1, k === n)
        if (k < n && k % 2 === 0) add(beads[last].x, beads[last].y + R * 1.5, last, 2)
      }
    }
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced, readColor }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    const bw = w - SIDE * 2
    const top = h - drop
    const key = [Math.round(bw), Math.round(top), sag, loopWidth, R].join()
    if (key !== s.key) {
      s.key = key
      build(bw, top)
    }
    const { beads, loose } = s
    ctx.clearRect(0, 0, w, h)

    const dx = pointer.x - s.px
    const dy = pointer.y - s.py
    const sweep = s.px > -5e3 && !s.held && (dx || dy)
    let busy = 0
    if (!reduced) {
      const drag = Math.exp(-dt * 2.6)
      for (const b of beads) {
        if (b.grow < 1) b.grow = Math.min(1, b.grow + dt / (b.grow < 0 ? regrow : 0.5))
        if (b.pin) continue
        let vx = (b.x - b.ox) * drag + s.scroll * dt * rand(0.3, 0.5)
        let vy = (b.y - b.oy) * drag
        if (sweep) {
          // strummed: anywhere along the pointer's path, not only where it ended up
          const u = clamp(((b.x - s.px) * dx + (b.y - s.py) * dy) / (dx * dx + dy * dy), 0, 1)
          if (Math.hypot(b.x - s.px - dx * u, b.y - s.py - dy * u) < R + 7) {
            vx += clamp(pointer.vx, -1400, 1400) * dt * 0.28
            vy += clamp(pointer.vy, -900, 900) * dt * 0.2
          }
        }
        b.ox = b.x
        b.oy = b.y
        b.x += clamp(vx, -14, 14)
        b.y += clamp(vy, -14, 14) + 1500 * dt * dt
      }
      for (let it = 0; it < 12; it++) {
        for (const b of beads) {
          const a = beads[b.up]
          if (!a) continue
          const ex = b.x - a.x
          const ey = b.y - a.y
          const d = Math.hypot(ex, ey) || 1
          const k = (d - b.len) / d / (a.pin || b.pin ? 1 : b.kind === 2 ? 1.1 : 2)
          if (!a.pin) {
            const m = b.kind === 2 ? k * 0.1 : k
            a.x += ex * m
            a.y += ey * m
          }
          if (!b.pin) {
            b.x -= ex * k
            b.y -= ey * k
          }
        }
      }
      for (const b of beads) if (!b.pin) busy = Math.max(busy, Math.abs(b.x - b.ox) + Math.abs(b.y - b.oy), b.grow < 1 ? 1 : 0)
      s.scroll *= 0.8
    }
    s.px = pointer.x
    s.py = pointer.y

    /* string, then leaves, then flowers */
    ctx.strokeStyle = '#d8c48a'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    for (const b of beads) {
      const a = beads[b.up]
      if (!a) continue
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
    }
    ctx.stroke()
    for (const b of beads) {
      if (b.kind !== 2) continue
      const a = beads[b.up]
      const L = R * 2.5
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(Math.atan2(a.x - b.x, b.y - a.y))
      ctx.beginPath()
      ctx.moveTo(0, -R * 0.7)
      ctx.bezierCurveTo(R * 0.85, 0, R * 0.7, L * 0.55, 0, L)
      ctx.bezierCurveTo(-R * 0.7, L * 0.55, -R * 0.85, 0, 0, -R * 0.7)
      ctx.fillStyle = leafColor
      ctx.fill()
      ctx.save()
      ctx.clip()
      ctx.fillStyle = 'rgba(0,30,10,.25)'
      ctx.fillRect(0, -R, R, L + R)
      ctx.restore()
      ctx.strokeStyle = 'rgba(230,255,200,.5)'
      ctx.lineWidth = 0.9
      ctx.beginPath()
      ctx.moveTo(0, -R * 0.4)
      ctx.lineTo(0, L * 0.85)
      ctx.stroke()
      ctx.restore()
    }
    const flower = (x: number, y: number, a: number, k: number, hue: number) => {
      if (k <= 0) return
      const S = R * 1.25 * k
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(a)
      ctx.drawImage(sprite(readColor(hues[hue % hues.length])), -S, -S, S * 2, S * 2)
      ctx.restore()
    }
    for (const b of beads) if (b.kind === 1) flower(b.x, b.y, b.hue, b.grow, b.hue)

    /* plucked flowers */
    if (s.held) {
      const f = s.held
      f.a += (pointer.x - f.x) * 0.03
      f.x = pointer.x
      f.y = pointer.y
      if (!pointer.down) {
        s.held = null
        f.vx = clamp(pointer.vx, -900, 900)
        f.vy = clamp(pointer.vy, -700, 700)
      }
    }
    const lands: [number, number, number][] = []
    if (loose.length && landOn) {
      const c = canvas.getBoundingClientRect()
      for (const el of document.querySelectorAll(landOn)) {
        const r = el.getBoundingClientRect()
        lands.push([r.left - c.left, r.right - c.left, r.top - c.top])
      }
    }
    for (let i = loose.length - 1; i >= 0; i--) {
      const f = loose[i]
      if (f !== s.held) {
        const y0 = f.y
        f.vy += 1300 * dt
        if (reduced) f.vy = f.vx = 0
        f.x += f.vx * dt
        f.y += f.vy * dt
        let on = false
        for (const [a, b, y] of lands) {
          if (f.x > a && f.x < b && f.vy >= 0 && y0 + R <= y + 2 && f.y + R >= y) {
            f.y = y - R
            f.vy = f.vy > 90 ? f.vy * -0.42 : 0
            on = true
          }
        }
        if (on) {
          f.a += (f.vx / R) * dt
          f.vx *= Math.exp(-dt * 1.1)
          if (Math.abs(f.vx) < 5) f.vx = 0
        } else f.a += f.vx * dt * 0.04
        for (const o of loose) {
          // they are solid to each other
          const gap = f.x - o.x
          if (o !== f && o !== s.held && Math.abs(gap) < R * 1.8 && Math.abs(f.y - o.y) < R) {
            const push = (R * 1.8 - Math.abs(gap)) * 0.25 * (Math.sign(gap) || 1)
            f.x += push
            o.x -= push
          }
        }
        if (on || reduced) f.rest += dt
      }
      // withers after a while, or burns out before the canvas edge
      const k = Math.min(1, (7 - f.rest) * 2, (h - f.y) / 40, (f.x + 4) / 20, (w + 4 - f.x) / 20)
      if (k <= 0) loose.splice(i, 1)
      else flower(f.x, f.y, f.a, f === s.held ? 1.15 : k, f.hue)
    }
    return !reduced && (busy > 0.03 || loose.length > 0)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const down = (e: PointerEvent) => {
      if (isCovered(e, ref.current)) return
      if (e.button || s.loose.length >= MAX) return
      const c = ref.current!.getBoundingClientRect()
      const x = e.clientX - c.left
      const y = e.clientY - c.top
      const near = (o: { x: number; y: number }) => Math.hypot(o.x - x, o.y - y) < flowerSize + 5
      let f = s.loose.find(near)
      const b = f ? undefined : s.beads.find((o) => o.kind === 1 && o.grow === 1 && near(o))
      if (b) {
        b.grow = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : -1
        b.oy = b.y - 6 // the string springs back
        s.loose.push((f = { x, y, vx: 0, vy: 0, a: b.hue, hue: b.hue, rest: 0 }))
      }
      if (f) {
        f.rest = 0
        s.held = f
      }
    }
    const stop = (e: Event) => {
      if (isCovered(e, ref.current)) return
      if (s.held && e.cancelable) e.preventDefault()
    }
    let last = scrollY
    const scroll = (e: Event) => {
      const y = e.target instanceof Element ? e.target.scrollTop : scrollY
      s.scroll = clamp(s.scroll + (y - last) * 3, -80, 80)
      last = y
      wake()
    }
    window.addEventListener('pointerdown', down)
    window.addEventListener('mousedown', stop)
    window.addEventListener('touchstart', stop, { passive: false })
    window.addEventListener('scroll', scroll, { passive: true, capture: true })
    return () => {
      s.held = null
      s.loose = []
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('mousedown', stop)
      window.removeEventListener('touchstart', stop)
      window.removeEventListener('scroll', scroll, true)
    }
  }, [enabled, flowerSize])

  return (
    <AnticHost canvasRef={ref} bleed={[0, SIDE, drop, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
