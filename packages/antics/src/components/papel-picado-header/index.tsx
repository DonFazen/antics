import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface PapelPicadoHeaderProps extends AnticProps {
  /** The header the banners hang beneath. */
  children: ReactNode
  /** Tissue colours, used in turn along the string. */
  colors?: string[]
  /** String colour. */
  string?: string
  /** Called with the banner's index when it is re-cut. */
  onSnip?: (index: number) => void
  className?: string
  style?: CSSProperties
}

interface Banner {
  x: number
  y: number
  /** Sideways swing, as a shear. */
  a: number
  va: number
  /** 0 to 1 while it is being refolded and cut; 1 when hanging open. */
  fold: number
  cut: Path2D
}
interface Scrap {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  color: string
}

const DROP = 78 // canvas reach below the header
const SIDE = 36 // and to each side, for the end banners' swing
const HW = 23 // half a banner's width
const BH = 51 // banner height down to the fringe
const GAP = 7
const SAG = 7
const MAX_BANNERS = 16
const MAX_SCRAPS = 36
const COLORS = ['#ff3d8b', '#ff9a1f', '#19c2c9', '#a56bf0', '#ffd23f', '#3ecf6e']

const whole = (lo: number, hi: number) => (rand(lo, hi + 1) | 0)

function dot(p: Path2D, x: number, y: number, r: number) {
  p.moveTo(x + r, y)
  p.arc(x, y, r, 0, TAU)
}
function petal(p: Path2D, x: number, y: number, rx: number, ry: number, rot: number) {
  p.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx)
  p.ellipse(x, y, rx, ry, rot, 0, TAU)
}
/** A star with `n` points; two points make a diamond. */
function star(p: Path2D, x: number, y: number, n: number, r1: number, r2: number, rot = 0) {
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n
    const r = i & 1 ? r2 : r1
    p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r)
  }
  p.closePath()
}

/**
 * Cut a fresh sheet: the outline with its fringe, then holes that never
 * overlap, so one even-odd fill leaves them open. Everything is mirrored
 * about the fold down the middle, like the real thing.
 */
function snip(): Path2D {
  const p = new Path2D()
  const n = whole(4, 6)
  const sw = (HW * 2) / n
  const zig = Math.random() < 0.4
  p.moveTo(-HW, 0)
  p.lineTo(HW, 0)
  p.lineTo(HW, BH)
  for (let i = 0; i < n; i++) {
    const cx = HW - sw * (i + 0.5)
    if (zig) {
      p.lineTo(cx, BH + sw * 0.6)
      p.lineTo(cx - sw / 2, BH)
    } else p.arc(cx, BH, sw / 2, 0, Math.PI)
  }
  p.closePath()
  for (let i = 0; i < n; i++) dot(p, HW - sw * (i + 0.5), BH - (zig ? 0.5 : -0.5), 1.3)
  for (let x = -18; x <= 18; x += 6) dot(p, x, 4.5, 1.2)

  /* the centrepiece */
  const cy = 27
  const kind = whole(0, 3)
  if (!kind) {
    const pts = whole(5, 8)
    star(p, 0, cy, pts, 12.5, rand(5, 7), -Math.PI / 2)
  } else if (kind < 3) {
    // a flower (long petals round a small eye) or a sun (short rays round a big one)
    const sun = kind > 1
    const k = sun ? 10 : whole(5, 8)
    for (let i = 0; i < k; i++) {
      const a = (i / k) * TAU - Math.PI / 2
      const r = sun ? 10.6 : 8.2
      petal(p, Math.cos(a) * r, cy + Math.sin(a) * r, sun ? 2.6 : 4.4, sun ? 1.1 : 12.5 / k + 0.4, a)
    }
    dot(p, 0, cy, sun ? 6 : 2)
  } else {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2
      star(p, Math.cos(a) * 7.6, cy + Math.sin(a) * 7.6, 2, 4.6, 2.9, a)
      dot(p, Math.cos(a + 0.785) * 9.6, cy + Math.sin(a + 0.785) * 9.6, 1.7)
    }
    dot(p, 0, cy, 1.6)
  }

  /* corners and sides, in mirrored pairs */
  const corner = whole(0, 2)
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sy = -1; sy <= 1; sy += 2) {
      const x = sx * 14.5
      const y = cy + sy * 15.5
      if (!corner) dot(p, x, y, 3.1)
      else if (corner < 2) star(p, x, y, 2, 4.3, 3)
      else petal(p, x, y, 4.6, 2, Math.atan2(sy * 15.5, x))
    }
    petal(p, sx * 18.6, cy, 4.2, 1.6, Math.PI / 2)
  }
  return p
}

const ease = (k: number) => k * k * (3 - 2 * k)

/**
 * A string of tissue-paper banners with cut-out patterns hangs beneath your
 * header. They flutter when the cursor brushes past or the page scrolls, and
 * clicking one folds it up and snips a brand new symmetrical design.
 */
