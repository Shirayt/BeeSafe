/* Draws the screen of the time machine with PixiJS. Hebrew goes through HTMLText, so the browser lays it out
   right to left, as decided on 14/12. Everything is rebuilt from the view; the ticker in Screen.tsx only
   animates what is marked here (live glow, stamp, day card). */
import { Container, Graphics, HTMLText, type HTMLTextStyleOptions } from 'pixi.js';
import { colorOf } from '../time-machine.ts';
import { ARABIC_FONT_FAMILY, FONT_FAMILY } from './fonts.ts';
import type { FeedItem, ScreenView } from './view.ts';

export const WIDTH = 360;
export const HEIGHT = 560;

const INK = 0x141414;
const QUESTION_MARK = 63;
const TEXT_PADDING = 4;
const PHONE = { x: 14, y: 40, w: WIDTH - 28, h: HEIGHT - 52 };

const HTML_ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
/* HTMLText reads its text as HTML, and the messages are written by a unit's author: they are escaped */
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);

type FontWeight = '500' | '600' | '700';
interface TextOptions {
  size?: number;
  color?: number | string;
  weight?: FontWeight;
  /** The width the text wraps at; 0 = one line */
  width?: number;
  align?: 'left' | 'right' | 'center';
}

function text(
  value: string,
  { size = 14, color = INK, weight = '600', width = 0, align = 'right' }: TextOptions = {},
): HTMLText {
  const style: HTMLTextStyleOptions = {
    /* Tajawal for Arabic (loaded only in Arabic, fonts.ts), Fredoka for Hebrew; neither file has Latin letters, so
       digits and names fall back to Arial */
    fontFamily: [ARABIC_FONT_FAMILY, FONT_FAMILY, 'Arial', 'sans-serif'],
    fontSize: size,
    fontWeight: weight,
    fill: color,
    align,
    lineHeight: Math.round(size * 1.35),
    /* A little room around the letters: without it the first letter of an RTL line is cut at its edge */
    padding: TEXT_PADDING,
    /* Pixi measures the text in the page, where every box is border-box (base.css), and draws it in an SVG image,
       where it is content-box: a line as wide as wordWrapWidth was drawn wider than measured, and cut at its edge */
    cssOverrides: ['direction: rtl', 'unicode-bidi: plaintext', 'box-sizing: content-box'],
    wordWrap: width > 0,
    wordWrapWidth: width,
    breakWords: true,
  };
  return new HTMLText({ text: escapeHtml(value), style });
}

/* Objects the ticker animates */
export interface Animated {
  live: Graphics[];
  stamp: Container | null;
  dayCard: Container | null;
  stripes: Graphics | null;
}

export function drawScreen(root: Container, view: ScreenView): Animated {
  for (const child of root.removeChildren()) child.destroy({ children: true });
  const animated: Animated = { live: [], stamp: null, dayCard: null, stripes: null };

  drawRoom(root, view);
  if (view.mode === 'dm' || view.mode === 'group') drawPhone(root, view, animated);
  if (view.mode === 'notify' || (view.mode === 'room' && view.alerts.length))
    drawAlerts(root, view, animated);

  /* The clock and the camera label, like a security camera */
  const clock = text(view.clock, { size: 13, color: '#FFF6E0', weight: '700' });
  clock.position.set(WIDTH - 14 - clock.width, 12);
  root.addChild(clock);
  const rec = new Graphics().circle(20, 20, 6).fill(0xff3d5a);
  root.addChild(rec);

  if (view.rewinding) {
    const stripes = new Graphics();
    for (let y = -40; y < HEIGHT + 40; y += 28) stripes.rect(0, y, WIDTH, 10);
    stripes.fill({ color: 0x3ae0ff, alpha: 0.22 });
    root.addChild(stripes);
    animated.stripes = stripes;
  }
  if (view.dayCard) animated.dayCard = drawDayCard(root, view.dayCard);
  if (view.stamp) animated.stamp = drawStamp(root, view.stamp.text);
  return animated;
}

