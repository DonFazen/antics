import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface HoopLink {
  label: string
  href: string
}

export interface ZeroHoop404Props extends AnticProps {
  /** Your "page not found" message, shown under the digits. */
  children?: ReactNode
  /** Links, one ball each. They are real links: a click works without throwing. */
  links?: HoopLink[]
  /** Called when a ball goes through. Return `false` to stop it from opening the link. */
  onScore?: (link: HoopLink) => boolean | void
  /** Height of the digits in px. Default 170. */
  size?: number
  /** Colour of the fours. Default `"#e8ecf3"`. */
  color?: string
  /** Hoop colour. Default `"#ff5a36"`. */
  hoopColor?: string
  /** Ball colour. Default `"#f08a2c"`. */
  ballColor?: string
  /** Net colour. Default `"#ffffff"`. */
  netColor?: string
  className?: string
  style?: CSSProperties
}

const LINKS: HoopLink[] = [
  { label: 'Home', href: '/' },
  { label: 'Search', href: '/search' },
  { label: 'Help', href: '/help' },
]
const R = 25
const B = 24
const FLY = 0.55 // seconds from hand to hoop

interface Ball {
  x: number
  y: number
  /** Depth: 0 in your hand, 1 at the hoop. */
  z: number
  spin: number
  mode: 'home' | 'held' | 'fly' | 'in' | 'drop'
  t: number
  /** Flight: start and target. */
  sx: number
  sy: number
  tx: number
  ty: number
  vx: number
  vy: number
  back: boolean
}

/**
 * The zero in 404 is a hoop with a net. Each link is a ball: flick one
 * through the zero and it opens, or just click it like any other link.
 */
