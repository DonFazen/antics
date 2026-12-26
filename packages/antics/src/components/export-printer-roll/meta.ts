import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'export-printer-roll',
  name: 'ExportPrinterRoll',
  title: 'Export Paper Roll',
  category: 'waiting',
  goes: ['button', 'card'],
  catalogId: 'M0549',
  description:
    'An export prints out of its own button on striped computer paper, and the length of the paper is the real percentage. Pull the paper and it stretches and swings; let go and it snaps up like a window blind. When the export is ready the sheet tears off and drops away, leaving your download link where it hung.',
  tags: ['export', 'printer', 'paper', 'progress', 'download'],
  tech: 'canvas',
  interaction: ['drag', 'fling', 'hover', 'keys'],
  reducedMotion: 'A still sheet whose length follows the progress. It can still be pulled.',
  maxObjects: 24,
  props: [
    { name: 'value', type: 'number', description: 'Real export progress, 0 to 1. Leave out while nothing is exporting.' },
    { name: 'children', type: 'ReactNode', description: 'Your export button. It keeps every click.' },
    { name: 'result', type: 'ReactNode', description: 'The download link, shown in the same render `value` reaches 1.' },
    { name: 'length', type: 'number', default: '190', range: [80, 320, 5], description: 'Length of the finished sheet in px.' },
    { name: 'width', type: 'number', default: '190', range: [120, 320, 5], description: 'Width of the paper in px.' },
    { name: 'paperColor', type: 'string', default: '"#fbfaf3"', description: 'Colour of the paper.' },
    { name: 'stripeColor', type: 'string', default: '"#c9ecd3"', description: 'Colour of the stripes across it.' },
    { name: 'inkColor', type: 'string', default: '"#3b4a63"', description: 'Colour of the print.' },
    { name: 'stretch', type: 'number', default: '1', range: [0, 2, 0.1], description: 'How stretchy the paper is.' },
    { name: 'label', type: 'string', default: '"Exporting"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<ExportPrinterRoll value={progress} result={<a href={url}>Download report.csv</a>}>
  <button onClick={startExport}>Export</button>
</ExportPrinterRoll>`,
  tryIt: 'Pull the paper down and let go.',
  since: '0.4.0',
}
