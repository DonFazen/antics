import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface InboxZeroZenGardenProps extends AnticProps {
  /** The empty-state message and actions. They sit on top of the sand and stay clickable. */
  children?: ReactNode
  /** Each time this number goes up, a pebble drops into the sand: a new message arriving. */
  pebbles?: number
  /** Sand colour. Default a dusk slate; pass a warm beige on light pages. */
  sand?: string
  /** Shadow side of a raked groove. */
  groove?: string
  /** Lit side of a raked groove. */
  ridge?: string
  /** Pebble colour. */
  stone?: string
  className?: string
  style?: CSSProperties
}

interface Pebble {
  /** Position as a fraction of the garden, so it survives a resize. */
  fx: number
  fy: number
  r: number
  /** 0 → 1 while it drops and its ripple spreads. */
  age: number
}
/** sand, groove, ridge, stone */
type Palette = readonly [string, string, string, string]

const GAP = 7 // distance between rake tines
const SWATH = GAP * 4 + 14 // width of sand one pass smooths over
const PEBBLE = -1e5 // marks a pebble ripple in the stroke list
const MAX_PEBBLES = 12
const MAX_STROKES = 700

/**
 * An empty inbox as a patch of raked sand. Press and drag to rake your own
 * pattern; each new message drops in as a pebble with a ripple.
 */
