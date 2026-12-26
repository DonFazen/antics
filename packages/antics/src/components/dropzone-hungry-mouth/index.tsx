import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface DropzoneHungryMouthProps extends AnticProps {
  /** Real upload progress, 0 to 1. Leave out while nothing is uploading. */
  value?: number
  /** Called with the files that were dropped or picked. */
  onFiles?: (files: File[]) => void
  /** Called on every drop, for things that are not files, such as an item dragged from your own page. */
  onDrop?: (e: DragEvent) => void
  /** Text under the mouth. */
  children?: ReactNode
  /** Height in px. Default 250. */
  height?: number
  /** Colour of the face. */
  color?: string
  /** Colour of the tongue and cheeks. */
  tongueColor?: string
  /** How many upper teeth, 0 to 10. Default 6. */
  teeth?: number
  /** File types for the picker. */
  accept?: string
  /** Allow several files at once. */
  multiple?: boolean
  /** Accessible name of the file input and the progressbar. */
  label?: string
  className?: string
  style?: CSSProperties
}

const PAD = 14
const { sin, min, max, hypot, abs, PI } = Math

/**
 * A dropzone with a face. The mouth opens for dragged files and chews for as
 * long as the real upload takes. Underneath is an ordinary file input.
 */
export function DropzoneHungryMouth({
  value,
  onFiles,
  onDrop,
  children,
  height = 250,
  color = '#8b6cff',
  tongueColor = '#ff6f91',
  teeth = 6,
  accept,
  multiple = false,
  label = 'Upload a file',
  className,
  style,
  ...schedule
}: DropzoneHungryMouthProps) {
  const enabled = useEnabled(schedule)
  const [over, setOver] = useState(false)
  const eating = value !== undefined && value < 1
  const s = useRef({
    open: 0, // how far the mouth is open, and its speed
    dopen: 0,
    lx: 0, // where the eyes look, -1 to 1
    ly: 0,
    tickle: 0,
    chew: 0,
    rate: 1,
    last: 0,
    was: false,
    gulp: 9, // seconds since the last swallow
    blink: 3,
    drag: null as [number, number] | null,
    /** A sheet of paper flying into the mouth: from x, y, and how far along it is. */
    snack: null as [number, number, number] | null,
    crumbs: [] as number[][],
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const W = w - PAD * 2
    const H = h - PAD * 2
    const u = min(W / 300, H / 250) // everything is sized from this
    const cx = w / 2
    const eyeY = PAD + H * 0.25
    const mouthY = PAD + H * 0.56

    /* what it is up to */
    if (eating) {
      const v = value ?? 0
      if (dt && v > s.last) s.rate += (clamp(((v - s.last) / dt) * 9, 0.6, 2) - s.rate) * 0.05
      s.last = v
      s.gulp = 9
    } else if (s.was) {
      s.gulp = 0
      s.last = 0
    }
    s.was = eating
    s.gulp = min(9, s.gulp + dt)
    const gulping = s.gulp < 1.5
    const inside = pointer.inside && !s.drag
    const rub = inside && enabled ? hypot(pointer.vx, pointer.vy) : 0
    s.tickle = clamp(s.tickle + (rub > 250 ? dt * 2.6 : -dt * 1.1), 0, 1)
    const laugh = eating || s.drag ? 0 : clamp(s.tickle * 1.8 - 0.35, 0, 1)

    /* mouth */
    let want = 0.1
    if (s.drag) want = clamp(1.25 - hypot(s.drag[0] - cx, s.drag[1] - mouthY) / (W * 0.9), 0.55, 1)
    else if (s.snack) want = 1
    else if (eating) {
      const before = s.chew
      s.chew += dt * 11 * s.rate
      want = reduced ? 0.12 : 0.3 + 0.3 * sin(s.chew)
      if (!reduced && Math.floor(before / TAU) !== Math.floor(s.chew / TAU)) {
        for (let i = 0; i < 4 && s.crumbs.length < 36; i++) s.crumbs.push([cx + rand(-40, 40) * u, mouthY + 6 * u, rand(-90, 90), -rand(60, 190), rand(1.5, 3.8) * u, 1])
      }
    } else if (gulping) want = s.gulp < 0.45 ? 0 : s.gulp > 0.75 && s.gulp < 1.15 ? 0.42 : 0.05
    else if (laugh) want = 0.55 * laugh + (reduced ? 0 : 0.16 * laugh * sin(t * 24))
    else if (inside) want = 0.2
    if (gulping && s.gulp - dt < 0.78 && s.gulp >= 0.78 && !reduced) {
      // burp
      for (let i = 0; i < 12; i++) s.crumbs.push([cx + rand(-16, 16) * u, mouthY, rand(-80, 80), -rand(40, 130), rand(7, 14) * u, 2])
    }
    if (reduced) s.open = want
    else {
      for (let k = 0; k < 3; k++) {
        s.dopen += ((want - s.open) * 520 - s.dopen * 26) * (dt / 3)
        s.open = clamp(s.open + s.dopen * (dt / 3), 0, 1.15)
      }
    }

    /* eyes */
    const look = s.drag ?? (inside ? [pointer.x, pointer.y] : null)
    const k = min(1, reduced ? 1 : dt * 14)
    const lx = look ? clamp((look[0] - cx) / (W * 0.4), -1, 1) : 0
    const ly = eating || s.snack ? 0.8 : look ? clamp((look[1] - eyeY) / (H * 0.5), -1, 1) : 0
    s.lx += (lx - s.lx) * k
    s.ly += (ly - s.ly) * k
    s.blink -= dt
    if (s.blink < -0.13) s.blink = rand(2, 5)

    /* face */
    const shake = reduced ? 0 : sin(t * 42) * 3.2 * laugh * u
    const bob = reduced ? 0 : (eating ? sin(s.chew) * 3 : gulping ? sin(clamp(s.gulp / 0.5, 0, 1) * PI) * -9 : 0) * u
    const swell = s.open * 5 * u
    ctx.clearRect(0, 0, w, h)
    ctx.save()
    ctx.translate(shake, bob)
    ctx.beginPath()
    ctx.roundRect(PAD - swell * 0.4, PAD - swell, W + swell * 0.8, H + swell * 1.4, 34 * u)
    ctx.fillStyle = color
    ctx.fill()
    const g = ctx.createLinearGradient(0, PAD, 0, PAD + H)
    g.addColorStop(0, 'rgba(255,255,255,.3)')
    g.addColorStop(0.35, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(15,5,60,.42)')
    ctx.fillStyle = g
    ctx.fill()
    /* freckles */
    ctx.fillStyle = 'rgba(20,5,70,.14)'
    for (const [x, y, r] of [[-0.4, -0.36, 9], [-0.33, -0.43, 5], [0.41, -0.3, 11], [0.35, -0.41, 6], [0.44, 0.08, 6], [-0.44, 0.1, 8]]) {
      ctx.beginPath()
      ctx.arc(cx + x * W, PAD + H / 2 + y * H, r * u, 0, TAU)
      ctx.fill()
    }
    /* cheeks, full while eating */
    ctx.fillStyle = tongueColor
    ctx.globalAlpha = 0.35 + 0.3 * laugh
    const puff = eating && !s.snack ? 1.25 + 0.2 * sin(s.chew + 1) : 1
    for (const d of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(cx + d * 104 * u, mouthY - 14 * u, 19 * u * puff, 13 * u * puff, 0, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    for (const d of [-1, 1]) {
      const ex = cx + d * 42 * u
      const R = 27 * u
      if (laugh > 0.4 || (gulping && s.gulp < 0.5)) {
        // screwed shut
        ctx.strokeStyle = '#1d1440'
        ctx.lineWidth = 6 * u
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.arc(ex, eyeY + 12 * u, 19 * u, PI * 1.15, PI * 1.85)
        ctx.stroke()
        continue
      }
      const lid = s.blink < 0 && !reduced ? 0.08 : 1
      ctx.save()
      ctx.translate(ex, eyeY)
      ctx.scale(1, lid)
      ctx.beginPath()
      ctx.arc(0, 0, R, 0, TAU)
      ctx.fillStyle = '#fff'
      ctx.fill()
      ctx.strokeStyle = 'rgba(20,5,70,.25)'
      ctx.lineWidth = 2
      ctx.stroke()
      const big = (s.drag ? 15.5 : 12.5) * u
      const x = s.lx * 11 * u
      const y = s.ly * 10 * u
      ctx.fillStyle = '#1d1440'
      ctx.beginPath()
      ctx.arc(x, y, big, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(x - big * 0.35, y - big * 0.4, big * 0.32, 0, TAU)
      ctx.arc(x + big * 0.35, y + big * 0.35, big * 0.15, 0, TAU)
      ctx.fill()
      ctx.restore()
    }

    /* mouth: a smile that opens into a cave */
    const o = clamp(s.open, 0, 1.1)
    const mw = (66 + 26 * o + 14 * laugh) * u
    const up = (6 + 26 * o - 10 * laugh) * u
    const dn = (12 + 62 * o) * u
    const lips = () => {
      ctx.beginPath()
      ctx.moveTo(cx - mw, mouthY - 7 * u)
      ctx.bezierCurveTo(cx - mw * 0.55, mouthY - up + 5 * u, cx + mw * 0.55, mouthY - up + 5 * u, cx + mw, mouthY - 7 * u)
      ctx.bezierCurveTo(cx + mw * 0.95, mouthY + dn * 1.25, cx - mw * 0.95, mouthY + dn * 1.25, cx - mw, mouthY - 7 * u)
      ctx.closePath()
    }
    ctx.lineJoin = ctx.lineCap = 'round'
    lips()
    ctx.fillStyle = '#2a0f3a'
    ctx.fill()
    ctx.save()
    lips()
    ctx.clip()
    const throat = ctx.createRadialGradient(cx, mouthY + dn * 0.4, 0, cx, mouthY + dn * 0.4, mw)
    throat.addColorStop(0, 'rgba(0,0,0,.75)')
    throat.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = throat
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = tongueColor
    ctx.beginPath()
    ctx.ellipse(cx, mouthY + dn * 1.05, mw * 0.62, dn * 0.46, 0, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = 'rgba(90,0,40,.35)'
    ctx.lineWidth = 3 * u
    ctx.beginPath()
    ctx.moveTo(cx, mouthY + dn * 0.72)
    ctx.lineTo(cx, mouthY + dn)
    ctx.stroke()
    /* the snack goes down the throat, behind the teeth */
    if (s.snack && s.snack[2] > 0.55) paper(ctx, cx, mouthY, s.snack, u)
    const n = clamp(Math.round(teeth), 0, 10)
    const tw = (mw * 1.5) / max(1, n)
    ctx.fillStyle = '#fff'
    for (let i = 0; i < n; i++) {
      const x = cx - mw * 0.75 + i * tw
      const edge = ((x + tw / 2 - cx) / mw) ** 2
      const y = mouthY + (2 * u - 0.75 * up) * (1 - edge) - 7 * u * edge
      ctx.beginPath()
      ctx.roundRect(x + 1, y - 10 * u, tw - 2, (24 + (i % 2) * 5 + 9 * o) * u, 5 * u)
      ctx.fill()
    }
    ctx.restore()
    lips()
    ctx.strokeStyle = 'rgba(25,5,70,.55)'
    ctx.lineWidth = 6 * u
    ctx.stroke()

    if (s.snack) {
      s.snack[2] += reduced ? 1 : dt / 0.42
      if (s.snack[2] <= 0.55) paper(ctx, cx, mouthY, s.snack, u)
      if (s.snack[2] >= 1) s.snack = null
    }

    /* the lump going down */
    if (gulping && s.gulp < 0.6 && !reduced) {
      const p = s.gulp / 0.6
      ctx.fillStyle = 'rgba(255,255,255,.22)'
      ctx.beginPath()
      ctx.ellipse(cx, mouthY + (26 + p * 70) * u, 30 * u * sin(p * PI), 15 * u * sin(p * PI), 0, 0, TAU)
      ctx.fill()
    }
    ctx.restore()

    s.crumbs = s.crumbs.filter((c) => {
      const gas = c[5] > 1
      c[3] += (gas ? -60 : 620) * dt
      c[0] += c[2] * dt
      c[1] += c[3] * dt
      if (gas) {
        c[5] -= dt * 1.1
        c[2] *= 1 - dt * 2
      }
      if (c[1] > h || c[5] === 0 || (gas && c[5] <= 1)) return false
      ctx.globalAlpha = gas ? (c[5] - 1) * 0.75 : 1
      ctx.fillStyle = gas ? '#d8ffb0' : i2(c[4])
      ctx.beginPath()
      if (gas) ctx.arc(c[0], c[1], c[4] * (2.4 - c[5]) + 2, 0, TAU)
      else ctx.rect(c[0], c[1], c[4] * 1.5, c[4] * 1.5)
      ctx.fill()
      return true
    })
    ctx.globalAlpha = 1
    // it blinks now and then while the pointer is near; otherwise it is left in peace
    return !reduced && (eating || gulping || inside || !!s.drag || !!s.snack || s.tickle > 0 || s.crumbs.length > 0 || abs(want - s.open) > 0.01 || abs(s.dopen) > 0.05 || s.blink < 0 || abs(s.lx - lx) + abs(s.ly - ly) > 0.02)
  }
  const { ref, wake } = useAnticCanvas(draw, true)
  useEffect(() => {
    if (!enabled) s.drag = null
  }, [enabled])

  const feed = (files: FileList | null, x?: number, y?: number) => {
    s.snack = [x ?? ref.current!.clientWidth / 2, y ?? 0, 0]
    wake()
    const list = Array.from(files ?? [])
    if (list.length) onFiles?.(multiple ? list : list.slice(0, 1))
  }
  const at = (e: DragEvent): [number, number] => {
    const r = ref.current!.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }

  return (
    <AnticHost canvasRef={ref} bleed={PAD} className={className} style={{ height, ...style }}>
      <label
        style={{ position: 'absolute', inset: 0, zIndex: 2, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', cursor: 'pointer', borderRadius: 30 }}
        onDragOver={(e) => {
          e.preventDefault()
          s.drag = enabled ? at(e) : null
          if (!over) setOver(true)
          wake()
        }}
        onDragLeave={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node)) return
          s.drag = null
          setOver(false)
          wake()
        }}
        onDrop={(e) => {
          e.preventDefault()
          s.drag = null
          setOver(false)
          feed(e.dataTransfer.files, ...at(e))
          onDrop?.(e)
        }}
      >
        <input
          type="file"
          aria-label={label}
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            feed(e.target.files)
            e.target.value = ''
          }}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
          onFocus={(e) => e.target.matches(':focus-visible') && (e.target.parentElement!.style.outline = '3px solid #fff')}
          onBlur={(e) => (e.target.parentElement!.style.outline = '')}
        />
        <span style={{ position: 'relative', padding: '0 24px 14px', color: '#fff', fontSize: 14, fontWeight: 600, textAlign: 'center', pointerEvents: 'none', textShadow: '0 1px 3px #0008' }}>{children}</span>
      </label>
      {eating && (
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(clamp(value, 0, 1) * 100)}
          style={{ position: 'absolute', left: 30, right: 30, bottom: 5, height: 5, borderRadius: 3, background: '#0005', zIndex: 2, overflow: 'hidden' }}
        >
          <div style={{ width: `${clamp(value, 0, 1) * 100}%`, height: '100%', background: '#fff' }} />
        </div>
      )}
    </AnticHost>
  )
}

const i2 = (r: number) => (r > 3 ? '#fff' : '#e4e8f5')

/** The dropped file: a sheet that tumbles from where it was let go into the mouth, shrinking. */
function paper(ctx: CanvasRenderingContext2D, cx: number, cy: number, [x, y, p]: [number, number, number], u: number) {
  const k = p * p * (3 - 2 * p)
  ctx.save()
  ctx.translate(x + (cx - x) * k, y + (cy + 16 * u - y) * k - sin(p * PI) * 26 * u)
  ctx.rotate(k * 2.4)
  const z = u * (1.1 - 0.7 * k)
  ctx.scale(z, z)
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.moveTo(-20, -26)
  ctx.lineTo(10, -26)
  ctx.lineTo(20, -16)
  ctx.lineTo(20, 26)
  ctx.lineTo(-20, 26)
  ctx.fill()
  ctx.fillStyle = '#b9c3dc'
  for (let i = 0; i < 4; i++) ctx.fillRect(-13, -12 + i * 9, i === 3 ? 14 : 26, 4)
  ctx.restore()
}
