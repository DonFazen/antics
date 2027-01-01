import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface KrathongBuildFloatProps extends AnticProps {
  /** The bar or card the river runs along. */
  children?: ReactNode
  /** Colour of the big lotus. Default `"#ff7eb6"`. */
  lotus?: string
  /** Colour of the marigolds. Default `"#ffb21e"`. */
  marigold?: string
  /** Colour of the folded banana leaves. Default `"#4caf50"`. */
  leaf?: string
  /** Water colour. Default `"#1f6fb2"`. */
  water?: string
  /** Speed of the current in px per second. Default 16. */
  current?: number
  /** Called when a raft is set on the water, with how many pieces it carries. */
  onLaunch?: (pieces: number) => void
  className?: string
  style?: CSSProperties
}

type Kind = 0 | 1 | 2 | 3 // leaf fan, lotus, marigold, candle
interface Raft {
  x: number; y: number; vx: number; vy: number
  on: { k: Kind; dx: number; pop: number }[]
  afloat: boolean
  tilt: number; vt: number
  dip: number; vd: number
  born: number
  seed: number
}

const TOP = 188
const SIDE = 26
const BELOW = 16
const LEVEL = TOP - 27 // surface of the water
const DECK = TOP - 48 // top of the jetty
const { sin, cos, abs, min, hypot, PI } = Math

/**
 * Build a little raft of banana leaf: put on leaves, flowers and a candle, then set it on
 * the river that runs along your bar. It bobs away with the current; tap the water to push it.
 */
