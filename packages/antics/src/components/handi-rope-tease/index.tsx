import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface HandiRopeTeaseProps extends AnticProps {
  /** The card the team stands on. */
  children: ReactNode
  /** Shirt colours, used in turn. */
  shirtColors?: string[]
  /** Colour of the clay pot. Default `"#c4592d"`. */
  potColor?: string
  /** Colour of the curd. Default `"#fffdf4"`. */
  curdColor?: string
  /** Colour of the rope. Default `"#e2c48a"`. */
  ropeColor?: string
  /** Colour of the pull ring. Default `"#ff5a4f"`. */
  handleColor?: string
  /** Height of the scene above the card in px. Default 230. */
  height?: number
  /** Called when the team breaks the pot. */
  onBreak?: () => void
  className?: string
  style?: CSSProperties
}

const SKIN = ['#b97a4f', '#8d5636', '#d9a273', '#a5683f']
const BAND = ['#ffd23f', '#fff3df', '#ff8a2e']
const SHIRTS = ['#ff5a4f', '#ffb52e', '#2fb8a6', '#4f7dff', '#c75bff']
const SIDE = 30
const LOW = 20
const AFTER = 4.2 // seconds from the splash to a fresh pot
const R = 20
const STEP = 26

/** A small rounded climber, drawn from the feet up. `up` raises the arms, 0 to 1. */
const person = (ctx: CanvasRenderingContext2D, x: number, y: number, z: number, i: number, shirt: string, up: number, tilt: number, squash: number, wet: number) => {
  const skin = SKIN[i % SKIN.length]
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.scale(z * (1 + squash * 0.5), z * (1 - squash))
  ctx.lineCap = 'round'
  // legs and shorts
  ctx.strokeStyle = skin
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(-4.5, -9)
  ctx.lineTo(-5.5, -2.5)
  ctx.moveTo(4.5, -9)
  ctx.lineTo(5.5, -2.5)
  ctx.stroke()
  // arms
  ctx.lineWidth = 4.4
  ctx.beginPath()
  for (const f of [-1, 1]) {
    ctx.moveTo(f * 7, -20)
    ctx.quadraticCurveTo(f * 13, -17 - up * 10, f * (12 - up * 3), -12 - up * 29)
  }
  ctx.stroke()
  ctx.fillStyle = '#f4ead6'
  ctx.beginPath()
  ctx.roundRect(-8.5, -14, 17, 8, 3)
  ctx.fill()
  ctx.fillStyle = shirt
  ctx.beginPath()
  ctx.roundRect(-9, -26, 18, 15, 6)
  ctx.fill()
  ctx.fillStyle = 'rgba(0,0,0,.18)'
  ctx.beginPath()
  ctx.roundRect(2, -26, 7, 20, 5)
  ctx.fill()
  // head, headband, face
  ctx.fillStyle = skin
  ctx.beginPath()
  ctx.arc(0, -32, 8.4, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#221612'
  ctx.beginPath()
  ctx.arc(0, -33.4, 8.6, Math.PI * 1.02, -0.06)
  ctx.quadraticCurveTo(0, -38, -8.5, -33.6)
  ctx.fill()
  ctx.strokeStyle = BAND[i % BAND.length]
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.moveTo(-8, -34.8)
  ctx.quadraticCurveTo(0, -38, 8, -34.8)
  ctx.lineTo(11, -32)
  ctx.stroke()
  ctx.fillStyle = '#221612'
  ctx.beginPath()
  ctx.arc(-3, -31.5, 1.15, 0, TAU)
  ctx.arc(3, -31.5, 1.15, 0, TAU)
  ctx.fill()
  ctx.strokeStyle = '#221612'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(0, -30, 3, 0.35, Math.PI - 0.35)
  ctx.stroke()
  if (wet > 0) {
    // splashed with curd
    ctx.globalAlpha = Math.min(1, wet)
    ctx.fillStyle = '#fffdf4'
    ctx.beginPath()
    ctx.arc(-3, -39, 4, 0, TAU)
    ctx.arc(3, -39.5, 4.6, 0, TAU)
    ctx.arc(6.5, -35, 2.6, 0, TAU)
    ctx.arc(-5, -22, 3.2, 0, TAU)
    ctx.arc(3, -17, 2.4, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
}

/** A painted clay pot hanging by its neck, with its middle at 0, 0. */
const pot = (ctx: CanvasRenderingContext2D, r: number, clay: string, curd: string) => {
  ctx.fillStyle = curd
  ctx.beginPath()
  ctx.ellipse(0, -r * 0.98, r * 0.5, r * 0.26, 0, 0, TAU)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(-r * 0.5, -r * 0.8)
  ctx.bezierCurveTo(-r * 1.35, -r * 0.5, -r * 1.2, r * 0.95, 0, r * 0.95)
  ctx.bezierCurveTo(r * 1.2, r * 0.95, r * 1.35, -r * 0.5, r * 0.5, -r * 0.8)
  ctx.closePath()
  ctx.fillStyle = clay
  ctx.fill()
  const g = ctx.createRadialGradient(-r * 0.4, -r * 0.3, 0, 0, 0, r * 1.2)
  g.addColorStop(0, 'rgba(255,255,255,.5)')
  g.addColorStop(0.45, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(50,10,0,.55)')
  ctx.fillStyle = g
  ctx.fill()
  ctx.fillStyle = '#fff3d6'
  ctx.beginPath()
  for (let i = -3; i <= 3; i++) {
    const x = Math.sin(i * 0.42) * r * 0.98
    ctx.moveTo(x + r * 0.08, r * 0.08)
    ctx.arc(x, r * 0.08 + Math.cos(i * 0.42) * r * 0.1, r * 0.08, 0, TAU)
  }
  ctx.fill()
  ctx.strokeStyle = '#ffd24a'
  ctx.lineWidth = r * 0.09
  ctx.beginPath()
  ctx.moveTo(-r * 0.98, -r * 0.1)
  ctx.quadraticCurveTo(0, r * 0.12, r * 0.98, -r * 0.1)
  ctx.moveTo(-r * 0.86, r * 0.36)
  ctx.quadraticCurveTo(0, r * 0.62, r * 0.86, r * 0.36)
  ctx.stroke()
  ctx.fillStyle = clay
  ctx.beginPath()
  ctx.roundRect(-r * 0.62, -r * 0.98, r * 1.24, r * 0.24, r * 0.12)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.3)'
  ctx.fillRect(-r * 0.5, -r * 0.94, r, r * 0.07)
}

/**
 * You hold the rope this time. A pot of curd hangs from two pulleys over a
 * little team that jumps for it. Pull the ring down and the pot flies up out of
 * reach; let go and it drops straight into their hands, with a splash.
 */
export function HandiRopeTease({
  children,
  shirtColors = SHIRTS,
  potColor = '#c4592d',
  curdColor = '#fffdf4',
  ropeColor = '#e2c48a',
  handleColor = '#ff5a4f',
  height = 230,
  onBreak,
  className,
  style,
  ...schedule
}: HandiRopeTeaseProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement>(null)
  const hit = useRef<HTMLButtonElement>(null)
  const ledge = Math.round(height)
  const s = useRef({
    key: '',
    y: -60, // middle of the pot
    vy: 0,
    swing: 0,
    dswing: 0,
    held: false,
    grab: 0,
    start: 0,
    free: false, // the rope was let go and is running
    jump: 0, // height of the team's jump
    djump: 0,
    next: 1,
    wob: 0,
    t: 0,
    eager: 6,
    mx: 0,
    broke: 0, // seconds since the pot broke
    pour: [] as { x: number; w: number; l: number }[],
    bits: [] as { x: number; y: number; vx: number; vy: number; r: number; a: number; shard: boolean; life: number }[],
  }).current

  /** The pot goes to pieces and the curd flies. */
  const smash = (x: number, y: number, bw: number, still: boolean) => {
    s.broke = still ? 1.5 : 0.001
    onBreak?.()
    s.pour = []
    for (let i = 0; i < 9; i++) s.pour.push({ x: clamp(x - SIDE + (i - 4) * rand(9, 17), 8, bw - 8), w: rand(4, 11), l: rand(0.3, 1) })
    if (!still) for (let i = 0; i < 70; i++) {
      const a = rand(0, TAU)
      const v = rand(40, 420)
      s.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 170, r: i < 12 ? rand(6, 11) : rand(1.6, 5.5), a, shard: i < 12, life: 3 })
    }
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    const el = hit.current
    if (!el) return false
    const bw = w - SIDE * 2
    const beam = 14
    const cx = SIDE + bw * 0.42
    const rx = w - SIDE - 22 // the rope end you hold
    const shirts = shirtColors.length ? shirtColors : SHIRTS
    const reach = ledge - STEP * 2 - 44 // the top climber's hands
    const hang = Math.max(beam + R + 28, reach - 30 - R) // pot at rest, just too high
    const high = beam + R + 14
    const key = [Math.round(w), ledge].join()
    if (s.key !== key) {
      s.key = key
      s.y = s.broke ? -60 : hang
      s.vy = 0
    }
    s.t += dt
    if (pointer.x !== s.mx) s.eager = 5
    s.mx = pointer.x
    s.eager -= dt

    /* pot and rope: what you pull down on one side goes up on the other */
    const y0 = s.y
    if (s.broke) {
      if (!reduced) s.broke += dt
      s.y = -60
      s.held = false
      if (!reduced && s.broke > AFTER) {
        s.broke = 0
        s.vy = 0
        s.free = false
      }
    } else if (s.held) {
      const want = clamp(s.start - (pointer.y - s.grab), high, reach + R)
      s.y += (want - s.y) * (reduced ? 1 : Math.min(1, dt * 22))
      s.vy = 0
      s.eager = 5
      s.dswing += clamp((s.y - y0) * 0.05, -0.4, 0.4) * (Math.sin(s.t * 5) > 0 ? 1 : -1)
      if (!pointer.down) {
        s.held = false
        s.free = true
      }
    } else if (s.free) {
      if (reduced) s.y = reach + R
      s.vy += 1700 * dt
      s.y += s.vy * dt
      if (s.y > ledge - R) s.y = ledge - R
    } else {
      s.y += (hang - s.y) * (reduced ? 1 : Math.min(1, dt * 5))
    }
    if (!reduced) {
      s.dswing += (-s.swing * 40 - s.dswing * 2) * dt
      s.swing += s.dswing * dt
    }

    /* the team springs for it */
    if (!reduced) {
      s.next -= dt
      if (s.jump === 0 && s.next < 0 && s.eager > 0 && !s.broke) {
        s.djump = s.free ? 260 : rand(120, 175)
        s.next = rand(0.25, 0.7)
      }
      if (s.broke && s.jump === 0 && s.broke < AFTER - 0.6) s.djump = 90
      if (s.djump || s.jump) {
        s.djump -= 900 * dt
        s.jump += s.djump * dt
        if (s.jump <= 0) s.jump = s.djump = 0
      }
      const lean = clamp(s.swing * 1.4, -0.5, 0.5) + (s.held ? Math.sin(s.t * 11) * 0.12 : 0)
      s.wob += (lean - s.wob) * Math.min(1, dt * 6)
    }
    const hands = reach - s.jump * 1.25
    if (!s.broke && s.y + R * 0.9 > hands) {
      smash(cx, s.y, bw, reduced)
      s.free = false
    }

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    /* bamboo beam with two pulleys */
    const pole = (x0: number, py: number, x1: number, py1: number) => {
      for (const [lw, c] of [[9, '#7a5524'], [6.5, '#c79a4b'], [1.8, '#f0d28e']] as const) {
        ctx.strokeStyle = c
        ctx.lineWidth = lw
        ctx.beginPath()
        ctx.moveTo(x0, py - (lw < 3 ? 1.6 : 0))
        ctx.lineTo(x1, py1 - (lw < 3 ? 1.6 : 0))
        ctx.stroke()
      }
    }
    pole(SIDE + 8, ledge - 4, SIDE + 8, beam)
    pole(w - SIDE - 4, ledge - 4, w - SIDE - 4, beam)
    pole(SIDE - 6, beam, w - SIDE + 8, beam)
    ctx.fillStyle = 'rgba(60,35,5,.5)'
    for (let x = SIDE + 44; x < w - SIDE - 20; x += 58) ctx.fillRect(x, beam - 4, 2, 8)

    const ringY = clamp(ledge - 70 + (hang - (s.broke ? hang : s.y)), beam + 40, ledge - 14)
    const rope = (trace: () => void) => {
      ctx.strokeStyle = 'rgba(0,0,0,.35)'
      ctx.lineWidth = 4.4
      ctx.beginPath()
      trace()
      ctx.stroke()
      ctx.strokeStyle = ropeColor
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.strokeStyle = 'rgba(90,55,10,.5)'
      ctx.lineWidth = 3
      ctx.lineCap = 'butt'
      ctx.setLineDash([1.4, 4])
      ctx.lineDashOffset = s.y
      ctx.stroke()
      ctx.setLineDash([])
      ctx.lineCap = 'round'
    }
    const wheel = 9
    const slack = s.free ? 22 : 0
    rope(() => {
      ctx.moveTo(cx + wheel, beam + 14)
      ctx.arc(cx + wheel, beam + 14, wheel, -Math.PI, -Math.PI / 2)
      ctx.quadraticCurveTo((cx + rx) / 2, beam + 5 + slack, rx - wheel, beam + 5)
      ctx.arc(rx - wheel, beam + 14, wheel, -Math.PI / 2, 0)
      ctx.lineTo(rx, ringY - 14)
    })
    for (const x of [cx + wheel, rx - wheel]) {
      ctx.save()
      ctx.translate(x, beam + 14)
      ctx.rotate(s.y * 0.1)
      ctx.fillStyle = '#5d4326'
      ctx.beginPath()
      ctx.arc(0, 0, wheel - 1, 0, TAU)
      ctx.fill()
      ctx.strokeStyle = '#e9c987'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(-5, 0)
      ctx.lineTo(5, 0)
      ctx.moveTo(0, -5)
      ctx.lineTo(0, 5)
      ctx.stroke()
      ctx.restore()
    }
    const px = cx + Math.sin(s.swing) * (s.y - beam) * 0.5
    if (!s.broke) {
      rope(() => {
        ctx.moveTo(cx, beam + 14)
        ctx.lineTo(px, s.y - R * 1.5)
      })
      ctx.save()
      ctx.translate(px, s.y)
      ctx.rotate(-s.swing * 0.6)
      ctx.strokeStyle = ropeColor
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(-R * 0.55, -R * 0.9)
      ctx.lineTo(0, -R * 1.55)
      ctx.lineTo(R * 0.55, -R * 0.9)
      ctx.stroke()
      pot(ctx, R, potColor, curdColor)
      ctx.restore()
    }
    /* pull ring */
    ctx.lineWidth = 7
    ctx.strokeStyle = handleColor
    ctx.beginPath()
    ctx.arc(rx, ringY, 13, 0, TAU)
    ctx.stroke()
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(255,255,255,.65)'
    ctx.beginPath()
    ctx.arc(rx, ringY, 14.4, 3.5, 4.8)
    ctx.stroke()
    el.style.transform = `translate(${(rx - SIDE - 24).toFixed(1)}px,${(ringY - ledge - 24).toFixed(1)}px)`

    /* three, two, one */
    let i = 0
    for (let row = 0; row < 3; row++) {
      for (let k = 0; k <= 2 - row; k++, i++) {
        const lift = s.jump * [0.1, 0.5, 1][row]
        const crouch = s.jump === 0 && s.next < 0.18 && s.eager > 0 && !s.broke && !reduced ? 0.12 : 0
        const x = cx + (k - (2 - row) / 2) * 23 + s.wob * row * 16
        person(ctx, x, ledge - row * STEP * (1 - crouch * 0.4) - lift, 1, i, shirts[i % shirts.length], row === 2 ? 1 : 0.85, s.wob * row * 0.14, crouch, s.broke > 0.1 ? (AFTER - s.broke) * 2 : 0)
      }
    }

    /* shards and drops */
    for (let i = s.bits.length - 1; i >= 0; i--) {
      const p = s.bits[i]
      p.life -= dt
      p.vy += 1150 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.a += p.vx * dt * 0.04
      if (p.y > ledge - 3 && p.y < ledge + 14 && p.x > SIDE && p.x < SIDE + bw && p.vy > 0) {
        if (!p.shard) p.life = 0
        p.y = ledge - 3
        p.vy *= -0.32
        p.vx *= 0.55
        p.life = Math.min(p.life, 1.2)
      }
      if (p.life <= 0 || p.y > h + 12) {
        s.bits.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.shard ? p.a : Math.atan2(-p.vx, p.vy))
      ctx.globalAlpha = Math.min(1, p.life * 3)
      ctx.fillStyle = p.shard ? potColor : curdColor
      ctx.beginPath()
      if (p.shard) {
        ctx.moveTo(-p.r, -p.r * 0.5)
        ctx.quadraticCurveTo(0, -p.r, p.r, -p.r * 0.3)
        ctx.lineTo(p.r * 0.3, p.r * 0.8)
      } else ctx.ellipse(0, 0, p.r, p.r * (1 + Math.min(0.8, Math.abs(p.vy) / 600)), 0, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
    /* curd running down the front of the element */
    if (s.broke > 0.25 && s.pour.length) {
      const run = reduced ? 1 : 1 - Math.exp(-(s.broke - 0.25) * 1.3)
      ctx.save()
      ctx.beginPath()
      const inner = host.current?.firstElementChild
      ctx.roundRect(SIDE, ledge, bw, h - ledge - LOW, (inner && parseFloat(getComputedStyle(inner).borderTopLeftRadius)) || 0)
      ctx.clip()
      ctx.globalAlpha = clamp((AFTER - s.broke) * 1.2, 0, 1) * 0.94
      ctx.fillStyle = curdColor
      const xs = s.pour.map((p) => p.x)
      ctx.beginPath()
      ctx.roundRect(SIDE + Math.min(...xs) - 14, ledge - 8, Math.max(...xs) - Math.min(...xs) + 28, 8 + 9 * run, 8)
      for (const p of s.pour) ctx.roundRect(SIDE + p.x - p.w, ledge - 8, p.w * 2, 14 + p.l * run * (h - ledge - LOW) * 0.85, p.w)
      ctx.fill()
      ctx.fillStyle = 'rgba(150,130,90,.25)'
      for (const p of s.pour) ctx.fillRect(SIDE + p.x + p.w * 0.4, ledge, p.w * 0.3, p.l * run * (h - ledge - LOW) * 0.8)
      ctx.restore()
    }
    ctx.globalAlpha = 1

    if (reduced) return false
    return s.held || s.free || s.broke > 0 || s.eager > 0 || s.jump > 0 || s.bits.length > 0 || Math.abs(s.y - hang) > 0.5 || Math.abs(s.swing) + Math.abs(s.dswing) > 0.004
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(
    () => () => {
      s.bits = []
      s.pour = []
      s.broke = 0
      s.key = ''
    },
    [enabled],
  )

  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[ledge, SIDE, LOW, SIDE]} className={className} style={{ minWidth: 260, ...style }}>
      {children}
      {enabled && (
        <button
          ref={hit}
          type="button"
          aria-label="Rope. Press to drop the pot"
          onPointerDown={(e) => {
            if (e.button) return
            if (s.broke) {
              if (calm()) {
                // no animation: a press hangs the next pot
                s.broke = 0
                s.bits = []
                s.key = ''
              }
              return
            }
            s.held = true
            s.free = false
            s.grab = e.clientY - ref.current!.getBoundingClientRect().top
            s.start = s.y
          }}
          onClick={(e) => {
            if (e.detail || s.broke) return
            s.free = true
            wake()
          }}
          style={{ position: 'absolute', top: 0, left: 0, width: 48, height: 48, padding: 0, border: 0, borderRadius: '50%', background: 'none', cursor: 'grab', touchAction: 'none', zIndex: 2 }}
        />
      )}
    </AnticHost>
  )
}
