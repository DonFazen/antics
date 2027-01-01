/** A Control-click on macOS opens the context menu even when the button is 0. */
export function isPrimaryPress(e: Pick<MouseEvent, 'button' | 'ctrlKey'> & Partial<Pick<PointerEvent, 'pointerType'>>): boolean {
  return !(e.button || (e.ctrlKey && (e.pointerType ?? 'mouse') === 'mouse' && /^Mac/.test(navigator.platform)))
}

/** Did the press land on something lying over the page: a dialog, a menu or a fixed bar that `own` is not part of? */
export function isCovered(e: Event, own: Element | null): boolean | void {
  // of the five positions only fixed and sticky have an x or a k (every byte here is in all components)
  for (let el = e.target as Element | null; el?.contains?.(own) === false; el = el.parentElement) if (/x|k/.test(getComputedStyle(el).position)) return true
}
