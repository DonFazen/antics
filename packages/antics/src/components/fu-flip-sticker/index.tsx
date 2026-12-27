import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface FuFlipStickerProps extends AnticProps {
  /** The part of the page it can be stuck on. */
  children: ReactNode
  /** Character on the paper. Default `"福"`, good fortune. */
  text?: string
  /** Paper colour. Default `"#d81f2a"`. */
  color?: string
  /** Colour of the gold border, the character and the coins. Default `"#ffcf4d"`. */
  goldColor?: string
  /** Side of the square in px. Default 92. */
  size?: number
  /** Where it starts, 0 to 1 across and down. Defaults 0.84 and 0.3. */
  x?: number
  y?: number
  /** Coins that rain out when it lands upside down, up to 60. Default 44. */
  coins?: number
  /** Called when it is turned over. */
  onFlip?: (upsideDown: boolean) => void
  className?: string
  style?: CSSProperties
}

const B = 60

/**
 * A red paper diamond with the character for good fortune is stuck on a card.
 * Tap it and it flips upside down, the old pun for fortune arriving, and gold
 * pours out. Drag it and it peels right off, to be slapped on anywhere else.
 */
export function FuFlipSticker({
  children,
  text = '福',
  color = '#d81f2a',
  goldColor = '#ffcf4d',
  size = 92,
  x = 0.84,
  y = 0.3,
  coins = 44,
  onFlip,
  className,
  style,
  ...schedule
}: FuFlipStickerProps) {
  const enabled = useEnabled(schedule)
  const hit = useRef<HTMLButtonElement>(null)
  const s = useRef({
    key: '',
    w: 0,
    h: 0,
    u: 0, // place on the page, as fractions
    v: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    held: false,
    gx: 0,
    gy: 0,
    moved: 0,
    turn: 0, // half turns so far
    a: 0,
    da: 0,
    lift: 0, // 0 stuck flat, 1 in the hand
    dlift: 0,
    tilt: 0,
    ring: 0,
    owed: 0,
    bits: [] as { x: number; y: number; vx: number; vy: number; a: number; spin: number; r: number; ingot: boolean; life: number }[],
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    const el = hit.current
    if (!el) return false
    const half = size * 0.71 // corner to middle of the diamond
    const key = [x, y].join()
    if (s.key !== key) {
      s.key = key
      s.u = x
      s.v = y
      s.w = 0
    }
    if (s.w !== w || s.h !== h) {
      // the page changed size: stay at the same place on it
      s.w = w
      s.h = h
      s.x = clamp(B + (w - B * 2) * s.u, half, w - half)
      s.y = clamp(B + (h - B * 2) * s.v, half, h - half)
    }
    const e = (rate: number) => (reduced ? 1 : Math.min(1, dt * rate))
    if (s.held) {
      const nx = pointer.x - s.gx
      const ny = pointer.y - s.gy
      s.moved = Math.max(s.moved, Math.hypot(nx - s.x, ny - s.y))
      if (s.moved > 6) {
        s.x = clamp(nx, half, w - half)
        s.y = clamp(ny, half, h - half)
        s.moved = 99
      }
      if (!pointer.down) {
        s.held = false
        if (s.moved < 7) flip()
        else {
          s.vx = clamp(pointer.vx, -900, 900)
          s.vy = clamp(pointer.vy, -900, 900)
        }
      }
    } else {
      // thrown: it glides a little on the air, then slaps down
      const drag = Math.exp(-dt * 6)
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.vx *= drag
      s.vy *= drag
      if (Math.hypot(s.vx, s.vy) < 2) s.vx = s.vy = 0
      if (s.x < half || s.x > w - half) s.vx *= -0.5
      if (s.y < half || s.y > h - half) s.vy *= -0.5
      s.x = clamp(s.x, half, w - half)
      s.y = clamp(s.y, half, h - half)
    }
    if (s.held || s.vx || s.vy) {
      s.u = (s.x - B) / (w - B * 2)
      s.v = (s.y - B) / (h - B * 2)
    }
    const air = (s.held && s.moved === 99) || Math.hypot(s.vx, s.vy) > 70
    const was = s.lift
    if (reduced) s.lift = air ? 1 : 0
    else {
      s.dlift += (((air ? 1 : 0) - s.lift) * 320 - s.dlift * (air ? 22 : 26)) * dt
      s.lift += s.dlift * dt
      // paper swings behind the hand
      s.tilt += ((air ? clamp(pointer.vx * 0.0007, -0.55, 0.55) : 0) - s.tilt) * e(9)
      s.da += ((s.turn * Math.PI - s.a) * 95 - s.da * 9.5) * dt
      s.a += s.da * dt
    }
    if (reduced) s.a = s.turn * Math.PI
    if (was > 0.12 && s.lift <= 0.12 && !air && !reduced) s.ring = 1
    s.ring = Math.max(0, s.ring - dt * 3)
    // while it turns over it leaps off the page
    const spin = Math.abs(s.turn * Math.PI - s.a) / Math.PI
    const z = clamp(s.lift * 0.14 + Math.min(1, spin * 1.6) * 0.3, 0, 0.5)
    el.style.transform = `translate(${(s.x - B - size / 2).toFixed(1)}px,${(s.y - B - size / 2).toFixed(1)}px) perspective(600px) rotate(${(s.a + s.tilt).toFixed(4)}rad) rotateX(${(Math.sin(Math.min(1, spin) * Math.PI) * 0.9 + s.lift * 0.22).toFixed(3)}rad) scale(${(1 + z).toFixed(3)}) rotate(45deg)`
    // the shadow must not turn with the paper
    const d = 3 + z * 60
    const q = -(s.a + s.tilt) - Math.PI / 4
    el.style.boxShadow = `${(Math.sin(-q) * -d * -1).toFixed(1)}px ${(Math.cos(q) * d).toFixed(1)}px ${(6 + z * 50).toFixed(1)}px rgba(0,0,0,.45)`

    /* gold pours out while it hangs upside down */
    if (s.owed > 0) {
      const n = Math.min(s.owed, Math.max(1, Math.round(dt * 130)))
      s.owed -= n
      for (let i = 0; i < n; i++) {
        s.bits.push({ x: s.x + rand(-half, half) * 0.9, y: s.y + rand(-10, 20), vx: rand(-260, 260), vy: rand(-430, -90), a: rand(0, TAU), spin: rand(-8, 8), r: rand(6, 9.5), ingot: Math.random() < 0.3, life: 1 })
      }
    }
    ctx.clearRect(0, 0, w, h)
    if (s.ring > 0) {
      ctx.strokeStyle = goldColor
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.globalAlpha = s.ring
      ctx.beginPath()
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU
        const p = half * (1 + (1 - s.ring) * 0.35) * (i % 2 ? 0.92 : 1.02)
        ctx.moveTo(s.x + Math.cos(a) * p, s.y + Math.sin(a) * p)
        ctx.lineTo(s.x + Math.cos(a) * (p + 9), s.y + Math.sin(a) * (p + 9))
      }
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    for (let i = s.bits.length - 1; i >= 0; i--) {
      const c = s.bits[i]
      c.vy += 900 * dt
      c.x += c.vx * dt
      c.y += c.vy * dt
      c.a += c.spin * dt
      if (c.y > h - B - c.r && c.vy > 0 && c.x > B && c.x < w - B && c.life === 1) {
        // one bounce on the bottom edge, then over it
        c.vy *= -0.45
        c.life = 0.99
      } else if (c.life < 1) c.life -= dt * 0.9
      const k = Math.min(1, c.life * 2.5, (h - c.y) / 30)
      if (k <= 0) {
        s.bits.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.globalAlpha = k
      ctx.translate(c.x, c.y)
      ctx.rotate(c.ingot ? Math.sin(c.a) * 0.6 : 0.3)
      ctx.fillStyle = goldColor
      ctx.strokeStyle = 'rgba(120,60,0,.6)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      if (c.ingot) {
        // boat-shaped gold ingot
        const r = c.r * 1.35
        ctx.moveTo(-r, -r * 0.5)
        ctx.quadraticCurveTo(-r * 0.6, r * 0.6, 0, r * 0.6)
        ctx.quadraticCurveTo(r * 0.6, r * 0.6, r, -r * 0.5)
        ctx.quadraticCurveTo(r * 0.5, 0, r * 0.45, -r * 0.1)
        ctx.arc(0, -r * 0.1, r * 0.45, 0, Math.PI, true)
        ctx.quadraticCurveTo(-r * 0.5, 0, -r, -r * 0.5)
        ctx.fill()
        ctx.stroke()
      } else {
        ctx.scale(Math.max(0.2, Math.abs(Math.cos(c.a))), 1)
        ctx.arc(0, 0, c.r, 0, TAU)
        ctx.rect(c.r * 0.28, -c.r * 0.28, -c.r * 0.56, c.r * 0.56)
        ctx.fill('evenodd')
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(255,255,255,.7)'
      ctx.beginPath()
      ctx.ellipse(-c.r * 0.4, -c.r * 0.45, c.r * 0.28, c.r * 0.13, -0.7, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
    if (reduced) return false
    return s.held || air || s.owed > 0 || s.bits.length > 0 || s.ring > 0 || Math.hypot(s.vx, s.vy) > 2 || spin > 0.002 || Math.abs(s.da) > 0.02 || Math.abs(s.lift) + Math.abs(s.dlift) > 0.01 || Math.abs(s.tilt) > 0.004
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  const flip = () => {
    s.turn++
    const down = s.turn % 2 > 0
    if (down && !matchMedia('(prefers-reduced-motion: reduce)').matches) s.owed = clamp(Math.round(coins), 0, 60 - s.bits.length)
    onFlip?.(down)
    wake()
  }
  useEffect(
    () => () => {
      s.held = false
      s.bits = []
      s.owed = 0
    },
    [enabled],
  )

  return (
    <AnticHost canvasRef={ref} bleed={B} className={className} style={style}>
      {children}
      {enabled && (
        <button
          ref={hit}
          type="button"
          aria-label="Good fortune sticker. Press to turn it over, arrow keys move it"
          onPointerDown={(e) => {
            if (e.button) return
            const c = ref.current!.getBoundingClientRect()
            s.held = true
            s.moved = 0
            s.vx = s.vy = 0
            s.gx = e.clientX - c.left - s.x
            s.gy = e.clientY - c.top - s.y
          }}
          onClick={(e) => {
            if (!e.detail) flip() // pointer presses are handled while drawing
          }}
          onKeyDown={(e) => {
            const dir = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key]
            if (!dir) return
            e.preventDefault()
            s.x += dir[0]
            s.y += dir[1]
            s.vx = dir[0] / 8 // enough to be kept inside the page
            wake()
          }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: size,
            height: size,
            padding: 0,
            border: 0,
            borderRadius: size * 0.05,
            overflow: 'visible',
            cursor: 'grab',
            touchAction: 'none',
            zIndex: 2,
            color: goldColor,
            background: `linear-gradient(135deg,#ffffff38,#ffffff00 42%,#00000033),${color}`,
          }}
        >
          <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" style={{ display: 'block' }}>
            <g fill="none" stroke="currentColor">
              <path d="M5 5H95V95H5z" strokeWidth="2.6" />
              <path d="M10 10H90V90H10z" strokeWidth="1" />
              {[0, 90, 180, 270].map((r) => (
                <g key={r} transform={`rotate(${r} 50 50)`}>
                  <path d="M14 34V14H34M14 28H21V21H28V14" strokeWidth="2.2" />
                  <path d="M42 14c0 7 8 7 8 0c0 7 8 7 8 0" strokeWidth="1.8" />
                </g>
              ))}
            </g>
            <text
              x="50"
              y="50"
              transform="rotate(-45 50 50)"
              textAnchor="middle"
              dominantBaseline="central"
              fill="currentColor"
              stroke="#0003"
              strokeWidth=".6"
              style={{ fontSize: text.length > 1 ? 58 / text.length ** 0.7 : 58, fontWeight: 800, fontFamily: '"Kaiti SC","STKaiti","KaiTi","Noto Serif CJK SC",serif' }}
            >
              {text}
            </text>
          </svg>
        </button>
      )}
    </AnticHost>
  )
}
