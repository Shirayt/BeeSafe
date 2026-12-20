/**
 * Moves stage 2 of the unit "stranger" (Noa's Bee Kingdom, in Hebrew and Arabic) from the frontend's old content files
 * (stranger-v5/legacy/kingdom.*.ts) into a version 5 `s2`. Step 6b of the plan in docs/phone-catalog.md.
 *
 *   node backend/scripts/convert-stranger-kingdom.ts      writes backend/content/<language>/bee-kingdoms/stranger.json
 *
 * Both languages are built by this same code, so what is not a text is the same in both. What the old lens found by
 * patterns is written into each message: its main sign and words, and the other phrases as `marks`.
 *
 * It runs until the cutover to version 5, when the Bee Kingdom lives in the unit's own file and this script goes.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { keepQueenBLinesOf } from './keep-queenb-lines.ts';
import type { BeeKingdom, SortMessage, WorldId } from '@beesafe/shared';
import { beeKingdom as arabic } from '../../frontend/src/content/stranger-v5/legacy/kingdom.ar.ts';
import { beeKingdom as hebrew } from '../../frontend/src/content/stranger-v5/legacy/kingdom.he.ts';
import { oldLens, type OldMark } from '../../frontend/src/content/stranger-v5/legacy/kingdom-scan.ts';
import type {
  BeeKingdomText,
  KingdomMessage,
} from '../../frontend/src/content/stranger-v5/legacy/kingdom-types.ts';

const WORLDS: readonly WorldId[] = ['garden', 'city', 'night', 'boss'];

/**
 * Two phrases of the same sign with only a space between them are one phrase. The old patterns found them apart in one
 * language and as one in another (a pattern that overlaps its neighbour hides it), so the two languages would differ in
 * shape. A phrase is a phrase, whichever words the language needs for it
 */
function joined(marked: readonly OldMark[], text: string, together: boolean): OldMark[] {
  const result: OldMark[] = [];
  for (const mark of marked) {
    const last = result.at(-1);
    if (together && last?.sign === mark.sign && /^\s*$/.test(text.slice(last.end, mark.start)))
      result[result.length - 1] = { ...last, end: mark.end, words: text.slice(last.start, mark.end) };
    else result.push(mark);
  }
  return result;
}

/**
 * Messages (`world/place in the world`) whose phrases stay apart in both languages: in Hebrew a word stands between
 * them ("שאקנה לך את הסקין"), and Arabic puts them side by side, so joining the Arabic would give it one mark where
 * Hebrew has two. A translation keeps the shape of its original
 */
const KEEP_APART: ReadonlySet<string> = new Set(['0/8', '0/17']);

function convertMessage(old: KingdomMessage, content: BeeKingdomText, place: string): SortMessage {
  const marked = joined(oldLens(old, content).marked, old.text, !KEEP_APART.has(place)).map(
    ({ sign, words }) => ({ sign, words }),
  );
  /* A red flag has its first phrase as its main sign and words; without a phrase, only the impersonation was shown */
  const [first, ...more] = old.flag ? marked : [];
  const marks = old.flag ? more : marked;
  const sign = first?.sign ?? (old.flag && old.realSender ? content.impersonationSign : undefined);
  if (old.flag && sign === undefined) throw new Error(`The red flag "${old.text}" showed no sign`);
  return {
    from: old.from,
    text: old.text,
    flag: old.flag,
    why: old.why,
    ...(sign !== undefined && { sign }),
    ...(first && { words: first.words }),
    ...(marks.length > 0 && { marks }),
    ...(old.realSender !== undefined && { realFrom: old.realSender }),
    ...(old.hardOnly === true && { hardOnly: true }),
  };
}

export function convertKingdom(content: BeeKingdomText): BeeKingdom {
  return {
    worlds: WORLDS.map((world, i) => {
      const old = content.worlds[i];
      if (!old) throw new Error(`No world ${String(i)}`);
      return {
        world,
        opening: old.intro.text,
        /* The boss plays the messages of the other worlds, which it gets without listing them */
        ...(world !== 'boss' && {
          messages: old.messages.map((message, place) =>
            convertMessage(message, content, `${String(i)}/${String(place)}`),
          ),
        }),
      };
    }),
    lesson: content.end.key,
  };
}

const HERE = fileURLToPath(new URL('.', import.meta.url));
const KINGDOM_SOURCES = [
  ['he', hebrew],
  ['ar', arabic],
] as const;

/** The file of a language and what it holds: the converted Bee Kingdom, with the QueenB lines the file already has */
export function kingdomFiles(): { file: string; value: BeeKingdom }[] {
  return KINGDOM_SOURCES.map(([lang, content]) => {
    const file = `${HERE}../content/${lang}/bee-kingdoms/stranger.json`;
    return { file, value: keepQueenBLinesOf(convertKingdom(content), file) };
  });
}

if (process.argv[1] && fileURLToPath(new URL(import.meta.url)) === process.argv[1]) {
  for (const { file, value } of kingdomFiles()) {
    const options = (await resolveConfig(file)) ?? {};
    writeFileSync(file, await format(JSON.stringify(value), { ...options, parser: 'json' }), 'utf8');
    console.log(`Wrote ${file}`);
  }
}