/* The room of QueenB at night: wall, window with the moon, desk and lamp */
function drawRoom(root: Container, view: ScreenView) {
  const g = new Graphics();
  g.rect(0, 0, WIDTH, HEIGHT).fill(view.rewinding ? 0x1b3a6b : 0x2a2148);
  g.rect(0, HEIGHT - 120, WIDTH, 120).fill(0x3b2f63);
  g.roundRect(40, 70, 120, 110, 10).fill(0x0f1630).stroke({ width: 4, color: INK });
  g.circle(120, 105, 16).fill(0xfff3c4);
  g.moveTo(100, 70).lineTo(100, 180).stroke({ width: 3, color: INK });
  g.moveTo(40, 125).lineTo(160, 125).stroke({ width: 3, color: INK });
  g.roundRect(200, HEIGHT - 170, 130, 14, 4)
    .fill(0x8a5a3c)
    .stroke({ width: 3, color: INK });
  g.rect(212, HEIGHT - 156, 10, 60).fill(0x8a5a3c);
  g.rect(308, HEIGHT - 156, 10, 60).fill(0x8a5a3c);
  g.moveTo(300, HEIGHT - 170)
    .lineTo(290, HEIGHT - 215)
    .stroke({ width: 4, color: INK });
  g.poly([270, HEIGHT - 215, 310, HEIGHT - 215, 300, HEIGHT - 235, 280, HEIGHT - 235]).fill(0xffd93d);
  g.circle(290, HEIGHT - 190, 50).fill({ color: 0xffd93d, alpha: 0.12 });
  root.addChild(g);
}

/* The phone is drawn as in stage 1 (Deema's phone, phone-investigation.css): a dark bezel with an island, a white
   status bar and app bar, a lavender chat, and soft bubbles with one sharp corner. Its screen is light in dark mode
   too, as there. The colours are that file's --phone-* values, as numbers for Pixi */
const PHONE_COLORS = {
  bezel: 0x1d1b24,
  bezelEdge: 0x3b3846,
  island: 0x0b0b0f,
  bar: 0xffffff,
  tint: 0xf6f3ff,
  rule: 0xece6ff,
  ink: 0x2d2545,
  soft: 0x5f5a78,
  back: 0xfff3cc,
  mine: 0xffeaa8,
  group: 0x3fc0b2,
  dm: 0xffd95a,
  /* The states of a message: a mint glow while it is on the screen (stage 1's colour for "now"), rose when a sign
     is caught, soft orange when it went by */
  glow: 0x3fc0b2,
  caught: 0xffe3ec,
  caughtLine: 0xe2457a,
  missed: 0xfff3e6,
  missedLine: 0xf5bd8c,
  shadow: 0x2d2545,
} as const;
const PHONE_INK = '#2d2545';
const PHONE_SOFT = '#5f5a78';
const BEZEL = 7;
const STATUS_H = 28;
const APP_BAR_H = 50;
const BUBBLE_RADIUS = 16;
const BUBBLE_CORNER = 5;

/** A rectangle with its own radius in each corner: top-left, top-right, bottom-right, bottom-left */
function corners(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  [tl, tr, br, bl]: readonly number[],
) {
  const [a = 0, b = 0, c = 0, d = 0] = [tl, tr, br, bl];
  return g
    .moveTo(x + a, y)
    .lineTo(x + w - b, y)
    .arcTo(x + w, y, x + w, y + b, b)
    .lineTo(x + w, y + h - c)
    .arcTo(x + w, y + h, x + w - c, y + h, c)
    .lineTo(x + d, y + h)
    .arcTo(x, y + h, x, y + h - d, d)
    .lineTo(x, y + a)
    .arcTo(x, y, x + a, y, a)
    .closePath();
}

/** The fill and the line of a bubble or a notification, by its state */
function looks(item: FeedItem): { fill: number; line: number | null } {
  if (item.mine) return { fill: PHONE_COLORS.mine, line: null };
  switch (item.state) {
    case 'caught':
      return { fill: PHONE_COLORS.caught, line: PHONE_COLORS.caughtLine };
    case 'flag':
      return { fill: PHONE_COLORS.missed, line: PHONE_COLORS.missedLine };
    case 'nope':
      return { fill: PHONE_COLORS.bar, line: PHONE_COLORS.caughtLine };
    default:
      return { fill: PHONE_COLORS.bar, line: null };
  }
}

