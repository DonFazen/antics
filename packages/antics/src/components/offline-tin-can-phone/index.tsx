import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface OfflineTinCanPhoneProps extends AnticProps {
  /** Your offline message, shown above the phone. */
  children?: ReactNode
  /** Is the connection back? The answer then comes down the string. Default `false`. */
  online?: boolean
  /** Called when you shout or pluck, at most once per `throttle`. */
  onCheck?: () => void
  /** Shortest time between two `onCheck` calls, in ms. Default 2000. */
  throttle?: number
  /** What you shout. Default `"HELLO?"`. */
  shout?: string
  /** What comes back once online. Default `"HI THERE!"`. */
  reply?: string
  /** Label colour of the cans. Default `"#e8503a"`. */
  canColor?: string
  /** String colour. Default `"#e7cfa3"`. */
  stringColor?: string
  /** Colours of the letters. */
  letterColors?: string[]
  /** Room for the phone, in px. Default 190. */
  height?: number
  className?: string
  style?: CSSProperties
}

const N = 72 // points along the string
const MAX = 36 // letters lying about
const CW = 68
const CH = 82
const INK = ['#ffd166', '#ff7a90', '#5ee0c0', '#7ab8ff', '#c59bff']

interface Letter {
  c: string
  ink: string
  /** Distance along the string, in points; falls off the far end. */
  at: number
  dir: number
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  loose: boolean
}

/**
 * Two tin cans and a string. Tap a can to shout, or pluck the string: the
 * letters ride the wave across and tumble out of the other can. When the
 * connection is back, an answer comes the other way.
 */
