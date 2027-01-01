import { useEffect, useId, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame, inert } from '../../core'
import { isCovered } from '../../core/press'

export interface PuddleSplashFooterProps extends AnticProps {
  /** What stands above the puddles. It is mirrored in them, so keep it light: it renders twice. */
  children?: ReactNode
  /** Your footer, shown under the wet ground. */
  footer?: ReactNode
  /** How many puddles. Default 2. */
  puddles?: number
  /** Height of the wet ground in px. Default 104. */
  depth?: number
  /** Size of a splash, 0.4 to 2. Default 1. */
  power?: number
  /** Change this number to splash the fullest puddle. */
  splash?: number
  /** Colour of the water. Default `"#5fa8e8"`. */
  water?: string
  className?: string
  style?: CSSProperties
}

interface Drop {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  /** Ground level this drop falls to. */
  to: number
}
interface Ring {
  x: number
  y: number
  r: number
  age: number
  size: number
}

const { min, max, hypot, sin, cos, PI } = Math
const TOP = 190 // room above the ground for the splash
/** Each puddle is three overlapping ovals: x, y, rx, ry in puddle units. */
const BLOB = [
  [0, 0, 1, 0.78],
  [-0.52, 0.3, 0.56, 0.62],
  [0.5, -0.22, 0.58, 0.6],
]

/**
 * Rain has left puddles on the ground, and they mirror whatever you put above
 * them. Stomp in one and water flies up and rains back down, the reflection
 * wobbles, and the puddle is a little smaller until it fills up again.
 */
