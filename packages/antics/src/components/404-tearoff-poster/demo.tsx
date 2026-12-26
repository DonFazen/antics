import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { TearoffPoster404 } from './index'

const tabs = ['Home', 'Recipes', 'Shop', 'Search', 'Help', 'Contact'].map((label) => ({ label, href: `#${label.toLowerCase()}` }))

export default function Demo() {
  const [went, setWent] = useState('')
  return (
    <DemoStage style={{ minHeight: 380, padding: '12px 12px 0', justifyContent: 'flex-start', gap: 8 }}>
      <div
        onClick={(e) => {
          // the preview has nowhere to go, so it only says where you would land
          const a = (e.target as Element).closest('a')
          if (!a || e.defaultPrevented) return
          e.preventDefault()
          setWent(a.textContent ?? '')
        }}
      >
        <TearoffPoster404 tabs={tabs} width={256} />
      </div>
      <div style={{ fontSize: 14, color: 'var(--muted)' }}>{went ? `Opening ${went}…` : 'Take a tab to get back on track.'}</div>
    </DemoStage>
  )
}
