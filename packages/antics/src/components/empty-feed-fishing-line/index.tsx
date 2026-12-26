import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface EmptyFeedFishingLineProps extends AnticProps {
  /** Your "nothing here yet" message, shown above the pond. */
  children?: ReactNode
  /** New things waiting for the feed. With none you catch rubbish, otherwise a fish. Default 0. */
  waiting?: number
  /** Called when the float hits the water. Refresh the feed here. */
  onCast?: () => void
  /** Called when something is on the hook. Show the new items on a fish. */
  onCatch?: (what: 'fish' | 'boot' | 'can' | 'duck') => void
  /** Seconds between the splash and the bite. Default 1.2. */
  bite?: number
  /** Water colour. Default `"#2a7fb8"`. */
  waterColor?: string
  /** Fish colour. Default `"#ff8a3d"`. */
  fishColor?: string
  /** Colour of the float. Default `"#ff3b4e"`. */
  floatColor?: string
  /** Height of the pond scene in px. Default 240. */
  height?: number
  className?: string
  style?: CSSProperties
}

const JUNK = ['boot', 'can', 'duck'] as const
const HANG = 44

/**
 * An empty feed as a pond. Pull the float back like a catapult and let go:
 * the line sails out, the float bobs, dips, and something comes up. A fish if
 * there is news, an old boot if there is not. Every cast catches something.
 */
