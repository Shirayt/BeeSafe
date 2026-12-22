/* The certificate of a finished unit, drawn on a canvas: the same picture is shown on the page and downloaded */

export const CERTIFICATE_WIDTH = 1600;
export const CERTIFICATE_HEIGHT = 1130;

/** The name beside the logo */
const APP = 'BeeSafe';
const TITLE_FONT = 'Fredoka,Rubik,Nunito,sans-serif';
const TEXT_FONT = 'Rubik,Nunito,sans-serif';

/** The fonts the certificate is drawn in, loaded before it is drawn, with its own letters */
export const CERTIFICATE_FONTS = ['600 80px Fredoka', '700 30px Rubik', '500 30px Rubik'] as const;

/**
 * Its colours, by their names in theme.css (The certificate). They have one value: the certificate is light paper in
 * both looks of the site, ready to print
 */
const COLOURS = {
  paper: '--certificate-paper',
  band: '--certificate-band',
  comb: '--certificate-comb',
  frame: '--certificate-frame',
  frameDeep: '--certificate-frame-deep',
  ink: '--certificate-ink',
  soft: '--certificate-soft',
  name: '--certificate-name',
  honey: '--certificate-honey',
  honeyLine: '--certificate-honey-line',
  sky: '--certificate-sky',
  skyLine: '--certificate-sky-line',
  medal: '--certificate-medal',
  medalLight: '--certificate-medal-light',
  medalInk: '--certificate-medal-ink',
} as const;

export type CertificatePalette = Record<keyof typeof COLOURS, string>;

/** Reads the certificate's colours from the page's styles (theme.css) */
export function readPalette(element: Element = document.documentElement): CertificatePalette {
  const style = getComputedStyle(element);
  return Object.fromEntries(
    Object.entries(COLOURS).map(([key, name]) => [key, style.getPropertyValue(name).trim()]),
  ) as CertificatePalette;
}

/** Its texts, already in the page's language */
export interface CertificateTexts {
  title: string;
  /** "This certifies that" */
  certify: string;
  /** Which stages of which unit she completed */
  completed: string;
  /** Under the number of stages on the medal */
  stages: string;
  date: string;
  xp: string;
  /** A sample certificate, not an official one */
  demo: string;
}

/** The pictures at its top: the BeeSafe logo and the student's own QueenB. A picture that could not be made is left out */
export interface CertificateArt {
  logo: CanvasImageSource | null;
  bee: CanvasImageSource | null;
}

export interface Certificate {
  name: string;
  /** The skills, in soft labels from the side where reading starts */
  skills: readonly string[];
  stageCount: number;
  texts: CertificateTexts;
  dir: 'rtl' | 'ltr';
  palette: CertificatePalette;
  art?: CertificateArt;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A cell of honeycomb, its point up, around (x, y) */
function hexagon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 6 + (i * Math.PI) / 3;
    ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  ctx.closePath();
}

/** The largest size, from `size` down to `min`, at which `text` fits `width`; the font is set to it */
function fit(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: (size: number) => string,
  size: number,
  width: number,
  min: number,
) {
  let current = size;
  ctx.font = font(current);
  while (current > min && ctx.measureText(text).width > width) {
    current -= 2;
    ctx.font = font(current);
  }
  return current;
}

