import { useState, type CSSProperties } from 'react'
import { DemoNav, DemoStage } from '../../demo-kit'
import { PullCordLamp } from './index'

const LIGHT = { '--panel': '#fffaf0', '--border': '#e3d6bd', '--fg': '#33291c', '--muted': '#7d6e58' } as CSSProperties
const DARK = { '--panel': '#161a26', '--border': '#262c3d', '--fg': '#d5dbea', '--muted': '#717b93' } as CSSProperties

export default function Demo() {
  const [on, setOn] = useState(false)
  return (
    <DemoStage
      style={{
        ...(on ? LIGHT : DARK),
        height: 380,
        justifyContent: 'flex-start',
        position: 'relative',
        borderRadius: 'inherit',
        background: on ? '#f1e4cb' : '#0a0c13',
        transition: 'background .25s',
      }}
    >
      <div style={{ position: 'absolute', left: '9%', top: 150, maxWidth: '44%', color: 'var(--fg)' }}>
        <div style={{ fontSize: 28, fontWeight: 700 }}>{on ? 'Good to see you' : 'Who turned that off?'}</div>
        <div style={{ color: 'var(--muted)', marginTop: 8, lineHeight: 1.5 }}>The reading room is open all night. Mind the lamp.</div>
      </div>
      <PullCordLamp on={on} onToggle={setOn} at={0.9} style={{ width: 620, maxWidth: '100%', zIndex: 1 }}>
        <DemoNav items={['Shelves', 'Loans']} style={{ width: '100%' }} />
      </PullCordLamp>
    </DemoStage>
  )
}
