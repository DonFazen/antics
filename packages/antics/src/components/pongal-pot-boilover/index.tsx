import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PongalPotBoiloverProps extends AnticProps {
  /** The element the pot sits on, such as a progress bar or the card around it. */
  children: ReactNode
  /** Progress from 0 to 1. The milk rises with it and boils over at 1. */
  progress: number
  /** Where along the top edge the pot sits, 0 (left) to 1 (right). Default 0.5. */
  at?: number
  /** Clay colour of the pot. */
  clayColor?: string
  /** Colour of the milk and froth. */
  milkColor?: string
  /** Let froth drip a little way down the front of the element. Default true. */
  drips?: boolean
  /** Called once each time the pot starts to boil over. */
  onBoilOver?: () => void
  className?: string
  style?: CSSProperties
}

interface Steam {
  x: number
  y: number
  life: number
  phase: number
}

const TOP = 120 // canvas reach above the element
const PH = 40 // pot height
const MAX_STEAM = 12
// froth running down the pot: [x at the rim, share of the full run]
const STREAKS = [-10, 1, 2, 0.7, 11, 0.9]
// drips down the element's face: [x from the pot, length]
const DRIPS = [-55, 7, -37, 18, -29, 8, -8, 21, 15, 10, 24, 17, 51, 13]

/**
 * A decorated clay pot on the top edge of whatever you wrap. Its milk rises
 * with `progress` and boils over at 100%, froth running down the pot and along
 * the edge. Circle the cursor over the pot to stir it and calm the froth.
 */