export function PapelPicadoHeader({
  children,
  colors = COLORS,
  string = 'rgba(190,196,208,.75)',
  onSnip,
  className,
  style,
  ...schedule
}: PapelPicadoHeaderProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    banners: [] as Banner[],
    scraps: [] as Scrap[],
    tap: false, // a press waiting for the next frame
    qx: -1e4, // pointer at the last frame
    qy: 0,
    scroll: 0,
  }).current

  const draw = ({ ctx, w: full, h, dt, pointer, reduced }: Frame) => {
    const w = full - SIDE * 2
    const mx = pointer.x - SIDE
    const base = h - DROP + 3
    const n = clamp(((w - 16 + GAP) / (HW * 2 + GAP)) | 0, 1, MAX_BANNERS)
    ctx.clearRect(0, 0, full, h)
    if (w < 60) return false
    ctx.save()
    ctx.translate(SIDE, 0)

    if (s.banners.length !== n) {
      s.banners = []
      // they arrive mid-flutter and settle, so the row is alive on first sight
      for (let i = 0; i < n; i++) s.banners.push({ x: 0, y: 0, a: reduced ? 0 : 0.2 * Math.sin(i * 1.9 + 1), va: 0, fold: 1, cut: snip() })
    }

    ctx.strokeStyle = string
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(0, base)
    ctx.quadraticCurveTo(w / 2, base + SAG * 2, w, base)
    ctx.stroke()

    const press = s.tap
    s.tap = false
    // everywhere the pointer has been since the last frame, so a fast sweep stirs every banner
    const fresh = s.qx < -1e3
    const x1 = fresh ? mx : Math.min(mx, s.qx)
    const x2 = fresh ? mx : Math.max(mx, s.qx)
    const y1 = fresh ? pointer.y : Math.min(pointer.y, s.qy)
    const y2 = fresh ? pointer.y : Math.max(pointer.y, s.qy)
    s.qx = mx
    s.qy = pointer.y
    let moving = false
    const x0 = (w - n * HW * 2 - (n - 1) * GAP) / 2 + HW

    for (let i = 0; i < n; i++) {
      const b = s.banners[i]
      const color = colors[i % colors.length]
      b.x = x0 + i * (HW * 2 + GAP)
      const u = b.x / w
      b.y = base + SAG * 4 * u * (1 - u) - 1
      const dx = mx - b.x
      const dy = pointer.y - b.y - 28

      if (press && b.fold >= 1 && Math.abs(dx) < HW && Math.abs(dy) < 32) {
        onSnip?.(i)
        if (reduced) b.cut = snip()
        else b.fold = 0
      }
      if (!reduced) {
        if (b.fold < 1) {
          const before = b.fold
          b.fold = Math.min(1, b.fold + dt / 0.85)
          if (before < 0.5 && b.fold >= 0.5) {
            // the scissors go through: new pattern, and the offcuts drop out
            b.cut = snip()
            for (let k = 0; k < 7 && s.scraps.length < MAX_SCRAPS; k++) {
              s.scraps.push({ x: b.x + rand(-4, 4), y: b.y + rand(8, 46), vx: rand(-34, 34), vy: rand(-30, 20), age: rand(0, 0.3), color })
            }
          }
        }
        // a passing cursor is a breeze
        const near = Math.abs(clamp(b.x, x1, x2) - b.x)
        if (near < 36 && Math.abs(clamp(b.y + 28, y1, y2) - b.y - 28) < 46) b.va += clamp(pointer.vx, -3000, 3000) * 0.07 * (1 - near / 36) * dt
        b.va += (-48 * b.a - 2.1 * b.va) * dt
        b.a = clamp(b.a + b.va * dt, -0.7, 0.7)
        if (Math.abs(b.a) > 0.003 || Math.abs(b.va) > 0.02 || b.fold < 1) moving = true
      }

      const f = b.fold
      const open = f < 0.4 ? 1 - 0.84 * ease(f / 0.4) : f < 0.6 ? 0.16 : 0.16 + 0.84 * ease((f - 0.6) / 0.4)
      const snipping = f >= 0.4 && f < 0.6 ? Math.sin(f * 90) * 0.05 : 0
      ctx.save()
      ctx.transform(open, 0, b.a + snipping, 1 - b.a * b.a * 0.3, b.x, b.y)
      ctx.globalAlpha = 0.95
      ctx.fillStyle = color
      ctx.fill(b.cut, 'evenodd')
      // the glued fold over the string
      ctx.fillStyle = 'rgba(255,255,255,.22)'
      ctx.fillRect(-HW, 0, HW * 2, 2)
      ctx.restore()
    }

    /* offcuts flutter down and fade */
    for (let i = s.scraps.length - 1; i >= 0; i--) {
      const c = s.scraps[i]
      c.age += dt
      c.vy += (150 - c.vy * 2.4) * dt
      c.x += (c.vx + Math.sin(c.age * 11 + c.vx) * 26) * dt
      c.y += c.vy * dt
      if (c.age > 1.3 || c.y > h) {
        s.scraps[i] = s.scraps[s.scraps.length - 1]
        s.scraps.pop()
        continue
      }
      ctx.globalAlpha = Math.min(1, (1.3 - c.age) * 2.5)
      ctx.fillStyle = c.color
      ctx.fillRect(c.x, c.y, 4, 1 + 3 * Math.abs(Math.cos(c.age * 9 + c.vx)))
      moving = true
    }
    ctx.restore()
    return moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // Scrolling the page stirs the whole row.
  useEffect(() => {
    if (!enabled) return
    s.scroll = window.scrollY
    const onScroll = () => {
      const d = clamp((window.scrollY - s.scroll) * 0.06, -3, 3)
      s.scroll = window.scrollY
      s.banners.forEach((b, i) => (b.va += d * (0.7 + 0.3 * Math.sin(i * 2.4))))
      wake()
    }
    const onPress = (e: PointerEvent) => {
      if (isCovered(e, ref.current)) return
      // a link or button under the banners keeps its click to itself
      if (!e.button && !(e.target as Element).closest?.('a,button,input,select,textarea,label,summary,[role=button],[contenteditable]')) s.tap = true
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pointerdown', onPress)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointerdown', onPress)
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[0, SIDE, DROP, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
