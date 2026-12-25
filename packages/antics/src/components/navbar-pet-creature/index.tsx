import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface NavbarPetCreatureProps extends AnticProps {
  /** The element whose top edge the creature lives on (a navbar, a card, a prompt box). */
  children: ReactNode
  /**
   * How it feels, set by your app: `'happy'` after a win, `'sleepy'` at night,
   * `'worried'` after an error. Default `'calm'`.
   */
  mood?: 'calm' | 'happy' | 'sleepy' | 'worried'
  /** Change this value (for example, count up) to make it do a little victory dance once. */
  cheer?: number
  /** Body height in px. Default 24. */
  size?: number
  /** Body colour. Default mint. */
  color?: string
  /** Antenna bobble and sparkle colour. */
  accent?: string
  /** The pointer started petting it. */
  onPet?: () => void
  className?: string
  style?: CSSProperties
}

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  /** 0 heart, 1 sparkle, 2 snooze mark */
  kind: number
}

const SIDE = 6 // canvas reach to each side
const MAX_BITS = 9
const LIFE = [1.1, 0.7, 2.2]
const DOZE = 14 // seconds without any pointer activity before it nods off
const INK = '#1c2333'
const LINE = 'rgba(15,25,45,.4)'

/**
 * A small sprout-headed creature that lives on the top edge of whatever you
 * wrap. It wanders, trots after the cursor, likes being petted, hops when
 * clicked and nods off when left alone. It never speaks and never blocks.
 */
