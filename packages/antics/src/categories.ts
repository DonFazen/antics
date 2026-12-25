import type { CategoryId } from './types'

export interface Category {
  id: CategoryId
  title: string
  blurb: string
}

export const CATEGORIES: Category[] = [
  { id: 'seasons', title: 'Seasons & weather', blurb: 'Snow, leaves, fog and fireflies that land on your UI.' },
  { id: 'asian-festivals', title: 'Asian festivals', blurb: 'Diwali, Holi, Lunar New Year, Sankranti and more.' },
  { id: 'holidays', title: 'Holidays', blurb: 'Christmas, Halloween, New Year and the rest of the calendar.' },
  { id: 'downtime', title: 'Downtime & errors', blurb: 'Offline, 404 and empty states people actually enjoy.' },
  { id: 'waiting', title: 'Waiting', blurb: 'Loaders you can fidget with while the real work happens.' },
  { id: 'wins', title: 'Wins', blurb: 'Celebrations that land on the interface, not over it.' },
  { id: 'cursor-toys', title: 'Cursor & element toys', blurb: 'Buttons, cursors and text with a bit of physics.' },
  { id: 'easter-eggs', title: 'Easter eggs & pets', blurb: 'Hidden triggers, retro modes and a creature for your navbar.' },
]
