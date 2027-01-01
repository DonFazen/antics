import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface PaperCrumplePageProps extends AnticProps {
  /** What turns into paper. */
  children: ReactNode
  /** Switch it on without the secret word. When set, your app decides: update it in `onOpenChange`. */
  open?: boolean
  /** It switched itself (word typed, Escape). */
  onOpenChange?: (open: boolean) => void
  /** Secret word to type outside a text field. Default `'paper'`. */
  word?: string
  /** Colour of the paper. */
  paperColor?: string
  /** Colour of the wastebasket. */
  binColor?: string
  /** Size of the paper ball, in px across. Default 92. */
  ballSize?: number
  /** Pull of gravity on the ball, px/s². Default 1700. */
  gravity?: number
  /** The ball landed in the basket. A fresh sheet follows. */
  onBin?: () => void
  className?: string
  style?: CSSProperties
}

const NX = 8
const NY = 6
const TOP = 60
const SIDE = 16
const BELOW = 16
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

/** Everything random about one crumpling: jitter of the knots, shade of the facets. */
const crease = () => ({
  jx: Array.from({ length: (NX + 1) * (NY + 1) }, () => rand(-1, 1)),
  jy: Array.from({ length: (NX + 1) * (NY + 1) }, () => rand(-1, 1)),
  lit: Array.from({ length: NX * NY * 2 }, () => rand(-1, 1)),
})

/**
 * The page becomes a sheet of paper with a loose corner. Drag the corner
 * inwards and the whole thing crumples into a ball. Flick it at the
 * wastebasket: a hit brings a fresh sheet, a miss unfolds again with creases.
 * Escape irons everything flat.
 */
