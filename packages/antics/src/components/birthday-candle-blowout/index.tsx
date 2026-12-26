import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface BirthdayCandleBlowoutProps extends AnticProps {
  /** The card the candles stand on. */
  children: ReactNode
  /** Number of candles, 1 to 15. Default 7. */
  candles?: number
  /** Candle height in px. Default 46. */
  height?: number
  /** Candle colours, repeated in turn. */
  colors?: string[]
  /** Flame colour. Default `"#ff9f1c"`. */
  flame?: string
  /** Colour of the icing along the top edge. Default `"#fff1f5"`. */
  icing?: string
  /** Seconds before the candles light themselves again. 0 leaves them out until `resetKey` changes. Default 5. */
  relight?: number
  /** Change it to light every candle now. */
  resetKey?: string | number
  /** Called when the last candle goes out. */
  onWish?: () => void
  className?: string
  style?: CSSProperties
}

interface Candle {
  /** 0 out, 1 lit; in between while it dies or catches. */
  fire: number
  lit: boolean
  lean: number
  vlean: number
  smoke: number
}
interface Puff {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  age: number
  life: number
  /** Colour of a sparkle; smoke has none. */
  star: string
}

const COLORS = ['#ff5d8f', '#4cc9f0', '#ffd166', '#80ed99', '#b794f6']
const TOP = 150 // canvas reach above the card
const SIDE = 70
const { abs, exp, max, min, sin } = Math

/**
 * Birthday candles standing in icing on the top edge of a card. Whip the
 * cursor across to blow them out. When the last one dies, the wish goes up.
 */
