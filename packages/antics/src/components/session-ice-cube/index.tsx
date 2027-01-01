import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, prefersReducedMotion, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SessionIceCubeProps extends AnticProps {
  /** The header or card the cube stands on. */
  children: ReactNode
  /** Seconds until the session ends. The cube melts over exactly this long. Default 300. */
  seconds?: number
  /** Change this to start a fresh cube, for example after signing in again. */
  resetKey?: string | number
  /** Called when the cube is tapped back into shape. Make your keep-alive call here. */
  onKeepAlive?: () => void
  /** Called when it has melted completely. */
  onExpire?: () => void
  /** Called by the button that appears in the puddle. */
  onSignIn?: () => void
  /** Text of that button. Default `"Sign in again"`. */
  signInLabel?: string
  /** Cube size in px. Default 58. */
  size?: number
  /** Ice colour. Default `"#a9e2ff"`. */
  color?: string
  /** Colour of the key frozen inside. Default `"#ffc83d"`. */
  keyColor?: string
  className?: string
  style?: CSSProperties
}

const B = 24

/**
 * An ice cube with a key frozen inside stands on the header and melts at the
 * real speed of the session. Slide it along, or tap it and frost shoots
 * across the bar and freezes it solid again: that is your keep-alive.
 */
export function SessionIceCube({
  children,
  seconds = 300,
  resetKey,
  onKeepAlive,
  onExpire,
  onSignIn,
  signInLabel = 'Sign in again',
  size = 58,
  color = '#a9e2ff',
  keyColor = '#ffc83d',
  className,
  style,
  ...schedule
}: SessionIceCubeProps) {
  const enabled = useEnabled(schedule)
  const [gone, setGone] = useState(false)
  const grip = useRef<HTMLButtonElement | null>(null)
  const s = useRef({
    end: 0,
    x: -1,
    v: 0,
    held: false,
    was: false,
    off: 0,
    frost: 0, // seconds of frost left on the bar
    pop: 0, // squash after freezing
    show: 0, // melt shown on screen, eased towards the real one
    drips: [] as number[][], // x, y, vy
    chips: [] as number[][], // x, y, vx, vy, size, life
    trail: [] as number[][], // x, life
    nextDrip: 0,
    fired: false,
  }).current
  const up = size + 20
  const expire = useRef(onExpire)
  expire.current = onExpire

  const freeze = () => {
    s.end = Date.now() + seconds * 1000
    s.fired = false
    s.frost = 1.6
    s.pop = 1
    s.nextDrip = 0
    for (let i = 0; i < 16; i++) s.chips.push([s.x + rand(-0.5, 0.5) * size, up - rand(0, size), rand(-190, 190), rand(-260, -60), rand(2, 5.5), rand(0.4, 0.9)])
    setGone(false)
    wake()
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const bar = up // the top edge of the bar
    const melt = clamp(1 - (s.end - Date.now()) / (seconds * 1000), 0, 1)
    s.show = reduced ? melt : lerp(s.show, melt, 1 - Math.exp(-dt * 14))
    const m = s.show
    const cw = size * lerp(1, 0.42, m)
    const ch = size * lerp(1, 0.05, m ** 1.25)
    const lo = B + size * 0.62
    const hi = w - B - size * 0.62
    if (s.x < 0) s.x = hi - 10
    // it slides like ice: almost no friction, and it bounces off the ends
    if (s.held) {
      s.v = clamp((pointer.x - s.off - s.x) * 24, -1800, 1800)
      if (Math.abs(s.v) > 60 && (s.trail.length === 0 || Math.abs(s.trail[s.trail.length - 1][0] - s.x) > 5)) s.trail.push([s.x, 1])
    } else s.v *= Math.exp(-dt * (Math.abs(s.v) < 40 ? 5 : 0.9))
    if (reduced) s.x = s.held ? pointer.x - s.off : s.x
    else s.x += s.v * dt
    if (s.x < lo || s.x > hi) {
      s.x = clamp(s.x, lo, hi)
      if (Math.abs(s.v) > 90 && !s.held) for (let i = 0; i < 4; i++) s.chips.push([s.x + Math.sign(s.v) * cw * 0.5, bar - rand(4, ch), -Math.sign(s.v) * rand(20, 120), rand(-160, -40), rand(1.5, 3.5), rand(0.3, 0.6)])
      s.v *= -0.55
    }
    if (!s.held && Math.abs(s.v) > 60 && (s.trail.length === 0 || Math.abs(s.trail[s.trail.length - 1][0] - s.x) > 5)) s.trail.push([s.x, 1])
    if (s.trail.length > 90) s.trail.shift()
    s.frost = Math.max(0, s.frost - dt)
    s.pop = reduced ? 0 : s.pop * Math.exp(-dt * 7)

    // drops run over the edge, faster towards the end
    s.nextDrip -= dt
    if (!reduced && m > 0.06 && s.nextDrip <= 0 && s.drips.length < 8 && melt < 1) {
      s.nextDrip = lerp(2.6, 0.7, m)
      s.drips.push([clamp(s.x + rand(-0.6, 0.6) * size * (0.6 + m), B + 6, w - B - 6), bar + 1, 0])
    }

    ctx.clearRect(0, 0, w, h)
    const frost = s.frost ? clamp(s.frost / 0.9, 0, 1) : 0
    if (frost) {
      // frost races out along the bar
      const reach = (reduced ? 1 : clamp((1.6 - s.frost) * 3.2, 0, 1)) * w
      const g = ctx.createRadialGradient(s.x, bar, 4, s.x, bar, Math.max(10, reach))
      g.addColorStop(0, '#fff')
      g.addColorStop(0.6, color)
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.globalAlpha = frost * 0.9
      ctx.strokeStyle = g
      ctx.lineCap = 'round'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      for (let x = B + 6; x < w - B; x += 13) {
        const d = 9 + ((x * 7.3) % 17)
        const lean = Math.sin(x) * 5
        ctx.moveTo(x, bar)
        ctx.lineTo(x + lean, bar + d)
        for (const f of [0.4, 0.7]) {
          ctx.moveTo(x + lean * f, bar + d * f)
          ctx.lineTo(x + lean * f - 5, bar + d * f + 4)
          ctx.moveTo(x + lean * f, bar + d * f)
          ctx.lineTo(x + lean * f + 5, bar + d * f + 4)
        }
      }
      ctx.moveTo(B + 8, bar)
      ctx.lineTo(w - B - 8, bar)
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    // wet streak
    ctx.fillStyle = color
    for (let i = s.trail.length; i--; ) {
      const t = s.trail[i]
      t[1] -= dt * 0.9
      if (t[1] <= 0) {
        s.trail.splice(i, 1)
        continue
      }
      ctx.globalAlpha = t[1] * 0.45
      ctx.fillRect(t[0] - cw * 0.4, bar - 1.5, cw * 0.8, 2.5)
    }
    ctx.globalAlpha = 1

    // puddle
    const pw = size * (0.55 + m * 0.5)
    const water = ctx.createLinearGradient(0, bar - 6, 0, bar + 4)
    water.addColorStop(0, 'rgba(255,255,255,.75)')
    water.addColorStop(0.4, color)
    ctx.globalAlpha = 0.3 + m * 0.6
    ctx.fillStyle = water
    ctx.beginPath()
    ctx.ellipse(clamp(s.x, B + pw - 6, w - B - pw + 6), bar, pw, 2 + m * 4, 0, 0, TAU)
    ctx.fill()
    for (let i = s.drips.length; i--; ) {
      const d = s.drips[i]
      // it clings to the edge, swells, then falls
      d[2] += (d[1] < bar + 9 ? 22 : 620) * dt
      d[1] += d[2] * dt
      if (d[1] > h - 4) s.drips.splice(i, 1)
      const r = clamp(1 + (d[1] - bar) * 0.3, 1, 3.4)
      ctx.globalAlpha = clamp((h - d[1]) / 30, 0, 0.95)
      ctx.beginPath()
      ctx.arc(d[0], d[1], r, 0, Math.PI)
      ctx.quadraticCurveTo(d[0] - r * 0.6, d[1] - r * 1.4, d[0], d[1] - r * 2.4)
      ctx.quadraticCurveTo(d[0] + r * 0.6, d[1] - r * 1.4, d[0] + r, d[1])
      ctx.fill()
    }
    ctx.globalAlpha = 1

    // the block: soft and rounder as it melts
    const lean = clamp(s.v * -0.0002, -0.12, 0.12)
    const jig = s.pop * Math.cos(s.pop * 18) * 0.16
    ctx.save()
    ctx.translate(s.x, bar)
    ctx.transform(1 + jig, 0, lean, 1 - jig, 0, 0)
    const key = () => {
      ctx.save()
      ctx.translate(0, -Math.max(6, ch * 0.48))
      ctx.rotate(lerp(-0.7, 0, clamp(m * 1.3, 0, 1)))
      ctx.scale(size / 58, (size / 58) * lerp(1, 0.5, m ** 3))
      ctx.strokeStyle = keyColor
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.arc(-9, 0, 6, 0, TAU)
      ctx.moveTo(-3, 0)
      ctx.lineTo(15, 0)
      ctx.moveTo(15, 0)
      ctx.lineTo(15, 5)
      ctx.moveTo(8, 0)
      ctx.lineTo(8, 4)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,.65)'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(-9, -1, 6, 3.4, 5.4)
      ctx.moveTo(-2, -1.4)
      ctx.lineTo(13, -1.4)
      ctx.stroke()
      ctx.restore()
    }
    if (ch <= 5) key()
    else {
      const r = Math.min(ch / 2, cw / 2, lerp(9, 26, m))
      const d = size * 0.17 * (1 - m) // the top and side faces of the block
      const block = () => {
        ctx.beginPath()
        ctx.roundRect(-cw / 2, -ch, cw, ch, [r, r, r * 0.4, r * 0.4])
      }
      ctx.globalAlpha = 0.5
      ctx.fillStyle = color
      block()
      ctx.fill()
      ctx.globalAlpha = 1
      key()
      block()
      const g = ctx.createLinearGradient(-cw / 2, -ch, cw / 2, 0)
      g.addColorStop(0, 'rgba(255,255,255,.75)')
      g.addColorStop(0.32, 'rgba(255,255,255,.12)')
      g.addColorStop(0.6, 'rgba(255,255,255,.02)')
      g.addColorStop(1, 'rgba(30,110,190,.42)')
      ctx.fillStyle = g
      ctx.fill()
      ctx.lineWidth = 1.6
      ctx.strokeStyle = 'rgba(255,255,255,.85)'
      ctx.stroke()
      if (d > 2) {
        // inner edges, so it reads as a thick block
        ctx.strokeStyle = 'rgba(255,255,255,.5)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.roundRect(-cw / 2 + d, -ch + d, cw - d * 2, ch - d * 2, r * 0.6)
        ctx.moveTo(-cw / 2 + 3, -ch + 3)
        ctx.lineTo(-cw / 2 + d + 2, -ch + d + 2)
        ctx.moveTo(cw / 2 - 3, -ch + 3)
        ctx.lineTo(cw / 2 - d - 2, -ch + d + 2)
        ctx.moveTo(-cw / 2 + 3, -2)
        ctx.lineTo(-cw / 2 + d + 2, -d - 1)
        ctx.moveTo(cw / 2 - 3, -2)
        ctx.lineTo(cw / 2 - d - 2, -d - 1)
        ctx.stroke()
      }
      // gloss and trapped bubbles
      ctx.fillStyle = 'rgba(255,255,255,.8)'
      ctx.beginPath()
      ctx.ellipse(-cw * 0.27, -ch * 0.76, cw * 0.05, ch * 0.13, 0.5, 0, TAU)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.55)'
      for (const [bx, by, br] of [[0.26, 0.3, 1.8], [0.3, 0.42, 1.2], [-0.2, 0.22, 1.5], [0.2, 0.7, 1.4]]) {
        ctx.beginPath()
        ctx.arc(cw * bx, -ch * by, br, 0, TAU)
        ctx.fill()
      }
    }
    ctx.restore()

    ctx.fillStyle = '#fff'
    s.chips = reduced ? [] : s.chips.filter((c) => (c[5] -= dt) > 0)
    for (const c of s.chips) {
      c[3] += 700 * dt
      c[0] += c[2] * dt
      c[1] += c[3] * dt
      ctx.globalAlpha = Math.min(0.9, c[5] * 3)
      ctx.save()
      ctx.translate(c[0], c[1])
      ctx.rotate(c[5] * 9)
      ctx.fillRect(-c[4] / 2, -c[4] / 2, c[4], c[4])
      ctx.restore()
    }
    ctx.globalAlpha = 1

    if (grip.current) grip.current.style.transform = `translate(${s.x - B}px,0) translateX(-50%)`
    return !reduced && (s.held || Math.abs(s.v) > 1 || s.frost > 0 || s.pop > 0.01 || s.drips.length > 0 || s.chips.length > 0 || s.trail.length > 0 || Math.abs(s.show - melt) > 0.004)
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    s.end = Date.now() + seconds * 1000
    s.fired = false
    setGone(false)
    wake()
    // it only needs a look now and then: melting is slow. The end counts in a hidden tab too, where nothing is drawn
    const look = () => {
      if (s.fired) return
      if (Date.now() < s.end) return wake()
      s.fired = true
      setGone(true)
      expire.current?.()
    }
    const id = setInterval(look, prefersReducedMotion() ? 1000 : clamp(seconds * 5, 60, 1000))
    return () => clearInterval(id)
  }, [enabled, seconds, resetKey])

  let sx = 0
  let slid = false
  return (
    <AnticHost canvasRef={ref} bleed={[up, B, 34, B]} className={className} style={style}>
      {children}
      {enabled &&
        (gone ? (
          <button
            ref={grip}
            type="button"
            onClick={onSignIn}
            style={{ position: 'absolute', left: 0, top: -52, zIndex: 2, font: '700 13px system-ui,sans-serif', whiteSpace: 'nowrap', padding: '6px 12px', borderRadius: 16, border: '1px solid #fff9', background: color, color: '#0b2740', cursor: 'pointer' }}
          >
            {signInLabel}
          </button>
        ) : (
          <button
            ref={grip}
            type="button"
            aria-label="Session is melting. Press to stay signed in"
            onPointerDown={(e) => {
              if (e.button) return
              e.currentTarget.setPointerCapture(e.pointerId)
              s.held = true
              slid = false
              sx = e.clientX
              s.off = e.clientX - ref.current!.getBoundingClientRect().left - s.x
              wake()
            }}
            onPointerMove={(e) => {
              if (s.held && Math.abs(e.clientX - sx) > 6) slid = true
            }}
            onLostPointerCapture={() => {
              s.held = false
              wake()
            }}
            onClick={() => {
              if (slid) return void (slid = false)
              freeze()
              onKeepAlive?.()
            }}
            style={{ position: 'absolute', left: 0, top: -size - 4, width: size + 14, height: size + 8, padding: 0, border: 0, borderRadius: 12, background: 'none', cursor: 'grab', touchAction: 'none', zIndex: 2 }}
          />
        ))}
    </AnticHost>
  )
}