export function PongalPotBoilover({
  children,
  progress,
  at = 0.5,
  clayColor = '#b9582f',
  milkColor = '#fffaf0',
  drips = true,
  onBoilOver,
  className,
  style,
  ...schedule
}: PongalPotBoiloverProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    level: 0,
    spill: 0,
    stir: 0,
    spin: 0,
    angle: NaN, // last pointer angle around the pot mouth
    emit: 0,
    boiled: false,
    steam: [] as Steam[],
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w <= 0) return false
    const x0 = clamp(w * at, Math.min(32, w / 2), Math.max(w - 32, w / 2))
    const p = clamp(progress || 0, 0, 1)
    ctx.clearRect(0, 0, w, h)

    if (reduced) {
      s.level = p
      s.stir = 0
      s.spill = p >= 1 ? 1 : 0
    } else {
      s.level += (p - s.level) * Math.min(1, dt * 4)
      if (Math.abs(p - s.level) < 0.002) s.level = p
      // circling the cursor over the mouth stirs the pot
      const mx = pointer.x - x0
      const my = pointer.y - (TOP - PH)
      if (mx * mx + my * my < 2300) {
        const a = Math.atan2(my, mx)
        if (s.angle === s.angle) {
          let d = a - s.angle
          d -= Math.round(d / TAU) * TAU
          if (Math.abs(d) < 1) {
            s.stir = Math.min(1, s.stir + Math.abs(d) * 0.3)
            s.spin += d
          }
        }
        s.angle = a
      } else s.angle = NaN
      s.stir = Math.max(0, s.stir - dt * 0.7)
    }
    const lv = s.level
    const boil = lv > 0.985
    if (!reduced) s.spill = clamp(s.spill + dt * (s.stir >= 0.25 ? -0.7 : boil ? 0.5 : -0.5), 0, 1)
    if (boil && !s.boiled) onBoilOver?.()
    s.boiled = boil
    const spill = s.spill
    const calm = 1 - s.stir
    // the froth dome over the mouth
    const dome = clamp((lv - 0.7) / 0.3, 0, 1) * 9 * (1 - s.stir * 0.8) + (boil && !reduced ? calm * (1.5 + 1.5 * Math.sin(t * 7)) : 0)

    ctx.lineCap = 'round'
    ctx.strokeStyle = ctx.fillStyle = milkColor

    /* froth along the edge, and drips down the face of the element */
    const pool = clamp((spill - 0.35) / 0.3, 0, 1) * 70
    if (pool > 0) {
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.moveTo(Math.max(5, x0 - pool), TOP - 1.5)
      ctx.lineTo(Math.min(w - 5, x0 + pool), TOP - 1.5)
      ctx.stroke()
      // uneven bubbles along it, thinning out towards the ends
      ctx.beginPath()
      for (let j = -11; j <= 11; j++) {
        const x = x0 + j * 6
        if (Math.abs(j) * 6 > pool || x < 6 || x > w - 6) continue
        const r = (2.6 + 1.5 * Math.sin(j * 2.3)) * (1 - Math.abs(j) / 18)
        ctx.moveTo(x + r, TOP - 3)
        ctx.arc(x, TOP - 3, r, 0, TAU)
      }
      ctx.fill()
      const run = clamp((spill - 0.55) / 0.45, 0, 1)
      if (drips && run > 0) {
        for (let i = 0; i < DRIPS.length; i += 2) {
          const x = x0 + DRIPS[i]
          if (Math.abs(DRIPS[i]) > pool || x < 6 || x > w - 6) continue
          const y = TOP + DRIPS[i + 1] * run
          const thick = 3 + DRIPS[i + 1] * 0.1 // long drips are fat, short ones thin
          ctx.lineWidth = thick
          ctx.beginPath()
          ctx.moveTo(x, TOP)
          ctx.lineTo(x, y)
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(x, y, thick * 0.68, 0, TAU)
          ctx.fill()
        }
      }
    }

    ctx.save()
    ctx.translate(x0, TOP)

    /* the pot */
    ctx.fillStyle = clayColor
    ctx.beginPath()
    ctx.moveTo(-14, -PH)
    ctx.lineTo(-12, -35)
    ctx.bezierCurveTo(-30, -30, -28, -2, -10, 0)
    ctx.lineTo(10, 0)
    ctx.bezierCurveTo(28, -2, 30, -30, 12, -35)
    ctx.lineTo(14, -PH)
    ctx.fill()
    ctx.fillStyle = 'rgba(0,0,0,.17)' // shade on the far side so it reads as round
    ctx.beginPath()
    ctx.moveTo(12, -35)
    ctx.bezierCurveTo(30, -30, 28, -2, 10, 0)
    ctx.bezierCurveTo(19, -7, 20, -26, 12, -35)
    ctx.fill()
    // painted band: a zigzag over a row of dots
    ctx.fillStyle = ctx.strokeStyle = 'rgba(255,244,220,.9)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    for (let j = -4; j <= 4; j++) ctx.lineTo(Math.sin(j * 0.3) * 21, -26 + (j % 2 ? 3 : 0) + Math.cos(j * 0.3) * 1.5)
    ctx.stroke()
    for (let j = -3; j <= 3; j++) {
      ctx.beginPath()
      ctx.arc(Math.sin(j * 0.42) * 23.5, -19 + Math.cos(j * 0.42) * 2.5, 1.5, 0, TAU)
      ctx.fill()
    }
    // turmeric leaves tied round the neck with a yellow thread
    ctx.fillStyle = '#5d9c4a'
    ctx.beginPath()
    ctx.ellipse(-19, -42, 9, 2.8, 0.8, 0, TAU)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(-21, -36, 8, 2.6, 0.2, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = '#f4c430'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(-12, -35)
    ctx.lineTo(12, -35)
    ctx.stroke()

    /* mouth, and the milk inside it */
    ctx.fillStyle = clayColor
    ctx.strokeStyle = 'rgba(255,225,190,.55)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.ellipse(0, -PH, 15, 4.2, 0, 0, TAU)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#2a140c'
    ctx.beginPath()
    ctx.ellipse(0, -PH, 12.5, 3.1, 0, 0, TAU)
    ctx.fill()
    const m = 0.45 + 0.55 * clamp(lv / 0.7, 0, 1)
    ctx.fillStyle = ctx.strokeStyle = milkColor
    if (lv > 0.03) {
      ctx.beginPath()
      ctx.ellipse(0, -PH + (1 - m) * 3, 12.5 * m, 3.1 * m, 0, 0, TAU)
      ctx.fill()
    }
    if (dome > 0.3) {
      ctx.beginPath()
      ctx.ellipse(0, -PH, 13, dome + 2, 0, Math.PI, TAU)
      ctx.ellipse(0, -PH, 13, 3.4, 0, 0, Math.PI)
      ctx.fill()
      if (dome > 3) {
        // bubbles heaving on top
        ctx.beginPath()
        for (let j = -1; j <= 1; j++) {
          const r = dome * 0.42 + (boil && !reduced ? Math.sin(t * 6 + j * 2.1) * 0.9 : 0)
          const y = -PH - dome * 0.8 + Math.abs(j) * 1.5
          ctx.moveTo(j * 6.5 + r, y)
          ctx.arc(j * 6.5, y, r, 0, TAU)
        }
        ctx.fill()
      }
    }
    if (spill > 0) {
      // froth over the lip, then running down the belly
      ctx.globalAlpha = Math.min(1, spill * 4)
      ctx.beginPath()
      ctx.ellipse(0, -PH + 1.5, 15.5, 4.6, 0, 0, TAU)
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.lineWidth = 4
      const run = Math.min(1, spill * 2.5) * (PH - 4)
      ctx.beginPath()
      for (let i = 0; i < STREAKS.length; i += 2) {
        const x = STREAKS[i]
        const len = run * STREAKS[i + 1]
        ctx.moveTo(x, -PH + 2)
        ctx.quadraticCurveTo(x * 2.1, -PH + 2 + len * 0.5, x * 1.45, -PH + 2 + len)
      }
      ctx.stroke()
    }
    if (s.stir > 0.02 && lv > 0.03) {
      // the swirl left by the stirring
      ctx.globalAlpha = s.stir * 0.85
      ctx.strokeStyle = '#b89462'
      ctx.lineWidth = 1.5
      ctx.translate(0, -PH - dome * 0.4)
      ctx.scale(1, 0.26)
      ctx.beginPath()
      ctx.arc(0, 0, 8.5 * m, s.spin, s.spin + 4.2)
      ctx.moveTo(4 * m * Math.cos(s.spin + 2.5), 4 * m * Math.sin(s.spin + 2.5))
      ctx.arc(0, 0, 4 * m, s.spin + 2.5, s.spin + 5.5)
      ctx.stroke()
    }
    ctx.restore()
    if (reduced) return false

    /* steam */
    s.emit += dt * (Math.max(0, lv - 0.5) * 5 + s.stir * 5)
    if (s.emit > 1) {
      s.emit = 0
      if (s.steam.length < MAX_STEAM) s.steam.push({ x: x0 + rand(-9, 9), y: TOP - PH - dome - 2, life: 1, phase: rand(0, TAU) })
    }
    ctx.fillStyle = '#fff'
    for (let i = s.steam.length - 1; i >= 0; i--) {
      const v = s.steam[i]
      v.life -= dt * 0.6
      if (v.life <= 0) {
        s.steam[i] = s.steam[s.steam.length - 1]
        s.steam.pop()
        continue
      }
      v.y -= 26 * dt
      v.x += Math.sin(t * 2 + v.phase) * 9 * dt
      ctx.globalAlpha = Math.min(v.life, (1 - v.life) * 4) * 0.2
      ctx.beginPath()
      ctx.arc(v.x, v.y, 4 + (1 - v.life) * 8, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    return lv !== p || lv > 0.5 || s.stir > 0 || spill > 0 || s.steam.length > 0
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // a new value has to restart a sleeping loop
  useEffect(wake, [progress])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, 0, 0, 0]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