export function BirthdayCandleBlowout({
  children,
  candles = 7,
  height = 46,
  colors = COLORS,
  flame = '#ff9f1c',
  icing = '#fff1f5',
  relight = 5,
  resetKey,
  onWish,
  className,
  style,
  ...schedule
}: BirthdayCandleBlowoutProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    c: [] as Candle[],
    puffs: [] as Puff[],
    px: -1e4,
    py: 0,
    out: 0, // seconds since the last flame died
    wished: false,
    blow: -1, // candles still to blow out one by one, from the keyboard
    wait: 0,
  }).current
  const n = clamp(Math.round(candles), 1, 15)

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const { c, puffs } = s
    ctx.clearRect(0, 0, w, h)
    while (c.length < n) c.push({ fire: 1, lit: true, lean: 0, vlean: 0, smoke: 0 })
    c.length = n
    const gap = (w - SIDE * 2) / (n + 0.4)
    const at = (i: number) => SIDE + gap * (i + 0.7)
    const wick = (i: number) => TOP - height * (i % 2 ? 0.9 : 1) - 7

    /* breath: how hard the pointer moves through the flames */
    const speed = min(2600, Math.hypot(pointer.vx, pointer.vy))
    const x0 = min(s.px, pointer.x) - 12
    const x1 = max(s.px, pointer.x) + 12
    const level = pointer.y > TOP - height - 62 && pointer.y < TOP + 6 && s.px > -1e3
    if (s.blow >= 0 && (s.wait -= dt) <= 0) {
      if (s.blow < n) put(s.blow++)
      if (s.blow >= n) s.blow = -1
      s.wait = reduced ? 0 : 0.11
    }
    for (let i = 0; i < n; i++) {
      const x = at(i)
      if (level && x > x0 && x < x1) {
        c[i].vlean += clamp(pointer.vx, -1400, 1400) * 0.02
        if (speed > 260) put(i, pointer.vx)
      }
    }
    s.px = pointer.x
    s.py = pointer.y

    /* candles */
    const glow = ctx.createLinearGradient(0, TOP - height - 40, 0, TOP + 30)
    glow.addColorStop(0, 'rgba(255,255,255,0)')
    let lit = 0
    let moving = 0
    for (let i = 0; i < n; i++) {
      const k = c[i]
      const x = at(i)
      const y = wick(i) + 7
      if (k.lit) lit++
      k.fire = reduced ? +k.lit : clamp(k.fire + (k.lit ? dt * 3 : -dt * 7), 0, 1)
      const wind = level ? clamp((x - pointer.x) / 40, -1, 1) * max(0, 1 - abs(x - pointer.x) / 50) * 0.55 : 0
      k.vlean += ((wind - k.lean) * 130 - k.vlean * 9) * dt
      k.lean = clamp(k.lean + k.vlean * dt, -1.3, 1.3)
      moving = max(moving, k.fire)

      const W = clamp(gap * 0.3, 5, 11)
      ctx.fillStyle = colors[i % colors.length] || '#fff'
      ctx.beginPath()
      ctx.roundRect(x - W / 2, y, W, TOP + 6 - y, 2.5)
      ctx.save()
      ctx.fill()
      ctx.clip()
      ctx.strokeStyle = 'rgba(255,255,255,.75)'
      ctx.lineWidth = 3
      ctx.beginPath()
      for (let q = y - 6; q < TOP + 14; q += 11) {
        ctx.moveTo(x - W, q + W)
        ctx.lineTo(x + W, q - W)
      }
      ctx.stroke()
      ctx.fillStyle = 'rgba(0,0,30,.2)'
      ctx.fillRect(x + W * 0.16, y, W, height + 9)
      ctx.restore()
      ctx.strokeStyle = '#3b2f3a'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x, y - 4, x + 1.5, y - 7)
      ctx.stroke()
      if (k.fire) fire(ctx, x + 1, y - 4, k, reduced ? 0 : t * (9 + (i % 3)) + i * 2)
      else if (k.smoke > 0) {
        // a wisp from the wick, with a last ember
        k.smoke -= dt
        ctx.fillStyle = `rgba(255,120,40,${clamp(k.smoke, 0, 1)})`
        ctx.beginPath()
        ctx.arc(x + 1.5, y - 7, 1.8, 0, 7)
        ctx.fill()
        if (!reduced && Math.random() < dt * 45) puff(x + 1.5, y - 9, rand(-3, 3), rand(-52, -40), rand(1, 1.8), 1.8)
      }
    }
    frost(ctx, w, gap)

    /* the wish */
    if (lit) s.out = 0
    else {
      s.out += dt
      if (!s.wished && s.out > 0.35) {
        s.wished = true
        if (!reduced)
          for (let i = 0; i < 70; i++) {
            const x = at(i % n)
            puff(x, wick(i % n), rand(-70, 70), rand(-330, -90), rand(2.5, 5.5), rand(0.9, 1.9), colors[i % colors.length] || flame)
          }
        onWish?.()
      }
      if (relight > 0 && s.out > relight) light()
    }

    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]
      p.age += dt
      const a = 1 - p.age / p.life
      if (a <= 0) {
        puffs.splice(i, 1)
        continue
      }
      if (p.star) {
        p.vy += 190 * dt
        p.vx *= exp(-dt)
      } else {
        p.vx += sin(t * 3 + p.y * 0.06) * 60 * dt
        p.r += dt * 3.4
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = p.star ? min(1, a * 2) : a * 0.3
      ctx.fillStyle = p.star || '#c3cbd9'
      ctx.beginPath()
      if (p.star) {
        const r = p.r * (0.7 + 0.3 * sin(t * 14 + i))
        ctx.moveTo(p.x, p.y - r * 1.6)
        for (let q = 1; q < 8; q++) {
          const d = q % 2 ? r * 0.42 : r * 1.6
          ctx.lineTo(p.x + d * sin((q * Math.PI) / 4), p.y - d * Math.cos((q * Math.PI) / 4))
        }
      } else ctx.arc(p.x, p.y, p.r, 0, 7)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    if (reduced) return s.blow >= 0 || (!lit && (!s.wished || relight > 0))
    return moving > 0 || puffs.length > 0 || !s.wished || relight > 0
  }

  const puff = (x: number, y: number, vx: number, vy: number, r: number, life: number, star = '') => {
    if (s.puffs.length < 260) s.puffs.push({ x, y, vx, vy, r, age: 0, life, star })
  }
  const put = (i: number, push = 500) => {
    const k = s.c[i]
    if (!k?.lit) return
    k.lit = false
    k.smoke = 2.2
    k.vlean += clamp(push, -900, 900) * 0.02
  }
  const light = () => {
    for (const k of s.c) k.lit = true
    s.wished = false
    s.out = 0
  }

  const fire = (ctx: CanvasRenderingContext2D, x: number, y: number, k: Candle, t: number) => {
    const f = k.fire
    const lean = k.lean + sin(t) * 0.05
    const tall = 25 * f * (1 + sin(t * 1.7) * 0.06 - abs(k.lean) * 0.25)
    ctx.save()
    ctx.translate(x, y)
    const g = ctx.createRadialGradient(0, -9, 1, 0, -9, 34)
    g.addColorStop(0, flame)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.globalAlpha = 0.32 * f
    ctx.fillStyle = g
    ctx.fillRect(-34, -43, 68, 68)
    const tongue = (r: number, l: number, fill: string) => {
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.moveTo(lean * l * 0.95, -l)
      ctx.bezierCurveTo(r + lean * l * 0.35, -l * 0.5, r * 1.15, 1, 0, 1.5)
      ctx.bezierCurveTo(-r * 1.15, 1, -r + lean * l * 0.35, -l * 0.5, lean * l * 0.95, -l)
      ctx.fill()
    }
    ctx.globalAlpha = 0.95
    tongue(6.6 * f, tall, flame)
    tongue(4.4 * f, tall * 0.7, '#ffe27a')
    tongue(2.4 * f, tall * 0.42, '#fffdf2')
    ctx.restore()
  }

  /** Icing piped along the top edge, running over it in drips. */
  const frost = (ctx: CanvasRenderingContext2D, w: number, gap: number) => {
    const r = w - SIDE
    const trace = (o: number) => {
      ctx.beginPath()
      ctx.moveTo(SIDE + 2, TOP - 5 + o)
      const drips = max(3, Math.round((w - SIDE * 2) / 34))
      const step = (r - SIDE + 8) / drips
      ctx.quadraticCurveTo(SIDE - 5, TOP - 4 + o, SIDE - 4, TOP + 8 + o)
      for (let i = 0; i < drips; i++) {
        const x = SIDE - 4 + i * step
        const d = [15, 8, 20, 10, 13][i % 5]
        ctx.bezierCurveTo(x + 1, TOP + d + 7 + o, x + step * 0.62, TOP + d + 7 + o, x + step * 0.66, TOP + 7 + o)
        ctx.quadraticCurveTo(x + step * 0.82, TOP + 1 + o, x + step, TOP + 7 + o)
      }
      ctx.quadraticCurveTo(r + 5, TOP - 4 + o, r - 2, TOP - 5 + o)
      ctx.closePath()
    }
    ctx.fillStyle = 'rgba(0,0,0,.22)'
    trace(3)
    ctx.fill()
    ctx.fillStyle = icing
    trace(0)
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.strokeStyle = 'rgba(255,255,255,.8)'
    ctx.beginPath()
    ctx.moveTo(SIDE + 8, TOP - 1)
    ctx.lineTo(r - 8, TOP - 1)
    ctx.stroke()
    // a blob around the foot of each candle, and a few sprinkles between
    for (let i = 0; i < n; i++) {
      const x = SIDE + gap * (i + 0.7)
      ctx.fillStyle = icing
      ctx.beginPath()
      ctx.ellipse(x, TOP - 4, 10, 5, 0, 0, 7)
      ctx.fill()
      ctx.strokeStyle = colors[(i + 2) % colors.length] || flame
      ctx.beginPath()
      ctx.moveTo(x + gap * 0.42, TOP + 5)
      ctx.lineTo(x + gap * 0.42 + 4, TOP + 2 + (i % 3))
      ctx.stroke()
    }
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) first.current = false
    else light()
    wake()
  }, [resetKey])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
      {enabled && (
        <button
          type="button"
          aria-label="Blow out the candles"
          onClick={(e) => {
            if (e.detail) {
              // a tap snuffs the nearest flame
              const x = e.clientX - ref.current!.getBoundingClientRect().left - SIDE
              put(clamp(Math.round((x / (ref.current!.clientWidth - SIDE * 2)) * (n + 0.4) - 0.7), 0, n - 1))
            } else s.blow = 0
            wake()
          }}
          style={{
            position: 'absolute',
            left: 0,
            bottom: '100%',
            width: '100%',
            height: height + 36,
            padding: 0,
            border: 0,
            background: 'none',
            cursor: 'pointer',
            touchAction: 'none',
          }}
        />
      )}
    </AnticHost>
  )
}
