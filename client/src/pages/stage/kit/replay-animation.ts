/**
 * Plays a CSS animation class again on an element that may already have it (a shake, a glow), as the old pages
 * did: the class is taken off, a reflow makes the browser forget it, and it is put back. For an element whose
 * className React does not change meanwhile
 */
export function replayAnimation(element: Element, className: string): void {
  element.classList.remove(className);
  element.getBoundingClientRect();
  element.classList.add(className);
}
