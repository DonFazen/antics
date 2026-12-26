import { Children, useCallback, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface StackableCardTowerProps extends AnticProps {
  /** The cards. Each child becomes one solid block you can pick up. */
  children: ReactNode
  /** How well cards grip each other, 0 to 1.5. Default 0.6. */
  grip?: number
  /** Downward pull in px/s². Default 1700. */
  gravity?: number
  /** Change this to send every card back to its place. A double-click on empty floor does the same. */
  resetKey?: string | number
  /** The cards have come to rest: how many levels the tallest tower has. */
  onTower?: (levels: number) => void
  /** Space between cards at home, in px. Default 12. */
  gap?: number
  className?: string
  /** Style of the table. Its bottom edge is the floor; give it a height to build into. */
  style?: CSSProperties
}

/** A solid box: centre, angle, speeds, half size, inverse mass and inertia. */
interface Body {
  el: HTMLElement
  /** Centre when at home. */
  hx: number
  hy: number
  x: number
  y: number
  a: number
  vx: number
  vy: number
  w: number
  hw: number
  hh: number
  im: number
  ii: number
}
/** One touching point. The normal points from `a` towards `b`; no `a` means the walls or floor. */
interface Contact {
  key: number
  a: Body | null
  b: Body
  nx: number
  ny: number
  x: number
  y: number
  deep: number
  pn: number
  pt: number
}

const DT = 1 / 240
const MAX_CARDS = 24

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

/** Where two boxes touch: find the axis of least overlap, then clip the facing edge against it. */
function touch(A: Body, B: Body, key: number, out: Contact[]) {
  let best = -1e9
  let ref = A
  let nx = 0
  let ny = 0
  let side = false
  const dx = B.x - A.x
  const dy = B.y - A.y
  for (const o of [A, B]) {
    const p = o === A ? B : A
    const c = Math.cos(o.a)
    const s = Math.sin(o.a)
    const rc = Math.abs(Math.cos(p.a - o.a))
    const rs = Math.abs(Math.sin(p.a - o.a))
    for (const flat of [false, true]) {
      const ax = flat ? c : -s
      const ay = flat ? s : c
      const d = dx * ax + dy * ay
      const gap = Math.abs(d) - (flat ? o.hw + p.hw * rc + p.hh * rs : o.hh + p.hw * rs + p.hh * rc)
      if (gap > 0) return
      if (gap > best + (o === A && !flat ? 0 : 0.4)) {
        best = gap
        ref = o
        side = flat
        const dir = (d < 0 ? -1 : 1) * (o === A ? 1 : -1)
        nx = ax * dir
        ny = ay * dir
      }
    }
  }
  // (nx, ny) leaves the reference box; find the other box's edge that faces it
  const inc = ref === A ? B : A
  const c = Math.cos(inc.a)
  const s = Math.sin(inc.a)
  const lx = nx * c + ny * s
  const ly = -nx * s + ny * c
  const across = Math.abs(lx) > Math.abs(ly)
  const ex = across ? -Math.sign(lx) * inc.hw : inc.hw
  const ey = across ? inc.hh : -Math.sign(ly) * inc.hh
  const fx = across ? ex : -ex
  const fy = across ? -ey : ey
  const p = [inc.x + ex * c - ey * s, inc.y + ex * s + ey * c]
  const q = [inc.x + fx * c - fy * s, inc.y + fx * s + fy * c]
  const tx = -ny
  const ty = nx
  const half = side ? ref.hh : ref.hw
  const face = side ? ref.hw : ref.hh
  const at = (v: number[]) => (v[0] - ref.x) * tx + (v[1] - ref.y) * ty
  for (const lim of [half, -half]) {
    const sign = Math.sign(lim)
    const u = at(p) * sign - half
    const v = at(q) * sign - half
    if (u > 0 && v > 0) return
    if (u > 0 || v > 0) {
      const k = u / (u - v)
      const hit = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]
      const move = u > 0 ? p : q
      move[0] = hit[0]
      move[1] = hit[1]
    }
  }
  const flip = ref === A ? 1 : -1
  ;[p, q].forEach((v, i) => {
    const deep = face - ((v[0] - ref.x) * nx + (v[1] - ref.y) * ny)
    if (deep > 0) out.push({ key: key + i, a: A, b: B, nx: nx * flip, ny: ny * flip, x: v[0], y: v[1], deep, pn: 0, pt: 0 })
  })
}

