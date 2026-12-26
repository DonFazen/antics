import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface GiftBoxRibbonPullProps extends AnticProps {
  /** What is inside. It rises out of the box when it opens. */
  children: ReactNode
  /** Width of the box in px. Default 190. */
  size?: number
  /** Wrapping paper colour. Default `"#5b4bdb"`. */
  color?: string
  /** Ribbon colour. Default `"#ffcf56"`. */
  ribbon?: string
  /** Pattern printed on the paper. Default `"dots"`. */
  pattern?: 'dots' | 'stripes' | 'plain'
  /** Confetti thrown out when it opens. Default 60. */
  confetti?: number
  /** Change it to wrap the box again. */
  resetKey?: string | number
  /** Called when the lid pops off. */
  onOpen?: () => void
  className?: string
  style?: CSSProperties
}

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  spin: number
  hue: number
}

const M = 22 // ribbon nodes after the knot
const TOP = 190
const SIDE = 330
const FOOT = 50
const { abs, atan2, cos, exp, hypot, max, min, PI, sin } = Math

/**
 * A wrapped present. Pull the loose end of its ribbon: the bow slips undone,
 * the lid flies off and whatever you put inside rises out of the box.
 */
export function GiftBoxRibbonPull({
  children,
  size = 190,
  color = '#5b4bdb',
  ribbon = '#ffcf56',
  pattern = 'dots',
  confetti = 60,
  resetKey,
  onOpen,
  className,
  style,
  ...schedule
}: GiftBoxRibbonPullProps) {
  const enabled = useEnabled(schedule)
  const gift = useRef<HTMLDivElement | null>(null)
  const hit = useRef<HTMLButtonElement | null>(null)
  const s = useRef({
    x: new Float64Array(M + 1),
    y: new Float64Array(M + 1),
    ox: new Float64Array(M + 1),
    oy: new Float64Array(M + 1),
    w: 0,
    size: 0,
    held: false,
    auto: 0, // seconds of the automatic pull
    slip: 0, // how much ribbon has come through the knot, 0 to 1
    age: -1, // seconds since it opened, -1 while closed
    lid: { x: 0, y: 0, vx: 0, vy: 0, a: 0, spin: 0 },
    rise: 0,
    vrise: 0,
    told: false,
    bits: [] as Bit[],
  }).current

  const wrap = () => {
    s.w = s.slip = s.auto = s.rise = s.vrise = s.bits.length = 0
    s.age = -1
    s.held = s.told = false
    s.lid = { x: 0, y: 0, vx: 0, vy: 0, a: 0, spin: 0 }
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const { x, y, ox, oy, lid } = s
    const S = size
    const cx = w / 2
    const floor = h - FOOT
    const bodyW = S * 0.88
    const bodyH = S * 0.6
    const rim = floor - bodyH // top of the box
    const lidH = S * 0.2
    const knot = rim - lidH - 5
    const len = S * 0.62 // loose tail
    const give = S * 0.45 // ribbon stored in the bow
    ctx.clearRect(0, 0, w, h)

    // left alone, the tail lies over the lid, hangs down the front and curls out at the end
    const drape = (i: number) => {
      const u = i / M
      return u < 0.3 ? u * 2 : u < 0.72 ? 0.6 + (u - 0.3) * 2.6 : 1.7 - (u - 0.72) * 5
    }
    if (s.w !== w || s.size !== S) {
      if (s.age < 0)
        for (let i = 0, px = cx, py = knot; i <= M; i++) {
          x[i] = ox[i] = px
          y[i] = oy[i] = py
          px += cos(drape(i)) * (len / M)
          py += sin(drape(i)) * (len / M)
        }
      s.w = w
      s.size = S
    }

    /* the pull */
    if (s.held && !pointer.down) s.held = false
    if (s.auto) s.auto += dt
    let px = pointer.x
    let py = pointer.y
    const pull = s.held || s.auto > 0
    if (s.auto) {
      const u = min(1, s.auto / 0.55)
      px = cx + S * (0.45 + 0.75 * u)
      py = knot + S * (0.5 - 0.3 * u)
      if (u === 1) s.auto = 0
    }
    if (pull && s.age < 0) {
      const over = hypot(px - cx, py - knot) - len - s.slip * give
      if (over > 0) s.slip = min(1, s.slip + (over / give) * min(1, dt * 16) + (reduced ? 1 : 0))
    }
    if (s.age < 0) {
      // past halfway the rest comes undone by itself
      if (s.slip > 0.5) s.slip = min(1, s.slip + dt * 3)
      if (s.slip >= 1) {
        s.age = reduced ? 9 : 0 // without motion, skip to the open box
        if (reduced) s.rise = 1
        const away = px < cx ? 1 : -1
        lid.vx = away * S * 1.05
        lid.vy = -640
        lid.spin = away * 5.2
        if (!reduced)
          for (let i = 0; i < confetti; i++)
            s.bits.push({ x: cx + rand(-0.35, 0.35) * S, y: rim, vx: rand(-230, 230), vy: rand(-620, -180), a: rand(0, 6), spin: rand(-9, 9), hue: i })
        onOpen?.()
      }
    }

    /* ribbon */
    const loose = s.age >= 0
    const seg = (len + s.slip * give) / M
    let busy = 0
    const steps = max(1, Math.ceil(dt / 0.008))
    const q = reduced ? 0 : dt / steps
    for (let k = 0; k < steps && q; k++) {
      const drag = exp(-q * (loose ? 2.4 : 8))
      let rx = cx
      let ry = knot
      for (let i = loose ? 0 : 1; i <= M; i++) {
        const vx = clamp((x[i] - ox[i]) * drag, -12, 12)
        const vy = clamp((y[i] - oy[i]) * drag, -12, 12)
        ox[i] = x[i]
        oy[i] = y[i]
        x[i] += vx
        y[i] += vy
        if (loose || pull) y[i] += 1300 * q * q
        else {
          rx += cos(drape(i - 1)) * seg
          ry += sin(drape(i - 1)) * seg
          x[i] += (rx - x[i]) * 140 * q * q
          y[i] += (ry - y[i]) * 140 * q * q
        }
        if (y[i] > floor - 2) {
          y[i] = floor - 2
          x[i] = ox[i] + vx * 0.5
        }
      }
      for (let it = 0; it < 12; it++) {
        if (!loose) {
          x[0] = cx
          y[0] = knot
        }
        if (pull) {
          x[M] = px
          y[M] = py
        }
        for (let i = 0; i < M; i++) {
          const dx = x[i + 1] - x[i]
          const dy = y[i + 1] - y[i]
          const d = hypot(dx, dy) || 1
          const a = !loose && i === 0 ? 0 : 0.5
          const b = pull && i === M - 1 ? 0 : 0.5
          const e = (d - seg) / d
          x[i] += dx * e * a
          y[i] += dy * e * a
          x[i + 1] -= dx * e * b
          y[i + 1] -= dy * e * b
        }
      }
      for (let i = 1; i <= M; i++) busy = max(busy, abs(x[i] - ox[i]) + abs(y[i] - oy[i]))
    }

    /* the lid, the gift and the confetti */
    if (loose) {
      s.age += dt
      if (reduced) lid.y = 1e4
      lid.vy += 1500 * dt
      lid.x += lid.vx * dt
      lid.y += lid.vy * dt
      lid.a += lid.spin * dt
      s.vrise += ((1 - s.rise) * 60 - s.vrise * 7.5) * dt
      s.rise += s.vrise * dt
      if (!s.told && s.rise > 0.9) s.told = true
    }
    const el = gift.current
    if (el) {
      const r = s.rise
      el.style.visibility = loose ? 'visible' : 'hidden'
      el.style.transform = `translate(-50%,${((1 - r) * bodyH * 1.1).toFixed(1)}px) scale(${(0.45 + r * 0.55).toFixed(3)})`
      // whatever is still below the rim is hidden inside the box
      el.style.clipPath = r < 0.85 ? `inset(-40px -40px ${clamp((1 - r) * 100, 0, 100)}% -40px)` : ''
    }

    const squash = loose ? exp(-s.age * 7) * sin(s.age * 28) * 0.07 : pull ? sin(t * 40) * 0.006 * s.slip : 0
    ctx.fillStyle = 'rgba(0,0,0,.35)'
    ctx.beginPath()
    ctx.ellipse(cx, floor, bodyW * 0.56, 8, 0, 0, 7)
    ctx.fill()
    ctx.save()
    ctx.translate(cx, floor)
    ctx.scale(1 + squash, 1 - squash)
    if (loose) {
      // the dark inside, seen over the back rim, and light coming out of it
      ctx.fillStyle = '#17122e'
      ctx.beginPath()
      ctx.ellipse(0, -bodyH, bodyW / 2, 7, 0, PI, 0)
      ctx.fill()
      const shine = ctx.createRadialGradient(0, -bodyH, 4, 0, -bodyH, S * 0.85)
      shine.addColorStop(0, ribbon)
      shine.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.save()
      ctx.globalAlpha = 0.1 + 0.6 * exp(-s.age * 2.2)
      ctx.fillStyle = shine
      ctx.beginPath()
      ctx.moveTo(-bodyW / 2, -bodyH)
      ctx.lineTo(-S * 0.8, -bodyH - S)
      ctx.lineTo(S * 0.8, -bodyH - S)
      ctx.lineTo(bodyW / 2, -bodyH)
      ctx.fill()
      ctx.restore()
    }
    paper(ctx, -bodyW / 2, -bodyH, bodyW, bodyH, 4)
    // the band slides off as the bow comes undone
    band(ctx, -S * 0.07, -bodyH + (loose ? bodyH * min(1, s.age * 5) : 0), S * 0.14, bodyH)
    ctx.fillStyle = 'rgba(0,0,20,.22)'
    if (!loose) ctx.fillRect(-bodyW / 2, -bodyH, bodyW, S * 0.035)
    ctx.restore()

    if (lid.y < h) {
      ctx.save()
      ctx.globalAlpha = loose ? clamp((h - (rim + lid.y)) / 80, 0, 1) : 1
      ctx.translate(cx + lid.x, rim - lidH / 2 + lid.y + (loose ? 0 : -abs(squash) * 160))
      ctx.rotate(lid.a)
      paper(ctx, -S / 2, -lidH / 2, S, lidH, 6)
      if (!loose) band(ctx, -S * 0.07, -lidH / 2, S * 0.14, lidH)
      ctx.restore()
    }

    if (!loose || !reduced) strand(ctx)
    if (!loose) bow(ctx, cx, knot, 1 - s.slip)

    for (let i = s.bits.length - 1; i >= 0; i--) {
      const b = s.bits[i]
      b.vy += 560 * dt
      b.vx *= exp(-1.3 * dt)
      b.vy *= exp(-1.3 * dt)
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.a += b.spin * dt
      if (b.y > floor) {
        s.bits.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.globalAlpha = clamp((floor - b.y) / 40, 0, 1)
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a)
      ctx.scale(1, cos(b.a * 1.6))
      ctx.fillStyle = [ribbon, color, '#ff6b8b', '#5fe0c0', '#fff'][b.hue % 5]
      ctx.fillRect(-4.5, -3, 9, 6)
      ctx.restore()
    }

    if (hit.current) hit.current.style.display = loose && reduced ? 'none' : ''
    if (hit.current) hit.current.style.transform = `translate(${x[M] - SIDE - 30}px,${y[M] - TOP - 30}px)`
    if (reduced) return false
    return pull || (!loose && s.slip > 0.5) || busy > 0.04 || s.bits.length > 0 || (loose && (lid.y < h || abs(1 - s.rise) + abs(s.vrise) > 0.01))
  }

  /** A sheet of wrapping paper, lit from the left. */
  const paper = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fillStyle = color
    ctx.fill()
    ctx.clip()
    ctx.fillStyle = 'rgba(255,255,255,.2)'
    if (pattern === 'dots')
      for (let j = 0; j * 13 < h + 13; j++)
        for (let i = 0; i * 22 < w + 22; i++) {
          ctx.beginPath()
          ctx.arc(x + 8 + i * 22 + (j % 2) * 11, y + 9 + j * 13, 3, 0, 7)
          ctx.fill()
        }
    else if (pattern === 'stripes') for (let i = 0; i < w; i += 20) ctx.fillRect(x + i, y, 9, h)
    const g = ctx.createLinearGradient(x, 0, x + w, 0)
    g.addColorStop(0, 'rgba(255,255,255,.2)')
    g.addColorStop(0.35, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(0,0,30,.34)')
    ctx.fillStyle = g
    ctx.fillRect(x, y, w, h)
    ctx.fillStyle = 'rgba(255,255,255,.28)'
    ctx.fillRect(x, y, w, 1.5)
    ctx.restore()
  }

  const band = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    if (y >= 0 && h > 60) return
    ctx.fillStyle = ribbon
    ctx.fillRect(x, y, w, y < 0 && h > 60 ? -y : h)
    const H = y < 0 && h > 60 ? -y : h
    ctx.fillStyle = 'rgba(255,255,255,.4)'
    ctx.fillRect(x + w * 0.16, y, w * 0.12, H)
    ctx.fillStyle = 'rgba(80,30,0,.2)'
    ctx.fillRect(x + w * 0.78, y, w * 0.22, H)
  }

  /** The loose ribbon, with a swallowtail end. */
  const strand = (ctx: CanvasRenderingContext2D) => {
    const { x, y } = s
    const wide = size * 0.085
    const trace = (o: number) => {
      ctx.beginPath()
      ctx.moveTo(x[0], y[0] + o)
      for (let i = 1; i < M; i++) ctx.quadraticCurveTo(x[i], y[i] + o, (x[i] + x[i + 1]) / 2, (y[i] + y[i + 1]) / 2 + o)
    }
    ctx.lineJoin = 'round'
    ctx.lineCap = 'butt'
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,.35)'
    ctx.shadowBlur = 6
    ctx.shadowOffsetY = 3
    trace(0)
    ctx.lineWidth = wide
    ctx.strokeStyle = ribbon
    ctx.stroke()
    ctx.restore()
    ctx.lineWidth = wide * 0.16
    ctx.strokeStyle = 'rgba(255,255,255,.5)'
    trace(-wide * 0.2)
    ctx.stroke()
    ctx.save()
    ctx.translate((x[M - 1] + x[M]) / 2, (y[M - 1] + y[M]) / 2)
    ctx.rotate(atan2(y[M] - y[M - 2], x[M] - x[M - 2]))
    ctx.fillStyle = ribbon
    ctx.beginPath()
    ctx.moveTo(-3, -wide / 2)
    ctx.lineTo(wide * 1.5, -wide * 0.75)
    ctx.lineTo(wide * 0.85, 0)
    ctx.lineTo(wide * 1.5, wide * 0.75)
    ctx.lineTo(-3, wide / 2)
    ctx.fill()
    ctx.restore()
  }

  /** Two loops and a knot. The loops shrink as their ribbon is pulled through. */
  const bow = (ctx: CanvasRenderingContext2D, x: number, y: number, k: number) => {
    const z = size / 190
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(z, z)
    for (const d of [-1, 1]) {
      const r = d < 0 ? k : k * 0.8 + 0.05
      if (r < 0.06) continue
      ctx.save()
      ctx.scale(d * r, r * 0.4 + 0.6 * r)
      ctx.rotate(-0.12)
      ctx.fillStyle = ribbon
      ctx.beginPath()
      ctx.moveTo(0, 6)
      ctx.bezierCurveTo(4, -40, 60, -66, 72, -30)
      ctx.bezierCurveTo(78, 0, 34, 12, 0, 8)
      ctx.fill()
      ctx.fillStyle = 'rgba(90,40,0,.42)'
      ctx.beginPath()
      ctx.moveTo(18, -2)
      ctx.bezierCurveTo(26, -26, 56, -40, 61, -24)
      ctx.bezierCurveTo(63, -8, 38, 0, 18, -2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,.65)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(11, -18)
      ctx.quadraticCurveTo(32, -48, 58, -46)
      ctx.stroke()
      ctx.restore()
    }
    ctx.fillStyle = ribbon
    ctx.beginPath()
    ctx.roundRect(-12, -12, 24, 22, 8)
    ctx.fill()
    ctx.fillStyle = 'rgba(90,40,0,.2)'
    ctx.beginPath()
    ctx.roundRect(1, -11, 11, 20, 7)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.55)'
    ctx.fillRect(-7, -8, 3, 12)
    ctx.restore()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(() => {
    wrap()
    wake()
  }, [resetKey, enabled])

  return (
    <AnticHost
      canvasRef={ref}
      bleed={[TOP, SIDE, FOOT, SIDE]}
      className={className}
      style={{ width: size, height: size, margin: '0 auto', ...style }}
    >
      <div ref={gift} style={{ position: 'absolute', left: '50%', bottom: size * 0.63, transform: 'translateX(-50%)', visibility: enabled ? 'hidden' : 'visible' }}>
        {children}
      </div>
      {enabled && (
        <button
          ref={hit}
          type="button"
          aria-label="Pull the ribbon"
          onPointerDown={(e) => {
            if (e.button) return
            s.held = true
            wake()
          }}
          onClick={(e) => {
            if (e.detail || s.age >= 0) return
            s.auto = 0.001
            wake()
          }}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 60,
            height: 60,
            padding: 0,
            border: 0,
            borderRadius: 30,
            background: 'none',
            cursor: 'grab',
            touchAction: 'none',
            zIndex: 2,
          }}
        />
      )}
    </AnticHost>
  )
}
