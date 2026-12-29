import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface CheatCodeHudProps extends AnticProps {
  /** The area the cheat applies to. Its real buttons and links score points. */
  children: ReactNode
  /** Keys to press, as `KeyboardEvent.key` values. Default: up up down down left right left right b a. */
  sequence?: readonly string[]
  /** Show the HUD without the code (for a settings toggle or a demo button). When set, your app decides: update it in `onOpenChange`. */
  open?: boolean
  /** The HUD opened or closed itself (code entered, Escape pressed). */
  onOpenChange?: (open: boolean) => void
  /** The code was typed correctly and the HUD dropped in. */
  onUnlock?: () => void
  /** A click scored. `combo` is the current multiplier. */
  onScore?: (score: number, combo: number) => void
  /** Selector for the elements that score. Default: links and buttons. */
  targets?: string
  /** Dock the HUD on top of the element's upper edge, or inside it. Default `'above'`. */
  placement?: 'above' | 'inside'
  /** Label and frame colour. Default arcade yellow. */
  accent?: string
  /** Heart colour. */
  heartColor?: string
  /** Digit colour. */
  color?: string
  /** HUD panel colour. */
  background?: string
  /** Keep the high score in `localStorage` under this key. Default: in memory only. */
  storageKey?: string
  className?: string
  style?: CSSProperties
}

interface Pop {
  x: number
  y: number
  age: number
  life: number
  text: string
  tier: number
}
interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  tier: number
}

const CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
const TOP = 80 // canvas reach above the element
const BAR = 30 // HUD height
const COMBO = 2.5 // seconds a combo stays alive: the hearts are its fuse
const MAX_POPS = 12
const MAX_SPARKS = 48
const FONT = 'px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'
const TIERS = ['#ffd23f', '#7cf5a5', '#6fd3ff', '#ff8ad8']
const HEART = [54, 127, 127, 62, 28, 8] // 7 x 6 bitmap, one row per number

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
const pad = (n: number) => String(Math.round(n)).padStart(6, '0')

/**
 * A secret key sequence drops an arcade HUD onto whatever you wrap: every real
 * button and link clicked inside pops out points, quick clicks build a combo
 * and the hearts are the combo fuse. Escape, or the code again, puts it away.
 */
