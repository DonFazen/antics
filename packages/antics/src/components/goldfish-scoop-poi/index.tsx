import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface GoldfishScoopPoiProps extends AnticProps {
  /** Shown over the pool, e.g. a heading. Clicks still reach it. */
  children?: ReactNode
  /** How many fish. Default 9. */
  fish?: number
  /** Fish colours, shared out in turn. */
  fishColors?: string[]
  /** Water colour. Default `"#1aa3c4"`. */
  water?: string
  /** Colour of the scoop and the bowl. Default `"#ff5a8a"`. */
  color?: string
  /** Seconds the paper lasts under water. Default 5. */
  paper?: number
  /** Height of the pool in px. Default 270. */
  height?: number
  /** Called with the number of fish in the bowl. */
  onCatch?: (count: number) => void
  className?: string
  style?: CSSProperties
}

interface Fish {
  x: number; y: number; a: number; v: number
  size: number; c: number; turn: number; wag: number
  at: 0 | 1 | 2 | 3 // pool, on the paper, in the air, in the bowl
  k: number // progress through the air
  fx: number; fy: number
}

const P = 34 // radius of the scoop
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math

/**
 * A summer-fair goldfish pool. Press to dip the paper scoop, slide it under a fish
 * and lift: the fish flips through the air into the bowl. The paper goes soggy
 * and tears, a new one follows, and a full bowl is poured back.
 */