/** The phone's frame, status bar and app bar; gives the box of its content, under the app bar */
function drawPhoneFrame(root: Container, view: ScreenView) {
  const { x, y, w, h } = PHONE;
  const sx = x + BEZEL;
  const sy = y + BEZEL;
  const sw = w - BEZEL * 2;
  const sh = h - BEZEL * 2;
  const g = new Graphics();
  g.roundRect(x, y + 3, w, h, 40).fill({ color: PHONE_COLORS.shadow, alpha: 0.25 });
  g.roundRect(x, y, w, h, 40).fill(PHONE_COLORS.bezel).stroke({ width: 1.5, color: PHONE_COLORS.bezelEdge });
  g.roundRect(sx, sy, sw, sh, 33).fill(PHONE_COLORS.tint);
  corners(g, sx, sy, sw, STATUS_H + APP_BAR_H, [33, 33, 0, 0]).fill(PHONE_COLORS.bar);
  g.rect(sx, sy + STATUS_H + APP_BAR_H - 1, sw, 1).fill(PHONE_COLORS.rule);
  /* The island, the signal and the battery */
  g.roundRect(x + w / 2 - 37, sy + 6, 74, 18, 9).fill(PHONE_COLORS.island);
  const right = sx + sw - 20;
  for (let i = 0; i < 3; i++)
    g.rect(right - 44 + i * 5, sy + 17 - i * 3, 3, 4 + i * 3).fill(PHONE_COLORS.ink);
  g.roundRect(right - 22, sy + 10, 20, 10, 3).stroke({ width: 1.5, color: PHONE_COLORS.ink });
  g.rect(right - 20, sy + 12, 13, 6).fill(PHONE_COLORS.ink);
  g.rect(right - 1, sy + 13, 2, 4).fill(PHONE_COLORS.ink);

  /* The app bar, right to left: the back button, the avatar, the name */
  const barY = sy + STATUS_H;
  const backX = sx + sw - 12 - 32;
  g.roundRect(backX, barY + 9, 32, 32, 10).fill(PHONE_COLORS.back);
  const avatarX = backX - 8 - 17;
  g.circle(avatarX, barY + 25, 17).fill(view.mode === 'group' ? PHONE_COLORS.group : PHONE_COLORS.dm);
  root.addChild(g);

  const time = text(view.clock.split('·').pop()?.trim() ?? '', { size: 12, color: PHONE_INK, weight: '700' });
  time.position.set(sx + 22, sy + 6);
  const back = text('›', { size: 18, color: PHONE_INK, weight: '700', align: 'center' });
  back.position.set(backX + 16 - back.width / 2, barY + 12);
  const initial = text(String.fromCodePoint(view.title.codePointAt(0) ?? QUESTION_MARK), {
    size: 16,
    color: view.mode === 'group' ? '#fff' : PHONE_INK,
    weight: '700',
    align: 'center',
  });
  initial.position.set(avatarX - initial.width / 2, barY + 25 - initial.height / 2);
  const titleRight = avatarX - 17 - 10;
  const title = text(view.title, { size: 15, color: PHONE_INK, weight: '700' });
  title.position.set(titleRight - title.width, barY + 5);
  const sub = text(view.sub, { size: 11, color: PHONE_SOFT, weight: '500' });
  sub.position.set(titleRight - sub.width, barY + 26);
  root.addChild(time, back, initial, title, sub);
  return { left: sx, right: sx + sw, top: barY + APP_BAR_H, bottom: sy + sh };
}

