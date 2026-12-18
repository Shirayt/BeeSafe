/* Draws the screen of the time machine with PixiJS. Hebrew goes through HTMLText, so the browser lays it out
   right to left, as decided on 14/12. Everything is rebuilt from the view; the ticker in Screen.tsx only
   animates what is marked here (live glow, stamp, day card). */
import { Container, Graphics, HTMLText, type HTMLTextStyleOptions } from 'pixi.js';
import { colorOf } from '../time-machine.ts';
import { ARABIC_FONT_FAMILY, FONT_FAMILY } from './fonts.ts';
import type { BubbleState, FeedItem, ScreenView } from './view.ts';

export const WIDTH = 360;
export const HEIGHT = 560;

const INK = 0x141414;
const QUESTION_MARK = 63;
const TEXT_PADDING = 4;
const PHONE = { x: 16, y: 44, w: WIDTH - 32, h: HEIGHT - 60, top: 50 };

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

const BUBBLE: Record<BubbleState, number> = {
  plain: 0xffffff,
  live: 0xffffff,
  flag: 0xffd0e0,
  caught: 0xff3d7f,
  nope: 0xffffff,
};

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
    stripes.fill({ color: 0x3ae0ff, alpha: 0.25 });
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

function drawPhone(root: Container, view: ScreenView, animated: Animated) {
  const { x, y, w, h, top } = PHONE;
  const g = new Graphics();
  g.roundRect(x, y, w, h, 26).fill(0xfff8e8).stroke({ width: 4, color: INK });
  g.roundRect(x + 2, y + 2, w - 4, top, 24).fill(view.mode === 'group' ? 0x11d69b : 0x9b6bff);
  g.rect(x + 2, y + top - 10, w - 4, 12).fill(view.mode === 'group' ? 0x11d69b : 0x9b6bff);
  g.moveTo(x, y + top + 2)
    .lineTo(x + w, y + top + 2)
    .stroke({ width: 3, color: INK });
  g.circle(x + w - 30, y + top / 2 + 2, 14)
    .fill(view.mode === 'group' ? 0xfff8e8 : 0xffd93d)
    .stroke({
      width: 2,
      color: INK,
    });
  root.addChild(g);

  const title = text(view.title, { size: 15, color: '#fff', weight: '700' });
  title.position.set(x + w - 52 - title.width, y + 10);
  const sub = text(view.sub, { size: 11, color: '#fff', weight: '500' });
  sub.position.set(x + w - 52 - sub.width, y + 30);
  root.addChild(title, sub);

  /* Messages from the bottom up: the newest at the bottom, the oldest drop off the top */
  const list = new Container();
  const maxWidth = w - 70;
  let bottom = y + h - 14;
  for (const item of [...view.feed].reverse()) {
    const bubble = drawBubble(item, view.mode === 'group', maxWidth, animated);
    bottom -= bubble.height;
    if (bottom < y + top + 12) {
      bubble.destroy({ children: true });
      break;
    }
    /* RTL: what others write is on the right, what QueenB writes is on the left */
    bubble.position.set(item.mine ? x + 14 : x + w - 14 - bubble.width, bottom);
    list.addChild(bubble);
    bottom -= 8;
  }
  root.addChild(list);
}

function drawBubble(item: FeedItem, showSender: boolean, maxWidth: number, animated: Animated): Container {
  const c = new Container();
  const caught = item.state === 'caught';
  const color = caught ? '#fff' : INK;
  const lines: HTMLText[] = [];
  if (showSender && item.msg.from && !item.mine)
    lines.push(
      text(item.msg.from, { size: 11, weight: '700', color: caught ? '#fff' : colorOf(item.msg.from) }),
    );
  lines.push(text(item.msg.t, { size: 14, width: maxWidth - 20, color }));
  let height = 6;
  const width = Math.max(...lines.map((l) => l.width)) + 20;
  for (const line of lines) {
    line.position.set(width - 10 - line.width, height);
    height += line.height + 2;
  }
  height += 4;

  const bg = new Graphics();
  if (item.state === 'live') {
    const glow = new Graphics().roundRect(-4, -4, width + 8, height + 8, 18).fill(0x3ae0ff);
    c.addChild(glow);
    animated.live.push(glow);
  }
  bg.roundRect(0, 0, width, height, 14)
    .fill(item.mine ? 0xffe98a : BUBBLE[item.state])
    .stroke({ width: 2, color: item.state === 'nope' ? 0xff3d5a : INK });
  c.addChild(bg, ...lines);
  if (caught) {
    const flag = text('🚩', { size: 16 });
    flag.position.set(-8, -10);
    c.addChild(flag);
  }
  return c;
}

