import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface EmptyBinPedalProps extends AnticProps {
  /** Your "trash is empty" message, shown above the bin. */
  children?: ReactNode
  /** How many deleted items there are. When it grows, that many drop into the bin. Default 0. */
  count?: number
  /** Called when the pedal opens the lid. */
  onOpen?: () => void
  /** Called when a paper ball goes in. */
  onToss?: () => void
  /** Paper balls lying about, 0 to 6. Default 3. */
  balls?: number
  /** Does a moth fly out of the empty bin? Default `true`. */
  moth?: boolean
  /** Bin colour. Default `"#b9c3d4"` (steel). */
  color?: string
  /** Pedal and trim colour. Default `"#e8503a"`. */
  pedalColor?: string
  /** Paper colour. Default `"#f7f1e1"`. */
  paperColor?: string
  /** Height of the scene in px. Default 260. */
  height?: number
  className?: string
  style?: CSSProperties
}

const R = 56 // bin radius
const H = 118 // bin height
const F = 0.26 // how far we look down into it
const PR = 14 // paper ball radius

interface Paper {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  in: boolean
  falling: boolean // dropped in by `count`, does not come back
  born: number
}

/**
 * A pedal bin for an empty trash view. Stamp on the pedal and the lid flips
 * open (a moth flutters out), let go and it slams. Throw the paper balls in.
 */
