import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useParams, useSearchParams } from 'react-router-dom'
import { ANTICS, CATEGORIES, GROUPS, IN_SEASON, NEW, TAGS, bySlug, related, search, sorted, type Antic, type Sort } from './registry'
import { AnticCard, Badges, Code, MiniCard, Preview, Tags, TopBar } from './ui'

const PAGE = 12

/* ---------- sidebar ---------- */

const remembered = (): Record<string, boolean> => {
  try {
    return JSON.parse(localStorage.getItem('antics:groups') ?? '{}')
  } catch {
    return {}
  }
}

function Sidebar({ slug, category }: { slug?: string; category?: string }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(remembered)
  const needle = q.trim()
  const here = category ?? (slug ? bySlug.get(slug)?.category : undefined)

  const toggle = (id: string, value: boolean) => {
    const next = { ...open, [id]: value }
    setOpen(next)
    try {
      localStorage.setItem('antics:groups', JSON.stringify(next))
    } catch {
      /* private mode: the state just is not remembered */
    }
  }

  return (
    <aside className="sidebar">
      <details open={typeof window === 'undefined' || window.innerWidth > 880 || (!slug && !category)}>
        <summary>Browse components</summary>
        <input
          className="search"
          type="search"
          placeholder={`Filter ${ANTICS.length} components…`}
          aria-label="Filter components"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <NavLink end to="/discover" className="side-all">
          All components <span className="count">{ANTICS.length}</span>
        </NavLink>
        {GROUPS.map(({ category: c, items }) => {
          const shown = needle ? search(needle, items) : items
          if (!shown.length) return null
          // a filter opens everything; otherwise the current group, then whatever you left open
          const isOpen = needle ? true : (open[c.id] ?? c.id === here)
          return (
            <div className="side-group" key={c.id}>
              <button type="button" className="side-title" aria-expanded={isOpen} onClick={() => toggle(c.id, !isOpen)}>
                <span className="caret" aria-hidden="true">
                  ›
                </span>
                {c.title}
                <span className="count">{shown.length}</span>
              </button>
              {isOpen && (
                <>
                  {shown.map((a) => (
                    <NavLink key={a.slug} to={`/discover/${a.slug}`}>
                      {a.title}
                      {a.isNew && <span className="dot" title="New" />}
                    </NavLink>
                  ))}
                  <NavLink to={`/discover/c/${c.id}`} end className="side-more">
                    View all {items.length} →
                  </NavLink>
                </>
              )}
            </div>
          )
        })}
        {needle && !GROUPS.some((g) => search(needle, g.items).length) && <p className="side-empty">Nothing matches “{q}”.</p>}
      </details>
    </aside>
  )
}

/* ---------- browse ---------- */

function Shelf({ title, items, to }: { title: string; items: Antic[]; to?: string }) {
  if (!items.length) return null
  return (
    <section className="shelf">
      <div className="shelf-head">
        <h2>{title}</h2>
        {to && <Link to={to}>View all {items.length} →</Link>}
      </div>
      <div className="shelf-row">
        {items.slice(0, 8).map((a) => (
          <MiniCard key={a.slug} antic={a} />
        ))}
      </div>
    </section>
  )
}

function Browse({ category, tag }: { category?: string; tag?: string }) {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const sort = (params.get('sort') as Sort) || 'featured'
  const show = params.get('show') ?? ''
  const [limit, setLimit] = useState(PAGE)
  const cat = CATEGORIES.find((c) => c.id === category)

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const results = useMemo(() => {
    let list = ANTICS
    if (category) list = list.filter((a) => a.category === category)
    if (tag) list = list.filter((a) => a.tags.includes(tag))
    if (show === 'season') list = list.filter((a) => a.inSeason)
    if (show === 'new') list = list.filter((a) => a.isNew)
    return q.trim() ? search(q, list) : sorted(list, sort)
  }, [category, tag, q, sort, show])

  useEffect(() => setLimit(PAGE), [category, tag, q, sort, show])
  useEffect(() => {
    document.title = `${cat?.title ?? (tag ? `#${tag}` : 'Discover')} · antics`
  }, [cat, tag])

  const filtered = !!(q || show || category || tag)
  const heading = cat?.title ?? (tag ? `#${tag}` : 'Discover')

  return (
    <>
      <h1>{heading}</h1>
      <p className="lede small">
        {cat?.blurb ??
          (tag
            ? `Components tagged “${tag}”.`
            : `${ANTICS.length} playful components for ${GROUPS.length} kinds of moment. Every preview on this page is live, so go ahead and poke them.`)}
      </p>

      <div className="filters">
        <input
          className="search big"
          type="search"
          placeholder="Search by name, tag or moment…"
          aria-label="Search components"
          value={q}
          onChange={(e) => set('q', e.target.value)}
        />
        <select aria-label="Sort" value={sort} onChange={(e) => set('sort', e.target.value === 'featured' ? '' : e.target.value)} disabled={!!q.trim()}>
          <option value="featured">Featured</option>
          <option value="new">Newest</option>
          <option value="az">A to Z</option>
        </select>
      </div>
      <div className="chiprow">
        <NavLink end to="/discover" className="fchip">
          All <span>{ANTICS.length}</span>
        </NavLink>
        {GROUPS.map(({ category: c, items }) => (
          <NavLink key={c.id} to={`/discover/c/${c.id}`} className="fchip">
            {c.title} <span>{items.length}</span>
          </NavLink>
        ))}
      </div>
      <div className="chiprow">
        {IN_SEASON.length > 0 && (
          <button type="button" className={`fchip${show === 'season' ? ' active' : ''}`} onClick={() => set('show', show === 'season' ? '' : 'season')}>
            In season now <span>{IN_SEASON.length}</span>
          </button>
        )}
        {NEW.length > 0 && (
          <button type="button" className={`fchip${show === 'new' ? ' active' : ''}`} onClick={() => set('show', show === 'new' ? '' : 'new')}>
            New <span>{NEW.length}</span>
          </button>
        )}
        {TAGS.slice(0, 10).map(({ tag: t }) => (
          <NavLink key={t} to={`/discover/tag/${encodeURIComponent(t)}`} className="fchip quiet">
            #{t}
          </NavLink>
        ))}
      </div>

      {!filtered && (
        <>
          <Shelf title="In season now" items={IN_SEASON} to="/discover?show=season" />
          <Shelf title="New" items={NEW} to="/discover?show=new" />
        </>
      )}

      <div className="result-head">
        <h2>{filtered ? `${results.length} component${results.length === 1 ? '' : 's'}` : 'All components'}</h2>
        {(q || show) && (
          <button type="button" className="copy" onClick={() => setParams({}, { replace: true })}>
            Clear filters
          </button>
        )}
      </div>
      {results.length ? (
        <div className="agrid">
          {results.slice(0, limit).map((a) => (
            <AnticCard key={a.slug} antic={a} />
          ))}
        </div>
      ) : (
        <p className="empty">
          Nothing matches. Try a moment like <b>loading</b>, <b>404</b> or <b>diwali</b>, or <Link to="/discover">see everything</Link>.
        </p>
      )}
      {results.length > limit && (
        <button type="button" className="btn more" onClick={() => setLimit((n) => n + PAGE)}>
          Show {Math.min(PAGE, results.length - limit)} more <span className="muted">· {results.length - limit} left</span>
        </button>
      )}
    </>
  )
}

