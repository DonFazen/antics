import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface RollingMarbleRadioProps extends AnticProps {
  /** The choices, left to right. */
  options: { value: string; label?: ReactNode; disabled?: boolean }[]
  /** Chosen value, when you control it. */
  value?: string
  /** Starting value, when you do not. The first option otherwise. */
  defaultValue?: string
  /** A new option was chosen. */
  onChange?: (value: string) => void
  /** Name of the group in a form. */
  name?: string
  /** What the group is called, for screen readers. */
  'aria-label'?: string
  /** Colour of the glass marble. */
  marbleColor?: string
  /** Colour of the twist inside it. */
  swirlColor?: string
  /** Colour of the groove. */
  trackColor?: string
  /** Size of the marble in px. Default 44. */
  size?: number
  /** How lively it rolls, 0.4 to 2. Default 1. */
  speed?: number
  className?: string
  style?: CSSProperties
}

/** A frame loop that sleeps as soon as `step` returns false. */
function useLoop(step: (dt: number) => boolean) {
  const fn = useRef(step)
  fn.current = step
  const raf = useRef(0)
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current)
      raf.current = 0
    },
    [],
  )
  return useCallback(() => {
    if (raf.current) return
    let last = performance.now()
    const tick = (now: number) => {
      const dt = clamp((now - last) / 1000, 0, 0.033)
      last = now
      raf.current = fn.current(dt) ? requestAnimationFrame(tick) : 0
    }
    raf.current = requestAnimationFrame(tick)
  }, [])
}

/**
 * A radio group with one glass marble. Choose an option and the marble climbs
 * out of its well, rattles along the groove past the others and rocks to rest
 * in the new one. You can also pick it up or flick it and let it decide.
 * Underneath are native radio buttons, arrow keys included.
 */
