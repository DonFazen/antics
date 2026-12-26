import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PullRefreshSlingshotProps extends AnticProps {
  /** The list that gets refreshed. */
  children: ReactNode
  /** Starts the refresh. Return a promise: the pebble stays in orbit until it settles. */
  onRefresh?: () => void | Promise<unknown>
  /** How far the band can be pulled, in px. Default 120. */
  stretch?: number
  /** Colour of the wooden fork. Default `"#c98a4b"`. */
  wood?: string
  /** Colour of the rubber band. Default `"#ff5a5f"`. */
  band?: string
  /** Colour of the pebble. Default `"#7fd1ff"`. */
  pebble?: string
  /** Size of the pebble in px. Default 34. */
  size?: number
  className?: string
  style?: CSSProperties
}

const TOP = 170 // canvas above the element
const SIDE = 40
const STAND = 88 // room kept above the list for the slingshot
const REST = 34 // where the pebble hangs, from the top of the element
const { abs, atan2, cos, exp, hypot, max, min, PI, sin } = Math

/**
 * A slingshot stands behind the top of your list. Pull the pebble down and the
 * list goes with it; let go and it shoots up and circles until the refresh is
 * done, then drops back into the band.
 */
export function PullRefreshSlingshot({
  children,
  onRefresh,
  stretch = 120,
  wood = '#c98a4b',
  band = '#ff5a5f',
  pebble = '#7fd1ff',
  size = 34,
  className,
  style,
  ...schedule
}: PullRefreshSlingshotProps) {
  const enabled = useEnabled(schedule)
  const list = useRef<HTMLDivElement | null>(null)
  const hit = useRef<HTMLButtonElement | null>(null)
  const s = useRef({
    is: 'rest' as 'rest' | 'held' | 'up' | 'orbit' | 'down',
    // the pebble, from the middle of the element's top edge
    x: 0,
    y: REST,
    vx: 0,
    vy: 0,
    gx: 0,
    gy: 0,
    spin: 0,
    auto: 0, // seconds of the pull made by the keyboard
    // the middle of the band
    bx: 0,
    by: REST,
    vb: 0,
    lift: 0, // how far the list is pushed down
    vl: 0,
    busy: false, // waiting for the refresh
    turn: 0,
    trail: [] as number[],
    puffs: [] as { x: number; y: number; vx: number; vy: number; age: number }[],
  }).current

  const fire = () => {
    s.is = 'up'
    s.trail.length = 0
    s.vy = -max(700, s.y * 11)
    s.vx = -s.x * 5
    for (let i = 0; i < 12; i++) s.puffs.push({ x: s.x, y: s.y, vx: rand(-120, 120), vy: rand(-60, 60), age: 0 })
    s.busy = true
    const done = () => {
      s.busy = false
      wake()
    }
    Promise.resolve(onRefresh?.()).then(done, done)
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const R = size / 2
    const cx = w / 2
    ctx.clearRect(0, 0, w, h)
    const room = min(80, w / 2 - SIDE - 30)

    if (s.auto) {
      s.auto += dt
      s.y = REST + min(1, s.auto / 0.25) * stretch * 0.9
      if (s.auto > 0.32) {
        s.auto = 0
        fire()
      }
    } else if (s.is === 'held') {
      if (!pointer.down) {
        // a small tug just twangs
        if (s.y - REST > stretch * 0.28) fire()
        else {
          s.is = 'down'
          s.vx = s.vy = 0
        }
      } else {
        // rubber gets harder to pull the further it goes
        const dy = pointer.y - TOP - s.gy - REST
        const dx = pointer.x - cx - s.gx
        const far = max(0, dy)
        const y = REST + stretch * (1 - exp(-far / (stretch * 0.75))) + min(0, dy) * 0.25
        const k = min(1, dt * 34)
        s.y += (y - s.y) * k
        s.x += (clamp(dx, -room, room) * 0.7 - s.x) * k
      }
    } else if (s.is === 'up') {
      s.vy += 900 * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.spin += dt * 16
      if (s.y < REST) s.vx *= exp(-dt * 6)
      if (reduced || s.y < -TOP - R || s.vy > 0) {
        s.is = 'orbit'
        s.turn = -PI / 2
      }
    } else if (s.is === 'orbit') {
      // round and round above the list, passing behind and in front
      s.turn += dt * 5.4
      const ex = cos(s.turn) * min(110, w / 2 - SIDE - 20)
      const ey = -52 + sin(s.turn) * 24
      const k = min(1, dt * 7)
      s.x += (ex - s.x) * k
      s.y += (ey - s.y) * k
      s.spin += dt * 5
      if (!s.busy && (reduced || abs(s.x) < 34)) {
        s.is = 'down'
        s.vx = 0
        s.vy = -160
      }
    }
    if (s.is === 'down') {
      // falls into the band and bounces on it like a trampoline
      const n = max(1, Math.ceil(dt / 0.008))
      for (let i = 0; i < n; i++) {
        const q = dt / n
        const deep = s.y - REST
        s.vy += (deep > 0 ? -deep * 260 : 1500) * q
        s.vy *= exp(-q * (deep > 0 ? 5.5 : 0.3))
        s.x += -s.x * min(1, q * 9)
        s.y += s.vy * q
      }
      if (reduced || (abs(s.y - REST) < 1.2 && abs(s.vy) < 34)) {
        s.is = 'rest'
        s.y = REST
        s.x = s.vy = 0
      }
    }
    const loaded = s.is === 'held' || s.auto > 0 || s.is === 'rest' || ((s.is === 'down' || s.is === 'up') && s.y > REST - 4)

    /* the band follows the pebble, or twangs by itself */
    if (loaded) {
      s.bx = s.x
      s.by = s.y
      s.vb = s.vy
    } else {
      s.vb += (-(s.by - REST) * 2600 - s.vb * 13) * dt
      s.by = clamp(s.by + s.vb * dt, REST - 40, REST + 40)
      s.bx *= exp(-dt * 20)
    }
    if (reduced && !loaded) {
      s.by = REST
      s.vb = 0
    }

    /* the pebble pushes the list down in front of it */
    const push = loaded ? max(0, s.y + R + 14 - STAND) : 0
    if (s.is === 'held' || s.auto || reduced) {
      s.lift = push
      s.vl = 0
    } else {
      s.vl += ((push - s.lift) * 320 - s.vl * 15) * dt
      s.lift = clamp(s.lift + s.vl * dt, -10, stretch + 40)
    }
    if (list.current) list.current.style.transform = abs(s.lift) > 0.1 ? `translateY(${s.lift.toFixed(1)}px)` : ''

    /* drawing, from back to front */
    const pull = clamp((s.by - REST) / stretch, 0, 1)
    const spread = 46 - pull * 7 // the prongs bend inwards
    ctx.save()
    ctx.translate(cx, TOP)
    const back = s.is === 'orbit' && sin(s.turn) < 0
    if (back) rock(ctx, R)
    if (s.is === 'orbit' || s.is === 'up') {
      s.trail.push(s.x, s.y)
      if (s.trail.length > 36) s.trail.splice(0, 2)
    } else s.trail.length = 0
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.strokeStyle = pebble
    for (let i = 2; i < s.trail.length; i += 2) {
      const f = i / s.trail.length
      ctx.globalAlpha = f * 0.45
      ctx.lineWidth = f * R * 1.1
      ctx.beginPath()
      ctx.moveTo(s.trail[i - 2], s.trail[i - 1])
      ctx.lineTo(s.trail[i], s.trail[i + 1])
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    const rubber = (d: number) => {
      // each half is a flat strap, thinner the more it stretches
      ctx.strokeStyle = band
      ctx.lineWidth = 9 - pull * 4
      ctx.beginPath()
      ctx.moveTo(d * spread, 15)
      ctx.lineTo(s.bx + d * R * 0.72, s.by + (loaded ? 3 : 0))
      ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,.3)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(d * spread, 13)
      ctx.lineTo(s.bx + d * R * 0.72, s.by + (loaded ? 1 : -2))
      ctx.stroke()
    }
    rubber(1)

    const fork = (o: number, width: number, stroke: string) => {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(-spread + o, 12)
      ctx.quadraticCurveTo(-spread + 2 + o, 62, o, 88)
      ctx.quadraticCurveTo(spread - 2 + o, 62, spread + o, 12)
      ctx.moveTo(o, 86)
      // never longer than the list that hides it
      ctx.lineTo(o, STAND + min(stretch + 24, max(16, (list.current?.offsetHeight ?? 0) - 28)))
      ctx.stroke()
    }
    fork(0, 17, 'rgba(0,0,0,.3)')
    fork(0, 15, wood)
    fork(3.6, 6, 'rgba(60,25,0,.28)')
    fork(-3.6, 3, 'rgba(255,255,255,.34)')
    // the band is bound to the prongs
    ctx.strokeStyle = band
    ctx.lineWidth = 3
    ctx.beginPath()
    for (const d of [-1, 1])
      for (let i = 0; i < 3; i++) {
        ctx.moveTo(d * spread - 8, 13 + i * 4.5)
        ctx.lineTo(d * spread + 8, 14.5 + i * 4.5)
      }
    ctx.stroke()
    rubber(-1)
    // leather pouch behind the pebble
    ctx.fillStyle = '#6b4327'
    ctx.beginPath()
    ctx.ellipse(s.bx, s.by + (loaded ? R * 0.45 : 0), R * 1.05, loaded ? R * 0.62 : 5, 0, 0, 7)
    ctx.fill()
    if (!back) rock(ctx, R)

    ctx.fillStyle = '#d8c3a5'
    for (let i = s.puffs.length - 1; i >= 0; i--) {
      const p = s.puffs[i]
      p.age += dt * 2.2
      if (p.age > 1) {
        s.puffs.splice(i, 1)
        continue
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = 0.5 * (1 - p.age)
      ctx.beginPath()
      ctx.arc(p.x, p.y, 3 + p.age * 9, 0, 7)
      ctx.fill()
    }
    ctx.restore()

    if (hit.current) {
      hit.current.style.transform = `translate(${s.x}px,${s.y}px)`
      hit.current.style.cursor = s.is === 'held' ? 'grabbing' : 'grab'
      hit.current.style.pointerEvents = s.is === 'up' || s.is === 'orbit' ? 'none' : ''
    }
    if (reduced) return s.is === 'orbit' ? !s.busy : s.is !== 'rest' && s.is !== 'held'
    return s.is !== 'rest' || s.auto > 0 || s.puffs.length > 0 || abs(s.lift) + abs(s.vl) > 0.2
  }

  const rock = (ctx: CanvasRenderingContext2D, R: number) => {
    const speed = s.is === 'up' ? min(0.35, hypot(s.vx, s.vy) / 4000) : 0
    ctx.save()
    ctx.translate(s.x, s.y)
    if (speed) {
      const a = atan2(s.vy, s.vx)
      ctx.rotate(a)
      ctx.scale(1 + speed, 1 - speed)
      ctx.rotate(-a)
    }
    ctx.save()
    ctx.rotate(s.spin)
    ctx.beginPath()
    // not quite round
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * PI * 2
      const r = R * (1 + sin(a * 2 + 0.6) * 0.05 + sin(a * 3) * 0.035)
      ctx.lineTo(cos(a) * r, sin(a) * r)
    }
    ctx.fillStyle = pebble
    ctx.fill()
    ctx.clip()
    ctx.strokeStyle = 'rgba(255,255,255,.55)'
    ctx.lineWidth = R * 0.16
    ctx.beginPath()
    ctx.moveTo(-R, R * 0.1)
    ctx.quadraticCurveTo(0, -R * 0.35, R, R * 0.25)
    ctx.stroke()
    ctx.restore()
    const g = ctx.createRadialGradient(-R * 0.35, -R * 0.45, 1, 0, 0, R * 1.08)
    g.addColorStop(0, 'rgba(255,255,255,.8)')
    g.addColorStop(0.35, 'rgba(255,255,255,.08)')
    g.addColorStop(1, 'rgba(10,20,60,.55)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, R * 1.03, 0, 7)
    ctx.fill()
    ctx.restore()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(() => {
    const el = list.current
    return () => {
      if (el) el.style.transform = ''
      s.is = 'rest'
      s.x = s.lift = s.auto = 0
      s.y = REST
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, stretch + 40, SIDE]} behind className={className} style={{ paddingTop: enabled ? STAND : 0, isolation: 'isolate', ...style }}>
      <div ref={list}>{children}</div>
      {enabled && (
        <button
          ref={hit}
          type="button"
          aria-label="Pull down to refresh"
          onPointerDown={(e) => {
            if (e.button || s.is === 'up' || s.is === 'orbit') return
            const r = ref.current!.getBoundingClientRect()
            s.gx = e.clientX - r.left - r.width / 2 - s.x
            s.gy = e.clientY - r.top - TOP - s.y
            s.is = 'held'
            wake()
          }}
          onClick={(e) => {
            if (e.detail || s.is !== 'rest') return
            s.auto = 0.001
            wake()
          }}
          style={{
            position: 'absolute',
            left: '50%',
            top: 0,
            width: 116,
            height: 60,
            margin: '-30px -58px',
            padding: 0,
            border: 0,
            borderRadius: 30,
            background: 'none',
            touchAction: 'none',
          }}
        />
      )}
    </AnticHost>
  )
}
