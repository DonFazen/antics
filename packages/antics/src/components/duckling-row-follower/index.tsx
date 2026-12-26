import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface DucklingRowFollowerProps extends AnticProps {
  /** The area the ducklings live in. */
  children: ReactNode
  /** How many ducklings, 1 to 12. Default 6. */
  count?: number
  /** Size of a duckling in px. Default 34. */
  size?: number
  /** Down colour. */
  color?: string
  /** Colour of beaks and feet. */
  beakColor?: string
  /** Top speed in px/s. Default 720. */
  speed?: number
  /** CSS selector for the elements (inside the area) whose edges they hop over. */
  surfaces?: string
  className?: string
  style?: CSSProperties
}

interface Duck {
  x: number
  y: number
  vx: number
  vy: number
  /** Height above the ground, and its speed. */
  z: number
  vz: number
  face: number
  phase: number
  /** Boxes it is standing on, one bit each. */
  on: number
  peck: number
  run: boolean
}

const MAX_DUCKS = 12
const MAX_CRUMBS = 24
const SURFACES = '[data-solid], button, input, textarea, select'

/**
 * A row of ducklings that has decided your pointer is their mother. They
 * waddle after it in single file, hop over the edges of whatever is in the
 * way, and flap when they fall behind. Click to scatter breadcrumbs.
 */
