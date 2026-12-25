# antics

**Components for the moments your app forgets.**

Tiny, playful React components for festivals, downtime, waiting, wins and
easter eggs. Each one attaches to your real UI (snow piles up on *your* prompt
box, confetti lands on *your* buttons) and stays out of the way.

```bash
npm install antics
```

```tsx
import { SnowPile } from 'antics/snow-pile'

// Runs every year from 15 Dec to 5 Jan, then removes itself.
<SnowPile from="12-15" to="01-05">
  <PromptBox />
</SnowPile>
```

## What "lightweight" means here

Every component keeps to the same rules:

| Rule | Limit |
| --- | --- |
| Size | ≤ 5 kB minified + gzipped, including the shared core it uses |
| Dependencies | 0 besides React |
| Assets and network | 0 files, 0 requests; everything is drawn in code |
| Idle cost | No frames while nothing moves, the tab is hidden or it is off screen |
| In the way | Never: the wrapped element keeps every click, focus and keystroke |
| Reduced motion | A still version under `prefers-reduced-motion` |
| Clean exit | Unmounting removes everything it added |

## Every component accepts

| Prop | Type | What it does |
| --- | --- | --- |
| `active` | `boolean` | Turn it off without unmounting. |
| `from`, `to` | `"MM-DD"` | A yearly date window. It may wrap past new year. |

Import one component at a time (`antics/snow-pile`) or from the root
(`import { SnowPile } from 'antics'`); the package is tree-shakeable either way.

## Repository layout

```
packages/antics/          the library
  src/core/               shared layer: canvas loop, height map, scheduling
  src/components/<slug>/  index.tsx · meta.ts · demo.tsx
  scripts/                gen (index), build
apps/web/                 the site: landing page and component browser
```

## Develop

```bash
npm install
npm run dev        # the site, running straight off the library source
npm run typecheck
npm run build      # library to packages/antics/dist, site to apps/web/dist
```

To add a component, read [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT
