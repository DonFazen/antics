import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'strikethrough-pen-stroke',
  name: 'StrikethroughPenStroke',
  title: 'Pen-Stroke Strikethrough',
  category: 'wins',
  catalogId: 'M0627',
  description:
    'A hand-drawn ink line scribbles across a finished task, with a different wobble every time. Press and drag across an open task to draw the line yourself, which completes it.',
  tags: ['checklist', 'task-done', 'ink', 'hand-drawn', 'drag'],
  tech: 'svg',
  interaction: ['click', 'drag'],
  reducedMotion: 'The line appears at once instead of being drawn. Dragging still works.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The task text (one line).' },
    { name: 'checked', type: 'boolean', description: 'Is the task done? The line is drawn when this turns true and lifts when it turns false.' },
    { name: 'onComplete', type: '() => void', description: 'Called when the user strikes the text out by dragging across it. Omit to turn dragging off.' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'medium'", description: 'One calm line, a wobbly line, or a three-pass scribble.' },
    { name: 'color', type: 'string', default: '"currentColor"', description: 'Ink colour.' },
    { name: 'thickness', type: 'number', description: 'Line thickness in px. Default scales with the text.' },
    ...COMMON_PROPS,
  ],
  usage: `<label>
  <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} />
  <StrikethroughPenStroke checked={done} onComplete={() => setDone(true)}>
    Water the plants
  </StrikethroughPenStroke>
</label>`,
  tryIt: 'Tick a checkbox, or press and drag across a task to strike it out in your own hand.',
}
