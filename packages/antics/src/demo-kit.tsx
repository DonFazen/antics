/**
 * Tiny fake-app pieces for demos. Not part of the published package.
 * They only use the site's CSS variables:
 *   --bg --panel --panel-2 --border --fg --muted --accent --accent-fg --radius
 */
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'

const panel: CSSProperties = {
  background: 'var(--panel)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius)',
  color: 'var(--fg)',
}

/** Centers demo content and gives it room to breathe. */
export function DemoStage({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div
      style={{
        width: '100%',
        minHeight: 320,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        padding: 24,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {children}
    </div>
  )
}

export function DemoCard({ title, children, style }: { title?: string; children?: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ ...panel, padding: 18, width: 300, maxWidth: '100%', boxSizing: 'border-box', ...style }}>
      {title && <div style={{ fontWeight: 600, marginBottom: 6 }}>{title}</div>}
      <div style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.5 }}>{children}</div>
    </div>
  )
}

export function DemoButton({ style, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      style={{
        font: 'inherit',
        fontWeight: 600,
        fontSize: 14,
        padding: '9px 16px',
        borderRadius: 10,
        border: '1px solid transparent',
        background: 'var(--accent)',
        color: 'var(--accent-fg)',
        cursor: 'pointer',
        ...style,
      }}
    />
  )
}

/** A chat-style prompt box: the classic thing for stuff to pile up on. */
export function DemoPrompt({ placeholder = 'Ask anything…', style }: { placeholder?: string; style?: CSSProperties }) {
  return (
    <div
      style={{
        ...panel,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '12px 12px 12px 16px',
        width: 460,
        maxWidth: '100%',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      <input
        placeholder={placeholder}
        aria-label="Demo prompt"
        style={{
          flex: 1,
          minWidth: 0,
          font: 'inherit',
          fontSize: 15,
          color: 'var(--fg)',
          background: 'transparent',
          border: 0,
          outline: 'none',
        }}
      />
      <DemoButton aria-label="Send" style={{ padding: '7px 12px' }}>
        ↑
      </DemoButton>
    </div>
  )
}

export function DemoNav({ items = ['Home', 'Docs', 'Pricing', 'Blog'], style }: { items?: string[]; style?: CSSProperties }) {
  return (
    <nav
      style={{
        ...panel,
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        padding: '10px 16px',
        width: 460,
        maxWidth: '100%',
        boxSizing: 'border-box',
        fontSize: 14,
        ...style,
      }}
    >
      <span style={{ fontWeight: 700 }}>acme</span>
      <span style={{ flex: 1 }} />
      {items.map((item) => (
        <span key={item} style={{ color: 'var(--muted)' }}>
          {item}
        </span>
      ))}
    </nav>
  )
}

/** A dozen made-up people with drawn portraits, for demos that need faces. */
export const DEMO_PEOPLE = 'Ines Moreau,Tom Okafor,Mei Tanaka,Raj Patel,Lena Vogt,Sam Reyes,Aiko Mori,Omar Haddad,Nia Mensah,Leo Rossi,Priya Nair,Finn Larsen'.split(',').map((name, i) => {
  const at = (list: string) => '#' + list.split(' ')[i]
  const skin = at('f6cfb0 8a5638 f3d0ac b97a50 fadcc6 d79c70 f5d3b3 c68a5e 7a4a30 ecb98f b5764c fbdcc8')
  const hair = at('7a3b1d 1c1512 22181a 17120f e0b050 3b2417 2b1b2c 1b1614 1a1210 5a3218 17110f c9632e')
  const wall = at('ffb199 9ad1ff ffd98a b9e6c9 cdbcff ffc2d6 a8e0e6 ffe0a6 c5e1a5 b7c8ff ffc9a3 b2dfdb')
  const top = at('2d6cdf ef5b5b 2a9d6f f0a202 6a4cc3 14788a e4572e 34495e d81e5b 208b5d 7b2d8b 2b59c3')
  const long = `<path d="M22 50c-3-32 59-32 56 0l3 30H67V50H33v30H19z" fill="${hair}"/>`
  const back = i % 2 ? '' : long
  const fringe = ['M27 45c2-26 44-26 46 0-9-9-15-12-23-13-7 5-15 8-23 13z', 'M27 44c0-28 46-28 46 0l-4-9c-12-4-26-4-38 0z', 'M26 47c0-29 48-29 48 0-8-7-20-8-24-8s-16 1-24 8z'][i % 3]
  const extra = i % 4 === 3 ? `<path d="M34 58c2 20 30 20 32 0-3 6-9 5-16 5s-13 1-16-5z" fill="${hair}"/>` : i % 5 === 2 ? '<g fill="none" stroke="#2a2a35" stroke-width="2"><circle cx="41" cy="50" r="6.500"/><circle cx="59" cy="50" r="6.500"/><path d="M47.500 50h5"/></g>' : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M0 0h100v100H0z" fill="${wall}"/>${back}<path d="M12 104c2-26 20-28 38-28s36 2 38 28z" fill="${top}"/><path d="M42 66h16v13q-8 7-16 0z" fill="${skin}"/><ellipse cx="50" cy="51" rx="21" ry="23" fill="${skin}"/>${extra}<g fill="#22202a"><circle cx="41" cy="50" r="2.400"/><circle cx="59" cy="50" r="2.400"/></g><path d="M42 60q8 8 16 0" fill="none" stroke="#7d2f2a" stroke-width="2.500" stroke-linecap="round"/><path d="${fringe}" fill="${hair}"/></svg>`
  return { name, src: `data:image/svg+xml,${encodeURIComponent(svg)}` }
})
