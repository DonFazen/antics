import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface WishboneSnapDeciderProps extends AnticProps {
  /** Two options side by side. The wishbone straddles them. */
  children: ReactNode
  /** Bone colour. */
  bone?: string
  /** Colour of the ring around the winning half. */
  glow?: string
  /** Seconds the result stays up before a fresh wishbone grows back. Default 2.8. */
  hold?: number
  /** Called with the side that kept the bigger piece. */
  onPick?: (side: 'left' | 'right') => void
  className?: string
  style?: CSSProperties
}

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  age: number
}

const RISE = 98 // canvas reach above the options
const PAD = 72 // and around the other sides, so the short piece can fall clear
const HEAD = 60 // height of the joint above the top edge
const BREAK = 0.2 // how far down the losing prong the break is
const GRAVITY = 1100
const MAX_BITS = 8

const ease = (k: number) => k * k * (3 - 2 * k)
const spread = (w: number) => clamp((w - PAD * 2) * 0.2, 22, 46)

/**
 * A wishbone straddles a two-way choice. Drag either end outwards until it
 * creaks and snaps: the side left holding the bigger piece wins, the short
 * piece tumbles away and a ring lights up the winning option.
 */
export function WishboneSnapDecider({
  children,
  bone = '#efe5cf',
  glow = '#ffd166',
  hold = 2.8,
  onPick,
  className,
  style,
  ...schedule
}: WishboneSnapDeciderProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    grab: -1, // which tip is held: 0 left, 1 right
    gx: 0,
    gy: 0,
    ox: 0, // how far the pulled tip is from rest
    oy: 0,
    vx: 0,
    vy: 0,
    side: 0, // the tip that was pulled last
    won: -1, // winning side once snapped, else -1
    done: 0, // seconds since the snap
    grow: 1, // a fresh bone fading in
    piece: { x: 0, y: 0, vx: 0, vy: 0, a: 0, spin: 0, hx: 0, hy: 0, tx: 0, ty: 0 },
    bits: [] as Bit[],
    tap: false, // a press waiting for the next frame
    px: 0, // and where it landed, canvas px
    py: 0,
    w: 0,
  }).current

  /** Which tip is under this canvas point, or -1. */
  const tipAt = (x: number, y: number, w: number) => {
    if (Math.abs(y - RISE + 9) > 22) return -1
    const d = x - w / 2
    return Math.abs(Math.abs(d) - spread(w)) < 22 ? +(d > 0) : -1
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    const cx = w / 2
    const sp = spread(w)
    const tipY = RISE - 7
    s.w = w
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'

    const hit = s.tap ? tipAt(s.px, s.py, w) : -1
    s.tap = false
    const snap = () => {
      const lost = +(Math.random() < 0.5)
      const dir = lost * 2 - 1
      const p = s.piece
      p.hx = cx + s.ox * 0.22
      p.hy = RISE - HEAD
      p.tx = cx + dir * sp + (lost === s.side ? s.ox : 0)
      p.ty = tipY + (lost === s.side ? s.oy : 0)
      p.x = p.y = p.a = 0
      p.vx = dir * rand(90, 170)
      p.vy = -rand(170, 250)
      p.spin = dir * rand(4, 8)
      for (let i = 0; i < MAX_BITS; i++) s.bits[i] = { x: cx + dir * sp * 0.2, y: RISE - HEAD + 12, vx: rand(-130, 130), vy: -rand(40, 220), age: 0 }
      s.won = 1 - lost
      s.done = 0
      s.grab = -1
      onPick?.(lost ? 'left' : 'right')
    }

    if (s.won < 0) {
      if (hit >= 0 && s.grow >= 1) {
        s.grab = s.side = hit
        s.gx = s.px
        s.gy = s.py
        if (reduced) snap()
      }
      if (s.grab >= 0 && !pointer.down) s.grab = -1
      if (s.grab >= 0) {
        // the bone gives a little, then no more
        const dx = (pointer.x - s.gx) * 0.62
        const dy = (pointer.y - s.gy) * 0.62
        const k = Math.min(1, 40 / (Math.hypot(dx, dy) || 1))
        s.ox = dx * k
        s.oy = dy * k
        s.vx = s.vy = 0
        if (Math.hypot(s.ox, s.oy) >= 36) snap()
      }
    } else if (reduced && hit >= 0) {
      s.won = -1 // a second press puts a whole bone back
      s.ox = s.oy = 0
    }
    if (s.grab < 0 && !reduced) {
      // let go: the tip springs home with a wobble
      s.vx += (-240 * s.ox - 13 * s.vx) * dt
      s.vy += (-240 * s.oy - 13 * s.vy) * dt
      s.ox += s.vx * dt
      s.oy += s.vy * dt
    }
    if (reduced) s.grow = 1
    else s.grow = Math.min(1, s.grow + dt * 3)

    const pull = Math.hypot(s.ox, s.oy) / 36
    const creak = s.grab >= 0 ? Math.sin(t * 75) * pull * pull * 1.5 : 0
    const hx = cx + s.ox * 0.22 + creak
    const hy = RISE - HEAD + Math.abs(s.oy) * 0.1
    const tx = (side: number) => cx + (side * 2 - 1) * sp + (side === s.side ? s.ox : -s.ox * 0.12)
    const ty = (side: number) => tipY + (side === s.side ? s.oy : 0)

    if (s.won < 0) {
      ctx.globalAlpha = s.grow
      ctx.beginPath()
      prong(ctx, hx, hy, tx(0), ty(0), 0, 1)
      prong(ctx, hx, hy, tx(1), ty(1), 0, 1)
      ink(ctx, hx, hy, bone)
    } else {
      const won = s.won
      const dir = won * 2 - 1
      if (!reduced) s.done += dt
      const d = reduced ? 1 : s.done
      const out = clamp((hold + 0.4 - d) / 0.4, 0, 1)
      const k = ease(Math.min(1, d / 0.4))

      /* the ring around the winning half */
      let x = won ? cx + 2 : PAD - 4
      let y = RISE - 4
      let rw = cx - PAD + 2
      let rh = h - RISE - PAD + 8
      // two options that can be told apart get the ring to their own size; otherwise it takes half
      const options = canvas.parentElement?.firstElementChild?.children
      if (options?.length === 2) {
        const a = canvas.getBoundingClientRect()
        const b = options[won].getBoundingClientRect()
        x = b.left - a.left - 4
        y = b.top - a.top - 4
        rw = b.width + 8
        rh = b.height + 8
      }
      ctx.globalAlpha = Math.min(1, d * 4) * out * (reduced ? 1 : 0.78 + 0.22 * Math.sin(d * 9))
      ctx.strokeStyle = ctx.shadowColor = glow
      ctx.shadowBlur = 10
      ctx.lineWidth = 2
      ctx.beginPath()
      if (ctx.roundRect) ctx.roundRect(x, y, rw, rh, 12)
      else ctx.rect(x, y, rw, rh)
      ctx.stroke()
      ctx.shadowBlur = 0

      /* the winner's piece hops and stands over its side */
      ctx.save()
      ctx.globalAlpha = out
      ctx.translate(tx(won), ty(won) - 16 * Math.sin(Math.min(1, d / 0.4) * Math.PI))
      ctx.rotate(dir * 0.3 * k)
      ctx.translate(-tx(won), -ty(won))
      ctx.beginPath()
      prong(ctx, hx, hy, tx(won), ty(won), 0, 1)
      prong(ctx, hx, hy, tx(1 - won), ty(1 - won), 0, BREAK)
      ink(ctx, hx, hy, bone)
      ctx.restore()

      /* the short piece tumbles away */
      const p = s.piece
      const fade = clamp((h - 14 - p.ty - p.y) / 40, 0, 1)
      if (fade && !reduced) {
        p.vy += GRAVITY * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.a += p.spin * dt
        ctx.save()
        ctx.globalAlpha = fade
        ctx.translate(p.tx + p.x, p.ty + p.y)
        ctx.rotate(p.a)
        ctx.translate(-p.tx, -p.ty)
        ctx.beginPath()
        prong(ctx, p.hx, p.hy, p.tx, p.ty, BREAK, 1)
        ink(ctx, 0, 0, bone)
        ctx.restore()
      }
      if (d > hold + 0.4 && !reduced) {
        s.won = -1
        s.grow = s.ox = s.oy = s.vx = s.vy = 0
      }
    }

    /* splinters */
    ctx.strokeStyle = bone
    ctx.lineWidth = 1.4
    for (let i = s.bits.length - 1; i >= 0; i--) {
      const b = s.bits[i]
      b.age += dt
      b.vy += GRAVITY * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.age > 0.6 || reduced) {
        s.bits.splice(i, 1)
        continue
      }
      ctx.globalAlpha = 1 - b.age / 0.6
      ctx.beginPath()
      ctx.moveTo(b.x, b.y)
      ctx.lineTo(b.x - b.vx * 0.012, b.y - b.vy * 0.012)
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    if (reduced) return false
    return s.won >= 0 || s.grab >= 0 || s.grow < 1 || s.bits.length > 0 || Math.abs(s.ox) + Math.abs(s.oy) > 0.05 || Math.abs(s.vx) + Math.abs(s.vy) > 1
  }

  const { ref } = useAnticCanvas(draw, enabled)

  // Keep a drag on a prong from selecting text or scrolling the page.
  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      const c = ref.current
      const p = 'touches' in e ? e.touches[0] : e
      if (!c || !p) return
      const r = c.getBoundingClientRect()
      if (tipAt(p.clientX - r.left, p.clientY - r.top, r.width) >= 0) e.preventDefault()
    }
    const press = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect()
      if (!r || e.button) return
      s.tap = true
      s.px = e.clientX - r.left
      s.py = e.clientY - r.top
    }
    window.addEventListener('pointerdown', press)
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('pointerdown', press)
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[RISE, PAD, PAD, PAD]} className={className} style={{ display: 'inline-block', ...style }}>
      {children}
    </AnticHost>
  )
}

