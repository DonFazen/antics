import { DemoPrompt, DemoStage } from '../../demo-kit'
import { CauldronBrewInput } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 16, minHeight: 376 }}>
      <CauldronBrewInput size={176} style={{ width: 440, maxWidth: '100%' }}>
        <DemoPrompt placeholder="Eye of newt, a pinch of salt…" style={{ width: '100%' }} />
      </CauldronBrewInput>
    </DemoStage>
  )
}
