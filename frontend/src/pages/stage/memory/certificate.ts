/* The certificate at the end of stage 5, drawn on a canvas as drawCert() in legacy/js/pages/stage-5.js drew it. A
   test draws it with both and compares every call (frontend/test/certificate-parity.test.ts) */

export const CERTIFICATE_WIDTH = 1600;
export const CERTIFICATE_HEIGHT = 1130;

/** The name on the certificate's tag */
const APP = 'BeeSafe';
const TITLE_FONT = 'Fredoka,Rubik,Nunito,sans-serif';
const TEXT_FONT = 'Rubik,Nunito,sans-serif';
const INK = '#2D2545';
const SKILL_COLOURS = ['#FFD95A', '#E4DBFF', '#CFF5EE', '#A2EADF'];

/** The fonts the certificate is drawn in, loaded before it is drawn, with its own letters */
export const CERTIFICATE_FONTS = ['600 80px Fredoka', '700 30px Rubik'] as const;

/** Its texts, already in the page's language */
export interface CertificateTexts {
  title: string;
  /** "This certifies that" */
  certify: string;
  /** Which stages of which unit she completed */
  completed: string;
  /** Under the number of stages on the seal */
  stages: string;
  date: string;
  xp: string;
  /** A sample certificate, not an official one */
  demo: string;
}

export interface Certificate {
  name: string;
  /** Four skills, in boxes from the side where reading starts */
  skills: readonly string[];
  stageCount: number;
  texts: CertificateTexts;
  dir: 'rtl' | 'ltr';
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

/** A box with an ink outline, and its shadow `shadow` px down and to the side (none for 0) */
function box(
  ctx: CanvasRenderingContext2D,
  { x, y, w, h, r }: { x: number; y: number; w: number; h: number; r: number },
  fill: string,
  shadow: number,
) {
  ctx.fillStyle = INK;
  if (shadow !== 0) {
    roundedRect(ctx, x + shadow, y + shadow, w, h, r);
    ctx.fill();
  }
  roundedRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** The seal's star, `points` points between two radii */
function star(ctx: CanvasRenderingContext2D, offset: number) {
  const points = 32;
  ctx.beginPath();
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const radius = i % 2 ? 118 : 132;
    ctx.lineTo(Math.cos(angle) * radius + offset, Math.sin(angle) * radius + offset);
  }
}

/** Draws the whole certificate on `ctx`, a canvas of CERTIFICATE_WIDTH × CERTIFICATE_HEIGHT */
export function drawCertificate(
  ctx: CanvasRenderingContext2D,
  { name, skills, stageCount, texts, dir }: Certificate,
) {
  const W = CERTIFICATE_WIDTH;
  const H = CERTIFICATE_HEIGHT;
  /* A place across, from the side where reading starts (start) or the other (end); in Hebrew start is the right */
  const rtl = dir === 'rtl';
  const fromStart = (x: number) => (rtl ? W - x : x);
  const fromEnd = (x: number) => (rtl ? x : W - x);
  ctx.direction = dir;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  /* The paper: yellow, dotted, and a white card on it */
  ctx.fillStyle = '#FFD95A';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(20,20,20,.12)';
  for (let x = 12; x < W; x += 30)
    for (let y = 12; y < H; y += 30) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, 7);
      ctx.fill();
    }
  box(ctx, { x: 70, y: 60, w: W - 160, h: H - 150, r: 34 }, '#fff', 16);

  /* The tag with the app's name, tilted */
  ctx.save();
  ctx.translate(fromStart(250), 150);
  ctx.rotate(-0.06);
  box(ctx, { x: -170, y: -42, w: 340, h: 84, r: 16 }, '#26A396', 6);
  ctx.fillStyle = '#fff';
  ctx.font = `600 40px ${TITLE_FONT}`;
  ctx.fillText(APP, 0, 2);
  ctx.restore();

  /* The title, the name underlined, and what she completed */
  ctx.fillStyle = INK;
  ctx.font = `600 104px ${TITLE_FONT}`;
  ctx.fillText(texts.title, W / 2, 250);
  ctx.font = `500 34px ${TEXT_FONT}`;
  ctx.fillStyle = '#5F5A78';
  ctx.fillText(texts.certify, W / 2, 350);
  ctx.fillStyle = '#8A6EE8';
  ctx.font = `600 120px ${TITLE_FONT}`;
  ctx.fillText(name, W / 2, 455);
  const underline = Math.min(900, ctx.measureText(name).width + 120);
  ctx.fillStyle = INK;
  ctx.fillRect(W / 2 - underline / 2, 525, underline, 8);
  ctx.font = `500 36px ${TEXT_FONT}`;
  ctx.fillStyle = INK;
  ctx.fillText(texts.completed, W / 2, 600);

  /* The skills, the first on the side where reading starts; x is a box's left side */
  const width = 330;
  const gap = 22;
  const all = width * 4 + gap * 3;
  skills.forEach((skill, i) => {
    const x = rtl ? W / 2 + all / 2 - width - i * (width + gap) : W / 2 - all / 2 + i * (width + gap);
    box(ctx, { x, y: 650, w: width, h: 92, r: 20 }, SKILL_COLOURS[i] ?? '#fff', 8);
    ctx.fillStyle = INK;
    ctx.font = `700 27px ${TEXT_FONT}`;
    ctx.fillText(skill, x + width / 2, 697);
  });

  /* The date and the XP */
  ctx.font = `500 30px ${TEXT_FONT}`;
  ctx.fillStyle = '#5F5A78';
  ctx.textAlign = 'start';
  ctx.fillText(texts.date, fromStart(170), 885);
  ctx.fillText(texts.xp, fromStart(170), 935);
  ctx.textAlign = 'center';

  /* The seal: a star with its shadow, a yellow circle, and the number of stages */
  ctx.save();
  ctx.translate(fromEnd(300), 905);
  ctx.rotate(-0.12);
  ctx.fillStyle = INK;
  star(ctx, 8);
  ctx.fill();
  ctx.fillStyle = '#8A6EE8';
  star(ctx, 0);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, 7);
  ctx.fillStyle = '#FFD95A';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = `600 58px ${TITLE_FONT}`;
  ctx.fillText(`${String(stageCount)}/${String(stageCount)}`, 0, -14);
  ctx.font = `700 24px ${TEXT_FONT}`;
  ctx.fillText(texts.stages, 0, 36);
  ctx.restore();

  ctx.font = `700 22px ${TEXT_FONT}`;
  ctx.fillStyle = '#7D7896';
  ctx.fillText(texts.demo, W / 2, 1010);
}
