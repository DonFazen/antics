import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface StorageBlockedCookieJarProps extends AnticProps {
  /** Your notice: what will not be remembered, and a button to carry on anyway. Shown above the jar. */
  children?: ReactNode
  /** Is storage blocked? The lid stays shut while it is. Default `true`. */
  blocked?: boolean
  /** Cookies that rain into the jar once storage is allowed, 1 to 14. Default 9. */
  cookies?: number
  /** Word on the jar's label. Default `"COOKIES"`. */
  label?: string
  /** Called when someone tries to put a cookie in a blocked jar. */
  onTry?: () => void
  /** Cookie colour. Default `"#d99a52"`. */
  cookieColor?: string
  /** Chocolate chip colour. Default `"#4a2a18"`. */
  chipColor?: string
  /** Lid and label colour. Default `"#e8503a"`. */
  lidColor?: string
  /** Height of the scene in px. Default 250. */
  height?: number
  className?: string
  style?: CSSProperties
}

const R = 20
const HW = 62 // half the width of the jar
const JH = 146
const NECK = 50 // half the width of its mouth

interface Cookie {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  in: boolean
  /** Which of the ones on the counter it is, or -1 for a delivery. */
  own: number
  /** 0..1 while a fresh one appears. */
  born: number
  /** Where it was last frame. */
  lx?: number
  ly?: number
}

/**
 * An empty cookie jar for when storage is blocked. Throw a cookie at it: the
 * lid clamps down and the cookie breaks into crumbs. Once storage is allowed
 * the lid flies off, cookies rain in, and yours go in too.
 */
