import { DemoStage } from '../../demo-kit'
import { ShakeDevelopPhoto } from './index'

const fill = { width: '100%', height: '100%', display: 'block' } as const

const Lake = () => (
  <svg viewBox="0 0 100 100" role="img" aria-label="Sunset over a mountain lake" preserveAspectRatio="xMidYMid slice" style={fill}>
    <defs>
      <linearGradient id="sdp-sky" x2="0" y2="1">
        <stop stopColor="#3b4a9c" />
        <stop offset=".55" stopColor="#ff8f6b" />
        <stop offset="1" stopColor="#ffd98a" />
      </linearGradient>
    </defs>
    <path fill="url(#sdp-sky)" d="M0 0h100v66H0z" />
    <circle cx="62" cy="46" r="10" fill="#fff3c9" />
    <path fill="#6a4a86" d="M0 60l22-26 14 15 16-24 20 27 12-12 16 20v8H0z" />
    <path fill="#43315f" d="M0 66l18-14 20 12 24-13 38 14v5H0z" />
    <path fill="#2f5d8c" d="M0 66h100v34H0z" />
    <path stroke="#ffd98a" strokeWidth="1.6" strokeLinecap="round" d="M52 71h22M55 76h15M50 82h20M58 89h12" />
    <path fill="#7c3b2a" d="M14 84h26l-4 6H18z" />
    <path fill="#fff" d="M27 60v22h12zM25 64v18h-8z" />
  </svg>
)
const Cat = () => (
  <svg viewBox="0 0 100 100" role="img" aria-label="An orange cat in front of a green wall" preserveAspectRatio="xMidYMid slice" style={fill}>
    <path fill="#4fae8c" d="M0 0h100v100H0z" />
    <path fill="#e8c15a" d="M0 82h100v18H0z" />
    <path fill="#f08a3c" d="M22 100c0-30 8-40 28-40s28 10 28 40z" />
    <path fill="#f59a4c" d="M24 24l12 10q14-5 28 0l12-10 1 26q0 22-27 22T23 50z" />
    <path fill="#c9602a" d="M46 34h8l-4 12zM37 36l4 8-7-6zM63 36l-4 8 7-6z" />
    <circle cx="39" cy="50" r="5.5" fill="#f7ffd9" />
    <circle cx="61" cy="50" r="5.5" fill="#f7ffd9" />
    <ellipse cx="39" cy="50" rx="2" ry="4.6" />
    <ellipse cx="61" cy="50" rx="2" ry="4.6" />
    <path fill="#e8718a" d="M47 57h6l-3 3.5z" />
    <path stroke="#fff" fill="none" d="M34 60l-18-3M34 63l-17 3M66 60l18-3M66 63l17 3M50 61q-1 5-6 4M50 61q1 5 6 4" />
  </svg>
)

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, overflow: 'hidden' }}>
      <ShakeDevelopPhoto caption={['Lake house, day one', 'Biscuit, being good']}>
        <Lake />
        <Cat />
      </ShakeDevelopPhoto>
    </DemoStage>
  )
}
