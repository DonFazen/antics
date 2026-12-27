import { DemoStage } from '../../demo-kit'
import { PartyHornTooltip } from './index'

const rows = [
  ['Doors', 'Open at nine sharp', '#ff4d8d', '#ffffff'],
  ['Food', 'Dumplings until late', '#ffd23f', '#3a2a00'],
  ['Midnight', 'Everyone on the roof', '#2ec4b6', '#04302c'],
]

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, alignItems: 'flex-start', gap: 34, paddingLeft: '18%' }}>
      {rows.map(([name, text, color, ink]) => (
        <PartyHornTooltip key={name} text={text}>
          <button type="button" style={{ font: 'inherit', fontWeight: 700, width: 112, padding: '12px 0', border: 0, borderRadius: 12, background: color, color: ink, cursor: 'pointer' }}>
            {name}
          </button>
        </PartyHornTooltip>
      ))}
    </DemoStage>
  )
}
