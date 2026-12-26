import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface AnniversaryCakeSliceShareProps extends AnticProps {
  /** Anything with the guests in it. The cake is served underneath. */
  children: ReactNode
  /** CSS selector for the avatars that can eat. Default `"[data-guest]"`. */
  guest?: string
  /** Number of slices. Default 8. */
  slices?: number
  /** Width of the cake in px. Default 190. */
  size?: number
  /** Frosting colour. Default `"#ff8fb8"`. */
  frosting?: string
  /** Sponge colour. Default `"#f7cf8b"`. */
  sponge?: string
  /** Colour of the filling and the piped cream. Default `"#fff6ec"`. */
  cream?: string
  /** Colour of the cherries. Default `"#d7263d"`. */
  cherry?: string
  /** Called when a guest has finished a slice, with the avatar element. */
  onEat?: (guest: Element) => void
  className?: string
  style?: CSSProperties
}

interface Slice {
  /** In the cake, in the hand, sliding back, or being eaten. */
  is: 'in' | 'held' | 'back' | 'fly' | 'eat' | 'gone'
  x: number
  y: number
  u: number
  to: Element | null
}
interface Crumb {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  age: number
  c: number
}

const M = 60 // canvas margin
const { abs, cos, hypot, max, min, PI, sin } = Math

/**
 * A frosted cake, ready cut. Pull out a slice and drop it on a teammate's
 * avatar: it is gone in two bites. When the plate is empty a new cake lands.
 */
