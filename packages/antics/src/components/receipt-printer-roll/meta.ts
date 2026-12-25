import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'receipt-printer-roll',
  name: 'ReceiptPrinterRoll',
  title: 'Receipt Printout',
  category: 'wins',
  catalogId: 'M0655',
  description:
    'A narrow paper receipt quietly prints out of the pay button with the line items and total, and hangs there. Drag it to tear it off along the perforation, or focus it and press Enter.',
  tags: ['purchase', 'payment', 'receipt', 'paper', 'tear'],
  tech: 'dom',
  interaction: ['drag', 'keys'],
  reducedMotion: 'The receipt appears fully printed, and tearing removes it at once.',
  maxObjects: 2,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The pay button (or any element) the receipt prints out of. It keeps every click.' },
    { name: 'trigger', type: 'number | string', description: 'Prints one receipt each time this value changes (not on mount).' },
    { name: 'lines', type: '[string, string][]', default: '[]', description: 'Line items as [label, amount] pairs.' },
    { name: 'total', type: 'string', description: 'The total, already formatted. Omit to leave the total row out.' },
    { name: 'title', type: 'string', default: '"THANK YOU"', description: 'Heading at the top of the receipt.' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'low'", description: 'One smooth quiet feed, line-by-line steps, or steps and a sway at the end.' },
    { name: 'width', type: 'number', default: '148', description: 'Paper width in px.' },
    { name: 'paper', type: 'string', default: '"#f4efe4"', description: 'Paper colour.' },
    { name: 'ink', type: 'string', default: '"#2a2c33"', description: 'Print colour.' },
    { name: 'lip', type: 'boolean', default: 'true', description: 'Leave a sliver of paper showing under the element while idle.' },
    { name: 'dismissAfter', type: 'number', default: '0', description: 'Drop the receipt by itself after this many ms. 0 keeps it until it is torn off.' },
    { name: 'onTear', type: '() => void', description: 'Called when the receipt is torn off.' },
    ...COMMON_PROPS,
  ],
  usage: `<ReceiptPrinterRoll trigger={orderId} lines={[['Notebook', '$18.00'], ['Shipping', '$6.00']]} total="$24.00">
  <button onClick={pay}>Pay $24.00</button>
</ReceiptPrinterRoll>`,
  tryIt: 'Press Pay and a receipt prints out of the button. Drag the paper sideways or down to tear it off.',
  since: '0.2.0',
}
