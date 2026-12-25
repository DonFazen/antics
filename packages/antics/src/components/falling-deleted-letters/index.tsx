import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import {
  AnticHost,
  clamp,
  prefersReducedMotion,
  rand,
  useAnticCanvas,
  useEnabled,
  type AnticProps,
  type Frame,
} from '../../core'

export interface FallingDeletedLettersProps extends AnticProps {
  /** The text field (an `<input>` or `<textarea>`, or something that contains one). */
  children: ReactNode
  /** How far below the field the letters land, in px. Leave that much room under it. Default 40. */
  drop?: number
  /** Letter colour. Default: the field's own text colour. */
  color?: string
  /** Letters already lying on the pile when it first appears. */
  seed?: string
  /** Most letters kept on screen (up to 80). The oldest go first. Default 48. */
  max?: number
  className?: string
  style?: CSSProperties
}

interface Letter {
  c: string
  x: number
  y: number
  vx: number
  vy: number
  r: number
  vr: number
  rest: boolean
  /** 0 while solid; counts down to 0 again once the letter has been flicked away. */
  fade: number
}

type Field = HTMLInputElement | HTMLTextAreaElement

const SIDE = 16
const FADE = 0.7
const CAP = 80

/**
 * Characters removed from the wrapped field drop out of it, tumble and pile
 * up on a floor just below. Sweep the pointer through the pile to flick the
 * letters away. It only listens to the field's own input events: the value,
 * caret, selection and IME composition are never touched.
 */
