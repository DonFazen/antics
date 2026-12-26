import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'rate-limit-ticket-pull',
  name: 'RateLimitTicketPull',
  title: 'Take a Ticket',
  category: 'downtime',
  goes: ['card', 'page'],
  catalogId: 'M0447',
  description:
    'A deli-counter ticket machine for when there are too many requests. Pull the paper until it rips off, and your ticket keeps a place in the queue instead of making you retry. Tickets are called in order as the limit lifts, and one you no longer want gets crumpled into a ball and thrown away.',
  tags: ['rate limit', 'queue', 'ticket', 'tear', 'paper'],
  tech: 'dom',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'Tickets appear and go without flying. Tearing, queueing and cancelling still work.',
  maxObjects: 20,
  props: [
    { name: 'first', type: 'number', default: '41', range: [1, 900, 1], description: 'Number on the first ticket.' },
    { name: 'serving', type: 'number', default: '0', description: 'The number being served. Raise it and every ticket up to it is called.' },
    { name: 'onTake', type: '(ticket: number) => void', description: 'Called when a ticket is torn off. Queue the action here.' },
    { name: 'onCancel', type: '(ticket: number) => void', description: 'Called when a ticket is crumpled up.' },
    { name: 'onServe', type: '(ticket: number) => void', description: "Called when a ticket's turn comes. Run the action here." },
    { name: 'max', type: 'number', default: '5', range: [1, 5, 1], description: 'Most tickets one person can hold.' },
    { name: 'label', type: 'string', default: '"TAKE A TICKET"', description: 'Words on the machine.' },
    { name: 'color', type: 'string', default: '"#e23b3b"', description: 'Machine colour.' },
    { name: 'paperColor', type: 'string', default: '"#fff3cf"', description: 'Ticket colour.' },
    { name: 'inkColor', type: 'string', default: '"#b3202a"', description: 'Ink colour on the tickets.' },
    ...COMMON_PROPS,
  ],
  usage: `<RateLimitTicketPull
  serving={nowServing}
  onTake={(n) => queue(n, request)}
  onServe={(n) => run(n)}
  onCancel={(n) => drop(n)}
/>`,
  tryIt: 'Pull the ticket down until it rips off. Take a few, crumple one with a click, then press "Call the next number".',
  since: '0.4.0',
}
