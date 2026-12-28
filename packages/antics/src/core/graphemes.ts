let segmenter: Intl.Segmenter | undefined

/** Keep combining marks, emoji sequences and flags on the same moving piece. */
export function splitGraphemes(text: string): string[] {
  if (typeof Intl === 'undefined' || !Intl.Segmenter) return Array.from(text)
  segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  return Array.from(segmenter.segment(text), ({ segment }) => segment)
}
