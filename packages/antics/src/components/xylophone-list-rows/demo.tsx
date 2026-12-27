import { DemoStage } from '../../demo-kit'
import { XylophoneListRows } from './index'

const TRACKS = [
  ['Low Tide', '4:12'],
  ['Paper Lanterns', '3:05'],
  ['Marmalade', '2:48'],
  ['Slow Elevator', '3:31'],
  ['Kite Weather', '2:57'],
  ['Tin Roof', '2:20'],
  ['Hiccup', '1:44'],
]

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380 }}>
      <XylophoneListRows
        label="Top tracks"
        style={{ width: 460, maxWidth: '100%' }}
        items={TRACKS.map(([title, time]) => (
          <span key={title} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, whiteSpace: 'nowrap' }}>
            <span>{title}</span>
            <span style={{ opacity: 0.65, fontVariantNumeric: 'tabular-nums' }}>{time}</span>
          </span>
        ))}
      />
    </DemoStage>
  )
}
