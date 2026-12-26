import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PeelStickerCardProps extends AnticProps {
  /** The sticker: an image or card. */
  children: ReactNode
  /** What is stuck underneath, shown as the sticker peels. Treat it as a bonus, not as required content. */
  under?: ReactNode
  /** Pull far enough and the whole sticker comes off. `false` always presses it back down. Default `true`. */
  removable?: boolean
  /** Seconds until a removed sticker is stuck back on. 0 leaves it off. Default 0. */
  restick?: number
  /** Called once the sticker has come right off. */
  onPeel?: () => void
  /** Colour of the paper back. */
  back?: string
  /** Corner radius of the sticker, in px. Default 12. */
  radius?: number
  /** The corner that sits slightly lifted at rest. Default `"br"`. */
  corner?: 'tl' | 'tr' | 'br' | 'bl'
  /** How far that corner is lifted at rest, in px. 0 lies flat. Default 30. */
  lift?: number
  className?: string
  style?: CSSProperties
}

const BLEED = 90
const OVER = 60 // furthest the folded flap may stick out past the sticker
const ARC = 5 // points per rounded corner
const N = ARC * 4
const CORNERS = ['tl', 'tr', 'br', 'bl']
const GRAB = 44
const RIP = 0.62 // pull this share of the way across and the rest comes off by itself

/**
 * A sticker you can peel. One corner sits slightly lifted; drag any corner
 * and the sticker folds back along a true crease, showing its paper back, a
 * curl shadow and whatever is underneath. Let go early and it presses back
 * down; pull it most of the way across and the whole sticker comes off.
 */