export function AnniversaryCakeSliceShare({
  children,
  guest = '[data-guest]',
  slices = 8,
  size = 190,
  frosting = '#ff8fb8',
  sponge = '#f7cf8b',
  cream = '#fff6ec',
  cherry = '#d7263d',
  onEat,
  className,
  style,
  ...schedule
}: AnniversaryCakeSliceShareProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    list: [] as Slice[],
    held: -1,
    moved: 0,
    drop: 1, // the cake coming down, 0 to 1
    vdrop: 0,
    empty: 0,
    next: 0,
    crumbs: [] as Crumb[],
  }).current
  const n = clamp(Math.round(slices), 3, 12)
  const step = (PI * 2) / n
  const start = -PI / 2

  const guests = () => find(host.current, guest)
  const serve = () => {
    s.list = Array.from({ length: n }, () => ({ is: 'in', x: 0, y: 0, u: 0, to: null }) as Slice)
    s.held = -1
    s.empty = 0
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    if (s.list.length !== n) serve()
    const R = size / 2
    const cx = w / 2
    const cy = h - M - R * 0.5
    const tall = R * 0.62
    // a slice is held by its middle, so its tip is offset from there
    const tip = (i: number, x: number, y: number): [number, number] => {
      const a = start + (i + 0.5) * step
      return [x - cos(a) * R * 0.6, y - sin(a) * R * 0.3 + tall / 2]
    }
    const mid = (i: number): [number, number] => {
      const a = start + (i + 0.5) * step
      return [cx + cos(a) * R * 0.6, cy + sin(a) * R * 0.3 - tall / 2]
    }
    const c = canvas.getBoundingClientRect()
    const centre = (e: Element) => {
      const r = e.getBoundingClientRect()
      return { x: r.left - c.left + r.width / 2, y: r.top - c.top + r.height / 2, r: r.width / 2 }
    }

    /* the slice in hand */
    let over: Element | null = null
    if (s.held >= 0) {
      const p = s.list[s.held]
      const k = reduced ? 1 : min(1, dt * 26)
      s.moved += hypot(pointer.x - p.x, pointer.y - p.y) * k
      p.x += (pointer.x - p.x) * k
      p.y += (pointer.y - p.y) * k
      for (const g of guests()) {
        const q = centre(g)
        if (hypot(q.x - pointer.x, q.y - pointer.y) < q.r + 26) over = g
      }
      if (!pointer.down) {
        // a click sends it to the next guest by itself
        if (s.moved < 8 && !over) send(p)
        else {
          p.to = over
          p.is = over ? 'eat' : 'back'
          p.u = 0
        }
        s.held = -1
      }
    }

    /* slices on their way, and being eaten. They are drawn first, so a bite only cuts the slice */
    let busy = s.held >= 0
    s.list.forEach((p, i) => {
      if (p.is === 'eat' || p.is === 'fly' || p.is === 'back') {
        busy = true
        const before = p.u
        const [hx, hy] = mid(i)
        p.u = reduced ? 1 : min(1, p.u + dt / (p.is === 'eat' ? 0.95 : 0.4))
        if (p.is === 'back') {
          const k = min(1, dt * 14)
          p.x += (hx - p.x) * k
          p.y += (hy - p.y) * k
          if (hypot(hx - p.x, hy - p.y) < 1.5 || reduced) p.is = 'in'
        } else if (p.to) {
          const q = centre(p.to)
          if (p.is === 'fly') {
            p.x = hx + (q.x - hx) * p.u
            p.y = hy + (q.y - hy) * p.u - sin(p.u * PI) * 50
            if (p.u === 1) {
              p.is = 'eat'
              p.u = 0
            }
            return
          }
          const k = min(1, dt * 16)
          p.x += (q.x - p.x) * k
          p.y += (q.y - p.y) * k
          const f = 0.95 - 0.12 * min(1, p.u * 4)
          const [tx, ty] = tip(i, 0, 0)
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.scale(f, f)
          wedge(ctx, i, tx, ty, R, tall, true, true)
          ctx.globalCompositeOperation = 'destination-out'
          const bite = (x: number, y: number, r: number) => {
            ctx.beginPath()
            for (let b = 0; b < 4; b++) {
              const a = b * 1.6
              ctx.moveTo(x, y)
              ctx.arc(x + cos(a) * r * 0.55, y + sin(a) * r * 0.55, r * 0.62, 0, 7)
            }
            ctx.fill()
          }
          if (p.u > 0.3) bite(R * 0.3, -R * 0.12, R * 0.42)
          if (p.u > 0.72) bite(-R * 0.1, R * 0.05, R * 1.3)
          ctx.restore()
          for (const at of [0.3, 0.72])
            if (before < at && p.u >= at) {
              if (!reduced) {
                p.to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16,.88)' }, { transform: 'scale(.94,1.1)' }, { transform: 'scale(1)' }], 280)
                for (let b = 0; b < 14; b++) if (s.crumbs.length < 90) s.crumbs.push({ x: p.x + rand(-14, 14), y: p.y + rand(-10, 10), vx: rand(-150, 150), vy: rand(-210, 0), r: rand(1.5, 4), age: 0, c: b % 3 })
              }
            }
          if (p.u === 1) {
            p.is = 'gone'
            onEat?.(p.to)
          }
        }
      }
    })

    /* plate and cake */
    const gone = s.list.every((p) => p.is === 'gone')
    if (gone) {
      busy = true
      s.empty += dt
      if (s.empty > 0.9 || reduced) {
        serve()
        s.drop = reduced ? 1 : 0
        s.vdrop = 0
      }
    }
    let lift = 0
    if (s.drop < 1 || s.vdrop) {
      busy = true
      s.vdrop += dt * 9
      s.drop += s.vdrop * dt
      if (s.drop >= 1) {
        s.vdrop = s.vdrop > 0.9 ? -s.vdrop * 0.32 : 0
        s.drop = 1
      }
      lift = (1 - s.drop) * 260
    }
    plate(ctx, cx, cy, R)
    const cake = () => {
      for (let q = 0; q < n; q++) {
        // back to front
        const i = q % 2 ? n - 1 - (q >> 1) : q >> 1
        const p = s.list[i]
        if (p.is !== 'in') continue
        const open = (j: number) => s.list[(j + n) % n].is !== 'in'
        wedge(ctx, i, cx, cy - lift, R, tall, open(i - 1), open(i + 1))
      }
    }
    cake()

    for (let i = s.crumbs.length - 1; i >= 0; i--) {
      const p = s.crumbs[i]
      p.age += dt * 1.6
      if (p.age > 1) {
        s.crumbs.splice(i, 1)
        continue
      }
      p.vy += 800 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = 1 - p.age
      ctx.fillStyle = [sponge, frosting, cream][p.c]
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, 7)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    s.list.forEach((p, i) => {
      if (p.is !== 'held' && p.is !== 'fly' && p.is !== 'back') return
      if (over) {
        const q = centre(over)
        ctx.strokeStyle = frosting
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(q.x, q.y, q.r + 6, 0, 7)
        ctx.stroke()
      }
      const [tx, ty] = tip(i, 0, 0)
      ctx.save()
      ctx.translate(p.x, p.y)
      if (p.is === 'held') ctx.scale(1.08, 1.08)
      ctx.shadowColor = 'rgba(0,0,0,.4)'
      ctx.shadowBlur = 14
      ctx.shadowOffsetY = 10
      wedge(ctx, i, tx, ty, R, tall, true, true)
      ctx.restore()
    })
    return reduced ? s.list.some((p) => p.is === 'eat' || p.is === 'fly' || p.is === 'back') || gone : busy || s.crumbs.length > 0
  }

  /** One slice with its tip at (x, y): the two cut sides, the frosted wall, then the top. */
  const wedge = (ctx: CanvasRenderingContext2D, i: number, x: number, y: number, R: number, H: number, cutA: boolean, cutB: boolean) => {
    const a = start + i * step
    const b = a + step
    const at = (q: number, up: number, k = 1): [number, number] => [x + cos(q) * R * k, y + sin(q) * R * 0.5 * k - up]
    const side = (q: number, dark: number) => {
      const layer = (lo: number, hi: number, fill: string) => {
        ctx.fillStyle = fill
        ctx.beginPath()
        ctx.moveTo(x, y - lo * H)
        ctx.lineTo(...at(q, lo * H))
        ctx.lineTo(...at(q, hi * H))
        ctx.lineTo(x, y - hi * H)
        ctx.fill()
      }
      layer(0, 1, sponge)
      layer(0.4, 0.52, cream)
      layer(0.52, 0.58, cherry)
      layer(0.9, 1, frosting)
      layer(0, 1, `rgba(70,25,20,${dark})`)
    }
    if (cutA && cos(a) < 0) side(a, 0.2)
    if (cutB && cos(b) > 0) side(b, 0.08)
    // frosted wall, only where it faces us
    const f0 = max(a, 0)
    const f1 = min(b, PI)
    if (f1 > f0) {
      const wall = (lo: number, hi: number, fill: string | CanvasGradient) => {
        ctx.fillStyle = fill
        ctx.beginPath()
        ctx.ellipse(x, y - lo * H, R, R * 0.5, 0, f0, f1)
        ctx.ellipse(x, y - hi * H, R, R * 0.5, 0, f1, f0, true)
        ctx.fill()
      }
      wall(0, 1, frosting)
      // one light for the whole cake, so the wall stays round
      const shade = ctx.createLinearGradient(x - R, 0, x + R, 0)
      shade.addColorStop(0, 'rgba(90,0,60,.4)')
      shade.addColorStop(0.3, 'rgba(90,0,60,.08)')
      shade.addColorStop(1, 'rgba(90,0,60,.45)')
      wall(0, 1, shade)
      ctx.fillStyle = cream
      for (let q = Math.ceil(f0 / 0.16) * 0.16; q <= f1 + 0.001; q += 0.16) {
        ctx.beginPath()
        ctx.arc(...at(q, 1), R * 0.055, 0, 7)
        ctx.fill()
      }
    }
    const top = (k: number, fill: string) => {
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.moveTo(x, y - H)
      ctx.ellipse(x, y - H, R * k, R * 0.5 * k, 0, a, b)
      ctx.closePath()
      ctx.fill()
    }
    top(1, frosting)
    top(1, 'rgba(255,255,255,.22)')
    top(0.8, 'rgba(255,255,255,.14)')
    // piped cream along the rim and a cherry in the middle
    ctx.fillStyle = cream
    for (let q = 0; q < 3; q++) {
      const [px, py] = at(a + (q + 0.5) * (step / 3), H, 0.91)
      ctx.beginPath()
      ctx.ellipse(px, py - 2, R * 0.07, R * 0.055, 0, 0, 7)
      ctx.fill()
    }
    const [mx, my] = at((a + b) / 2, H, 0.62)
    const r = R * 0.085
    ctx.beginPath()
    ctx.ellipse(mx, my, r * 1.5, r * 0.85, 0, 0, 7)
    ctx.fill()
    ctx.fillStyle = cherry
    ctx.beginPath()
    ctx.arc(mx, my - r * 0.8, r, 0, 7)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.75)'
    ctx.beginPath()
    ctx.arc(mx - r * 0.35, my - r * 1.15, r * 0.28, 0, 7)
    ctx.fill()
  }

  const plate = (ctx: CanvasRenderingContext2D, x: number, y: number, R: number) => {
    for (const [k, dy, fill] of [[1.26, 7, 'rgba(0,0,0,.35)'], [1.24, 3, '#b9c3d6'], [1.24, 0, '#f3f6fb'], [1.08, 0, '#d8dfeb'], [1.05, 1, '#e8edf5']] as const) {
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.ellipse(x, y + dy, R * k, R * 0.5 * k, 0, 0, 7)
      ctx.fill()
    }
  }

  const send = (p: Slice) => {
    const g = guests()
    p.is = g.length ? 'fly' : 'back'
    p.to = g[s.next++ % g.length] ?? null
    p.u = 0
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(() => {
    s.list.length = 0
    wake()
  }, [enabled, n])

  const H = size * 0.31
  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={M} className={className} style={{ paddingBottom: size * 0.5 + H + 22, ...style }}>
      {children}
      {enabled && (
        <button
          type="button"
          aria-label="Serve a slice of cake"
          onPointerDown={(e) => {
            if (e.button || s.drop < 1) return
            const r = ref.current!.getBoundingClientRect()
            const x = e.clientX - r.left
            const y = e.clientY - r.top
            // the slice under the pointer, or the nearest one left
            const q = Math.atan2((y - (r.height - M - size * 0.25 - H)) * 2, x - r.width / 2)
            let best = 9
            s.list.forEach((p, i) => {
              const a = start + (i + 0.5) * step - q
              const d = abs(Math.atan2(sin(a), cos(a)))
              if (p.is === 'in' && d < best) {
                best = d
                s.held = i
              }
            })
            const p = s.list[s.held]
            if (!p) return
            const a = start + (s.held + 0.5) * step
            p.is = 'held'
            p.x = r.width / 2 + cos(a) * size * 0.3
            p.y = r.height - M - size * 0.25 + sin(a) * size * 0.15 - H / 2
            s.moved = hypot(p.x - x, p.y - y) * -1
            wake()
          }}
          onClick={(e) => {
            const p = !e.detail && s.list.find((p) => p.is === 'in')
            if (!p) return
            send(p)
            wake()
          }}
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 0,
            width: size,
            height: size * 0.5 + H,
            marginLeft: -size / 2,
            padding: 0,
            border: 0,
            borderRadius: size * 0.2,
            background: 'none',
            cursor: 'grab',
            touchAction: 'none',
          }}
        />
      )}
    </AnticHost>
  )
}

/** A selector that is empty or half typed must not throw. */
function find(el: Element | null, selector: string): Element[] {
  try {
    return [...(el?.querySelectorAll(selector) ?? [])]
  } catch {
    return []
  }
}