export function RollingMarbleRadio({
  options,
  value,
  defaultValue,
  onChange,
  name,
  marbleColor = '#39a7ff',
  swirlColor = '#ffd84d',
  trackColor = '#8a5a3c',
  size = 44,
  speed = 1,
  className,
  style,
  active,
  from,
  to,
  ...aria
}: RollingMarbleRadioProps) {
  const enabled = useEnabled({ active, from, to })
  const reduced = useReducedMotion()
  const id = useId()
  const [own, setOwn] = useState(defaultValue ?? options[0]?.value)
  const chosen = value ?? own
  const count = options.length
  const at = Math.max(0, options.findIndex((o) => o.value === chosen))
  const still = reduced || !enabled
  const track = useRef<HTMLDivElement | null>(null)
  const ball = useRef<HTMLDivElement | null>(null)
  const twist = useRef<HTMLDivElement | null>(null)
  // positions are measured in wells: 0 is the first one, 1 the second
  const s = useRef({ x: -1, v: 0, held: false, loose: false, to: 0, w: 0 }).current
  const target = useRef(at)
  target.current = at

  const paint = () => {
    const W = track.current?.clientWidth ?? 0
    if (!W || !ball.current || !twist.current) return
    const pitch = W / count
    // up on the ridge between two wells, down in the well itself
    const lift = (1 - Math.cos(s.x * Math.PI * 2)) / 2
    ball.current.style.transform = `translate(${((s.x + 0.5) * pitch - size / 2).toFixed(2)}px,${(-lift * size * 0.16 - (s.held ? 4 : 0)).toFixed(2)}px)`
    twist.current.style.transform = `rotate(${((s.x * pitch) / (size / 2)).toFixed(3)}rad)`
  }

  const step = (dt: number) => {
    const goal = target.current
    const n = 8
    const q = dt / n
    for (let k = 0; k < n; k++) {
      if (s.held) {
        const was = s.x
        s.x += (s.to - s.x) * (1 - Math.exp(-q * 40))
        s.v = s.v * 0.85 + ((s.x - was) / Math.max(q, 1e-4)) * 0.15
        continue
      }
      // every well pulls it in and every ridge slows it down
      let f = -Math.sin(s.x * Math.PI * 2) * 34
      const d = goal - s.x
      if (!s.loose && Math.abs(d) > 0.42) f = f * 0.55 + clamp(d * 60, -46, 46)
      s.v += f * speed * speed * q
      const drag = s.loose ? 1.1 : Math.abs(d) < 0.5 ? 4.6 : 1.5
      s.v *= Math.exp(-q * drag)
      s.x += s.v * q
      if (s.x < 0 || s.x > count - 1) {
        // the ends of the groove
        const end = clamp(s.x, 0, count - 1)
        if (Math.abs(s.x - end) > 0.16) {
          s.x = end + Math.sign(s.x - end) * 0.16
          s.v *= -0.5
        }
      }
    }
    if (s.loose) {
      // let go by hand: whichever well it cannot climb out of is the answer
      const near = clamp(Math.round(s.x), 0, count - 1)
      const energy = s.v * s.v + (34 / Math.PI) * speed * speed * (1 - Math.cos((s.x - near) * Math.PI * 2))
      if (energy < (34 / Math.PI) * speed * speed * 1.7) {
        s.loose = false
        const radio = track.current?.parentElement?.querySelectorAll('input')[near]
        if (radio && !radio.disabled) {
          // the arrow keys carry on from here
          radio.focus({ preventScroll: true })
          if (near !== goal) radio.click()
        }
      }
    }
    if (!s.held && !s.loose && Math.abs(goal - s.x) < 0.004 && Math.abs(s.v) < 0.03) {
      s.x = goal
      s.v = 0
      paint()
      return false
    }
    paint()
    return true
  }
  const wake = useLoop(step)

  useEffect(() => {
    if (s.x < 0 || still) {
      s.x = at
      s.v = 0
      s.held = s.loose = false
      paint()
    } else wake()
  }, [at, still, count, size])

  useEffect(() => {
    const el = track.current
    if (!el) return
    const ro = new ResizeObserver(paint)
    ro.observe(el)
    return () => ro.disconnect()
  }, [count, size])

  useEffect(() => {
    const el = track.current?.parentElement
    if (!el || still) return
    let fromX = 0
    let grab = 0
    let moved = false
    let armed = false
    let eat = false
    let timer = 0
    const well = (e: PointerEvent) => {
      const r = track.current!.getBoundingClientRect()
      return ((e.clientX - r.left) / r.width) * count - 0.5
    }
    const down = (e: PointerEvent) => {
      const b = ball.current!.getBoundingClientRect()
      armed = !e.button && Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < size * 0.62
      if (!armed) return
      fromX = e.clientX
      grab = well(e) - s.x
      moved = false
    }
    const move = (e: PointerEvent) => {
      if (!armed) return
      if (!moved && Math.abs(e.clientX - fromX) < 4) return
      moved = s.held = true
      s.loose = false
      s.to = clamp(well(e) - grab, -0.12, count - 0.88)
      wake()
    }
    const up = () => {
      if (armed && moved) {
        s.held = false
        s.loose = true
        s.v = clamp(s.v, -22, 22)
        eat = true
        timer = window.setTimeout(() => (eat = false), 0)
        wake()
      }
      armed = false
    }
    // the end of a drag must not choose whatever lies under it
    const click = (e: MouseEvent) => {
      if (eat && e.isTrusted) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('click', click, true)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      clearTimeout(timer)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('click', click, true)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      s.held = false
    }
  }, [still, count, size])

  const mix = (c: string, other: string, part: number) => `color-mix(in srgb,${c},${other} ${part}%)`
  const high = size * 1.5
  return (
    <div
      role="radiogroup"
      aria-label={aria['aria-label']}
      className={className}
      data-antic=""
      style={{ position: 'relative', display: 'flex', width: '100%', maxWidth: count * size * 2.7, boxSizing: 'border-box', userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'pan-y', ...style }}
    >
      <div
        ref={track}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: high,
          borderRadius: high / 2,
          background: `linear-gradient(${mix(trackColor, '#fff', 24)},${trackColor} 22%,${mix(trackColor, '#000', 24)})`,
          boxShadow: `0 8px 20px #0007,inset 0 1px 0 ${mix(trackColor, '#fff', 55)},inset 0 -3px 0 ${mix(trackColor, '#000', 45)}`,
        }}
      >
        {/* the groove, with a well for each option */}
        <div style={{ position: 'absolute', left: size * 0.32, right: size * 0.32, top: high * 0.27, bottom: high * 0.27, borderRadius: high, background: `linear-gradient(${mix(trackColor, '#000', 72)},${mix(trackColor, '#000', 44)})`, boxShadow: `inset 0 3px 6px #0009,0 1.5px 0 ${mix(trackColor, '#fff', 30)}` }} />
        {options.map((o, i) => (
          <div
            key={o.value}
            style={{
              position: 'absolute',
              left: `calc(${((i + 0.5) / count) * 100}% - ${size * 0.59}px)`,
              top: high / 2 - size * 0.59,
              width: size * 1.18,
              height: size * 1.18,
              borderRadius: '50%',
              background: `radial-gradient(circle at 50% 78%,${mix(trackColor, '#000', 30)},${mix(trackColor, '#000', 80)} 72%)`,
              boxShadow: `inset 0 4px 7px #000a,0 1.5px 0 ${mix(trackColor, '#fff', 34)}`,
            }}
          />
        ))}
        <div ref={ball} style={{ position: 'absolute', left: 0, top: high / 2 - size / 2, width: size, height: size, zIndex: 1 }}>
          <div style={{ position: 'absolute', left: '8%', right: '8%', bottom: '-7%', height: '26%', borderRadius: '50%', background: '#000a', filter: 'blur(3px)' }} />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              overflow: 'hidden',
              background: `radial-gradient(circle at 50% 96%,${mix(marbleColor, '#fff', 58)},${marbleColor} 46%,${mix(marbleColor, '#000', 48)})`,
            }}
          >
            <div ref={twist} style={{ position: 'absolute', inset: 0 }}>
              <svg viewBox="-50 -50 100 100" style={{ display: 'block', width: '100%', height: '100%' }}>
                <path d="M-40 -14C-14 -40 8 -14 0 0S16 40 40 14C24 24 18 14 14 4S-8 -36 -40 -14Z" fill={swirlColor} />
                <path d="M-14 40C-34 18 -14 8 0 0S34 -18 14 -40C22 -22 12 -16 2 -10S-34 10 -14 40Z" fill="#fff" opacity=".8" />
              </svg>
            </div>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle at 32% 24%,#fff 0 7%,#fff9 12%,#fff0 30%),radial-gradient(circle at 50% 50%,#0000 58%,#0007 100%)' }} />
          </div>
        </div>
      </div>
      {options.map((o, i) => (
        <label key={o.value} style={{ position: 'relative', flex: '1 1 0', minWidth: 0, paddingTop: high + 12, textAlign: 'center', fontSize: 15, lineHeight: 1.25, overflowWrap: 'anywhere', cursor: o.disabled ? 'default' : 'pointer', opacity: o.disabled ? 0.45 : i === at ? 1 : 0.68, fontWeight: i === at ? 700 : 500, transition: 'opacity .15s' }}>
          <input
            type="radio"
            name={name ?? id}
            value={o.value}
            checked={i === at}
            disabled={o.disabled}
            onChange={() => {
              setOwn(o.value)
              onChange?.(o.value)
            }}
            style={{ position: 'absolute', left: '50%', top: high / 2 - size * 0.66, width: size * 1.32, height: size * 1.32, marginLeft: -size * 0.66, marginTop: 0, marginBottom: 0, marginRight: 0, appearance: 'none', WebkitAppearance: 'none', borderRadius: '50%', cursor: 'inherit' }}
          />
          {o.label ?? o.value}
        </label>
      ))}
    </div>
  )
}
