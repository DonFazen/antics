import { useEffect, useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { DropzoneHungryMouth } from './index'

const FILES = [
  ['menu.pdf', '#ff7a90'],
  ['photos.zip', '#ffb454'],
  ['budget.csv', '#5fd39a'],
]

export default function Demo() {
  const [file, setFile] = useState('')
  const [value, setValue] = useState<number>()
  const [eaten, setEaten] = useState<string[]>([])

  // A fake upload at an uneven speed, about 4 s per file.
  useEffect(() => {
    if (!file) return
    let v = 0
    setValue(0)
    const id = setInterval(() => {
      v = Math.min(1, v + Math.random() * 0.06)
      setValue(v)
      if (v >= 1) {
        clearInterval(id)
        setFile('')
        setEaten((all) => [...all.slice(-1), file])
      }
    }, 110)
    return () => clearInterval(id)
  }, [file])

  return (
    <DemoStage style={{ gap: 12, padding: 14 }}>
      <div style={{ width: 340, maxWidth: '100%' }}>
        <DropzoneHungryMouth
          value={value}
          onFiles={(files) => setFile(files[0].name)}
          onDrop={(e) => setFile(e.dataTransfer.files[0]?.name ?? e.dataTransfer.getData('text/plain'))}
        >
          {file ? `Eating ${file}` : eaten.length ? `Uploaded ${eaten[eaten.length - 1]}. Any more?` : 'Drop a file in, or click to choose'}
        </DropzoneHungryMouth>
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        {FILES.map(([name, color]) => (
          <button
            key={name}
            type="button"
            draggable
            onDragStart={(e) => e.dataTransfer.setData('text/plain', name)}
            onClick={() => setFile(name)}
            style={{
              font: 'inherit',
              fontSize: 13,
              padding: '9px 12px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              borderLeft: `5px solid ${color}`,
              background: 'var(--panel-2)',
              color: 'var(--fg)',
              cursor: 'grab',
            }}
          >
            {name}
          </button>
        ))}
      </div>
    </DemoStage>
  )
}
