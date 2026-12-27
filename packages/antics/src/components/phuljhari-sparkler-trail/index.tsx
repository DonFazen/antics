import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, pick, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PhuljhariSparklerTrailProps extends AnticProps {
  /** The area you can write over with light. */
  children: ReactNode
  /** Colour of the light trail. Default `"#ffb02e"`. */
  color?: string
  /** Colours of the flying sparks. */
  sparkColors?: string[]
  /** Seconds a stroke of light stays before it fades. Default 4. */
  trailSeconds?: number
  /** Seconds one sparkler burns while you hold it. Default 14. */
  burnSeconds?: number
  /** Width of the light trail in px. Default 5. */
  thickness?: number
  /** Colour of the clay pot. Default `"#b5562f"`. */
  potColor?: string
  /** Which bottom corner the pot stands in. Default `"right"`. */
  corner?: 'left' | 'right'
  /** Which elements inside light up when sparks land on them, as a CSS selector. */
  glowOn?: string
  className?: string
  style?: CSSProperties
}

const B = 30 // canvas reach outside the element
const LEN = 74 // coated part of a sparkler
const MAX = 240
const SPARKS = ['#fff3c4', '#ffd45e', '#ff9a2e']

/** The same colour, fully see-through: glows that end in plain `transparent` turn grey on the way out. */
const clear = (c: string) => (/^#(\w{3}|\w{6})$/.test(c) ? c + (c.length < 5 ? '0' : '00') : 'transparent')

/**
 * A clay pot of sparklers stands in the corner. Press and hold anywhere to
 * take a lit one and write in the air with light; it burns down in your hand,
 * and its sparks bounce off nearby controls and make their edges glow.
 */
export function PhuljhariSparklerTrail({
  children,
  color = '#ffb02e',
  sparkColors = SPARKS,
  trailSeconds = 4,
  burnSeconds = 14,
  thickness = 5,
  potColor = '#b5562f',
  corner = 'right',
  glowOn = 'button,input,[data-glow]',
  className,
  style,
  ...schedule
}: PhuljhariSparklerTrailProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement>(null)
  const s = useRef({
    held: false,
    burn: 0, // how much of the sparkler in the hand is gone, 0 to 1
    lean: 0.5,
    trail: [] as { x: number; y: number; age: number; start: boolean }[],
    sparks: [] as { x: number; y: number; vx: number; vy: number; life: number; c: string }[],
    heat: new Map<Element, number>(),
    owed: 0,
    awake: 0,
    mx: 0,
  }).current

  const spark = (x: number, y: number, v: number) => {
    if (s.sparks.length >= MAX) return
    const a = rand(0, TAU)
    s.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rand(0.3, 0.9), c: pick(sparkColors.length ? sparkColors : SPARKS) })
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    const { trail, sparks, heat } = s
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const potX = corner === 'left' ? B + 34 : w - B - 34
    const potY = h - B - 4

    /** The white-hot point with short needles of light shooting out of it. */
    const fizz = (x: number, y: number, size: number) => {
      ctx.globalCompositeOperation = 'lighter'
      const g = ctx.createRadialGradient(x, y, 0, x, y, size * 1.5)
      g.addColorStop(0, '#fff')
      g.addColorStop(0.16, color)
      g.addColorStop(1, clear(color))
      ctx.globalAlpha = 0.55
      ctx.fillStyle = g
      ctx.fillRect(x - size * 1.5, y - size * 1.5, size * 3, size * 3)
      ctx.globalAlpha = 0.9
      ctx.lineWidth = 1.1
      for (let i = 0; i < 22; i++) {
        const a = reduced ? (i / 22) * TAU : rand(0, TAU)
        const r = size * (reduced ? 0.5 + (i % 3) * 0.22 : rand(0.3, 1))
        ctx.strokeStyle = i % 3 ? sparkColors[i % sparkColors.length] ?? color : '#fff'
        ctx.beginPath()
        ctx.moveTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3)
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }
    /** A stick pointing up from its burning end at x, y; `left` is the part not burnt yet. */
    const stick = (x: number, y: number, angle: number, left: number, handle: number) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.lineWidth = 1.8
      ctx.strokeStyle = '#9aa3b2'
      ctx.beginPath()
      ctx.moveTo(0, -LEN * (1 - left) * 0.25)
      ctx.lineTo(0, LEN * left + handle)
      ctx.stroke()
      ctx.lineWidth = 5
      ctx.strokeStyle = '#6d6a75'
      ctx.beginPath()
      ctx.moveTo(0, 2)
      ctx.lineTo(0, Math.max(2, LEN * left))
      ctx.stroke()
      ctx.lineWidth = 1.4
      ctx.strokeStyle = 'rgba(255,255,255,.4)'
      ctx.beginPath()
      ctx.moveTo(-1.2, 3)
      ctx.lineTo(-1.2, Math.max(3, LEN * left - 1))
      ctx.stroke()
      ctx.restore()
    }

    if (s.held && !pointer.down) s.held = false
    if (Math.abs(pointer.x - s.mx) > 1) s.awake = 2.5
    s.mx = pointer.x
    s.awake -= dt

    /* writing */
    if (s.held) {
      s.burn += dt / burnSeconds
      const last = trail[trail.length - 1]
      if (!last || last.start || Math.hypot(last.x - pointer.x, last.y - pointer.y) > 2.5) {
        trail.push({ x: pointer.x, y: pointer.y, age: 0, start: false })
        if (trail.length > 700) trail.shift()
      }
      s.lean += (clamp(0.55 + pointer.vx * 0.0005, -0.3, 1.3) - s.lean) * Math.min(1, dt * 8)
      if (!reduced) {
        s.owed += dt * 110
        for (; s.owed > 1; s.owed--) spark(pointer.x, pointer.y, rand(40, 330))
      }
      if (s.burn >= 1) {
        // burnt out: one last pop, then take another
        s.held = false
        if (!reduced) for (let i = 0; i < 50; i++) spark(pointer.x, pointer.y, rand(100, 420))
      }
    }
    if (!reduced) {
      for (const p of trail) p.age += dt
      while (trail.length && trail[0].age > trailSeconds) trail.shift()
    }
    ctx.globalCompositeOperation = 'lighter'
    for (const [width, alpha, c] of [[4.6, 0.12, color], [2.2, 0.3, color], [1, 0.95, color], [0.4, 1, '#fff']] as const) {
      ctx.strokeStyle = c
      ctx.lineCap = alpha < 0.9 ? 'butt' : 'round'
      // short runs of points share one brightness, so joints do not show through the glow
      for (let i = 0; i < trail.length - 1; i += 9) {
        const k = clamp((1 - trail[i].age / trailSeconds) * 2.5, 0, 1)
        ctx.globalAlpha = alpha * k
        ctx.lineWidth = thickness * width * (0.5 + k * 0.5)
        ctx.beginPath()
        for (let j = i; j <= i + 9 && j < trail.length; j++) {
          const p = trail[j]
          if (j === i || p.start) ctx.moveTo(p.x, p.y)
          else ctx.lineTo(p.x, p.y)
        }
        ctx.stroke()
      }
    }

    ctx.lineCap = 'round'
    /* sparks bounce off controls and heat their edges */
    const c0 = canvas.getBoundingClientRect()
    const boxes: [Element, number, number, number, number][] = []
    if ((sparks.length || heat.size) && glowOn) {
      for (const el of host.current?.querySelectorAll(glowOn) ?? []) {
        const r = el.getBoundingClientRect()
        boxes.push([el, r.left - c0.left, r.top - c0.top, r.width, r.height])
      }
    }
    ctx.lineWidth = 1.6
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]
      p.life -= dt
      p.vy += 420 * dt
      p.vx *= 1 - dt * 1.5
      const oy = p.y
      p.x += p.vx * dt
      p.y += p.vy * dt
      for (const [el, x, y, bw] of boxes) {
        if (p.x > x && p.x < x + bw && oy <= y && p.y > y) {
          p.y = y
          p.vy *= -0.5
          heat.set(el, Math.min(1, (heat.get(el) ?? 0) + 0.16))
        }
      }
      if (p.life <= 0) {
        sparks.splice(i, 1)
        continue
      }
      ctx.globalAlpha = Math.min(1, p.life * 3)
      ctx.strokeStyle = p.c
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x - p.vx * 0.028, p.y - p.vy * 0.028)
      ctx.stroke()
    }
    for (const [el, x, y, bw, bh] of boxes) {
      const k = heat.get(el)
      if (!k) continue
      ctx.globalAlpha = k
      ctx.strokeStyle = ctx.shadowColor = color
      ctx.shadowBlur = 16
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(x, y, bw, bh, Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, bh / 2))
      ctx.stroke()
      ctx.shadowBlur = 0
      if (k - dt * 0.8 > 0) heat.set(el, k - dt * 0.8)
      else heat.delete(el)
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'

    /* the pot of spare sparklers */
    const lit = !s.held
    for (const a of lit ? [-0.42, 0.34, -0.04] : [-0.42, 0.34]) {
      stick(potX + Math.sin(a) * 104, potY - 14 - Math.cos(a) * 92, a, 1, 14)
    }
    ctx.beginPath()
    ctx.moveTo(potX - 19, potY - 34)
    ctx.bezierCurveTo(potX - 34, potY - 16, potX - 22, potY, potX - 12, potY)
    ctx.lineTo(potX + 12, potY)
    ctx.bezierCurveTo(potX + 22, potY, potX + 34, potY - 16, potX + 19, potY - 34)
    ctx.closePath()
    ctx.fillStyle = potColor
    ctx.fill()
    const g = ctx.createLinearGradient(potX - 28, 0, potX + 28, 0)
    g.addColorStop(0, 'rgba(255,255,255,.05)')
    g.addColorStop(0.3, 'rgba(255,255,255,.35)')
    g.addColorStop(0.6, 'transparent')
    g.addColorStop(1, 'rgba(0,0,0,.4)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.fillStyle = potColor
    ctx.beginPath()
    ctx.roundRect(potX - 23, potY - 40, 46, 8, 4)
    ctx.fill()
    ctx.fillStyle = g
    ctx.fill()
    ctx.fillStyle = 'rgba(255,240,210,.85)'
    for (let i = -2; i < 3; i++) {
      ctx.beginPath()
      ctx.arc(potX + i * 9, potY - 19 + Math.abs(i) * 0.6, 1.9, 0, TAU)
      ctx.fill()
    }

    if (lit) fizz(potX - 4, potY - 106, s.awake > 0 || reduced ? 24 : 20)
    else {
      stick(pointer.x, pointer.y, -s.lean, 1 - s.burn, 30)
      fizz(pointer.x, pointer.y, 40)
    }
    return !reduced && (s.held || s.awake > 0 || trail.length > 0 || sparks.length > 0 || heat.size > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    const el = host.current
    if (!el || !enabled) return
    const down = (e: PointerEvent) => {
      const c = ref.current!.getBoundingClientRect()
      const x = e.clientX - c.left
      const y = e.clientY - c.top
      const pot = y > c.height - B - 130 && (corner === 'left' ? x < B + 74 : x > c.width - B - 74)
      // a finger must start on the pot, so the page still scrolls from everywhere else
      if (e.button || (!pot && (e.pointerType === 'touch' || (e.target as Element).closest('a,button,input,textarea,select,label')))) return
      s.held = true
      s.burn = 0
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) s.trail = []
      s.trail.push({ x, y, age: 0, start: true })
    }
    const stop = (e: Event) => {
      if (s.held && e.cancelable) e.preventDefault()
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('mousedown', stop)
    el.addEventListener('touchstart', stop, { passive: false })
    return () => {
      s.held = false
      s.trail = []
      s.sparks = []
      s.heat.clear()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('mousedown', stop)
      el.removeEventListener('touchstart', stop)
    }
  }, [enabled, corner])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={B} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