/* Notifications from several apps, like on a lock screen */
function drawAlerts(root: Container, view: ScreenView, animated: Animated) {
  const items: FeedItem[] =
    view.mode === 'notify'
      ? view.feed.slice(-4).reverse()
      : view.alerts.map((t, i) => ({ id: i, msg: { t }, state: 'plain' as const }));
  let top = 70;
  for (const item of items) {
    const c = new Container();
    const w = WIDTH - 40;
    const appName = item.mine ? 'Q' : (item.msg.app ?? '?');
    const label = item.msg.app || item.msg.from ? `${item.msg.app ?? ''} · ${item.msg.from ?? ''}` : '';
    const small = text(label, { size: 11, color: '#555', weight: '600' });
    const body = text(item.msg.t, { size: 14, width: w - 70, color: item.state === 'caught' ? '#fff' : INK });
    const h = Math.max(48, (label ? small.height : 0) + body.height + 16);
    if (item.state === 'live') {
      const glow = new Graphics().roundRect(-4, -4, w + 8, h + 8, 18).fill(0x3ae0ff);
      c.addChild(glow);
      animated.live.push(glow);
    }
    const bg = new Graphics()
      .roundRect(0, 0, w, h, 14)
      .fill(
        item.mine
          ? 0xffe98a
          : item.state === 'caught'
            ? 0xff3d7f
            : item.state === 'flag'
              ? 0xffd0e0
              : 0xfffdf6,
      )
      .stroke({ width: 2, color: item.state === 'nope' ? 0xff3d5a : INK });
    const icon = new Graphics()
      .roundRect(w - 40, 10, 30, 30, 8)
      .fill(item.mine ? 0xffd93d : colorOf(appName))
      .stroke({ width: 2, color: INK });
    const letter = text(String.fromCodePoint(appName.codePointAt(0) ?? QUESTION_MARK), {
      size: 14,
      color: '#fff',
      weight: '700',
      align: 'center',
    });
    letter.position.set(w - 25 - letter.width / 2, 15);
    c.addChild(bg, icon, letter);
    let ty = 8;
    if (label) {
      small.position.set(w - 50 - small.width, ty);
      c.addChild(small);
      ty += small.height + 2;
    }
    body.position.set(w - 50 - body.width, ty);
    c.addChild(body);
    c.position.set(20, top);
    root.addChild(c);
    top += h + 10;
    if (top > HEIGHT - 60) break;
  }
}

function drawDayCard(root: Container, card: { clock: string; day: string }): Container {
  const c = new Container();
  const bg = new Graphics().roundRect(-90, -50, 180, 100, 18).fill(0xfff6e0).stroke({ width: 4, color: INK });
  const clock = text(card.clock, { size: 16, weight: '600', align: 'center' });
  const day = text(card.day, { size: 26, weight: '700', align: 'center' });
  clock.position.set(-clock.width / 2, -40);
  day.position.set(-day.width / 2, -12);
  c.addChild(bg, clock, day);
  c.position.set(WIDTH / 2, HEIGHT / 2);
  root.addChild(c);
  return c;
}

function drawStamp(root: Container, value: string): Container {
  const c = new Container();
  const label = text(value, { size: 30, color: '#fff', weight: '700', align: 'center' });
  const bg = new Graphics()
    .roundRect(-label.width / 2 - 18, -label.height / 2 - 10, label.width + 36, label.height + 20, 14)
    .fill(0xff3d7f)
    .stroke({ width: 4, color: INK });
  label.position.set(-label.width / 2, -label.height / 2);
  c.addChild(bg, label);
  c.position.set(WIDTH / 2, HEIGHT / 2 - 40);
  c.rotation = -0.12;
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
