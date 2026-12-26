import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface MaintenanceConeBowlingProps extends AnticProps {
  /** Your maintenance message, shown above the road. */
  children?: ReactNode
  /** The site is open again: the cones roll away for good. Default `false`. */
  open?: boolean
  /** Rows of cones in the triangle, 1 to 4. Default 4 (ten cones). */
  rows?: number
  /** Cone colour. Default `"#ff6a1a"`. */
  coneColor?: string
  /** Ball colour. Default `"#3f6bff"`. */
  ballColor?: string
  /** Road colour. Default `"#2a2f3b"`. */
  roadColor?: string
  /** Shown when every cone goes down. Default `"STRIKE!"`. */
  strikeText?: string
  /** Height of the road in px. Default 240. */
  height?: number
  /** Called when a throw is over, with the number of cones knocked down. */
  onThrow?: (down: number) => void
  className?: string
  style?: CSSProperties
}

const B = 30
const FAR = 7 // road length, in ball widths or so
const START = -0.1

interface Cone {
  /** Home, and position: across, height, distance. */
  hx: number
  hz: number
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  /** Lean angle and the direction it leans on screen. */
  a: number
  va: number
  hit: boolean
}

/**
 * Traffic cones stand in a triangle on the road under your maintenance
 * message. Flick the ball up the road and they go flying, then hop back up
 * for the next throw. When the site reopens they roll away for good.
 */
