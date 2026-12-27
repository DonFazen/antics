import { DemoPrompt, DemoStage } from '../../demo-kit'
import { KeystrokeFireworkShow } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 50, minHeight: 370 }}>
      <KeystrokeFireworkShow height={240} style={{ width: 460, maxWidth: '100%' }}>
        <DemoPrompt placeholder="Type happy new year…" style={{ width: '100%' }} />
      </KeystrokeFireworkShow>
    </DemoStage>
  )
}
