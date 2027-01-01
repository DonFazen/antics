import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface CauldronBrewInputProps extends AnticProps {
  /** An input or textarea, or a box with one inside. */
  children: ReactNode
  /** Cauldron width in px. Default 190. */
  size?: number
  /** The brew moves through these colours as you type. */
  colors?: string[]
  /** Colour of the pot. */
  potColor?: string
  /** Shape of the smoke. */
  smoke?: 'surprise' | 'ghost' | 'cat' | 'star' | 'heart'
  /** Turns of the spoon for one puff of smoke. Default 1.5. */
  turns?: number
  /** Called at each puff with its shape. */
  onPuff?: (shape: string) => void
  className?: string
  style?: CSSProperties
}

interface Letter {
  char: string
  x: number
  y: number
  vy: number
  a: number
  va: number
}
interface Bubble {
  x: number
  y: number
  r: number
  age: number
  life: number
}
interface Splash {
  x: number
  y: number
  vx: number
  vy: number
  r: number
}
interface Puff {
  pts: number[]
  age: number
  color: string
}

const SIDE = 24
const SKY = 160 // room above the input for the smoke
const FOOT = 12
const { sin, cos, min, max, hypot, abs, PI } = Math

const SHAPES: Record<string, string> = {
  ghost: 'M20 92V45C20 5 80 5 80 45V92L70 80 60 92 50 80 40 92 30 80zM30 32h14v20h-14zM56 32h14v20h-14zM42 60h16v14h-16z',
  cat: 'M14 10L34 26H66L86 10V60C86 98 14 98 14 60zM26 40h17v17h-17zM57 40h17v17h-17zM43 65h14v9h-14z',
  star: 'M50 4L62 37 97 38 69 59 79 93 50 73 21 93 31 59 3 38 38 37z',
  heart: 'M50 92C10 62 2 42 8 25 16 4 42 8 50 28 58 8 84 4 92 25 98 42 90 62 50 92z',
}
const clouds = new Map<string, number[]>()
/** Points filling a shape, centred on 0,0 and 1 unit wide. */
function cloud(ctx: CanvasRenderingContext2D, name: string) {
  let pts = clouds.get(name)
  if (!pts) {
    pts = []
    const path = new Path2D(SHAPES[name])
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    for (let y = 4; y < 100; y += 3.6) {
      for (let x = 3; x < 100; x += 3.6) if (ctx.isPointInPath(path, x, y, 'evenodd')) pts.push(x / 100 - 0.5, y / 100 - 0.5)
    }
    ctx.restore()
    clouds.set(name, pts)
  }
  return pts
}

/**
 * A cauldron simmers under your text field. Every letter you type falls in
 * and changes the brew. Stir it round with the cursor and it sends up a big
 * puff of smoke in the shape of a ghost, a cat, a star or a heart.
 */
