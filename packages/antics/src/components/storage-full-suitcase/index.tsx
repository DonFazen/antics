import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SuitcaseItem {
  id: string
  name: string
  /** Size in any unit. The stack is drawn to scale. */
  size: number
  /** Shown on the item. Defaults to the size and `unit`. */
  label?: string
}

export interface StorageFullSuitcaseProps extends AnticProps {
  /** The biggest things in storage, drawn as folded clothes. */
  items?: SuitcaseItem[]
  /** How much fits before the lid can close, in the same unit. Default 10. */
  limit?: number
  /** Unit after each size. Default `"GB"`. */
  unit?: string
  /** Called with the ids lying outside the case. Nothing is deleted by the component. */
  onChange?: (out: string[]) => void
  /** Called when the latches snap shut. */
  onClose?: () => void
  /** Suitcase colour. Default `"#c8553d"`. */
  color?: string
  /** Colours of the clothes. */
  itemColors?: string[]
  /** Metal colour of the latches and corners. Default `"#e9c46a"`. */
  metalColor?: string
  className?: string
  style?: CSSProperties
}

const ITEMS: SuitcaseItem[] = [
  { id: 'a', name: 'Holiday videos', size: 5 },
  { id: 'b', name: 'Old backups', size: 4 },
  { id: 'c', name: 'Photos', size: 3 },
  { id: 'd', name: 'Music', size: 2 },
]
const COLORS = ['#4aa8d8', '#f2b84b', '#7fc29b', '#e88fb0', '#a78bda']
const BODY = 76 // inside height of the case
const LID = 38
const FEET = 10
const UP = 170 // room above the rim
const B = 20

/**
 * A suitcase that will not close. Push the lid down and it springs back up;
 * pull clothes out until everything fits, then squash the lid and the latches
 * snap shut. Clothes on the floor go back in with a click.
 */
