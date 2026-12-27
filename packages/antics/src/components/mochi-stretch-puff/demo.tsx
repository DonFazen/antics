import { DemoButton, DemoStage } from '../../demo-kit'
import { MochiStretchPuff } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 90 }}>
      <MochiStretchPuff>
        <DemoButton style={{ padding: '13px 30px', fontSize: 15, minWidth: 190 }}>Order a snack box</DemoButton>
      </MochiStretchPuff>
    </DemoStage>
  )
}
