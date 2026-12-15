/** A canvas as a PNG file; rejects when the browser cannot make one */
export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('The canvas could not be turned into a PNG'));
    }, 'image/png');
  });
}

/**
 * Saves `blob` as a file named `fileName`, the way a link with `download` does: through a temporary object URL,
 * freed once the browser has started the download
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.hidden = true;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    /* The click starts the download before the URL is freed; freeing it at once can cancel it in some browsers */
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 0);
  }
}
