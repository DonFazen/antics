import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface NinetiesHomepageModeProps extends AnticProps {
  /** The content that gets the old-homepage treatment. Links and forms keep working. */
  children: ReactNode
  /** Switch the mode on without finding the hidden switch (for a demo button). When set, your app decides: update it in `onOpenChange`. */
  open?: boolean
  /** The mode switched itself (hidden switch pressed, Escape). */
  onOpenChange?: (open: boolean) => void
  /** Night-sky colour behind the tiled stars. Default deep navy. */
  background?: string
  /** Body text colour. Default white. */
  color?: string
  /** Heading colour. Default yellow. */
  heading?: string
  /** Link colour. Default cyan. */
  link?: string
  /** Text of the scrolling banner under the content. */
  banner?: string
  /** Number the visitor counter starts from. Default 123. */
  visitors?: number
  /** Show the faint hidden switch in the bottom-right corner. Default true. */
  secret?: boolean
  className?: string
  style?: CSSProperties
}

const S = '[data-antic-90s]'
const RAINBOW = 'linear-gradient(90deg,#f33,#f90,#fe0,#3c3,#0cf,#36f,#c3f)'
const star = (c: string, at: string) => `radial-gradient(${c} 1px,transparent 1.6px) ${at}/38px 38px`

const css = (bg: string, fg: string, head: string, link: string) =>
  // the hidden switch, before and after
  '.antic-90s-sw{position:absolute;right:3px;bottom:2px;width:20px;height:20px;padding:0;border:0;background:none;color:inherit;font:13px/1 Georgia,serif;cursor:pointer;opacity:.3;transition:opacity .2s;z-index:3}' +
  '.antic-90s-sw:hover,.antic-90s-sw:focus-visible{opacity:1}' +
  // the page: tiled stars, serif, centred
  `${S}{background:${star('#fff', '0 0')},${star('#ff9', '19px 13px')},${star('#9ff', '9px 27px')},${bg}!important;color:${fg}!important;font-family:Times,serif!important;text-align:center!important;border-radius:0!important;box-shadow:none!important;border-image:linear-gradient(135deg,#fff,#667) 1!important}` +
  `${S}[data-antic-90s=""]{animation:antic-90s-load .6s steps(6)}${S}[data-antic-90s=r]{animation:antic-90s-fade .3s}` +
  '@keyframes antic-90s-load{0%{clip-path:inset(0 0 85% 0)}to{clip-path:inset(0)}}@keyframes antic-90s-fade{0%{opacity:0}}@keyframes antic-90s-scroll{to{transform:translateX(-100%)}}' +
  `${S} :where(*){font-family:inherit!important;border-radius:0!important;box-shadow:none!important;text-shadow:none!important;letter-spacing:normal!important}` +
  // flat panels become see-through with a bevelled edge
  `${S} :where(:not(button,input,select,textarea,img,svg,hr,canvas,video)){background:none!important;color:inherit!important;border-image:linear-gradient(135deg,#fff,#667) 1!important}` +
  `${S} :is(h1,h2,h3,h4,h5){color:${head}!important;font-style:italic!important;margin-left:auto!important;margin-right:auto!important}` +
  `${S} a{color:${link}!important;text-decoration:underline!important}${S} a:hover{color:#ff6bf3!important}` +
  `${S} :is(button,input,select,textarea){font:13px/1.2 sans-serif!important;color:#000!important}` +
  `${S} button{background:#c3c3c3!important;border:2px outset #f4f4f4!important;padding:3px 10px!important}${S} button:active{border-style:inset!important}` +
  `${S} :is(input,select,textarea){background:#fff!important;border:2px inset #f4f4f4!important}` +
  `${S} hr,${S} .antic-90s-hr{height:4px!important;border:0!important;margin:10px 0!important;background:${RAINBOW}!important}` +
  // our own footer: rainbow rule, scrolling banner, visitor counter
  `${S} .antic-90s-f{font-size:13px;line-height:1.5;padding:0 22px}` +
  `${S} .antic-90s-m{overflow:hidden;white-space:nowrap;color:${head}!important}` +
  `${S} .antic-90s-m>span{display:inline-block;padding-left:100%;animation:antic-90s-scroll 13s linear -3s infinite}${S} .antic-90s-m:hover>span{animation-play-state:paused}` +
  `${S} .antic-90s-c{background:#000!important;color:#4f4!important;border:2px inset #999!important;padding:2px 2px 2px 5px!important;font:700 13px/1 Courier,monospace!important;letter-spacing:3px!important;cursor:pointer}` +
  `${S} .antic-90s-sw{opacity:1;padding:0!important;font:12px/1 Georgia,serif!important}`

/**
 * A faint switch hides in the bottom-right corner. Press it and the wrapped
 * content is restyled as a 1990s personal homepage: tiled starry background,
 * centred serif text, underlined links, bevelled grey buttons, rainbow rules,
 * a scrolling banner and a visitor counter you can click up. Escape returns
 * to the present decade.
 */
export function NinetiesHomepageMode({
  children,
  open,
  onOpenChange,
  background = '#00003a',
  color = '#fff',
  heading = '#ffee33',
  link = '#3ff',
  banner = 'Welcome to my homepage!!! Sign the guestbook before you go ~ best viewed at 640 x 480 ~ last updated yesterday',
  visitors = 123,
  secret = true,
  className,
  style,
  ...schedule
}: NinetiesHomepageModeProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const [own, setOn] = useState(false)
  const on = open ?? own // the app decides when it passes `open`
  const [hits, setHits] = useState(0)
  const foot = useRef<HTMLDivElement | null>(null)
  const sw = useRef<HTMLButtonElement | null>(null)
  const change = useRef(onOpenChange)
  change.current = onOpenChange
  const live = enabled && on

  const toggle = (next: boolean) => {
    // the counter is about to disappear: keep focus somewhere sensible
    if (!next && foot.current?.contains(document.activeElement)) sw.current?.focus()
    setOn(next)
    change.current?.(next)
  }

  useEffect(() => {
    if (!live) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') toggle(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [live])

  return (
    <div className={className} style={{ position: 'relative', ...style }} data-antic="" {...(live && { 'data-antic-90s': reduced ? 'r' : '' })}>
      {enabled && <style>{css(background, color, heading, link)}</style>}
      {children}
      {live && (
        <div ref={foot} className="antic-90s-f">
          <div className="antic-90s-hr" />
          {reduced ? (
            <div className="antic-90s-m" style={{ whiteSpace: 'normal' }}>
              {banner}
            </div>
          ) : (
            <div className="antic-90s-m" style={{ textAlign: 'left' }}>
              <span>{banner}</span>
            </div>
          )}
          <div style={{ marginTop: 4 }}>
            You are visitor no.{' '}
            <button type="button" className="antic-90s-c" onClick={() => setHits((h) => h + 1)} aria-label="Visitor counter. Press to add one." title="Click me">
              {String(visitors + hits).padStart(6, '0')}
            </button>
          </div>
        </div>
      )}
      {enabled && (secret || live) && (
        <button
          ref={sw}
          type="button"
          className="antic-90s-sw"
          onClick={() => toggle(!on)}
          aria-pressed={live}
          aria-label="Secret switch: 1990s homepage mode"
          title={live ? 'Back to the present' : undefined}
        >
          π
        </button>
      )}
    </div>
  )
}
