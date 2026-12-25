import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SkeletonBubbleWrapProps extends AnticProps {
  /** The data has arrived: the skeleton is replaced by `children` in the same render. */
  done?: boolean
  /** The real content, shown once `done` is true. */
  children?: ReactNode
  /** One entry per placeholder row: its width as a fraction of the container (0 to 1). Up to 8 rows. */
  lines?: readonly number[]
  /** Bubble diameter in px, which is also the row height. Default 18. */
  bubble?: number
  /** Space between rows in px. Default 5. */
  gap?: number
  /** Bubble colour. Default a translucent grey that reads on dark and light pages. */
  color?: string
  /** Colour of the glint on each bubble and of the pop burst. */
  shine?: string
  /** Seconds a popped bubble stays flat before it reinflates. Default 5. */
  reinflate?: number
  /** Accessible name. Default "Loading". */
  label?: string
  className?: string
  style?: CSSProperties
}

const LINES = [0.94, 1, 0.82, 0.55]
const MAX_ROWS = 8
const MAX_COLS = 40
const BLEED = 8 // canvas reach around the block, for the pop burst
const POP = 0.09 // seconds a bubble takes to go flat
const PUFF = 0.45 // seconds it takes to reinflate

/**
 * Skeleton rows made of bubble wrap. Click a bubble, or press and drag
 * across a row, and each one pops flat with a small burst, then slowly
 * reinflates. Everything becomes the real content the moment it arrives.
 */
