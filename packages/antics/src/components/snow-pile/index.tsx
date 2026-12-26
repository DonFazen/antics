import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import {
  AnticHost,
  HeightMap,
  TAU,
  clamp,
  rand,
  useAnticCanvas,
  useEnabled,
  type AnticProps,
  type Frame,
} from '../../core'

export interface SnowPileProps extends AnticProps {
  /** The element snow should land on. */
  children: ReactNode
  /** Flakes per second. Default 16. */
  density?: number
  /** How deep the pile can get, in px. Default 18. */
  maxDepth?: number
  /** Biggest snowball radius, in px. Default 26. */
  maxBall?: number
  /** Snow colour. Default white. */
  color?: string
  /** Start with one snowman already built, to show what is possible. Default true. */
  snowman?: boolean
  /** Called when a stack becomes a snowman (2 balls) or gets its scarf (3). */
  onSnowman?: (balls: 2 | 3) => void
  className?: string
  style?: CSSProperties
}

/** Snow in the air: a drifting flake, or a loose bit knocked off something. */
interface Flake {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  /** 0 for a drifting flake, otherwise the pull of gravity. */
  g: number
}
interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  /** The ball this one is stacked on. */
  on: Ball | null
  held: boolean
  rest: boolean
  /** Seconds left of tumbling, during which it will not stack. */
  loose: number
  /** Rolled angle. */
  spin: number
  /** How dressed-up the snowman is, kept on the base ball: 0..1 face, 1..2 scarf. */
  man: number
}

const { abs, min, max, hypot, sign, sin, sqrt } = Math
const TOP = 170 // canvas reach above the element
const SIDE = 64 // to each side
const BELOW = 70 // and below, so balls can be seen falling off
const MAX_FLAKES = 180
const MAX_BALLS = 12
const GRAVITY = 900
const EDGE = 'rgba(120,150,190,.45)'

const ball = (x: number, y: number, r: number, on: Ball | null = null): Ball => ({
  x,
  y,
  vx: 0,
  vy: 0,
  r,
  on,
  held: false,
  rest: true,
  loose: 0,
  spin: 0,
  man: 0,
})

/**
 * Snow falls and piles up along the top edge of whatever you wrap. Move
 * through it to roll a snowball, or hold a ball to carry it. Balls are solid:
 * they shove and trip each other, never cover the element, and roll off its
 * ends. Stack two for a snowman, three for a scarf; a fourth is too many.
 */