export function InboxZeroZenGarden({
  children,
  pebbles = 0,
  sand = '#252a37',
  groove = '#181c26',
  ridge = '#363d50',
  stone = '#b9c0cf',
  className,
  style,
  ...schedule
}: InboxZeroZenGardenProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const seen = useRef(pebbles)
  const s = useRef({
    // Everything raked so far, four numbers each: a segment (x0, y0, x1, y1)
    // or a settled pebble ripple (fx, fy, PEBBLE, r). Replayed after a resize.
    q: [0.13, 0.17, PEBBLE, 11, 0.87, 0.84, PEBBLE, 9] as number[],
    peb: [
      { fx: 0.13, fy: 0.17, r: 11, age: 1 },
      { fx: 0.06, fy: 0.56, r: 5, age: 1 },
      { fx: 0.87, fy: 0.84, r: 9, age: 1 },
    ] as Pebble[],
    look: '',
    stale: false, // colours changed: repaint
    press: false, // the current press started on bare sand
    raking: false,
    fx: 0, // smoothed rake position
    fy: 0,
    ex: 0, // where the hand is, or let go
    ey: 0,
    lx: 0, // where the last segment ended
    ly: 0,
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced, readColor }: Frame) => {
    if (w < 2 || h < 2) return false
    const c: Palette = [sand, groove, ridge, stone]
    const q = s.q
    // Resizing wipes the canvas and resets its state, which is how we notice.
    let full = s.stale || ctx.lineJoin !== 'round'
    s.stale = false
    const look = c.map(readColor).join()
    if (s.look !== look) full = true
    s.look = look
    let live = false

    for (const p of s.peb) {
      if (p.age >= 1) continue
      p.age = reduced ? 1 : Math.min(1, p.age + dt / 0.9)
      if (p.age < 1) live = true
      else if (p.r > 6) q.push(p.fx, p.fy, PEBBLE, p.r)
      full = true
    }

    /** Rake segment `i`: smooth the sand under it, cut the grooves, mend the joint behind it. */
    const pass = (i: number) => {
      rake(ctx, c, q[i], q[i + 1], q[i + 2], q[i + 3], true)
      if (i && q[i - 2] === q[i] && q[i - 1] === q[i + 1]) rake(ctx, c, q[i - 4], q[i - 3], q[i - 2], q[i - 1], false)
    }

    let moving = false
    if (s.press && pointer.down) {
      s.ex = pointer.x
      s.ey = pointer.y
    }
    // After a quick flick the rake still finishes the stroke, up to where the hand let go.
    const lag = s.raking && !s.press && Math.hypot(s.ex - s.fx, s.ey - s.fy) > 2
    if (s.press || lag) {
      if (!s.raking) {
        s.raking = true
        s.fx = s.lx = pointer.x
        s.fy = s.ly = pointer.y
      }
      // The rake trails the hand a little, which rounds off shaky corners.
      const k = reduced ? 1 : Math.min(1, dt * (lag ? 24 : 14))
      s.fx += (s.ex - s.fx) * k
      s.fy += (s.ey - s.fy) * k
      if (Math.hypot(s.fx - s.lx, s.fy - s.ly) >= 5) {
        if (q.length >= MAX_STROKES * 4) q.splice(0, 400)
        q.push(s.lx, s.ly, s.fx, s.fy)
        s.lx = s.fx
        s.ly = s.fy
        if (!full) {
          pass(q.length - 4)
          for (const p of s.peb) drawStone(ctx, c, p.fx * w, p.fy * h, p.r, 1, p.fx * 9)
        }
      }
      moving = lag || Math.abs(s.ex - s.fx) + Math.abs(s.ey - s.fy) > 1
    } else {
      s.raking = false
    }

    if (full) {
      ctx.fillStyle = sand
      ctx.fillRect(0, 0, w, h)
      // the gardener's morning pass: straight lines edge to edge
      for (let o = 1; o >= 0; o--) {
        ctx.beginPath()
        for (let y = GAP / 2; y < h; y += GAP) {
          ctx.moveTo(0, y + o * 1.5)
          ctx.lineTo(w, y + o * 1.5)
        }
        ink(ctx, c, o)
      }
      for (let i = 0; i < q.length; i += 4) {
        if (q[i + 2] === PEBBLE) ripple(ctx, c, q[i] * w, q[i + 1] * h, q[i + 3], 1)
        else pass(i)
      }
      for (const p of s.peb) {
        const x = p.fx * w
        const y = p.fy * h
        // first third: the pebble falls; the rest: its ripple spreads
        const fall = clamp(p.age / 0.3, 0, 1)
        const spread = 1 - (1 - clamp((p.age - 0.3) / 0.7, 0, 1)) ** 3
        if (p.age < 1 && spread > 0 && p.r > 6) ripple(ctx, c, x, y, p.r, spread)
        ctx.globalAlpha = fall
        drawStone(ctx, c, x, y, p.r, 2 - fall * fall, p.fx * 9)
        ctx.globalAlpha = 1
      }
      ctx.lineJoin = 'round'
    }
    return live || moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // A press rakes only when it starts on bare sand, never on a link, button or field.
  useEffect(() => {
    const el = host.current
    if (!el || !enabled) return
    const down = (e: Event) => {
      s.press = !(e.target as Element).closest('a,button,input,textarea,select,label,summary,[contenteditable]')
      s.raking = false // a new stroke never joins on to the last one
      if (s.press && e.type === 'mousedown') e.preventDefault() // no text selection while raking
    }
    const up = (e: PointerEvent) => {
      if (!s.press) return
      const r = el.getBoundingClientRect()
      s.ex = e.clientX - r.left
      s.ey = e.clientY - r.top
      s.press = false
    }
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    el.addEventListener('pointerdown', down)
    el.addEventListener('mousedown', down)
    return () => {
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('mousedown', down)
    }
  }, [enabled])

  useEffect(() => {
    const el = host.current
    const box = el?.getBoundingClientRect()
    if (el && box && box.width) {
      const cover = [...el.children].filter((c) => c.tagName !== 'CANVAS').map((c) => c.getBoundingClientRect())
      for (let n = Math.max(seen.current, pebbles - MAX_PEBBLES); n < pebbles; n++) {
        if (s.peb.length >= MAX_PEBBLES) {
          // A full garden: the oldest pebble makes room and its ripple goes with it.
          const old = s.peb.shift()!
          const i = s.q.findIndex((v, j) => j % 4 === 0 && v === old.fx && s.q[j + 2] === PEBBLE)
          if (i >= 0) s.q.splice(i, 4)
        }
        // Of a few random spots, keep the one with the most room around it: clear of the message and other pebbles.
        const p = { fx: 0.1, fy: 0.1, r: rand(7, 11), age: 0 }
        let most = -1e9
        for (let k = 0; k < 40 && most < 46; k++) {
          const x = rand(14, box.width - 14)
          const y = rand(14, box.height - 14)
          let room = 1e9
          for (const c of cover) {
            const dx = Math.max(c.left - box.left - x, x - c.right + box.left)
            const dy = Math.max(c.top - box.top - y, y - c.bottom + box.top)
            room = Math.min(room, Math.max(dx, dy) + 28)
          }
          for (const o of s.peb) room = Math.min(room, Math.hypot(o.fx * box.width - x, o.fy * box.height - y))
          if (room <= most) continue
          most = room
          p.fx = x / box.width
          p.fy = y / box.height
        }
        s.peb.push(p)
      }
    }
    seen.current = pebbles
    s.stale = true
    wake()
  }, [pebbles, sand, groove, ridge, stone])

  return (
    <AnticHost
      canvasRef={ref}
      hostRef={host}
      behind
      className={className}
      style={{ isolation: 'isolate', overflow: 'hidden', borderRadius: 16, touchAction: 'pan-y', background: sand, ...style }}
    >
      {children}
    </AnticHost>
  )
}

/** Stroke the current path as the lit edge (`lit` = 1) or the shadow of a groove (0). */
function ink(ctx: CanvasRenderingContext2D, c: Palette, lit: number) {
  ctx.lineCap = 'round'
  ctx.strokeStyle = c[lit ? 2 : 1]
  ctx.lineWidth = lit ? 1.2 : 2
  ctx.stroke()
}

/** One straight pull of a five-tine rake from (x0, y0) to (x1, y1). */
function rake(ctx: CanvasRenderingContext2D, c: Palette, x0: number, y0: number, x1: number, y1: number, smooth: boolean) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1
  const nx = ((y0 - y1) / len) * GAP
  const ny = ((x1 - x0) / len) * GAP
  if (smooth) {
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.lineCap = 'butt'
    ctx.strokeStyle = c[0]
    ctx.lineWidth = SWATH
    ctx.stroke()
  }
  // light comes from the top left: a lit edge just below and right of each groove
  for (let o = 1; o >= 0; o--) {
    ctx.beginPath()
    for (let k = -2; k <= 2; k++) {
      ctx.moveTo(x0 + nx * k + o, y0 + ny * k + o * 1.5)
      ctx.lineTo(x1 + nx * k + o, y1 + ny * k + o * 1.5)
    }
    ink(ctx, c, o)
  }
}

