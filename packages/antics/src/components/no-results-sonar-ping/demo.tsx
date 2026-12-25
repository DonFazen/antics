import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { NoResultsSonarPing } from './index'

const MISS = 'flamigo'
const NEAR = ['flamingo', 'flamenco', 'flaming', 'mango', 'fandango', 'lambing']

export default function Demo() {
  const [found, setFound] = useState('')
  return (
    <DemoStage style={{ padding: 16 }}>
      <NoResultsSonarPing query={MISS} terms={NEAR} onPick={setFound} style={{ width: 540, maxWidth: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 150 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--fg)' }}>{found ? `You picked “${found}”` : `No results for “${MISS}”`}</div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              {found ? 'This is where that search would run.' : 'Nearer blips are closer spellings.'}
            </div>
          </div>
          <DemoButton onClick={() => setFound('')}>Clear search</DemoButton>
        </div>
      </NoResultsSonarPing>
    </DemoStage>
  )
}