/** The golden frame: a band with honeycomb in it, the ivory paper, and a thin line of gold inside */
function frame(ctx: CanvasRenderingContext2D, palette: CertificatePalette) {
  const W = CERTIFICATE_WIDTH;
  const H = CERTIFICATE_HEIGHT;
  ctx.fillStyle = palette.band;
  ctx.fillRect(0, 0, W, H);
  /* The honeycomb of the band, cells side by side */
  const r = 22;
  const across = r * Math.sqrt(3);
  ctx.strokeStyle = palette.comb;
  ctx.lineWidth = 2;
  for (let row = 0, y = 0; y < H + r; row++, y += r * 1.5)
    for (let x = row % 2 ? across / 2 : 0; x < W + across; x += across) {
      hexagon(ctx, x, y, r);
      ctx.stroke();
    }
  /* The paper, its golden edge, and the thin line inside */
  const edge = 52;
  roundedRect(ctx, edge, edge, W - edge * 2, H - edge * 2, 22);
  ctx.fillStyle = palette.paper;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = palette.frame;
  ctx.stroke();
  roundedRect(ctx, edge + 20, edge + 20, W - (edge + 20) * 2, H - (edge + 20) * 2, 12);
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.frame;
  ctx.stroke();
  /* Three cells in each corner, inside the thin line */
  const corners: [number, number, number, number][] = [
    [edge + 52, edge + 52, 1, 1],
    [W - edge - 52, edge + 52, -1, 1],
    [edge + 52, H - edge - 52, 1, -1],
    [W - edge - 52, H - edge - 52, -1, -1],
  ];
  const cell = 15;
  const step = cell * Math.sqrt(3);
  for (const [x, y, sx, sy] of corners)
    for (const [dx, dy] of [
      [0, 0],
      [step * sx, 0],
      [(step / 2) * sx, cell * 1.5 * sy],
    ] as const) {
      hexagon(ctx, x + dx, y + dy, cell);
      ctx.fillStyle = palette.honey;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = palette.frame;
      ctx.stroke();
    }
}

/** The logo, "BeeSafe" and QueenB, side by side in the middle of the top */
function brand(ctx: CanvasRenderingContext2D, palette: CertificatePalette, art: CertificateArt | undefined) {
  const logo = art?.logo ? 76 : 0;
  const bee = art?.bee ? 108 : 0;
  ctx.font = `600 46px ${TITLE_FONT}`;
  const word = ctx.measureText(APP).width;
  const gap = 14;
  const total = logo + (logo ? gap : 0) + word + (bee ? gap * 2 : 0) + bee;
  /* Always from left to right: the brand's name is in Latin letters */
  let x = (CERTIFICATE_WIDTH - total) / 2;
  const middle = 162;
  if (art?.logo) {
    ctx.drawImage(art.logo, x, middle - logo / 2 - 4, logo, logo);
    x += logo + gap;
  }
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.ink;
  ctx.fillText(APP, x, middle);
  ctx.restore();
  x += word;
  if (art?.bee) ctx.drawImage(art.bee, x + gap * 2, middle - 64, bee, bee * (215 / 200));
}

/** The medal: two golden ribbons, a rosette, and the number of stages done on it */
function medal(
  ctx: CanvasRenderingContext2D,
  palette: CertificatePalette,
  stageCount: number,
  stages: string,
) {
  /* The ribbons, their ends cut in a V */
  const ribbon = (angle: number, fill: string) => {
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-26, 40);
    ctx.lineTo(26, 40);
    ctx.lineTo(26, 175);
    ctx.lineTo(0, 150);
    ctx.lineTo(-26, 175);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  };
  ribbon(0.32, palette.frameDeep);
  ribbon(-0.32, palette.frame);
  /* The rosette: a ring of soft gold scallops */
  const petals = 26;
  ctx.fillStyle = palette.medalLight;
  for (let i = 0; i < petals; i++) {
    const angle = (i / petals) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 100, Math.sin(angle) * 100, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 100, 0, Math.PI * 2);
  ctx.fill();
  /* The medal itself, a ring of deep gold and a thin one inside */
  ctx.beginPath();
  ctx.arc(0, 0, 84, 0, Math.PI * 2);
  ctx.fillStyle = palette.medal;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = palette.frameDeep;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 72, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.paper;
  ctx.stroke();
  ctx.fillStyle = palette.medalInk;
  ctx.font = `600 54px ${TITLE_FONT}`;
  ctx.fillText(`${String(stageCount)}/${String(stageCount)}`, 0, -12);
  fit(ctx, stages, (size) => `700 ${String(size)}px ${TEXT_FONT}`, 22, 120, 14);
  ctx.fillText(stages, 0, 34);
}