export function StorageBlockedCookieJar({
  children,
  blocked = true,
  cookies = 9,
  label = 'COOKIES',
  onTry,
  cookieColor = '#d99a52',
  chipColor = '#4a2a18',
  lidColor = '#e8503a',
  height = 250,
  className,
  style,
  ...schedule
}: StorageBlockedCookieJarProps) {
  const enabled = useEnabled(schedule)
  const grips = useRef<(HTMLButtonElement | null)[]>([])
  const s = useRef({
    list: [] as Cookie[],
    crumbs: [] as number[][], // x, y, vx, vy, r, life, angle
    held: -1,
    lid: 0, // height above the jar
    vl: 0,
    off: 0, // 0 on the jar, 1 lying beside it
    tilt: 0,
    vt: 0,
    rock: 0,
    vr: 0,
    due: 0,
    next: 0,
    was: true,
    calm: 0,
    w: 0,
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const floor = h - 16
    const jx = w / 2
    const top = floor - JH
    const spots = [jx - HW - 58, jx + HW + 58, jx + HW + 104].filter((x) => x > R && x < w - R)
    if (s.w !== w) {
      s.list = s.list.filter((c) => c.in)
      for (const c of s.list) c.x += (w - s.w) / 2
      spots.forEach((x, i) => s.list.push({ x, y: floor - R, vx: 0, vy: 0, a: i * 1.3, va: 0, in: false, own: i, born: 1 }))
      s.w = w
    }
    if (s.was !== blocked) {
      s.was = blocked
      if (blocked) {
        s.list = s.list.filter((c) => c.own >= 0 && !c.in)
        s.due = 0
      } else {
        s.vl = 620
        s.due = clamp(Math.round(cookies), 1, 14)
        s.next = 0.45
      }
      spots.forEach((x, i) => {
        if (!s.list.some((c) => c.own === i)) s.list.push({ x, y: floor - R, vx: 0, vy: 0, a: 0, va: 0, in: false, own: i, born: 0 })
      })
    }
    let busy = false
    // deliveries drop straight down the neck
    if (s.due > 0) {
      busy = true
      s.next -= dt
      if (s.next <= 0 || reduced) {
        const k = reduced ? s.due : 1
        for (let i = 0; i < k; i++) s.list.push({ x: jx + (reduced ? ((i % 3) - 1) * 38 : rand(-24, 24)), y: reduced ? floor - R - 6 - ((i / 3) | 0) * 34 : top - 110, vx: rand(-20, 20), vy: 260, a: rand(0, 6), va: rand(-6, 6), in: reduced, own: -1, born: 1 })
        s.due -= k
        s.next = 0.11
      }
    }

    // lid: rattles while blocked, flips off to one side when allowed
    if (blocked) {
      s.off = reduced ? 0 : lerp(s.off, 0, 1 - Math.exp(-dt * 9))
      s.vl -= 1900 * dt
      s.lid = Math.max(0, s.lid + s.vl * dt)
      if (s.lid === 0 && s.vl < 0) s.vl = s.vl < -60 ? -s.vl * 0.35 : 0
      if (s.lid > 0 || s.off > 0.003) busy = true
    } else {
      s.off = reduced ? 1 : Math.min(1, s.off + dt * 1.7)
      if (s.off < 1) busy = true
    }
    if (reduced) s.lid = s.vl = 0
    s.vt += (-s.tilt * 420 - s.vt * 9) * dt
    s.tilt = reduced ? 0 : s.tilt + s.vt * dt
    s.vr += (-s.rock * 300 - s.vr * 8) * dt
    s.rock = reduced ? 0 : s.rock + s.vr * dt
    if (Math.abs(s.vt) + Math.abs(s.vr) > 0.03) busy = true

    const smash = (c: Cookie) => {
      for (let i = 0; i < 22 && !reduced; i++) {
        const big = i < 6
        s.crumbs.push([c.x + rand(-10, 10), c.y + rand(-10, 10), rand(-230, 230) + c.vx * 0.2, rand(-330, 40), big ? rand(6, 10) : rand(1.5, 3.4), rand(1, 1.9), rand(0, 6)])
      }
      s.crumbs.splice(0, s.crumbs.length - 70)
      s.vt += (c.x < jx ? -1 : 1) * 5
      s.vl = Math.max(s.vl, 170)
      s.vr += (c.x < jx ? 1 : -1) * 0.9
      Object.assign(c, { x: spots[c.own] ?? spots[0], y: floor - R, vx: 0, vy: 0, va: 0, a: rand(0, 6), born: reduced ? 1 : -0.6 })
      onTry?.()
    }

    const n = reduced ? 1 : 3
    const q = dt / n
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < s.list.length; i++) {
        const c = s.list[i]
        if (c.born < 1) {
          c.born = reduced ? 1 : Math.min(1, c.born + q * 3)
          busy = true
          continue
        }
        if (c.own >= 0 && s.held === c.own && !c.in) {
          busy = true
          const lx = c.x
          const ly = c.y
          const e = Math.min(1, q * 34)
          c.x = lerp(c.x, clamp(pointer.x, R, w - R), e)
          c.y = lerp(c.y, clamp(pointer.y, R, floor - R), e)
          c.vx = lerp(c.vx, (c.x - lx) / Math.max(q, 0.003), 0.3)
          c.vy = lerp(c.vy, (c.y - ly) / Math.max(q, 0.003), 0.3)
          c.va = c.vx * 0.012
        } else if (reduced) {
          // no flight: dropped over the jar it goes in or breaks, anywhere else it goes home
          if (c.in) continue
          const aimed = Math.abs(c.x - jx) < HW + R && c.y < floor - R - 30
          if ((aimed || c.vy < 0) && blocked) smash(c)
          else if (aimed || c.vy < 0) Object.assign(c, { in: true, x: jx, y: top + 34 })
          else Object.assign(c, { x: spots[c.own], y: floor - R })
          c.vx = c.vy = c.va = 0
          continue
        } else {
          c.vy += 1700 * q
          c.vx = clamp(c.vx, -1300, 1300)
          c.x += c.vx * q
          c.y += clamp(c.vy, -1300, 1300) * q
        }
        c.a += c.va * q
        const speed = Math.hypot(c.vx, c.vy)
        if (c.in) {
          const side = HW - R - 3
          if (Math.abs(c.x - jx) > side) {
            c.x = jx + Math.sign(c.x - jx) * side
            c.vx *= -0.3
          }
          if (c.y > floor - R - 6) {
            c.y = floor - R - 6
            c.vy *= -0.2
            c.vx *= 0.9
          }
        } else {
          const lidTop = top - 18
          const over = Math.abs(c.x - jx) < HW + R * 0.6 && c.y + R > (s.off < 0.5 ? lidTop : top)
          if (over) {
            if (s.off < 0.5 && blocked) {
              // the jar will not have it
              if (speed > 150 || s.held !== c.own) {
                if (s.held === c.own) s.held = -1
                smash(c)
                continue
              }
              c.x = jx + Math.sign(c.x - jx || 1) * (HW + R)
            } else if (Math.abs(c.x - jx) < NECK - R * 0.35 && c.y < top + 30) {
              c.in = true
              if (s.held === c.own) s.held = -1
              c.vx *= 0.3
              s.vr += rand(-0.3, 0.3)
            } else if (c.y < top + 6 && Math.abs(c.x - jx) < HW) c.x += Math.sign(jx - c.x) * 200 * q
            else {
              c.x = jx + Math.sign(c.x - jx || 1) * (HW + R)
              c.vx *= -0.4
            }
          }
          if (c.x < R || c.x > w - R) {
            c.x = clamp(c.x, R, w - R)
            c.vx *= -0.5
          }
          if (c.y > floor - R) {
            c.y = floor - R
            c.vy = c.vy > 90 ? -c.vy * 0.3 : 0
            c.vx *= Math.exp(-q * 1.8)
            c.va = c.vx / R // rolls on its edge
          }
        }
        for (let j = 0; j < i; j++) {
          const o = s.list[j]
          if (o.in !== c.in || o.born < 1) continue
          const dx = c.x - o.x
          const dy = c.y - o.y
          const d = Math.hypot(dx, dy) || 1
          const deep = 2 * R - 3 - d
          if (deep <= 0) continue
          const nx = dx / d
          const ny = dy / d
          c.x += nx * deep * 0.5
          c.y += ny * deep * 0.5
          o.x -= nx * deep * 0.5
          o.y -= ny * deep * 0.5
          const v = (c.vx - o.vx) * nx + (c.vy - o.vy) * ny
          if (v < 0) {
            c.vx -= nx * v * 0.6
            c.vy -= ny * v * 0.6
            o.vx += nx * v * 0.6
            o.vy += ny * v * 0.6
          }
        }
        if (c.in) {
          c.vx *= Math.exp(-q * 5)
          c.vy *= Math.exp(-q * 2)
          c.va *= Math.exp(-q * 7)
        }
      }
    }

    // asleep once nothing has really moved for a moment
    let moved = 0
    for (const c of s.list) {
      moved = Math.max(moved, Math.abs(c.x - (c.lx ?? 0)) + Math.abs(c.y - (c.ly ?? 0)))
      c.lx = c.x
      c.ly = c.y
    }
    s.calm = moved > 0.25 ? 0 : s.calm + dt
    if (s.calm < 0.4) busy = true

    /* paint */
    ctx.clearRect(0, 0, w, h)
    const shadow = (x: number, r: number) => {
      ctx.fillStyle = 'rgba(0,0,0,.35)'
      ctx.beginPath()
      ctx.ellipse(x, floor + 1, r, r * 0.14 + 2, 0, 0, TAU)
      ctx.fill()
    }
    shadow(jx, HW * 1.15)
    for (const c of s.list) if (!c.in && c.born > 0) shadow(c.x, R * clamp(1 - (floor - R - c.y) / 200, 0, 1) * c.born)

    ctx.save()
    ctx.translate(jx, floor)
    ctx.rotate(s.rock * 0.12)
    ctx.translate(-jx, -floor)
    const glass = () => {
      ctx.beginPath()
      ctx.moveTo(jx - NECK, top)
      ctx.lineTo(jx - NECK, top + 9)
      ctx.quadraticCurveTo(jx - HW, top + 14, jx - HW, top + 34)
      ctx.lineTo(jx - HW, floor - 18)
      ctx.quadraticCurveTo(jx - HW, floor, jx - HW + 18, floor)
      ctx.lineTo(jx + HW - 18, floor)
      ctx.quadraticCurveTo(jx + HW, floor, jx + HW, floor - 18)
      ctx.lineTo(jx + HW, top + 34)
      ctx.quadraticCurveTo(jx + HW, top + 14, jx + NECK, top + 9)
      ctx.lineTo(jx + NECK, top)
      ctx.closePath()
    }
    glass()
    ctx.fillStyle = 'rgba(175,215,240,.14)'
    ctx.fill()
    // a few sad crumbs at the bottom
    ctx.fillStyle = cookieColor
    for (const [cx, r] of [[-26, 2.2], [-17, 3], [4, 2], [13, 3.4], [31, 2.3]]) {
      ctx.beginPath()
      ctx.arc(jx + cx, floor - 6 - r, r, 0, TAU)
      ctx.fill()
    }
    for (const c of s.list) if (c.in) cookie(ctx, c, cookieColor, chipColor)
    glass()
    const g = ctx.createLinearGradient(jx - HW, 0, jx + HW, 0)
    ;[[0, 'rgba(255,255,255,.4)'], [0.08, 'rgba(255,255,255,.05)'], [0.14, 'rgba(255,255,255,.5)'], [0.24, 'rgba(255,255,255,.06)'], [0.8, 'rgba(255,255,255,.02)'], [0.93, 'rgba(255,255,255,.28)'], [1, 'rgba(10,30,60,.25)']].forEach(([o, c]) => g.addColorStop(o as number, c as string))
    ctx.fillStyle = g
    ctx.fill()
    ctx.strokeStyle = 'rgba(225,240,255,.75)'
    ctx.lineWidth = 2
    ctx.stroke()
    // paper label
    ctx.fillStyle = '#fff6e2'
    ctx.strokeStyle = lidColor
    ctx.beginPath()
    ctx.roundRect(jx - 46, top + 50, 92, 34, 6)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = lidColor
    ctx.font = '800 14px system-ui,sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, jx, top + 68, 76)
    ctx.restore()

    // the lid, on its way between the jar and the counter
    const o = s.off
    const e = o * o * (3 - 2 * o)
    const rest = Math.max(NECK + 14, jx - HW - 74)
    ctx.save()
    ctx.translate(lerp(jx, rest, e), lerp(top - s.lid, floor - 2, e) - Math.sin(o * Math.PI) * 95)
    ctx.rotate(s.tilt * 0.3 + (o < 1 ? e * TAU : 0))
    const lid = () => {
      ctx.beginPath()
      ctx.roundRect(-NECK - 7, -11, NECK * 2 + 14, 15, 4)
      ctx.moveTo(-NECK, -10)
      ctx.bezierCurveTo(-NECK + 6, -25, NECK - 6, -25, NECK, -10)
      ctx.moveTo(9, -27)
      ctx.arc(0, -27, 9, 0, TAU)
      ctx.fill()
    }
    ctx.fillStyle = lidColor
    lid()
    const lg = ctx.createLinearGradient(-NECK, 0, NECK, 0)
    lg.addColorStop(0, 'rgba(0,0,0,.3)')
    lg.addColorStop(0.25, 'rgba(255,255,255,.5)')
    lg.addColorStop(0.5, 'rgba(255,255,255,0)')
    lg.addColorStop(1, 'rgba(0,0,0,.4)')
    ctx.fillStyle = lg
    lid()
    ctx.restore()

    for (const c of s.list) if (!c.in && c.born > 0) cookie(ctx, c, cookieColor, chipColor)
    s.crumbs = s.crumbs.filter((c) => (c[5] -= dt) > 0)
    for (const c of s.crumbs) {
      busy = true
      c[3] += 1500 * dt
      c[0] += c[2] * dt
      c[1] += c[3] * dt
      if (c[1] > floor - 4) {
        c[1] = floor - 4
        c[3] *= -0.3
        c[2] *= 0.7
      } else c[6] += c[2] * dt * 0.06
      ctx.globalAlpha = Math.min(1, c[5] * 2.5)
      ctx.save()
      ctx.translate(c[0], c[1])
      ctx.rotate(c[6])
      ctx.fillStyle = cookieColor
      ctx.beginPath()
      // big ones are wedges of cookie, small ones are specks
      if (c[4] > 5) {
        ctx.moveTo(-c[4], c[4] * 0.7)
        ctx.lineTo(0, -c[4])
        ctx.quadraticCurveTo(c[4] * 1.3, -c[4] * 0.2, c[4], c[4] * 0.8)
      } else ctx.arc(0, 0, c[4], 0, TAU)
      ctx.fill()
      ctx.restore()
    }
    ctx.globalAlpha = 1

    for (const c of s.list) {
      const b = c.own >= 0 && grips.current[c.own]
      if (!b) continue
      b.style.transform = `translate(${c.x - 26}px,${c.y - 26 - (h - height)}px)`
      b.style.visibility = c.in ? 'hidden' : 'visible'
    }
    for (let i = spots.length; i < 3; i++) if (grips.current[i]) grips.current[i]!.style.visibility = 'hidden'
    return s.held >= 0 || (busy && !reduced)
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(() => () => void (s.held = -1), [])

  const clear: CSSProperties = { position: 'absolute', padding: 0, border: 0, background: 'none' }
  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
      <div style={{ position: 'relative', height }}>
        {enabled && (
          <>
            <button
              type="button"
              aria-label={blocked ? 'Cookie jar. The lid will not budge' : 'Cookie jar'}
              onClick={() => {
                if (blocked) s.vl = 330
                s.vt += rand(-1, 1) < 0 ? -7 : 7
                s.vr += rand(-1, 1) < 0 ? -1.6 : 1.6
                for (const c of s.list) if (c.in) c.vy -= rand(160, 380)
                wake()
              }}
              style={{ ...clear, left: '50%', bottom: 14, width: HW * 2, height: JH + 36, marginLeft: -HW, borderRadius: 16, cursor: 'pointer', zIndex: 2 }}
            />
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                ref={(b) => {
                  grips.current[i] = b
                }}
                type="button"
                aria-label="Cookie. Drop it in the jar"
                onPointerDown={(e) => {
                  if (e.button) return
                  e.currentTarget.setPointerCapture(e.pointerId)
                  s.held = i
                  wake()
                }}
                onLostPointerCapture={() => {
                  s.held = -1
                  wake()
                }}
                onClick={(e) => {
                  const c = s.list.find((c) => c.own === i)
                  if (e.detail || !c || c.in) return
                  c.vy = -900 // keyboard: a lob at the jar
                  c.vx = (s.w / 2 - c.x) / 0.95
                  wake()
                }}
                style={{ ...clear, left: 0, top: 0, width: 52, height: 52, borderRadius: '50%', cursor: 'grab', touchAction: 'none', zIndex: 3 }}
              />
            ))}
          </>
        )}
      </div>
    </AnticHost>
  )
}

