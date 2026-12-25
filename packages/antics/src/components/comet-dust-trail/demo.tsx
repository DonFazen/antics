import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { CometDustTrail } from './index'

export default function Demo() {
  return (
    <CometDustTrail surfaces="[data-dust]" style={{ width: '100%' }}>
      <DemoStage style={{ justifyContent: 'flex-end', containerType: 'inline-size' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 18, flexWrap: 'wrap' }}>
          {/* on its own row when there is no space beside the cards */}
          <div style={{ flexBasis: 'clamp(0px, (480px - 100cqw) * 999, 100%)', textAlign: 'center' }}>
            <DemoButton data-dust="" style={{ marginBottom: 'clamp(0px, 20cqw - 60px, 64px)', whiteSpace: 'nowrap' }}>
              Catch some
            </DemoButton>
          </div>
          <div data-dust="">
            <DemoCard title="Stardust" style={{ width: 'min(210px, 46cqw)' }}>
              Wave the cursor above me.
            </DemoCard>
          </div>
          <div data-dust="">
            <DemoCard title="Aim here" style={{ width: 'min(180px, 46cqw)' }}>
              Whip it to throw a longer arc.
            </DemoCard>
          </div>
        </div>
      </DemoStage>
    </CometDustTrail>
  )
}
