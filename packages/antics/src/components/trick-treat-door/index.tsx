import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, pick, rand, useAnticCanvas, useEnabled, useReducedMotion, type AnticProps, type Frame } from '../../core'

export interface TrickTreatDoorProps extends AnticProps {
  /** Sign over the door. Default "Trick or treat". */
  children?: ReactNode
  /** Door width in px; it is 1.55 times as tall. Default 120. */
  size?: number
  /** Door colour. */
  doorColor?: string
  /** Colour of the pumpkin bucket. */
  bucketColor?: string
  /** Sweet wrapper colours. */
  candyColors?: string[]
  /** Chance of a trick instead of a treat, 0 to 1. The first knock is always a treat. Default 0.3. */
  trickChance?: number
  /** Sweets handed out at each knock. Default 3. */
  handful?: number
  /** Called for each knock with what came out and how many sweets are in the bucket. */
  onKnock?: (got: 'treat' | 'trick', sweets: number) => void
  className?: string
  style?: CSSProperties
}

interface Candy {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  kind: number
  /** Picks its colour out of the list, 0..1. */
  tint: number
  /** Place in the bucket once it is in, otherwise -1. */
  slot: number
  /** Tipped out: falls past the bucket. */
  out: boolean
}
interface Bat {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  beat: number
}

const PAD = 70
const BELOW = 26
const ROOM = 16 // sweets that show in the bucket
const { sin, cos, min, max, abs, PI } = Math
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * A front door with a brass knocker and a pumpkin bucket beside it. Knock, and
 * the door swings open: sweets tumble into the bucket, or you get a harmless
 * trick. Press the bucket to tip the sweets out.
 */