const CHIPS = [[-0.45, -0.35], [0.2, -0.55], [0.55, 0], [0.1, 0.05], [-0.5, 0.3], [0.05, 0.6], [0.5, 0.5]]

function cookie(ctx: CanvasRenderingContext2D, c: Cookie, color: string, chip: string) {
  ctx.save()
  ctx.translate(c.x, c.y)
  const k = Math.max(0, c.born)
  ctx.scale(k, k)
  ctx.rotate(c.a)
  ctx.beginPath()
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * TAU
    const r = R * (0.97 + Math.sin(i * 2.6) * 0.03)
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  ctx.fillStyle = color
  ctx.fill()
  ctx.strokeStyle = 'rgba(90,45,10,.45)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = chip
  for (const [x, y] of CHIPS) {
    ctx.beginPath()
    ctx.ellipse(x * R, y * R, 3.3, 2.7, x * 3, 0, TAU)
    ctx.fill()
  }
  // light from the top left, whichever way it has rolled
  ctx.rotate(-c.a)
  const g = ctx.createRadialGradient(-R * 0.4, -R * 0.5, 2, 0, 0, R)
  g.addColorStop(0, 'rgba(255,240,205,.5)')
  g.addColorStop(0.6, 'rgba(255,240,205,0)')
  g.addColorStop(1, 'rgba(70,30,0,.35)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, R, 0, TAU)
  ctx.fill()
  ctx.restore()
}
