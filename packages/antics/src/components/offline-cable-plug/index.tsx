import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface OfflineCablePlugProps extends AnticProps {
  /** The offline banner the cable hangs from. Keep your own Retry button in it. */
  children?: ReactNode
  /** Is the connection back? The plug then flies in by itself and stays in. Default `false`. */
  online?: boolean
  /** Called when the plug is pushed in while offline. */
  onRetry?: () => void
  /** Milliseconds the plug holds before it is spat out again while offline. Default 700. */
  hold?: number
  /** Room under the banner for the cable, in px. Default 200. */
  height?: number
  /** Cable and plug colour. Default `"#ff9f1c"`. */
  color?: string
  /** Colour of the socket block. Default `"#e8ecf3"`. */
  socketColor?: string
  /** Sparks when it pops out. Default 18. */
  sparks?: number
  /** Spark colour. Default `"#ffe45e"`. */
  sparkColor?: string
  className?: string
  style?: CSSProperties
}

const N = 16
const B = 30 // canvas bleed
const PLUG = 46 // back of the plug to the ends of its prongs

/**
 * A heavy cable dangles from the offline banner. Swing the plug about and push
 * it into the socket: while offline it is spat out with a shower of sparks,
 * and when the connection returns it dives in and stays.
 */
export function OfflineCablePlug({
  children,
  online = false,
  onRetry,
  hold = 700,
  height = 200,
  color = '#ff9f1c',
  socketColor = '#e8ecf3',
  sparks = 18,
  sparkColor = '#ffe45e',
  className,
  style,
  ...schedule
}: OfflineCablePlugProps) {
  const enabled = useEnabled(schedule)
  const grip = useRef<HTMLButtonElement | null>(null)
  const s = useRef({
    x: new Float64Array(N),
    y: new Float64Array(N),
    ox: new Float64Array(N),
    oy: new Float64Array(N),
    w: 0,
    a: 1.5, // which way the plug points
    held: false,
    fly: false, // on its way to the socket without a hand
    armed: true, // has to leave the socket before it can go in again
    inn: 0, // seconds it has been in, 0 = out
    calm: 0, // seconds since it last really moved
    slow: false, // small swings die out sooner
    kick: 0, // socket recoil
    glow: 0, // current running down the cable
    bits: [] as number[][], // x, y, vx, vy, life
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const { x, y, ox, oy } = s
    const e = N - 1
    const top = h - B - height
    const ax = B + 44
    const sx = w - B - 74 // mouth of the socket
    const sy = top + height * 0.52
    const seg = (Math.hypot(sx - PLUG - ax, sy - top) * 1.22) / e
    if (s.w !== w) {
      const f = s.w ? 0 : 60
      for (let i = 0; i < N; i++) {
        const k = i / e
        x[i] = ox[i] = ax + (w * 0.42 - ax) * k + f * k
        y[i] = oy[i] = top + Math.sin(k * 2.2) * height * 0.8
      }
      s.w = w
    }
    const spit = () => {
      s.inn = 0
      s.armed = s.fly = false
      if (reduced) return
      ox[e] = x[e] + 15
      oy[e] = y[e] + 7
      s.kick = 1
      for (let i = 0; i < sparks; i++) s.bits.push([sx - 2, sy, rand(-420, -40), rand(-330, 160), rand(0.3, 0.8)])
    }
    const plugIn = () => {
      s.inn = 0.001
      s.fly = s.held = false
      s.kick = 0.6
      if (!online) onRetry?.()
    }

    if (reduced) {
      const there = s.held && Math.hypot(pointer.x - sx, pointer.y - sy) < 70
      if ((s.fly || online || there) && !s.inn) plugIn()
      else if (s.inn && !online && (s.inn += dt) * 1000 > hold) s.inn = 0
      s.fly = false
      const ex = s.inn ? sx - PLUG + 17 : s.held ? pointer.x - 18 : lerp(ax, sx, 0.45)
      const ey = s.inn ? sy : s.held ? pointer.y : top + height * 0.7
      for (let i = 0; i < N; i++) {
        const k = i / e
        x[i] = lerp(ax, ex, k)
        y[i] = lerp(top, ey, k) + Math.sin(k * Math.PI) * height * 0.25
      }
      s.a = s.inn || s.held ? 0 : 1.2
    }

    let busy = 0
    const n = reduced ? 0 : Math.ceil(dt * 120)
    const q = dt / n || 0
    for (let k = 0; k < n; k++) {
      for (let i = 1; i < N; i++) {
        const drag = Math.exp(-q * (s.slow ? 9 : i === e ? 1.6 : 2.6))
        const vx = clamp((x[i] - ox[i]) * drag, -24, 24)
        const vy = clamp((y[i] - oy[i]) * drag, -24, 24)
        ox[i] = x[i]
        oy[i] = y[i]
        x[i] += vx
        y[i] += vy + 2200 * q * q
      }
      if (s.fly) {
        x[e] += clamp((sx - PLUG - x[e]) * 0.12, -9, 9)
        y[e] += clamp((sy - y[e]) * 0.16, -9, 9) - 2200 * q * q
      }
      for (let it = 0; it < 22; it++) {
        x[0] = ax
        y[0] = top - 6
        if (s.inn) {
          x[e] = lerp(x[e], sx - PLUG + 17, 0.3)
          y[e] = lerp(y[e], sy, 0.3)
        } else if (s.held) {
          x[e] = lerp(x[e], pointer.x - Math.cos(s.a) * 18, 0.6)
          y[e] = lerp(y[e], pointer.y - Math.sin(s.a) * 18, 0.6)
        }
        for (let i = e; i--; ) {
          const dx = x[i + 1] - x[i]
          const dy = y[i + 1] - y[i]
          const d = Math.hypot(dx, dy) || 1
          if (d < seg) continue
          const share = i === 0 ? 0 : i === e - 1 ? 0.86 : 0.5 // the plug is the heavy end
          const c = (d - seg) / d
          x[i] += dx * c * share
          y[i] += dy * c * share
          x[i + 1] -= dx * c * (1 - share)
          y[i + 1] -= dy * c * (1 - share)
        }
      }
      // the cable resists kinks, so slack lies in a loop
      for (let i = 0; i < e - 1; i++) {
        const dx = x[i + 2] - x[i]
        const dy = y[i + 2] - y[i]
        const d = Math.hypot(dx, dy) || 1
        const c = (Math.max(0, seg * 1.86 - d) / d) * 0.16
        if (i) {
          x[i] -= dx * c
          y[i] -= dy * c
        }
        x[i + 2] += dx * c
        y[i + 2] += dy * c
      }
      // the plug lies down on the floor of the box and stays inside it
      const floor = h - B - 26
      for (let i = 1; i < N; i++)
        if (y[i] > floor) {
          y[i] = floor
          ox[i] = lerp(ox[i], x[i], 0.15)
        }
      x[e] = clamp(x[e], B, w - B)
    }
    for (let i = 1; i < N; i++) busy = Math.max(busy, Math.abs(x[i] - ox[i]) + Math.abs(y[i] - oy[i]))

    s.slow = busy < 0.45
    s.calm = busy < 0.3 && !s.held && !s.fly ? s.calm + dt : 0
    const near = clamp(1 - Math.hypot(sx - PLUG - x[e], sy - y[e]) / 170, 0, 1)
    const hang = Math.atan2(y[e] - y[e - 2], x[e] - x[e - 2])
    // it swings freely, but turns to face the socket as you bring it close
    const want = s.inn ? 0 : lerp(hang, 0, s.held || s.fly ? clamp(near * 2.2, 0, 1) : 0)
    let turn = want - s.a
    turn -= Math.round(turn / TAU) * TAU
    if (!reduced) s.a += turn * Math.min(1, dt * 16)
    const tipX = x[e] + Math.cos(s.a) * PLUG
    const tipY = y[e] + Math.sin(s.a) * PLUG
    const gap = Math.hypot(tipX - sx, tipY - sy)
    if (gap > 60) s.armed = true
    if (!reduced && !s.inn && s.armed && (s.held || s.fly) && gap < (s.held ? 30 : 16)) plugIn()
    if (online && !s.inn && !s.held && s.armed) s.fly = true
    if (s.inn && !reduced) {
      s.inn += dt
      if (!online && s.inn * 1000 > hold) spit()
    }
    s.kick *= Math.exp(-dt * 9)
    s.glow = s.inn && online ? s.glow + dt : 0

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const shake = Math.sin(s.kick * 30) * s.kick * 5

    // cable: dark edge, colour, light along the top
    const cable = (width: number, style: string, off = 0) => {
      ctx.beginPath()
      ctx.moveTo(x[0], y[0] + off)
      for (let i = 1; i < e; i++) ctx.quadraticCurveTo(x[i], y[i] + off, (x[i] + x[i + 1]) / 2, (y[i] + y[i + 1]) / 2 + off)
      ctx.lineTo(x[e] + Math.cos(s.a) * 6, y[e] + Math.sin(s.a) * 6 + off)
      ctx.lineWidth = width
      ctx.strokeStyle = style
      ctx.stroke()
    }
    cable(9, color)
    cable(9, 'rgba(0,0,0,.42)')
    cable(6.5, color)
    cable(1.8, 'rgba(255,255,255,.5)', -1.6)
    if (s.glow && s.glow < 2.2 && !reduced) {
      ctx.setLineDash([26, 900])
      ctx.lineDashOffset = -s.glow * 700
      cable(5, '#fff')
      ctx.setLineDash([])
    }
    // gland where the cable leaves the banner
    ctx.fillStyle = '#2b303c'
    ctx.beginPath()
    ctx.roundRect(ax - 11, top - 3, 22, 13, 4)
    ctx.fill()

    // plug
    ctx.save()
    ctx.translate(x[e], y[e])
    ctx.rotate(s.a)
    const metal = ctx.createLinearGradient(0, -10, 0, 10)
    metal.addColorStop(0, '#fff')
    metal.addColorStop(1, '#7b8496')
    ctx.fillStyle = metal
    ctx.fillRect(28, -9.5, 18, 5)
    ctx.fillRect(28, 4.5, 18, 5)
    const body = () => {
      ctx.beginPath()
      ctx.roundRect(-9, -5.5, 12, 11, 3)
      ctx.roundRect(1, -13, 25, 26, 8)
      ctx.roundRect(24, -17, 7, 34, 3)
      ctx.fill()
    }
    ctx.fillStyle = color
    body()
    const shade = ctx.createLinearGradient(0, -16, 0, 16)
    shade.addColorStop(0, 'rgba(255,255,255,.5)')
    shade.addColorStop(0.35, 'rgba(255,255,255,0)')
    shade.addColorStop(1, 'rgba(0,0,0,.4)')
    ctx.fillStyle = shade
    body()
    ctx.fillStyle = 'rgba(0,0,0,.22)'
    for (let i = 0; i < 3; i++) ctx.fillRect(7 + i * 5, -8, 2, 16)
    ctx.restore()

    // socket block, drawn over the prongs so they really go in
    ctx.save()
    ctx.translate(sx + shake, sy)
    ctx.fillStyle = '#3a4152' // conduit up to the banner
    ctx.fillRect(31, top - sy, 13, sy - top)
    ctx.fillStyle = 'rgba(255,255,255,.16)'
    ctx.fillRect(33.5, top - sy, 2.5, sy - top)
    ctx.fillStyle = '#12151d'
    ctx.beginPath()
    ctx.roundRect(-4, -22, 14, 44, 4)
    ctx.fill()
    const box = ctx.createLinearGradient(0, -36, 0, 36)
    box.addColorStop(0, 'rgba(255,255,255,.35)')
    box.addColorStop(0.2, 'rgba(255,255,255,0)')
    box.addColorStop(1, 'rgba(20,26,44,.35)')
    ctx.beginPath()
    ctx.roundRect(4, -36, 66, 72, 12)
    for (const f of [socketColor, box]) {
      ctx.fillStyle = f
      ctx.fill()
    }
    ctx.strokeStyle = 'rgba(0,0,0,.25)'
    ctx.lineWidth = 1
    ctx.stroke()
    const lit = s.inn ? (online ? '#2ee66b' : '#ffb020') : '#ff4d5e'
    ctx.fillStyle = lit
    ctx.shadowColor = lit
    ctx.shadowBlur = 12
    ctx.beginPath()
    ctx.arc(54, -21, 4.5, 0, TAU)
    ctx.fill()
    ctx.shadowBlur = s.inn ? 14 : 0
    ctx.fillStyle = s.inn ? lit : 'rgba(20,26,44,.45)'
    ctx.beginPath()
    for (const [i, j] of [[40, -12], [27, 7], [36, 7], [32, 23], [47, 2], [38, 2]]) ctx.lineTo(i, j)
    ctx.fill()
    ctx.restore()

    ctx.lineWidth = 2.4
    ctx.strokeStyle = sparkColor
    s.bits = s.bits.filter((p) => (p[4] -= dt) > 0)
    for (const p of s.bits) {
      p[3] += 900 * dt
      p[0] += p[2] * dt
      p[1] += p[3] * dt
      ctx.globalAlpha = Math.min(1, p[4] * 3)
      ctx.beginPath()
      ctx.moveTo(p[0], p[1])
      ctx.lineTo(p[0] - p[2] * 0.03, p[1] - p[3] * 0.03)
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    const mx = x[e] + Math.cos(s.a) * 14 - B
    const my = y[e] + Math.sin(s.a) * 14 - (h - B - height)
    if (grip.current) grip.current.style.transform = `translate(${mx.toFixed(1)}px,${my.toFixed(1)}px) rotate(${s.a.toFixed(3)}rad)`
    if (reduced) return s.held || (s.inn > 0 && !online)
    return s.held || s.fly || (busy > 0.05 && s.calm < 1.5) || s.bits.length > 0 || s.kick > 0.02 || (s.inn > 0 && !online) || (s.glow > 0 && s.glow < 2.3) || Math.abs(turn) > 0.02
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    // losing the connection again drops the plug out
    if (!online && s.inn) s.inn = 9
    s.armed = true
    wake()
  }, [online])

  return (
    <AnticHost canvasRef={ref} bleed={[50, B, B, B]} className={className} style={style}>
      {children}
      <div style={{ position: 'relative', height }}>
        {enabled && (
          <button
            ref={grip}
            type="button"
            aria-label={online ? 'Plug, connected' : 'Push the plug into the socket to retry'}
            onPointerDown={(e) => {
              if (e.button || (s.inn && !online)) return
              e.currentTarget.setPointerCapture(e.pointerId)
              s.held = true
              s.fly = false
              if (s.inn) s.armed = false
              s.inn = 0
              wake()
            }}
            onLostPointerCapture={() => {
              s.held = false
              s.armed = true
              wake()
            }}
            onClick={(e) => {
              if (e.detail) return // keyboard only; a mouse drags it
              s.fly = s.armed = true
              wake()
            }}
            style={{
              position: 'absolute',
              left: -36,
              top: -28,
              width: 72,
              height: 56,
              padding: 0,
              border: 0,
              borderRadius: 14,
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
