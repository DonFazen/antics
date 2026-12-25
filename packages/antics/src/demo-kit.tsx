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
