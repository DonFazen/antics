import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface TapeMeasureSnapbackProps extends AnticProps {
  /** The area that can be measured. */
  children: ReactNode
  /** Colour of the tape. Default yellow. */
  tapeColor?: string
  /** Colour of the case. Default red. */
  caseColor?: string
  /** Size of the case in px. Default 66. */
  size?: number
  /** What it measures in. Default "px". */
  unit?: 'px' | 'cm' | 'in'
  /** Where the case starts, 0 to 1 across the area. Default 0.1. */
  startX?: number
  /** Where the case starts, 0 to 1 down the area. Default 0.8. */
  startY?: number
  /** CSS selector, inside this area, of what the hook catches on. */
  targets?: string
  /** Rattle and clunk sounds. Default false. */
  sound?: boolean
  /** Called with the length in px when the tape is let go. */
  onMeasure?: (px: number) => void
  className?: string
  style?: CSSProperties
}

const { hypot, sin, cos, abs, max, min, exp, atan2, asin, PI, sqrt } = Math
// px per small mark, marks per number, value per number, px per unit
const UNITS = { px: [10, 5, 50, 1], cm: [7.56, 5, 1, 37.8], in: [12, 8, 1, 96] } as const
const POINTS = 26

/**
 * A steel tape measure. Pull the end out and stretch it across the page: it
 * catches on edges and reads off the length. Let go and it rattles back and
 * slams into the case, which jumps. The case can be picked up and moved.
 */