export function StorageFullSuitcase({
  items = ITEMS,
  limit = 10,
  unit = 'GB',
  onChange,
  onClose,
  color = '#c8553d',
  itemColors = COLORS,
  metalColor = '#e9c46a',
  className,
  style,
  ...schedule
}: StorageFullSuitcaseProps) {
  const enabled = useEnabled(schedule)
  const [out, setOut] = useState<string[]>([])
  const [shut, setShut] = useState(false)
  const lid = useRef<HTMLButtonElement | null>(null)
  const pile = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    y: 0, // height of the lid above the rim
    v: 0,
    held: false,
    grab: 0,
    hop: 0,
    vh: 0,
    bits: [] as number[][],
    drag: '',
    dx: 0,
    dy: 0,
    done: false, // the press that shut it must not open it again
    px: 0,
    py: 0,
    press: false,
  }).current

  const kept = items.filter((i) => !out.includes(i.id))
  const total = kept.reduce((n, i) => n + i.size, 0)
  const all = Math.max(1, items.reduce((n, i) => n + i.size, 0))
  // to scale, but the full stack always fits the room above the case
  const px = (BODY + UP - LID - 34) / Math.max(all, limit)
  const stack = total * px
  const fits = total <= limit
  const rest = Math.max(10, stack - BODY + 8)

  const move = (next: string[]) => {
    setOut(next)
    onChange?.(next)
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const rim = UP + B
    let target = shut ? 0 : rest
    if (s.held && !shut) {
      // the clothes push back harder the further you squash them
      const want = rim - pointer.y - s.grab
      target = Math.max(fits ? 0 : rest * 0.42, Math.min(rest + 10, want))
    } else if (s.press && !shut) target = fits ? 0 : rest * 0.42
    const stiff = s.held || s.press ? 900 : 420
    if (reduced) {
      s.y = target
      s.v = 0
    } else for (let i = 0; i < 3; i++) {
      s.v += ((target - s.y) * stiff - s.v * (s.held || shut ? 34 : 9)) * (dt / 3)
      s.y += s.v * (dt / 3)
    }
    if (s.y < 0) {
      s.y = 0
      s.v = Math.abs(s.v) * 0.2
    }
    if (!shut && fits && (s.held || s.press) && s.y < 1.5) {
      setShut(true)
      s.held = s.press = false
      s.done = true
      s.vh = -190
      if (!reduced) for (const x of [-0.27, 0.27]) for (let i = 0; i < 8; i++) s.bits.push([w / 2 + x * (w - 2 * B), rim, rand(-160, 160), rand(-230, -40), rand(0.35, 0.7)])
      onClose?.()
    }
    s.vh += 1500 * dt
    s.hop = Math.min(0, s.hop + s.vh * dt)
    if (s.hop === 0) s.vh = s.vh > 60 ? -s.vh * 0.35 : 0

    const tilt = shut ? 0 : clamp(s.v * 0.0004, -0.05, 0.05) - (fits ? 0 : 0.035)
    const el = lid.current
    if (el) {
      el.style.transform = `translateY(${(-s.y).toFixed(1)}px) rotate(${tilt.toFixed(4)}rad)`
      el.parentElement!.style.transform = s.hop ? `translateY(${s.hop.toFixed(1)}px)` : ''
    }
    const bed = pile.current
    if (bed) {
      // clothes under the lid give way, and bulge out at the sides
      const room = stack ? (BODY + s.y - 4) / stack : 1
      const k = clamp(room, 0.2, 1)
      bed.style.transform = `scale(${(1 + (1 - k) * 0.12).toFixed(3)},${k.toFixed(3)})`
      for (const b of bed.children as HTMLCollectionOf<HTMLElement>) {
        const mine = b.dataset.id === s.drag
        b.style.transform = mine ? `translate(${s.dx.toFixed(1)}px,${(s.dy / k).toFixed(1)}px) rotate(${clamp(s.dx * 0.0016, -0.3, 0.3)}rad)` : ''
      }
    }

    ctx.clearRect(0, 0, w, h)
    ctx.strokeStyle = '#ffe9a8'
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    s.bits = s.bits.filter((b) => (b[4] -= dt) > 0)
    for (const b of s.bits) {
      b[3] += 500 * dt
      b[0] += b[2] * dt
      b[1] += b[3] * dt
      ctx.globalAlpha = Math.min(1, b[4] * 4)
      ctx.beginPath()
      ctx.moveTo(b[0], b[1])
      ctx.lineTo(b[0] - b[2] * 0.035, b[1] - b[3] * 0.035)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    return !reduced && (s.held || s.press || !!s.drag || Math.abs(s.v) > 1 || Math.abs(s.y - target) > 0.2 || s.hop < 0 || s.vh < 0 || s.bits.length > 0)
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!s.y) s.y = rest
  }, [])

  const pull = (id: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button || shut) return
      e.currentTarget.setPointerCapture(e.pointerId)
      s.drag = id
      s.px = e.clientX
      s.py = e.clientY
      s.dx = s.dy = 0
      wake()
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (s.drag !== id) return
      s.dx = e.clientX - s.px
      s.dy = Math.min(e.clientY - s.py, 60)
      wake()
    },
    onLostPointerCapture: () => {
      if (s.drag !== id) return
      if (Math.hypot(s.dx, s.dy) > 60) {
        s.v += 60 // the lid drops onto what is left
        move([...out, id])
      }
      s.drag = ''
      wake()
    },
    onClick: (e: React.MouseEvent) => {
      if (!e.detail) move([...out, id])
    },
  })

  const inks = itemColors.length ? itemColors : COLORS
  const tone = (id: string) => inks[items.findIndex((i) => i.id === id) % inks.length]
  const size = (i: SuitcaseItem) => i.label ?? `${i.size} ${unit}`
  const metal = `linear-gradient(#fff9,#fff0 45%,#0004),${metalColor}`
  const leather = `linear-gradient(#ffffff38,#fff0 22%,#0000 60%,#0000004d),${color}`
  const cloth = (c: string) => `linear-gradient(#ffffff59,#fff0 30%,#0000 62%,#00000047),${c}`
  const stitch: CSSProperties = { position: 'absolute', inset: 6, border: '1.5px dashed #fff7', borderRadius: 8, pointerEvents: 'none' }
  const latch = (left: string) => (
    <span
      key={left}
      aria-hidden="true"
      style={{ position: 'absolute', left, bottom: shut ? -11 : -4, width: 26, height: 22, marginLeft: -13, borderRadius: 5, background: metal, boxShadow: '0 2px 4px #0006', transformOrigin: '50% 30%', transform: shut ? 'none' : 'rotateX(160deg)', transition: 'transform .12s' }}
    />
  )

  return (
    <AnticHost canvasRef={ref} bleed={B} className={className} style={{ width: 270, maxWidth: '100%', userSelect: 'none', WebkitUserSelect: 'none', ...style }}>
      <div style={{ position: 'relative', height: UP + BODY + FEET }}>
        <div aria-hidden="true" style={{ position: 'absolute', left: '4%', right: '4%', bottom: -3, height: 14, borderRadius: '50%', background: '#0006', filter: 'blur(5px)' }} />
        <div style={{ position: 'absolute', inset: 0 }}>
          {/* the lid, resting on the clothes */}
          <button
            ref={lid}
            type="button"
            aria-label={shut ? 'Open the suitcase' : fits ? 'Close the suitcase' : 'Push the lid down. It is too full to close'}
            onPointerDown={(e) => {
              if (e.button || shut) return
              e.currentTarget.setPointerCapture(e.pointerId)
              const r = e.currentTarget.parentElement!.getBoundingClientRect()
              s.grab = r.top + UP - e.clientY - s.y
              s.px = e.clientY
              s.press = true
              s.done = false
              wake()
            }}
            onPointerMove={(e) => {
              if (s.press && Math.abs(e.clientY - s.px) > 4) {
                s.press = false
                s.held = true
              }
            }}
            onLostPointerCapture={() => {
              const tap = s.press
              s.held = false
              if (tap) setTimeout(() => ((s.press = false), wake()), 170)
              wake()
            }}
            onClick={(e) => {
              if (s.done && e.detail) return void (s.done = false)
              if (shut) {
                setShut(false)
                s.v = 420
              } else if (!e.detail) {
                s.press = true
                setTimeout(() => ((s.press = false), wake()), 200)
              }
              wake()
            }}
            style={{
              position: 'absolute',
              left: -5,
              right: -5,
              top: UP - LID,
              height: LID,
              padding: 0,
              border: 0,
              borderRadius: '16px 16px 4px 4px',
              background: leather,
              boxShadow: '0 5px 10px #0005,inset 0 -3px 0 #0003',
              cursor: shut ? 'pointer' : 'grab',
              touchAction: 'none',
              zIndex: 3,
            }}
          >
            <span aria-hidden="true" style={stitch} />
            <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: -15, width: 70, height: 20, marginLeft: -35, border: '7px solid #6b3a2a', borderBottom: 0, borderRadius: '12px 12px 0 0', boxSizing: 'border-box' }} />
            {['23%', '77%'].map(latch)}
          </button>
          {/* the clothes: a scaled stack standing on the floor of the case */}
          <div ref={pile} style={{ position: 'absolute', left: 9, right: 9, bottom: FEET + 3, display: 'flex', flexDirection: 'column', transformOrigin: '50% 100%', zIndex: 1, visibility: shut ? 'hidden' : undefined }}>
            {kept.map((i, n) => (
              <button
                key={i.id}
                data-id={i.id}
                type="button"
                aria-label={`Take out ${i.name}, ${size(i)}`}
                {...pull(i.id)}
                style={{
                  position: 'relative',
                  zIndex: 9 - n,
                  height: i.size * px,
                  margin: `0 ${(n * 7) % 11}px 0 ${(n * 5) % 9}px`,
                  padding: '0 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  border: 0,
                  borderRadius: `${Math.min(14, (i.size * px) / 2)}px`,
                  background: cloth(tone(i.id)),
                  boxShadow: '0 1px 3px #0006,inset 0 -2px 0 #0002',
                  color: '#1c1a24',
                  font: '700 13px system-ui,sans-serif',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                  cursor: 'grab',
                  touchAction: 'none',
                }}
              >
                <span>{i.name}</span>
                <span style={{ opacity: 0.75 }}>{size(i)}</span>
              </button>
            ))}
          </div>
          {/* the front of the case hides the lower part of the stack, but never blocks it */}
          <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: FEET, height: BODY, borderRadius: '3px 3px 16px 16px', background: leather, zIndex: 2, pointerEvents: 'none', boxShadow: 'inset 0 3px 0 #0003' }}>
            <span style={stitch} />
            {[0, 1].map((c) => (
              <span key={c} style={{ position: 'absolute', bottom: -1, [c ? 'right' : 'left']: -1, width: 30, height: 30, background: metal, borderRadius: c ? '14px 0 16px 0' : '0 14px 0 16px' }} />
            ))}
          </div>
          {[0, 1].map((c) => (
            <span key={c} aria-hidden="true" style={{ position: 'absolute', bottom: 2, [c ? 'right' : 'left']: 34, width: 20, height: 9, borderRadius: '0 0 6px 6px', background: '#2b2430' }} />
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6, minHeight: 28, marginTop: 10 }}>
        {out.map((id) => {
          const i = items.find((x) => x.id === id)
          return (
            i && (
              <button
                key={id}
                type="button"
                aria-label={`Put ${i.name} back`}
                onClick={() => {
                  setShut(false)
                  s.v = 260
                  move(out.filter((x) => x !== id))
                }}
                style={{ border: 0, borderRadius: 9, padding: '5px 10px', font: '700 12px system-ui,sans-serif', color: '#1c1a24', background: cloth(tone(id)), cursor: 'pointer' }}
              >
                {i.name} ↩
              </button>
            )
          )
        })}
      </div>
    </AnticHost>
  )
}