export function SkeletonBubbleWrap({
  done = false,
  children,
  lines = LINES,
  bubble = 18,
  gap = 5,
  color = 'rgba(128,140,165,.34)',
  shine = 'rgba(255,255,255,.55)',
  reinflate = 5,
  label = 'Loading',
  className,
  style,
  ...schedule
}: SkeletonBubbleWrapProps) {
  const enabled = useEnabled(schedule)
  const rows = Math.min(lines.length, MAX_ROWS)
  const pitch = bubble + gap
  /** Seconds since each bubble was popped; negative while it is inflated. */
  const age = useRef(new Float32Array(MAX_ROWS * MAX_COLS).fill(-1)).current

  /** Where the pointer was on the previous frame, and whether it was pressed. */
  const was = useRef({ x: 0, y: 0, down: false }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const width = w - BLEED * 2
    const R = bubble / 2 - 1
    if (width < bubble || R < 2) return false
    // which bubble the pointer is on
    const row = Math.floor((pointer.y - BLEED) / pitch)
    const col = Math.floor((pointer.x - BLEED) / bubble)
    const over = row >= 0 && col >= 0 && col < MAX_COLS && (pointer.y - BLEED) % pitch <= bubble ? row * MAX_COLS + col : -1
    // a fast drag covers many bubbles between two frames: pop along its whole path
    if (enabled && pointer.down) {
      const x0 = was.down ? was.x : pointer.x
      const y0 = was.down ? was.y : pointer.y
      const n = Math.ceil(Math.hypot(pointer.x - x0, pointer.y - y0) / (bubble / 4)) || 1
      for (let q = 0; q <= n; q++) {
        const x = x0 + ((pointer.x - x0) * q) / n - BLEED
        const y = y0 + ((pointer.y - y0) * q) / n - BLEED
        const j = Math.floor(y / pitch)
        const i = Math.floor(x / bubble)
        if (j < 0 || j >= rows || i < 0 || i >= MAX_COLS || y - j * pitch > bubble) continue
        if (age[j * MAX_COLS + i] < 0) age[j * MAX_COLS + i] = 0 // pop!
      }
    }
    was.x = pointer.x
    was.y = pointer.y
    was.down = pointer.down
    ctx.lineCap = 'round'

    for (let j = 0; j < rows; j++) {
      const count = Math.min(MAX_COLS, Math.floor((width * clamp(lines[j], 0, 1)) / bubble))
      const cy = BLEED + j * pitch + bubble / 2
      for (let i = 0; i < count; i++) {
        const id = j * MAX_COLS + i
        const cx = BLEED + i * bubble + bubble / 2
        const hover = enabled && id === over
        let a = age[id]
        if (a >= 0) a += reduced ? 0 : dt
        if (a > reinflate + PUFF) a = -1
        age[id] = a

        // flat: 0 inflated, 1 popped
        const back = (a - reinflate) / PUFF
        const flat = a < 0 ? 0 : reduced ? 1 : a < POP ? a / POP : back > 0 ? 1 - back : 1
        // a little overshoot as it fills with air again
        const swell = back > 0 && a >= 0 ? Math.sin(back * Math.PI) * 0.1 : 0
        const size = R * (1 - flat * 0.1 + swell + (hover && !flat ? 0.07 : 0))

        ctx.globalAlpha = 1 - flat * 0.5
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(cx, cy, size, 0, TAU)
        ctx.fill()
        ctx.strokeStyle = shine
        if (flat < 1) {
          // glint, with a slow sheen that travels across the sheet
          const sheen = reduced ? 0.3 : Math.pow(0.5 + 0.5 * Math.sin(t * 2.2 - (cx + cy) * 0.016), 6)
          ctx.globalAlpha = (1 - flat) * (0.4 + sheen * 0.6 + (hover ? 0.3 : 0)) * 0.8
          ctx.lineWidth = size * 0.22
          ctx.beginPath()
          ctx.arc(cx, cy, size * 0.58, Math.PI * 1.05, Math.PI * 1.5)
          ctx.stroke()
        }
        if (flat > 0) {
          // crumpled plastic: a rim and two creases
          ctx.globalAlpha = flat * 0.3
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.arc(cx, cy, size - 0.5, 0, TAU)
          ctx.moveTo(cx - size * 0.5, cy - size * 0.15)
          ctx.quadraticCurveTo(cx - size * 0.1, cy - size * 0.5, cx + size * 0.35, cy - size * 0.2)
          ctx.moveTo(cx - size * 0.3, cy + size * 0.4)
          ctx.quadraticCurveTo(cx + size * 0.1, cy + size * 0.05, cx + size * 0.5, cy + size * 0.3)
          ctx.stroke()
        }
        if (a >= 0 && a < 0.22 && !reduced) {
          // the burst
          const k = a / 0.22
          ctx.globalAlpha = 1 - k
          ctx.lineWidth = 1.5
          ctx.beginPath()
          for (let q = 0; q < 6; q++) {
            const dir = q * (TAU / 6) + id
            const r0 = R * (0.9 + k * 0.5)
            const r1 = r0 + R * 0.4 * (1 - k)
            ctx.moveTo(cx + Math.cos(dir) * r0, cy + Math.sin(dir) * r0)
            ctx.lineTo(cx + Math.cos(dir) * r1, cy + Math.sin(dir) * r1)
          }
          ctx.stroke()
        }
      }
    }
    ctx.globalAlpha = 1
    return !reduced
  }

  // The loop runs whenever we are waiting; `enabled` only switches the toy on.
  const { ref } = useAnticCanvas(draw, !done)
  // The next wait starts with a fresh sheet.
  useEffect(() => {
    age.fill(-1)
    was.down = false
  }, [done])

  if (done) return <>{children}</>

  return (
    <div role="status" aria-busy="true" aria-label={label} className={className} style={style}>
      <AnticHost canvasRef={ref} bleed={BLEED}>
        <div
          style={{
            height: rows * pitch - gap,
            cursor: enabled ? 'pointer' : undefined,
            touchAction: 'pan-y', // a finger can pop along a row; the page still scrolls
            userSelect: 'none',
            WebkitUserSelect: 'none',
            WebkitTapHighlightColor: 'transparent',
          }}
        />
      </AnticHost>
    </div>
  )
}