export function TapeMeasureSnapback({
  children,
  tapeColor = '#ffcf1f',
  caseColor = '#e0393e',
  size = 66,
  unit = 'px',
  startX = 0.1,
  startY = 0.8,
  targets = 'button,input,img,[data-measure]',
  sound = false,
  onMeasure,
  className,
  style,
  ...schedule
}: TapeMeasureSnapbackProps) {
  const enabled = useEnabled(schedule)
  const audio = useRef<AudioContext | null>(null)
  const s = useRef({
    /** Centre of the case. */
    x: 0,
    y: 0,
    placed: '',
    /** Length of tape out, and how fast it is coming back. */
    out: 0,
    back: 0,
    mode: '' as '' | 'pull' | 'carry' | 'return',
    /** Which way the tape points. */
    a: 0,
    /** Sideways bow of the blade, and its speed. */
    bow: 0,
    dbow: 0,
    /** The jolt of the case: offset, turn, and their speeds. */
    kx: 0,
    ky: 0,
    kr: 0,
    dkx: 0,
    dky: 0,
    dkr: 0,
    down: false,
    ox: 0,
    oy: 0,
    dust: [] as { x: number; y: number; vx: number; vy: number; life: number }[],
  }).current
  const mouth = size * 0.33 // the tape leaves this far below the middle of the case

  const click = (hz: number, loud: number) => {
    if (!sound) return
    const a = (audio.current ??= new AudioContext())
    const o = a.createOscillator()
    const g = a.createGain()
    o.type = 'square'
    o.frequency.value = hz
    g.gain.setValueAtTime(loud, a.currentTime)
    g.gain.exponentialRampToValueAtTime(1e-4, a.currentTime + 0.05)
    o.connect(g).connect(a.destination)
    o.start()
    o.stop(a.currentTime + 0.06)
  }

  /** What is under this point: the tape end, the case, or nothing. */
  const hit = (x: number, y: number) => {
    const dx = x - s.x
    const dy = y - s.y
    if (dx > size * 0.16 && dx < size * 0.95 && dy > -size * 0.12 && dy < size * 0.72) return 'pull'
    return abs(dx) < size * 0.55 && abs(dy) < size * 0.55 ? 'carry' : ''
  }

  const letGo = () => {
    if (s.out > 4) onMeasure?.(Math.round(s.out))
    s.mode = 'return'
    s.back = 260
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    if (!w) return false // hidden for now
    const place = [w, h, startX, startY].join()
    if (s.placed !== place) {
      s.placed = place
      s.x = clamp(w * startX, size * 0.6, max(size * 0.6, w - size))
      s.y = clamp(h * startY, size * 0.6, h - size * 0.6)
    }
    let { x: px, y: py } = pointer
    if (pointer.down && !s.down && s.mode !== 'return') {
      s.mode = hit(px, py)
      s.ox = px - s.x
      s.oy = py - s.y
      s.a = 0
    } else if (!pointer.down && s.down) {
      if (s.mode === 'pull') letGo()
      else if (s.mode === 'carry') s.mode = ''
    }
    s.down = pointer.down

    let caught: { l: number; t: number; w: number; h: number } | undefined
    if (s.mode === 'carry') {
      s.x = clamp(px - s.ox, size * 0.55, w - size * 0.55)
      s.y = clamp(py - s.oy, size * 0.55, h - size * 0.55)
    } else if (s.mode === 'pull') {
      px = clamp(px, 4, w - 4)
      py = clamp(py, 4, h - 4)
      // the hook catches on an edge that is close
      const cr = canvas.getBoundingClientRect()
      for (const e of canvas.parentElement?.querySelectorAll(targets || '-') ?? []) {
        const r = e.getBoundingClientRect()
        const l = r.left - cr.left
        const top = r.top - cr.top
        if (px < l - 8 || px > l + r.width + 8 || py < top - 8 || py > top + r.height + 8) continue
        const near = [l, l + r.width].find((v) => abs(v - px) < 9)
        const nearY = [top, top + r.height].find((v) => abs(v - py) < 9)
        if (near === undefined && nearY === undefined) continue
        px = near ?? px
        py = nearY ?? py
        caught = { l, t: top, w: r.width, h: r.height }
      }
      const dx = px - s.x
      const dy = py - s.y
      const d = max(hypot(dx, dy), mouth + 1)
      const flip = cos(s.a) < 0 ? -1 : 1
      const old = s.a
      s.a = atan2(dy, dx) - asin(mouth / d) * flip
      s.out = max(0, sqrt(d * d - mouth * mouth) - size / 2)
      // the blade lags when it is swung round
      let turn = s.a - old
      if (turn > PI) turn -= TAU
      if (turn < -PI) turn += TAU
      s.dbow -= clamp(turn * s.out * 5, -260, 260) * flip
      if (reduced) s.dbow = 0
    } else if (s.mode === 'return') {
      s.back += 6200 * dt
      const before = s.out
      s.out -= s.back * dt
      if (((before / 34) | 0) !== ((s.out / 34) | 0)) click(rand(1500, 2300), 0.012)
      if (s.out <= 0 || reduced) {
        // slam
        const v = reduced ? 0 : min(s.back, 2400)
        s.dkx = -cos(s.a) * v * 0.34
        s.dky = -sin(s.a) * v * 0.34 - v * 0.09
        s.dkr = (cos(s.a) < 0 ? 1 : -1) * v * 0.0052
        for (let i = 0; i < v / 200; i++) {
          s.dust.push({ x: s.x + cos(s.a) * size * 0.5, y: s.y + sin(s.a) * size * 0.5 + mouth, vx: cos(s.a) * rand(20, 190) + rand(-60, 60), vy: rand(-140, 40), life: 1 })
        }
        click(170, 0.06)
        s.out = s.back = s.dbow = s.bow = 0
        s.mode = ''
      }
    } else {
      s.a *= exp(-9 * dt)
    }
    s.dbow += (-s.bow * 420 - s.dbow * 9) * dt
    s.bow = clamp(s.bow + s.dbow * dt, -26, 26)
    s.dkx += (-s.kx * 330 - s.dkx * 13) * dt
    s.dky += (-s.ky * 330 - s.dky * 13) * dt
    s.dkr += (-s.kr * 260 - s.dkr * 11) * dt
    s.kx += s.dkx * dt
    s.ky += s.dky * dt
    s.kr += s.dkr * dt

    /* ---- paint ---- */
    ctx.clearRect(0, 0, w, h)
    if (caught) {
      ctx.strokeStyle = tapeColor
      ctx.lineWidth = 2
      ctx.strokeRect(caught.l - 2, caught.t - 2, caught.w + 4, caught.h + 4)
    }
    const flip = cos(s.a) < 0 ? -1 : 1
    ctx.save()
    ctx.translate(s.x + s.kx, s.y + s.ky)
    ctx.rotate(s.a + s.kr)
    ctx.scale(1, flip)
    const L = s.out
    const x0 = size / 2 - 6
    const blade = size * 0.3
    const sag = max(0, (L - 240) / 260) ** 1.4 * 20 * abs(cos(s.a))
    const lash = s.mode === 'return' ? min(15, L * 0.06) : 0
    /** Sideways position of the blade, u from the case (0) to the hook (1). */
    const at = (u: number) => mouth + (sag * u * (1 - u) * 4 + s.bow * sin(u * PI) * flip) * (lash ? 0.4 : 1) + sin(u * 11 - t * 46) * lash * u
    const run = L + 6
    ctx.lineCap = 'butt'
    ctx.lineJoin = 'round'
    const trace = (off: number) => {
      ctx.beginPath()
      for (let i = 0; i <= POINTS; i++) ctx.lineTo(x0 + (run * i) / POINTS, at(i / POINTS) + off)
      ctx.stroke()
    }
    ctx.lineWidth = blade
    ctx.strokeStyle = 'rgba(0,0,0,.25)'
    trace(4)
    ctx.strokeStyle = tapeColor
    trace(0)
    // it is curved across, like a real blade
    ctx.lineWidth = blade * 0.3
    ctx.strokeStyle = 'rgba(255,255,255,.35)'
    trace(-blade * 0.2)
    ctx.strokeStyle = 'rgba(90,50,0,.22)'
    trace(blade * 0.35)
    const [gap, every, step] = UNITS[unit] ?? UNITS.px
    ctx.fillStyle = '#1c1608'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `800 ${blade * 0.5}px system-ui,sans-serif`
    for (let i = 1; i * gap < L; i++) {
      // numbers count from the hook
      const u = 1 - (i * gap) / run
      const y = at(u)
      const x = x0 + run * u
      const big = i % every === 0
      ctx.fillRect(x - 0.6, y - blade / 2, big ? 1.6 : 1, blade * (big ? 1 : i % every === every / 2 ? 0.42 : 0.28))
      if (big) {
        ctx.save()
        ctx.translate(x + blade * 0.02, y + blade * 0.14)
        // keep the figures the right way up
        ctx.scale(flip, 1)
        const label = String((i / every) * step)
        const tw = ctx.measureText(label).width + 4
        ctx.fillStyle = tapeColor
        ctx.fillRect(-tw / 2, -blade * 0.26, tw, blade * 0.52)
        ctx.fillStyle = (i / every) % 10 === 0 ? '#c22' : '#1c1608'
        ctx.fillText(label, 0, 0)
        ctx.restore()
        ctx.fillStyle = '#1c1608'
      }
    }
    // the steel hook
    const hx = x0 + run
    const hy = at(1)
    ctx.fillStyle = '#c9d0d8'
    ctx.fillRect(hx - 9, hy - blade * 0.42, 10, blade * 0.84)
    ctx.fillStyle = '#eef2f6'
    ctx.fillRect(hx - 1, hy - blade * 0.55, 4, blade * 1.32)
    ctx.fillStyle = '#6c7580'
    ctx.fillRect(hx + 2, hy - blade * 0.55, 1.4, blade * 1.32)
    for (const k of [-1, 1]) ctx.fillRect(hx - 6, hy + k * blade * 0.2 - 1.5, 3, 3)
    body(ctx, size, caseColor, tapeColor, flip)
    ctx.restore()

    // the reading rides above the hook
    if (s.mode === 'pull' && L > 12) {
      const per = UNITS[unit]?.[3] ?? 1
      const text = `${(L / per).toFixed(per > 1 ? 1 : 0)} ${unit}`
      ctx.font = '700 15px system-ui,sans-serif'
      const tw = ctx.measureText(text).width + 22
      const bx = clamp(px - (cos(s.a) * tw) / 2, tw / 2 + 4, w - tw / 2 - 4)
      const by = py > 58 ? py - 36 : py + 40
      ctx.fillStyle = '#16181d'
      ctx.beginPath()
      ctx.roundRect(bx - tw / 2, by - 15, tw, 30, 15)
      ctx.fill()
      ctx.strokeStyle = tapeColor
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, bx, by + 1)
    }
    for (let i = s.dust.length - 1; i >= 0; i--) {
      const p = s.dust[i]
      p.life -= dt * 2.2
      if (p.life <= 0) {
        s.dust.splice(i, 1)
        continue
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vx *= exp(-3 * dt)
      ctx.fillStyle = `rgba(200,205,215,${p.life * 0.5})`
      ctx.beginPath()
      ctx.arc(p.x, p.y, 7 - p.life * 4, 0, TAU)
      ctx.fill()
    }
    const jolt = abs(s.kx) + abs(s.ky) + abs(s.kr) * 20 + (abs(s.dkx) + abs(s.dky) + abs(s.dkr) * 9) / 20
    if (reduced) return s.mode === 'return'
    return s.mode === 'return' || s.dust.length > 0 || jolt > 0.1 || abs(s.bow) + abs(s.dbow) / 20 > 0.05 || (!s.mode && abs(s.a) > 0.003)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useGrab(ref, hit, enabled)
  useEffect(
    () => () => {
      audio.current?.close()
      audio.current = null
    },
    [],
  )

  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
      {enabled && (
        <button
          type="button"
          aria-label="Shoot out the tape measure"
          onClick={() => {
            if (s.mode) return
            s.a = 0
            s.out = 260
            letGo()
            wake()
          }}
          style={{ position: 'absolute', left: 0, bottom: 0, width: 30, height: 8, padding: 0, border: 0, background: 'none', pointerEvents: 'none' }}
        />
      )}
    </AnticHost>
  )
}

