/* QueenB's drawing as a picture for a canvas or for 3D, as the old pages made it (svgToCanvas() in stage-4.js,
   QB.sprite3D in queenb.js): the SVG that <QueenB> drew, without her floor shadow, drawn into a canvas */

/** The drawing's height for its width (it is 200 × 215) */
export const PICTURE_RATIO = 215 / 200;

/**
 * The drawing `svg` as a canvas `width` pixels wide. `edit` changes a copy of the drawing first (the drawing on the
 * page is not touched)
 */
export function pictureOf(
  svg: SVGSVGElement,
  width: number,
  edit?: (copy: SVGSVGElement) => void,
): Promise<HTMLCanvasElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.querySelector('.qb-sh')?.remove();
  edit?.(copy);
  const markup = new XMLSerializer().serializeToString(copy);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = Math.round(width * PICTURE_RATIO);
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas);
    };
    image.onerror = () => {
      reject(new Error('A drawing of QueenB could not be made into a picture'));
    };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  });
}