/* ---------- detail ---------- */

function Detail({ antic }: { antic: Antic }) {
  const siblings = ANTICS.filter((a) => a.category === antic.category)
  const i = siblings.indexOf(antic)
  const prev = siblings[i - 1]
  const next = siblings[i + 1]
  const more = related(antic)
  const usage = `import { ${antic.name} } from 'antics/${antic.slug}'\n\n${antic.usage}`

  useEffect(() => {
    document.title = `${antic.title} · antics`
    window.scrollTo(0, 0)
  }, [antic])

  return (
    <article className="detail">
      <Link className="crumb" to={`/discover/c/${antic.category}`}>
        {antic.categoryTitle}
      </Link>
      <h1>{antic.title}</h1>
      <p className="lede small">{antic.description}</p>
      <div className="chips">
        <Badges antic={antic} />
        {antic.season && (
          <span className="chip" title={`${antic.season.from} to ${antic.season.to}`}>
            {antic.season.label}
          </span>
        )}
        <Tags tags={antic.tags} link />
      </div>

      <Preview antic={antic} />

      <h2>Install</h2>
      <Code code="npm install antics" plain />

      <h2>Use</h2>
      <Code code={usage} />
      {antic.season && (
        <p className="note">
          Suggested window: <code>from="{antic.season.from}"</code> <code>to="{antic.season.to}"</code> ({antic.season.label}).
        </p>
      )}

      <h2>Props</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Prop</th>
              <th>Type</th>
              <th>Default</th>
              <th>What it does</th>
            </tr>
          </thead>
          <tbody>
            {antic.props.map((p) => (
              <tr key={p.name}>
                <td>
                  <code>{p.name}</code>
                </td>
                <td>
                  <code className="type">{p.type}</code>
                </td>
                <td>{p.default ? <code>{p.default}</code> : <span className="muted">–</span>}</td>
                <td>{p.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Good to know</h2>
      <ul className="notes">
        <li>
          <b>You play by:</b> {antic.interaction.join(', ')}.
        </li>
        <li>
          <b>With reduced motion:</b> {antic.reducedMotion}
        </li>
        <li>Your element keeps every click, focus and keystroke.</li>
      </ul>

      {more.length > 0 && (
        <>
          <h2>Related</h2>
          <div className="shelf-row">
            {more.map((a) => (
              <MiniCard key={a.slug} antic={a} />
            ))}
          </div>
        </>
      )}

      <nav className="pager">
        {prev ? <Link to={`/discover/${prev.slug}`}>← {prev.title}</Link> : <span />}
        {next ? <Link to={`/discover/${next.slug}`}>{next.title} →</Link> : <span />}
      </nav>
    </article>
  )
}

export function Discover() {
  const { slug, category, tag } = useParams()
  const antic = slug ? bySlug.get(slug) : undefined
  return (
    <>
      <TopBar />
      <div className="shell">
        <Sidebar slug={slug} category={category} />
        <main className="content">
          {slug && !antic ? (
            <>
              <h1>Not found</h1>
              <p className="lede small">
                There is no component called “{slug}”. <Link to="/discover">See all components.</Link>
              </p>
            </>
          ) : antic ? (
            <Detail antic={antic} key={antic.slug} />
          ) : (
            <Browse category={category} tag={tag} key={`${category}:${tag}`} />
          )}
        </main>
      </div>
    </>
  )
}