export function MaintenanceConeBowling({
  children,
  open = false,
  rows = 4,
  coneColor = '#ff6a1a',
  ballColor = '#3f6bff',
  roadColor = '#2a2f3b',
  strikeText = 'STRIKE!',
  height = 240,
  onThrow,
  className,
  style,
  ...schedule
}: MaintenanceConeBowlingProps) {
  const enabled = useEnabled(schedule)
  const grip = useRef<HTMLButtonElement | null>(null)
  const s = useRef({
    cones: [] as Cone[],
    rows: 0,
    x: 0,
    y: 0,
    z: START,
    vx: 0,
    vz: 0,
    roll: 0,
    spinX: 0,
    held: false,
    was: false,
    go: 0, // seconds since it was thrown, 0 = in hand
    auto: false,
    cheer: 0, // seconds left of the banner
    text: '',
    open: false,
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const top = h - height - 16
    const near = h - 34 // screen y of the front of the road
    const far = top + 62
    const unit = Math.min(74, (w - 2 * B) * 0.13)
    // z = 0 at your feet. Bigger z is further and smaller.
    const scale = (z: number) => 4.4 / (4.4 + Math.max(-1.2, z))
    const px = (x: number, z: number) => w / 2 + x * unit * scale(z)
    const py = (y: number, z: number) => {
      const f = scale(FAR)
      return lerp(far, near, (scale(z) - f) / (1 - f)) - y * unit * scale(z)
    }
    const count = clamp(Math.round(rows), 1, 4)
    if (s.rows !== count || (s.open && !open)) {
      s.rows = count
      s.cones = []
      for (let r = 0; r < count; r++)
        for (let i = 0; i <= r; i++) {
          const hx = (i - r / 2) * 1.12
          const hz = 2.5 + r * 0.95
          s.cones.push({ hx, hz, x: hx, y: 0, z: hz, vx: 0, vy: 0, vz: 0, a: 0, va: 0, hit: false })
        }
    }
    if (open && !s.open) for (const c of s.cones) {
      c.hit = true
      c.vx = (c.hx < 0 ? -1 : c.hx > 0 ? 1 : rand(-1, 1) < 0 ? -1 : 1) * rand(5, 8)
      c.vy = rand(1.5, 3)
      c.va = c.vx * 1.4
    }
    s.open = open

    const half = (w / 2 - B) / unit
    let busy = s.held
    // the ball
    if (s.held) {
      const tx = clamp((pointer.x - w / 2) / (unit * scale(START)), -half, half)
      const lift = clamp((py(0, START) - pointer.y) / unit, 0, 1.4)
      s.vx = (tx - s.x) * 12
      s.x += s.vx * dt * 1.6
      s.z = lerp(s.z, START + lift * 0.5, Math.min(1, dt * 16))
      s.roll += s.vx * dt * 2
    } else if (s.was || s.auto) {
      const up = -pointer.vy
      if (s.auto || up > 120) {
        s.go = 0.001
        s.vz = s.auto ? 12 : clamp(up / 95, 7, 19)
        // aim along the flick, with a little help towards the cones
        const aim = s.auto ? rand(-0.03, 0.03) - s.x / 4 : clamp(pointer.vx / up, -1, 1) * 0.42 - s.x * 0.06
        s.vx = aim * s.vz
      }
      s.auto = false
    }
    s.was = s.held
    if (s.go) {
      busy = true
      s.go += dt
      s.x += s.vx * dt
      s.z += s.vz * dt
      s.roll += s.vz * dt * 1.7
      if (Math.abs(s.x) > half) {
        s.x = clamp(s.x, -half, half)
        s.vx *= -0.6
      }
      s.y = s.z > FAR ? Math.max(-3, s.y - dt * 5) : 0
      if (reduced && !open) for (const c of s.cones) c.hit = true
      const over = s.go > 2.1 || reduced
      if (over) {
        const down = s.cones.filter((c) => c.hit).length
        onThrow?.(open ? 0 : down)
        s.go = s.x = s.vx = s.vz = s.y = 0
        s.z = reduced ? START : -1.1
        if (!open && !reduced) for (const c of s.cones) if (c.hit) {
          // hop back to its place
          c.hit = false
          c.y = 0.01
          c.vy = rand(5, 7)
          c.a = 0
          c.va = 0
        }
      }
      const all = s.cones.length > 0 && s.cones.every((c) => c.hit)
      if (all && !open && !s.cheer && s.go > 0.3 || (reduced && !open)) {
        s.cheer = 1.7
        s.text = strikeText
      }
    } else if (!s.held && (Math.abs(s.z - START) > 0.005 || Math.abs(s.x) > 0.005)) {
      busy = true
      s.z = lerp(s.z, START, 1 - Math.exp(-dt * 7))
      s.x = lerp(s.x, 0, 1 - Math.exp(-dt * 5))
      s.roll += (START - s.z) * dt * 8
    }

    // the cones
    for (const c of s.cones) {
      if (reduced) {
        if (open) c.x = 99
        c.hit = false
        continue
      }
      if (s.go && s.y === 0) {
        const dx = c.x - s.x
        const dz = c.z - s.z
        const d = Math.hypot(dx, dz)
        if (d < 0.78 && c.y < 0.9) {
          const p = s.vz * 0.62 + 2
          const nx = dx / (d || 1)
          c.vx = nx * p + s.vx * 0.5
          c.vz = Math.max(1, dz / (d || 1)) * p * 0.6
          c.vy = rand(4, 8.5)
          c.va = (nx || rand(-1, 1)) * rand(6, 13)
          c.hit = true
          s.vx -= nx * 0.5
          s.vz *= 0.97
        }
      }
      const flying = c.hit || c.y > 0
      if (!flying) {
        // hit by a neighbour: a plain push from the first moving cone that reaches it
        for (const o of s.cones) if (o.hit && s.go && !open && o.y < 1 && Math.hypot(o.x - c.x, o.z - c.z) < 0.8 && Math.hypot(o.vx, o.vz) > 1.5) {
          c.hit = true
          c.vx = o.vx * 0.7 + (c.x - o.x) * 3
          c.vz = Math.abs(o.vz) * 0.6 + 1
          c.vy = rand(2, 5)
          c.va = (c.vx || 1) * rand(1.2, 2.4)
          o.vx *= 0.6
          break
        }
        if (Math.abs(c.x - c.hx) + Math.abs(c.z - c.hz) + Math.abs(c.a) < 0.004) continue
      }
      busy = true
      if (flying) {
        c.vy -= 19 * dt
        c.y += c.vy * dt
        if (c.hit) {
          c.x += c.vx * dt
          c.z += c.vz * dt
          c.a += c.va * dt
        }
        if (c.y <= 0) {
          c.y = 0
          if (c.hit) {
            c.vy = c.vy < -2 ? -c.vy * 0.38 : 0
            if (!open) {
              c.vx *= 0.9
              c.vz *= 0.86
            }
            // roll on its side
            const flat = Math.sign(c.a || 1) * 1.72
            c.va = open ? c.vx * 1.6 : c.va * 0.6 + (flat - c.a) * 2
          } else c.vy = 0
        }
        if (c.hit && !open) c.z = Math.min(c.z, FAR - 0.3)
      }
      if (!c.hit) {
        const k = 1 - Math.exp(-dt * 11)
        c.x = lerp(c.x, c.hx, k)
        c.z = lerp(c.z, c.hz, k)
        c.a = lerp(c.a, 0, k)
      }
    }
    if (open && s.cones.length && s.cones.every((c) => Math.abs(c.x) > half + 6)) s.cones = []

    /* ---- paint ---- */
    ctx.clearRect(0, 0, w, h)
    const edge = half + 0.05
    const road = (x0: number, x1: number, z0: number, z1: number) => {
      ctx.beginPath()
      ctx.moveTo(px(x0, z0), py(0, z0))
      ctx.lineTo(px(x1, z0), py(0, z0))
      ctx.lineTo(px(x1, z1), py(0, z1))
      ctx.lineTo(px(x0, z1), py(0, z1))
      ctx.fill()
    }
    const fade = ctx.createLinearGradient(0, far, 0, near)
    fade.addColorStop(0, 'rgba(0,0,0,.55)')
    fade.addColorStop(0.5, 'rgba(0,0,0,0)')
    ctx.fillStyle = roadColor
    road(-edge, edge, -0.3, FAR)
    ctx.fillStyle = fade
    road(-edge, edge, -0.3, FAR)
    ctx.fillStyle = 'rgba(255,214,90,.85)'
    for (const x of [-edge + 0.22, edge - 0.34]) road(x, x + 0.12, -0.3, FAR)
    ctx.fillStyle = 'rgba(255,255,255,.28)'
    for (let z = -0.1; z < 3; z += 1.1) road(-0.05, 0.05, z, z + 0.55)

    const things: [number, () => void][] = s.cones.map((c) => [c.z, () => cone(ctx, px(c.x, c.z), py(0, c.z), py(c.y, c.z), c.a, unit * scale(c.z) * 0.78, coneColor)])
    const r = unit * 0.5
    things.push([s.z, () => {
      const k = scale(s.z)
      ctx.save()
      if (s.y < 0) {
        // off the far end of the road
        ctx.beginPath()
        ctx.rect(0, 0, w, far)
        ctx.clip()
      }
      ball(ctx, px(s.x, s.z), py(s.y, s.z) - r * k, r * k, s.roll, s.x * 1.4, ballColor)
      ctx.restore()
    }])
    things.sort((a, b) => b[0] - a[0])
    for (const [, paint] of things) paint()

    if (s.cheer > 0) {
      s.cheer = Math.max(0, s.cheer - dt)
      busy = true
      const t = 1.7 - s.cheer
      ctx.save()
      ctx.translate(w / 2, top + height * 0.42)
      const k = reduced ? 1 : (1 - Math.exp(-t * 12) * Math.cos(t * 22)) * clamp(s.cheer * 5, 0, 1)
      ctx.rotate(-0.06)
      ctx.scale(k, k)
      ctx.font = `italic 900 ${Math.min(62, w * 0.12)}px system-ui,sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 12
      ctx.strokeStyle = '#1a1420'
      ctx.strokeText(s.text, 0, 0)
      ctx.fillStyle = '#ffd84a'
      ctx.fillText(s.text, 0, 0)
      ctx.restore()
    }

    if (grip.current) {
      const k = scale(s.z)
      grip.current.style.transform = `translate(${px(s.x, s.z) - B - r}px,${py(0, s.z) - r * k - r - (h - height - 16)}px)`
      grip.current.style.visibility = s.go ? 'hidden' : 'visible'
    }
    return reduced ? s.held || s.cheer > 0 : busy
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    // a throw left over from before an unmount starts fresh
    return () => {
      s.held = s.was = s.auto = false
    }
  }, [])

  return (
    <AnticHost canvasRef={ref} bleed={[0, B, 16, B]} className={className} style={style}>
      {children}
      <div style={{ position: 'relative', height }}>
        {enabled && (
          <button
            ref={grip}
            type="button"
            aria-label="Bowling ball: flick it up the road, or press to bowl"
            onPointerDown={(e) => {
              if (e.button || s.go) return
              e.currentTarget.setPointerCapture(e.pointerId)
              s.held = s.was = true
              s.auto = false
              wake()
            }}
            onLostPointerCapture={() => {
              s.held = false
              wake()
            }}
            onClick={(e) => {
              if (e.detail || s.go) return
              s.auto = true
              wake()
            }}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 'min(74px,13%)',
              aspectRatio: '1',
              padding: 0,
              border: 0,
              borderRadius: '50%',
              background: 'none',
              cursor: 'grab',
              touchAction: 'none',
              zIndex: 2,
            }}
          />
        )}
      </div>
    </AnticHost>
  )
}

/** A traffic cone standing on (x, ground), its base lifted to y and leaning by a. */
function cone(ctx: CanvasRenderingContext2D, x: number, ground: number, y: number, a: number, k: number, color: string) {
  ctx.fillStyle = 'rgba(0,0,0,.35)'
  ctx.beginPath()
  ctx.ellipse(x, ground, k * 0.75, k * 0.2, 0, 0, TAU)
  ctx.fill()
  ctx.save()
  ctx.translate(x, y - k * 0.7)
  ctx.rotate(a)
  ctx.translate(0, k * 0.7)
  // foot
  ctx.fillStyle = '#3a2016'
  ctx.beginPath()
  ctx.roundRect(-k * 0.66, -k * 0.1, k * 1.32, k * 0.22, k * 0.07)
  ctx.fill()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(-k * 0.66, -k * 0.17, k * 1.32, k * 0.2, k * 0.07)
  ctx.fill()
  // body, with two white collars
  const body = (y0: number, y1: number) => {
    const at = (v: number) => k * lerp(0.46, 0.09, v / 1.65)
    ctx.beginPath()
    ctx.moveTo(-at(y0), -k * y0)
    ctx.quadraticCurveTo(0, -k * (y0 - 0.09), at(y0), -k * y0)
    ctx.lineTo(at(y1), -k * y1)
    ctx.quadraticCurveTo(0, -k * (y1 - 0.05), -at(y1), -k * y1)
    ctx.fill()
  }
  body(0.12, 1.65)
  ctx.fillStyle = '#fff6ea'
  body(0.52, 0.8)
  body(1.02, 1.24)
  const g = ctx.createLinearGradient(-k * 0.4, 0, k * 0.4, 0)
  g.addColorStop(0, 'rgba(0,0,0,.28)')
  g.addColorStop(0.35, 'rgba(255,255,255,.4)')
  g.addColorStop(0.55, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(0,0,0,.42)')
  ctx.fillStyle = g
  body(0.12, 1.65)
  ctx.fillStyle = 'rgba(40,10,0,.6)'
  ctx.beginPath()
  ctx.ellipse(0, -k * 1.64, k * 0.09, k * 0.035, 0, 0, TAU)
  ctx.fill()
  ctx.restore()
}

function ball(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, roll: number, turn: number, color: string) {
  ctx.fillStyle = 'rgba(0,0,0,.4)'
  ctx.beginPath()
  ctx.ellipse(x, y + r * 0.96, r * 0.9, r * 0.22, 0, 0, TAU)
  ctx.fill()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
  // three finger holes roll over the top
  ctx.fillStyle = 'rgba(6,10,30,.85)'
  for (const [dx, dy] of [[-0.22, 0], [0.22, 0], [0, 0.42]]) {
    const a = -0.75 - roll + dy
    if (Math.cos(a) < 0.12) continue
    ctx.beginPath()
    ctx.ellipse(x + (dx + Math.sin(turn) * 0.3) * r, y + Math.sin(a) * r * 0.92, r * 0.13, r * 0.13 * Math.cos(a), 0, 0, TAU)
    ctx.fill()
  }
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.05, x, y, r)
  g.addColorStop(0, 'rgba(255,255,255,.75)')
  g.addColorStop(0.28, 'rgba(255,255,255,.12)')
  g.addColorStop(0.6, 'rgba(0,0,0,0)')
  g.addColorStop(1, 'rgba(0,0,0,.55)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}
