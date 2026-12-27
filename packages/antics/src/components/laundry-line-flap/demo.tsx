import { DemoNav, DemoStage } from '../../demo-kit'
import { LaundryLineFlap } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-start', paddingTop: 56 }}>
      <LaundryLineFlap style={{ width: 520, maxWidth: '100%' }}>
        <DemoNav items={['Rooms', 'Garden', 'Visit']} style={{ width: '100%' }} />
      </LaundryLineFlap>
    </DemoStage>
  )
}
