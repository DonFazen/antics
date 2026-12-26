import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PosterTab {
  label: string
  href: string
}

export interface TearoffPoster404Props extends AnticProps {
  /** Your own picture in the middle of the poster, instead of the lost page. */
  children?: ReactNode
  /** Tear-off tabs. They are real links: a click works without tearing. */
  tabs?: PosterTab[]
  /** Big word at the top. Default `"MISSING"`. */
  heading?: string
  /** Line under the picture. */
  text?: string
  /** Called when a tab has been torn off. Return `false` to stop it from opening the link. */
  onTear?: (tab: PosterTab) => boolean | void
  /** Poster width in px. Default 250. */
  width?: number
  /** Paper colour. Default `"#fbf3dc"`. */
  paperColor?: string
  /** Ink colour. Default `"#2a2430"`. */
  inkColor?: string
  /** Pin colour. Default `"#e8413c"`. */
  pinColor?: string
  /** Milliseconds before a torn tab grows back. Default 4000. */
  regrow?: number
  className?: string
  style?: CSSProperties
}

const TABS: PosterTab[] = [
  { label: 'Home', href: '/' },
  { label: 'Search', href: '/search' },
  { label: 'Help', href: '/help' },
  { label: 'Contact', href: '/contact' },
]
const B = 60
const TH = 84 // tab height
const NEED = 44 // px of pull that rips a tab off

interface Tab {
  mode: 'on' | 'held' | 'off' | 'fall' | 'gone'
  /** How far the tear has gone, 0 to 1, and which corner still holds. */
  rip: number
  side: number
  x: number
  y: number
  a: number
  va: number
  vx: number
  vy: number
  t: number
  /** Where the hand holds it, from its top left, and where the pull began. */
  gx: number
  gy: number
  px: number
  py: number
}

const ragged = (n: number, top: number, deep: number) =>
  Array.from({ length: n + 1 }, (_, i) => `${((i / n) * 100).toFixed(1)}% ${top + ((i * 7) % 5) * deep * 0.25}px`).join(',')

/**
 * A "missing" poster for the page that is not there, pinned up with a fringe
 * of tear-off tabs. Pull a tab: the paper rips across, comes away in your
 * hand, flutters down, and its link opens.
 */