function drawPhone(root: Container, view: ScreenView, animated: Animated) {
  const box = drawPhoneFrame(root, view);
  const width = box.right - box.left;

  /* Messages from the bottom up: the newest at the bottom, the oldest drop off the top */
  const list = new Container();
  const maxWidth = Math.round(width * 0.84);
  let bottom = box.bottom - 18;
  for (const item of [...view.feed].reverse()) {
    const bubble = drawBubble(item, view.mode === 'group', maxWidth, animated);
    bottom -= bubble.height;
    if (bottom < box.top + 10) {
      bubble.destroy({ children: true });
      break;
    }
    /* RTL: what others write is on the right, what QueenB writes is on the left */
    bubble.position.set(item.mine ? box.left + 12 : box.right - 12 - bubble.width, bottom);
    list.addChild(bubble);
    bottom -= 8;
  }
  root.addChild(list);
}

function drawBubble(item: FeedItem, showSender: boolean, maxWidth: number, animated: Animated): Container {
  const c = new Container();
  const lines: HTMLText[] = [];
  if (showSender && item.msg.from && !item.mine)
    lines.push(text(item.msg.from, { size: 11, weight: '700', color: colorOf(item.msg.from) }));
  lines.push(text(item.msg.t, { size: 14, width: maxWidth - 24, color: PHONE_INK, weight: '500' }));
  let height = 7;
  const width = Math.max(...lines.map((l) => l.width)) + 24;
  for (const line of lines) {
    line.position.set(width - 12 - line.width, height);
    height += line.height;
  }
  height += 7;

  /* The sharp corner is at the top, on the side the bubble comes from */
  const shape = item.mine
    ? [BUBBLE_CORNER, BUBBLE_RADIUS, BUBBLE_RADIUS, BUBBLE_RADIUS]
    : [BUBBLE_RADIUS, BUBBLE_CORNER, BUBBLE_RADIUS, BUBBLE_RADIUS];
  if (item.state === 'live') {
    const glow = new Graphics()
      .roundRect(-4, -4, width + 8, height + 8, BUBBLE_RADIUS + 4)
      .fill(PHONE_COLORS.glow);
    c.addChild(glow);
    animated.live.push(glow);
  }
  const { fill, line } = looks(item);
  const bg = new Graphics();
  corners(bg, 0, 1, width, height, shape).fill({ color: PHONE_COLORS.shadow, alpha: 0.07 });
  corners(bg, 0, 0, width, height, shape).fill(fill);
  if (line !== null) corners(bg, 0, 0, width, height, shape).stroke({ width: 1.5, color: line });
  c.addChild(bg, ...lines);
  if (item.state === 'caught') {
    const flag = text('🚩', { size: 15 });
    flag.position.set(-9, -11);
    c.addChild(flag);
  }
  return c;
}

/* Notifications: on the phone, a card for each, the newest on top, as on a lock screen. Before the week, the
   notifications QueenB got come up over her room the same way */
function drawAlerts(root: Container, view: ScreenView, animated: Animated) {
  const items: FeedItem[] =
    view.mode === 'notify'
      ? view.feed.slice(-4).reverse()
      : view.alerts.map((t, i) => ({ id: i, msg: { t }, state: 'plain' as const }));
  const box =
    view.mode === 'notify'
      ? drawPhoneFrame(root, view)
      : { left: 20, right: WIDTH - 20, top: 56, bottom: HEIGHT - 20 };
  const inset = view.mode === 'notify' ? 10 : 0;
  const w = box.right - box.left - inset * 2;
  let top = box.top + 10;
  for (const item of items) {
    const c = new Container();
    /* A message with no app (the notifications in QueenB's room) gets a speech bubble */
    const appName = item.mine ? 'Q' : (item.msg.app ?? null);
    const label =
      item.msg.app || item.msg.from ? [item.msg.app, item.msg.from].filter(Boolean).join(' · ') : '';
    const small = text(label, { size: 11, color: PHONE_SOFT, weight: '600' });
    const body = text(item.msg.t, { size: 14, width: w - 66, color: PHONE_INK, weight: '500' });
    const h = Math.max(52, (label ? small.height : 0) + body.height + 16);
    if (top + h > box.bottom - 8) {
      c.destroy({ children: true });
      break;
    }
    if (item.state === 'live') {
      const glow = new Graphics().roundRect(-4, -4, w + 8, h + 8, 20).fill(PHONE_COLORS.glow);
      c.addChild(glow);
      animated.live.push(glow);
    }
    const { fill, line } = looks(item);
    const bg = new Graphics()
      .roundRect(0, 1, w, h, 16)
      .fill({ color: PHONE_COLORS.shadow, alpha: 0.08 })
      .roundRect(0, 0, w, h, 16)
      .fill(fill);
    if (line !== null) bg.roundRect(0, 0, w, h, 16).stroke({ width: 1.5, color: line });
    const icon = new Graphics()
      .roundRect(w - 42, 10, 32, 32, 9)
      .fill(item.mine ? PHONE_COLORS.dm : appName === null ? PHONE_COLORS.rule : colorOf(appName));
    const glyph = appName === null ? '💬' : String.fromCodePoint(appName.codePointAt(0) ?? QUESTION_MARK);
    const letter = text(glyph, {
      size: 15,
      color: item.mine ? PHONE_INK : '#fff',
      weight: '700',
      align: 'center',
    });
    letter.position.set(w - 26 - letter.width / 2, 26 - letter.height / 2);
    c.addChild(bg, icon, letter);
    let ty = 8;
    if (label) {
      small.position.set(w - 52 - small.width, ty);
      c.addChild(small);
      ty += small.height;
    }
    body.position.set(w - 52 - body.width, ty);
    c.addChild(body);
    if (item.state === 'caught') {
      const flag = text('🚩', { size: 15 });
      flag.position.set(-9, -11);
      c.addChild(flag);
    }
    c.position.set(box.left + inset, top);
    root.addChild(c);
    top += h + 8;
  }
}

