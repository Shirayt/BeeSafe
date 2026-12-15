/* A canvas of its own measures the bubbles' texts. Any canvas of the page measures the same, since a canvas font is
   the page's font */
let context: CanvasRenderingContext2D | null | undefined;

/** The width of `text` in the canvas font `font` (as `700 18px Rubik`) */
export function measureText(text: string, font: string): number {
  context ??= document.createElement('canvas').getContext('2d');
  if (!context) {
    /* A browser that cannot draw: about half the font's size a letter */
    const size = Number(/(\d+)px/.exec(font)?.[1] ?? 16);
    return text.length * size * 0.55;
  }
  context.font = font;
  return context.measureText(text).width;
}

/** Forgets the canvas, for tests that change how canvases behave */
export function resetMeasureTextForTests() {
  context = undefined;
}
