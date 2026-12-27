import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { SpinCoinAvatar } from './index'

export default function Demo() {
  const [side, setSide] = useState('front')
  return (
    <DemoStage style={{ minHeight: 380, paddingTop: 130, paddingBottom: 14, overflow: 'hidden' }}>
      <DemoCard style={{ width: 320, paddingTop: 0 }}>
        <SpinCoinAvatar size={132} backText="Tails" onLand={setSide} style={{ margin: '-58px auto 26px' }}>
          <svg viewBox="0 0 100 100" aria-hidden="true" style={{ width: '100%', height: '100%', display: 'block' }}>
            <path fill="#59b6a7" d="M0 0h100v100H0z" />
            <path fill="#27324f" d="M12 100q4-28 38-28t38 28z" />
            <path fill="#c98a63" d="M41 58h18v18q-9 8-18 0z" />
            <path fill="#3a2030" d="M24 78V44q0-26 26-26t26 26v34q-8 4-14-4H38q-6 8-14 4z" />
            <ellipse cx="50" cy="47" rx="17" ry="21" fill="#dfa079" />
            <path fill="#3a2030" d="M31 44q2-20 21-20 16 0 17 20-14-2-20-12-6 10-18 12z" />
            <circle cx="43" cy="49" r="2.2" />
            <circle cx="57" cy="49" r="2.2" />
            <path stroke="#8c3b3b" strokeWidth="2.2" fill="none" strokeLinecap="round" d="M44 58q6 5 12 0" />
          </svg>
        </SpinCoinAvatar>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--fg)', fontWeight: 700, fontSize: 18 }}>Ines Duarte</div>
          <div>Settles every argument at work</div>
          <div style={{ marginTop: 12, color: 'var(--fg)', fontWeight: 600 }}>{side === 'front' ? 'Heads' : 'Tails'}</div>
        </div>
      </DemoCard>
    </DemoStage>
  )
}