export function CauldronBrewInput({
  children,
  size = 190,
  colors = ['#53d86a', '#a45cff', '#ff5fa2', '#ffb02e', '#35c9e8'],
  potColor = '#3c4152',
  smoke = 'surprise',
  turns = 1.5,
  onPuff,
  className,
  style,
  ...schedule
}: CauldronBrewInputProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    queue: [] as string[],
    letters: [] as Letter[],
    bubbles: [] as Bubble[],
    drops: [] as Splash[],
    puffs: [] as Puff[],
    typed: 0,
    /** Colour now, colour before, and how far between them. */
    mix: 1,
    heat: 1.5,
    /** Spoon angle, its speed, and turns since the last puff. */
    a: -0.7,
    v: 0,
    spun: 0,
    n: 0,
    due: false,
    still: 0,
    cx: 0,
    cy: 0,
  }).current
  const brew = colors.length ? colors : ['#53d86a']
  const deep = size * 0.8 // height of the pot
  const rx = size * 0.4
  const ry = size * 0.105
  /** Over the mouth of the pot, with a bit to spare. */
  const over = (x: number, y: number) => ((x - s.cx) / (rx * 1.2)) ** 2 + ((y - s.cy + 6) / (ry * 2.6)) ** 2 < 1

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const cx = (s.cx = w / 2)
    const cy = (s.cy = h - FOOT - deep + ry)
    const edge = h - FOOT - deep - 34 // the input ends here
    const now = brew[s.typed % brew.length]
    const before = brew[max(0, s.typed - 1) % brew.length]

    /* letters on their way in */
    for (const char of s.queue.splice(0)) {
      s.typed++
      s.mix = 0
      s.heat = min(4, s.heat + 0.9)
      if (!reduced && s.letters.length < 30) s.letters.push({ char, x: cx + rand(-0.6, 0.6) * rx, y: edge - 14, vy: 30, a: rand(-0.4, 0.4), va: rand(-4, 4) })
    }
    s.mix = reduced ? 1 : min(1, s.mix + dt * 1.6)
    s.heat = max(0, s.heat - dt * 0.55)

    /* stirring: the spoon follows the cursor round the pot */
    const inside = pointer.inside && over(pointer.x, pointer.y)
    if (inside && hypot(pointer.vx, pointer.vy) > 20) {
      const g = Math.atan2((pointer.y - cy) * (rx / ry), pointer.x - cx)
      let d = g - s.a
      d -= Math.round(d / TAU) * TAU
      const step = clamp(d, -20 * dt, 20 * dt)
      s.a += step
      s.v += (step / (dt || 1) - s.v) * 0.3
      s.spun += abs(step) / TAU
      s.heat = min(4, s.heat + abs(step) * 0.25)
    } else {
      s.v *= Math.exp(-1.8 * dt)
      if (abs(s.v) < 0.05) s.v = 0
      s.a += s.v * dt
      s.spun = max(0, s.spun - dt * 0.12)
    }
    if (s.spun >= max(0.25, turns)) s.due = true
    if (s.due) {
      s.due = false
      s.spun = 0
      const names = Object.keys(SHAPES)
      const name = smoke in SHAPES ? smoke : names[s.n++ % names.length]
      if (s.puffs.length < 3) s.puffs.push({ pts: cloud(ctx, name), age: 0, color: now })
      s.heat = 4
      for (let i = 0; i < 16; i++) s.drops.push({ x: cx + rand(-0.8, 0.8) * rx, y: cy, vx: rand(-90, 90), vy: rand(-330, -120), r: rand(1.5, 4) })
      onPuff?.(name)
      if (reduced) {
        clearTimeout(s.still)
        s.still = window.setTimeout(() => {
          s.puffs.length = 0
          wake()
        }, 1600)
      }
    }

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'

    /* smoke, rising behind the field and taking shape above it */
    for (let i = s.puffs.length - 1; i >= 0; i--) {
      const p = s.puffs[i]
      p.age = reduced ? 1.5 : p.age + dt
      if (p.age > 4.2) {
        s.puffs.splice(i, 1)
        continue
      }
      const up = 1 - Math.exp(-1.9 * p.age)
      const big = min(136, w * 0.45) * (0.1 + 0.9 * up)
      const y = cy - 20 + (SKY * 0.52 - cy + 20) * up - p.age * 2
      const fade = clamp((4.2 - p.age) / 1.6, 0, 1) * min(1, p.age * 5)
      ctx.fillStyle = p.color
      for (const [grow, alpha] of [
        [0.06, 0.07],
        [0.03, 0.5],
      ]) {
        ctx.globalAlpha = alpha * fade
        for (let k = 0; k < p.pts.length; k += 2) {
          const wob = sin(k * 1.7 + p.age * 1.6)
          const r = big * grow * (1 + 0.25 * sin(k * 2.3 + p.age)) * (1 + (1 - fade) * 0.8)
          ctx.beginPath()
          ctx.arc(cx + p.pts[k] * big + wob * (0.6 + p.age * 0.5), y + p.pts[k + 1] * big + cos(k + p.age * 1.3) * 1.2, r, 0, TAU)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
    }

    /* fire under the pot */
    const glow = s.heat / 4
    const foot = h - FOOT
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 9; i++) {
      const x = cx + (i - 4) * size * 0.075
      const tall = (17 + 20 * glow) * (0.8 + 0.3 * sin(i * 2.2 + (reduced ? 0 : t * (5 + (i % 3)))))
      ctx.fillStyle = i % 2 ? 'rgba(255,190,60,.75)' : 'rgba(255,100,30,.75)'
      ctx.beginPath()
      ctx.moveTo(x - 9, foot + 4)
      ctx.quadraticCurveTo(x - 10, foot - tall * 0.5, x + 2, foot - tall)
      ctx.quadraticCurveTo(x + 10, foot - tall * 0.4, x + 9, foot + 4)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'

    /* pot: belly, feet, handles */
    const iron = ctx.createRadialGradient(cx - size * 0.16, cy + deep * 0.25, 4, cx, cy + deep * 0.3, size * 0.55)
    iron.addColorStop(0, 'rgba(255,255,255,.4)')
    iron.addColorStop(0.35, 'rgba(255,255,255,.05)')
    iron.addColorStop(1, 'rgba(0,0,10,.6)')
    const belly = new Path2D()
    belly.moveTo(cx - rx * 1.02, cy)
    belly.bezierCurveTo(cx - size * 0.62, cy + deep * 0.35, cx - size * 0.42, foot - 16, cx, foot - 16)
    belly.bezierCurveTo(cx + size * 0.42, foot - 16, cx + size * 0.62, cy + deep * 0.35, cx + rx * 1.02, cy)
    belly.closePath()
    for (const d of [-1, 1]) {
      ctx.fillStyle = potColor
      ctx.beginPath()
      ctx.moveTo(cx + d * size * 0.2, foot - 28)
      ctx.lineTo(cx + d * size * 0.37, foot - 44)
      ctx.quadraticCurveTo(cx + d * size * 0.36, foot - 10, cx + d * size * 0.45, foot + 5)
      ctx.lineTo(cx + d * size * 0.37, foot + 5)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(cx + d * size * 0.47, cy + deep * 0.22, size * 0.055, 0, TAU)
      ctx.strokeStyle = potColor
      ctx.lineWidth = size * 0.028
      ctx.stroke()
    }
    for (const fill of [potColor, iron]) {
      ctx.fillStyle = fill
      ctx.fill(belly)
    }
    /* rim and the brew in it */
    const oval = (k: number, dy = 0) => {
      ctx.beginPath()
      ctx.ellipse(cx, cy + dy, rx * k, ry * k, 0, 0, TAU)
    }
    oval(1.13)
    ctx.fillStyle = potColor
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.16)'
    ctx.fill()
    oval(1)
    ctx.fillStyle = '#0c0d14'
    ctx.fill()
    ctx.save()
    ctx.clip()
    oval(1, 3)
    for (const [fill, alpha] of [
      [before, 1],
      [now, s.mix],
    ] as const) {
      ctx.fillStyle = fill
      ctx.globalAlpha = alpha
      ctx.fill()
    }
    ctx.globalAlpha = 1
    // light from below, and the swirl left by the spoon
    ctx.save()
    ctx.translate(cx, cy + 3)
    ctx.scale(1, ry / rx)
    const lit = ctx.createRadialGradient(0, 0, 2, 0, 0, rx)
    lit.addColorStop(0, 'rgba(255,255,255,.5)')
    lit.addColorStop(1, 'rgba(0,0,30,.35)')
    ctx.fillStyle = lit
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2)
    ctx.strokeStyle = 'rgba(255,255,255,.5)'
    ctx.lineWidth = 3
    const swirl = clamp(abs(s.v) / 8, 0.15, 1)
    ctx.globalAlpha = swirl
    ctx.beginPath()
    for (const turn of [0, PI]) {
      for (let i = 0; i <= 24; i++) {
        const r = rx * (0.12 + 0.032 * i)
        const a = s.a + turn - Math.sign(s.v || 1) * i * 0.17
        if (i) ctx.lineTo(cos(a) * r, sin(a) * r)
        else ctx.moveTo(cos(a) * r, sin(a) * r)
      }
    }
    ctx.stroke()
    ctx.restore()
    ctx.globalAlpha = 1
    ctx.restore()

    /* bubbles */
    if (!reduced && s.heat > 0.1 && s.bubbles.length < 26 && Math.random() < s.heat * 9 * dt) {
      const a = rand(0, TAU)
      const k = Math.sqrt(rand(0, 0.7))
      s.bubbles.push({ x: cos(a) * k, y: sin(a) * k, r: rand(4, 11) * (size / 190), age: 0, life: rand(0.5, 1.2) })
    }
    for (let i = s.bubbles.length - 1; i >= 0; i--) {
      const b = s.bubbles[i]
      b.age += dt
      const x = cx + b.x * rx * 0.86
      const y = cy + 3 + b.y * ry * 0.7
      if (b.age > b.life) {
        for (let k = 0; k < 3; k++) if (s.drops.length < 80) s.drops.push({ x, y: y - b.r, vx: rand(-50, 50), vy: rand(-130, -50), r: rand(0.8, 2) })
        s.bubbles.splice(i, 1)
        continue
      }
      const r = b.r * min(1, b.age * 3.5)
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * 0.96, 0, PI, TAU)
      ctx.ellipse(x, y, r, r * 0.3, 0, 0, PI)
      ctx.fillStyle = now
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.28)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(x - r * 0.35, y - r * 0.5, r * 0.2, 0, TAU)
      ctx.fillStyle = '#fff'
      ctx.fill()
    }

    /* spoon */
    const sx = cx + cos(s.a) * rx * 0.5
    const sy = cy + 4 + sin(s.a) * ry * 0.45
    ctx.beginPath()
    ctx.moveTo(sx, sy)
    ctx.lineTo(sx + cos(s.a) * size * 0.1 + size * 0.09, sy - size * 0.46)
    ctx.strokeStyle = '#5a3517'
    ctx.lineWidth = size * 0.046
    ctx.stroke()
    ctx.strokeStyle = '#b57a3e'
    ctx.lineWidth = size * 0.028
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(sx, sy + 1, size * 0.045, size * 0.014, 0, 0, TAU)
    ctx.fillStyle = 'rgba(255,255,255,.4)'
    ctx.fill()

    /* front lip over everything that floats */
    ctx.beginPath()
    ctx.ellipse(cx, cy, rx * 1.13, ry * 1.13, 0, 0, PI)
    ctx.ellipse(cx, cy, rx, ry, 0, PI, 0, true)
    ctx.fillStyle = potColor
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.24)'
    ctx.fill()

    /* letters tumble in with a splash */
    ctx.font = `800 ${size * 0.15}px system-ui,sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let i = s.letters.length - 1; i >= 0; i--) {
      const l = s.letters[i]
      l.vy += 620 * dt
      l.y += l.vy * dt
      l.a += l.va * dt
      if (l.y > cy) {
        for (let k = 0; k < 8 && s.drops.length < 80; k++) s.drops.push({ x: l.x, y: cy, vx: rand(-80, 80), vy: rand(-230, -90), r: rand(1.2, 3.4) })
        s.letters.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.translate(l.x, l.y)
      ctx.rotate(l.a)
      ctx.lineWidth = 4
      ctx.strokeStyle = 'rgba(0,0,0,.55)'
      ctx.strokeText(l.char, 0, 0)
      ctx.fillStyle = now
      ctx.fillText(l.char, 0, 0)
      ctx.restore()
    }
    ctx.fillStyle = now
    for (let i = s.drops.length - 1; i >= 0; i--) {
      const d = s.drops[i]
      d.vy += 760 * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      if ((d.y > cy + 6 && d.vy > 0) || reduced) {
        s.drops.splice(i, 1)
        continue
      }
      ctx.beginPath()
      ctx.arc(d.x, d.y, d.r, 0, TAU)
      ctx.fill()
    }
    return !reduced && (s.heat > 0 || s.v !== 0 || s.mix < 1 || s.puffs.length + s.letters.length + s.drops.length + s.bubbles.length > 0)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    const el = host.current
    if (!el || !enabled) return
    const onInput = (e: Event) => {
      const { data, inputType = '' } = e as InputEvent
      const char = [...(data ?? '')].pop()?.trim()
      if (!char || inputType.startsWith('delete')) return
      // never show what goes into a password field
      s.queue.push((e.target as HTMLInputElement).type === 'password' ? '*' : char)
      wake()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat || e.isComposing || !(e.target as Element).matches('input,textarea')) return
      s.due = true
      wake()
    }
    // a finger on the pot stirs; anywhere else it scrolls
    const stir = (e: TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const r = ref.current?.getBoundingClientRect()
      if (!r) return
      if (over(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top)) e.preventDefault()
    }
    el.addEventListener('input', onInput)
    el.addEventListener('keydown', onKey)
    window.addEventListener('touchstart', stir, { passive: false })
    return () => {
      el.removeEventListener('input', onInput)
      el.removeEventListener('keydown', onKey)
      window.removeEventListener('touchstart', stir)
      clearTimeout(s.still)
    }
  }, [enabled, size])

  return (
    <AnticHost
      canvasRef={ref}
      hostRef={host}
      bleed={[SKY, SIDE, FOOT, SIDE]}
      behind
      className={className}
      style={{ isolation: 'isolate', paddingBottom: enabled ? deep + 34 : undefined, ...style }}
    >
      {children}
    </AnticHost>
  )
}
