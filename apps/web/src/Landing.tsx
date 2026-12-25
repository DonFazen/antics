import { Link } from 'react-router-dom'
import { SnowPile } from 'antics/snow-pile'
import { DemoPrompt } from '../../../packages/antics/src/demo-kit'
import { ANTICS, GROUPS, IN_SEASON } from './registry'
import { Code, CopyButton, MiniCard, TopBar } from './ui'

const WRAP = `import { SnowPile } from 'antics/snow-pile'

export function Composer() {
  return (
    // runs every year from 15 Dec to 5 Jan, then removes itself
    <SnowPile from="12-15" to="01-05">
      <PromptBox />
    </SnowPile>
  )
}`

export function Landing() {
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
            <span className="install">
              <code>npm install antics</code>
              <CopyButton text="npm install antics" />
            </span>
          </div>

          <div className="hero-demo">
            <SnowPile style={{ width: 520, maxWidth: '100%' }}>
              <DemoPrompt placeholder="Roll the snow. Build a snowman…" style={{ width: '100%' }} />
            </SnowPile>
            <p className="hint">
              This is a real component. Roll the snow into balls, then stack them: two make a snowman, three add a scarf.
            </p>
          </div>
        </section>

        {IN_SEASON.length > 0 && (
          <section className="block">
            <h2>In season now</h2>
            <p className="sub">Give a component a date window and it turns up on time each year. These are in theirs today.</p>
            <div className="shelf-row wrap">
              {IN_SEASON.slice(0, 6).map((a) => (
                <MiniCard key={a.slug} antic={a} />
              ))}
            </div>
          </section>
        )}

        <section className="block">
          <h2>A moment for everything</h2>
          <p className="sub">Organised by when you would use them, not by what they look like.</p>
          <div className="cats">
            {GROUPS.map(({ category, items }) => (
              <Link className="cat" key={category.id} to={`/discover/c/${category.id}`}>
                <div className="cat-top">
                  <span className="cat-title">{category.title}</span>
                  <span className="count">{items.length}</span>
                </div>
                <p>{category.blurb}</p>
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

        <section id="start" className="block start">
          <div>
            <h2>Wrap it. Schedule it. Forget it.</h2>
            <p className="sub">
              Install once, import only what you use. Give a component a date window and it shows up on time each year and removes
              itself afterwards.
            </p>
            <ol className="steps">
              <li>
                <code>npm install antics</code>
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
        <span>antics · MIT licensed</span>
        <a href="https://github.com/sumithprabhu/antics">GitHub</a>
      </footer>
    </>
  )
}
