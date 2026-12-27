import { Link } from 'react-router-dom'
import { BallDropCountdown } from 'antics-ui/ball-drop-countdown'
import { inWindow } from 'antics-ui/core'
import { SnowPile } from 'antics-ui/snow-pile'
import { DemoPrompt } from '../../../packages/antics/src/demo-kit'
import { ANTICS, GROUPS, IN_SEASON, bySlug, type Antic } from './registry'
import { INSTALL, ON_NPM, REPO } from './release'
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
const COUNTDOWN = inWindow('12-27', '01-01')
const NEW_YEAR = inWindow('12-27', '01-04')
const PARTY = 'popper-string-pull keystroke-firework-show cork-pop-button plate-smash-doorstep sparkler-heading-trace party-horn-tooltip'.split(' ')
const BEST_NEW_YEAR = NEW_YEAR
  ? // in January the cleaning up comes first
    [...(new Date().getMonth() ? [] : ['confetti-broom-sweep']), ...PARTY]
      .map((slug) => bySlug.get(slug))
      .filter((a): a is Antic => !!a)
      .slice(0, 6)
  : []
const SHELF = IN_SEASON.filter((a) => !BEST_NEW_YEAR.includes(a)).slice(0, 6)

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
            {ON_NPM ? (
              <span className="install">
                <code>{INSTALL}</code>
                <CopyButton text={INSTALL} />
              </span>
            ) : (
              <a className="btn" href={REPO}>
                View on GitHub
              </a>
            )}
          </div>

          {COUNTDOWN ? (
            <div className="hero-demo party">
              <BallDropCountdown style={{ width: 520, maxWidth: '100%' }}>
                <DemoPrompt placeholder="What will you build next year?" style={{ width: '100%' }} />
              </BallDropCountdown>
              <p className="hint">This is a real component, counting down to your midnight. Drag the ball to rehearse.</p>
            </div>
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
            <div className="shelf-row wrap">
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
              {ON_NPM ? 'Install once, import only what you use.' : 'The npm package is on its way. This is all it will take.'} Give a component a date window and it shows up on time each year and removes
              itself afterwards.
            </p>
            <ol className="steps">
              {ON_NPM && (
                <li>
                  <code>{INSTALL}</code>
                </li>
              )}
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
