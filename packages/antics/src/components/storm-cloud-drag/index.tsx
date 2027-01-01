import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface StormCloudDragProps extends AnticProps {
  /** The area the cloud lives in. */
  children: ReactNode
  /** Elements inside whose top edges catch the rain (up to 12). Default `[data-rain]`. */
  selector?: string
  /** Where the cloud starts, as `[x, y]` fractions of the area. Default `[0.3, 0.2]`. */
  start?: readonly [number, number]
  /** Cloud colour. Default a storm grey that reads on dark and light pages. */
  color?: string
  /** Rain colour. Default a pale blue; go deeper on light pages. */
  rain?: string
  /** Scale of the cloud, 0.5 to 2. Default 1. */
  size?: number
  /** Called a few times a second for each matching element that is being rained on. */
  onWater?: (target: Element) => void
  className?: string
  style?: CSSProperties
}

interface Drop {
  x: number
  y: number
  vx: number
  vy: number
  /** Where it lands, and on which target (-1 for the floor of the area). */
  g: number
  gi: number
}

interface Target {
  el: Element
  l: number
  r: number
  t: number
  b: number
  wet: number
  hits: number
}

const MAX_DROPS = 110
const MAX_SPLASH = 40
const MAX_TARGETS = 12
const HX = 36 // half the cloud's grab box
const HY = 26

const blob = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  ctx.moveTo(x + r, y)
  ctx.arc(x, y, r, 0, TAU)
}

/**
 * A small storm cloud floats inside whatever you wrap. Drag it over an element
 * to rain on just that spot; click it to wring out a downpour with a flash of
 * lightning. It drizzles for a moment after you let go, then rests.
 */
