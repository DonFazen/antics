import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { DreidelSpinPicker } from './index'

const MEANING = ['Nun: nothing happens', 'Gimel: take the whole pot', 'Hei: take half', 'Shin: put one in']

export default function Demo() {
  const [spin, setSpin] = useState(0)
  const [result, setResult] = useState('Flick the dreidel to play.')
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 40 }}>
      <DreidelSpinPicker spin={spin} onLand={(i) => setResult(MEANING[i])} style={{ width: 340, maxWidth: '100%' }}>
        <DemoCard title="Gelt pot" style={{ width: '100%' }}>
          <div style={{ minHeight: 22 }}>{result}</div>
          <DemoButton style={{ marginTop: 12 }} onClick={() => setSpin((n) => n + 1)}>
            Spin
          </DemoButton>
        </DemoCard>
      </DreidelSpinPicker>
    </DemoStage>
  )
}
