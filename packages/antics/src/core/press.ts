/** A Control-click on macOS opens the context menu even when the button is 0. */
export function isPrimaryPress(e: Pick<MouseEvent, 'button' | 'ctrlKey'> & Partial<Pick<PointerEvent, 'pointerType'>>): boolean {
  return !(e.button || (e.ctrlKey && (e.pointerType ?? 'mouse') === 'mouse' && /^Mac/.test(navigator.platform)))
}
