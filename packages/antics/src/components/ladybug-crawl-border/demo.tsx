import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { LadybugCrawlBorder } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ height: 380 }}>
      <LadybugCrawlBorder style={{ width: 380, maxWidth: '88%' }}>
        <DemoCard title="Allotment 12" style={{ width: '100%' }}>
          <p style={{ margin: '0 0 14px' }}>Beans are up. Someone should thin the carrots before the weekend.</p>
          <DemoButton>I will do it</DemoButton>
        </DemoCard>
      </LadybugCrawlBorder>
    </DemoStage>
  )
}
