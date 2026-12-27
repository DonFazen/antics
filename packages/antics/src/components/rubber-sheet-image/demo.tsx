import { DemoStage } from '../../demo-kit'
import { RubberSheetImage } from './index'

const face = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="440" viewBox="0 0 320 220">
<defs><linearGradient id="b" x2="0" y2="1"><stop stop-color="#ffd166"/><stop offset="1" stop-color="#ff9a56"/></linearGradient>
<pattern id="p" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="5" fill="#fff" opacity=".35"/></pattern></defs>
<path fill="url(#b)" d="M0 0h320v220H0z"/><path fill="url(#p)" d="M0 0h320v220H0z"/>
<path fill="#3a6ea5" d="M70 220q4-48 90-50 86 2 90 50z"/><path fill="#e9a77c" d="M138 150h44v34q-22 18-44 0z"/>
<ellipse cx="160" cy="104" rx="60" ry="68" fill="#f6bd94"/><ellipse cx="99" cy="108" rx="10" ry="16" fill="#eda67a"/><ellipse cx="221" cy="108" rx="10" ry="16" fill="#eda67a"/>
<path fill="#4a2c22" d="M98 92Q92 26 160 26t62 66q-14-30-40-34-46 10-84 34z"/>
<circle cx="137" cy="98" r="11" fill="#fff"/><circle cx="183" cy="98" r="11" fill="#fff"/><circle cx="139" cy="99" r="5.5" fill="#26324a"/><circle cx="185" cy="99" r="5.5" fill="#26324a"/>
<path stroke="#4a2c22" stroke-width="5" stroke-linecap="round" fill="none" d="M125 80q12-7 22-1M173 79q12-6 22 1"/>
<path fill="#ee9d74" d="M160 100q12 22 8 27-8 6-16 0-4-5 8-27z"/><path fill="#4a2c22" d="M126 138q16-12 34-3 18-9 34 3-14 10-34 5-20 5-34-5z"/>
<path stroke="#a4483a" stroke-width="4" stroke-linecap="round" fill="none" d="M143 151q17 9 34 0"/></svg>`

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, overflow: 'hidden' }}>
      <figure style={{ margin: 0, padding: 12, background: 'var(--panel-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', width: 360, maxWidth: '100%', boxSizing: 'border-box' }}>
        <RubberSheetImage src={`data:image/svg+xml,${encodeURIComponent(face)}`} alt="Portrait of a man with a moustache" style={{ aspectRatio: '16 / 11' }} />
        <figcaption style={{ padding: '10px 4px 0', fontSize: 14, color: 'var(--muted)' }}>Employee of the month</figcaption>
      </figure>
    </DemoStage>
  )
}