/* The card between days: the time small, the day big, and a line of honey under it */
function drawDayCard(root: Container, card: { clock: string; day: string }): Container {
  const c = new Container();
  const clock = text(card.clock, { size: 14, weight: '600', align: 'center', color: PHONE_SOFT });
  const day = text(card.day, { size: 26, weight: '700', align: 'center', color: PHONE_INK });
  const w = Math.max(180, day.width + 48);
  const bg = new Graphics()
    .roundRect(-w / 2, -46, w, 98, 22)
    .fill({ color: PHONE_COLORS.shadow, alpha: 0.18 })
    .roundRect(-w / 2, -50, w, 98, 22)
    .fill(PHONE_COLORS.bar)
    .roundRect(-22, 34, 44, 5, 3)
    .fill(PHONE_COLORS.dm);
  clock.position.set(-clock.width / 2, -40);
  day.position.set(-day.width / 2, -18);
  c.addChild(bg, clock, day);
  c.position.set(WIDTH / 2, HEIGHT / 2);
  root.addChild(c);
  return c;
}

/* The stamp of a sign caught: a rose label, a little tilted */
function drawStamp(root: Container, value: string): Container {
  const c = new Container();
  const label = text(value, { size: 28, color: '#fff', weight: '700', align: 'center' });
  const w = label.width + 40;
  const h = label.height + 18;
  const bg = new Graphics()
    .roundRect(-w / 2, -h / 2 + 4, w, h, 18)
    .fill({ color: PHONE_COLORS.shadow, alpha: 0.25 })
    .roundRect(-w / 2, -h / 2, w, h, 18)
    .fill(PHONE_COLORS.caughtLine)
    .stroke({ width: 3, color: PHONE_COLORS.bar });
  label.position.set(-label.width / 2, -label.height / 2);
  c.addChild(bg, label);
  c.position.set(WIDTH / 2, HEIGHT / 2 - 40);
  c.rotation = -0.08;
  root.addChild(c);
  return c;
}

/** Moves what is marked animated in a drawn screen: `now` is the time, `since` is how long this screen has been shown */
export function animate(animated: Animated, now: number, since: number, calm: boolean): void {
  for (const glow of animated.live) glow.alpha = calm ? 0.5 : 0.35 + 0.35 * Math.sin(now / 160);
  if (animated.stamp) animated.stamp.scale.set(calm ? 1 : Math.min(1, 0.4 + since / 220));
  if (animated.dayCard) animated.dayCard.alpha = calm ? 1 : Math.min(1, since / 250);
  if (animated.stripes && !calm) animated.stripes.y = (now / 6) % 28;
}
