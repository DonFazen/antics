import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, pick, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface AnarFountainSubmitProps extends AnticProps {
  /** The button (or card) the firework stands on. */
  children: ReactNode
  /** Change this number to set it off, for example after a successful submit. */
  fire?: number
  /** Height of the fountain in px. Holding makes it up to half as tall again. Default 170. */
  height?: number
  /** Seconds it burns. Default 3. */
  seconds?: number
  /** Colours of the sparks. */
  sparkColors?: string[]
  /** Colour of the paper cone. Default `"#d92b4b"`. */
  coneColor?: string
  /** Where it stands along the top edge, 0 (left) to 1 (right). Default 0.5. */
  position?: number
  /** Elements next to this one that sparks bounce off, as a CSS selector. */
  bounceOff?: string
  className?: string
  style?: CSSProperties
}

const MAX = 520
const SIDE = 130
const G = 620
const SPARKS = ['#fff7d6', '#ffd24a', '#ffab2e', '#ff7b39']

/** The same colour, fully see-through: glows that end in plain `transparent` turn grey on the way out. */
const clear = (c: string) => (/^#(\w{3}|\w{6})$/.test(c) ? c + (c.length < 5 ? '0' : '00') : 'transparent')

/**
 * A small cone firework stands on top of a button. Set it off with the `fire`
 * prop, tap the cone, or hold the button: it fountains gold sparks, taller for
 * as long as you hold, and they bounce off the elements around it.
 */
export function AnarFountainSubmit({
  children,
  fire = 0,
  height = 170,
  seconds = 3,
  sparkColors = SPARKS,
  coneColor = '#d92b4b',
  position = 0.5,
  bounceOff = 'button,input,[data-bounce]',
  className,
  style,
  ...schedule
}: AnarFountainSubmitProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement>(null)
  const top = Math.round(height * 1.5 + 60)
  const s = useRef({
    fuel: 0,
    power: 0, // eases up to 1, and on to 1.5 while held
    down: false,
    since: 0,
    owed: 0,
    fire,
    sparks: [] as { x: number; y: number; vx: number; vy: number; life: number; c: string; hot: boolean }[],
  }).current

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    const { sparks } = s
    const bw = w - SIDE * 2
    const x0 = SIDE + clamp(bw * position, 20, bw - 20)
    const tip = top - 40
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'

    if (s.down) {
      s.since += dt
      if (s.since > 0.15) s.fuel = Math.max(s.fuel, seconds * 0.5)
      if (!pointer.down) s.down = false
    }
    s.fuel = Math.max(0, s.fuel - dt)
    const target = s.fuel ? (s.down && s.since > 0.15 ? 1.5 : 1) * Math.min(1, s.fuel * 2.2) : 0
    s.power += (target - s.power) * Math.min(1, dt * (s.down ? 2.5 : 9))
    if (!s.fuel && s.power < 0.03) s.power = 0

    if (s.power && !reduced) {
      s.owed += dt * 400 * s.power
      const v = Math.sqrt(2 * G * height * s.power)
      for (; s.owed > 1; s.owed--) {
        if (sparks.length >= MAX) continue
        const up = v * rand(0.72, 1.02)
        sparks.push({ x: x0 + rand(-2, 2), y: tip, vx: rand(-1, 1) * rand(20, 125), vy: -up, life: rand(1.1, 2), c: pick(sparkColors.length ? sparkColors : SPARKS), hot: true })
      }
    }

    const ledges: [number, number, number][] = [[SIDE, SIDE + bw, top]]
    if (sparks.length && bounceOff) {
      const c = canvas.getBoundingClientRect()
      for (const el of host.current?.parentElement?.querySelectorAll(bounceOff) ?? []) {
        if (host.current?.contains(el)) continue
        const r = el.getBoundingClientRect()
        ledges.push([r.left - c.left, r.right - c.left, r.top - c.top])
      }
    }

    ctx.globalCompositeOperation = 'lighter'
    if (s.power) {
      // warm light around the mouth of the cone
      const R = 40 + 90 * s.power
      const g = ctx.createRadialGradient(x0, tip, 0, x0, tip, R)
      g.addColorStop(0, sparkColors[1] ?? SPARKS[1])
      g.addColorStop(1, clear(sparkColors[1] ?? SPARKS[1]))
      ctx.globalAlpha = 0.28 + (reduced ? 0 : Math.sin(t * 40) * 0.05)
      ctx.fillStyle = g
      ctx.fillRect(x0 - R, tip - R, R * 2, R + 38)
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]
      p.life -= dt
      p.vy += G * dt
      p.vx *= 1 - dt * 0.5
      const oy = p.y
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.vy > 0) {
        for (const [a, b, y] of ledges) {
          if (oy <= y && p.y > y && p.x > a && p.x < b) {
            p.y = y
            p.vy *= -rand(0.25, 0.5)
            p.vx += rand(-50, 50)
            p.life = Math.min(p.life, 0.7)
          }
        }
      }
      // the canvas ends here: burn out before the edge
      if (p.y > h - 30) p.life = Math.min(p.life, 0.12)
      if (p.life <= 0) {
        sparks.splice(i, 1)
        continue
      }
      // some crackle into a little star at the top of their flight
      const star = p.hot && p.vy > 0
      if (star) p.hot = false
      ctx.globalAlpha = Math.min(1, p.life * 2.5)
      ctx.strokeStyle = star ? '#fff' : p.c
      ctx.lineWidth = star ? 2 : 1.8
      ctx.beginPath()
      if (star && i % 2) {
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI
          ctx.moveTo(p.x - Math.cos(a) * 6, p.y - Math.sin(a) * 6)
          ctx.lineTo(p.x + Math.cos(a) * 6, p.y + Math.sin(a) * 6)
        }
      } else {
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045)
      }
      ctx.stroke()
    }
    if (reduced && s.power) {
      // a still fountain
      ctx.globalAlpha = 0.9
      ctx.lineWidth = 2
      for (let i = -6; i <= 6; i++) {
        ctx.strokeStyle = sparkColors[Math.abs(i) % sparkColors.length]
        ctx.beginPath()
        ctx.moveTo(x0, tip)
        ctx.quadraticCurveTo(x0 + i * 7, tip - height * (1.5 - Math.abs(i) * 0.07), x0 + i * 15, tip - height * (0.6 - Math.abs(i) * 0.05))
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'

    /* the cone: paper with a foil band and rings of dots */
    const buzz = s.power && !reduced ? rand(-0.8, 0.8) : 0
    ctx.save()
    ctx.translate(x0 + buzz, top)
    ctx.beginPath()
    ctx.moveTo(-4, -39)
    ctx.lineTo(4, -39)
    ctx.lineTo(18, -4)
    ctx.quadraticCurveTo(0, 3, -18, -4)
    ctx.closePath()
    ctx.fillStyle = coneColor
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.fillStyle = '#ffd45e'
    for (const y of [-31, -10]) {
      ctx.beginPath()
      ctx.ellipse(0, y, 22, 6, 0, 0, TAU)
      ctx.ellipse(0, y - 4, 22, 6, 0, 0, TAU, true)
      ctx.fill()
    }
    ctx.fillStyle = '#fff4d0'
    for (let i = -2; i < 3; i++) {
      ctx.beginPath()
      ctx.arc(i * 6, -17 - Math.abs(i) * 0.7, 1.7, 0, TAU)
      ctx.fill()
    }
    const g = ctx.createLinearGradient(-18, 0, 18, 0)
    g.addColorStop(0, 'rgba(0,0,0,.25)')
    g.addColorStop(0.35, 'rgba(255,255,255,.45)')
    g.addColorStop(0.6, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(0,0,0,.45)')
    ctx.fillStyle = g
    ctx.fillRect(-20, -42, 40, 46)
    ctx.restore()
    // fuse, or the white-hot mouth
    ctx.strokeStyle = s.power ? '#fff' : '#8fd6a0'
    ctx.lineWidth = s.power ? 6 : 2
    ctx.beginPath()
    ctx.moveTo(-1, -40)
    if (s.power) ctx.lineTo(1, -41)
    else ctx.quadraticCurveTo(1, -47, 7, -48)
    ctx.stroke()
    ctx.restore()
    if (reduced) return false
    return s.down || s.power > 0 || s.fuel > 0 || sparks.length > 0
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  const light = () => {
    s.fuel = seconds
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.power = 1
      window.setTimeout(() => {
        s.fuel = s.power = 0
        wake()
      }, 1500)
    }
    wake()
  }
  useEffect(() => {
    if (fire !== s.fire) light()
    s.fire = fire
  }, [fire])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[top, SIDE, 160, SIDE]} className={className} style={{ width: 'fit-content', maxWidth: '100%', ...style }}>
      <div
        onPointerDown={(e) => {
          if (e.button) return
          s.down = true
          s.since = 0
        }}
      >
        {children}
        {enabled && (
          <button
            type="button"
            aria-label="Light the firework"
            onClick={light}
            style={{
              position: 'absolute',
              top: -46,
              left: `clamp(0px, calc(${position * 100}% - 22px), calc(100% - 44px))`,
              width: 44,
              height: 46,
              padding: 0,
              border: 0,
              background: 'none',
              cursor: 'pointer',
              touchAction: 'none',
              zIndex: 2,
            }}
          />
        )}
      </div>
    </AnticHost>
  )
}
