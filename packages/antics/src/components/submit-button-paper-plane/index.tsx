import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticOverlay, clamp, lerp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SubmitButtonPaperPlaneProps extends AnticProps {
  /** Your submit button. */
  children: ReactNode
  /** Paper colour. Default `"#ffffff"`. */
  paper?: string
  /** Colour of the writing on the sheet and of the dashed trail. Default `"#ffd166"`. */
  trail?: string
  /** Length of the plane in px. Default 62. */
  size?: number
  /** Flight speed in px per second. Default 430. */
  speed?: number
  /** Loops it flies before it leaves. Default 1. */
  loops?: number
  /** Called when a plane has left the screen. */
  onGone?: () => void
  className?: string
  style?: CSSProperties
}

interface Plane {
  x: number
  y: number
  /** Heading, 0 is to the right. */
  a: number
  v: number
  /** Seconds since the click, then since it took off or was thrown. */
  t: number
  is: 'fold' | 'fly' | 'held'
  /** Angle still to turn in loops. */
  loop: number
  w: number
  h: number
  text: string
  font: string
  gone: boolean
  path: number[]
}

const FOLD = 0.85
const { atan2, cos, hypot, max, min, PI, sin } = Math
const ease = (u: number) => u * u * (3 - 2 * u)
const part = (t: number, from: number, to: number) => ease(clamp((t - from) / (to - from), 0, 1))

/**
 * Press the button and a sheet slides out of it, folds itself into a paper
 * plane, loops the loop and flies off. Catch it and throw it again.
 */
