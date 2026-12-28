import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { inWindow, prefersReducedMotion } from 'antics-ui/core'
import { KeystrokeFireworkShow } from 'antics-ui/keystroke-firework-show'
import { SnowPile } from 'antics-ui/snow-pile'
import { DemoPrompt } from '../../../packages/antics/src/demo-kit'
import { ANTICS, GROUPS, IN_SEASON, bySlug, type Antic } from './registry'
import { INSTALL, REPO } from './release'
import { People } from './People'
import { useTaste } from './taste'
import { AnticCard, Code, CopyButton, MiniCard, TopBar } from './ui'

const WRAP = `import { SnowPile } from 'antics-ui/snow-pile'

export function Composer() {
  return (
    // runs every year from 15 Dec to 5 Jan, then removes itself
    <SnowPile from="12-15" to="01-05">
      <PromptBox />
    </SnowPile>
  )
}`

/** The turn of the year takes over the home page by itself, and hands it back afterwards. */
const FIREWORKS = inWindow('12-27', '01-02')
const NEW_YEAR = inWindow('12-27', '01-04')
const PARTY = 'popper-string-pull cork-pop-button plate-smash-doorstep sparkler-heading-trace party-horn-tooltip confetti-lands-on-ui'.split(' ')
const BEST_NEW_YEAR = NEW_YEAR
  ? // in January the cleaning up comes first
    [...(new Date().getMonth() ? [] : ['confetti-broom-sweep']), ...PARTY]
      .map((slug) => bySlug.get(slug))
      .filter((a): a is Antic => !!a)
      .slice(0, 6)
  : []
/** Already leading the page, or not one to put in the window. */
const NOT_HERE = ['keystroke-firework-show', 'ball-drop-countdown']
const SHELF = IN_SEASON.filter((a) => !BEST_NEW_YEAR.includes(a) && !NOT_HERE.includes(a.slug)).slice(0, 6)

/** The year being welcomed: next year in December, this one once it has begun. */
const YEAR = String(new Date().getFullYear() + (new Date().getMonth() ? 1 : 0))

/** Fireworks on the prompt box. They write the year by themselves until someone clicks into the box. */
function NewYearShow() {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const input = box.current?.querySelector('input')
    if (!input || prefersReducedMotion()) return
    const timers: number[] = []
    const at = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms))
    const show = () => {
      timers.length = 0
      // the two spaces move the year to the middle of the sky
      const keys = [' ', ' ', ...YEAR]
      if (!document.hidden) {
        keys.forEach((data, i) => at(i * 190, () => input.dispatchEvent(new InputEvent('input', { data, bubbles: true }))))
        at(2500, () => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })))
      }
      at(9000, show)
    }
    const stop = () => timers.forEach(clearTimeout)
    at(900, show)
    input.addEventListener('focus', stop)
    return () => {
      stop()
      input.removeEventListener('focus', stop)
    }
  }, [])
  return (
    <div className="hero-demo party" ref={box}>
      <KeystrokeFireworkShow height={230} burstSize={innerWidth < 600 ? 0.95 : 1.4} style={{ width: 520, maxWidth: '100%' }}>
        <DemoPrompt placeholder="Type happy new year…" style={{ width: '100%' }} />
      </KeystrokeFireworkShow>
      <p className="hint">This is a real component. Every key you press is a firework, and Enter sets off the finale.</p>
    </div>
  )
}

export function Landing() {
  const { taste, flip } = useTaste()
  return (
    <>
      <TopBar />
      <main className="landing">
        <section className="hero">
          <span className="eyebrow">Open source · MIT · React</span>
          <h1>
            Components for the moments <em>your app forgets.</em>
          </h1>
          <p className="lede">
            Snow that piles up on your prompt box. A game for when the wifi drops. Confetti that lands on your buttons. Tiny, playful
            components that attach to your real UI, and stay out of the way.
          </p>
          <div className="cta">
            <Link className="btn primary" to="/discover">
              Browse {ANTICS.length} components
            </Link>
            <a className="btn" href={REPO}>
              View on GitHub
            </a>
            <span className="install">
              <code>{INSTALL}</code>
              <CopyButton text={INSTALL} />
            </span>
          </div>

          {FIREWORKS ? (
            <NewYearShow />
          ) : (
            <div className="hero-demo">
              <SnowPile style={{ width: 520, maxWidth: '100%' }}>
                <DemoPrompt placeholder="Roll the snow. Build a snowman…" style={{ width: '100%' }} />
              </SnowPile>
              <p className="hint">
                This is a real component. Roll the snow into balls, then stack them: two make a snowman, three add a scarf.
              </p>
            </div>
          )}
        </section>

        {BEST_NEW_YEAR.length > 0 && (
          <section className="block">
            <h2>Best for New Year</h2>
            <p className="sub">Poppers, fireworks and midnight customs from around the world. Play with them right here.</p>
            <div className="agrid">
              {BEST_NEW_YEAR.map((a) => (
                <AnticCard key={a.slug} antic={a} kept={taste.kept.includes(a.slug)} onKeep={() => flip('kept', a.slug)} />
              ))}
            </div>
          </section>
        )}

        {SHELF.length > 0 && (
          <section className="block">
            <h2>In season now</h2>
            <p className="sub">Give a component a date window and it turns up on time each year. These are in theirs today.</p>
            <div className="shelf-row">
              {SHELF.map((a) => (
                <MiniCard key={a.slug} antic={a} />
              ))}
            </div>
          </section>
        )}

        <section className="block">
          <h2>A moment for everything</h2>
          <p className="sub">Organised by when you would use them, not by what they look like.</p>
          <div className="cats">
            {GROUPS.map(({ id, title, blurb, items }) => (
              <Link className="cat" key={id} to={`/discover/c/${id}`}>
                <div className="cat-top">
                  <span className="cat-title">{title}</span>
                  <span className="count">{items.length}</span>
                </div>
                <p>{blurb}</p>
                <div className="cat-items">
                  {items
                    .filter((i) => i.slug !== 'ball-drop-countdown')
                    .slice(0, 4)
                    .map((i) => i.title)
                    .join(' · ')}
                  {items.length > 4 ? ` · +${items.length - 4} more` : ''}
                </div>
              </Link>
            ))}
          </div>
        </section>

        <People />

        <section id="start" className="block start">
          <div>
            <h2>Wrap it. Schedule it. Forget it.</h2>
            <p className="sub">
              Install once, import only what you use. Give a component a date window and it shows up on time each year and removes
              itself afterwards.
            </p>
            <ol className="steps">
              <li>
                <code>{INSTALL}</code>
              </li>
              <li>Wrap the element you want it to play on.</li>
              <li>
                Optionally add <code>from</code> and <code>to</code>.
              </li>
            </ol>
            <Link className="btn" to="/discover">
              See them all
            </Link>
          </div>
          <Code code={WRAP} />
        </section>
      </main>
      <footer className="footer">
        <span>
          antics · made by <a href="https://github.com/sumithprabhu">sumithprabhu</a> · MIT licensed
        </span>
        <a href={REPO}>GitHub</a>
      </footer>
    </>
  )
}
