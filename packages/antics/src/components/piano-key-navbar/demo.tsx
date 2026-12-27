import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { PianoKeyNavbar } from './index'

const PAGES: Record<string, string> = {
  Home: 'Piano lessons in the old bakery on Mill Street.',
  Lessons: 'Half an hour, any age, any level, biscuits after.',
  Studio: 'Two uprights, one grand and very patient neighbours.',
  Prices: 'First lesson free. After that, $25 each.',
  Contact: 'Ring the bell twice, we may be playing.',
}

export default function Demo() {
  const [page, setPage] = useState('Home')
  return (
    <DemoStage style={{ minHeight: 380, paddingTop: 70 }}>
      <PianoKeyNavbar
        current={page}
        items={Object.keys(PAGES).map((label) => ({ label, onClick: () => setPage(label) }))}
        style={{ width: 600, maxWidth: '100%' }}
      />
      <div style={{ textAlign: 'center', minHeight: 74 }}>
        <div style={{ fontSize: 24, fontWeight: 800 }}>{page}</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>{PAGES[page]}</div>
      </div>
    </DemoStage>
  )
}