export function TearoffPoster404({
  children,
  tabs = TABS,
  heading = 'MISSING',
  text = 'Last seen at this address. Answers to “404”.',
  onTear,
  width = 250,
  paperColor = '#fbf3dc',
  inkColor = '#2a2430',
  pinColor = '#e8413c',
  regrow = 4000,
  className,
  style,
  ...schedule
}: TearoffPoster404Props) {
  const enabled = useEnabled(schedule)
  const poster = useRef<HTMLDivElement | null>(null)
  const row = useRef<HTMLElement | null>(null)
  const s = useRef({ tabs: [] as Tab[], a: 0, va: 0, bits: [] as number[][], moved: false }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const sheet = poster.current
    const links = row.current?.querySelectorAll('a')
    if (!sheet || !links) return false
    let busy = false
    let tug = 0
    links.forEach((el, i) => {
      const t = (s.tabs[i] ??= { mode: 'on', rip: 0, side: 1, x: 0, y: 0, a: 0, va: 0, vx: 0, vy: 0, t: 0, gx: 0, gy: 0, px: 0, py: 0 })
      const tw = el.offsetWidth
      const lean = ((i * 37) % 5) - 2 // tabs never hang quite straight
      if (t.mode === 'on') {
        t.rip = reduced ? 0 : lerp(t.rip, 0, 1 - Math.exp(-dt * 9))
        t.va += ((lean * 0.012 - t.a) * 260 - t.va * 9) * dt
        if (reduced) t.a = lean * 0.012
        else t.a += t.va * dt
        t.x = t.y = 0
        if (t.rip > 0.01 || Math.abs(t.va) > 0.02) busy = true
      } else if (t.mode === 'held') {
        busy = true
        const dx = pointer.x - t.px
        const dy = pointer.y - t.py
        t.rip = clamp((Math.max(0, dy) + Math.abs(dx) * 0.6) / NEED, 0, 1)
        t.side = Math.abs(dx) > 3 ? Math.sign(dx) : t.side
        t.a = lerp(t.a, clamp(-dx * 0.008, -0.5, 0.5) - t.side * t.rip * 0.34, Math.min(1, dt * 24))
        tug += (t.px - w / 2) * t.rip * 0.00022
        if (t.rip >= 1) {
          t.mode = 'off'
          t.va = -t.side * 5
          t.t = 0
          s.va -= Math.sign(t.px - w / 2 || 1) * 1.1
          for (let k = 0; k < 9 && !reduced; k++) s.bits.push([pointer.x + rand(-tw / 2, tw / 2), pointer.y - t.gy + rand(-4, 4), rand(-70, 70), rand(-130, -10), rand(0, 6), rand(0.5, 1)])
        }
      }
      if (t.mode === 'off') {
        // in the hand: it trails and swings from where it is held
        busy = true
        t.x = pointer.x - t.px
        t.y = pointer.y - t.py
        t.va += (-t.a * 90 - t.va * 6 - pointer.vx * 0.02) * dt
        t.a += t.va * dt
        t.vx = pointer.vx
        t.vy = pointer.vy
      } else if (t.mode === 'fall') {
        busy = true
        t.t += dt
        // paper: slides from side to side on its way down
        t.vx += (Math.cos(t.t * 5.5) * 260 - t.vx * 2.4) * dt
        t.vy += (900 - t.vy * 4.2) * dt
        t.x += t.vx * dt
        t.y += t.vy * dt
        t.a = lerp(t.a, Math.sin(t.t * 5.5) * 0.7, Math.min(1, dt * 5))
        if (t.t > 1.15 || reduced) {
          t.mode = 'gone'
          t.t = 0
          const tab = tabs[i]
          if (tab && onTear?.(tab) !== false) {
            s.moved = false
            el.click()
          }
        }
      } else if (t.mode === 'gone') {
        t.t += dt
        busy = true
        if (t.t * 1000 > regrow || (reduced && t.t > 0)) Object.assign(t, { mode: 'on', rip: 0, a: 0, va: 0, t: 0 })
      }
      const free = t.mode === 'off' || t.mode === 'fall'
      el.style.transformOrigin = free ? `${t.gx}px ${t.gy}px` : t.side > 0 ? '100% 0' : '0 0'
      el.style.transform = `translate(${t.x.toFixed(1)}px,${(t.y + (free ? 0 : t.rip * 5)).toFixed(1)}px) rotate(${t.a.toFixed(3)}rad)`
      el.style.opacity = t.mode === 'gone' ? '0' : t.mode === 'fall' ? String(clamp((1.15 - t.t) * 4, 0, 1)) : '1'
      el.style.zIndex = free || t.mode === 'held' ? '3' : ''
      const zig = free ? 5 : 5 * t.rip
      el.style.clipPath = zig > 0.2 ? `polygon(${ragged(9, 0, zig)},100% 100%,0 100%)` : ''
      el.style.boxShadow = free ? '0 8px 14px #0005' : ''
    })

    // the sheet swings on its pin
    s.va += ((tug - s.a) * 120 - s.va * 4.5) * dt
    if (reduced) s.a = 0
    else s.a += s.va * dt
    if (Math.abs(s.va) + Math.abs(s.a) > 0.003) busy = true
    sheet.style.transform = `rotate(${(s.a - 0.012).toFixed(4)}rad)`

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = paperColor
    s.bits = s.bits.filter((b) => (b[5] -= dt) > 0)
    for (const b of s.bits) {
      b[3] += 420 * dt
      b[0] += b[2] * dt
      b[1] += b[3] * dt
      b[4] += dt * 8
      ctx.save()
      ctx.globalAlpha = Math.min(1, b[5] * 3)
      ctx.translate(b[0], b[1])
      ctx.rotate(b[4])
      ctx.fillRect(-2.5, -1.5, 5, 3)
      ctx.restore()
    }
    return (busy && !reduced) || s.bits.length > 0 || s.tabs.some((t) => t.mode === 'held' || t.mode === 'off')
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (enabled) s.va = 0.5
    s.tabs = []
    wake()
  }, [enabled])

  const paper = `linear-gradient(100deg,#fff6,#0000 30%,#0000000d 60%,#0000 75%),${paperColor}`
  return (
    <AnticHost canvasRef={ref} bleed={[0, B, B, B]} className={className} style={{ width, maxWidth: '100%', ...style }}>
      <div ref={poster} style={{ position: 'relative', transformOrigin: '50% 14px', color: inkColor, fontFamily: 'Georgia,"Times New Roman",serif', textAlign: 'center', filter: 'drop-shadow(0 8px 14px #0006)' }}>
        <div style={{ background: paper, padding: '26px 16px 12px', borderRadius: '2px 2px 0 0' }}>
          <div style={{ font: '900 36px/1 Impact,"Arial Black",system-ui,sans-serif', letterSpacing: '.04em' }}>{heading}</div>
          <div style={{ margin: '12px auto 10px', height: 118, border: `2px solid ${inkColor}`, background: '#0000000f', display: 'grid', placeItems: 'center' }}>
            {children ?? (
              <svg width="78" height="98" viewBox="0 0 78 98" role="img" aria-label="A sad lost page" fill="none" stroke={inkColor} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 5h44l22 22v66H6Z" fill="#fff" />
                <path d="M50 5v22h22Z" fill="#d9d2c0" />
                <circle cx="27" cy="46" r="4" fill={inkColor} />
                <circle cx="51" cy="46" r="4" fill={inkColor} />
                <path d="M20 37l10-4M58 37l-10-4M29 66c5-8 15-8 20 0" />
                <path d="M55 53c5 6 5 10 1 10s-5-4-1-10Z" fill="#6bb7ff" stroke="none" />
                <path d="M18 80h30" stroke="#b9b2a2" />
              </svg>
            )}
          </div>
          <div style={{ fontSize: 14, lineHeight: 1.35 }}>{text}</div>
        </div>
        <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: 5, width: 18, height: 18, marginLeft: -9, borderRadius: '50%', background: `radial-gradient(circle at 34% 30%,#fffc,#fff0 40%),radial-gradient(circle at 60% 70%,#0006,#0000 60%),${pinColor}`, boxShadow: '1px 5px 5px #0006' }} />
        <nav ref={row} aria-label="Take a tab" style={{ display: 'flex', height: TH }}>
          {tabs.map((t, i) => (
            <div key={t.href + t.label} style={{ flex: 1, position: 'relative', minWidth: 0 }}>
              <span aria-hidden="true" style={{ position: 'absolute', inset: '-1px 0 auto', height: 9, background: paperColor, clipPath: `polygon(0 0,100% 0,${ragged(9, 3, 6).split(',').reverse().join(',')})` }} />
              <a
                href={t.href}
                draggable={false}
                onPointerDown={(e) => {
                  const tab = s.tabs[i]
                  if (e.button || !tab || tab.mode !== 'on') return
                  e.currentTarget.setPointerCapture(e.pointerId)
                  const c = ref.current!.getBoundingClientRect()
                  const r = e.currentTarget.getBoundingClientRect()
                  Object.assign(tab, { mode: 'held', px: e.clientX - c.left, py: e.clientY - c.top, gx: e.clientX - r.left, gy: e.clientY - r.top })
                  tab.side = tab.gx > r.width / 2 ? -1 : 1
                  s.moved = false
                  wake()
                }}
                onPointerMove={(e) => {
                  const tab = s.tabs[i]
                  if (e.buttons && tab && tab.rip > 0.15) s.moved = true
                }}
                onLostPointerCapture={() => {
                  const tab = s.tabs[i]
                  if (!tab) return
                  if (tab.mode === 'held') tab.mode = 'on'
                  else if (tab.mode === 'off') {
                    s.moved = true
                    tab.mode = 'fall'
                    tab.t = 0
                  }
                  wake()
                }}
                onClick={(e) => {
                  if (s.moved) e.preventDefault() // the link opens when the tab lands
                  s.moved = false
                }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'grid',
                  placeItems: 'center',
                  writingMode: 'vertical-rl',
                  font: '700 14px system-ui,sans-serif',
                  color: inkColor,
                  textDecoration: 'none',
                  background: `linear-gradient(90deg,#0000001f,#0000 14%,#fff5 50%,#0000 86%,#0000001f),${paperColor}`,
                  borderLeft: i ? '1px dashed #0004' : 0,
                  borderTop: '1px dashed #0004',
                  boxSizing: 'border-box',
                  overflow: 'hidden',
                  cursor: 'grab',
                  touchAction: 'none',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                }}
              >
                {t.label}
              </a>
            </div>
          ))}
        </nav>
      </div>
    </AnticHost>
  )
}