/** Add part of one prong, from the joint (hx, hy) to its tip, to the current path. */
function prong(ctx: CanvasRenderingContext2D, hx: number, hy: number, tx: number, ty: number, u0: number, u1: number) {
  const mx = hx + (tx - hx) * 0.86
  const my = hy + (ty - hy) * 0.22
  for (let i = 0; i <= 12; i++) {
    const u = u0 + ((u1 - u0) * i) / 12
    const v = 1 - u
    const x = v * v * hx + 2 * v * u * mx + u * u * tx
    const y = v * v * hy + 2 * v * u * my + u * u * ty
    if (i) ctx.lineTo(x, y)
    else ctx.moveTo(x, y)
  }
  if (u1 === 1) {
    // a knuckle at the tip
    ctx.moveTo(tx + 1.6, ty)
    ctx.arc(tx, ty, 1.6, 0, 7)
  }
}

/** Stroke the current path as bone: a dark edge, the bone, a highlight. Pass the joint to add the head. */
function ink(ctx: CanvasRenderingContext2D, hx: number, hy: number, color: string) {
  if (hx) {
    ctx.moveTo(hx, hy)
    ctx.lineTo(hx, hy - 9)
    ctx.moveTo(hx + 1.3, hy - 9)
    ctx.arc(hx, hy - 9, 1.3, 0, 7)
  }
  ctx.strokeStyle = 'rgba(70,52,30,.6)'
  ctx.lineWidth = 7.6
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = 5.4
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,.45)'
  ctx.lineWidth = 1.2
  ctx.stroke()
}
