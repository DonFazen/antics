import { useEffect, useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { RouteBarComet } from './index'

const PAGES = ['Home', 'Docs', 'Pricing', 'Blog']

export default function Demo() {
  const [run, setRun] = useState(0)
  const [page, setPage] = useState(0)
  const [target, setTarget] = useState(1)
  const [value, setValue] = useState(0)
  const [exact, setExact] = useState(true)
  const loading = value < 1

  // A fake navigation: about 8 s of uneven loading, the new page for 2.5 s, then the next link.
  useEffect(() => {
    let v = 0
    let rest = 0
    setValue(0)
    const id = setInterval(() => {
      if (v >= 1) {
        if (++rest > 25) {
          setTarget((t) => (t + 1) % PAGES.length)
          setRun((r) => r + 1)
        }
        return
      }
      v = Math.min(1, v + 0.004 + Math.random() * 0.017)
      if (v >= 1) setPage(target)
      setValue(v)
    }, 100)
    return () => clearInterval(id)
  }, [run, target])

  const go = (i: number) => {
    setTarget(i)
    setRun((r) => r + 1)
  }
  const line = (w: string) => <div style={{ height: 10, width: w, borderRadius: 5, background: 'var(--panel-2)', marginTop: 12 }} />

  return (
    <DemoStage>
      <div
        style={{
          width: 520,
          maxWidth: '100%',
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
          color: 'var(--fg)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 12px', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
          <span style={{ fontWeight: 700, marginRight: 'auto' }}>acme</span>
          {PAGES.map((name, i) => (
            <button
              key={name}
              type="button"
              onClick={() => go(i)}
              style={{
                font: 'inherit',
                padding: '3px 8px',
                borderRadius: 6,
                border: 0,
                cursor: 'pointer',
                background: i === (loading ? target : page) ? 'var(--panel-2)' : 'transparent',
                color: i === page ? 'var(--fg)' : 'var(--muted)',
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div style={{ position: 'relative', height: 190, padding: '26px 22px', boxSizing: 'border-box' }}>
          <RouteBarComet position="absolute" loading={loading} value={exact ? value : undefined} zIndex={1} />
          <div style={{ fontWeight: 600, fontSize: 18 }}>{PAGES[page]}</div>
          <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
            {loading ? `Loading ${PAGES[target]}… sweep just under the bar` : 'Page loaded. The bar is already gone.'}
          </div>
          {line('92%')}
          {line('78%')}
          {line('85%')}
          {line('40%')}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <DemoButton onClick={() => go((page + 1) % PAGES.length)}>Restart</DemoButton>
        <DemoButton
          aria-pressed={exact}
          onClick={() => setExact((on) => !on)}
          style={{ background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}
        >
          Progress: {exact ? 'known' : 'unknown'}
        </DemoButton>
      </div>
    </DemoStage>
  )
}