export function EmptyFeedFishingLine({
  children,
  waiting = 0,
  onCast,
  onCatch,
  bite = 1.2,
  waterColor = '#2a7fb8',
  fishColor = '#ff8a3d',
  floatColor = '#ff3b4e',
  height = 240,
  className,
  style,
  ...schedule
}: EmptyFeedFishingLineProps) {
  const enabled = useEnabled(schedule)
  const grip = useRef<HTMLButtonElement | null>(null)
  const s = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    mode: 'hang' as 'hang' | 'fly' | 'float' | 'reel',
    held: false,
    was: false,
    auto: false,
    t: 0,
    bx: 0, // bend of the rod tip
    by: 0,
    got: '' as '' | 'fish' | (typeof JUNK)[number],
    n: 0,
    rings: [] as number[][], // x, age, size
    drops: [] as number[][], // x, y, vx, vy
    w: 0,
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const top = h - height
    const water = top + height * 0.6
    const rx = 62
    const ry = water - 22
    const tx = rx + 66 + s.bx
    const ty = top + 34 + s.by
    if (s.w !== w) {
      s.w = w
      if (s.mode === 'hang') {
        s.x = tx + (reduced ? 0 : 24)
        s.y = ty + HANG
      }
    }
    const splash = (x: number, k: number) => {
      s.rings.push([x, 0, k], [x, -0.18, k * 0.7])
      if (!reduced) for (let i = 0; i < 12 * k; i++) s.drops.push([x + rand(-5, 5), water, rand(-90, 90) * k, rand(-330, -110) * k])
    }
    const pull = Math.hypot(s.x - tx, s.y - ty)
    let busy = false

    if (s.held) {
      busy = true
      const a = Math.atan2(pointer.y - ty, pointer.x - tx)
      const d = Math.min(Math.hypot(pointer.x - tx, pointer.y - ty), 150)
      s.x = clamp(lerp(s.x, tx + Math.cos(a) * d, Math.min(1, dt * 30)), 8, w - 8)
      s.y = clamp(lerp(s.y, ty + Math.sin(a) * d, Math.min(1, dt * 30)), top + 6, water + 6)
      s.vx = s.vy = 0
    } else if (s.was || s.auto) {
      // the bent rod throws it: the further back, the further out
      const far = Math.max(0, pull - HANG)
      if (s.auto || far > 16) {
        const power = s.auto ? 0.6 : clamp(far / 95, 0.25, 1)
        const to = lerp(tx + 70, w - 34, power)
        s.x = Math.min(s.x, tx + 30)
        s.vy = -230 - power * 110
        const fall = water - Math.min(s.y, ty + 40)
        const g = 900
        const time = (-s.vy + Math.sqrt(s.vy * s.vy + 2 * g * Math.max(10, fall))) / g
        s.y = Math.min(s.y, ty + 40)
        s.vx = (to - s.x) / time
        s.mode = 'fly'
        if (s.got) splash(clamp(s.x, 110, w - 20), 0.8)
        s.got = ''
        if (reduced) {
          s.x = to
          s.y = water
          s.vx = s.vy = 0
        }
      }
      s.auto = false
    }
    s.was = s.held

    if (s.mode === 'hang' && !s.held) {
      // a pendulum on a short line
      const dx = s.x - tx
      const dy = s.y - ty
      const d = Math.hypot(dx, dy) || 1
      s.vy += 1500 * dt
      const tight = d > HANG ? (d - HANG) * 160 : 0
      s.vx -= (dx / d) * tight * dt
      s.vy -= (dy / d) * tight * dt
      const damp = Math.exp(-dt * 2.4)
      // drag along the line kills the bounce, drag across it only slows the swing
      const vr = (s.vx * dx + s.vy * dy) / d
      s.vx = (s.vx - (dx / d) * vr * (1 - Math.exp(-dt * 14))) * damp
      s.vy = (s.vy - (dy / d) * vr * (1 - Math.exp(-dt * 14))) * damp
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (reduced) {
        s.x = tx
        s.y = ty + HANG
      }
      busy = Math.abs(s.vx) + Math.abs(s.vy) > 5 || Math.abs(s.x - tx) > 0.8
      s.t += dt
      if (s.got && s.t < 2.5) busy = true
    } else if (s.mode === 'fly') {
      busy = true
      s.vy += 900 * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (s.y >= water) {
        s.y = water
        s.x = clamp(s.x, 120, w - 24)
        s.mode = 'float'
        s.t = 0
        splash(s.x, 1)
        onCast?.()
      }
    } else if (s.mode === 'float') {
      busy = true
      s.t += dt
      const left = bite - s.t
      s.y = water + Math.sin(s.t * 5) * 2.5
      if (left < 0.42) {
        // something has it
        const k = clamp((0.42 - left) / 0.42, 0, 1)
        if (s.rings.length < 4) s.rings.push([s.x, 0, 0.6])
        s.y = water + 4 + Math.abs(Math.sin(k * 9)) * 15
      }
      if (left <= 0 || reduced) {
        s.got = waiting > 0 ? 'fish' : JUNK[s.n++ % 3]
        s.mode = 'reel'
        s.t = 0
        s.vx = s.x
        splash(s.x, 1.5)
      }
    } else if (s.mode === 'reel') {
      busy = true
      s.t = reduced ? 1 : Math.min(1, s.t + dt * 1.5)
      const e = s.t
      s.x = lerp(s.vx, tx, e * e * (3 - 2 * e))
      s.y = lerp(water, ty + HANG, e) - Math.sin(e * Math.PI) * 74
      if (e === 1) {
        s.mode = 'hang'
        s.t = 0
        s.vx = -170
        s.vy = 0
        onCatch?.(s.got as 'fish')
      }
    }

    // rod tip: pulled by the hand, by the bite, and by whatever hangs on it
    const load = s.held ? clamp((pull - HANG) / 105, 0, 1) : s.mode === 'reel' ? 0.9 * (1 - s.t) + 0.15 : s.got ? 0.22 : 0
    const ang = Math.atan2(s.y - ty, s.x - tx)
    const bx = Math.cos(ang) * load * 34
    const by = Math.sin(ang) * load * 34
    const k = reduced ? 1 : 1 - Math.exp(-dt * 20)
    s.bx = lerp(s.bx, bx, k)
    s.by = lerp(s.by, by, k)
    if (Math.abs(s.bx - bx) + Math.abs(s.by - by) > 0.2) busy = true

    /* paint */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const surf = (x: number) => (reduced ? 0 : Math.sin(x * 0.03 + t * 1.6) * 1.8)
    const pond = () => {
      ctx.beginPath()
      ctx.moveTo(0, h - 14)
      ctx.lineTo(0, water)
      for (let x = 0; x <= w; x += 12) ctx.lineTo(x, water + surf(x))
      ctx.lineTo(w, water)
      ctx.lineTo(w, h - 14)
      ctx.quadraticCurveTo(w, h, w - 14, h)
      ctx.lineTo(14, h)
      ctx.quadraticCurveTo(0, h, 0, h - 14)
      ctx.closePath()
    }
    const line = (x0: number, y0: number, x1: number, y1: number, sag: number) => {
      ctx.strokeStyle = 'rgba(255,255,255,.75)'
      ctx.lineWidth = 1.3
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1)
      ctx.stroke()
    }
    // the float sinks into the water, so it goes under the surface colour
    const tipX = rx + 66 + s.bx
    const tipY = top + 34 + s.by
    const tackle = () => {
    line(tipX, tipY, s.x, s.y - 12, s.mode === 'float' ? 26 : s.mode === 'fly' ? -24 : 0)
    if (s.got && s.mode !== 'float') {
      ctx.save()
      ctx.translate(s.x, s.y + 6)
      ctx.rotate(s.mode === 'reel' ? Math.sin(s.t * 16) * 0.3 : clamp(-(s.x - tx) * 0.02, -0.5, 0.5) + (s.got === 'fish' && s.t < 2.4 ? Math.sin(s.t * 26) * 0.16 * clamp(2.4 - s.t, 0, 1) : 0))
      thing(ctx, s.got, fishColor)
      ctx.restore()
    }
    ctx.save()
    ctx.translate(s.x, s.y)
    if (s.mode === 'hang' || s.held) ctx.rotate(clamp((tx - s.x) * 0.012, -0.8, 0.8))
    bob(ctx, floatColor)
    ctx.restore()
    }
    if (s.mode !== 'hang') tackle()

    const g = ctx.createLinearGradient(0, water, 0, h)
    g.addColorStop(0, 'rgba(255,255,255,.35)')
    g.addColorStop(0.08, 'rgba(255,255,255,.04)')
    g.addColorStop(1, 'rgba(0,8,30,.6)')
    pond()
    ctx.globalAlpha = 0.86
    ctx.fillStyle = waterColor
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.fillStyle = g
    ctx.fill()
    // shapes below: more of them when there is news
    ctx.save()
    ctx.clip()
    ctx.fillStyle = 'rgba(0,14,40,.35)'
    for (let i = 0; i < clamp(waiting, 0, 5); i++) {
      const fx = ((i * 0.37 + 0.35) % 0.8) * w + 40 + Math.sin(t * 0.9 + i * 2) * 26
      const fy = water + 30 + ((i * 29) % 44)
      const dir = Math.cos(t * 0.9 + i * 2) > 0 ? 1 : -1
      ctx.beginPath()
      ctx.ellipse(fx, fy, 17, 6.5, 0, 0, TAU)
      ctx.moveTo(fx - dir * 14, fy)
      ctx.lineTo(fx - dir * 26, fy - 7)
      ctx.lineTo(fx - dir * 26, fy + 7)
      ctx.fill()
    }
    ctx.restore()
    ctx.strokeStyle = '#fff'
    s.rings = s.rings.filter((r) => (r[1] += dt) < 1.1 && !reduced)
    for (const r of s.rings) {
      busy = true
      if (r[1] < 0) continue
      ctx.globalAlpha = (1 - r[1] / 1.1) * 0.7
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.ellipse(r[0], water + 5, r[1] * 62 * r[2], r[1] * 13 * r[2], 0, 0, TAU)
      ctx.stroke()
    }
    ctx.globalAlpha = 0.9
    ctx.fillStyle = '#e6f6ff'
    s.drops = s.drops.filter((d) => d[1] <= water + 2)
    for (const d of s.drops) {
      busy = true
      d[3] += 900 * dt
      d[0] += d[2] * dt
      d[1] += d[3] * dt
      ctx.beginPath()
      ctx.arc(d[0], d[1], 2.1, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    // jetty
    const wood = (x: number, y: number, ww: number, hh: number, dark: number) => {
      ctx.fillStyle = '#9a6a3f'
      ctx.beginPath()
      ctx.roundRect(x, y, ww, hh, 3)
      ctx.fill()
      ctx.fillStyle = `rgba(20,8,0,${dark})`
      ctx.fill()
    }
    wood(16, water - 8, 10, 54, 0.45)
    wood(76, water - 8, 10, 54, 0.45)
    for (let i = 0; i < 4; i++) wood(i * 25 - 1, water - 15, 24, 11, (i % 2) * 0.12)
    ctx.fillStyle = 'rgba(255,255,255,.25)'
    ctx.fillRect(0, water - 15, 99, 1.5)
    // bucket
    ctx.fillStyle = '#7f8ba0'
    ctx.beginPath()
    ctx.moveTo(12, water - 40)
    ctx.lineTo(42, water - 40)
    ctx.lineTo(38, water - 15)
    ctx.lineTo(16, water - 15)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.4)'
    ctx.fillRect(18, water - 38, 4, 22)
    ctx.fillStyle = '#2d3442'
    ctx.beginPath()
    ctx.ellipse(27, water - 40, 15, 4, 0, 0, TAU)
    ctx.fill()

    if (s.mode === 'hang') tackle()
    // rod: thick at the hand, thin at the tip, and it bends
    const midX = lerp(rx, tipX, 0.5) - s.bx * 0.42 - 5
    const midY = lerp(ry, tipY, 0.5) - s.by * 0.42 - 4
    for (const [width, c] of [[6, '#5b3318'], [3.6, '#c98445']] as const) {
      ctx.strokeStyle = c
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(rx, ry)
      ctx.quadraticCurveTo(midX, midY, tipX, tipY)
      ctx.stroke()
    }
    ctx.strokeStyle = '#23262f'
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(rx - 9, ry + 13)
    ctx.lineTo(rx + 5, ry - 7)
    ctx.stroke()
    ctx.fillStyle = '#c3ccda'
    ctx.beginPath()
    ctx.arc(rx + 8, ry - 1, 6.5, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#4b5466'
    ctx.beginPath()
    ctx.arc(rx + 8, ry - 1, 2.6, 0, TAU)
    ctx.fill()

    if (grip.current) grip.current.style.transform = `translate(${s.x - 30}px,${s.y - top - 30}px)`
    return reduced ? s.held || s.mode !== 'hang' : busy
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(
    () => () => {
      s.held = s.was = false
      s.mode = 'hang'
      s.w = 0
    },
    [],
  )

  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
      <div style={{ position: 'relative', height }}>
        {enabled && (
          <button
            ref={grip}
            type="button"
            aria-label="Fishing float. Pull it back and let go to cast"
            onPointerDown={(e) => {
              if (e.button || s.mode !== 'hang') return
              e.currentTarget.setPointerCapture(e.pointerId)
              s.held = s.was = true
              wake()
            }}
            onLostPointerCapture={() => {
              s.held = false
              wake()
            }}
            onClick={(e) => {
              if (e.detail || s.mode !== 'hang') return
              s.auto = true
              wake()
            }}
            style={{ position: 'absolute', left: 0, top: 0, width: 60, height: 60, padding: 0, border: 0, borderRadius: '50%', background: 'none', cursor: 'grab', touchAction: 'none', zIndex: 2 }}
          />
        )}
      </div>
    </AnticHost>
  )
}