export function ZeroHoop404({
  children,
  links = LINKS,
  onScore,
  size = 170,
  color = '#e8ecf3',
  hoopColor = '#ff5a36',
  ballColor = '#f08a2c',
  netColor = '#ffffff',
  className,
  style,
  ...schedule
}: ZeroHoop404Props) {
  const enabled = useEnabled(schedule)
  const row = useRef<HTMLElement | null>(null)
  const s = useRef({ balls: [] as Ball[], net: 0, vnet: 0, shake: 0, held: -1, let: -1, dragged: false }).current

  const open = (i: number) => {
    if (!links[i] || onScore?.(links[i]) === false) return
    s.dragged = false
    row.current?.querySelectorAll('a')[i]?.click()
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    const box = canvas.getBoundingClientRect()
    const k = Math.min(size, (w - 2 * B) * 0.45)
    const cx = w / 2
    const cy = B + k * 0.5
    const rx = k * 0.27
    const ry = k * 0.36
    const rim = k * 0.12
    const slots = row.current?.querySelectorAll('i') ?? []
    let busy = false

    links.forEach((_, i) => {
      const slot = slots[i]?.getBoundingClientRect()
      if (!slot) return
      const hx = slot.left - box.left + R
      const hy = slot.top - box.top + R
      const b = (s.balls[i] ??= { x: hx, y: hy, z: 0, spin: 0, mode: 'home', t: 0, sx: 0, sy: 0, tx: 0, ty: 0, vx: 0, vy: 0, back: false })
      if (s.held === i || s.let === i) b.mode = 'held' // a quick flick can end before the first frame
      if (b.mode === 'home') {
        const e = reduced ? 1 : 1 - Math.exp(-dt * 13)
        b.x = lerp(b.x, hx, e)
        b.y = lerp(b.y, hy, e)
        b.z = lerp(b.z, 0, e)
        b.back = false
        if (Math.abs(b.x - hx) + Math.abs(b.y - hy) > 0.3) busy = true
      } else busy = true
      if (b.mode === 'held') {
        const px = b.x
        b.x = lerp(b.x, pointer.x, Math.min(1, dt * 30))
        b.y = lerp(b.y, pointer.y, Math.min(1, dt * 30))
        b.spin += (b.x - px) * 0.03
        if (s.let === i) {
          s.let = -1
          b.mode = 'home'
          const inHole = Math.hypot((b.x - cx) / rx, (b.y - cy) / ry) < 1
          if (inHole || pointer.vy < -130) {
            // where the flick is heading, pulled in a little when it is nearly right
            let tx = b.x + (pointer.vx / Math.max(300, -pointer.vy)) * Math.max(0, b.y - cy)
            let ty = cy + clamp((pointer.vy + 900) * 0.06, -60, 60)
            if (inHole || Math.hypot(tx - cx, ty - cy) < rx + 62) {
              tx = lerp(tx, cx, 0.82)
              ty = lerp(ty, cy, 0.9)
            }
            if (reduced) {
              if (Math.hypot((tx - cx) / rx, (ty - cy) / ry) < 0.72) open(i)
            } else Object.assign(b, { mode: 'fly', t: 0, sx: b.x, sy: b.y, tx, ty: ty - 4 })
          }
        }
      } else if (b.mode === 'fly') {
        b.t += dt / FLY
        b.z = Math.min(1, b.t)
        b.x = lerp(b.sx, b.tx, b.z)
        b.y = lerp(b.sy, b.ty, b.z) - Math.sin(b.z * Math.PI) * 60 * (1 - b.z * 0.4)
        b.spin -= dt * 9
        if (b.t >= 1) {
          const dx = b.tx - cx
          const dy = b.ty - cy
          const off = Math.hypot(dx / rx, dy / ry)
          b.t = 0
          b.vx = dx * 0.5
          b.vy = 120
          if (off < 0.72) {
            b.mode = 'in'
            b.back = true
            s.vnet = 9
            s.shake = 0.6
          } else {
            b.mode = 'drop'
            b.back = off > 1.5
            if (!b.back) {
              // clang: off the rim and back at you
              b.vx = (dx / rx) * 190
              b.vy = -260
              s.shake = 1
            }
          }
        }
      } else if (b.mode === 'in' || b.mode === 'drop') {
        b.t += dt
        b.vy += (b.mode === 'in' && b.t < 0.32 ? 500 : 1500) * dt
        if (b.mode === 'in') b.vx += (cx - b.x) * 60 * dt - b.vx * 7 * dt
        else if (!b.back) b.z = Math.max(0, b.z - dt * 1.6)
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.spin += b.vx * dt * 0.03
        if (b.y > h + R || b.t > 1.4) {
          const won = b.mode === 'in'
          Object.assign(b, { mode: 'home', x: hx, y: h + R * 2, z: 0, back: false })
          if (won) open(i)
        }
      }
    })
    if (s.balls.length > links.length) s.balls.length = links.length
    s.vnet += (-s.net * 160 - s.vnet * 7) * dt
    s.net += s.vnet * dt
    s.shake *= Math.exp(-dt * 6)
    if (Math.abs(s.net) + Math.abs(s.vnet) * 0.1 > 0.01 || s.shake > 0.01) busy = true

    ctx.clearRect(0, 0, w, h)
    const ball = (b: Ball) => {
      const r = R * (1 - b.z * 0.36) * (b.mode === 'held' ? 1.12 : 1)
      if (!b.back) {
        ctx.shadowColor = 'rgba(0,0,0,.4)'
        ctx.shadowBlur = 10
        ctx.shadowOffsetY = 5
      }
      basketball(ctx, b.x, b.y, r, b.spin, ballColor)
    }
    const wob = Math.sin(s.shake * 34) * s.shake * 7
    // the net hangs behind the hoop, and a ball bulges it on its way out
    const net = () => {
      ctx.strokeStyle = netColor
      ctx.lineWidth = 1.7
      const deep = k * 0.34 * (1 + s.net * 0.5)
      const at = (u: number, v: number) => {
        const a = Math.PI * (1.03 - u * 1.06)
        const x0 = Math.cos(a) * rx * 1.04
        const y0 = Math.sin(a) * ry * 1.04
        const pinch = 1 - v * 0.45 + Math.sin(v * Math.PI) * s.net * 0.45
        return [cx + wob + x0 * pinch, cy + y0 + v * (deep + (1 - Math.abs(u * 2 - 1)) * 4)] as const
      }
      const N = 9
      for (const dir of [1, -1]) for (let i = -4; i <= N; i++) {
        ctx.beginPath()
        let pen = false
        for (let j = 0; j <= 8; j++) {
          const u = (i + (j / 8) * 4) / N
          const p = u < 0 || u > 1 ? null : at(dir > 0 ? u : 1 - u, j / 8)
          if (p) {
            if (pen) ctx.lineTo(p[0], p[1])
            else ctx.moveTo(p[0], p[1])
          }
          pen = !!p
        }
        ctx.globalAlpha = 0.75
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
    for (const b of s.balls) if (b.back) ball(b)
    net()
    ctx.fillStyle = color
    ctx.font = `900 ${k * 1.12}px system-ui,"Arial Black",sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    for (const side of [-1, 1]) ctx.fillText('4', cx + side * k * 0.68, cy + k * 0.4)
    // hoop: a fat tube
    for (const [width, tone, off] of [[rim, hoopColor, 0], [rim, 'rgba(0,0,0,.28)', 0], [rim * 0.78, hoopColor, -rim * 0.06], [rim * 0.2, 'rgba(255,255,255,.6)', -rim * 0.2]] as const) {
      ctx.lineWidth = width
      ctx.strokeStyle = tone
      ctx.beginPath()
      ctx.ellipse(cx + wob, cy + off, rx, ry, 0, 0, TAU)
      ctx.stroke()
    }
    for (const b of s.balls) if (!b.back) ball(b)
    ctx.shadowColor = 'transparent'
    return reduced ? s.held >= 0 : busy
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    s.balls = []
    s.vnet = 1.5
    wake()
  }, [enabled])

  let sx = 0
  let sy = 0
  return (
    <AnticHost canvasRef={ref} bleed={[B, B, B, B]} className={className} style={{ textAlign: 'center', ...style }}>
      <div role="heading" aria-level={1} aria-label="404" style={{ height: size * 1.3, fontSize: size, fontWeight: 900, lineHeight: 1 }}>
        {!enabled && '404'}
      </div>
      {children}
      <nav ref={row} aria-label="Places to go" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px 18px', marginTop: 16 }}>
        {links.map((l, i) => (
          <a
            key={l.href + l.label}
            href={l.href}
            draggable={false}
            onPointerDown={(e) => {
              if (e.button || !enabled) return
              e.currentTarget.setPointerCapture(e.pointerId)
              sx = e.clientX
              sy = e.clientY
              s.dragged = false
            }}
            onPointerMove={(e) => {
              if (!e.buttons || s.held === i || !e.currentTarget.hasPointerCapture(e.pointerId) || Math.hypot(e.clientX - sx, e.clientY - sy) < 5) return
              s.held = i
              s.dragged = true
              wake()
            }}
            onLostPointerCapture={() => {
              if (s.held === i) s.let = i
              s.held = -1
              wake()
            }}
            onClick={(e) => {
              // a throw is not a click
              if (s.dragged) e.preventDefault()
              s.dragged = false
            }}
            style={{ color: 'inherit', textDecoration: 'none', fontSize: 14, fontWeight: 600, minWidth: 62, touchAction: 'none', cursor: 'grab', userSelect: 'none', WebkitUserSelect: 'none' }}
          >
            <i aria-hidden="true" style={{ display: 'block', width: R * 2, height: R * 2, margin: '0 auto 6px', borderRadius: '50%', boxShadow: 'inset 0 0 0 2px #8884' }} />
            {l.label}
          </a>
        ))}
      </nav>
    </AnticHost>
  )
}

function basketball(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, TAU)
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.save()
  ctx.clip()
  ctx.rotate(spin + 0.4)
  ctx.strokeStyle = 'rgba(50,20,5,.8)'
  ctx.lineWidth = r * 0.085
  ctx.beginPath()
  ctx.moveTo(-r, 0)
  ctx.lineTo(r, 0)
  ctx.moveTo(0, -r)
  ctx.lineTo(0, r)
  for (const d of [-1, 1]) {
    ctx.moveTo(d * r * 1.35 + r * 0.85, 0)
    ctx.arc(d * r * 1.35, 0, r * 0.85, 0, TAU)
  }
  ctx.stroke()
  ctx.restore()
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.05, 0, 0, r)
  g.addColorStop(0, 'rgba(255,255,255,.6)')
  g.addColorStop(0.35, 'rgba(255,255,255,.08)')
  g.addColorStop(0.65, 'rgba(0,0,0,0)')
  g.addColorStop(1, 'rgba(0,0,0,.45)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, TAU)
  ctx.fill()
  ctx.restore()
}