export function PaperCrumplePage({
  children,
  open,
  onOpenChange,
  word = 'paper',
  paperColor = '#f3efe4',
  binColor = '#5f6f8c',
  ballSize = 92,
  gravity = 1700,
  onBin,
  className,
  style,
  ...schedule
}: PaperCrumplePageProps) {
  const enabled = useEnabled(schedule)
  const [own, setOn] = useState(false)
  const on = open ?? own // the app decides when it passes `open`
  const change = useRef(onOpenChange)
  change.current = onOpenChange
  const live = enabled && on
  const sheet = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    mode: 'flat' as 'flat' | 'drag' | 'fold' | 'ball' | 'held' | 'binned' | 'open',
    /** 0 is a flat sheet, 1 a ball. */
    k: 0,
    /** Creases left over from earlier, 0 to 1. */
    old: 0,
    /** How much of the paper look shows. */
    on: 0,
    form: crease(),
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    a: 0,
    t: 0,
    wob: 0,
    was: false,
    hx: 0,
    hy: 0,
    cursor: '',
  }).current

  const toggle = (next: boolean) => {
    setOn(next)
    change.current?.(next)
  }
  useEffect(() => {
    if (!enabled) return
    let typed = ''
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return on ? toggle(false) : undefined
      if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return
      typed = (typed + e.key.toLowerCase()).slice(-word.length)
      if (word && typed === word.toLowerCase()) {
        typed = ''
        toggle(!on)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [enabled, on, word])

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const el = sheet.current
    if (!el) return false
    ctx.clearRect(0, 0, w, h)
    const real = Math.max(dt, 0.006)
    const L = SIDE
    const T = TOP
    const W = w - SIDE * 2
    const H = h - TOP - BELOW
    const R = ballSize / 2
    const floor = T + H
    // the basket stands on the floor at the right
    const bw = R * 2.5
    const bh = R * 2.3
    const bx = L + W - bw / 2
    const by = floor - bh
    const lip = by - R * 0.2
    const target = live ? 1 : 0
    s.on = reduced ? target : clamp(s.on + (target ? 3.2 : -3.2) * real, 0, 1)
    if (!live && s.mode !== 'flat') s.mode = 'open'

    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const overBall = Math.hypot(pointer.x - s.x, pointer.y - s.y) < R + 10
    const overEar = pointer.x > L + W - 54 && pointer.y > T + H - 54 && pointer.x < L + W + 14 && pointer.y < T + H + 14
    const want = !live ? '' : s.mode === 'held' || s.mode === 'drag' ? 'grabbing' : (s.mode === 'ball' && overBall) || (s.mode === 'flat' && overEar) ? 'grab' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want

    if (live && pressed) {
      if (s.mode === 'flat' && overEar) {
        s.mode = 'drag'
        s.form = crease()
      } else if (s.mode === 'ball' && overBall) {
        s.mode = 'held'
        s.hx = pointer.x - s.x
        s.hy = pointer.y - s.y
      }
    }
    const pull = () => {
      const dx = L + W - pointer.x
      const dy = T + H - pointer.y
      return clamp(Math.max(0, dx / W + dy / H) / 1.05, 0, 1)
    }
    if (s.mode === 'drag') {
      const goal = pull() * 0.86
      s.k = reduced ? 0 : lerp(s.k, goal, 1 - Math.exp(-18 * real))
      s.x = lerp(L + W / 2, pointer.x, s.k)
      s.y = lerp(T + H / 2, pointer.y, s.k)
      if (!pointer.down) {
        if (goal > 0.3) {
          s.mode = reduced ? 'binned' : 'fold'
          s.t = 0
        } else s.mode = 'open'
      }
    } else if (s.mode === 'fold') {
      // the last squeeze
      s.k = Math.min(1, s.k + real * 3.4)
      if (s.k >= 1) {
        s.mode = 'ball'
        s.t = s.vx = s.vy = 0
      }
    } else if (s.mode === 'held') {
      const px = clamp(pointer.x - s.hx, L + R, L + W - R)
      const py = clamp(pointer.y - s.hy, R, floor - R)
      s.a += (px - s.x) / R / 2
      s.x = lerp(s.x, px, 0.7)
      s.y = lerp(s.y, py, 0.7)
      if (!pointer.down) {
        s.mode = 'ball'
        s.t = 0
        s.vx = clamp(pointer.vx, -1500, 1500)
        s.vy = clamp(pointer.vy, -1300, 900)
      }
    } else if (s.mode === 'ball') {
      const n = Math.ceil(real / 0.006)
      const q = real / n
      for (let i = 0; i < n && s.mode === 'ball'; i++) {
        s.vy += gravity * q
        const before = s.y
        s.x += s.vx * q
        s.y += s.vy * q
        s.a += (s.vx * q) / R
        if (s.x < L + R || s.x > L + W - R) {
          s.x = clamp(s.x, L + R, L + W - R)
          s.vx *= -0.5
        }
        if (s.y < R) s.vy = 60
        if (s.y > floor - R) {
          s.y = floor - R
          s.vy *= Math.abs(s.vy) > 120 ? -0.36 : 0
          s.vx *= Math.exp(-7 * q)
        }
        // into the mouth of the basket, or off its rim and sides
        const dx = s.x - bx
        // a kind draught over the basket helps a good throw in
        if (s.y < by && Math.abs(dx) < bw) s.vx -= (dx * 34 + s.vx * 5) * q
        const mouth = bw / 2 - R * 0.3
        if (Math.abs(dx) < mouth && before <= lip && s.y > lip) {
          s.mode = 'binned'
          s.t = 0
          s.wob = 1
          s.vx *= 0.2
          onBin?.()
        } else if (dx > -bw / 2 - R * 0.86 && before > lip) {
          // the basket is against the wall, so it is only ever hit from the left
          s.x = bx - bw / 2 - R * 0.86
          if (s.vx > 0) {
            s.wob = 0.6
            s.vx *= -0.45
          }
        } else if (dx > -bw / 2 - R * 0.5 && dx < -mouth && s.y > by - R * 0.7 && s.vy > 0) {
          // teeters on the rim, then tips one way
          s.vx += (dx > -bw / 2 ? 2600 : -2600) * q
          s.vy *= -0.3
          s.y = by - R * 0.7
        }
      }
      s.t += Math.hypot(s.vx, s.vy) < 30 ? real : 0
      if (s.t > 2.2) {
        s.mode = 'open'
        s.old = 1
      }
    } else if (s.mode === 'binned') {
      s.t += real
      s.vy = Math.min(900, s.vy + gravity * real)
      s.x += (bx - s.x) * 0.2
      s.y = Math.min(floor - R * 1.2, s.y + s.vy * real)
      if (reduced) {
        s.x = bx
        s.y = floor - R * 1.2
        s.k = 1
      }
      if (s.t > 0.95) {
        // a fresh, uncreased sheet drops in
        s.mode = 'flat'
        s.k = s.old = 0
        if (!reduced) el.animate([{ translate: '0 -60px', rotate: '-3deg', opacity: 0 }, { translate: '0 0', rotate: '0deg', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.2,.9,.3,1.15)' })
      }
    } else if (s.mode === 'open') {
      s.k = reduced ? 0 : Math.max(0, s.k - real * 2.6)
      s.a *= Math.exp(-9 * real)
      s.x = lerp(s.x, L + W / 2, 1 - Math.exp(-7 * real))
      s.y = lerp(s.y, T + H / 2, 1 - Math.exp(-7 * real))
      if (!s.k) {
        s.mode = 'flat'
        s.a = 0
      }
    }
    if (!live) s.old = Math.max(0, s.old - real * 1.8)
    s.wob *= Math.exp(-4 * real)

    /* where every knot of the sheet is right now */
    const { form, k } = s
    const e = k * k * (3 - 2 * k)
    const cos = Math.cos(s.a)
    const sin = Math.sin(s.a)
    const knot = (i: number, j: number): [number, number] => {
      const n = j * (NX + 1) + i
      const u = (i / NX) * 2 - 1
      const v = (j / NY) * 2 - 1
      // knots inside the sheet are never in a neat grid
      const loose = i % NX && j % NY ? 0.36 : 0
      const fx = L + (W * (i + form.jx[n] * loose)) / NX
      const fy = T + (H * (j + form.jy[n] * loose)) / NY
      // square to disc, with a ragged edge
      const rough = 1 + form.jx[n] * 0.1
      const ux = u * Math.sqrt(1 - (v * v) / 2) * R * rough + form.jy[n] * R * 0.1
      const uy = v * Math.sqrt(1 - (u * u) / 2) * R * rough + form.jx[n] * R * 0.1
      const mess = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 26 * Math.min(1, W / 500)
      return [lerp(fx, s.x + ux * cos - uy * sin, e) + form.jx[n] * mess, lerp(fy, s.y + ux * sin + uy * cos, e) + form.jy[n] * mess]
    }
    const pts: [number, number][] = []
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) pts.push(knot(i, j))
    const at = (i: number, j: number) => pts[j * (NX + 1) + i]
    const edge: [number, number][] = []
    for (let i = 0; i < NX; i++) edge.push(at(i, 0))
    for (let j = 0; j < NY; j++) edge.push(at(NX, j))
    for (let i = NX; i > 0; i--) edge.push(at(i, NY))
    for (let j = NY; j > 0; j--) edge.push(at(0, j))

    /* the real page is clipped to the shrinking sheet and shrinks with it */
    const gone = s.mode === 'ball' || s.mode === 'held' || s.mode === 'binned'
    el.style.visibility = gone ? 'hidden' : ''
    if (k > 0 && !gone) {
      const z = lerp(1, (R * 2) / Math.max(W, H), e)
      el.style.transform = `translate(${((s.x - L - W / 2) * e).toFixed(1)}px,${((s.y - T - H / 2) * e).toFixed(1)}px) scale(${z.toFixed(4)})`
      // undo that transform for the outline, which is in page coordinates
      el.style.clipPath = `polygon(${edge.map(([x, y]) => `${((x - lerp(L + W / 2, s.x, e)) / z + W / 2).toFixed(1)}px ${((y - lerp(T + H / 2, s.y, e)) / z + H / 2).toFixed(1)}px`).join()})`
      el.style.boxShadow = `0 0 0 50px ${paperColor}` // paper for the parts that bulge out
    } else el.style.transform = el.style.clipPath = el.style.boxShadow = ''

    /* the basket, back half first */
    const show = reduced ? (gone ? 1 : 0) : clamp((k - 0.15) * 3, 0, 1)
    const bin = (front: boolean) => {
      if (!show) return
      ctx.save()
      ctx.globalAlpha = show
      ctx.translate(bx, floor + (1 - show) * 40)
      ctx.rotate(Math.sin(performance.now() / 45) * s.wob * 0.09)
      const g = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0)
      g.addColorStop(0, 'rgba(0,0,0,.4)')
      g.addColorStop(0.3, 'rgba(255,255,255,.3)')
      g.addColorStop(0.6, 'rgba(0,0,0,0)')
      g.addColorStop(1, 'rgba(0,0,0,.4)')
      if (!front) {
        ctx.fillStyle = binColor
        ctx.beginPath()
        ctx.ellipse(0, -bh, bw / 2, bw * 0.12, 0, 0, TAU)
        ctx.fill()
        ctx.fillStyle = 'rgba(0,0,0,.6)'
        ctx.fill()
      } else {
        const wall = () => {
          ctx.beginPath()
          ctx.moveTo(-bw / 2, -bh)
          ctx.lineTo(-bw * 0.38, -4)
          ctx.quadraticCurveTo(0, 8, bw * 0.38, -4)
          ctx.lineTo(bw / 2, -bh)
          ctx.ellipse(0, -bh, bw / 2, bw * 0.12, 0, 0, Math.PI)
          ctx.closePath()
        }
        wall()
        ctx.fillStyle = binColor
        ctx.fill()
        // wire mesh
        ctx.save()
        ctx.clip()
        ctx.strokeStyle = 'rgba(0,0,0,.4)'
        ctx.lineWidth = 1.6
        ctx.beginPath()
        for (let i = -14; i < 15; i++) {
          ctx.moveTo((i * bw) / 13, -bh)
          ctx.lineTo((i * bw) / 13 + bw * 0.42, 6)
          ctx.moveTo((i * bw) / 13, -bh)
          ctx.lineTo((i * bw) / 13 - bw * 0.42, 6)
        }
        ctx.stroke()
        ctx.restore()
        wall()
        ctx.fillStyle = g
        ctx.fill()
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.ellipse(0, -bh, bw / 2, bw * 0.12, 0, 0, Math.PI)
        ctx.stroke()
      }
      ctx.restore()
    }
    bin(false)

    /* paper: tint, facets and creases */
    const solid = gone ? 1 : clamp(e * 3, 0, 1)
    const outline = () => {
      ctx.beginPath()
      edge.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.closePath()
    }
    if (k > 0) {
      // shadow on the floor, then the sheet's own
      ctx.fillStyle = `rgba(0,0,0,${0.35 * e * clamp(1 - (floor - s.y) / 420, 0.15, 1)})`
      if (s.mode !== 'binned') {
        ctx.beginPath()
        ctx.ellipse(s.x, floor, R * 0.9, 7, 0, 0, TAU)
        ctx.fill()
      }
      outline()
      ctx.globalAlpha = solid
      ctx.fillStyle = paperColor
      ctx.fill()
      ctx.globalAlpha = 1
    }
    const folds = Math.max(k, s.old * 0.3) * Math.max(s.on, k)
    if (folds > 0.01) {
      for (let j = 0; j < NY; j++) {
        for (let i = 0; i < NX; i++) {
          const quad = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
          for (let half = 0; half < 2; half++) {
            const tri = (i + j) % 2 ? (half ? [0, 2, 3] : [0, 1, 2]) : half ? [1, 2, 3] : [0, 1, 3]
            const lit = form.lit[(j * NX + i) * 2 + half]
            ctx.beginPath()
            ctx.moveTo(...quad[tri[0]])
            ctx.lineTo(...quad[tri[1]])
            ctx.lineTo(...quad[tri[2]])
            ctx.closePath()
            // lit from the top left, whichever way the ball has rolled
            const mid = (quad[tri[0]][0] + quad[tri[1]][0] - 2 * s.x + quad[tri[0]][1] + quad[tri[2]][1] - 2 * s.y) / (4 * R)
            const tone = lit * 0.42 - clamp(mid, -1, 1) * 0.42 * e
            ctx.fillStyle = tone > 0 ? `rgba(255,255,255,${tone * folds})` : `rgba(30,25,50,${-tone * folds * 0.95})`
            ctx.fill()
            ctx.strokeStyle = lit > 0 ? `rgba(255,255,255,${0.35 * folds})` : `rgba(20,15,40,${0.28 * folds})`
            ctx.stroke()
          }
        }
      }
    }
    if (k < 0.02 && s.on > 0 && s.mode !== 'binned') {
      /* flat: a warm tint, and the loose corner that asks to be pulled */
      ctx.globalAlpha = 0.13 * s.on
      ctx.fillStyle = paperColor
      ctx.fillRect(L, T, W, H)
      ctx.globalAlpha = 1
      const lift = s.on * 44
      const x = L + W
      const y = T + H
      // what was behind the corner, then the corner itself, curled over
      ctx.fillStyle = 'rgba(0,0,0,.6)'
      ctx.beginPath()
      ctx.moveTo(x - lift, y)
      ctx.lineTo(x, y - lift)
      ctx.lineTo(x, y)
      ctx.fill()
      const g = ctx.createLinearGradient(x - lift, y - lift, x - lift / 2, y - lift / 2)
      g.addColorStop(0.1, paperColor)
      g.addColorStop(1, '#a39b86')
      ctx.fillStyle = g
      ctx.shadowColor = 'rgba(0,0,0,.4)'
      ctx.shadowBlur = 9
      ctx.beginPath()
      ctx.moveTo(x - lift, y)
      ctx.quadraticCurveTo(x - lift * 0.9, y - lift * 0.5, x - lift * 0.95, y - lift * 0.95)
      ctx.quadraticCurveTo(x - lift * 0.5, y - lift * 0.9, x, y - lift)
      ctx.fill()
      ctx.shadowBlur = 0
    }
    bin(true)
    if (reduced) return s.mode !== 'flat' && s.mode !== 'ball'
    return s.mode !== 'flat' && !(s.mode === 'ball' && s.t > 9) ? undefined : s.on !== target || s.wob > 0.01 || (!live && s.old > 0)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!live) return
    // only a press on the corner or the ball belongs to the toy
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      const x = p.clientX - r.left
      const y = p.clientY - r.top
      const ear = s.mode === 'flat' && x > r.width - SIDE - 54 && y > r.height - BELOW - 54 && x < r.width && y < r.height
      const ball = s.mode === 'ball' && Math.hypot(x - s.x, y - s.y) < ballSize / 2 + 10
      if (ear || ball) e.preventDefault()
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
    }
  }, [live, ballSize])

  /** Keyboard: crumple it and lob it straight in. */
  const lob = () => {
    if (s.mode !== 'flat') return
    const r = ref.current!.getBoundingClientRect()
    s.form = crease()
    s.x = r.width - SIDE - ballSize * 0.62
    s.y = TOP + 40
    s.mode = 'fold'
    wake()
  }

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      <div ref={sheet} style={{ transformOrigin: '50% 50%' }}>
        {children}
      </div>
      {live && (
        <button type="button" aria-label="Crumple the page and throw it away" onClick={(e) => !e.detail && lob()} style={{ position: 'absolute', right: 0, bottom: 0, width: 40, height: 40, padding: 0, border: 0, background: 'none', cursor: 'grab', touchAction: 'none' }} />
      )}
    </AnticHost>
  )
}