/** Draws the whole certificate on `ctx`, a canvas of CERTIFICATE_WIDTH × CERTIFICATE_HEIGHT */
export function drawCertificate(
  ctx: CanvasRenderingContext2D,
  { name, skills, stageCount, texts, dir, palette, art }: Certificate,
) {
  const W = CERTIFICATE_WIDTH;
  /* A place across, from the side where reading starts (start) or the other (end); in Hebrew start is the right */
  const rtl = dir === 'rtl';
  const fromStart = (x: number) => (rtl ? W - x : x);
  const fromEnd = (x: number) => (rtl ? x : W - x);
  ctx.direction = dir;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  frame(ctx, palette);
  brand(ctx, palette, art);

  /* The title, and "this certifies that" */
  ctx.fillStyle = palette.ink;
  fit(ctx, texts.title, (size) => `600 ${String(size)}px ${TITLE_FONT}`, 88, 1200, 56);
  ctx.fillText(texts.title, W / 2, 290);
  ctx.fillStyle = palette.soft;
  ctx.font = `500 32px ${TEXT_FONT}`;
  ctx.fillText(texts.certify, W / 2, 362);

  /* The name, in warm golden brown, smaller when it is long, and a line of gold under it with a cell in its middle */
  ctx.fillStyle = palette.name;
  fit(ctx, name, (size) => `600 ${String(size)}px ${TITLE_FONT}`, 112, 1180, 56);
  ctx.fillText(name, W / 2, 452);
  const line = Math.min(1000, Math.max(360, ctx.measureText(name).width + 120));
  ctx.fillStyle = palette.frame;
  ctx.fillRect(W / 2 - line / 2, 527, line / 2 - 26, 3);
  ctx.fillRect(W / 2 + 26, 527, line / 2 - 26, 3);
  hexagon(ctx, W / 2, 528, 12);
  ctx.fillStyle = palette.honey;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = palette.frame;
  ctx.stroke();

  /* What she completed: the unit's own title is in it */
  ctx.fillStyle = palette.ink;
  fit(ctx, texts.completed, (size) => `500 ${String(size)}px ${TEXT_FONT}`, 36, 1260, 22);
  ctx.fillText(texts.completed, W / 2, 592);

  /* The skills, in soft labels of honey and sky, the first on the side where reading starts */
  const count = Math.max(1, skills.length);
  const gap = 20;
  const width = Math.min(330, (1300 - gap * (count - 1)) / count);
  const all = width * count + gap * (count - 1);
  skills.forEach((skill, i) => {
    const x = rtl ? W / 2 + all / 2 - width - i * (width + gap) : W / 2 - all / 2 + i * (width + gap);
    const honey = i % 2 === 0;
    roundedRect(ctx, x, 650, width, 82, 41);
    ctx.fillStyle = honey ? palette.honey : palette.sky;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = honey ? palette.honeyLine : palette.skyLine;
    ctx.stroke();
    ctx.fillStyle = palette.ink;
    fit(ctx, skill, (size) => `700 ${String(size)}px ${TEXT_FONT}`, 27, width - 36, 16);
    ctx.fillText(skill, x + width / 2, 692);
  });

  /* The date and the XP */
  ctx.font = `500 30px ${TEXT_FONT}`;
  ctx.fillStyle = palette.soft;
  ctx.textAlign = 'start';
  ctx.fillText(texts.date, fromStart(190), 870);
  ctx.fillText(texts.xp, fromStart(190), 920);
  ctx.textAlign = 'center';

  /* The medal, on the other side */
  ctx.save();
  ctx.translate(fromEnd(310), 860);
  medal(ctx, palette, stageCount, texts.stages);
  ctx.restore();

  ctx.font = `700 22px ${TEXT_FONT}`;
  ctx.fillStyle = palette.soft;
  ctx.fillText(texts.demo, W / 2, 1010);
}
