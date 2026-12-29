import { FacePit } from 'antics-ui/face-pit'
import { useEffect, useState } from 'react'
import { REPO } from './release'

interface Person {
  name: string
  src?: string
  href: string
}

/** Shown until the list arrives, and if it never does. */
const FIRST: Person[] = ['sumithprabhu', 'MalcolmChen97', 'shi1720'].map((name) => ({ name, src: `https://github.com/${name}.png?size=240`, href: `https://github.com/${name}` }))
const PLUS = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M0 0h100v100H0z" fill="#ece7da"/><path d="M50 32v36M32 50h36" stroke="#a79f8c" stroke-width="7" stroke-linecap="round"/></svg>',
)}`

/** Everyone with a commit in the repo, as bouncy balls in a box, with a place kept for the next one. */
export function People() {
  const [people, setPeople] = useState(FIRST)
  useEffect(() => {
    fetch('/api/people')
      .then((r) => (r.ok ? r.json() : []))
      .then((list: Person[]) => list.length && setPeople(list))
      .catch(() => {})
  }, [])
  return (
    <section id="people" className="block">
      <h2>They helped make antics better</h2>
      <p className="sub">
        Everyone whose work is in antics. Grab a face and throw it, or click it to say hello. There is room for you:{' '}
        <a href={`${REPO}/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22`}>start with an easy one</a>.
      </p>
      <FacePit
        size={84}
        height={320}
        people={[...people, { name: 'You?', src: PLUS, href: `${REPO}/blob/main/CONTRIBUTING.md` }]}
        style={{ maxWidth: 760, margin: '28px auto 0', border: '1px solid var(--border)', borderRadius: 20, background: 'var(--panel-2)' }}
      />
      <ul className="names">
        {people.map((p) => (
          <li key={p.name}>
            <a href={p.href}>{p.name}</a>
          </li>
        ))}
      </ul>
    </section>
  )
}