export function OfflineTinCanPhone({
  children,
  online = false,
  onCheck,
  throttle = 2000,
  shout = 'HELLO?',
  reply = 'HI THERE!',
  canColor = '#e8503a',
  stringColor = '#e7cfa3',
  letterColors = INK,
  height = 190,
  className,
  style,
  ...schedule
}: OfflineTinCanPhoneProps) {
  const enabled = useEnabled(schedule)
  const cans = useRef<(HTMLButtonElement | null)[]>([])
  const s = useRef({
    y: new Float64Array(N),
    v: new Float64Array(N),
    // each can: offset from home, its speed, tilt, tilt speed
    can: [new Float64Array(6), new Float64Array(6)],
    held: -1,
    pluck: false,
    letters: [] as Letter[],
    last: -1e9,
    due: 0, // a shout waiting for the next frame: 1 left to right, -1 back
  }).current

  const say = (dir: number) => {
    s.due = dir
    wake()
  }
  const check = () => {
    const now = performance.now()
    if (now - s.last < throttle) return
    s.last = now
    onCheck?.()
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const { y, v, can, letters } = s
    const top = h - height
    const mid = top + height * 0.44
    const floor = h - 12
    const home = Math.min(140, w * 0.23)
    const cx = (i: number) => (i ? w - home : home) + can[i][0]
    const cy = (i: number) => mid + can[i][1]

    if (s.due) {
      const dir = s.due
      s.due = 0
      const text = dir > 0 ? shout : reply
      const inks = letterColors.length ? letterColors : INK
      ;[...text].forEach((c, i) => {
        if (c === ' ') return
        const l: Letter = { c, ink: inks[i % inks.length], at: -i * 6.5 - 1, dir, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, loose: reduced }
        if (reduced) {
          l.x = (dir > 0 ? w - home - 26 : home - 40) + ((i * 21) % 90) - 20
          l.y = floor - 9 - ((i / 4) | 0) * 18
        }
        letters.push(l)
      })
      letters.splice(0, letters.length - MAX)
      if (!reduced) {
        const from = dir > 0 ? 0 : 1
        can[from][2] -= dir * 260
        can[from][5] += dir * 7
        for (let i = 1; i < 14; i++) v[dir > 0 ? i : N - 1 - i] -= Math.sin((i / 14) * Math.PI) * 1300
      }
    }

    let busy = 0
    if (!reduced) {
      for (let i = 0; i < 2; i++) {
        const c = can[i]
        if (s.held === i) {
          const tx = clamp(pointer.x - (i ? w - home : home), i ? -w * 0.25 : 40 - home, i ? home - 40 : w * 0.25)
          const ty = clamp(pointer.y - mid, -mid + 40, floor - mid - CH / 2)
          c[2] = (tx - c[0]) * 14
          c[3] = (ty - c[1]) * 14
          c[5] += (pointer.vx * 0.004 - c[4] * 4) * dt * 20
        }
        c[2] += (-c[0] * (s.held === i ? 0 : 190) - c[2] * 7) * dt
        c[3] += (-c[1] * (s.held === i ? 0 : 190) - c[3] * 7) * dt
        c[5] += (-c[4] * 220 - c[5] * 9) * dt
        c[0] += c[2] * dt
        c[1] += c[3] * dt
        c[4] += c[5] * dt
        busy = Math.max(busy, Math.abs(c[2]), Math.abs(c[3]), Math.abs(c[5]) * 20)
      }
    }
    const x0 = cx(0) + CW / 2
    const x1 = cx(1) - CW / 2
    const step = (x1 - x0) / (N - 1)
    if (!reduced) {
      const k = clamp(Math.round((pointer.x - x0) / step), 4, N - 5)
      for (let n = 0; n < 6; n++) {
        const q = dt / 6
        const pull = s.pluck ? clamp(pointer.y - lerp(cy(0), cy(1), k / (N - 1)), -height * 0.4, height * 0.45) : 0
        if (s.pluck) for (let i = 1; i < N - 1; i++) {
          y[i] = lerp(y[i], pull * (i < k ? i / k : (N - 1 - i) / (N - 1 - k)), 0.25)
          v[i] = 0
        }
        else {
          for (let i = 1; i < N - 1; i++) v[i] += ((y[i - 1] + y[i + 1] - 2 * y[i]) * 5200 - v[i] * 2.2 - y[i] * 30) * q
          for (let i = 1; i < N - 1; i++) y[i] += v[i] * q
        }
      }
      for (let i = 1; i < N - 1; i += 3) busy = Math.max(busy, Math.abs(v[i]) * 0.4)
    }

    for (const l of letters) {
      if (!l.loose) {
        busy = 99
        l.at += dt * 74
        if (l.at >= N - 1) {
          // out of the open end of the far can
          const i = l.dir > 0 ? 1 : 0
          l.loose = true
          l.x = cx(i) + l.dir * (CW / 2 + 4)
          l.y = cy(i) + rand(-14, 10)
          l.vx = l.dir * rand(5, 190)
          l.vy = rand(-260, -90)
          l.va = rand(-9, 9)
          can[i][2] += l.dir * 70
          can[i][5] += rand(-2.5, 2.5)
        } else {
          const p = clamp(l.dir > 0 ? l.at : N - 1 - l.at, 0, N - 1)
          const i = Math.min(N - 2, p | 0)
          l.x = x0 + p * step
          l.y = lerp(cy(0), cy(1), p / (N - 1)) + lerp(y[i], y[i + 1], p - i) - 13 - Math.abs(Math.sin(l.at * 0.35)) * 7
          l.a = Math.sin(l.at * 0.35) * 0.3
          continue
        }
      }
      if (reduced || (l.vy === 0 && l.vx === 0 && l.va === 0)) continue
      busy = 99
      l.vy += 1300 * dt
      l.x += l.vx * dt
      l.y += l.vy * dt
      l.a += l.va * dt
      if (l.x < 10 || l.x > w - 10) {
        l.x = clamp(l.x, 10, w - 10)
        l.vx *= -0.5
      }
      let ground = floor - 9
      for (const o of letters) if (o !== l && o.loose && !o.vy && !o.vx && Math.abs(o.x - l.x) < 14 && o.y > l.y + 4) ground = Math.min(ground, o.y - 18)
      if (l.y > ground && l.vy > 0) {
        l.y = Math.max(ground, l.y - 6)
        l.vy *= -0.32
        l.vx *= 0.6
        l.va *= 0.5
        if (Math.abs(l.vy) < 40) l.vx = l.vy = l.va = 0
      }
    }

    ctx.clearRect(0, 0, w, h)
    // string, with a knot of slack shading
    ctx.lineJoin = 'round'
    for (const [off, width, tone] of [[1.5, 3.4, 'rgba(0,0,0,.35)'], [0, 2.6, stringColor]] as const) {
      ctx.beginPath()
      for (let i = 0; i < N; i++) ctx.lineTo(x0 + i * step, lerp(cy(0), cy(1), i / (N - 1)) + y[i] + off)
      ctx.lineWidth = width
      ctx.strokeStyle = tone
      ctx.stroke()
    }
    for (let i = 0; i < 2; i++) drawCan(ctx, cx(i), cy(i), can[i][4], i ? 1 : -1, canColor)
    ctx.font = '900 24px ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(8,10,16,.75)'
    for (const l of letters) {
      if (!l.loose && l.at < 0) continue
      ctx.save()
      ctx.translate(l.x, l.y)
      ctx.rotate(l.a)
      ctx.strokeText(l.c, 0, 0)
      ctx.fillStyle = l.ink
      ctx.fillText(l.c, 0, 0)
      ctx.restore()
    }
    cans.current.forEach((b, i) => {
      if (b) b.style.transform = `translate(${cx(i) - CW / 2}px,${cy(i) - top - CH / 2}px)`
    })
    return !reduced && (s.held >= 0 || s.pluck || busy > 2)
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (online && enabled) say(-1)
  }, [online, enabled])

  const grab = (i: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button) return
      e.currentTarget.setPointerCapture(e.pointerId)
      s.held = i
      wake()
    },
    onLostPointerCapture: () => {
      s.held = -1
      wake()
    },
    onClick: () => {
      say(i ? -1 : 1)
      check()
    },
  })

  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
      <div style={{ position: 'relative', height }}>
        {enabled && (
          <>
            <div
              style={{ position: 'absolute', left: '26%', right: '26%', top: '22%', height: '44%', cursor: 'grab', touchAction: 'none', zIndex: 2 }}
              onPointerDown={(e) => {
                if (e.button) return
                e.currentTarget.setPointerCapture(e.pointerId)
                s.pluck = true
                wake()
              }}
              onLostPointerCapture={() => {
                s.pluck = false
                say(1)
                check()
              }}
            />
            {[0, 1].map((i) => (
              <button
                key={i}
                ref={(b) => {
                  cans.current[i] = b
                }}
                type="button"
                aria-label={i ? 'Listen at the far can' : 'Shout into the can to check the connection'}
                {...grab(i)}
                style={{ position: 'absolute', left: 0, top: 0, width: CW, height: CH, padding: 0, border: 0, borderRadius: 10, background: 'none', cursor: 'pointer', touchAction: 'none', zIndex: 2 }}
              />
            ))}
          </>
        )}
      </div>
    </AnticHost>
  )
}