/** Three rings raked around a pebble. `grow` 0 → 1 spreads them outward. */
function ripple(ctx: CanvasRenderingContext2D, c: Palette, x: number, y: number, r: number, grow: number) {
  ctx.fillStyle = c[0]
  ctx.beginPath()
  ctx.arc(x, y, (r + GAP * 3 + 4) * grow, 0, TAU)
  ctx.fill()
  for (let o = 1; o >= 0; o--) {
    ctx.beginPath()
    for (let k = 0; k < 3; k++) {
      const ring = (r + 5 + k * GAP) * grow
      ctx.moveTo(x + o + ring, y + o * 1.5)
      ctx.arc(x + o, y + o * 1.5, ring, 0, TAU)
    }
    ink(ctx, c, o)
  }
}

/** A pebble with its shadow. `lift` > 1 draws it larger and higher, as if still falling. */
function drawStone(ctx: CanvasRenderingContext2D, c: Palette, x: number, y: number, r: number, lift: number, turn: number) {
  const rx = r * 1.12 * lift
  const ry = r * 0.86 * lift
  const drop = (lift - 1) * 16
  ctx.fillStyle = c[1]
  ctx.beginPath()
  ctx.ellipse(x + 2 + drop, y + 3 + drop, rx, ry, turn, 0, TAU)
  ctx.fill()
  ctx.fillStyle = c[3]
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, turn, 0, TAU)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.4)'
  ctx.beginPath()
  ctx.ellipse(x - rx * 0.25, y - ry * 0.3, rx * 0.4, ry * 0.3, turn, 0, TAU)
  ctx.fill()
}