export function SnowPile({
  children,
  density = 16,
  maxDepth = 18,
  maxBall = 26,
  color = '#fff',
  snowman = true,
  onSnowman,
  className,
  style,
  ...schedule
}: SnowPileProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    map: null as HeightMap | null,
    flakes: [] as Flake[],
    balls: [] as Ball[],
    spawn: 0,
    heap: { x: 0, size: 0 },
    sweep: 0,
    /** The ball this slide is rolling: one slide, one ball. */
    roll: undefined as Ball | undefined,
    idle: 0,
    wasDown: false,
    cursor: '',
  }).current

  /** Height of the drawn pile at canvas x. */
  const depth = (x: number) => {
    const m = s.map
    if (!m) return 0
    const j = clamp((x - SIDE) / m.step, 0, m.h.length - 1.001)
    const i = j | 0
    return profile(m.h, i) + (profile(m.h, i + 1) - profile(m.h, i)) * (j - i)
  }
  // depth is 0 at both ends and beyond, so this is only ever true over the element
  const onPile = (x: number, y: number) => depth(x) > 1.5 && y > TOP - depth(x) - 12 && y < TOP + 3
  const hit = (x: number, y: number) => s.balls.find((b) => hypot(x - b.x, y - b.y) < b.r + 6)
  const base = (b: Ball): Ball => (b.on ? base(b.on) : b)
  const tiers = (b: Ball): number => (b.on ? tiers(b.on) + 1 : 1)
  const isTop = (b: Ball) => !s.balls.some((o) => o.on === b)
  /** On the ground with nothing stacked on it. */
  const lone = (b: Ball) => b.rest && !b.on && isTop(b)
  /** Whatever was stacked on `b` starts falling. */
  const release = (b: Ball) => {
    for (const o of s.balls) {
      if (o.on === b) {
        o.on = null
        o.rest = false
      }
    }
  }

  /** Throw up a few loose bits of snow. */
  const puff = (x: number, y: number, n: number) => {
    while (n-- > 0 && s.flakes.length < MAX_FLAKES) {
      s.flakes.push({ x, y, vx: rand(-80, 80), vy: -rand(40, 150), r: rand(1.2, 2.8), g: GRAVITY })
    }
  }
  /** The whole stack slumps into a heap right where it stood. */
  const collapse = (b: Ball) => {
    const root = base(b)
    let size = 0
    s.balls = s.balls.filter((o) => {
      if (base(o) !== root) return true
      size += o.r * o.r
      puff(o.x, o.y, o.r * 0.4)
      return false
    })
    s.heap = { x: root.x - SIDE, size: min(size * 0.045, 34) }
  }
  /** Shove a ball sideways. A lone ball rolls away; a stack is tripped and tumbles apart. */
  const trip = (b: Ball, dir: number, power: number) => {
    const root = base(b)
    power = min(power + 60, 260)
    const stack = s.balls.filter((o) => base(o) === root)
    for (const o of stack) {
      if (o !== root) {
        o.on = null
        o.rest = false
        o.loose = 0.7
        o.vx = dir * power * rand(0.6, 1)
        o.vy = -rand(40, 150)
      }
    }
    root.vx = (dir * power) / stack.length
    root.man = 0
  }
  /** `a` is coming down onto `o` rather than hitting its side. */
  const above = (a: Ball, o: Ball) => isTop(o) && a.y < o.y - (a.r + o.r) * 0.5
  /** How close two balls may get if they overlap right now, otherwise 0. */
  const touching = (a: Ball, o: Ball) => {
    const reach = (a.r + o.r) * 0.92
    return a !== o && o.rest && hypot(o.x - a.x, o.y - a.y) < reach ? reach : 0
  }
  /** Add `area` px² of snow to a ball, up to the size limit. */
  const pack = (b: Ball, area: number) => {
    b.r = min(maxBall, sqrt(b.r * b.r + area / Math.PI))
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const span = w - SIDE * 2
    if (span <= 0) return
    if (!s.map || s.map.h.length !== max(2, Math.ceil(span / 4) + 1)) {
      const first = !s.map
      // start with a dusting so there is something to play with right away
      s.map = new HeightMap(span)
      for (let j = 0; j < s.map.h.length; j++) s.map.h[j] = maxDepth * (0.6 + sin(j / 9) / 4)
      if (first && snowman && span > 150) {
        const a = ball(SIDE + span * 0.82, 0, 13)
        const b = ball(a.x, 0, 9.5, a)
        s.balls.push(a, b, ball(a.x, 0, 6.5, b))
        a.man = 2
      }
      for (const b of s.balls) b.x = clamp(b.x, SIDE, SIDE + span)
    }
    const map = s.map
    const surface = (x: number) => TOP - depth(x)
    const over = (x: number) => x >= SIDE && x <= SIDE + span
    const floor = (b: Ball) => surface(b.x) - b.r + min(b.r * 0.15, depth(b.x))
    /** Keep a ball that is past the end of the element out of its corner and side. */
    const solid = (b: Ball) => {
      const dx = b.x - clamp(b.x, SIDE, SIDE + span)
      const dy = min(0, b.y - TOP)
      const d = hypot(dx, dy)
      if (!dx || d >= b.r) return
      const nx = dx / d
      const ny = dy / d
      b.x += nx * (b.r - d)
      b.y += ny * (b.r - d)
      const into = min(0, b.vx * nx + b.vy * ny)
      b.vx -= into * nx
      b.vy -= into * ny
    }
    /** Snow settles only where the pile is not already full, so heaps keep their shape. */
    const land = (lx: number, amount: number) => {
      if (map.at(lx) < maxDepth) map.add(lx, amount, 1e3)
    }
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = color

    const px = pointer.x
    const py = pointer.y
    const speed = hypot(pointer.vx, pointer.vy)
    const pressed = pointer.down && !s.wasDown
    s.wasDown = pointer.down

    if (!reduced) {
      /* falling flakes */
      s.spawn += dt * density
      while (s.spawn >= 1 && s.flakes.length < MAX_FLAKES) {
        s.spawn--
        s.flakes.push({ x: rand(0, w), y: -6, vx: 0, vy: rand(40, 70), r: rand(1.2, 2.8), g: 0 })
      }
      ctx.beginPath()
      for (let i = s.flakes.length - 1; i >= 0; i--) {
        const f = s.flakes[i]
        f.vy += f.g * dt
        f.y += f.vy * dt
        f.x += (f.g ? f.vx : sin(t * 1.3 + f.r * 40) * 14) * dt
        const lands = f.vy > 0 && over(f.x) && f.y >= surface(f.x)
        if (lands) land(f.x - SIDE, f.r * 0.7)
        if (lands || f.y > h + 4) {
          s.flakes.splice(i, 1)
          continue
        }
        ctx.moveTo(f.x + f.r, f.y)
        circle(ctx, f.x, f.y, f.r)
      }
      ctx.fill()

      /* press a ball to pick it up, or the snow to start a new one */
      const hot = hit(px, py)
      let held = s.balls.find((b) => b.held)
      if (pressed && !held) {
        if (hot) {
          release(hot)
          held = hot
        } else if (onPile(px, py) && s.balls.length < MAX_BALLS) {
          held = ball(px, py, 6)
          s.balls.push(held)
        }
        if (held) {
          held.held = true
          held.rest = false
          held.on = null
          held.man = 0
        }
      }
      const want = held ? 'grabbing' : hot ? 'grab' : ''
      if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want

      if (held) {
        /* carry it towards the pointer in small steps, so it cannot pass through anything */
        const n = 1 + ((hypot(px - held.x, py - held.y) / 6) | 0)
        const from = held.x
        for (let i = n; i > 0; i--) {
          held.x += (px - held.x) / i
          held.y += (py - held.y) / i
          if (over(held.x)) held.y = min(held.y, floor(held))
          else solid(held)
          for (const o of s.balls) {
            const reach = touching(held, o)
            if (!reach) continue
            if (above(held, o)) {
              held.y = o.y - sqrt(reach * reach - (held.x - o.x) ** 2)
              continue
            }
            const dir = sign(o.x - held.x) || 1
            const side = sqrt(reach * reach - (held.y - o.y) ** 2)
            if (lone(o)) {
              // a lone ball is pushed along in front
              o.x = held.x + dir * side
              o.vx = dir * min(300, abs(pointer.vx))
            } else {
              held.x = o.x - dir * side
              if ((px - held.x) * dir > 5) trip(o, dir, abs(pointer.vx))
            }
          }
        }
        if (over(held.x) && held.y > floor(held) - 5) {
          held.spin += (held.x - from) / held.r
          pack(held, map.take(held.x - SIDE, held.r + 6, dt * 8) * 4 + dt * 260)
        }
        held.vx = held.vy = 0
        if (!pointer.down) {
          held.held = false
          if (speed > 320) {
            // let go mid-swing: it flies. Otherwise it stays where you put it.
            held.vx = clamp(pointer.vx, -1400, 1400)
            held.vy = clamp(pointer.vy, -1400, 900)
          }
        }
        s.roll = undefined
      } else if (!pointer.down) {
        /* No button needed: sliding through the snow starts a ball, and that same ball
           stays with the cursor and grows until it pauses or leaves the snow. */
        const pace = abs(pointer.vx)
        const moving = pace > 15
        const dir = sign(pointer.vx)
        let r = s.roll
        if (r) r.vx *= 0.2 // it stops when the cursor does
        s.idle = moving ? 0 : s.idle + dt
        if (r && (!lone(r) || s.idle > 0.4 || py > TOP + 24 || py < r.y - 32)) r = undefined
        if (moving && !r) {
          r = s.balls.find(
            (b) => lone(b) && (b.x - px) * dir > -6 && abs(b.x - px) < b.r + 10 && py > b.y - 6 && py < TOP + 6,
          )
          s.sweep = !r && !hot && onPile(px, py) ? s.sweep + pace * dt : 0
          if (s.sweep > 24 && s.balls.length < MAX_BALLS) {
            r = ball(px, py, 5)
            s.balls.push(r)
          }
        }
        if (moving && r) r.vx = dir * clamp(((px - r.x) * dir + r.r * 0.8) / (dt + 0.001), 0, 1400)
        s.roll = r
      }

      /* balls on the ground roll, gather snow, bump each other and tip off the ends */
      const ground = s.balls.filter((b) => b.rest && !b.on)
      for (const b of ground) {
        const lx = b.x - SIDE
        const tip = b.r * 0.7
        if (lx < tip) b.vx -= 900 * dt
        else if (span - lx < tip) b.vx += 900 * dt
        const move = b.vx * dt
        b.x += move
        b.spin += move / b.r
        b.vx *= Math.exp(-9 * dt)
        if (isTop(b) && abs(move) > 0.1) {
          pack(b, map.take(b.x - SIDE, b.r + abs(move), min(1, abs(move) / 5)) * 2.4)
        }
        if (!over(b.x)) {
          // over the end: tip off and drop, however hard it was pushed
          release(b)
          b.rest = false
          b.vx = clamp(b.vx, -90, 90)
        }
      }
      for (const a of ground) {
        for (const b of ground) {
          const reach = touching(a, b)
          // the faster ball does the pushing; the mirrored pair is skipped
          if (!reach || !a.rest || abs(a.vx) < abs(b.vx)) continue
          const dir = sign(b.x - a.x) || 1
          const lap = (reach - hypot(b.x - a.x, b.y - a.y)) * dir
          const push = a.vx * dir
          if (isTop(b)) {
            // a lone ball gives way and takes most of the push
            b.x += lap
            if (push > 0) {
              b.vx = a.vx * 0.8
              a.vx *= 0.2
            }
          } else {
            a.x -= lap
            if (push > 30) trip(b, dir, push)
          }
        }
      }

      /* balls in the air: fall, stack, knock things over, land */
      for (const b of [...s.balls]) {
        if (b.held || b.rest || !s.balls.includes(b)) continue
        b.loose -= dt
        b.vy += GRAVITY * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.spin += (b.vx * dt) / b.r
        for (const o of s.balls) {
          const reach = touching(b, o)
          if (!reach) continue
          const dir = sign(o.x - b.x) || 1
          if (above(b, o) && b.vy > 0) {
            if (b.loose > 0) {
              // still tumbling: it glances off
              b.vx = -dir * 110
              continue
            }
            b.on = o
            b.vx = b.vy = 0
            b.rest = true
            const stack = tiers(b)
            if (stack > 3) collapse(b)
            else onSnowman?.(stack as 2 | 3)
          } else {
            if (abs(b.vx) > 90 && b.loose <= 0) trip(o, dir, abs(b.vx))
            b.x = o.x - dir * sqrt(max(0, reach * reach - (b.y - o.y) ** 2))
            b.vx *= -0.25
            continue
          }
          break
        }
        if (b.rest || !s.balls.includes(b)) continue
        if (!over(b.x)) solid(b)
        else if (b.vy > 0 && b.y >= floor(b)) {
          b.rest = true
          b.vx *= 0.6
          b.vy = 0
        }
        if (b.y - b.r > h) s.balls = s.balls.filter((o) => o !== b)
      }

      /* a collapsed snowman swells the pile where it stood */
      const step = s.heap.size * min(1, dt * 9)
      s.heap.size -= step
      for (let j = 0; j < map.h.length; j++) map.h[j] += step * Math.exp(-(((j * map.step - s.heap.x) / 26) ** 2))
      map.settle(dt)
    }

    /* resting balls sit on the pile or on the ball below (a few passes settle a whole stack) */
    for (let pass = 0; pass < 3; pass++) {
      for (const b of s.balls) {
        if (!b.rest) continue
        if (b.on) {
          b.x += (b.on.x - b.x) * min(1, dt * 10)
          b.y = b.on.y - (b.on.r + b.r) * 0.8
        } else if (!pass) b.y = floor(b)
      }
    }

    drawPile(ctx, map, span, color)

    for (const b of s.balls) {
      ctx.beginPath()
      circle(ctx, b.x, b.y, b.r)
      ctx.globalAlpha = max(0, (h - b.y) / 40) // fade out below; canvas ignores values over 1
      ctx.fill()
      ctx.stroke()
      if (lone(b)) {
        // one off-centre dent, so you can see it roll
        ctx.beginPath()
        ctx.arc(b.x, b.y, b.r * 0.6, b.spin, b.spin + 1)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
    /* two balls get a face and arms, a third earns the scarf */
    for (const head of s.balls) {
      const body = head.on
      if (!body || !head.rest || !isTop(head)) continue
      const root = base(head)
      root.man = min(tiers(head) - 1, root.man + dt * 2.5)
      dress(ctx, head, body, min(1, root.man), max(0, root.man - 1))
    }

    return reduced ? false : undefined
  }

  const { ref } = useAnticCanvas(draw, enabled)

  // Stop the press from selecting text or scrolling, but only when it lands on snow.
  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      const x = p.clientX - r.left
      const y = p.clientY - r.top
      if (hit(x, y) || onPile(x, y)) e.preventDefault()
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

const circle = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => ctx.arc(x, y, r, 0, TAU)

/** Drawn height of column j: lumpy, and rounded off towards both ends. */
function profile(h: Float32Array, j: number) {
  const e = min(1, min(j, h.length - 1 - j) / 5)
  return h[j] * e * e * (3 - 2 * e) * (0.84 + 0.11 * sin(j * 0.31))
}

function drawPile(ctx: CanvasRenderingContext2D, map: HeightMap, span: number, color: string) {
  const { h, step } = map
  ctx.beginPath()
  ctx.moveTo(SIDE, TOP + 1)
  for (let j = 0; j < h.length; j++) ctx.lineTo(SIDE + min(j * step, span), TOP + 1 - profile(h, j))
  ctx.fillStyle = color
  ctx.fill()
  // faint cool edge so white snow still reads on a light page
  ctx.strokeStyle = EDGE
  ctx.lineWidth = 1
  ctx.stroke()
}

/** Eyes, carrot, buttons and twig arms grow in with `k`, the scarf with `scarf` (both 0 → 1). */
function dress(ctx: CanvasRenderingContext2D, head: Ball, body: Ball, k: number, scarf: number) {
  const dot = (x: number, y: number, r: number) => {
    ctx.beginPath()
    circle(ctx, x, y, r * k)
    ctx.fill()
  }
  const u = head.r / 7
  ctx.fillStyle = '#243042'
  dot(head.x - 2.4 * u, head.y - 1.6 * u, u)
  dot(head.x + 2.4 * u, head.y - 1.6 * u, u)
  dot(body.x, body.y - body.r * 0.3, u)
  dot(body.x, body.y + body.r * 0.3, u)
  ctx.fillStyle = '#ff8a3d'
  ctx.beginPath()
  ctx.moveTo(head.x, head.y - 0.4 * u)
  ctx.lineTo(head.x + 8 * u, head.y + u)
  ctx.lineTo(head.x, head.y + 2 * u)
  ctx.fill()
  ctx.strokeStyle = '#7a5a3a'
  ctx.lineWidth = 1.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (const side of [-1, 1]) {
    const x = body.x + side * body.r * 0.9
    ctx.moveTo(x, body.y - 1)
    ctx.lineTo(x + side * 9 * u, body.y - 9 * u)
  }
  ctx.stroke()
  if (scarf > 0) {
    // wrapped round the neck, with one end hanging down
    const y = head.y + head.r * 0.72
    const half = head.r * 0.85 * scarf
    ctx.strokeStyle = '#e5484d'
    ctx.lineWidth = 3 * u
    ctx.beginPath()
    ctx.moveTo(head.x - half, y - u)
    ctx.quadraticCurveTo(head.x, y + 3 * u, head.x + half, y - u)
    ctx.moveTo(head.x - half * 0.5, y + u)
    ctx.lineTo(head.x - half * 0.75, y + (1 + 8 * scarf) * u)
    ctx.stroke()
  }
}