export function DucklingRowFollower({
  children,
  count = 6,
  size = 34,
  color = '#ffd23f',
  beakColor = '#ff8a1f',
  speed = 720,
  surfaces = SURFACES,
  className,
  style,
  ...schedule
}: DucklingRowFollowerProps) {
  const enabled = useEnabled(schedule)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    ducks: [] as Duck[],
    crumbs: [] as { x: number; y: number; z: number; vz: number }[],
    hearts: [] as { x: number; y: number; life: number }[],
    box: [] as DOMRect[],
    scanned: -1e9,
    down: false,
    w: 0,
    h: 0,
    still: 0,
    met: false,
  }).current

  const drawDuck = (ctx: CanvasRenderingContext2D, d: Duck, u: number, nap: number) => {
    const stride = Math.sin(d.phase)
    const air = d.z > 1 || d.run
    ctx.save()
    ctx.translate(d.x, d.y)
    ctx.globalAlpha = 0.28 * (1 - clamp(d.z / 80, 0, 0.6))
    ctx.fillStyle = '#000'
    ctx.beginPath()
    ctx.ellipse(0, 0, u * 0.42, u * 0.11, 0, 0, TAU)
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.translate(0, -d.z)
    ctx.scale(d.face * u, u)

    // feet
    ctx.strokeStyle = ctx.fillStyle = beakColor
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.lineWidth = 0.07
    if (nap < 0.5)
      for (const f of [-1, 1]) {
        const x = f * 0.1 + f * stride * 0.13
        const y = -0.03 - Math.max(0, Math.cos(d.phase) * f) * 0.09 * (d.vx || d.vy ? 1 : 0)
        ctx.beginPath()
        ctx.moveTo(f * 0.08, -0.22)
        ctx.lineTo(x, y)
        ctx.lineTo(x + 0.13, y)
        ctx.stroke()
      }
    ctx.translate(0, nap * 0.14 - 0.34 - Math.abs(stride) * 0.05)
    ctx.rotate(stride * 0.07 - clamp(d.vz / 900, -0.3, 0.3))

    // body with a perky tail
    let g = ctx.createLinearGradient(0, -0.3, 0, 0.26)
    g.addColorStop(0, `color-mix(in srgb,${color},#fff 28%)`)
    g.addColorStop(0.5, color)
    g.addColorStop(1, `color-mix(in srgb,${color},#b34700 38%)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(-0.54, -0.2)
    ctx.quadraticCurveTo(-0.34, -0.1, -0.12, -0.17)
    ctx.bezierCurveTo(0.2, -0.26, 0.42, -0.14, 0.4, 0.04)
    ctx.bezierCurveTo(0.38, 0.24, 0.1, 0.26, -0.08, 0.25)
    ctx.bezierCurveTo(-0.38, 0.23, -0.48, 0.02, -0.54, -0.2)
    ctx.fill()

    // head: pecks down at crumbs, tucks in for a nap
    ctx.save()
    ctx.translate(0.2, -0.36)
    const peck = Math.sin(clamp(d.peck, 0, 1) * Math.PI)
    ctx.translate(peck * 0.2 - nap * 0.03, peck * 0.42 + nap * 0.12)
    ctx.rotate(peck * 0.8 + nap * 0.1)
    ctx.strokeStyle = color
    ctx.lineWidth = 0.05
    ctx.beginPath()
    ctx.moveTo(-0.02, -0.22)
    ctx.quadraticCurveTo(-0.04, -0.36, -0.14, -0.37)
    ctx.moveTo(0.02, -0.22)
    ctx.quadraticCurveTo(0.02, -0.34, -0.04, -0.41)
    ctx.stroke()
    ctx.fillStyle = beakColor
    ctx.beginPath()
    ctx.moveTo(0.2, -0.08)
    ctx.quadraticCurveTo(0.32, -0.1, 0.42, 0.01)
    ctx.quadraticCurveTo(0.3, 0.05, 0.36, air ? 0.13 : 0.07)
    ctx.quadraticCurveTo(0.24, 0.12, 0.18, 0.06)
    ctx.fill()
    g = ctx.createRadialGradient(-0.06, -0.1, 0.02, 0, 0, 0.27)
    g.addColorStop(0, `color-mix(in srgb,${color},#fff 45%)`)
    g.addColorStop(0.6, color)
    g.addColorStop(1, `color-mix(in srgb,${color},#c25a00 22%)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, 0.25, 0, TAU)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,110,90,.4)'
    ctx.beginPath()
    ctx.ellipse(0.1, 0.1, 0.06, 0.035, 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = ctx.strokeStyle = '#2a2018'
    ctx.beginPath()
    if (nap > 0.6) {
      ctx.lineWidth = 0.035
      ctx.arc(0.1, -0.05, 0.05, 0.2, Math.PI - 0.2)
      ctx.stroke()
    } else {
      ctx.ellipse(0.1, -0.05, 0.045, 0.058, 0, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(0.115, -0.075, 0.018, 0, TAU)
      ctx.fill()
    }
    ctx.restore()

    // wing, flapping in the air or when hurrying
    ctx.save()
    ctx.translate(0.04, -0.06)
    ctx.rotate(air ? -0.5 + Math.sin(d.phase * 2.3) * 0.8 : 0.08)
    ctx.fillStyle = `color-mix(in srgb,${color},#d97800 26%)`
    ctx.beginPath()
    ctx.moveTo(0, -0.07)
    ctx.bezierCurveTo(-0.12, -0.14, -0.3, -0.06, -0.36, 0.06)
    ctx.bezierCurveTo(-0.24, 0.16, 0.02, 0.15, 0, -0.07)
    ctx.fill()
    ctx.restore()
    ctx.restore()
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    if (w < 20 || h < 20) return false // hidden for now: keep everything where it is
    const { ducks, crumbs, hearts } = s
    const n = clamp(Math.round(count), 1, MAX_DUCKS)
    const u = Math.min(size, w / 7)
    const gap = u * 1.02
    const clampX = (x: number) => clamp(x, u * 0.6, w - u * 0.6)
    const clampY = (y: number) => clamp(y, u * 1.05, h - u * 0.12)
    ctx.clearRect(0, 0, w, h)

    const now = performance.now()
    if (now - s.scanned > 150 && !reduced) {
      s.scanned = now
      try {
        const c = canvas.getBoundingClientRect()
        s.box = [...hostRef.current!.querySelectorAll(surfaces)].slice(0, 30).map((el) => {
          const r = el.getBoundingClientRect()
          return new DOMRect(r.x - c.x, r.y - c.y, r.width, r.height)
        })
      } catch {
        s.box = [] // not a valid selector: nothing to hop over
      }
    }

    const press = pointer.down && !s.down && pointer.inside
    s.down = pointer.down
    if (pointer.inside) s.met = true
    // line up: at the start, after a resize, and (without motion) wherever you press
    const line = (x: number, y: number) => {
      ducks.length = 0
      for (let i = 0; i < n; i++)
        ducks.push({ x: clampX(x - i * gap), y: clampY(y), vx: 0, vy: 0, z: 0, vz: 0, face: 1, phase: 0, on: -1, peck: 0, run: false })
    }
    if (!ducks.length || (!s.met && (w !== s.w || h !== s.h))) line(w / 2 + (n * gap) / 2, h * 0.86)
    else if (reduced && press) line(pointer.x - u, pointer.y + u * 0.4)
    s.w = w
    s.h = h
    while (ducks.length > n) ducks.pop()
    while (ducks.length < n) ducks.push({ ...ducks[ducks.length - 1], x: clampX(ducks[ducks.length - 1].x - gap) })

    if (press && !reduced) {
      for (let i = 0; i < 3 && crumbs.length < MAX_CRUMBS; i++) {
        const a = rand(0, TAU)
        crumbs.push({ x: clampX(pointer.x + Math.cos(a) * rand(8, 40)), y: clampY(pointer.y + 12 + Math.sin(a) * rand(4, 18)), z: 20, vz: rand(80, 190) })
      }
    }

    let busy = false
    if (!reduced) {
      for (const c of crumbs) {
        c.vz -= 900 * dt
        c.z = Math.max(0, c.z + c.vz * dt)
      }
      for (let i = 0; i < n; i++) {
        const d = ducks[i]
        const lead = i ? ducks[i - 1] : pointer
        let tx = lead.x
        let ty = lead.y + (i ? 0 : u * 0.45)
        let stop = i ? gap : u * 0.85
        let hungry = -1
        let near = 260
        for (let k = 0; k < crumbs.length; k++) {
          const far = Math.hypot(crumbs[k].x - d.x, crumbs[k].y - d.y)
          // each goes for the closest crumb that no duckling in front of it is nearer to
          if (far < near && !ducks.some((o, j) => j < i && !o.peck && Math.hypot(crumbs[k].x - o.x, crumbs[k].y - o.y) < far)) {
            near = far
            hungry = k
          }
        }
        if (d.peck > 0) {
          d.peck -= dt * 3
          stop = 1e9
        } else if (hungry >= 0) {
          tx = crumbs[hungry].x
          ty = crumbs[hungry].y
          stop = u * 0.4
          if (near < u * 0.6 && crumbs[hungry].z < 2) {
            d.face = Math.sign(tx - d.x) || d.face
            d.vx = d.vy = 0
            crumbs.splice(hungry, 1)
            d.peck = 1
            hearts.push({ x: d.x, y: d.y - u * 1.1, life: 1 })
          }
        } else if (!i && !pointer.inside) stop = 1e9
        const dx = tx - d.x
        const dy = ty - d.y
        const far = Math.hypot(dx, dy) || 1
        // once standing, it takes a proper step's distance to set off again
        const pace = clamp((far - stop - (d.vx || d.vy ? 0 : u * 0.35)) * 9, 0, speed * (i === n - 1 ? 1.12 : 1))
        const grip = 1 - Math.exp(-dt * (i === n - 1 ? 6 : 11))
        d.vx += ((dx / far) * pace - d.vx) * grip
        d.vy += ((dy / far) * pace - d.vy) * grip
        d.x = clampX(d.x + d.vx * dt)
        d.y = clampY(d.y + d.vy * dt)
        for (let j = 0; j < i; j++) {
          // shuffle apart when they bunch up
          const o = ducks[j]
          const ex = d.x - o.x
          const ey = (d.y - o.y) * 1.6
          const e = Math.hypot(ex, ey) || 1
          if (e < gap * 0.88) {
            const push = (gap * 0.88 - e) * 0.3
            d.x = clampX(d.x + (ex / e) * push)
            d.y = clampY(d.y + ((ey || 1) / e) * push)
          }
        }
        const v = Math.hypot(d.vx, d.vy)
        if (v < 9) d.vx = d.vy = 0
        else busy = true
        if (Math.abs(d.vx) > 14) d.face = Math.sign(d.vx)
        else if (!v && pointer.inside && Math.abs(pointer.x - d.x) > u) d.face = Math.sign(pointer.x - d.x)
        d.run = far > stop + gap * 2.6 && v > speed * 0.55
        d.phase = v ? d.phase + (v * dt * 5.2) / u + dt * 5 : 0
        // a hop whenever an edge passes under their feet
        let on = 0
        for (let b = 0; b < s.box.length; b++) {
          const r = s.box[b]
          if (d.x > r.left && d.x < r.right && d.y > r.top && d.y < r.bottom + 4) on |= 1 << b
        }
        if (d.on >= 0 && on !== d.on && d.z < 4) d.vz = 230
        d.on = on
        if (d.z > 0 || d.vz > 0) {
          d.vz -= 1100 * dt
          d.z = Math.max(0, d.z + d.vz * dt)
          if (!d.z) d.vz = 0
          busy = true
        }
        if (d.peck > 0) busy = true
      }
    }
    s.still = busy ? 0 : s.still + dt
    const nap = reduced ? 0 : clamp((s.still - 2.2) * 2.5, 0, 1)

    for (const c of crumbs) {
      ctx.fillStyle = '#e9b872'
      ctx.beginPath()
      ctx.ellipse(c.x, c.y - c.z, u * 0.14, u * 0.1, 0.4, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#fbe3b8'
      ctx.beginPath()
      ctx.ellipse(c.x - u * 0.02, c.y - c.z - u * 0.02, u * 0.08, u * 0.045, 0.4, 0, TAU)
      ctx.fill()
    }
    const order = [...ducks].sort((a, b) => a.y - b.y)
    for (const d of order) drawDuck(ctx, d, d === ducks[n - 1] && n > 1 ? u * 0.82 : u, nap)
    ctx.fillStyle = '#ff5c7a'
    for (let i = hearts.length - 1; i >= 0; i--) {
      const p = hearts[i]
      p.life -= dt * 1.1
      if (p.life <= 0) {
        hearts.splice(i, 1)
        continue
      }
      const k = u * 0.2 * Math.min(1, (1 - p.life) * 6)
      const y = p.y - (1 - p.life) * u * 0.7
      ctx.globalAlpha = Math.min(1, p.life * 2)
      ctx.beginPath()
      ctx.moveTo(p.x, y + k)
      ctx.bezierCurveTo(p.x - k * 1.9, y - k * 0.2, p.x - k * 0.8, y - k * 1.4, p.x, y - k * 0.4)
      ctx.bezierCurveTo(p.x + k * 0.8, y - k * 1.4, p.x + k * 1.9, y - k * 0.2, p.x, y + k)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    return !reduced && (busy || hearts.length > 0 || crumbs.some((c) => c.z > 0) || nap < 1)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} hostRef={hostRef} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