/** A tin can on its side, open end pointing `side`. */
function drawCan(ctx: CanvasRenderingContext2D, x: number, y: number, tilt: number, side: number, color: string) {
  const r = CH / 2
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.scale(side, 1)
  const tube = (l: number, rr: number) => {
    ctx.beginPath()
    ctx.ellipse(l, 0, 10, r, 0, Math.PI / 2, -Math.PI / 2)
    ctx.ellipse(rr, 0, 10, r, 0, -Math.PI / 2, Math.PI / 2)
    ctx.closePath()
    ctx.fill()
  }
  const metal = ctx.createLinearGradient(0, -r, 0, r)
  ;['#8d96a8', '#f4f7fb', '#b6becd', '#7d8698', '#4d5566'].forEach((c, i) => metal.addColorStop(i / 4, c))
  ctx.fillStyle = metal
  tube(-CW / 2 + 5, CW / 2 - 6)
  ctx.fillStyle = color
  tube(-CW / 2 + 13, CW / 2 - 16)
  const gloss = ctx.createLinearGradient(0, -r, 0, r)
  gloss.addColorStop(0, 'rgba(0,0,0,.28)')
  gloss.addColorStop(0.25, 'rgba(255,255,255,.55)')
  gloss.addColorStop(0.45, 'rgba(255,255,255,0)')
  gloss.addColorStop(1, 'rgba(0,0,0,.5)')
  ctx.fillStyle = gloss
  tube(-CW / 2 + 13, CW / 2 - 16)
  // paper label band
  ctx.strokeStyle = 'rgba(255,255,255,.85)'
  ctx.lineWidth = 3
  for (const lx of [-9, 4]) {
    ctx.beginPath()
    ctx.ellipse(lx, 0, 10, r - 1, 0, -Math.PI / 2, Math.PI / 2)
    ctx.stroke()
  }
  // open end
  ctx.fillStyle = '#10131b'
  ctx.strokeStyle = metal
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.ellipse(CW / 2 - 6, 0, 10, r - 1, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}