export function StormCloudDrag({
  children,
  selector = '[data-rain]',
  start = [0.3, 0.2],
  color = '#8691a8',
  rain = '#8ec5ff',
  size = 1,
  onWater,
  className,
  style,
  ...schedule
}: StormCloudDragProps) {
  const enabled = useEnabled(schedule)
  const z = clamp(size, 0.5, 2)
  const hx = HX * z
  const hy = HY * z
  const hostRef = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    init: false,
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    vx: 0,
    drag: false,
    ox: 0,
    oy: 0,
    lx: 0,
    ly: 0,
    moved: 0,
    wasDown: false,
    /** This drag has travelled, so the click that ends it is not meant for what lies below. */
    hauled: false,
    over: false,
    rain: 0,
    burst: 0,
    /** Seconds since the last squeeze. */
    q: 9,
    spawn: 0,
    tick: 0,
    drops: [] as Drop[],
    pool: [] as Drop[],
    splash: [] as number[], // x, y, age triples
    targets: [] as Target[],
  }).current

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    const host = hostRef.current
    if (!host || w < hx * 2 + 8 || h < 90) return false
    const { drops, pool, splash, targets } = s
    if (!s.init) {
      s.init = true
      s.x = s.tx = w * start[0]
      s.y = s.ty = h * start[1]
      s.rain = 3.5 // a first shower so the cloud introduces itself
    }

    /* grab, drag, release; a press that does not travel is a squeeze */
    const px = pointer.x
    const py = pointer.y
    const over = Math.abs(px - s.x) < hx && Math.abs(py - s.y) < hy
    if (pointer.down && !s.wasDown && over) {
      s.drag = true
      s.ox = px - s.x
      s.oy = py - s.y
      s.lx = px
      s.ly = py
      s.moved = 0
    }
    s.wasDown = pointer.down
    if (s.drag) {
      if (pointer.down) {
        s.moved += Math.abs(px - s.lx) + Math.abs(py - s.ly)
        s.hauled = s.moved >= 6
        s.lx = px
        s.ly = py
        s.tx = px - s.ox
        s.ty = py - s.oy
        s.rain = 2.2
      } else {
        s.drag = false
        if (s.moved < 6 && !reduced) {
          s.q = 0
          s.burst = 0.9
          s.rain = Math.max(s.rain, 1.8)
        }
      }
    }
    if ((over || s.drag) !== s.over) {
      s.over = over || s.drag
      host.style.cursor = s.over ? 'grab' : ''
    }
    s.tx = clamp(s.tx, hx + 2, w - hx - 2)
    s.ty = clamp(s.ty, hy + 2, h - 56)

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    ctx.strokeStyle = ctx.fillStyle = rain

    if (reduced) {
      /* still picture: the cloud goes where it is put, with a few fixed streaks under it */
      s.x = s.tx
      s.y = s.ty
      ctx.lineWidth = 1.4
      ctx.globalAlpha = 0.8
      ctx.beginPath()
      for (let i = 0; i < 7; i++) {
        const x = s.x - 24 + i * 8
        const y = s.y + 24 + (i % 3) * 9
        ctx.moveTo(x, y)
        ctx.lineTo(x, y + 9)
        ctx.moveTo(x + 4, y + 26)
        ctx.lineTo(x + 4, y + 35)
      }
      ctx.stroke()
    } else {
      const step = dt || 0.016
      const k = Math.min(1, step * 16)
      const nx = s.x + (s.tx - s.x) * k
      s.vx = (nx - s.x) / step
      s.x = nx
      s.y += (s.ty - s.y) * k

      /* where are the things that catch rain? checked now and then, not every frame */
      if (s.tick++ % 20 === 0) {
        const c = canvas.getBoundingClientRect()
        const found = host.querySelectorAll(selector)
        targets.length = Math.min(found.length, MAX_TARGETS)
        for (let i = 0; i < targets.length; i++) {
          const r = found[i].getBoundingClientRect()
          const t = (targets[i] ??= { el: found[i], l: 0, r: 0, t: 0, b: 0, wet: 0, hits: 0 })
          t.el = found[i]
          t.l = r.left - c.left
          t.r = r.right - c.left
          t.t = r.top - c.top
          t.b = r.bottom - c.top
        }
      }

      /* new drops fall from the belly of the cloud */
      s.rain -= dt
      s.burst -= dt
      s.q += dt
      s.spawn += (s.burst > 0 ? 130 : s.rain > 0 ? 30 : 0) * dt
      while (s.spawn >= 1) {
        s.spawn--
        if (drops.length >= MAX_DROPS) continue
        const d = pool.pop() ?? { x: 0, y: 0, vx: 0, vy: 0, g: 0, gi: 0 }
        d.x = s.x + rand(-26, 28) * z
        d.y = s.y + rand(10, 16) * z
        d.vx = s.vx * 0.2
        d.vy = rand(460, 640)
        d.g = h
        d.gi = -1
        for (let i = 0; i < targets.length; i++) {
          const t = targets[i]
          // on its top edge, or down its face when the cloud has been pulled right over it
          const g = t.t > s.y + hy ? t.t : t.b > d.y + 10 ? t.b - 1 : h
          const x = d.x + (d.vx / d.vy) * (g - d.y)
          if (x > t.l && x < t.r && g < d.g) {
            d.g = g
            d.gi = i
          }
        }
        drops.push(d)
      }

      /* wet shine along the edges that were rained on, drying off */
      ctx.lineWidth = 2
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i]
        if (t.wet <= 0) continue
        t.wet -= dt * 0.4
        ctx.globalAlpha = clamp(t.wet, 0, 1) * 0.85
        ctx.beginPath()
        ctx.moveTo(t.l + 8, t.t)
        ctx.lineTo(t.r - 8, t.t)
        ctx.stroke()
      }

      ctx.lineWidth = 1.4
      ctx.globalAlpha = 0.85
      ctx.beginPath()
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]
        d.x += d.vx * dt
        d.y += d.vy * dt
        if (d.y >= d.g) {
          const t = targets[d.gi]
          if (t) {
            if (d.g === t.t) t.wet = Math.min(1.2, t.wet + 0.07)
            if (++t.hits >= 8) {
              t.hits = 0
              onWater?.(t.el)
            }
          }
          if (splash.length < MAX_SPLASH * 3) splash.push(d.x, d.g, 0)
          pool.push(d)
          drops[i] = drops[drops.length - 1]
          drops.pop()
          continue
        }
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x - d.vx * 0.018, d.y - d.vy * 0.018)
      }
      ctx.stroke()

      /* each landing throws up two tiny beads */
      for (let i = splash.length - 3; i >= 0; i -= 3) {
        const a = (splash[i + 2] += dt * 4.5)
        if (a >= 1) {
          splash.splice(i, 3)
          continue
        }
        const y = splash[i + 1] - 22 * a * (1 - a) - 1
        ctx.globalAlpha = 1 - a
        ctx.beginPath()
        blob(ctx, splash[i] - 6 * a, y, 1.1)
        blob(ctx, splash[i] + 6 * a, y, 1.1)
        ctx.fill()
      }
    }

    /* lightning under a squeezed cloud: two quick flickers */
    const flash = s.q < 0.09 || (s.q > 0.16 && s.q < 0.22)
    ctx.globalAlpha = 1
    if (flash) {
      ctx.strokeStyle = '#fff3b0'
      ctx.lineWidth = 2
      ctx.lineJoin = 'round'
      ctx.shadowColor = '#ffe066'
      ctx.shadowBlur = 10
      ctx.beginPath()
      ctx.moveTo(s.x + 3, s.y + 14)
      ctx.lineTo(s.x - 6, s.y + 34)
      ctx.lineTo(s.x + 4, s.y + 37)
      ctx.lineTo(s.x - 5, s.y + 60)
      ctx.stroke()
      ctx.shadowBlur = 0
    }

    /* the cloud, squashed and wobbling when wrung */
    const wob = s.q < 1 ? Math.exp(-s.q * 5) * Math.cos(s.q * 20) : 0
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.scale(z * (1 + wob * 0.16), z * (1 - wob * 0.2))
    ctx.fillStyle = flash ? '#eef3ff' : color
    ctx.beginPath()
    blob(ctx, -21, 9, 9)
    blob(ctx, 23, 9, 9)
    ctx.rect(-21, 0, 44, 18)
    blob(ctx, -12, -2, 13)
    blob(ctx, 5, -8, 16)
    blob(ctx, 20, 1, 11)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.2)'
    ctx.beginPath()
    blob(ctx, 2, -12, 10)
    blob(ctx, -14, -5, 8)
    ctx.fill()
    ctx.fillStyle = 'rgba(8,12,28,.25)'
    ctx.beginPath()
    ctx.ellipse(1, 13, 27, 5, 0, 0, TAU)
    ctx.fill()
    ctx.restore()

    if (reduced) return false
    let wet = false
    for (let i = 0; i < targets.length; i++) wet ||= targets[i].wet > 0
    return s.drag || wet || s.rain > 0 || s.burst > 0 || s.q < 1 || drops.length > 0 || splash.length > 0 || Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) > 0.3
  }

  const { ref } = useAnticCanvas(draw, enabled)

  // Stop a drag from selecting text or scrolling the page, but only when the
  // press lands on the cloud and not on a control underneath it.
  useEffect(() => {
    const host = hostRef.current
    if (!enabled || !host) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const c = ref.current
      const p = 'touches' in e ? e.touches[0] : e
      const el = e.target
      if (!c || !p || !s.init) return
      if (el instanceof Element && el.closest('a,button,input,select,textarea,label,[tabindex]')) return
      const r = c.getBoundingClientRect()
      if (Math.abs(p.clientX - r.left - s.x) < hx && Math.abs(p.clientY - r.top - s.y) < hy) e.preventDefault()
    }
    const press = () => {
      s.hauled = false
    }
    const click = (e: MouseEvent) => {
      // dropping the cloud on a button must not press it
      if (s.hauled && e.detail) {
        e.preventDefault()
        e.stopPropagation()
      }
      s.hauled = false
    }
    window.addEventListener('pointerdown', press)
    window.addEventListener('click', click, true)
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('pointerdown', press)
      window.removeEventListener('click', click, true)
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
      host.style.cursor = ''
      s.over = false
    }
  }, [enabled, z])

  return (
    <AnticHost canvasRef={ref} hostRef={hostRef} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