function bob(ctx: CanvasRenderingContext2D, color: string) {
  ctx.fillStyle = '#e8edf5'
  ctx.fillRect(-1.2, -17, 2.4, 8)
  ctx.fillStyle = '#fbfbf7'
  ctx.beginPath()
  ctx.arc(0, 0, 10, 0, TAU)
  ctx.fill()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(0, 0, 10, Math.PI, 0)
  ctx.fill()
  ctx.fillStyle = 'rgba(0,0,0,.2)'
  ctx.fillRect(-10, -0.8, 20, 1.6)
  ctx.fillStyle = 'rgba(255,255,255,.7)'
  ctx.beginPath()
  ctx.ellipse(-3.5, -5, 2.4, 1.7, -0.6, 0, TAU)
  ctx.fill()
}

/** Whatever came up, hanging from (0,0). */
function thing(ctx: CanvasRenderingContext2D, kind: string, fish: string) {
  const shape = (color: string, path: () => void) => {
    ctx.fillStyle = color
    ctx.beginPath()
    path()
    ctx.fill()
  }
  ctx.strokeStyle = 'rgba(255,255,255,.8)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, 12)
  ctx.stroke()
  ctx.translate(0, 12)
  if (kind === 'fish') {
    // hangs by the mouth
    shape(fish, () => {
      ctx.moveTo(0, 0)
      ctx.bezierCurveTo(24, 8, 22, 40, 5, 54)
      ctx.lineTo(18, 70)
      ctx.lineTo(0, 63)
      ctx.lineTo(-18, 70)
      ctx.lineTo(-5, 54)
      ctx.bezierCurveTo(-22, 40, -24, 8, 0, 0)
    })
    shape('rgba(255,255,255,.45)', () => {
      ctx.moveTo(0, 2)
      ctx.bezierCurveTo(-20, 10, -20, 38, -4, 52)
      ctx.bezierCurveTo(-9, 36, -9, 14, 0, 2)
    })
    shape('rgba(0,0,0,.16)', () => {
      ctx.moveTo(14, 26)
      ctx.lineTo(30, 38)
      ctx.lineTo(13, 42)
      for (const y of [24, 33, 42]) {
        ctx.moveTo(8, y)
        ctx.arc(4, y, 4, 0, Math.PI)
      }
    })
    shape('#fff', () => ctx.arc(6, 13, 4.6, 0, TAU))
    shape('#111', () => ctx.arc(7, 13, 2.4, 0, TAU))
  } else if (kind === 'boot') {
    shape('#7a4a2b', () => {
      ctx.roundRect(-13, 0, 26, 34, 3)
      ctx.roundRect(-13, 26, 44, 20, [2, 14, 4, 4])
    })
    shape('rgba(255,255,255,.18)', () => ctx.roundRect(-10, 6, 6, 32, 3))
    shape('#33201a', () => ctx.roundRect(-14, 44, 47, 7, 3))
    shape('#a9713f', () => ctx.roundRect(-15, -2, 30, 8, 3))
    ctx.strokeStyle = '#f0ddb8'
    ctx.lineWidth = 2
    ctx.beginPath()
    for (const y of [13, 20, 27]) {
      ctx.moveTo(3, y)
      ctx.lineTo(12, y + 2)
    }
    ctx.stroke()
  } else if (kind === 'can') {
    shape('#b9c2d0', () => ctx.roundRect(-15, 2, 30, 42, 4))
    shape('#4f9d69', () => ctx.rect(-15, 10, 30, 26))
    shape('rgba(255,255,255,.5)', () => ctx.rect(-10, 3, 5, 40))
    shape('rgba(0,0,0,.25)', () => ctx.rect(7, 3, 8, 40))
    shape('#d4dbe6', () => ctx.ellipse(0, 3, 15, 4, 0, 0, TAU))
    shape('#7d8698', () => ctx.ellipse(-7, -5, 11, 4, -0.9, 0, TAU))
  } else {
    shape('#ffd23f', () => {
      ctx.ellipse(2, 34, 25, 17, 0, 0, TAU)
      ctx.moveTo(3, 12)
      ctx.arc(-10, 12, 13, 0, TAU)
      ctx.moveTo(18, 30)
      ctx.lineTo(34, 16)
      ctx.lineTo(27, 38)
    })
    shape('#ff8b2b', () => ctx.ellipse(-25, 15, 8, 4.4, 0.1, 0, TAU))
    shape('rgba(150,80,0,.25)', () => ctx.ellipse(7, 33, 13, 8, -0.2, 0, TAU))
    shape('#1b1b22', () => ctx.arc(-14, 8, 2.4, 0, TAU))
    shape('rgba(255,255,255,.6)', () => ctx.ellipse(-8, 4, 5, 2.6, -0.4, 0, TAU))
  }
}
