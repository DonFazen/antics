import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { ZeroHoop404 } from './index'

const links = [
  { label: 'Home', href: '#home' },
  { label: 'Recipes', href: '#recipes' },
  { label: 'Search', href: '#search' },
  { label: 'Help', href: '#help' },
]

export default function Demo() {
  const [went, setWent] = useState('')
  return (
    <DemoStage style={{ minHeight: 380, padding: '20px 12px 14px' }}>
      <div
        style={{ width: '100%' }}
        onClick={(e) => {
          // the preview has nowhere to go, so it only says where you would land
          const a = (e.target as Element).closest('a')
          if (!a || e.defaultPrevented) return
          e.preventDefault()
          setWent(a.textContent ?? '')
        }}
      >
        <ZeroHoop404 links={links} size={150}>
          <div style={{ color: 'var(--muted)', fontSize: 15 }}>{went ? `Opening ${went}…` : 'That page is not here. Shoot for one of these.'}</div>
        </ZeroHoop404>
      </div>
    </DemoStage>
  )
}