export function NavbarPetCreature({
  children,
  mood = 'calm',
  cheer = 0,
  size = 24,
  color = '#8be0b0',
  accent = '#ffd166',
  onPet,
  className,
  style,
  ...schedule
}: NavbarPetCreatureProps) {
  const enabled = useEnabled(schedule)
  const k = size / 24
  const top = Math.round(size * 2.7) // canvas reach above the element
  const c = useRef({
    x: -1,
    to: 0,
    dir: 1,
    walking: false,
    wait: 1.2,
    phase: 0,
    gait: 0,
    hop: 0,
    hv: 0,
    hops: 0,
    land: 0,
    ant: 0,
    antV: 0,
    lx: 0,
    ly: 0,
    blink: 3,
    pet: 0,
    petting: false,
    emit: 0,
    sit: 0,
    quiet: 0,
    px: 0,
    py: 0,
    ox: -1e4,
    oy: -1e4,
    shake: 0,
    rise: 0,
    wasDown: false,
    mood,
    cheer,
    bits: [] as Bit[],
  }).current

  const bit = (kind: number, x: number, y: number, vx: number, vy: number) => {
    if (c.bits.length < MAX_BITS) c.bits.push({ x, y, vx, vy, age: 0, kind })
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const lo = SIDE + 14 * k
    const hi = w - SIDE - 14 * k
    if (hi <= lo) return false
    if (c.x < 0) c.x = c.to = lerp(lo, hi, 0.3)
    c.x = clamp(c.x, lo, hi)
    c.to = clamp(c.to, lo, hi)

    const px = pointer.x
    const py = pointer.y
    const sleepy = mood === 'sleepy'
    const bodyY = top - 11 * k - c.hop
    const dx = px - c.x
    const dy = py - bodyY
    // nearest point of the cursor's path since the last frame, so a fast stroke still counts
    const mx = c.ox < -1e3 ? 0 : px - c.ox
    const my = c.ox < -1e3 ? 0 : py - c.oy
    const back = clamp((dx * mx + dy * my) / (mx * mx + my * my || 1), 0, 1)
    const over = (pointer.inside || pointer.down) && Math.hypot(dx - mx * back, dy - my * back) < 15 * k
    c.ox = px
    c.oy = py
    const sees = Math.abs(dx) < 500 && Math.abs(dy) < 400

    /* the host app changed its mood, or cheered */
    if (c.mood !== mood) {
      c.mood = mood
      c.quiet = 0
      if (mood === 'happy') c.hops = 2
      if (mood === 'worried') c.shake = 0.7
    }
    if (c.cheer !== cheer) {
      c.cheer = cheer
      c.quiet = 0
      c.hops = 3
    }
    if (over && !c.petting) onPet?.()
    c.petting = over

    if (reduced) {
      // One still pose: sitting if sleepy, eyes on the cursor, a heart while petted.
      c.rise = 1
      c.hop = c.hops = c.shake = c.gait = 0
      c.sit = sleepy ? 1 : 0
      c.pet = over ? 1 : 0
      c.lx = sees ? clamp(dx / 50, -1, 1) : 0
      c.ly = sees ? clamp(dy / 50, -1, 1) : 0
      c.blink = 1
      c.bits.length = 0
      drawPet(ctx, c, k, top, t, mood, color, accent)
      if (over) drawBit(ctx, 0, c.x + 9 * k, top - 27 * k, 3.4 * k, 1, color, accent)
      return false
    }

    /* attention: any pointer activity keeps it awake */
    if (px !== c.px || py !== c.py || pointer.down) {
      c.quiet = 0
      c.px = px
      c.py = py
    } else c.quiet += dt
    const doze = sleepy || c.quiet > DOZE
    let air = c.hop > 0 || c.hv > 0

    c.rise = Math.min(1, c.rise + dt * 2.2)
    c.pet = clamp(c.pet + (over ? dt * 6 : -dt * 3), 0, 1)
    c.sit = clamp(c.sit + (doze && !air && !c.hops ? dt * 2.5 : -dt * 5), 0, 1)
    c.shake = Math.max(0, c.shake - dt)
    c.land = Math.max(0, c.land - dt * 5)

    /* hops: a click on it, or a cheer from the app */
    if (!air && ((pointer.down && !c.wasDown && over) || (c.hops > 0 && c.sit < 0.05))) {
      if (c.hops > 0 && !(pointer.down && over)) {
        c.hops--
        for (let i = 0; i < 2; i++) bit(1, c.x + rand(-8, 8) * k, bodyY - 8 * k, rand(-50, 50) * k, rand(-70, -30) * k)
      }
      c.hv = 200 * k
      air = true
    }
    c.wasDown = pointer.down
    if (air) {
      c.hv -= 900 * k * dt
      c.hop += c.hv * dt
      if (c.hop <= 0) {
        c.hop = c.hv = 0
        c.land = 1
        c.antV += 40 * c.dir
      }
    }

    /* walking: trot after a nearby cursor, otherwise wander and pause */
    let speed = 0
    if (!doze && c.sit < 0.05 && !over && !c.shake) {
      const follow = pointer.inside
      const tx = clamp(px, lo, hi)
      if (follow) {
        if (Math.abs(tx - c.x) > 22 * k) {
          c.to = tx - Math.sign(tx - c.x) * 13 * k // stop just short of the cursor
          c.walking = true
        }
      } else if (!c.walking) {
        c.wait -= dt
        if (c.wait <= 0) {
          c.wait = rand(1.5, 4.5)
          if (mood === 'happy' && !air && Math.random() < 0.5) c.hv = 150 * k
          else {
            c.to = rand(lo, hi)
            c.walking = true
          }
        }
      }
      if (c.walking) {
        const d = c.to - c.x
        const v = (follow ? 54 + Math.min(100, Math.abs(d) * 0.6) : mood === 'worried' ? 16 : mood === 'happy' ? 34 : 24) * k
        if (Math.abs(d) < 0.5) c.walking = false
        else {
          c.dir = d > 0 ? 1 : -1
          speed = v * c.dir
          c.x += c.dir * Math.min(Math.abs(d), v * dt)
          c.phase += dt * (follow ? 15 : 9)
        }
      }
    } else c.walking = false
    c.gait = lerp(c.gait, speed ? 1 : 0, Math.min(1, dt * 10))

    /* the antenna lags behind on a soft spring */
    c.antV += ((-speed * 0.1) / k - c.ant) * 120 * dt - c.antV * 9 * dt
    c.ant += c.antV * dt

    /* eyes */
    const ease = Math.min(1, dt * 8)
    c.lx = lerp(c.lx, sees ? clamp(dx / 50, -1, 1) : speed ? c.dir * 0.6 : 0, ease)
    c.ly = lerp(c.ly, sees ? clamp(dy / 50, -1, 1) : 0, ease)
    c.blink -= dt
    if (c.blink < 0) c.blink = rand(2.5, 6)

    /* hearts while petted, snooze marks for a while after falling asleep */
    c.emit -= dt
    if (over) {
      if (c.emit <= 0) {
        c.emit = 0.45
        bit(0, c.x + rand(-7, 7) * k, bodyY - 13 * k, rand(-6, 6), -24 * k)
      }
    } else if (c.sit > 0.9 && c.quiet < (sleepy ? 8 : DOZE + 5)) {
      if (c.emit <= 0) {
        c.emit = 1.4
        bit(2, c.x + 9 * k, bodyY - 9 * k, 5 * k, -9 * k)
      }
    } else c.emit = Math.min(c.emit, 0.15)

    drawPet(ctx, c, k, top, t, mood, color, accent)
    for (let i = c.bits.length - 1; i >= 0; i--) {
      const b = c.bits[i]
      b.age += dt
      const q = b.age / LIFE[b.kind]
      if (q >= 1) {
        c.bits[i] = c.bits[c.bits.length - 1]
        c.bits.pop()
        continue
      }
      b.x += b.vx * dt
      b.y += b.vy * dt
      const grow = Math.min(1, b.age / 0.15)
      drawBit(ctx, b.kind, b.x + (b.kind ? 0 : Math.sin(b.age * 5) * 2), b.y, (b.kind === 2 ? 2 + q * 1.5 : 3.4) * k * grow, 1 - q * q, color, accent)
    }

    // Fast asleep and nothing in the air: stop drawing until the pointer moves again.
    return !(doze && c.sit >= 1 && c.rise >= 1 && !c.bits.length && !c.pet && !c.shake && !c.hops && !air)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // A mood change or a cheer has to reach a sleeping loop.
  useEffect(() => wake(), [mood, cheer])

  return (
    <AnticHost canvasRef={ref} bleed={[top, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

interface Pose {
  x: number
  dir: number
  phase: number
  gait: number
  hop: number
  hops: number
  land: number
  ant: number
  lx: number
  ly: number
  blink: number
  pet: number
  sit: number
  shake: number
  rise: number
}

function drawPet(
  ctx: CanvasRenderingContext2D,
  c: Pose,
  k: number,
  ground: number,
  t: number,
  mood: string,
  color: string,
  accent: string,
) {
  const up = c.rise * c.rise * (3 - 2 * c.rise)
  const joy = c.pet > 0.3 || c.hops > 0 || c.hop > 0
  const shut = c.sit > 0.6 || c.blink < 0.12 || c.shake > 0.25
  const worried = mood === 'worried'
  const squash = c.land * 0.2 + c.sit * 0.12 + Math.sin(t * (c.sit > 0.5 ? 1.6 : 2.6)) * 0.03 + Math.sin(t * 11) * 0.05 * c.pet
  const rx = 11 * (1 + squash)
  const ry = 9.5 * (1 - squash)
  const cy = -2 - ry - Math.abs(Math.sin(c.phase)) * 1.2 * c.gait + c.sit * 1.5
  const head = cy - ry + 1

  ctx.save()
  // It climbs up from behind the edge when it first appears.
  ctx.beginPath()
  ctx.rect(c.x - 60 * k, 0, 120 * k, ground + 0.5)
  ctx.clip()
  ctx.translate(c.x + Math.sin(t * 45) * 1.5 * c.shake, ground + (1 - up) * 28 * k - c.hop)
  ctx.scale(k, k)
  ctx.lineCap = 'round'

  /* feet */
  ctx.fillStyle = color
  ctx.strokeStyle = LINE
  ctx.lineWidth = 1
  for (let i = 0; i < 2; i++) {
    const a = c.phase + i * Math.PI
    ctx.beginPath()
    ctx.ellipse((i ? 5 : -5) + Math.cos(a) * 2 * c.gait, -1.8 - Math.max(0, Math.sin(a)) * 2.5 * c.gait, 3.4, 2, 0, 0, TAU)
    ctx.fill()
    ctx.stroke()
  }

  /* antenna: a stalk with a bobble that droops when tired or worried */
  const droop = Math.max(c.sit, worried ? 1 : 0)
  const tipX = c.ant + Math.sin(t * 10) * 1.5 * c.pet + droop * 6 * c.dir
  const tipY = head - 9 + droop * 5
  ctx.beginPath()
  ctx.moveTo(0, head)
  ctx.quadraticCurveTo(0, head - 7, tipX, tipY)
  ctx.strokeStyle = color
  ctx.lineWidth = 1.6
  ctx.stroke()
  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.arc(tipX, tipY, 2.5, 0, TAU)
  ctx.fill()

  /* body, belly, cheeks */
  ctx.fillStyle = color
  ctx.strokeStyle = LINE
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.ellipse(0, cy, rx, ry, 0, 0, TAU)
  ctx.fill()
  ctx.stroke()
  const ex = c.lx * 2
  const ey = cy - 1.5 + c.ly * 1.2
  ctx.fillStyle = 'rgba(255,255,255,.22)'
  ctx.beginPath()
  ctx.ellipse(ex * 0.6, cy + 3.5, 6, 4.2, 0, 0, TAU)
  ctx.fill()
  ctx.fillStyle = `rgba(255,110,145,${0.35 + 0.45 * c.pet})`
  for (const sx of [-6.8, 6.8]) {
    ctx.beginPath()
    ctx.arc(sx + ex, ey + 3.6, 1.8, 0, TAU)
    ctx.fill()
  }

  /* face */
  ctx.strokeStyle = ctx.fillStyle = INK
  ctx.lineWidth = 1.3
  for (const sx of [-4, 4]) {
    ctx.beginPath()
    if (joy) {
      ctx.arc(sx + ex, ey + 1, 2, Math.PI, TAU) // happy arches
      ctx.stroke()
    } else if (shut) {
      ctx.arc(sx + ex, ey - 0.6, 2, 0.1 * Math.PI, 0.9 * Math.PI) // closed lids
      ctx.stroke()
    } else {
      ctx.ellipse(sx + ex, ey, worried ? 1.3 : 1.8, worried ? 1.3 : 2.4, 0, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(sx + ex - 0.6, ey - 0.9, 0.7, 0, TAU)
      ctx.fill()
      ctx.fillStyle = INK
    }
  }
  ctx.beginPath()
  if (joy) {
    ctx.arc(ex, ey + 3.4, 1.9, 0, Math.PI) // open smile
    ctx.fill()
  } else {
    if (worried) {
      ctx.moveTo(ex - 1.4, ey + 4.4)
      ctx.lineTo(ex + 1.4, ey + 4.4)
    } else ctx.arc(ex, ey + 3.2, 1.4, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.lineWidth = 1
    ctx.stroke()
  }
  ctx.restore()
}

/** A heart, a four-point sparkle or a snooze mark, centred on (x, y). */
function drawBit(ctx: CanvasRenderingContext2D, kind: number, x: number, y: number, r: number, alpha: number, color: string, accent: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha = alpha
  ctx.beginPath()
  if (kind === 2) {
    ctx.moveTo(-r, -r)
    ctx.lineTo(r, -r)
    ctx.lineTo(-r, r)
    ctx.lineTo(r, r)
    ctx.strokeStyle = color
    ctx.lineWidth = 1.4
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.stroke()
  } else {
    if (kind) {
      ctx.moveTo(0, -r)
      ctx.quadraticCurveTo(0, 0, r, 0)
      ctx.quadraticCurveTo(0, 0, 0, r)
      ctx.quadraticCurveTo(0, 0, -r, 0)
      ctx.quadraticCurveTo(0, 0, 0, -r)
    } else {
      ctx.moveTo(0, r * 0.9)
      ctx.bezierCurveTo(-r * 1.6, -r * 0.3, -r * 0.6, -r * 1.3, 0, -r * 0.4)
      ctx.bezierCurveTo(r * 0.6, -r * 1.3, r * 1.6, -r * 0.3, 0, r * 0.9)
    }
    ctx.fillStyle = kind ? accent : '#ff6b8b'
    ctx.fill()
  }
  ctx.restore()
}
