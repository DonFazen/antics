import { useId, useMemo } from 'react'
import { controlsFor, withProps, type Control } from './controls'
import type { Antic } from './registry'
import type { TweakState } from './tweak'
import { CopyButton } from './ui'

/** Splits a CSS colour into what the browser's picker can show and its opacity. */
function split(color: unknown): { hex: string; alpha: number } {
  const c = String(color ?? '')
  const rgb = c.match(/^rgba?\(([^)]+)\)/i)?.[1].split(/[\s,/]+/).filter(Boolean).map(Number)
  if (rgb && rgb.length >= 3) return { hex: `#${rgb.slice(0, 3).map((n) => n.toString(16).padStart(2, '0')).join('')}`, alpha: rgb[3] ?? 1 }
  if (/^#[\da-f]{3}$/i.test(c)) return { hex: `#${[...c.slice(1)].map((x) => x + x).join('')}`, alpha: 1 }
  if (/^#[\da-f]{6}/i.test(c)) return { hex: c.slice(0, 7), alpha: 1 }
  return { hex: '#97a1b5', alpha: 1 }
}

function join(hex: string, alpha: number) {
  if (alpha >= 1) return hex
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

function Swatch({ value, label, onChange }: { value: unknown; label: string; onChange: (v: string) => void }) {
  const { hex, alpha } = split(value)
  return <input type="color" className="swatch" aria-label={label} title={String(value ?? hex)} value={hex} onChange={(e) => onChange(join(e.target.value, alpha))} />
}

function Field({ control: c, value, set }: { control: Control; value: unknown; set: (v: unknown, restart: boolean) => void }) {
  const id = useId()
  const body = () => {
    switch (c.kind) {
      case 'color':
        return (
          <span className="tw-row">
            <Swatch value={value} label={c.label} onChange={(v) => set(v, false)} />
            <code>{String(value ?? 'automatic')}</code>
          </span>
        )
      case 'colors': {
        const list = value as string[]
        return (
          <span className="tw-row">
            {list.map((v, i) => (
              <Swatch key={i} value={v} label={`${c.label} ${i + 1}`} onChange={(n) => set(list.map((o, j) => (j === i ? n : o)), false)} />
            ))}
            {!c.fixed && (
              <>
                {list.length > 1 && (
                  <button type="button" className="tw-mini" aria-label={`Remove the last of ${c.label}`} onClick={() => set(list.slice(0, -1), true)}>
                    −
                  </button>
                )}
                {list.length < 8 && (
                  <button type="button" className="tw-mini" aria-label={`Add to ${c.label}`} onClick={() => set([...list, list[0]], true)}>
                    +
                  </button>
                )}
              </>
            )}
          </span>
        )
      }
      case 'range':
        return (
          <span className="tw-row">
            <input
              id={id}
              type="range"
              min={c.min}
              max={c.max}
              step={c.step}
              value={typeof value === 'number' ? value : (c.min + c.max) / 2}
              onChange={(e) => set(Number(e.target.value), true)}
            />
            <output htmlFor={id}>{typeof value === 'number' ? value : 'auto'}</output>
          </span>
        )
      case 'toggle':
        return <input id={id} type="checkbox" className="tw-switch" checked={!!value} onChange={(e) => set(e.target.checked, true)} />
      case 'choice':
        return (
          <select
            id={id}
            value={String(value ?? c.options[0])}
            onChange={(e) => set(c.options.find((o) => String(o) === e.target.value), true)}
          >
            {c.options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        )
      case 'text':
        return <input id={id} type="text" maxLength={c.name === 'photo' ? 2000 : 120} placeholder={c.name === 'photo' ? 'Image link' : undefined} value={String(value ?? '')} onChange={(e) => set(e.target.value, false)} />
      case 'texts': {
        const list = value as string[]
        return (
          <span className="tw-row">
            {list.map((v, i) => (
              <input key={i} type="text" maxLength={20} aria-label={`${c.label} ${i + 1}`} value={v} onChange={(e) => set(list.map((o, j) => (j === i ? e.target.value : o)), false)} />
            ))}
          </span>
        )
      }
    }
  }
  return (
    <div className="tw-field" data-prop={c.name} title={c.help}>
      <label htmlFor={id}>{c.label}</label>
      {body()}
    </div>
  )
}

export function Customise({ antic, tweaks }: { antic: Antic; tweaks: TweakState }) {
  const { values, base } = tweaks
  const controls = useMemo(() => controlsFor(antic, base), [antic, base])
  if (!controls.length) return null
  const changed = Object.keys(values).length
  return (
    <section className="tweaks" aria-label="Customise">
      <div className="tweaks-head">
        <h2>Customise</h2>
        <span className="tw-actions">
          {changed > 0 && (
            <button type="button" className="copy" onClick={tweaks.clear}>
              Undo changes
            </button>
          )}
          <CopyButton label="Copy code" text={`import { ${antic.name} } from 'antics-ui/${antic.slug}'\n\n${withProps(antic.usage, antic.name, values)}`} />
        </span>
      </div>
      <div className="tw-grid">
        {controls.map((c) => (
          <Field key={c.name} control={c} value={values[c.name] ?? c.initial} set={(v, restart) => tweaks.set(c.name, v, restart)} />
        ))}
      </div>
      <p className="tw-note">Some of these only show once you play with the preview. The code below updates as you go.</p>
    </section>
  )
}