export function FallingDeletedLetters({
  children,
  drop = 40,
  color,
  seed = '',
  max = 48,
  className,
  style,
  ...schedule
}: FallingDeletedLettersProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    letters: [] as Letter[],
    font: '16px sans-serif',
    em: 16,
    ink: '#888',
    seeded: false,
    el: null as Field | null,
    prev: '',
    px: -1e4,
    py: 0,
    down: false,
  }).current

  /** Copy the field's type so the fallen letters match what was typed. */
  const look = (el: Element) => {
    const cs = getComputedStyle(el)
    s.font = cs.font || `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    s.em = parseFloat(cs.fontSize) || 16
    s.ink = cs.color
    return cs
  }
  const add = (c: string, x: number, y: number, still: boolean) => {
    const L = s.letters
    if (L.length >= clamp(max, 1, CAP)) {
      L.shift()
      for (const o of L) o.rest = false
    }
    const o: Letter = {
      c,
      x,
      y,
      vx: still ? 0 : rand(-50, 50),
      vy: still ? 0 : -rand(120, 220),
      r: still ? rand(-1.3, 1.3) : rand(-0.4, 0.4),
      vr: still ? 0 : rand(-7, 7),
      rest: false,
      fade: 0,
    }
    L.push(o)
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const L = s.letters
    if (!s.seeded && w > 4 * SIDE) {
      s.seeded = true
      const field = host.current?.querySelector('input,textarea')
      if (field) look(field)
      for (const c of Array.from(seed).slice(0, 24)) if (c.trim()) add(c, rand(SIDE + 12, w - SIDE - 12), h, true)
    }
    const em = s.em
    const ground = h - em * 0.5 - 1 // centre of a letter lying on the floor
    const limit = h - drop + em * 0.3 // the pile never climbs back into the field

    // a quick sweep through the pile flicks letters away, tested along the whole path since the last frame
    const fresh = s.px < -1e3 || (pointer.down && !s.down) // first sighting, or a new touch somewhere else
    const x0 = fresh ? pointer.x : s.px
    const y0 = fresh ? pointer.y : s.py
    const dx = pointer.x - x0
    const dy = pointer.y - y0
    s.px = pointer.x
    s.py = pointer.y
    s.down = pointer.down
    if (!reduced && Math.hypot(pointer.vx, pointer.vy) > 140) {
      let kicked = false
      const path = dx * dx + dy * dy || 1
      for (const o of L) {
        if (o.fade || o.y < h - drop) continue
        const f = clamp(((o.x - x0) * dx + (o.y - y0) * dy) / path, 0, 1)
        if (Math.hypot(o.x - x0 - f * dx, o.y - y0 - f * dy) > 20) continue
        o.fade = FADE
        o.vx = pointer.vx * 0.45 + rand(-60, 60)
        o.vy = Math.min(pointer.vy * 0.45, 0) - rand(140, 260)
        o.vr = rand(-12, 12)
        kicked = true
      }
      if (kicked) for (const o of L) o.rest = false // whatever sat on them falls
    }

    let moving = false
    ctx.font = s.font
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color || s.ink
    for (let i = 0; i < L.length; i++) {
      const o = L[i]
      if (o.fade && ((o.fade -= dt) <= 0 || reduced)) {
        L.splice(i--, 1)
        if (o.rest) for (const p of L) p.rest = false
        continue
      }
      if (o.fade) moving = true
      if (!o.rest) {
        // what is underneath: the floor, or the highest letter already lying in this column
        let top = ground
        for (const p of L) if (p.rest && Math.abs(p.x - o.x) < em * 0.55) top = Math.min(top, p.y - em * 0.5)
        if (reduced) {
          o.y = top
          o.rest = true
        } else {
          moving = true
          o.vy += 1500 * dt
          o.x += o.vx * dt
          o.y += o.vy * dt
          o.r += o.vr * dt
          if (!o.fade && (o.x < 8 || o.x > w - 8)) {
            o.x = clamp(o.x, 8, w - 8)
            o.vx *= -0.5
          }
          if (o.vy > 0 && o.y >= top) {
            o.y = top
            if (o.vy > 240) {
              // one small bounce
              o.vy *= -0.26
              o.vx *= 0.6
              o.vr *= 0.5
            } else {
              o.rest = true
              if (top < limit && !o.fade) o.fade = FADE // pile is full here: let this one go
            }
          }
        }
      }
      ctx.save()
      ctx.translate(o.x, o.y)
      ctx.rotate(o.r)
      ctx.globalAlpha = 0.85 * (o.fade ? o.fade / FADE : 1)
      ctx.fillText(o.c, 0, 0)
      ctx.restore()
    }
    return !reduced && moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    const el = host.current
    if (!el || !enabled) return
    // beforeinput tells us what the field held just before the edit
    const before = (e: Event) => {
      const t = e.target as Field
      if (typeof t.value !== 'string') return
      s.el = t
      s.prev = t.value
    }
    const after = (e: Event) => {
      const t = e.target as Field
      const canvas = ref.current
      const ctx = canvas?.getContext('2d')
      if (!canvas || !ctx || typeof t.value !== 'string') return
      const next = t.value
      const was = s.el === t ? s.prev : next
      s.el = t
      s.prev = next
      if ((e as InputEvent).isComposing || next.length >= was.length) return
      // the removed run is whatever sits between the shared start and the shared end
      let p = 0
      while (p < next.length && was[p] === next[p]) p++
      let q = 0
      while (q < next.length - p && was[was.length - 1 - q] === next[next.length - 1 - q]) q++
      const secret = (t as HTMLInputElement).type === 'password'
      const show = (text: string) => (secret ? '•'.repeat(text.length) : text)

      const cs = look(t)
      ctx.font = s.font
      const fr = t.getBoundingClientRect()
      const cr = canvas.getBoundingClientRect()
      const area = t.tagName === 'TEXTAREA'
      const padL = parseFloat(cs.paddingLeft) || 0
      const lineStart = was.lastIndexOf('\n', p - 1) + 1
      let x = fr.left - cr.left + t.clientLeft + padL - t.scrollLeft + ctx.measureText(show(was.slice(lineStart, p))).width
      if (!area) {
        const free = t.clientWidth - padL - (parseFloat(cs.paddingRight) || 0) - ctx.measureText(show(was)).width
        const ta = cs.textAlign
        if (free > 0) x += ta === 'center' ? free / 2 : ta === 'right' || ta === 'end' ? free : 0
      }
      const lh = parseFloat(cs.lineHeight) || s.em * 1.2
      const row = (parseFloat(cs.paddingTop) || 0) + (was.slice(0, p).split('\n').length - 0.5) * lh - t.scrollTop
      const y = fr.top - cr.top + (area ? clamp(row, 0, fr.height) : fr.height / 2)
      const lo = fr.left - cr.left + 6
      const hi = fr.right - cr.left - 6
      const still = prefersReducedMotion()
      let n = 0
      for (const c of Array.from(show(was.slice(p, was.length - q)))) {
        const cw = ctx.measureText(c).width
        if (c.trim() && n++ < 40) add(c, clamp(x + cw / 2, lo, hi), y, still)
        x += cw
      }
      wake()
    }
    el.addEventListener('beforeinput', before)
    el.addEventListener('input', after)
    return () => {
      el.removeEventListener('beforeinput', before)
      el.removeEventListener('input', after)
    }
  }, [enabled, max])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[0, SIDE, drop, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