export function PuddleSplashFooter({
  children,
  footer,
  puddles = 2,
  depth = 104,
  power = 1,
  splash,
  water = '#5fa8e8',
  className,
  style,
  ...schedule
}: PuddleSplashFooterProps) {
  const enabled = useEnabled(schedule)
  const id = 'p' + useId().replace(/\W/g, '')
  const pool = useRef<HTMLDivElement | null>(null)
  const warp = useRef<SVGFEDisplacementMapElement | null>(null)
  const s = useRef({
    fill: [] as number[],
    drops: [] as Drop[],
    rings: [] as Ring[],
    /** How disturbed the water is; bends the reflection. */
    stir: 0,
    was: false,
    lx: 0,
    ly: 0,
    last: splash,
    far: 0,
    mask: '',
    w: 0,
    h: 0,
  }).current

  /** Centre and half size of puddle `i` on the canvas. */
  const shape = (i: number) => {
    const n = max(1, puddles)
    const slot = s.w / n
    const f = s.fill[i] ** 0.5
    return { x: slot * (i + 0.5 + (i % 2 ? 0.04 : -0.03)), y: TOP + depth * (0.5 + (i % 2 ? 0.05 : -0.04)), rx: min(slot * 0.44, 210) * f, ry: depth * 0.36 * f }
  }
  const at = (x: number, y: number) => {
    for (let i = 0; i < puddles; i++) {
      const p = shape(i)
      if (BLOB.some((b) => hypot((x - p.x - b[0] * p.rx) / (b[2] * p.rx + 6), (y - p.y - b[1] * p.ry) / (b[3] * p.ry + 6)) < 1)) return i
    }
    return -1
  }
  const ring = (x: number, y: number, size: number) => {
    s.rings.push({ x, y, r: 0, age: 0, size })
    if (s.rings.length > 40) s.rings.shift()
  }
  const stomp = (i: number, x: number, y: number) => {
    const full = s.fill[i]
    s.fill[i] = max(0.16, full - 0.2)
    s.stir = 1
    s.far = 0
    for (let k = 0; k < 4; k++) ring(x, y, (60 + k * 34) * (0.6 + full * 0.5))
    const n = Math.round(20 + 46 * full)
    for (let k = 0; k < n && s.drops.length < 220; k++) {
      // a crown: most of it flies out in a ring, the rest straight up
      const a = rand(0, PI * 2)
      const up = k % 4 ? rand(0.55, 1) : rand(1, 1.5)
      const out = k % 4 ? rand(0.6, 1.1) : rand(0, 0.35)
      s.drops.push({
        x: x + cos(a) * 14,
        y: y + sin(a) * 5,
        vx: cos(a) * out * 270 * power,
        vy: -up * 420 * power * (0.65 + full * 0.35),
        r: rand(1.6, 5.4) * (0.7 + power * 0.3),
        to: clamp(y + sin(a) * out * 40, TOP + 8, TOP + depth - 4),
      })
    }
  }

  const draw = ({ ctx, w, h, dt, t, pointer: p, reduced }: Frame) => {
    const el = pool.current
    if (!el || w < 40) return false
    s.w = w
    s.h = h
    while (s.fill.length < puddles) s.fill.push(1)
    if (splash !== s.last) {
      s.last = splash
      const i = s.fill.indexOf(max(...s.fill.slice(0, puddles)))
      stomp(i, shape(i).x, shape(i).y)
    }
    const here = p.inside ? at(p.x, p.y) : -1
    if (p.down && !s.was && here >= 0) stomp(here, p.x, p.y)
    s.was = p.down
    /* wading through leaves ripples */
    const moved = hypot(p.x - s.lx, p.y - s.ly)
    if (here >= 0 && moved < 400 && !reduced) {
      s.far += moved
      if (s.far > 26) {
        s.far = 0
        ring(p.x, p.y, 34)
        s.stir = min(0.55, s.stir + 0.09)
      }
    }
    s.lx = p.x
    s.ly = p.y

    let busy = false
    for (let i = 0; i < puddles; i++) {
      if (s.fill[i] < 1) {
        s.fill[i] = reduced ? 1 : min(1, s.fill[i] + dt * 0.07)
        busy = true
      }
    }
    const mask: string[] = []
    for (let i = 0; i < puddles; i++) {
      const q = shape(i)
      for (const b of BLOB) {
        mask.push(`radial-gradient(ellipse ${(b[2] * q.rx).toFixed(1)}px ${(b[3] * q.ry).toFixed(1)}px at ${(q.x + b[0] * q.rx).toFixed(1)}px ${(q.y - TOP + b[1] * q.ry).toFixed(1)}px,#000 97%,#0000)`)
      }
    }
    const m = mask.join()
    if (m !== s.mask) el.style.maskImage = el.style.webkitMaskImage = s.mask = m
    s.stir = reduced ? 0 : s.stir * Math.exp(-dt * 1.3)
    if (s.stir < 0.015) s.stir = 0
    else busy = true
    warp.current?.setAttribute('scale', (6 + s.stir * (70 + sin(t * 13) * 30)).toFixed(1))

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    const outline = (dy: number) => {
      ctx.beginPath()
      for (let i = 0; i < puddles; i++) {
        const q = shape(i)
        for (const b of BLOB) {
          const x = q.x + b[0] * q.rx
          const y = q.y + b[1] * q.ry + dy
          ctx.moveTo(x + b[2] * q.rx, y)
          ctx.ellipse(x, y, b[2] * q.rx, b[3] * q.ry, 0, 0, PI * 2)
        }
      }
    }
    ctx.save()
    outline(0)
    ctx.clip()
    s.rings = s.rings.filter((o) => {
      if (reduced) return false
      o.age += dt
      const u = o.age / (0.5 + o.size * 0.007)
      if (u >= 1) return false
      const r = o.size * (1 - (1 - u) ** 2)
      ctx.strokeStyle = `rgba(255,255,255,${(1 - u) * 0.7})`
      ctx.lineWidth = 2.6 * (1 - u) + 0.4
      ctx.beginPath()
      ctx.ellipse(o.x, o.y, r, r * 0.36, 0, 0, PI * 2)
      ctx.stroke()
      ctx.strokeStyle = `rgba(10,25,60,${(1 - u) * 0.35})`
      ctx.beginPath()
      ctx.ellipse(o.x, o.y + 2.5, r, r * 0.36, 0, 0, PI * 2)
      ctx.stroke()
      return true
    })
    ctx.restore()
    // the drops cast the light of the sky
    s.drops = s.drops.filter((d) => {
      if (reduced) return false
      d.vy += 1050 * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      const a = Math.atan2(d.vy, d.vx)
      const long = 1 + min(1.3, hypot(d.vx, d.vy) / 420)
      ctx.save()
      ctx.translate(d.x, d.y)
      ctx.rotate(a)
      ctx.scale(long, 1)
      ctx.fillStyle = water
      ctx.beginPath()
      ctx.arc(0, 0, d.r, 0, 7)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.7)'
      ctx.beginPath()
      ctx.arc(d.r * 0.2, -d.r * 0.3, d.r * 0.42, 0, 7)
      ctx.fill()
      ctx.restore()
      if (d.vy < 0 || d.y < d.to) return true
      const i = at(d.x, d.to)
      if (i >= 0) {
        ring(d.x, d.to, d.r * 6)
        s.fill[i] = min(1, s.fill[i] + 0.0012)
      }
      return false
    })
    return !reduced && (busy || s.drops.length + s.rings.length > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)
  useGrab(ref, enabled, (x, y) => at(x, y) >= 0 && 'pointer')

  return (
    <div className={className} style={style}>
      <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
      <AnticHost canvasRef={ref} bleed={[TOP, 0, 0, 0]} style={{ height: enabled ? depth : 0, zIndex: 1 }}>
        {enabled && (
          <>
            <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
              <filter id={id} x="-5%" y="-10%" width="110%" height="120%">
                <feTurbulence type="fractalNoise" baseFrequency="0.012 0.06" numOctaves="1" seed="4" />
                <feDisplacementMap ref={warp} in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G" />
                <feGaussianBlur stdDeviation="0.6" />
              </filter>
            </svg>
            <div
              ref={inert(true, pool)}
              aria-hidden="true"
              style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: `linear-gradient(#0005,#fff2),${water}`, pointerEvents: 'none' }}
            >
              <div style={{ position: 'absolute', inset: 0, filter: `url(#${id})` }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, transform: 'scaleY(-1)' }}>{children}</div>
              </div>
              <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(#fff0 30%,#ffffff38)` }} />
              <div style={{ position: 'absolute', inset: 0, background: water, opacity: 0.2 }} />
            </div>
          </>
        )}
      </AnticHost>
      {footer}
    </div>
  )
}

/** Cursor and touch manners: a press on the toy must not select text or scroll the page. */
function useGrab(
  ref: RefObject<HTMLCanvasElement | null>,
  on: boolean,
  hit: (x: number, y: number) => string | false | undefined,
) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    if (!on) return
    const root = document.documentElement.style
    let shown = ''
    const at = (p: MouseEvent | Touch) => {
      const r = ref.current!.getBoundingClientRect()
      return latest.current(p.clientX - r.left, p.clientY - r.top) || ''
    }
    const press = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      if (at('touches' in e ? e.touches[0] : e)) e.preventDefault()
    }
    const move = (e: PointerEvent) => {
      const c = at(e)
      if (c !== shown) root.cursor = shown = c
    }
    addEventListener('mousedown', press)
    addEventListener('touchstart', press, { passive: false })
    addEventListener('pointermove', move)
    return () => {
      removeEventListener('mousedown', press)
      removeEventListener('touchstart', press)
      removeEventListener('pointermove', move)
      if (shown) root.cursor = ''
    }
  }, [on])
}
