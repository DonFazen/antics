import type { CSSProperties } from 'react'
import { DemoStage } from '../../demo-kit'
import { DigitBreakout404 } from './index'

const link: CSSProperties = {
  color: 'var(--fg)',
  fontSize: 13,
  fontWeight: 600,
  textDecoration: 'none',
  padding: '6px 11px',
  border: '1px solid var(--border)',
  borderRadius: 99,
  background: 'var(--panel-2)',
}

export default function Demo() {
  return (
    <DemoStage style={{ padding: 16 }}>
      <DigitBreakout404
        reveal={
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            <span style={{ width: '100%', textAlign: 'center', fontSize: 13 }}>Maybe you were looking for</span>
            <a href="#docs" style={link}>
              Docs
            </a>
            <a href="#pricing" style={link}>
              Pricing
            </a>
            <a href="#changelog" style={link}>
              Changelog
            </a>
          </div>
        }
        style={{
          width: 540,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: '14px 16px 12px',
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--muted)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 100, color: 'var(--fg)', fontSize: 14, fontWeight: 600 }}>
            Page not found
          </div>
          <a href="#home" style={{ ...link, background: 'var(--accent)', color: 'var(--accent-fg)', borderColor: 'transparent' }}>
            Go home
          </a>
          <a href="#search" style={link}>
            Search
          </a>
        </div>
      </DigitBreakout404>
    </DemoStage>
  )
}
