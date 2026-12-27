import { useState, type ReactNode } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { RetroWindowChrome } from './index'

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <div style={{ padding: 16, background: 'var(--panel-2)', border: '1px solid var(--border)', color: 'var(--fg)', fontSize: 14, lineHeight: 1.5 }}>
    <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>{title}</h3>
    <div style={{ color: 'var(--muted)' }}>{children}</div>
  </div>
)

export default function Demo() {
  const [open, setOpen] = useState(true)
  return (
    <DemoStage style={{ minHeight: 380, padding: '14px 20px' }}>
      <RetroWindowChrome open={open} onOpenChange={setOpen} style={{ width: 640, maxWidth: '100%', minHeight: 300, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 14, alignContent: 'center', padding: 10, boxSizing: 'border-box' }}>
        <Card title="Garden diary">The tomatoes are in. The snails have been informed.</Card>
        <Card title="Weather">14 degrees, light rain, one smug duck.</Card>
        <Card title="Shopping">Twine, slug traps, biscuits, more biscuits.</Card>
      </RetroWindowChrome>
      <DemoButton onClick={() => setOpen(!open)}>{open ? 'Back to today' : 'Boot it up'}</DemoButton>
    </DemoStage>
  )
}