export function CheatCodeHud({
  children,
  sequence = CODE,
  open,
  onOpenChange,
  onUnlock,
  onScore,
  targets = 'a, button, [role="button"], summary',
  placement = 'above',
  accent = '#ffd23f',
  heartColor = '#ff4d6d',
  color = '#f2f5fb',
  background = 'rgba(16,20,31,.95)',
  storageKey,
  className,
  style,
  ...schedule
}: CheatCodeHudProps) {
  const enabled = useEnabled(schedule)
  const [own, setOn] = useState(false)
  const on = open ?? own // the app decides when it passes `open`
  const hostRef = useRef<HTMLDivElement | null>(null)
  const cb = useRef({ onOpenChange, onUnlock, onScore })
  cb.current = { onOpenChange, onUnlock, onScore }
  const s = useRef({
    k: 0, // 0 hidden .. 1 docked
    score: 0,
    shown: 0,
    hi: 0,
    combo: 0,
    gain: 0,
    last: -1e9,
    pops: [] as Pop[],
    sparks: [] as Spark[],
    keys: [] as string[],
  }).current
  const above = placement === 'above'
  const code = sequence.join(' ').toLowerCase()

  const draw = ({ ctx, w, h, dt, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const goal = on ? 1 : 0
    s.k = reduced ? goal : clamp(s.k + (goal ? dt * 3.2 : -dt * 4.5), 0, 1)
    s.shown = reduced || Math.abs(s.score - s.shown) < 1 ? s.score : lerp(s.shown, s.score, Math.min(1, dt * 10))
    const since = (performance.now() - s.last) / 1000
    const left = 1 - since / COMBO // combo fuse, 1 .. 0

    if (s.k > 0) {
      // Slides out from behind the element's top edge with a little overshoot.
      const e = 1 + 2.7 * (s.k - 1) ** 3 + 1.7 * (s.k - 1) ** 2
      const bx = 8.5
      const bw = w - 17
      const by = above ? TOP - e * BAR : TOP + (e - 1) * BAR
      const my = by + BAR / 2
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, above ? 0 : TOP, w, above ? TOP : h - TOP)
      ctx.clip()
      ctx.beginPath()
      ctx.roundRect(bx, above ? by + 0.5 : by - 6, bw, BAR + 6, 8)
      ctx.fillStyle = background
      ctx.fill()
      ctx.strokeStyle = accent
      ctx.lineWidth = 1
      ctx.stroke()

      /* hearts drain right to left while a combo is alive, then refill */
      const fuel = left > 0 ? left : clamp((since - COMBO) / 0.4, 0, 1)
      ctx.fillStyle = heartColor
      for (let i = 0; i < 3; i++) {
        const q = (since - i * 0.06) / 0.25
        const hop = !reduced && q > 0 && q < 1 ? -4 * Math.sin(q * Math.PI) : 0
        const fill = reduced ? 7 : clamp(fuel * 3 - i, 0, 1) * 7
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 7; c++) {
            if (!((HEART[r] >> (6 - c)) & 1)) continue
            ctx.globalAlpha = c < fill ? 1 : 0.28
            ctx.fillRect(bx + 12 + i * 18 + c * 2, my - 6 + hop + r * 2, 2, 2)
          }
        }
      }
      ctx.globalAlpha = 1

      ctx.font = 'bold 12' + FONT
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      if (s.combo > 1 && (left > 0 || reduced)) {
        ctx.fillStyle = TIERS[(s.combo - 1) % 4]
        ctx.fillText(reduced ? '+' + s.gain : 'x' + s.combo, bx + 72, my + 1)
      }

      /* score, and the high score when there is room, right-aligned */
      ctx.textAlign = 'right'
      const digits = ctx.measureText('000000').width
      let x = bx + bw - 12
      for (let i = bw > 340 ? 0 : 1; i < 2; i++) {
        ctx.fillStyle = color
        ctx.fillText(pad(i ? s.shown : s.hi), x, my + 1)
        x -= digits + 6
        ctx.fillStyle = accent
        ctx.fillText(i ? 'SCORE' : 'HI', x, my + 1)
        x -= ctx.measureText(i ? 'SCORE' : 'HI').width + 14
      }
      ctx.restore()
    }

    if (reduced) {
      s.pops.length = s.sparks.length = 0
      return false
    }

    /* pixel sparks */
    for (let i = s.sparks.length - 1; i >= 0; i--) {
      const p = s.sparks[i]
      p.age += dt
      if (p.age > 0.5) {
        s.sparks[i] = s.sparks[s.sparks.length - 1]
        s.sparks.pop()
        continue
      }
      p.vy += 520 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = 1 - p.age / 0.5
      ctx.fillStyle = TIERS[p.tier % 4]
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 3)
    }

    /* point values float up from where the click landed */
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(8,10,16,.85)'
    for (let i = s.pops.length - 1; i >= 0; i--) {
      const p = s.pops[i]
      if (p.x < 0) {
        // the "cheats on" banner: placed on its first frame, once the size is known
        p.x = w / 2
        p.y = above ? TOP - BAR + 15 : TOP + BAR + 62
      }
      p.age += dt
      const q = p.age / p.life
      if (q >= 1) {
        s.pops.splice(i, 1)
        continue
      }
      const size = (13 + Math.min(p.tier, 4) * 1.5) * (1 + 0.5 * Math.max(0, 1 - p.age / 0.14))
      const y = p.y - 14 - (1 - (1 - q) ** 3) * 40
      ctx.globalAlpha = 1 - q ** 3
      ctx.font = 'bold ' + size.toFixed(1) + FONT
      ctx.strokeText(p.text, p.x, y)
      ctx.fillStyle = TIERS[p.tier % 4]
      ctx.fillText(p.text, p.x, y)
    }
    ctx.globalAlpha = 1

    // Sleep once the HUD is parked, the score has rolled up and the hearts are full again.
    return s.k !== goal || s.shown !== s.score || s.pops.length + s.sparks.length > 0 || (on && since < COMBO + 0.5)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  const toggle = (next: boolean, unlocked?: boolean) => {
    setOn(next)
    cb.current.onOpenChange?.(next)
    if (unlocked) cb.current.onUnlock?.()
  }

  // High score survives closing the HUD (and reloads, with a storage key).
  useEffect(() => {
    if (!storageKey) return
    try {
      s.hi = Math.max(s.hi, +localStorage.getItem(storageKey)! || 0)
    } catch {
      /* storage blocked: keep it in memory */
    }
  }, [storageKey])

  // A fresh run each time the HUD opens.
  useEffect(() => {
    s.pops.length = 0 // nothing from the last run lingers
    if (on) {
      s.score = s.shown = s.combo = s.gain = 0
      s.last = -1e9
      s.pops.push({ x: -1, y: 0, age: 0, life: 1.5, text: 'CHEATS ON', tier: 0 })
    } else if (storageKey && s.hi) {
      try {
        localStorage.setItem(storageKey, String(s.hi))
      } catch {
        /* ignore */
      }
    }
    wake()
  }, [on])

  // The secret: the last keys pressed, outside any text field, match the code.
  useEffect(() => {
    if (!enabled) return
    const need = code.split(' ')
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (on) toggle(false)
        return
      }
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey || e.key === 'Shift') return
      s.keys.push(e.key.toLowerCase())
      if (s.keys.length > need.length) s.keys.shift()
      if (s.keys.length === need.length && need.every((key, i) => key === s.keys[i])) {
        s.keys.length = 0
        toggle(!on, !on)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled, on, code])

  // Points for every real control clicked inside the wrapped area. Never blocks the click.
  useEffect(() => {
    const host = hostRef.current
    if (!host || !enabled || !on) return
    const onClick = (e: MouseEvent) => {
      const canvas = ref.current
      const el = e.target instanceof Element ? e.target.closest(targets) : null
      if (!el || !canvas || !host.contains(el)) return
      const r = canvas.getBoundingClientRect()
      let x = e.clientX
      let y = e.clientY
      if (!e.detail) {
        // keyboard activation has no pointer position: use the control's centre
        const b = el.getBoundingClientRect()
        x = b.left + b.width / 2
        y = b.top + b.height / 2
      }
      x -= r.left
      y -= r.top
      const now = performance.now()
      s.combo = now - s.last < COMBO * 1000 ? Math.min(s.combo + 1, 9) : 1
      s.last = now
      s.gain = 100 * s.combo
      s.score += s.gain
      s.hi = Math.max(s.hi, s.score)
      if (s.pops.length >= MAX_POPS) s.pops.shift()
      s.pops.push({ x: Math.max(0, x), y, age: 0, life: 0.9, text: '+' + s.gain, tier: s.combo - 1 })
      for (let i = 0; i < 6 && s.sparks.length < MAX_SPARKS; i++) {
        s.sparks.push({ x, y, vx: rand(-110, 110), vy: rand(-190, -40), age: 0, tier: s.combo - 1 + i })
      }
      cb.current.onScore?.(s.score, s.combo)
      wake()
    }
    host.addEventListener('click', onClick)
    return () => host.removeEventListener('click', onClick)
  }, [enabled, on, targets])

  return (
    <AnticHost canvasRef={ref} hostRef={hostRef} bleed={[TOP, 0, 0, 0]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