/** The case, centred on the origin, with its mouth at the lower right. */
function body(ctx: CanvasRenderingContext2D, size: number, color: string, tape: string, flip: number) {
  const r = size / 2
  const shape = (grow: number) => {
    ctx.beginPath()
    ctx.roundRect(-r - grow, -r - grow, size + grow * 2, size + grow * 2, [r * 0.62, r * 0.95, r * 0.28, r * 0.28])
  }
  ctx.shadowColor = 'rgba(0,0,0,.45)'
  ctx.shadowBlur = 10
  ctx.shadowOffsetY = 4
  shape(0)
  ctx.fillStyle = '#23262d'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  shape(-3)
  ctx.fillStyle = color
  ctx.fill()
  const g = ctx.createLinearGradient(0, -r, 0, r)
  g.addColorStop(0, 'rgba(255,255,255,.38)')
  g.addColorStop(0.35, 'rgba(255,255,255,.04)')
  g.addColorStop(1, 'rgba(0,0,0,.35)')
  ctx.fillStyle = g
  ctx.fill()
  // rubber grip along the back and foot
  ctx.fillStyle = '#23262d'
  ctx.beginPath()
  ctx.roundRect(-r, r * 0.62, size, r * 0.38, [0, 0, r * 0.28, r * 0.28])
  ctx.roundRect(-r, -r * 0.35, r * 0.24, r * 1.2, r * 0.1)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.16)'
  for (let i = 0; i < 4; i++) ctx.fillRect(-r + 2, -r * 0.2 + i * r * 0.2, r * 0.18, 1.5)
  // the round badge
  ctx.fillStyle = '#23262d'
  ctx.beginPath()
  ctx.arc(r * 0.06, -r * 0.12, r * 0.53, 0, TAU)
  ctx.fill()
  ctx.fillStyle = tape
  ctx.beginPath()
  ctx.arc(r * 0.06, -r * 0.12, r * 0.44, 0, TAU)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.35)'
  ctx.beginPath()
  ctx.arc(r * 0.06, -r * 0.12, r * 0.44, PI, TAU)
  ctx.fill()
  ctx.save()
  ctx.translate(r * 0.06, -r * 0.1)
  ctx.scale(flip, 1)
  ctx.fillStyle = '#23262d'
  ctx.font = `900 ${r * 0.44}px system-ui,sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('8m', 0, 0)
  ctx.restore()
  // the lock on top
  ctx.fillStyle = '#23262d'
  ctx.beginPath()
  ctx.roundRect(r * 0.5, -r * 0.98, r * 0.3, r * 0.5, 3)
  ctx.fill()
}

/** A press that lands on the toy is the toy's: no text selection and no scrolling. */
function useGrab(ref: RefObject<HTMLCanvasElement | null>, hit: (x: number, y: number) => unknown, enabled: boolean) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !enabled) return
    const root = document.documentElement
    const events = ['mousedown', 'mousemove', 'touchstart'] as const
    let shown = ''
    const on = (e: MouseEvent | TouchEvent) => {
      const p = 'touches' in e ? e.touches[0] : e
      const r = canvas.getBoundingClientRect()
      const over = latest.current(p.clientX - r.left, p.clientY - r.top) ? 'grab' : ''
      if (e.type === 'mousemove') {
        if (over !== shown) root.style.cursor = shown = over
      } else if (over && !isCovered(e, canvas)) e.preventDefault()
    }
    for (const type of events) window.addEventListener(type, on, { passive: false })
    return () => {
      for (const type of events) window.removeEventListener(type, on)
      if (shown) root.style.cursor = ''
    }
  }, [enabled, ref])
}