export function EmptyBinPedal({
  children,
  count = 0,
  onOpen,
  onToss,
  balls = 3,
  moth = true,
  color = '#b9c3d4',
  pedalColor = '#e8503a',
  paperColor = '#f7f1e1',
  height = 260,
  className,
  style,
  ...schedule
}: EmptyBinPedalProps) {
  const enabled = useEnabled(schedule)
  const grips = useRef<(HTMLButtonElement | null)[]>([])
  const s = useRef({
    foot: false,
    open: 0, // lid angle
    vo: 0,
    stay: 0, // seconds the lid stays up by itself
    hop: 0,
    vh: 0,
    squash: 0,
    vq: 0,
    papers: [] as Paper[],
    held: -1,
    fly: -1, // seconds since the moth left
    seen: count,
    w: 0,
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const floor = h - 24
    const bx = w / 2
    const n = clamp(Math.round(balls), 0, 6)
    const free = s.papers.filter((p) => !p.falling)
    if (free.length !== n || s.w !== w) {
      s.w = w
      s.papers = Array.from({ length: n }, (_, i) => {
        const side = i % 2 ? -1 : 1
        const x = clamp(bx + side * (R + 46 + ((i / 2) | 0) * 40), PR, w - PR)
        return { x, y: floor - PR, vx: 0, vy: 0, a: i * 2, va: 0, in: false, falling: false, born: 1 }
      })
    }
    while (s.seen < count && s.papers.length < 18) {
      const k = count - s.seen
      s.seen++
      s.papers.push({ x: bx + rand(-16, 16), y: -30 - k * 60, vx: 0, vy: 80, a: rand(0, 6), va: rand(-5, 5), in: false, falling: true, born: 1 })
      s.stay = Math.max(s.stay, 1.3 + k * 0.12)
    }
    s.seen = count

    // lid
    s.stay = Math.max(0, s.stay - dt)
    const up = s.foot || s.held >= 0 || s.stay > 0
    const want = up ? 1.72 : 0
    if (reduced) s.open = want
    else {
      s.vo += ((want - s.open) * (up ? 260 : 150) - s.vo * (up ? 13 : 3)) * dt
      s.open += s.vo * dt
      if (s.open < 0) {
        // slam: the whole bin jumps
        if (s.vo < -4) {
          s.vh = -130
          s.vq += 3
        }
        s.open = 0
        s.vo = Math.abs(s.vo) > 1.5 ? -s.vo * 0.28 : 0
      }
    }
    if (moth && up && s.fly < 0 && s.open > 0.9 && !reduced && s.foot) s.fly = 0
    if (s.fly >= 0) {
      s.fly += dt
      if (s.fly > 5) s.fly = -1
    }
    s.vh += 1500 * dt
    s.hop = Math.min(0, s.hop + s.vh * dt)
    if (s.hop === 0) s.vh = s.vh > 50 ? -s.vh * 0.3 : 0
    s.vq += (-s.squash * 500 - s.vq * 16) * dt
    s.squash = reduced ? 0 : s.squash + s.vq * dt

    const top = floor - H + s.hop
    let busy: boolean = up || s.open > 0.001 || Math.abs(s.vo) > 0.05 || s.hop < 0 || s.vh < 0 || s.fly >= 0 || Math.abs(s.squash) + Math.abs(s.vq) * 0.05 > 0.002
    for (let i = s.papers.length; i--; ) {
      const p = s.papers[i]
      p.born = Math.min(1, p.born + dt * 3)
      if (p.born < 1) busy = true
      if (s.held === i) {
        const lx = p.x
        const ly = p.y
        p.x = lerp(p.x, clamp(pointer.x, PR, w - PR), Math.min(1, dt * 32))
        p.y = lerp(p.y, Math.min(pointer.y, floor - PR), Math.min(1, dt * 32))
        p.vx = lerp(p.vx, (p.x - lx) / Math.max(dt, 0.008), 0.4)
        p.vy = lerp(p.vy, (p.y - ly) / Math.max(dt, 0.008), 0.4)
        p.a += p.vx * dt * 0.02
        if (reduced && Math.abs(p.x - bx) < R && p.y < floor - H) p.in = true
        busy = true
        if (!p.in) continue
      }
      if (reduced && !p.in) {
        // no tumbling: it is either in the bin or back on the floor
        if (p.falling || p.vy < 0) p.in = true
        else {
          p.y = floor - PR
          p.vx = p.vy = p.va = 0
        }
      }
      if (!p.vx && !p.vy && !p.va && p.y >= floor - PR - 0.5 && !p.in) continue
      busy = true
      const oy = p.y
      p.vx = clamp(p.vx, -1500, 1500)
      p.vy = clamp(p.vy + 1700 * dt, -1500, 1500)
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.a += p.va * dt
      if (p.in) {
        p.x = clamp(p.x, bx - R + PR + 4, bx + R - PR - 4)
        if (p.y > floor - 30 || reduced) {
          // it lands on the bottom with a clunk
          s.vq += 2.6
          s.held = -1
          if (p.falling) s.papers.splice(i, 1)
          else {
            const x = pointer.x < w / 2 ? rand(PR + 8, Math.max(40, bx - R - 40)) : rand(Math.min(w - 40, bx + R + 40), w - PR - 8)
            Object.assign(p, { in: false, x, y: floor - PR, vx: 0, vy: 0, va: 0, born: reduced ? 1 : 0 })
            onToss?.()
          }
        }
        continue
      }
      // over the rim and coming down: in it goes, if the lid is up
      if (p.vy > 0 && oy <= top && p.y > top - 4 && Math.abs(p.x - bx) < R - 4 && s.open > 0.8) {
        p.in = true
        p.vx *= 0.3
        s.stay = 0.35
        continue
      }
      if (p.y + PR > top && Math.abs(p.x - bx) < R + PR) {
        const side = p.x < bx ? -1 : 1
        if (oy + PR <= top + 8 && Math.abs(p.x - bx) < R) {
          p.y = top - PR
          p.vy *= -0.4
          p.vx += side * 60
        } else {
          p.x = bx + side * (R + PR)
          p.vx = side * Math.abs(p.vx) * 0.5
        }
      }
      if (p.x < PR || p.x > w - PR) {
        p.x = clamp(p.x, PR, w - PR)
        p.vx *= -0.55
      }
      if (p.y > floor - PR) {
        p.y = floor - PR
        p.vy = p.vy > 90 ? -p.vy * 0.36 : 0
        p.vx *= Math.exp(-dt * (p.vy ? 0 : 3.2)) * (p.vy ? 0.8 : 1)
        p.va = p.vx / PR
        if (!p.vy && Math.abs(p.vx) < 6) p.vx = p.va = 0
      }
    }

    /* paint */
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,.4)'
    ctx.beginPath()
    ctx.ellipse(bx, floor, R * 1.15, 9, 0, 0, TAU)
    ctx.fill()
    for (const p of s.papers) if (!p.in && p.y > -PR) {
      const k = clamp((p.y - floor + 160) / 160, 0, 1)
      ctx.beginPath()
      ctx.ellipse(p.x, floor + 1, PR * k * p.born, 3.4 * k * p.born, 0, 0, TAU)
      ctx.fill()
    }

    ctx.save()
    ctx.translate(bx, floor + s.hop)
    ctx.scale(1 + s.squash * 0.5, 1 - s.squash * 0.5)
    // pedal
    const press = s.foot ? 5 : 0
    ctx.fillStyle = '#2a2f3b'
    ctx.fillRect(-10, -8 + press * 0.6, 20, 14)
    ctx.beginPath()
    ctx.roundRect(-32, 3 + press, 64, 14, 6)
    ctx.fillStyle = pedalColor
    ctx.fill()
    ctx.fillStyle = 'rgba(0,0,0,.25)'
    for (let i = -2; i < 3; i++) ctx.fillRect(i * 11 - 1.5, 6 + press, 3, 8)
    ctx.fillStyle = 'rgba(255,255,255,.35)'
    ctx.fillRect(-27, 4 + press, 54, 1.8)

    /** A ring of points on the lid, tipped back about its hinge by `a`. */
    const disc = (r: number, a: number, lift: number) => {
      ctx.beginPath()
      for (let i = 0; i <= 28; i++) {
        const th = (i / 28) * TAU
        const d = R + Math.sin(th) * r // from the hinge, at the back
        const y3 = d * Math.sin(a) + lift * Math.cos(a)
        const z3 = -R + d * Math.cos(a) - lift * Math.sin(a)
        ctx.lineTo(Math.cos(th) * r, -H + z3 * F - y3 * 0.97)
      }
      ctx.closePath()
    }
    const paintLid = () => {
      const a = s.open
      const under = a > 1.2
      ctx.fillStyle = under ? '#6d778b' : color
      disc(R + 3, a, 0)
      ctx.fill()
      ctx.fillStyle = under ? 'rgba(0,0,0,.25)' : 'rgba(0,0,0,.28)'
      ctx.fill()
      disc(R + 1, a, under ? -2 : 7)
      ctx.fillStyle = color
      ctx.fill()
      const g = ctx.createLinearGradient(-R, 0, R, 0)
      g.addColorStop(0, 'rgba(0,0,0,.25)')
      g.addColorStop(0.3, 'rgba(255,255,255,.7)')
      g.addColorStop(0.55, 'rgba(255,255,255,.05)')
      g.addColorStop(1, 'rgba(0,0,0,.35)')
      ctx.fillStyle = g
      ctx.fill()
      if (!under) {
        // a low dome with a knob on it
        for (let i = 1; i < 9; i++) {
          disc((R + 1) * (1 - (i / 9) ** 2 * 0.8), a, 7 + i * 2.1)
          ctx.fillStyle = color
          ctx.fill()
          ctx.fillStyle = g
          ctx.fill()
        }
        disc(9, a, 28)
        ctx.fillStyle = pedalColor
        ctx.fill()
        disc(7, a, 31)
        ctx.fill()
        disc(5, a, 32)
        ctx.fillStyle = 'rgba(255,255,255,.4)'
        ctx.fill()
      } else {
        // the inside of the lid is in shade
        disc(R - 8, a, -3)
        ctx.fillStyle = 'rgba(10,14,24,.4)'
        ctx.fill()
      }
    }
    if (s.open > 0.9) paintLid()

    // dark inside, then whatever is falling through it, then the front wall
    ctx.fillStyle = '#0a0d15'
    ctx.beginPath()
    ctx.ellipse(0, -H, R, R * F, 0, 0, TAU)
    ctx.fill()
    const front = () => {
      ctx.beginPath()
      ctx.moveTo(-R, -H)
      ctx.ellipse(0, -H, R, R * F, 0, Math.PI, 0, true)
      ctx.lineTo(R - 5, -8)
      ctx.ellipse(0, -8, R - 5, 11, 0, 0, Math.PI)
      ctx.closePath()
    }
    ctx.restore()
    for (const p of s.papers) if (p.in) wad(ctx, p, paperColor)
    ctx.save()
    ctx.translate(bx, floor + s.hop)
    ctx.scale(1 + s.squash * 0.5, 1 - s.squash * 0.5)
    front()
    ctx.fillStyle = color
    ctx.fill()
    const g = ctx.createLinearGradient(-R, 0, R, 0)
    ;[[0, 'rgba(0,0,0,.45)'], [0.18, 'rgba(255,255,255,.1)'], [0.3, 'rgba(255,255,255,.8)'], [0.42, 'rgba(255,255,255,.08)'], [0.7, 'rgba(0,0,0,.12)'], [0.9, 'rgba(0,0,0,.4)'], [1, 'rgba(255,255,255,.12)']].forEach(([o, c]) => g.addColorStop(o as number, c as string))
    ctx.fillStyle = g
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.65)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.ellipse(0, -H, R, R * F, 0, 0, Math.PI)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(0,0,0,.4)'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.ellipse(0, -11, R - 4, 11, 0, 0.05, Math.PI - 0.05)
    ctx.stroke()
    if (s.open <= 0.9) paintLid()
    ctx.restore()

    for (const p of s.papers) if (!p.in) wad(ctx, p, paperColor)

    if (s.fly >= 0) {
      const f = s.fly
      const mx = bx + Math.sin(f * 2.6) * (30 + f * 34) + f * 12
      const my = floor - H - 6 - f * 46 + Math.sin(f * 9) * 9
      const flap = Math.abs(Math.sin(t * 34)) * 0.85 + 0.15
      ctx.globalAlpha = clamp((4.6 - f) * 1.4, 0, 1)
      ctx.save()
      ctx.translate(mx, my)
      ctx.rotate(Math.cos(f * 2.6) * 0.4)
      for (const d of [-1, 1]) {
        ctx.save()
        ctx.scale(d * flap, 1)
        ctx.fillStyle = '#d9c7a4'
        ctx.beginPath()
        ctx.ellipse(8, -4, 9, 6.5, -0.5, 0, TAU)
        ctx.ellipse(6, 5, 6, 5, 0.6, 0, TAU)
        ctx.fill()
        ctx.fillStyle = '#8a6f4d'
        ctx.beginPath()
        ctx.arc(9, -5, 2.4, 0, TAU)
        ctx.fill()
        ctx.restore()
      }
      ctx.fillStyle = '#6b533a'
      ctx.beginPath()
      ctx.ellipse(0, 0, 2.4, 7, 0, 0, TAU)
      ctx.fill()
      ctx.restore()
      ctx.globalAlpha = 1
    }

    const lift = h - height
    s.papers.forEach((p, i) => {
      const b = grips.current[i]
      if (b) b.style.transform = `translate(${p.x - 22}px,${p.y - 22 - lift}px)`
    })
    return reduced ? s.stay > 0 || s.held >= 0 : busy
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)

  const stamp = (down: boolean) => {
    if (s.foot === down) return
    s.foot = down
    if (down) onOpen?.()
    else s.stay = Math.max(s.stay, 0.25)
    wake()
  }
  useEffect(() => () => void (s.foot = false), [])

  const clear: CSSProperties = { position: 'absolute', padding: 0, border: 0, background: 'none', touchAction: 'none' }
  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
      <div style={{ position: 'relative', height }}>
        {enabled && (
          <>
            <button
              type="button"
              aria-label="Bin pedal. Press to open the lid"
              onPointerDown={(e) => {
                if (e.button) return
                e.currentTarget.setPointerCapture(e.pointerId)
                stamp(true)
              }}
              onLostPointerCapture={() => stamp(false)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && stamp(true)}
              onKeyUp={() => stamp(false)}
              onBlur={() => stamp(false)}
              style={{ ...clear, left: '50%', bottom: 0, width: 112, height: 134, marginLeft: -56, borderRadius: 12, cursor: 'pointer', zIndex: 2 }}
            />
            {Array.from({ length: clamp(Math.round(balls), 0, 6) }, (_, i) => (
              <button
                key={i}
                ref={(b) => {
                  grips.current[i] = b
                }}
                type="button"
                aria-label="Paper ball. Throw it in the bin"
                onPointerDown={(e) => {
                  if (e.button) return
                  e.currentTarget.setPointerCapture(e.pointerId)
                  s.held = i
                  wake()
                }}
                onLostPointerCapture={() => {
                  s.held = -1
                  s.stay = 1.1
                  wake()
                }}
                onClick={(e) => {
                  const p = s.papers[i]
                  if (e.detail || !p || p.in) return
                  // keyboard: a lob that always goes in
                  s.stay = 1.4
                  p.vy = -900
                  p.vx = (s.w / 2 - p.x) / 0.9
                  wake()
                }}
                style={{ ...clear, left: 0, top: 0, width: 44, height: 44, borderRadius: '50%', cursor: 'grab', zIndex: 3 }}
              />
            ))}
          </>
        )}
      </div>
    </AnticHost>
  )
}

const EDGE = [1, 0.86, 0.98, 0.9, 1.04, 0.88, 0.97, 0.85, 1.02, 0.92]

/** A crumpled ball of paper: a lumpy outline with folded facets. */
function wad(ctx: CanvasRenderingContext2D, p: Paper, color: string) {
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.scale(p.born, p.born)
  ctx.rotate(p.a)
  const at = (i: number, k = 1): [number, number] => {
    const a = (i / 10) * TAU
    const r = PR * EDGE[i % 10] * k
    return [Math.cos(a) * r, Math.sin(a) * r]
  }
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i < 10; i++) ctx.lineTo(...at(i))
  ctx.closePath()
  ctx.fill()
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(0,0,0,.24)' : i % 3 === 1 ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.09)'
    ctx.beginPath()
    ctx.moveTo(...at(i))
    ctx.lineTo(...at(i + 1))
    ctx.lineTo(...at(i * 3 + 2, 0.4))
    ctx.fill()
  }
  ctx.restore()
}
