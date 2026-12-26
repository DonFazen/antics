import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, prefersReducedMotion, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface CartItem {
  id: string
  name: string
  /** A character or emoji drawn for the product. */
  icon: string
}

export interface EmptyCartRollerProps extends AnticProps {
  /** Your "cart is empty" message, shown above the floor. */
  children?: ReactNode
  /** Suggested products standing on the floor. Up to four. */
  items?: CartItem[]
  /** Called when a product lands in the cart. */
  onAdd?: (item: CartItem) => void
  /** Change this to empty the cart and put the products back. */
  resetKey?: string | number
  /** Cart colour. Default `"#ff5470"`. */
  color?: string
  /** Colour of the wire basket. Default `"#dfe5f0"`. */
  wireColor?: string
  /** Floor colour. Default `"#323849"`. */
  floorColor?: string
  /** Height of the floor scene in px. Default 220. */
  height?: number
  className?: string
  style?: CSSProperties
}

const ITEMS: CartItem[] = [
  { id: 'mug', name: 'Mug', icon: '☕️' },
  { id: 'plant', name: 'Plant', icon: '🪴' },
  { id: 'socks', name: 'Socks', icon: '🧦' },
]
const FLOOR = 34
const S = 44 // product size

interface Thing {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  /** 0 on the floor, 1 in the air, 2 in the basket. */
  at: number
  slot: number
}

/**
 * An empty shopping cart on the floor of an empty cart page. Give it a shove:
 * it rolls, rattles and bumps off the walls, and any product it hits hops
 * into the basket.
 */
