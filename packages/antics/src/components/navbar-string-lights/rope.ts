/**
 * A tiny verlet rope: a chain of points joined by fixed-length links, some of
 * them pinned in place. Positions live in typed arrays so stepping allocates
 * nothing.
 */
export interface Rope {
  /** Number of points. */
  n: number
  /** Length of every link, in px. */
  rest: number
  x: Float32Array
  y: Float32Array
  /** Previous position; `x - px` is the velocity verlet carries forward. */
  px: Float32Array
  py: Float32Array
  /** 1 = pinned. */
  pin: Uint8Array
}

export function makeRope(n: number, rest: number): Rope {
  return {
    n,
    rest,
    x: new Float32Array(n),
    y: new Float32Array(n),
    px: new Float32Array(n),
    py: new Float32Array(n),
    pin: new Uint8Array(n),
  }
}

/**
 * Advance the rope by one step of `h` seconds. Call it with a fixed `h`
 * (the caller keeps the accumulator): an even step is what lets the rope
 * settle to a true standstill instead of trembling with the frame rate.
 * Returns the furthest any point moved, to tell when the rope is at rest.
 */
export function stepRope(r: Rope, h: number, gravity: number, drag = 1.3, iterations = 6): number {
  const { n, rest, x, y, px, py, pin } = r
  const keep = Math.exp(-drag * h)
  const fall = gravity * h * h
  for (let i = 0; i < n; i++) {
    if (pin[i]) continue
    const vx = (x[i] - px[i]) * keep
    const vy = (y[i] - py[i]) * keep
    px[i] = x[i]
    py[i] = y[i]
    x[i] += vx
    y[i] += vy + fall
  }
  for (let k = 0; k < iterations; k++) {
    for (let i = 0; i < n - 1; i++) {
      const a = pin[i]
      const b = pin[i + 1]
      if (a && b) continue
      const dx = x[i + 1] - x[i]
      const dy = y[i + 1] - y[i]
      const d = Math.hypot(dx, dy) || 1e-4
      const pull = (d - rest) / d
      const wa = a ? 0 : b ? 1 : 0.5
      const wb = b ? 0 : a ? 1 : 0.5
      x[i] += dx * pull * wa
      y[i] += dy * pull * wa
      x[i + 1] -= dx * pull * wb
      y[i + 1] -= dy * pull * wb
    }
  }
  let moved = 0
  for (let i = 0; i < n; i++) moved = Math.max(moved, Math.abs(x[i] - px[i]) + Math.abs(y[i] - py[i]))
  return moved
}
