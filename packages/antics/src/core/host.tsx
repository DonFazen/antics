import type { CSSProperties, ReactNode, RefObject } from 'react'

export interface HostProps {
  canvasRef: RefObject<HTMLCanvasElement | null>
  /** Ref to the wrapper element, when the component needs to measure it. */
  hostRef?: RefObject<HTMLDivElement | null>
  /**
   * How far the canvas reaches outside the wrapped element, in px:
   * one number for all sides or `[top, right, bottom, left]`.
   */
  bleed?: number | [number, number, number, number]
  /** Draw behind the children instead of in front. */
  behind?: boolean
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

/**
 * Wraps your element and lays a click-through canvas over it.
 * The wrapped element keeps every click, focus and keystroke.
 */
export function AnticHost({ canvasRef, hostRef, bleed = 0, behind, className, style, children }: HostProps) {
  const [t, r, b, l] = typeof bleed === 'number' ? [bleed, bleed, bleed, bleed] : bleed
  return (
    <div ref={hostRef} className={className} style={{ position: 'relative', ...style }} data-antic="">
      {children}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: -t,
          left: -l,
          width: `calc(100% + ${l + r}px)`,
          height: `calc(100% + ${t + b}px)`,
          pointerEvents: 'none',
          zIndex: behind ? -1 : 1,
        }}
      />
    </div>
  )
}

/** A click-through canvas pinned over the whole viewport, for page-level antics. */
export function AnticOverlay({ canvasRef, zIndex = 9999 }: { canvasRef: RefObject<HTMLCanvasElement | null>; zIndex?: number }) {
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-antic=""
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex }}
    />
  )
}