export function EmptyCartRoller({
  children,
  items = ITEMS,
  onAdd,
  resetKey,
  color = '#ff5470',
  wireColor = '#dfe5f0',
  floorColor = '#323849',
  height = 220,
  className,
  style,
  ...schedule
}: EmptyCartRollerProps) {
  const enabled = useEnabled(schedule)
  const goods = items.slice(0, 4)
  const [inside, setInside] = useState<string[]>([])
  const grip = useRef<HTMLButtonElement | null>(null)
  const s = useRef({
    x: -1,
    v: 0,
    held: false,
    was: false,
    off: 0,
    tip: 0, // lean of the whole cart
    vt: 0,
    sag: 0,
    vs: 0,
    roll: 0,
    things: [] as Thing[],
    w: 0,
    n: 0,
  }).current

  const home = (i: number, w: number) => lerp(Math.max(w * 0.44, 184), w - 44, goods.length < 2 ? 1 : i / (goods.length - 1))
  const hop = (i: number) => {
    const t = s.things[i]
    if (!t || t.at) return
    t.at = 1
    t.slot = s.n++
    t.vy = -760
    t.va = rand(-9, 9)
    wake()
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const ground = h - FLOOR
    const half = 66
    const lo0 = 84 // the handle sticks out at the back
    const hi0 = w - 70
    if (s.x < 0) s.x = Math.min(w * 0.2, 130)
    if (s.w !== w) {
      s.w = w
      s.x = clamp(s.x, lo0, hi0)
    }
    goods.forEach((_, i) => (s.things[i] ??= { x: home(i, w), y: 0, vx: 0, vy: 0, a: 0, va: 0, at: 0, slot: 0 }))
    s.things.length = goods.length

    const v0 = s.v
    const x0 = s.x
    if (s.held) s.v = clamp((pointer.x - s.off - s.x) * 22, -1700, 1700)
    else {
      if (s.was) s.v = clamp(pointer.vx, -1500, 1500) || s.v
      s.v *= Math.exp(-dt * (Math.abs(s.v) < 30 ? 6 : 0.75))
    }
    s.was = s.held
    if (reduced && !s.held) s.v = 0
    s.x += s.v * dt
    if (s.x < lo0 || s.x > hi0) {
      s.x = clamp(s.x, lo0, hi0)
      if (Math.abs(s.v) > 60 && !s.held) {
        // it hits the wall: the back wheels lift and the load jumps
        s.vt += clamp(s.v * 0.006, -6, 6)
        for (const t of s.things) if (t.at === 2) t.vy = -Math.abs(s.v) * rand(0.2, 0.35)
      }
      s.v *= -0.5
    }
    s.roll += (s.v * dt) / 9
    const push = clamp((s.v - v0) / Math.max(dt, 0.008), -7000, 7000)
    s.vt += (-s.tip * 170 - s.vt * 9 - (s.held ? push * 0.0009 : 0)) * dt
    s.tip = reduced ? 0 : clamp(s.tip + s.vt * dt, -0.4, 0.4)
    s.vs += (-s.sag * 420 - s.vs * 13) * dt
    s.sag = reduced ? 0 : s.sag + s.vs * dt

    // anything the cart rolled over this frame hops in
    const lo = Math.min(x0, s.x) - half - 8
    const hi = Math.max(x0, s.x) + half + 8
    let busy = s.held || Math.abs(s.v) > 1 || Math.abs(s.tip) + Math.abs(s.vt) * 0.1 > 0.003 || Math.abs(s.sag) + Math.abs(s.vs) * 0.1 > 0.05
    const bed = ground - 62 + s.sag
    s.things.forEach((t, i) => {
      if (!t.at && Math.abs(s.v) > 25 && t.x > lo && t.x < hi) hop(i)
      const sx = [-20, 18, -2, -24][t.slot % 4]
      const sy = [0, 0, -26, -30][t.slot % 4]
      if (t.at === 1) {
        busy = true
        // steer the arc so it always comes down in the basket
        t.vy += 1900 * dt
        t.y += t.vy * dt
        t.a += t.va * dt
        const left = Math.max(0.05, (t.vy < 0 ? -t.vy / 1900 : 0) + 0.28)
        t.x += ((s.x + sx - t.x) / left) * dt
        const rest = bed - ground + sy
        if (reduced || (t.vy > 0 && t.y > rest)) {
          t.at = 2
          t.x = sx
          t.y = sy
          t.vy = t.va = 0
          t.a = rand(-0.3, 0.3)
          s.vs += 95
          s.vt += sx * 0.03
          setInside((l) => [...l, goods[i].id])
          onAdd?.(goods[i])
        }
      } else if (t.at === 2) {
        t.vy += 1900 * dt
        t.y += t.vy * dt
        if (t.y >= sy) {
          t.y = sy
          t.vy = t.vy > 80 ? -t.vy * 0.35 : 0
        } else busy = true
      } else t.x = home(i, w)
    })

    /* paint */
    ctx.clearRect(0, 0, w, h)
    const fl = ctx.createLinearGradient(0, ground, 0, h)
    fl.addColorStop(0, 'rgba(255,255,255,.12)')
    fl.addColorStop(0.12, 'rgba(255,255,255,0)')
    fl.addColorStop(1, 'rgba(0,0,0,.45)')
    ctx.beginPath()
    ctx.roundRect(0, ground, w, FLOOR, [4, 4, 12, 12])
    for (const f of [floorColor, fl]) {
      ctx.fillStyle = f
      ctx.fill()
    }
    ctx.textAlign = 'center'
    const icon = (i: number, x: number, y: number, a: number) => {
      ctx.save()
      ctx.translate(x, y - S / 2)
      ctx.rotate(a)
      ctx.font = `${S}px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif`
      ctx.textBaseline = 'middle'
      ctx.fillStyle = wireColor
      ctx.fillText(goods[i].icon, 0, S * 0.05)
      ctx.restore()
    }
    ctx.fillStyle = 'rgba(0,0,0,.4)'
    s.things.forEach((t, i) => {
      if (t.at) return
      ctx.beginPath()
      ctx.ellipse(t.x, ground + 2, S * 0.42, 4, 0, 0, TAU)
      ctx.fill()
      icon(i, t.x, ground, 0)
      ctx.font = '600 12px system-ui,sans-serif'
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = 'rgba(255,255,255,.75)'
      ctx.fillText(goods[i].name, t.x, ground + 21)
      ctx.fillStyle = 'rgba(0,0,0,.4)'
    })
    ctx.beginPath()
    ctx.ellipse(s.x, ground + 3, 58, 5, 0, 0, TAU)
    ctx.fill()

    ctx.save()
    const pivot = s.tip > 0 ? 34 : -34 // it tips over one pair of wheels
    ctx.translate(s.x + pivot, ground)
    ctx.rotate(s.tip)
    ctx.translate(-pivot, s.sag)
    ctx.lineCap = ctx.lineJoin = 'round'
    // far side of the basket
    wires(ctx, wireColor, 0.35, -5)
    s.things.forEach((t, i) => t.at === 2 && icon(i, t.x, -52 + t.y, t.a))
    // frame and handle
    ctx.strokeStyle = '#7a8397'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(-62, -112)
    ctx.lineTo(-44, -20)
    ctx.lineTo(42, -20)
    ctx.moveTo(-50, -48)
    ctx.lineTo(48, -48)
    ctx.stroke()
    ctx.strokeStyle = color
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(-76, -114)
    ctx.lineTo(-56, -112)
    ctx.stroke()
    wires(ctx, wireColor, 1, 0)
    ctx.strokeStyle = color
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(-57, -100)
    ctx.lineTo(66, -92)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,.55)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(-54, -101.6)
    ctx.lineTo(64, -93.6)
    ctx.stroke()
    // wheels
    for (const wx of [-36, 36]) {
      ctx.strokeStyle = '#7a8397'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(wx, -20)
      ctx.lineTo(wx, -9)
      ctx.stroke()
      ctx.fillStyle = '#191c25'
      ctx.beginPath()
      ctx.arc(wx, -9 - s.sag, 9, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#c9d0de'
      ctx.beginPath()
      ctx.arc(wx, -9 - s.sag, 4.6, 0, TAU)
      ctx.fill()
      ctx.strokeStyle = '#555e72'
      ctx.lineWidth = 1.8
      ctx.beginPath()
      for (const k of [0, 1.05, 2.1]) {
        ctx.moveTo(wx + Math.cos(s.roll + k) * 4, -9 - s.sag + Math.sin(s.roll + k) * 4)
        ctx.lineTo(wx - Math.cos(s.roll + k) * 4, -9 - s.sag - Math.sin(s.roll + k) * 4)
      }
      ctx.stroke()
    }
    ctx.restore()
    s.things.forEach((t, i) => t.at === 1 && icon(i, t.x, ground + t.y, t.a))

    if (grip.current) grip.current.style.transform = `translateX(${s.x - 78}px)`
    return reduced ? s.held : busy
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    s.things = []
    s.n = 0
    setInside([])
    wake()
  }, [resetKey, items.length])

  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
      <div style={{ position: 'relative', height }}>
        {enabled && (
          <>
            <button
              ref={grip}
              type="button"
              aria-label="Shopping cart. Push it along"
              onPointerDown={(e) => {
                if (e.button) return
                e.currentTarget.setPointerCapture(e.pointerId)
                s.held = s.was = true
                s.off = e.clientX - ref.current!.getBoundingClientRect().left - s.x
                wake()
              }}
              onLostPointerCapture={() => {
                s.held = false
                wake()
              }}
              onClick={(e) => {
                if (e.detail) return
                if (prefersReducedMotion()) goods.forEach((_, i) => hop(i))
                else s.v = s.x > s.w / 2 ? -900 : 900
                wake()
              }}
              style={{ position: 'absolute', left: 0, bottom: FLOOR - 4, width: 150, height: 122, padding: 0, border: 0, borderRadius: 14, background: 'none', cursor: 'grab', touchAction: 'none', zIndex: 3 }}
            />
            {goods.map((g, i) =>
              inside.includes(g.id) ? null : (
                <button
                  key={g.id}
                  type="button"
                  aria-label={`Add ${g.name}`}
                  onClick={() => hop(i)}
                  style={{ position: 'absolute', left: `calc(max(44%,184px) + (100% - 44px - max(44%,184px))*${goods.length < 2 ? 1 : i / (goods.length - 1)})`, marginLeft: -S / 2 - 3, bottom: 6, width: S + 6, height: S + FLOOR, padding: 0, border: 0, borderRadius: 10, background: 'none', cursor: 'pointer', zIndex: 2 }}
                />
              ),
            )}
          </>
        )}
      </div>
    </AnticHost>
  )
}

/** One side of the wire basket, in cart coordinates (0,0 on the floor). */
function wires(ctx: CanvasRenderingContext2D, color: string, alpha: number, dy: number) {
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.beginPath()
  // the basket narrows towards the bottom
  const at = (u: number, v: number) => [lerp(lerp(-57, -48, v), lerp(66, 48, v), u), lerp(lerp(-100, -92, u), -48, v) + dy] as const
  for (let i = 0; i <= 9; i++) {
    ctx.moveTo(...at(i / 9, 0))
    ctx.lineTo(...at(i / 9, 1))
  }
  for (let j = 0; j <= 4; j++) {
    ctx.moveTo(...at(0, j / 4))
    ctx.lineTo(...at(1, j / 4))
  }
  ctx.stroke()
  ctx.globalAlpha = 1
}