export function KrathongBuildFloat({
  children,
  lotus = '#ff7eb6',
  marigold = '#ffb21e',
  leaf = '#4caf50',
  water = '#1f6fb2',
  current = 16,
  onLaunch,
  className,
  style,
  ...schedule
}: KrathongBuildFloatProps) {
  const enabled = useEnabled(schedule)
  const raft = (x: number, y: number, on: Raft['on'] = [], afloat = false): Raft => ({ x, y, vx: 0, vy: 0, on, afloat, tilt: 0, vt: 0, dip: 0, vd: 0, born: afloat ? 1 : 0, seed: rand(0, 9) })
  const s = useRef({
    rafts: [] as Raft[],
    hand: null as null | Raft, // a whole raft
    piece: null as null | { k: Kind; x: number; y: number; vx: number; vy: number },
    held: false,
    sx: 0, sy: 0, gx: 0, gy: 0,
    used: false, // until then the opening scene follows the width
    w: 0,
    rings: [] as { x: number; r: number; life: number }[],
    bits: [] as { x: number; y: number; vx: number; vy: number; r: number; life: number; c: string }[],
  }).current

  const step = () => clamp((s.w - SIDE * 2) * 0.095, 28, 48)
  /** Everything is drawn smaller on a narrow bar. */
  const Z = () => clamp(s.w / 420, 0.8, 1.35)
  const partX = (k: number) => SIDE + step() * 0.6 + k * step()
  const home = () => partX(3) + step() * 0.55 + 34 * Z()
  const deckEnd = () => home() + 36 * Z()
  const findRaft = (x: number, y: number) => s.rafts.find((r) => abs(x - r.x) < 38 * Z() && y > r.y - 36 * Z() && y < r.y + 20)
  const findPart = (x: number, y: number) => {
    for (let k = 0; k < 4; k++) if (abs(x - partX(k)) < step() / 2 && y > DECK - 48 && y < DECK + 6) return k
    return -1
  }
  const onWater = (x: number, y: number) => x > SIDE && x < s.w - SIDE && y > LEVEL - 6 && y < TOP
  const hit = (x: number, y: number) => findPart(x, y) >= 0 || !!findRaft(x, y) || onWater(x, y)
  const grab = (x: number, y: number) => {
    const k = findPart(x, y)
    const r = findRaft(x, y)
    if (k < 0 && !r) {
      if (!onWater(x, y)) return false
      // a tap on the river: ripples push whatever is floating
      ripple(x)
      splash(x, LEVEL, 9, 170)
      for (const o of s.rafts) {
        const d = o.x - x
        if (o.afloat && abs(d) < 170) {
          o.vx += (d < 0 ? -1 : 1) * (170 - abs(d)) * 0.75
          o.vd += 40
        }
      }
      return true
    }
    s.held = s.used = true
    s.sx = x
    s.sy = y
    if (k >= 0) s.piece = { k: k as Kind, x, y, vx: 0, vy: 0 }
    else if (r) {
      s.hand = r
      s.gx = r.x - x
      s.gy = r.y - y
      r.afloat = false
    }
    return true
  }
  const ripple = (x: number) => s.rings.length < 14 && s.rings.push({ x, r: 4, life: 1 })
  const splash = (x: number, y: number, n: number, v: number) => {
    for (let i = 0; i < n && s.bits.length < 90; i++) {
      const a = rand(-PI, 0)
      s.bits.push({ x, y, vx: cos(a) * v * rand(0.3, 1), vy: sin(a) * v * rand(0.5, 1.5), r: rand(1.4, 3.6), life: rand(0.4, 0.9), c: '#bfe6ff' })
    }
  }
  /** Put a piece on a raft. New ones go where they were dropped. */
  const put = (r: Raft, k: Kind, dx: number) => {
    if (r.on.length > 8) r.on.shift()
    r.on.push({ k, dx: k === 0 ? 0 : clamp(dx, -23, 23), pop: 0 })
    r.vd += 60
    for (let i = 0; i < 9; i++) s.bits.push({ x: r.x + dx, y: r.y - 14, vx: rand(-90, 90), vy: rand(-130, -20), r: rand(1.4, 3), life: rand(0.3, 0.6), c: [leaf, lotus, marigold, '#ffe9a0'][k] })
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    if (s.w !== w) {
      s.w = w
      if (!s.used) {
        s.rafts = [
          raft(home() + (w - SIDE - home()) * 0.55, LEVEL, [{ k: 0, dx: 0, pop: 1 }, { k: 2, dx: -18, pop: 1 }, { k: 2, dx: 18, pop: 1 }, { k: 1, dx: 0, pop: 1 }, { k: 3, dx: 10, pop: 1 }], true),
          raft(home(), DECK, [{ k: 0, dx: 0, pop: 1 }]),
        ]
      }
    }
    // ---- hands
    if (s.held && !pointer.down) {
      s.held = false
      const p = s.piece
      if (p) {
        const r = s.rafts.find((o) => abs(p.x - o.x) < 46 * Z() && abs(p.y - o.y + 18) < 54)
        const mine = s.rafts.find((o) => !o.afloat && o !== s.hand)
        if (r) {
          put(r, p.k, (p.x - r.x) / Z())
          s.piece = null
        } else if (hypot(p.x - s.sx, p.y - s.sy) < 8 && mine) {
          // a tap puts it straight on
          put(mine, p.k, rand(-18, 18))
          s.piece = null
        } else {
          p.vx = clamp(pointer.vx * 0.4, -300, 300)
          p.vy = clamp(pointer.vy * 0.4, -300, 200)
        }
      }
      if (s.hand) {
        s.hand.vx = clamp(pointer.vx * 0.2, -120, 120)
        s.hand = null
      }
    }
    const k30 = reduced ? 1 : min(1, dt * 30)
    const p = s.piece
    if (p) {
      if (s.held) {
        p.x += (clamp(pointer.x, 14, w - 14) - p.x) * k30
        p.y += (clamp(pointer.y, 24, TOP) - p.y) * k30
      } else {
        p.vy += 1100 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (reduced || p.y > (p.x < deckEnd() ? DECK : LEVEL + 6)) {
          if (p.x > deckEnd() && !reduced) {
            splash(p.x, LEVEL, 12, 170)
            ripple(p.x)
          }
          s.piece = null
        }
      }
    }

    // ---- rafts
    const gap = 66 * Z()
    const end = w - SIDE - gap / 2 // rafts fade away just before the river stops
    let busy = s.held || !!p || !!s.rings.length || !!s.bits.length
    for (const r of s.rafts) {
      for (const o of r.on) if (o.pop < 1) [o.pop, busy] = [reduced ? 1 : min(1, o.pop + dt * 5), true]
      if (r.born < 1) [r.born, busy] = [reduced ? 1 : min(1, r.born + dt * 2.4), true]
      if (r === s.hand) {
        const ox = r.x
        r.x += (clamp(pointer.x + s.gx, 40, end) - r.x) * k30
        r.y += (clamp(pointer.y + s.gy, 70, LEVEL + 2) - r.y) * k30
        r.vy = 0
        r.vt += (r.x - ox) * 0.05
      } else if (r.afloat) {
        if (reduced) continue
        busy = true
        // past the end of the bar it drifts out of sight and is gone
        r.vx += (current - r.vx) * min(1, dt * 0.9)
        r.x += r.vx * dt
        if (r.x < deckEnd() + 26) [r.x, r.vx] = [deckEnd() + 26, abs(r.vx) * 0.5]
        r.y = LEVEL
        for (const o of s.rafts) {
          const d = o.x - r.x
          if (o !== r && o.afloat && abs(d) < gap && d) {
            r.x -= (d > 0 ? 1 : -1) * (gap - abs(d)) * 0.5
          }
        }
      } else {
        const wet = r.x > deckEnd() + 8
        const floor = wet ? LEVEL : DECK
        r.vy += 1300 * dt
        r.y = reduced ? floor : r.y + r.vy * dt
        if (r.y >= floor) {
          r.y = floor
          if (wet) {
            r.afloat = true
            r.x = min(r.x, end - 70)
            r.vd += reduced ? 0 : 60 + r.vy * 0.22
            r.vt += rand(-1, 1)
            if (!reduced) splash(r.x, LEVEL, 24, 230)
            ripple(r.x)
            onLaunch?.(r.on.length)
          } else if (abs(home() - r.x) > 0.5) {
            r.x += (home() - r.x) * (reduced ? 1 : min(1, dt * 10))
            busy = true
          }
          r.vy = 0
        } else busy = true
      }
      r.vt += (-r.tilt * 46 - r.vt * 3.4) * dt
      r.tilt = reduced ? 0 : clamp(r.tilt + r.vt * dt, -0.45, 0.45)
      r.vd += (-r.dip * 130 - r.vd * 4) * dt
      r.dip = reduced ? 0 : clamp(r.dip + r.vd * dt, -10, 12)
      if (abs(r.vt) + abs(r.vd) > 0.4) busy = true
    }
    s.rafts = s.rafts.filter((r) => r.x < end)
    if (!s.rafts.some((r) => !r.afloat)) s.rafts.push(raft(home(), DECK))
    if (s.rafts.length > 7) s.rafts.splice(s.rafts.findIndex((r) => r.afloat), 1)

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    // ---- picture
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const u = reduced ? 0 : t
    const wave = (x: number) => LEVEL + sin(x * 0.035 + u * 1.6) * 2 + sin(x * 0.08 - u * 2.2) * 1
    river(ctx, w, wave, 0)
    jetty(ctx)
    for (let k = 0; k < 4; k++) {
      if (s.held && p?.k === k) continue
      ctx.save()
      ctx.translate(partX(k), DECK)
      ctx.scale(Z(), Z())
      piece(ctx, k as Kind, u, k === 3 ? 0 : 1)
      ctx.restore()
    }
    for (const r of s.rafts) {
      const fade = clamp((end - r.x) / 50, 0, 1)
      ctx.save()
      ctx.globalAlpha = fade
      const y = r.y + r.dip + (r.afloat ? wave(r.x) - LEVEL + 5 : 0)
      const z = (0.3 + 0.7 * r.born) * Z()
      if (r.afloat && r.on.some((o) => o.k === 3)) {
        // candlelight on the water
        ctx.globalAlpha = fade * (0.4 + sin(u * 11 + r.seed) * 0.06)
        ctx.fillStyle = '#ffce6b'
        ctx.beginPath()
        ctx.ellipse(r.x + sin(u * 3 + r.seed) * 3, LEVEL + 15, 16, 4, 0, 0, TAU)
        ctx.fill()
        ctx.globalAlpha = fade
      }
      ctx.translate(r.x, y)
      ctx.rotate(r.tilt + (r.afloat ? sin(u * 1.5 + r.seed) * 0.035 : 0))
      ctx.scale(z, z)
      for (const o of r.on) if (o.k === 0) laid(ctx, o, u)
      base(ctx)
      for (const o of r.on) if (o.k) laid(ctx, o, u)
      ctx.restore()
    }
    river(ctx, w, wave, 1)
    if (p) {
      ctx.save()
      ctx.translate(p.x, p.y + 12)
      ctx.scale(1.12 * Z(), 1.12 * Z())
      piece(ctx, p.k, u, 1)
      ctx.restore()
    }
    if (reduced) s.rings = []
    for (const q of s.rings) {
      q.life -= dt * 1.1
      q.r += dt * 95
      ctx.strokeStyle = `rgba(255,255,255,${clamp(q.life, 0, 1) * 0.7})`
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.ellipse(clamp(q.x, SIDE, w - SIDE), LEVEL + 5, abs(min(q.r, q.x - SIDE, w - SIDE - q.x)), 4.5, 0, 0, TAU)
      ctx.stroke()
    }
    s.rings = s.rings.filter((q) => q.life > 0 && q.x - SIDE > 1 && w - SIDE - q.x > 1)
    for (const b of s.bits) {
      b.life -= dt
      b.vy += 650 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      ctx.globalAlpha = clamp(b.life * 4, 0, 1)
      ctx.fillStyle = b.c
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.r, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    s.bits = reduced ? [] : s.bits.filter((b) => b.life > 0)
    return !reduced && busy
  }

  const laid = (ctx: CanvasRenderingContext2D, o: Raft['on'][0], u: number) => {
    const z = 1 + sin(o.pop * PI) * 0.35 - (1 - o.pop) * 0.2
    ctx.save()
    ctx.translate(o.dx, -11 + abs(o.dx) * 0.05)
    ctx.scale(z, z)
    piece(ctx, o.k, u, 1)
    ctx.restore()
  }

  const river = (ctx: CanvasRenderingContext2D, w: number, wave: (x: number) => number, front: number) => {
    ctx.beginPath()
    ctx.moveTo(SIDE, TOP)
    for (let x = SIDE; x < w - SIDE + 8; x += 8) ctx.lineTo(min(x, w - SIDE), wave(x) + front * 7)
    ctx.lineTo(w - SIDE, TOP)
    ctx.fillStyle = water
    ctx.globalAlpha = front ? 0.72 : 1
    ctx.fill()
    const g = ctx.createLinearGradient(0, LEVEL, 0, TOP)
    g.addColorStop(0, 'rgba(255,255,255,.34)')
    g.addColorStop(1, 'rgba(0,15,50,.4)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.globalAlpha = 1
  }

  const jetty = (ctx: CanvasRenderingContext2D) => {
    const end = deckEnd()
    ctx.fillStyle = '#5d3a1f'
    for (let x = SIDE + 14; x < end; x += 58) ctx.fillRect(x, DECK, 8, TOP - DECK)
    for (let x = SIDE - 4, i = 0; x < end; x += 24, i++) {
      const wide = min(23, end - x)
      ctx.fillStyle = i % 2 ? '#a8713d' : '#b98049'
      ctx.fillRect(x, DECK, wide, 8)
    }
  }

  /** A slice of banana trunk wrapped in folded leaf points. */
  const base = (ctx: CanvasRenderingContext2D) => {
    const shade = ctx.createLinearGradient(-34, 0, 34, 0)
    shade.addColorStop(0, 'rgba(0,30,10,.5)')
    shade.addColorStop(0.35, 'rgba(255,255,230,.3)')
    shade.addColorStop(1, 'rgba(0,30,10,.55)')
    ctx.beginPath()
    ctx.moveTo(-31, -12)
    ctx.lineTo(-28, -1)
    ctx.quadraticCurveTo(0, 5, 28, -1)
    ctx.lineTo(31, -12)
    ctx.closePath()
    ctx.fillStyle = '#c9d98a'
    ctx.fill()
    ctx.fillStyle = shade
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(0, -12, 31, 7, 0, 0, TAU)
    ctx.fillStyle = '#e9efbf'
    ctx.fill()
    for (let i = -4; i <= 4; i++) {
      const x = 32 * sin(i * 0.36)
      const wide = 7.5 * cos(i * 0.3)
      ctx.beginPath()
      ctx.moveTo(x - wide, 0)
      ctx.quadraticCurveTo(x - wide * 0.6, -10, x + i * 1.6, -19 + abs(i))
      ctx.quadraticCurveTo(x + wide * 0.6, -10, x + wide, 0)
      ctx.closePath()
      ctx.fillStyle = leaf
      ctx.fill()
      ctx.fillStyle = i % 2 ? 'rgba(255,255,200,.16)' : 'rgba(0,40,10,.2)'
      ctx.fill()
    }
  }

  /** Each piece stands on the origin. */
  const piece = (ctx: CanvasRenderingContext2D, k: Kind, u: number, lit: number) => {
    const petal = (a: number, L: number, wide: number, c: string, tint: string) => {
      ctx.save()
      ctx.rotate(a)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.bezierCurveTo(-wide, -L * 0.35, -wide * 0.75, -L * 0.8, 0, -L)
      ctx.bezierCurveTo(wide * 0.75, -L * 0.8, wide, -L * 0.35, 0, 0)
      ctx.fillStyle = c
      ctx.fill()
      const g = ctx.createLinearGradient(0, 0, 0, -L)
      g.addColorStop(0, tint)
      g.addColorStop(1, 'rgba(255,255,255,.15)')
      ctx.fillStyle = g
      ctx.fill()
      ctx.restore()
    }
    if (k === 0) for (const a of [-0.95, 0.95, -0.5, 0.5, 0]) petal(a, 36 - abs(a) * 7, 8, leaf, 'rgba(0,40,10,.55)')
    if (k === 1) {
      for (const a of [-1.25, 1.25, -0.85, 0.85, -0.42, 0.42, 0]) petal(a, 25 - abs(a) * 2, 8, lotus, 'rgba(255,255,235,.75)')
      for (const a of [-0.65, 0.65, -0.2, 0.2]) petal(a, 16, 6, lotus, 'rgba(255,255,255,.55)')
    }
    if (k === 2) {
      for (let r = 10; r > 1; r -= 3.4) {
        ctx.beginPath()
        for (let i = 0; i < 12; i++) ctx.ellipse(cos((i * TAU) / 12 + r) * r * 0.8, -10 + sin((i * TAU) / 12 + r) * r * 0.75, 3.2, 3.2, 0, 0, TAU)
        ctx.fillStyle = marigold
        ctx.fill()
        ctx.fillStyle = `rgba(150,50,0,${r * 0.035})`
        ctx.fill()
      }
    }
    if (k === 3) {
      ctx.fillStyle = '#fff3d6'
      ctx.beginPath()
      ctx.roundRect(-4.5, -30, 9, 31, 2.5)
      ctx.fill()
      ctx.fillStyle = '#4a3420'
      ctx.fillRect(-1, -34, 2, 4)
      if (!lit) return
      const f = sin(u * 13) * 1.2
      const g = ctx.createRadialGradient(0, -39, 0, 0, -39, 30)
      g.addColorStop(0, 'rgba(255,200,90,.6)')
      g.addColorStop(1, 'rgba(255,150,40,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(0, -39, 30, 0, TAU)
      ctx.fill()
      ctx.translate(0, -33)
      petal(f * 0.05, 16, 7, '#ff9a2a', '#ff7a1a')
      petal(f * 0.05, 9, 4, '#fff3b0', '#fff')
    }
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // a press only belongs to the toy when it lands on it; everything else passes through
  const press = useRef(grab)
  press.current = grab
  useEffect(() => {
    const c = ref.current
    if (!c || !enabled) return
    const start = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'changedTouches' in e ? e.changedTouches[0] : e
      const r = c.getBoundingClientRect()
      if (('button' in e && e.button) || !press.current(p.clientX - r.left, p.clientY - r.top)) return
      e.preventDefault()
      wake()
    }
    window.addEventListener('mousedown', start)
    window.addEventListener('touchstart', start, { passive: false })
    return () => {
      window.removeEventListener('mousedown', start)
      window.removeEventListener('touchstart', start)
      c.style.pointerEvents = 'none'
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
