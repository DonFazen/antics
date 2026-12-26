import { useEffect, useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { UploadPhotoDevelop } from './index'

/** A fake job: uneven progress for about `seconds`, a pause at 100%, then again. */
function useProgress(seconds: number, first = 0.3): [number, () => void] {
  const [run, setRun] = useState(0)
  const [value, setValue] = useState(first)
  useEffect(() => {
    let v = run ? 0 : first
    let rest = 0
    setValue(v)
    const id = setInterval(() => {
      if (v >= 1) return ++rest > 8 ? setRun((r) => r + 1) : undefined
      v = Math.min(1, v + Math.random() / seconds)
      setValue(v)
    }, 500)
    return () => clearInterval(id)
  }, [run, seconds, first])
  return [value, () => setRun((r) => r + 1)]
}

/** A picture drawn in code: a lake at dusk. */
function Lake() {
  return (
    <svg width="246" height="164" viewBox="0 0 246 164" role="img" aria-label="Lake at dusk" style={{ display: 'block', borderRadius: 2, maxWidth: '100%' }}>
      <defs>
        <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#27306b" />
          <stop offset=".45" stopColor="#e0607e" />
          <stop offset=".62" stopColor="#ffc46b" />
        </linearGradient>
        <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb36b" />
          <stop offset="1" stopColor="#253a74" />
        </linearGradient>
      </defs>
      <rect width="246" height="164" fill="url(#dusk)" />
      <circle cx="160" cy="84" r="17" fill="#fff2c2" />
      <path d="M0 78 34 52 62 74 98 38 140 82 172 62 214 88 246 70v34H0z" fill="#5a3f7d" />
      <path d="M0 94 40 76 90 96 130 84 190 98 246 86v20H0z" fill="#38295d" />
      <rect y="102" width="246" height="62" fill="url(#lake)" />
      <path d="M138 108h44M146 116h30M132 125h52M150 134h22" stroke="#ffe9b8" strokeWidth="2.5" strokeLinecap="round" opacity=".8" />
      <path d="M58 128q18 12 40 0l-5-3H63z" fill="#20162f" />
      <path d="M78 124V96l17 25z" fill="#fff" />
      <path d="M0 164v-34q12 6 16 34M14 164q2-26 16-30-4 14-2 30M226 164q-2-34 20-42v42" fill="#1a1230" />
    </svg>
  )
}

export default function Demo() {
  const [value, restart] = useProgress(24, 0.35)
  return (
    <DemoStage style={{ padding: 12, gap: 12 }}>
      <UploadPhotoDevelop value={value} label="Uploading lake.jpg">
        <Lake />
      </UploadPhotoDevelop>
      <div style={{ display: 'flex', gap: 18, alignItems: 'center', fontSize: 14, color: 'var(--muted)' }}>
        <span style={{ minWidth: 170 }}>{value >= 1 ? 'lake.jpg uploaded' : `Uploading lake.jpg, ${Math.round(value * 100)}%`}</span>
        <DemoButton onClick={restart}>Restart</DemoButton>
      </div>
    </DemoStage>
  )
}