export function GoldfishScoopPoi({
  children,
  fish = 9,
  fishColors = ['#ff5a1f', '#ff7a2e', '#f7f3ea', '#2b2430'],
  water = '#1aa3c4',
  color = '#ff5a8a',
  paper = 5,
  height = 270,
  onCatch,
  className,
  style,
  ...schedule
}: GoldfishScoopPoiProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    fish: [] as Fish[],
    x: 0, y: 0, // scoop
    dip: 0, // 0 above the water, 1 under it
    held: false,
    was: false,
    wet: 0, // 0 dry, 1 torn
    torn: 0, // seconds until a new scoop
    tip: 0, // pouring the bowl back
    awake: 8,
    w: 0,
    rings: [] as { x: number; y: number; r: number; life: number }[],
    drops: [] as { x: number; y: number; vx: number; vy: number; life: number }[],
  }).current

  const inside = (x: number, y: number) => x > 0 && y > 0 && x < s.w && y < height
  const grab = (x: number, y: number) => {
    if (!inside(x, y) || s.torn) return false
    // let real controls lying over the pool keep their presses
    const c = ref.current!.getBoundingClientRect()
    if (document.elementsFromPoint(c.left + x, c.top + y)[0]?.closest('button,a,input,select,textarea,label')) return false
    s.held = true
    s.x = x
    s.y = y
    return true
  }
  const splash = (x: number, y: number, n: number) => {
    if (s.rings.length < 24) s.rings.push({ x, y, r: 5, life: 1 })
    for (let i = 0; i < n && s.drops.length < 80; i++) {
      const a = rand(0, TAU)
      const v = rand(40, 190)
      s.drops.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - 90, life: rand(0.35, 0.7) })
    }
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    const bx = w - 62
    const by = h - 56
    const B = 44
    if (!s.w) [s.x, s.y] = [w * 0.3, h * 0.6]
    if (abs(s.w - w) > 90) s.fish = [] // a very different pool: start again
    s.w = w
    const n = clamp(Math.round(fish), 1, 20)
    if (s.fish.length > n) s.fish.length = n
    while (s.fish.length < n) {
      s.fish.push({ x: 40 + ((s.fish.length * 0.62 + 0.2) % 1) * (w - 180), y: 40 + ((s.fish.length * 0.38 + 0.1) % 1) * (h - 80), a: rand(0, TAU), v: 30, size: rand(0.82, 1.2), c: s.fish.length, turn: 0, wag: rand(0, 9), at: 0, k: 0, fx: 0, fy: 0 })
    }
    if (pointer.inside && hypot(pointer.vx, pointer.vy) > 3) s.awake = 8
    if (!pointer.down) s.held = false
    if (s.held) s.awake = 8
    s.awake = max(0, s.awake - dt)
    const live = reduced ? 0 : min(1, s.awake)

    // ---- scoop
    const ox = s.x
    const oy = s.y
    if (pointer.inside || s.held) {
      const k = reduced || s.held ? 1 : min(1, dt * 24)
      s.x += (clamp(pointer.x, 16, w - 16) - s.x) * k
      s.y += (clamp(pointer.y, 16, h - 16) - s.y) * k
    }
    const speed = dt ? hypot(s.x - ox, s.y - oy) / dt : 0
    if (s.held && !s.was) splash(s.x, s.y, 5)
    const under = s.held && !s.torn
    s.dip += ((under ? 1 : 0) - s.dip) * (reduced ? 1 : min(1, dt * 18))
    if (under && dt) {
      s.wet += dt / max(0.5, paper) + (speed * dt) / 9000
      if (s.wet >= 1) {
        s.torn = 1
        s.wet = 1
        s.held = false
        splash(s.x, s.y, 14)
      }
    }
    if (s.was && !s.held && !s.torn) {
      // lift: everything over the paper comes up with it
      let got = 0
      for (const f of s.fish) {
        if (f.at === 0 && hypot(f.x - s.x, f.y - s.y) < P + 8 && got < 4) {
          got++
          f.at = 2
          f.k = -got * 0.13
          f.fx = f.x
          f.fy = f.y
        }
      }
      splash(s.x, s.y, got ? 14 : 4)
      s.wet = min(0.97, s.wet + got * 0.07)
    }
    s.was = s.held
    if (s.torn) {
      s.torn = max(0, s.torn - (reduced ? 1 : dt * 1.1))
      if (!s.torn) s.wet = 0
    }

    // ---- fish
    const bowl = s.fish.filter((f) => f.at === 3).length
    if (s.tip) {
      s.tip += dt * 0.8
      for (const f of s.fish) {
        if (f.at === 3 && s.tip > 0.45) {
          f.at = 0
          f.x = bx - B - 12
          f.y = by - 10 + rand(-22, 14)
          f.a = PI + rand(-0.7, 0.7)
          f.v = rand(180, 320)
          splash(f.x, f.y, 6)
        }
      }
      if (s.tip > 1.1 || reduced) s.tip = 0
    } else if (bowl === n) s.tip = 0.001
    for (const f of s.fish) {
      if (f.at === 0) {
        f.wag += dt * (3 + f.v * 0.09) * live
        f.turn += (rand(-1, 1) * 6 - f.turn * 2.2) * dt
        // shy of a scoop that rushes at them, unbothered by one that creeps
        const dx = f.x - s.x
        const dy = f.y - s.y
        const d = hypot(dx, dy) || 1
        let goal = 30 + 16 * sin(f.wag * 0.21 + f.size * 9)
        if (under && speed > 260 && d < 110) {
          const off = atan2(dy, dx) - f.a
          f.a += atan2(sin(off), cos(off)) * min(1, dt * 9)
          goal = 230
        }
        f.v += (goal - f.v) * min(1, dt * (goal > 99 ? 8 : 1.6))
        f.a += f.turn * dt
        // steer round the walls and the bowl
        const m = 34
        const wx = f.x < m ? 1 : f.x > w - m ? -1 : hypot(f.x - bx, f.y - by) < B + 24 ? f.x - bx : 0
        const wy = f.y < m ? 1 : f.y > h - m ? -1 : wx && hypot(f.x - bx, f.y - by) < B + 24 ? f.y - by : 0
        if (wx || wy) {
          const off = atan2(wy || sin(f.a) * 0.3, wx || cos(f.a) * 0.3) - f.a
          f.a += atan2(sin(off), cos(off)) * min(1, dt * 5)
        }
        f.x = clamp(f.x + cos(f.a) * f.v * dt * live, 14, w - 14)
        f.y = clamp(f.y + sin(f.a) * f.v * dt * live, 14, h - 14)
      } else if (f.at === 2) {
        f.k = reduced ? 1 : f.k + dt * 1.55
        f.wag += dt * 34
        if (f.k >= 1) {
          f.at = 3
          f.x = rand(-14, 14)
          f.y = rand(-14, 14)
          splash(bx, by, 10)
          onCatch?.(s.fish.filter((o) => o.at === 3).length)
        }
      } else {
        f.wag += dt * 7 * live
        f.a += (1.1 + f.size * 0.3) * dt * live
      }
    }

    // ---- picture
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, 16)
    ctx.clip()
    ctx.fillStyle = water
    ctx.fillRect(0, 0, w, h)
    const g = ctx.createRadialGradient(w * 0.4, h * 0.35, 20, w * 0.5, h * 0.5, w * 0.7)
    g.addColorStop(0, 'rgba(255,255,255,.24)')
    g.addColorStop(1, 'rgba(0,25,60,.42)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    for (const f of s.fish) {
      if (f.at) continue
      ctx.save()
      ctx.translate(f.x + 7, f.y + 11)
      ctx.globalAlpha = 0.2
      shape(ctx, f, '#00203a', '#00203a')
      ctx.restore()
    }
    if (s.dip > 0.5) scoop(ctx, 0.94, true)
    for (const f of s.fish) {
      if (f.at) continue
      ctx.save()
      ctx.translate(f.x, f.y)
      shape(ctx, f, fishColors[f.c % max(1, fishColors.length)] ?? '#ff5a1f', f.c % 3 ? '#fff' : '#ff5a1f')
      ctx.restore()
    }
    // light wandering over the water
    ctx.strokeStyle = 'rgba(255,255,255,.13)'
    ctx.lineWidth = 2.4
    const u = t * live
    for (let j = 0; j < 7; j++) {
      ctx.beginPath()
      for (let x = -10; x <= w + 20; x += 22) {
        const y = (j + 0.5) * (h / 7) + sin(x * 0.024 + j * 2.1 + u * 0.8) * 11 + sin(x * 0.051 - u * 0.6 + j) * 6
        if (x < 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    for (const r of s.rings) {
      r.life -= dt * 1.3
      r.r += dt * 62
      ctx.strokeStyle = `rgba(255,255,255,${max(0, r.life) * 0.6})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(r.x, r.y, r.r, 0, TAU)
      ctx.arc(r.x, r.y, r.r * 0.6, 0, TAU)
      ctx.stroke()
    }
    s.rings = reduced ? [] : s.rings.filter((r) => r.life > 0)

    // ---- bowl
    ctx.save()
    ctx.translate(bx, by)
    const pour = sin(clamp(s.tip, 0, 1) * PI)
    ctx.translate(-pour * 16, 0)
    ctx.rotate(-pour * 0.7)
    ctx.scale(1 - pour * 0.25, 1)
    ctx.fillStyle = 'rgba(0,20,50,.3)'
    ctx.beginPath()
    ctx.arc(5, 8, B, 0, TAU)
    ctx.fill()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(0, 0, B, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.5)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(0, 0, B - 2, 2.6, 5)
    ctx.stroke()
    ctx.fillStyle = water
    ctx.beginPath()
    ctx.arc(0, 0, B - 8, 0, TAU)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.3)'
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (const f of s.fish) {
      if (f.at !== 3) continue
      ctx.save()
      ctx.translate(cos(f.a - PI / 2) * (9 + abs(f.x)), sin(f.a - PI / 2) * (9 + abs(f.x)))
      ctx.scale(0.62, 0.62)
      shape(ctx, f, fishColors[f.c % max(1, fishColors.length)] ?? '#ff5a1f', f.c % 3 ? '#fff' : '#ff5a1f')
      ctx.restore()
    }
    ctx.restore()
    ctx.restore()

    if (s.dip <= 0.5) scoop(ctx, 1.12 - s.dip * 0.3, false)
    for (const f of s.fish) {
      if (f.at !== 2) continue
      // up off the paper, over and into the bowl
      const k = clamp(f.k, 0, 1)
      ctx.save()
      ctx.translate(f.fx + (bx - f.fx) * k, f.fy + (by - f.fy) * k - sin(k * PI) * min(110, f.fy + 40))
      ctx.rotate(k * 7)
      const z = 1 + sin(k * PI) * 0.55
      ctx.scale(z, z)
      shape(ctx, f, fishColors[f.c % max(1, fishColors.length)] ?? '#ff5a1f', f.c % 3 ? '#fff' : '#ff5a1f')
      ctx.restore()
    }
    ctx.fillStyle = '#dff6ff'
    for (const p of s.drops) {
      p.life -= dt
      p.vy += 520 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = clamp(p.life * 4, 0, 0.9)
      ctx.beginPath()
      ctx.arc(p.x, p.y, 1.6 + p.life * 3.4, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    s.drops = reduced ? [] : s.drops.filter((p) => p.life > 0)
    ctx.restore()
    return !reduced && (s.awake > 0 || s.held || !!s.torn || !!s.tip || s.fish.some((f) => f.at === 2) || !!s.drops.length)
  }

  const shape = (ctx: CanvasRenderingContext2D, f: Fish, c: string, patch: string) => {
    const k = sin(f.wag) * 0.45
    ctx.rotate(f.a)
    ctx.scale(f.size, f.size)
    ctx.fillStyle = c
    // tail in two flowing lobes, then fins, then the body
    ctx.save()
    ctx.translate(-11, 0)
    ctx.rotate(-k)
    const whole = ctx.globalAlpha
    ctx.globalAlpha = whole * 0.8
    ctx.beginPath()
    ctx.moveTo(3, 0)
    ctx.bezierCurveTo(-7, -3, -13, -14, -21, -11 - k * 6)
    ctx.bezierCurveTo(-18, -5, -15, -2, -14, 0)
    ctx.bezierCurveTo(-15, 2, -18, 5, -21, 11 - k * 6)
    ctx.bezierCurveTo(-13, 14, -7, 3, 3, 0)
    ctx.fill()
    ctx.restore()
    ctx.globalAlpha = whole * 0.75
    for (const d of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(5, d * 6)
      ctx.quadraticCurveTo(2, d * (15 + k * 3), -5, d * (13 - k * 3))
      ctx.quadraticCurveTo(-1, d * 8, -1, d * 5)
      ctx.fill()
    }
    ctx.globalAlpha = whole
    ctx.beginPath()
    ctx.moveTo(18, 0)
    ctx.bezierCurveTo(16, -9, 1, -11, -12, -k * 3 - 1.5)
    ctx.lineTo(-12, 1.5 - k * 3)
    ctx.bezierCurveTo(1, 11, 16, 9, 18, 0)
    ctx.fill()
    if (c === patch && whole < 1) return
    ctx.save()
    ctx.clip()
    ctx.fillStyle = patch
    ctx.globalAlpha = 0.85
    ctx.beginPath()
    ctx.ellipse(-3, -4, 7, 5, 0.3, 0, TAU)
    ctx.ellipse(10, 5, 5, 3.4, 0, 0, TAU)
    ctx.fill()
    ctx.globalAlpha = 1
    const g = ctx.createLinearGradient(0, -9, 0, 9)
    g.addColorStop(0, 'rgba(60,0,0,.3)')
    g.addColorStop(0.45, 'rgba(255,255,255,.4)')
    g.addColorStop(1, 'rgba(60,0,0,.35)')
    ctx.fillStyle = g
    ctx.fillRect(-14, -12, 34, 24)
    ctx.restore()
    ctx.fillStyle = '#16121c'
    ctx.beginPath()
    ctx.arc(12.5, -5.4, 1.8, 0, TAU)
    ctx.arc(12.5, 5.4, 1.8, 0, TAU)
    ctx.fill()
  }

  const scoop = (ctx: CanvasRenderingContext2D, z: number, under: boolean) => {
    ctx.save()
    if (!under) {
      ctx.fillStyle = 'rgba(0,20,50,.2)'
      ctx.beginPath()
      ctx.arc(s.x + 10, s.y + 16, P, 0, TAU)
      ctx.fill()
    }
    ctx.translate(s.x, s.y)
    ctx.scale(z, z)
    // handle
    ctx.save()
    ctx.rotate(2.35)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(P - 2, -4, 56, 8, 4)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.35)'
    ctx.fillRect(P + 4, -2.6, 44, 2)
    ctx.restore()
    // paper: greyer and sagging as it soaks, in rags once it tears
    const wet = s.wet
    ctx.globalAlpha = 0.92 - wet * 0.42
    ctx.fillStyle = '#fffdf6'
    ctx.beginPath()
    ctx.arc(0, 0, P - 2, 0, TAU)
    const hole = s.torn ? P * 0.82 : max(0, wet - 0.45) * P * 0.9
    if (hole > 1) {
      for (let i = 0; i <= 14; i++) {
        const a = (-i / 14) * TAU
        const r = hole * (i % 2 ? 1 : 0.62)
        if (i) ctx.lineTo(cos(a) * r + 5, sin(a) * r + 3)
        else ctx.moveTo(cos(a) * r + 5, sin(a) * r + 3)
      }
    }
    ctx.fill('evenodd')
    ctx.fillStyle = `rgba(70,130,160,${wet * 0.45})`
    ctx.fill('evenodd')
    ctx.globalAlpha = 1
    ctx.strokeStyle = color
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(0, 0, P, 0, TAU)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,.55)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(0, 0, P + 1, 3, 5.4)
    ctx.stroke()
    if (under) {
      ctx.globalAlpha = 0.28
      ctx.fillStyle = water
      ctx.beginPath()
      ctx.arc(0, 0, P + 3, 0, TAU)
      ctx.fill()
    }
    ctx.restore()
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
    <AnticHost canvasRef={ref} behind className={className} style={{ height, borderRadius: 16, isolation: 'isolate', ...style }}>
      {children}
    </AnticHost>
  )
}