export function TrickTreatDoor({
  children = 'Trick or treat',
  size = 120,
  doorColor = '#7a3fa0',
  bucketColor = '#ff8a24',
  candyColors = ['#ff4f79', '#ffd23f', '#3ecf8e', '#4cc3ff', '#b47cff'],
  trickChance = 0.3,
  handful = 3,
  onKnock,
  className,
  style,
  ...schedule
}: TrickTreatDoorProps) {
  const enabled = useEnabled(schedule)
  const still = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [knock, setKnock] = useState(0)
  const [sweets, setSweets] = useState(0)
  const live = useRef(true)
  const s = useRef({
    candy: [] as Candy[],
    bats: [] as Bat[],
    /** Ghost: 0 none, runs 0..1. */
    ghost: 0,
    tip: 0,
    inside: 0,
    total: 0,
    visits: 0,
    open: false,
    shut: 0,
  }).current
  const H = size * 1.55
  const bucket = size * 0.62
  const bx = PAD + size * 1.62 // middle of the bucket
  const by = PAD + H + 14 // its foot

  /** Where sweet number `i` lies in the bucket, from its middle and rim. */
  const nest = (i: number): [number, number] => {
    const row = (i / 4) | 0
    return [((i % 4) - 1.5 + (row % 2 ? 0.35 : -0.1)) * bucket * 0.19, bucket * (0.09 - row * 0.1)]
  }

  const draw = ({ ctx, w, h, dt, t, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const rim = by - bucket * 0.72
    const k = size / 120
    s.tip = max(0, s.tip - dt * 2)

    /* sweets that lie in the bucket, then the bucket front over them */
    ctx.save()
    ctx.translate(bx, by)
    ctx.rotate(sin(s.tip * PI) * 0.9)
    ctx.translate(-bx, -by)
    pail(ctx, bx, by, bucket, bucketColor, false)
    for (const c of s.candy) if (c.slot >= 0) sweet(ctx, c, k, candyColors[(c.tint * candyColors.length) | 0])
    pail(ctx, bx, by, bucket, bucketColor, true)
    if (s.total) {
      ctx.font = `800 ${bucket * 0.2}px system-ui,sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#2b1204'
      ctx.beginPath()
      ctx.arc(bx + bucket * 0.42, rim + 4, bucket * 0.17, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.fillText(String(s.total), bx + bucket * 0.42, rim + 5)
    }
    ctx.restore()

    for (let i = s.candy.length - 1; i >= 0; i--) {
      const c = s.candy[i]
      if (c.slot >= 0) {
        // settles into its place with a little give
        const [nx, ny] = nest(c.slot)
        c.x += (bx + nx - c.x) * min(1, dt * 16)
        c.y += (rim + ny - c.y) * min(1, dt * 16)
        c.vy = abs(rim + ny - c.y)
        continue
      }
      c.vy += 900 * dt
      const oy = c.y
      c.x += c.vx * dt
      c.y += c.vy * dt
      c.a += c.va * dt
      if (!c.out && c.vy > 0 && oy <= rim && c.y > rim - 4) {
        if (s.inside < ROOM) {
          c.slot = s.inside++
        } else {
          // full to the brim: it bounces off the heap
          c.vy *= -0.5
          c.vx = rand(60, 150) * pick([-1, 1])
          c.out = true
        }
      }
      if (c.y > h + 20 || reduced) s.candy.splice(i, 1)
      else {
        ctx.globalAlpha = clamp((h - c.y) / 24, 0, 1)
        sweet(ctx, c, k, candyColors[(c.tint * candyColors.length) | 0])
        ctx.globalAlpha = 1
      }
    }

    /* tricks */
    for (let i = s.bats.length - 1; i >= 0; i--) {
      const b = s.bats[i]
      b.age += dt
      b.beat += dt * 24
      b.vx += sin(b.beat * 0.2 + i) * 500 * dt
      b.vy -= 90 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      const fade = min(1, (2.1 - b.age) * 2, max(0, min(b.x, w - b.x, b.y, h - b.y) / 24))
      if (b.age > 2.1 || fade <= 0) {
        s.bats.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.globalAlpha = fade
      ctx.translate(b.x, b.y)
      ctx.rotate(clamp(b.vx * 0.002, -0.5, 0.5))
      const z = k * min(1.25, 0.3 + b.age * 2.4)
      ctx.scale(z, z)
      bat(ctx, sin(b.beat))
      ctx.restore()
    }
    if (s.ghost > 0) {
      s.ghost = reduced ? 0 : s.ghost - dt / 1.7
      const u = 1 - max(0, s.ghost)
      const out = 1 - (1 - min(1, u * 2.2)) ** 3
      ctx.save()
      ctx.translate(PAD + size / 2, PAD + H * (0.62 - 0.32 * out) - 30 * u)
      const z = k * (0.35 + out * 1.15)
      ctx.scale(z, z)
      ctx.globalAlpha = min(1, max(0, s.ghost) * 3)
      ghost(ctx, t)
      ctx.restore()
    }
    const settled = s.candy.every((c) => c.slot >= 0 && c.vy < 0.3)
    return !reduced && (!settled || s.bats.length > 0 || s.ghost > 0 || s.tip > 0)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  /** Something comes out of the open door. */
  const answer = () => {
    const x = PAD + size / 2
    const y = PAD + H * 0.6
    const trick = s.visits++ > 0 && Math.random() < trickChance
    if (trick) {
      if (Math.random() < 0.5) s.ghost = 1
      else for (let i = 0; i < 9; i++) s.bats.push({ x, y: y - 20, vx: rand(-260, 260), vy: rand(-240, 40), age: -i * 0.04, beat: rand(0, 9) })
      s.bats.length = min(s.bats.length, 27)
    } else {
      const n = clamp(Math.round(handful), 1, 12)
      for (let i = 0; i < n && s.candy.length < 60; i++) {
        // thrown so that it comes down in the bucket
        const T = rand(0.72, 0.9)
        const tx = bx + rand(-0.22, 0.22) * bucket
        const ty = by - bucket * 0.72
        const c: Candy = { x, y, vx: (tx - x) / T, vy: (ty - y) / T - 450 * T, a: rand(0, TAU), va: rand(-9, 9), kind: (Math.random() * 2) | 0, tint: rand(), slot: -1, out: false }
        if (still) {
          if (s.inside >= ROOM) continue
          c.slot = s.inside++
          c.x = bx + nest(c.slot)[0]
          c.y = by - bucket * 0.72 + nest(c.slot)[1]
        }
        s.candy.push(c)
      }
      s.total += n
      setSweets(s.total)
    }
    onKnock?.(trick ? 'trick' : 'treat', s.total)
    wake()
    clearTimeout(s.shut)
    s.shut = window.setTimeout(() => {
      s.open = false
      setOpen(false)
    }, 1500)
  }

  const press = async () => {
    setKnock((n) => n + 1)
    if (s.open) return answer() // still open: they just hand out more
    s.open = true
    await wait(still ? 0 : 330)
    if (!live.current) return
    setOpen(true)
    await wait(still ? 0 : 200)
    if (live.current) answer()
  }
  const empty = () => {
    if (!s.total) return
    s.total = s.inside = 0
    setSweets(0)
    s.tip = 1
    for (const c of s.candy) {
      if (c.slot < 0) continue
      c.slot = -1
      c.out = true
      c.vx = rand(20, 230)
      c.vy = rand(-420, -160)
      c.va = rand(-10, 10)
    }
    wake()
  }

  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
      clearTimeout(s.shut)
    }
  }, [])

  const clear: CSSProperties = { position: 'absolute', padding: 0, border: 0, background: 'none', font: 'inherit', cursor: 'pointer', borderRadius: 8 }
  return (
    <AnticHost canvasRef={ref} bleed={[PAD, PAD, BELOW, PAD]} className={className} style={{ width: size * 2, height: H + 18, ...style }}>
      <button type="button" onClick={enabled ? press : undefined} style={{ ...clear, left: 0, top: 0, width: size, height: H + 14, perspective: size * 4 }}>
        {/* frame and step */}
        <span style={{ position: 'absolute', inset: '0 0 12px', borderRadius: `${size * 0.12}px ${size * 0.12}px 0 0`, background: 'linear-gradient(#efe3cf,#b9a78c)' }} />
        <span style={{ position: 'absolute', left: -size * 0.08, right: -size * 0.08, bottom: 0, height: 14, borderRadius: 4, background: 'linear-gradient(#a9a6ad,#6d6a75)' }} />
        {/* what is behind the door */}
        <span style={{ position: 'absolute', left: '8%', right: '8%', top: size * 0.27, bottom: 14, background: 'radial-gradient(circle at 50% 60%,#fff2b0,#ffb03a 35%,#7a2b10 85%)' }} />
        <svg
          viewBox="0 0 100 133"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '8%',
            top: size * 0.27,
            width: '84%',
            height: H - size * 0.27 - 2,
            transformOrigin: '0 50%',
            transform: open ? 'rotateY(-104deg)' : 'none',
            transition: still ? undefined : `transform ${open ? 0.32 : 0.55}s cubic-bezier(.3,1.35,.6,1)`,
            overflow: 'visible',
          }}
        >
          <rect width="100" height="133" fill={doorColor} />
          <path d="M14 62V34a36 28 0 0 1 72 0v28z" fill="#ffca57" stroke="#0005" strokeWidth="3" />
          <path d="M50 6v56M14 40h72" stroke={doorColor} strokeWidth="5" />
          <g fill="#0003" stroke="#fff3" strokeWidth="1.5">
            <path d="M13 76h32v46H13zM55 76h32v46H55z" />
          </g>
          <g key={knock} style={{ transformOrigin: '50px 60px', animation: knock && !still ? 'antic-knock .32s 1' : undefined }}>
            <circle cx="50" cy="71" r="9.5" fill="none" stroke="#7d5a12" strokeWidth="6" />
            <circle cx="50" cy="71" r="9.5" fill="none" stroke="#f5cf6a" strokeWidth="3.6" />
          </g>
          <circle cx="50" cy="61" r="6" fill="#f5cf6a" stroke="#7d5a12" strokeWidth="1.5" />
        </svg>
        <span style={{ position: 'absolute', left: 0, right: 0, top: 0, height: size * 0.27, display: 'grid', placeItems: 'center', font: `800 ${size * 0.105}px/1 system-ui,sans-serif`, color: '#3a2415' }}>
          {children}
        </span>
      </button>
      <button
        type="button"
        onClick={empty}
        aria-label={`Bucket with ${sweets} sweets. Tip them out`}
        style={{ ...clear, left: size * 1.62 - bucket / 2, bottom: 0, width: bucket, height: bucket * 0.95 }}
      />
      <style>{'@keyframes antic-knock{0%,45%{transform:none}22%,68%{transform:scaleY(-.35)}84%{transform:none}}'}</style>
    </AnticHost>
  )
}

/** A pumpkin pail standing on x, y: first its inside and handle, then the front. */
function pail(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, color: string, front: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(z, z)
  if (!front) {
    ctx.beginPath()
    ctx.arc(0, -0.7, 0.4, PI, 0)
    ctx.strokeStyle = '#2b2b33'
    ctx.lineWidth = 0.035
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(0, -0.72, 0.42, 0.1, 0, 0, TAU)
    ctx.fillStyle = '#4a1d05'
    ctx.fill()
    ctx.restore()
    return
  }
  ctx.beginPath()
  ctx.moveTo(-0.42, -0.72)
  ctx.bezierCurveTo(-0.6, -0.4, -0.52, -0.02, -0.26, 0)
  ctx.lineTo(0.26, 0)
  ctx.bezierCurveTo(0.52, -0.02, 0.6, -0.4, 0.42, -0.72)
  ctx.ellipse(0, -0.72, 0.42, 0.1, 0, 0, PI)
  ctx.fillStyle = color
  ctx.fill()
  const g = ctx.createRadialGradient(-0.18, -0.5, 0.05, 0, -0.35, 0.62)
  g.addColorStop(0, 'rgba(255,255,255,.45)')
  g.addColorStop(0.4, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(90,10,0,.6)')
  ctx.fillStyle = g
  ctx.fill()
  ctx.strokeStyle = 'rgba(90,25,0,.35)'
  ctx.lineWidth = 0.02
  ctx.stroke(new Path2D('M-.25-.63Q-.5-.3-.2 0M.25-.63Q.5-.3.2 0'))
  // the face
  ctx.fillStyle = '#2b1204'
  ctx.fill(new Path2D('M-.27-.4L-.17-.55-.07-.4zM.27-.4L.17-.55.07-.4zM-.3-.29Q0-.2.3-.29.24-.1.1-.09L.07-.14-.01-.14-.04-.08Q-.24-.1-.3-.29z'))
  ctx.restore()
}

/** A twist-wrapped sweet or a lollipop. */
function sweet(ctx: CanvasRenderingContext2D, c: Candy, k: number, color: string) {
  ctx.save()
  ctx.translate(c.x, c.y)
  ctx.rotate(c.a)
  ctx.scale(k * 1.15, k * 1.15)
  ctx.lineWidth = 1
  ctx.strokeStyle = 'rgba(0,0,0,.3)'
  if (c.kind) {
    ctx.fillStyle = '#fff'
    ctx.fillRect(-1.2, 4, 2.4, 15)
  } else {
    ctx.fillStyle = color
    ctx.beginPath()
    for (const d of [-1, 1]) {
      ctx.moveTo(d * 6, 0)
      ctx.lineTo(d * 14, -6)
      ctx.lineTo(d * 12, 0)
      ctx.lineTo(d * 14, 6)
      ctx.closePath()
    }
    ctx.fill()
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(0, 0, 8, 0, TAU)
  ctx.fillStyle = color
  ctx.fill()
  ctx.stroke()
  ctx.clip()
  ctx.strokeStyle = 'rgba(255,255,255,.8)'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  if (c.kind) for (let i = 0; i < 26; i++) ctx.lineTo(cos(i * 0.5) * i * 0.3, sin(i * 0.5) * i * 0.3)
  else {
    for (const d of [-5, 0, 5]) {
      ctx.moveTo(d + 3, -9)
      ctx.lineTo(d - 3, 9)
    }
  }
  ctx.stroke()
  ctx.restore()
}

function bat(ctx: CanvasRenderingContext2D, flap: number) {
  const y = flap * 11
  ctx.beginPath()
  for (const d of [1, -1]) {
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(d * 12, -12 - y, d * 30, -4 - y)
    ctx.quadraticCurveTo(d * 23, -1 - y * 0.6, d * 20, 5 - y * 0.6)
    ctx.quadraticCurveTo(d * 14, 0, d * 9, 6)
    ctx.quadraticCurveTo(d * 4, 3, 0, 7)
    ctx.moveTo(d * 1, -9)
    ctx.lineTo(d * 5, -16)
    ctx.lineTo(d * 6.5, -7)
  }
  ctx.ellipse(0, -2, 7, 9, 0, 0, TAU)
  ctx.fillStyle = '#5a3f86'
  ctx.fill()
  ctx.fillStyle = '#ffe26a'
  ctx.beginPath()
  ctx.arc(-2.8, -4.5, 1.9, 0, TAU)
  ctx.arc(2.8, -4.5, 1.9, 0, TAU)
  ctx.fill()
}

function ghost(ctx: CanvasRenderingContext2D, t: number) {
  ctx.beginPath()
  ctx.moveTo(-26, 34)
  ctx.bezierCurveTo(-30, -44, 30, -44, 26, 34)
  for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(19.5 - i * 13, 44 + sin(t * 9 + i * 2) * 6, 13 - i * 13, 33)
  const g = ctx.createLinearGradient(-20, -30, 24, 40)
  g.addColorStop(0, '#fff')
  g.addColorStop(1, '#b9c6f2')
  ctx.fillStyle = g
  ctx.fill()
  const oval = (x: number, y: number, rx: number, ry: number, a = 0) => {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, a, 0, TAU)
    ctx.fill()
  }
  for (const d of [-1, 1]) {
    ctx.fillStyle = '#dfe6fb'
    oval(d * 29, 0, 9, 5.5, d * -0.9) // arms up
    ctx.fillStyle = '#20183a'
    oval(d * 8, -10, 4, 6)
    ctx.fillStyle = 'rgba(255,120,160,.45)'
    oval(d * 16, 0, 4, 2.6)
  }
  ctx.fillStyle = '#20183a'
  oval(0, 7, 6, 8.5)
}