export function PeelStickerCard({
  children,
  under,
  removable = true,
  restick = 0,
  onPeel,
  back = '#eceef2',
  radius = 12,
  corner = 'br',
  lift = 30,
  className,
  style,
  ...schedule
}: PeelStickerCardProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const front = useRef<HTMLDivElement | null>(null)
  const [off, setOff] = useState(false)
  const home = Math.max(0, CORNERS.indexOf(corner))
  // (u, v) is how far the lifted corner has travelled into the sticker, along x and y.
  const s = useRef({
    c: -1,
    u: 0,
    v: 0,
    du: 0,
    dv: 0,
    held: false,
    rip: 0, // seconds since it tore free, 0 while it is still stuck
    poly: new Float32Array(N * 2),
    keep: new Float32Array(N * 4 + 8),
    cut: new Float32Array(N * 4 + 8),
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const f = front.current
    if (!f) return false
    const fw = f.offsetWidth
    const fh = f.offsetHeight
    if (off || fw < 16 || fh < 16) return false
    const x0 = BLEED + f.offsetLeft
    const y0 = BLEED + f.offsetTop
    if (s.c < 0) s.c = home

    // which corner wants to be up: the one under the pointer, else the resting one
    let want = home
    let len = lift
    const px = pointer.x - x0
    const py = pointer.y - y0
    if (!reduced && !s.held && px > -8 && py > -8 && px < fw + 8 && py < fh + 8) {
      const k = px < fw / 2 ? (py < fh / 2 ? 0 : 3) : py < fh / 2 ? 1 : 2
      if (Math.hypot(px - (k === 0 || k === 3 ? 0 : fw), py - (k < 2 ? 0 : fh)) < 70) {
        want = k
        len = lift * 1.5 + 8
      }
    }

    const sx = s.c === 0 || s.c === 3 ? 1 : -1
    const sy = s.c < 2 ? 1 : -1
    const cx = sx > 0 ? x0 : x0 + fw
    const cy = sy > 0 ? y0 : y0 + fh
    let tu = 0
    let tv = 0
    let moving = false
    if (s.rip) {
      // torn free: the crease runs on across the rest while the sticker fades away
      s.rip += dt
      const m = Math.hypot(s.u, s.v) || 1
      const step = Math.min(dt * (900 + s.rip * 5000), 90) / m
      s.u += s.u * step
      s.v += s.v * step
      if (reduced || s.rip > 0.42) {
        s.rip = s.u = s.v = s.du = s.dv = 0
        f.style.clipPath = ''
        setOff(true)
        onPeel?.()
        return false
      }
    } else if (s.held) {
      const ru = Math.max(0, (pointer.x - cx) * sx)
      const rv = Math.max(0, (pointer.y - cy) * sy)
      if (removable && ru * ru + rv * rv > RIP * (ru * fw + rv * fh) && ru + rv > GRAB) {
        s.rip = 1e-3
        wake()
      }
      tu = Math.min(ru, fw)
      tv = Math.min(rv, fh)
      // on a long pull the far end of the flap swings out past the sticker: hold the corner back a little to keep it near
      for (let i = 0; i < 24; i++) {
        const m = tu * tu + tv * tv || 1
        if (tv * (1 - (2 * tv * fh) / m) > OVER) tv *= 0.93
        else if (tu * (1 - (2 * tu * fw) / m) > OVER) tu *= 0.93
        else break
      }
    } else if (want === s.c) {
      tu = tv = Math.min(len, fw / 2, fh / 2) * 0.7071
    } else if (Math.hypot(s.u, s.v) < 1.5) {
      // pressed flat: the other corner lifts from the next frame
      s.c = want
      s.u = s.v = s.du = s.dv = 0
      moving = true
    }

    if (s.rip) moving = true
    else if (reduced) {
      s.u = tu
      s.v = tv
    } else {
      const k = s.held ? 620 : 170
      const c = s.held ? 42 : 17
      const steps = Math.ceil(dt / 0.012) || 1
      const hdt = dt / steps
      for (let i = 0; i < steps; i++) {
        s.du += ((tu - s.u) * k - s.du * c) * hdt
        s.dv += ((tv - s.v) * k - s.dv * c) * hdt
        s.u += s.du * hdt
        s.v += s.dv * hdt
        if (s.u < 0 || s.u > fw) {
          s.u = clamp(s.u, 0, fw)
          s.du = 0
        }
        if (s.v < 0 || s.v > fh) {
          s.v = clamp(s.v, 0, fh)
          s.dv = 0
        }
      }
      if (Math.abs(tu - s.u) + Math.abs(tv - s.v) > 0.3 || Math.abs(s.du) + Math.abs(s.dv) > 3) moving = true
    }

    const d = Math.hypot(s.u, s.v)
    if (d < 1) {
      f.style.clipPath = ''
      return moving
    }
    // The crease is the line halfway between where the corner was and where it is now.
    const nx = (s.u * sx) / d
    const ny = (s.v * sy) / d
    const mx = cx + (nx * d) / 2
    const my = cy + (ny * d) / 2

    // outline of the sticker, corners rounded
    const r = clamp(radius, 0, Math.min(fw, fh) / 2)
    const P = s.poly
    for (let k = 0, i = 0; k < 4; k++) {
      const ax = k === 0 || k === 3 ? x0 + r : x0 + fw - r
      const ay = k < 2 ? y0 + r : y0 + fh - r
      for (let j = 0; j < ARC; j++) {
        const an = Math.PI + ((k + j / (ARC - 1)) * Math.PI) / 2
        P[i++] = ax + Math.cos(an) * r
        P[i++] = ay + Math.sin(an) * r
      }
    }
    // split it along the crease: `keep` stays stuck, `cut` is lifted and stored already folded over
    const K = s.keep
    const Q = s.cut
    let nk = 0
    let nq = 0
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N
      const ax = P[2 * i]
      const ay = P[2 * i + 1]
      const bx = P[2 * j]
      const by = P[2 * j + 1]
      const da = (ax - mx) * nx + (ay - my) * ny
      const db = (bx - mx) * nx + (by - my) * ny
      if (da >= 0) {
        K[nk++] = ax
        K[nk++] = ay
      }
      if (da <= 0) {
        Q[nq++] = ax - 2 * da * nx
        Q[nq++] = ay - 2 * da * ny
      }
      if (da * db < 0) {
        const t = da / (da - db)
        const ix = ax + (bx - ax) * t
        const iy = ay + (by - ay) * t
        K[nk++] = ix
        K[nk++] = iy
        Q[nq++] = ix
        Q[nq++] = iy
      }
    }
    if (nq < 6) {
      f.style.clipPath = ''
      return moving
    }
    let path = ''
    for (let i = 0; i < nk; i += 2) path += `${i ? ',' : ''}${(K[i] - x0).toFixed(1)}px ${(K[i + 1] - y0).toFixed(1)}px`
    f.style.clipPath = nk > 5 ? `polygon(${path})` : 'inset(50%)'

    // the folded-over flap: paper back, a shadow underneath and shading across the curl
    ctx.save()
    if (s.rip) {
      ctx.globalAlpha = clamp(1.2 - s.rip * 4.5, 0, 1)
      ctx.translate(0, s.rip * s.rip * 160)
    }
    ctx.beginPath()
    for (let i = 0; i < nq; i += 2) ctx.lineTo(Q[i], Q[i + 1])
    ctx.closePath()
    ctx.shadowColor = 'rgba(0,0,0,.5)'
    ctx.shadowBlur = 6 + d * 0.16
    ctx.shadowOffsetX = nx * d * 0.05
    ctx.shadowOffsetY = ny * d * 0.05 + 2
    ctx.fillStyle = back
    ctx.fill()
    ctx.shadowColor = 'transparent'
    const g = ctx.createLinearGradient(mx, my, cx + s.u * sx, cy + s.v * sy)
    g.addColorStop(0, 'rgba(0,0,0,.3)')
    g.addColorStop(0.2, 'rgba(0,0,0,.05)')
    g.addColorStop(0.55, 'rgba(255,255,255,.4)')
    g.addColorStop(1, 'rgba(0,0,0,.12)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.restore()
    return moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!off || !restick) return
    const id = setTimeout(() => {
      setOff(false)
      front.current?.animate([{ opacity: 0, transform: 'scale(1.08)' }, {}], { duration: 260, easing: 'ease-out' })
    }, restick * 1000)
    return () => clearTimeout(id)
  }, [off, restick])

  useEffect(() => {
    const el = host.current
    const f = front.current
    if (!el || !f || !enabled || off) return wake()
    let downX = 0
    let downY = 0
    let moved = false
    let timer = 0
    const select = el.style.userSelect

    /** Which corner a press at this viewport point grabs, or -1. */
    const zone = (x: number, y: number) => {
      const b = f.getBoundingClientRect()
      x -= b.left
      y -= b.top
      for (let i = 0; i < 4; i++) {
        const k = (Math.max(s.c, 0) + i) % 4 // the lifted corner gets first claim
        const reach = k === s.c ? Math.max(GRAB, Math.hypot(s.u, s.v) + 14) : GRAB
        if (Math.hypot(x - (k === 0 || k === 3 ? 0 : b.width), y - (k < 2 ? 0 : b.height)) < reach) return k
      }
      return -1
    }
    const eat = (e: Event) => {
      e.preventDefault()
      e.stopPropagation()
    }
    const onDown = (e: PointerEvent) => {
      if (e.button || s.rip) return
      const k = zone(e.clientX, e.clientY)
      if (k < 0) return
      if (k !== s.c) {
        s.c = k
        s.u = s.v = s.du = s.dv = 0
      }
      s.held = true
      moved = false
      downX = e.clientX
      downY = e.clientY
      el.style.userSelect = 'none'
      wake()
    }
    const onMove = (e: PointerEvent) => {
      if (s.held && Math.hypot(e.clientX - downX, e.clientY - downY) > 6) moved = true
    }
    const onUp = () => {
      if (!s.held) return
      s.held = false
      el.style.userSelect = select
      if (moved) {
        // a real drag must not also click whatever sits in that corner
        el.addEventListener('click', eat, { capture: true, once: true })
        timer = window.setTimeout(() => el.removeEventListener('click', eat, true), 0)
      }
      wake()
    }
    // while peeling, keep the browser from dragging images or scrolling the page instead
    const onDrag = (e: Event) => {
      if (s.held) e.preventDefault()
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('dragstart', onDrag)
    el.addEventListener('touchmove', onDrag, { passive: false })
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      clearTimeout(timer)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('dragstart', onDrag)
      el.removeEventListener('touchmove', onDrag)
      el.removeEventListener('click', eat, true)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      s.held = false
      el.style.userSelect = select
      f.style.clipPath = ''
    }
  }, [enabled, off])

  return (
    <AnticHost
      canvasRef={ref}
      hostRef={host}
      bleed={BLEED}
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'top', ...style }}
    >
      {under != null && <div style={{ position: 'absolute', inset: 0, borderRadius: radius, overflow: 'hidden' }}>{under}</div>}
      <div ref={front} style={{ position: 'relative', visibility: off && enabled ? 'hidden' : undefined }}>
        {children}
      </div>
    </AnticHost>
  )
}
