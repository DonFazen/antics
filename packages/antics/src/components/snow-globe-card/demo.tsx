import { DemoStage } from '../../demo-kit'
import { SnowGlobeCard } from './index'

const Tree = ({ x, s }: { x: number; s: number }) => (
  <g transform={`translate(${x} 80) scale(${s})`}>
    <rect x="-3" y="-8" width="6" height="10" fill="#6b3f22" />
    <path d="M0-62 13-40H6L18-22H9L23-5H-23L-9-22H-18L-6-40H-13Z" fill="#13694a" />
    <path d="M0-62 13-40H6L18-22H9L23-5H0Z" fill="#0c5038" />
    <path d="M0-62 7-50 0-53-7-50ZM-18-22-9-22-2-27 4-22 18-22 13-29-13-29Z" fill="#f4f9ff" />
  </g>
)

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380 }}>
      <SnowGlobeCard>
        <svg viewBox="0 0 150 86" width="100%" role="img" aria-label="A cabin between two pines" style={{ display: 'block' }}>
          <Tree x={24} s={0.95} />
          <Tree x={128} s={1.15} />
          <path d="M50 46h52v38H50z" fill="#a4502f" />
          <path d="M50 54h52M50 62h52M50 70h52M50 78h52" stroke="#7c3820" />
          <path d="M92 22h9v18h-9z" fill="#7a3a2a" />
          <path d="M42 50 76 18l34 32Z" fill="#5b2a1c" />
          <path d="M40 50 76 15l36 35c-4 3-8-1-11 1s-7-3-10 0-8-2-12 0-8-3-11 0-8-2-12 0-9 1-16-1Z" fill="#f8fbff" />
          <path d="M70 62h13v22H70z" fill="#4a2115" />
          <path d="M55 58h11v11H55zM87 58h11v11H87z" fill="#ffd76a" />
          <path d="M60.500 58v11M55 63.500h11M92.500 58v11M87 63.500h11" stroke="#7c3820" />
        </svg>
      </SnowGlobeCard>
    </DemoStage>
  )
}