/**
 * Cards that are real, solid blocks. Pick them up and stack them as high as
 * you dare: they rest, lean, slide and topple with proper physics. Reset
 * brings every one of them back to its place on the page.
 */
export function StackableCardTower({ children, grip = 0.6, gravity = 1700, resetKey, onTower, gap = 12, className, style, ...schedule }: StackableCardTowerProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({ bodies: [] as Body[], old: new Map<number, Contact>(), live: false, homing: false, held: null as Body | null, gx: 0, gy: 0, px: 0, py: 0, calm: 0, owed: 0, moved: false, drop: false, W: 0, H: 0 }).current
  const report = useRef(onTower)
  report.current = onTower

  const measure = () => {
    const box = host.current!
    s.W = box.clientWidth
    s.H = box.clientHeight
    const els = ([...box.children] as HTMLElement[]).slice(0, MAX_CARDS)
    s.bodies = els.map((el) => {
      const hw = el.offsetWidth / 2
      const hh = el.offsetHeight / 2
      const hx = el.offsetLeft + hw
      const hy = el.offsetTop + hh
      const old = s.bodies.find((b) => b.el === el)
      const m = (hw * hh) / 2000
      const mass = { hx, hy, hw, hh, im: 1 / m, ii: 3 / (m * (hw * hw + hh * hh)) }
      return old ? Object.assign(old, mass) : { el, x: hx, y: hy, a: 0, vx: 0, vy: 0, w: 0, ...mass }
    })
  }

  /** One 1/240 s step: forces, contacts, impulses, movement. */
  const solve = () => {
    const { bodies, held, W, H } = s
    for (const b of bodies) {
      b.vy += gravity * DT
      const k = Math.exp(-DT * 0.35)
      b.vx *= k
      b.w *= Math.exp(-DT * 1.4)
    }
    if (held) {
      // a springy hand on the spot you grabbed, which also keeps the card level
      const c = Math.cos(held.a)
      const n = Math.sin(held.a)
      const rx = s.gx * c - s.gy * n
      const ry = s.gx * n + s.gy * c
      const tx = clamp((s.px - held.x - rx) * 26, -1900, 1900)
      const ty = clamp((s.py - held.y - ry) * 26, -1900, 1900)
      held.vx += (tx - held.vx) * 0.24
      held.vy += (ty - held.vy) * 0.24
      held.w += (-Math.atan2(n, c) * 170 - held.w * 22) * DT
    }
    const list: Contact[] = []
    bodies.forEach((b, i) => {
      const c = Math.cos(b.a)
      const n = Math.sin(b.a)
      for (let k = 0; k < 4; k++) {
        const ex = k & 1 ? b.hw : -b.hw
        const ey = k & 2 ? b.hh : -b.hh
        const x = b.x + ex * c - ey * n
        const y = b.y + ex * n + ey * c
        const key = i * 4096 + k * 4
        if (y > H) list.push({ key, a: null, b, nx: 0, ny: -1, x, y, deep: y - H, pn: 0, pt: 0 })
        if (x < 0) list.push({ key: key + 1, a: null, b, nx: 1, ny: 0, x, y, deep: -x, pn: 0, pt: 0 })
        if (x > W) list.push({ key: key + 2, a: null, b, nx: -1, ny: 0, x, y, deep: x - W, pn: 0, pt: 0 })
      }
      for (let j = i + 1; j < bodies.length; j++) {
        const o = bodies[j]
        if (Math.hypot(o.x - b.x, o.y - b.y) < Math.hypot(b.hw, b.hh) + Math.hypot(o.hw, o.hh)) touch(b, o, i * 4096 + j * 64 + 32, list)
      }
    })
    const push = (k: Contact, jx: number, jy: number) => {
      const { a, b } = k
      if (a) {
        a.vx -= jx * a.im
        a.vy -= jy * a.im
        a.w -= ((k.x - a.x) * jy - (k.y - a.y) * jx) * a.ii
      }
      b.vx += jx * b.im
      b.vy += jy * b.im
      b.w += ((k.x - b.x) * jy - (k.y - b.y) * jx) * b.ii
    }
    // start from last step's answer, so tall stacks do not sag
    for (const k of list) {
      const was = s.old.get(k.key)
      if (!was) continue
      k.pn = was.pn * 0.9
      k.pt = was.pt * 0.9
      push(k, k.nx * k.pn - k.ny * k.pt, k.ny * k.pn + k.nx * k.pt)
    }
    for (let it = 0; it < 12; it++) {
      for (const k of list) {
        const { a, b, nx, ny } = k
        const rel = (ux: number, uy: number) => {
          const bx = b.vx - b.w * (k.y - b.y)
          const by = b.vy + b.w * (k.x - b.x)
          const ax = a ? a.vx - a.w * (k.y - a.y) : 0
          const ay = a ? a.vy + a.w * (k.x - a.x) : 0
          return (bx - ax) * ux + (by - ay) * uy
        }
        const heft = (ux: number, uy: number) => {
          const rb = (k.x - b.x) * uy - (k.y - b.y) * ux
          const ra = a ? (k.x - a.x) * uy - (k.y - a.y) * ux : 0
          return b.im + rb * rb * b.ii + (a ? a.im + ra * ra * a.ii : 0)
        }
        const more = (Math.min(260, Math.max(0, k.deep - 0.3) * 40) - rel(nx, ny)) / heft(nx, ny)
        const pn = Math.max(0, k.pn + more)
        push(k, nx * (pn - k.pn), ny * (pn - k.pn))
        k.pn = pn
        const max = grip * pn
        const pt = clamp(k.pt - rel(-ny, nx) / heft(-ny, nx), -max, max)
        push(k, -ny * (pt - k.pt), nx * (pt - k.pt))
        k.pt = pt
      }
    }
    s.old.clear()
    for (const k of list) s.old.set(k.key, k)
    let fast = 0
    for (const b of bodies) {
      b.x += b.vx * DT
      b.y += b.vy * DT
      b.a += b.w * DT
      fast = Math.max(fast, Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.w) * b.hw)
    }
    s.calm = fast < 9 && !held ? s.calm + DT : 0
  }

  /** Levels in the tallest tower, read off the contacts. */
  const levels = () => {
    const up = new Map<Body, number>()
    const sorted = [...s.bodies].sort((a, b) => b.y - a.y)
    for (const b of sorted) {
      let n = 1
      for (const k of s.old.values()) {
        if (!k.a || Math.abs(k.ny) < 0.6) continue
        const under = k.b === b ? k.a : k.a === b ? k.b : null
        if (under && under.y > b.y) n = Math.max(n, 1 + (up.get(under) ?? 0))
      }
      up.set(b, n)
    }
    return Math.max(1, ...up.values())
  }

  const paint = () => {
    for (const b of s.bodies) {
      const home = Math.abs(b.x - b.hx) + Math.abs(b.y - b.hy) < 0.05 && !b.a
      b.el.style.transform = home ? '' : `translate(${(b.x - b.hx).toFixed(2)}px,${(b.y - b.hy).toFixed(2)}px) rotate(${b.a.toFixed(4)}rad)`
      b.el.style.zIndex = b === s.held ? '2' : ''
    }
  }

  const step = (dt: number) => {
    if (!host.current) return false
    if (s.homing) {
      let far = 0
      const k = reduced ? 1 : 1 - Math.exp(-dt * 11)
      for (const b of s.bodies) {
        b.x += (b.hx - b.x) * k
        b.y += (b.hy - b.y) * k
        b.a -= b.a * k
        far = Math.max(far, Math.abs(b.hx - b.x) + Math.abs(b.hy - b.y) + Math.abs(b.a) * 40)
      }
      if (far < 0.4) {
        for (const b of s.bodies) {
          b.x = b.hx
          b.y = b.hy
          b.a = b.vx = b.vy = b.w = 0
        }
        s.homing = s.live = false
        report.current?.(1)
      }
      paint()
      return s.homing
    }
    if (!s.live) return false
    s.owed += dt
    // without motion: carry the card with the pointer, then work out at once where everything lands
    let n = reduced && !s.held ? 1500 : Math.floor(s.owed / DT)
    s.owed %= DT
    while (n-- > 0 && s.calm < 0.5) solve()
    paint()
    if (s.calm < 0.5 && !(reduced && !s.held)) return true
    for (const b of s.bodies) b.vx = b.vy = b.w = 0
    report.current?.(levels())
    return false
  }
  const wake = useLoop(step)

  const reset = () => {
    if (!s.live) return
    s.held = null
    measure()
    s.homing = true
    wake()
  }
  const first = useRef(true)
  useEffect(() => {
    if (first.current) first.current = false
    else reset()
  }, [resetKey])

  useEffect(() => {
    if (!s.live) return
    s.calm = 0
    wake()
  }, [grip, gravity])

  useEffect(() => {
    const el = host.current
    if (!el || !enabled) return
    let from = [0, 0]
    const at = (e: MouseEvent) => {
      const r = el.getBoundingClientRect()
      s.px = e.clientX - r.left
      s.py = e.clientY - r.top
    }
    const card = (e: Event) => ([...el.children] as HTMLElement[]).find((c) => c.contains(e.target as Node))
    const down = (e: PointerEvent) => {
      const c = card(e)
      s.drop = s.moved = false
      if (!c || e.button || s.held || s.homing) return
      if ((e.target as Element).closest('input,textarea,select')) return
      at(e)
      from = [e.clientX, e.clientY]
      measure()
      const b = s.bodies.find((o) => o.el === c)
      if (!b) return
      const cs = Math.cos(b.a)
      const sn = Math.sin(b.a)
      const dx = s.px - b.x
      const dy = s.py - b.y
      s.gx = dx * cs + dy * sn
      s.gy = -dx * sn + dy * cs
      s.held = b
    }
    const move = (e: PointerEvent) => {
      if (!s.held) return
      at(e)
      // nothing falls until a card is really picked up
      if (!s.moved && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 4) return
      s.moved = s.live = true
      s.calm = 0
      wake()
    }
    const up = () => {
      if (!s.held) return
      const b = s.held
      s.held = null
      b.vx = clamp(b.vx, -1100, 1100)
      b.vy = clamp(b.vy, -1100, 1100)
      s.drop = s.moved
      s.calm = 0
      if (s.live) wake()
    }
    const click = (e: MouseEvent) => {
      if (s.drop && e.detail) {
        e.preventDefault()
        e.stopPropagation()
      }
      s.drop = false
    }
    const twice = (e: MouseEvent) => {
      if (!card(e)) reset()
    }
    const still = (e: Event) => e.preventDefault()
    const ro = new ResizeObserver(() => {
      if (!s.W || !el.clientWidth || (el.clientWidth === s.W && el.clientHeight === s.H)) return
      measure()
      if (s.live) {
        s.calm = 0
        wake()
      } else for (const b of s.bodies) Object.assign(b, { x: b.hx, y: b.hy })
    })
    ro.observe(el)
    el.addEventListener('pointerdown', down)
    el.addEventListener('click', click, true)
    el.addEventListener('dblclick', twice)
    el.addEventListener('dragstart', still)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      ro.disconnect()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('click', click, true)
      el.removeEventListener('dblclick', twice)
      el.removeEventListener('dragstart', still)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      for (const b of s.bodies) b.el.style.transform = b.el.style.zIndex = ''
      s.bodies = []
      s.held = null
      s.live = s.homing = false
    }
  }, [enabled, reduced])

  return (
    <div
      ref={host}
      className={className}
      data-antic=""
      style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', gap, justifyContent: 'center', alignContent: 'flex-end', ...style }}
    >
      {Children.map(children, (child) => (
        <div style={{ position: 'relative', flex: 'none', cursor: enabled ? 'grab' : undefined, touchAction: enabled ? 'none' : undefined, userSelect: 'none', WebkitUserSelect: 'none' }}>{child}</div>
      ))}
    </div>
  )
}