export function SubmitButtonPaperPlane({
  children,
  paper = '#ffffff',
  trail = '#ffd166',
  size = 62,
  speed = 430,
  loops = 1,
  onGone,
  className,
  style,
  ...schedule
}: SubmitButtonPaperPlaneProps) {
  const enabled = useEnabled(schedule)
  const hit = useRef<HTMLSpanElement | null>(null)
  const s = useRef({ planes: [] as Plane[] }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    for (const p of s.planes) {
      p.t += dt
      if (p.is === 'fold') {
        const lift = part(p.t, 0, 0.25)
        p.y -= dt * 120 * (1 - lift * 0.6)
        p.a = -0.5 * part(p.t, 0.55, FOLD)
        if (p.t > FOLD) {
          p.is = 'fly'
          p.t = 0
          p.v = speed
          p.loop = loops * PI * 2
        }
      } else if (p.is === 'held') {
        const k = min(1, dt * 26)
        p.x += (pointer.x - p.x) * k
        p.y += (pointer.y - p.y) * k
        if (hypot(pointer.vx, pointer.vy) > 90) p.a += wrap(atan2(pointer.vy, pointer.vx) - p.a) * min(1, dt * 14)
        p.path.length = 0
        if (!pointer.down) {
          const v = hypot(pointer.vx, pointer.vy)
          p.is = 'fly'
          p.t = 0
          p.v = clamp(v, speed * 0.8, speed * 2.4)
          if (v > 120) p.a = atan2(pointer.vy, pointer.vx)
          // a proper throw earns another loop
          p.loop = v > 500 ? PI * 2 : 0
        }
      } else {
        if (p.loop > 0 && p.t > 0.28) {
          const turn = min(p.loop, dt * PI * 2 * 1.25)
          p.loop -= turn
          p.a -= turn * (cos(p.a) < -0.2 && p.loop > 6 ? -1 : 1)
        } else if (p.loop <= 0) {
          // heads for the top right corner
          const to = atan2(-90 - p.y, w + 60 - p.x)
          p.a += clamp(wrap(to - p.a), -dt * 3.2, dt * 3.2)
        }
        p.v += (speed * 1.25 - p.v) * min(1, dt * 0.9)
        // climbing slows it, diving speeds it up
        const v = p.v * (1 + 0.25 * sin(p.a))
        p.x += cos(p.a) * v * dt
        p.y += (sin(p.a) * v + sin(t * 7) * 14) * dt
        p.path.push(p.x, p.y)
        if (p.path.length > 110) p.path.splice(0, 2)
        if (p.x > w + size || p.x < -size * 2 || p.y < -size || p.y > h + size || p.t > 9) {
          p.gone = true
          onGone?.()
        }
      }
      if (reduced && p.t > 0.02) p.gone = p.t > 1.6
      // dashed trail
      const n = p.path.length
      ctx.strokeStyle = trail
      ctx.lineWidth = 2.5
      ctx.lineCap = 'round'
      for (let i = 0; i < n - 8; i += 8) {
        ctx.globalAlpha = (i / n) * 0.8
        ctx.beginPath()
        ctx.moveTo(p.path[i], p.path[i + 1])
        ctx.lineTo(p.path[i + 4], p.path[i + 5])
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a)
      if (p.is === 'fold' && !reduced) sheet(ctx, p)
      else {
        // keeps its keel down when it flies to the left
        ctx.scale(size / 62, ((cos(p.a) < 0 && p.loop <= 0) || (p.is === 'held' && cos(p.a) < 0) ? -1 : 1) * (size / 62))
        dart(ctx, 1)
      }
      ctx.restore()
    }
    s.planes = s.planes.filter((p) => !p.gone)

    const last = s.planes.filter((p) => p.is !== 'fold').pop()
    if (hit.current) {
      const r = size * 0.7
      hit.current.style.display = last && !reduced ? '' : 'none'
      hit.current.style.width = hit.current.style.height = `${r * 2}px`
      if (last) hit.current.style.transform = `translate(${last.x - r}px,${last.y - r}px)`
    }
    return s.planes.length > 0
  }

  const poly = (ctx: CanvasRenderingContext2D, fill: string, ...p: number[]) => {
    ctx.beginPath()
    for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1])
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }

  /** The finished plane, 62 px long, nose to the right. */
  const dart = (ctx: CanvasRenderingContext2D, alpha: number) => {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.lineJoin = 'round'
    ctx.shadowColor = 'rgba(0,0,0,.35)'
    ctx.shadowBlur = 12
    ctx.shadowOffsetY = 8
    poly(ctx, paper, 32, 0, -30, -23, -20, -2) // far wing
    ctx.shadowColor = 'transparent'
    poly(ctx, 'rgba(30,45,90,.2)', 32, 0, -30, -23, -20, -2)
    poly(ctx, paper, 32, 0, -20, -2, -17, 13) // keel
    poly(ctx, 'rgba(30,45,90,.46)', 32, 0, -20, -2, -17, 13)
    poly(ctx, paper, 32, 0, -34, -7, -12, 5) // near wing
    poly(ctx, 'rgba(30,45,90,.05)', 32, 0, -34, -7, -12, 5)
    ctx.strokeStyle = 'rgba(30,45,90,.28)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(32, 0)
    ctx.lineTo(-20, -2)
    ctx.stroke()
    ctx.restore()
  }

  /** The sheet: slides out with the button's label on it, corners fold in, then it folds in half. */
  const sheet = (ctx: CanvasRenderingContext2D, p: Plane) => {
    const out = part(p.t, 0, 0.22)
    const corner = part(p.t, 0.24, 0.48)
    const half = part(p.t, 0.48, FOLD)
    const k = size / 62
    const W = lerp(max(p.w * 0.9, 74), 66 * k, part(p.t, 0.1, 0.5)) / 2
    const H = (lerp(p.h * 0.9, 50 * k, out) / 2) * (1 - half * 0.62)
    if (half < 0.98) {
      ctx.save()
      ctx.globalAlpha = 1 - half ** 4
      ctx.shadowColor = 'rgba(0,0,0,.35)'
      ctx.shadowBlur = 12
      ctx.shadowOffsetY = 6
      const cut = H * corner
      poly(ctx, paper, W, 0, W, -H + cut, W - cut * 1.1, -H, -W, -H, -W, H, W - cut * 1.1, H, W, H - cut)
      ctx.shadowColor = 'transparent'
      if (corner > 0) {
        // the folded corners lie on the sheet
        for (const d of [-1, 1]) {
          poly(ctx, paper, W, d * (H - cut), W - cut * 1.1, d * H, W - cut * 1.1, d * (H - cut * 0.98))
          poly(ctx, `rgba(30,45,90,${0.2 + 0.1 * d})`, W, d * (H - cut), W - cut * 1.1, d * H, W - cut * 1.1, d * (H - cut * 0.98))
        }
      }
      poly(ctx, `rgba(30,45,90,${0.3 * half})`, -W, 0, W, 0, W - cut * 1.1, H, -W, H)
      ctx.globalAlpha *= 1 - corner
      ctx.fillStyle = '#2b3350'
      ctx.font = p.font
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(p.text, 0, 0, W * 1.8)
      ctx.restore()
    }
    if (half > 0.5) {
      ctx.scale(k, k * lerp(0.6, 1, half * 2 - 1))
      dart(ctx, half * 2 - 1)
    }
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(() => {
    if (!enabled) s.planes.length = 0
  }, [enabled])

  return (
    <div
      data-antic=""
      className={className}
      style={{ display: 'inline-block', ...style }}
      onClickCapture={(e) => {
        const el = (e.target as Element).closest('button,a,[role=button]') as HTMLElement | null
        if (!enabled || !el || !ref.current) return
        const c = ref.current.getBoundingClientRect()
        const r = el.getBoundingClientRect()
        const f = getComputedStyle(el)
        if (s.planes.length > 4) s.planes.shift()
        s.planes.push({
          x: r.left - c.left + r.width / 2, y: r.top - c.top + r.height / 2, a: 0, v: 0, t: 0, is: 'fold', loop: 0,
          w: r.width, h: r.height, text: (el.textContent ?? '').trim(), font: `${f.fontWeight} ${f.fontSize} ${f.fontFamily}`, gone: false, path: [],
        })
        wake()
      }}
    >
      {children}
      {enabled && (
        <>
          <AnticOverlay canvasRef={ref} />
          <span
            ref={hit}
            onPointerDown={(e) => {
              const p = s.planes.filter((p) => p.is !== 'fold').pop()
              if (e.button || !p) return
              p.is = 'held'
              wake()
            }}
            style={{ position: 'fixed', left: 0, top: 0, borderRadius: '50%', cursor: 'grab', touchAction: 'none', zIndex: 9999, display: 'none', userSelect: 'none' }}
          />
        </>
      )}
    </div>
  )
}

/** Shortest way round to an angle. */
function wrap(a: number) {
  return atan2(sin(a), cos(a))
}
