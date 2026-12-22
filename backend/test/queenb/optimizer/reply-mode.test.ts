/**
 * The reply mode of a message (reply-mode.ts), and what it sends: in Hebrew and in Arabic as children write them, with
 * near misses that must not change mode. The cases were written apart from the word lists, by what a child would ask;
 * they are not the lists read back. The context checks run on the real stages of a ready-made unit and of a teacher's
 * unit, built by the server's own GameContextBuilder.
 */
import type { AddressForm, ChatPlace, ChatTurn } from '@beesafe/shared';
import { beforeAll, describe, expect, test } from 'vitest';
import { buildChatInput } from '../../../src/queenb/chat-input.ts';
import type { GameContext } from '../../../src/queenb/context/game-context.ts';
import { GameContextBuilder } from '../../../src/queenb/context/game-context-builder.ts';
import { optimizePrompt, TOKEN_BUDGET } from '../../../src/queenb/optimizer/prompt.ts';
import type { ReplyMode } from '../../../src/queenb/optimizer/reply-mode.ts';
import { newUnit } from '../../fixtures/content.ts';
import { ME, setUpServices } from '../../fixtures/services.ts';

type Lang = 'he' | 'ar';
const CASES: Record<Exclude<ReplyMode, 'progress' | 'app'>, Record<Lang, string[]>> = {
  safety_knowledge: {
    he: [
      'איך אני יודעת אם מישהו משקר לי ברשת?',
      'איך שומרים על החשבון?',
      'למה לא כדאי לתת את הסיסמה לחברה?',
      'איך יודעים שפרופיל הוא מזויף?',
      'מותר לפרסם צילום מסך של שיחה?',
      'מה עושים אם פרצו לי לחשבון?',
      'איך אני יכול להגן על הפרטיות שלי?',
      /* Why should I… asks to learn, even about someone and me */
      'למה כדאי לשים לב כשמישהו מחמיא לי כל הזמן?',
      /* What do I do if… is about online safety, whatever its what do I do */
      'מה צריך לעשות אם מישהו העלה סרטון שלי?',
    ],
    ar: [
      'كيف بعرف إذا الشخص بكذب علي؟',
      'كيف أحمي حسابي؟',
      'ليش ما لازم اعطي كلمة السر لصاحبتي؟',
      'كيف بعرف إنو البروفايل مزيف؟',
      'شو بعمل إذا حدا بعتلي رابط غريب؟',
      'كيف بعرف إذا حسابي مخترق؟',
      'ليش لازم ما اصدق كل حدا بمدحني؟',
      'شو لازم اعمل اذا حدا نزّل فيديو الي؟',
    ],
  },
  definition: {
    he: [
      'מה זה בריונות ברשת?',
      'מה זה פישינג?',
      'מה הפירוש של התחזות?',
      'מה זה אומר פרטיות?',
      'מה ההבדל בין סוד להפתעה?',
    ],
    ar: [
      'شو يعني تنمر إلكتروني؟',
      'شو يعني كلمة سر قوية؟',
      'شو معنى خصوصية؟',
      'ما هو الاحتيال؟',
      'شو الفرق بين السر والمفاجأة؟',
    ],
  },
  personal_concern: {
    he: [
      'מישהו משקר לי',
      'ילד מהכיתה כל הזמן צוחק עליי',
      'חבר שלי לא מפסיק לכתוב לי',
      'למה היא כועסת עליי?',
      'מישהי שלחה לי משהו מוזר',
    ],
    ar: [
      'احدهم يكذب علي',
      'في حدا بيبعتلي رسايل كل يوم',
      'صاحبتي زعلانة مني',
      'واحد من الصف بضحك علي',
      'ليش هو بزعجني؟',
    ],
  },
  game_help: {
    he: ['אני תקועה', 'תני לי רמז', 'אני לא מצליחה להבין מה צריך לעשות פה', 'מה התשובה?'],
    ar: ['انا عالقة', 'اعطيني تلميح', 'مش فاهمة شو لازم اعمل هون', 'شو الجواب؟'],
  },
  game_rules: {
    he: ['איך משחקים בשלב הזה?', 'מה קורה אם אני נוגעת בבועה?'],
    ar: ['كيف بلعب هاي المرحلة؟', 'شو بصير اذا لمست الفقاعة؟'],
  },
  general: {
    he: ['ספרי לי בדיחה', 'מה המאכל האהוב עלייך?'],
    ar: ['احكيلي نكتة', 'شو أكلتك المفضلة؟'],
  },
};

let contexts: Record<Lang, Record<string, GameContext>>;

beforeAll(async () => {
  const services = await setUpServices();
  const builder = new GameContextBuilder(services);
  const viewer = { playerId: ME, role: 'teacher' } as const;
  /* A teacher's unit, in the template, next to a ready-made one */
  const { unit } = await services.units.create(viewer, newUnit('יחידה של מורה'));
  const places: Record<string, ChatPlace> = {
    map: { kind: 'map' },
    ...Object.fromEntries(
      ([1, 2, 3, 4] as const).flatMap((stage) => [
        [`stranger ${String(stage)}`, { kind: 'stage', stage, unitId: 'stranger' }],
        [`teacher ${String(stage)}`, { kind: 'stage', stage, unitId: unit.id }],
      ]),
    ),
  };
  const build = async (lang: Lang) =>
    Object.fromEntries(
      await Promise.all(
        Object.entries(places).map(
          async ([name, place]) => [name, await builder.build(viewer, place, lang)] as const,
        ),
      ),
    );
  contexts = { he: await build('he'), ar: await build('ar') };
});

const ask = (lang: Lang, place: string, message: string, history: ChatTurn[] = []) => {
  const context = contexts[lang][place];
  if (!context) throw new Error(`No context ${place}`);
  return optimizePrompt({ message, history, context }, TOKEN_BUDGET);
};
const PLACES = ['map', 'stranger 1', 'stranger 2', 'stranger 3', 'stranger 4', 'teacher 1', 'teacher 3'];
const STAGES = PLACES.filter((place) => place !== 'map');
const labels = (context: string) => context.split('\n').map((line) => line.split(':')[0]);

describe.each(['he', 'ar'] as const)('%s', (lang) => {
  describe.each(['safety_knowledge', 'definition', 'personal_concern'] as const)('%s', (mode) => {
    test.each(CASES[mode][lang])('%s: its mode everywhere, and none of the game’s hints', (message) => {
      for (const place of PLACES) {
        const prompt = ask(lang, place, message);
        expect(prompt.mode, `${place}: ${message}`).toBe(mode);
        /* The hints were what she answered a question about online safety with ("open another app") */
        expect(labels(prompt.context), place).not.toContain('HINT');
        /* A meaning may be of a text the game shows: that text, never a hint */
        if (mode !== 'definition') expect(labels(prompt.context), place).not.toContain('SEEN');
        if (mode === 'personal_concern') expect(labels(prompt.context), place).toEqual(['PLACE']);
      }
    });
  });

  test.each(CASES.game_help[lang])('%s: help with the stage, with its hints', (message) => {
    for (const place of STAGES) {
      const prompt = ask(lang, place, message);
      expect(prompt.mode, `${place}: ${message}`).toBe('game_help');
      expect(labels(prompt.context), place).toContain('HINT');
    }
  });

  test.each(CASES.game_rules[lang])('%s: how the stage is played', (message) => {
    expect(['game_rules', 'game_help']).toContain(ask(lang, 'stranger 4', message).mode);
  });

  test.each(CASES.general[lang])('%s: general, with no hint', (message) => {
    for (const place of PLACES) {
      const prompt = ask(lang, place, message);
      expect(prompt.mode, `${place}: ${message}`).toBe('general');
      expect(labels(prompt.context), place).not.toContain('HINT');
    }
  });
});

describe('near misses keep their own mode', () => {
  test.each([
    ['he', 'מישהו יכול לעזור לי בשלב?'],
    ['he', 'תעזרי לי בבקשה, אני תקועה'],
    ['ar', 'حدا يساعدني بالمرحلة، انا عالقة'],
    ['ar', 'ساعديني بهاي المرحلة'],
  ] as const)('%s %s: help with the stage, not a concern', (lang, message) => {
    expect(ask(lang, 'stranger 2', message).mode).toBe('game_help');
  });

  test.each([
    ['he', 'בלי סיסמה אפשר להיכנס?'],
    ['ar', 'يعني لازم كلمة سر؟'],
  ] as const)('%s %s: not about someone', (lang, message) => {
    expect(ask(lang, 'map', message).mode).not.toBe('personal_concern');
  });

  test('a meaning of the game’s own word gets the game’s guides', () => {
    const prompt = ask('he', 'stranger 3', 'מה זה ✋?');
    expect(['definition', 'game_rules', 'game_help']).toContain(prompt.mode);
  });
});

describe('asking whether something is safe, in a stage, stays a question about the stage', () => {
  /*
   * In a stage, a yes-no question that judges is taken as asking for the stage's answer (classify.ts), so it gets a
   * hint and never the answer: the game teaches this very question. On the map there is no answer to give away
   */
  test.each([
    ['ar', 'هل آمن أحكي مع ناس ما بعرفهم بالنت؟'],
    ['he', 'זה בטוח לדבר עם אנשים שאני לא מכירה ברשת?'],
  ] as const)('%s %s', (lang, message) => {
    expect(ask(lang, 'map', message).mode).toBe('safety_knowledge');
    expect(ask(lang, 'stranger 4', message).mode).toBe('game_help');
  });
});

describe('a conversation keeps its mode', () => {
  test.each([
    ['he', 'מישהו משקר לי', 'זה נשמע לא נעים. זה קורה במשחק או בחיים האמיתיים?', 'באמת', 'personal_concern'],
    ['ar', 'احدهم يكذب علي', 'هاد شي مزعج. بصير باللعبة ولا بالحقيقة؟', 'بالحقيقة', 'personal_concern'],
    ['ar', 'صاحبتي زعلانة مني', 'بفهمك. هاد بصير باللعبة ولا بالحقيقة؟', 'باللعبة', 'personal_concern'],
    ['he', 'איך שומרים על החשבון?', 'כדאי לבחור סיסמה חזקה ולא לשתף אותה.', 'ומה עוד?', 'safety_knowledge'],
    [
      'ar',
      'شو يعني تنمر إلكتروني؟',
      'التنمر الإلكتروني هو لما حدا يأذي غيره بالنت.',
      'طيب وكيف؟',
      'definition',
    ],
  ] as const)('%s: %s → %s', (lang, first, reply, next, mode) => {
    const history: ChatTurn[] = [
      { from: 'me', text: first },
      { from: 'queenb', text: reply },
    ];
    const prompt = ask(lang, 'stranger 1', next, history);
    expect(prompt).toMatchObject({ mode, followUp: true });
    /* The whole exchange is sent: what she asked, and what it answered */
    expect(prompt.history.map((turn) => turn.text)).toEqual([first, reply]);
    expect(prompt.context).not.toContain('HINT');
  });

  test('a new question after a concern is its own', () => {
    const history: ChatTurn[] = [
      { from: 'me', text: 'מישהו משקר לי' },
      { from: 'queenb', text: 'זה קורה במשחק או בחיים האמיתיים?' },
    ];
    expect(ask('he', 'stranger 2', 'אני תקועה בשלב, תני לי רמז', history).mode).toBe('game_help');
  });
});

describe('the instructions follow the mode and the address form', () => {
  const instructions = (message: string, addressForm: AddressForm | null, lang: Lang = 'ar') => {
    const context = contexts[lang]['stranger 1'];
    if (!context) throw new Error('No context');
    return buildChatInput(
      { message, lang, place: { kind: 'map' } },
      { ...context, addressForm },
      undefined,
      'classified',
    ).system;
  };

  test('only the guidance of the message’s own mode is sent', () => {
    const knowledge = instructions('كيف أحمي حسابي؟', null);
    expect(knowledge).toContain('general question about staying safe online');
    expect(knowledge).not.toContain('Give one small hint');
    expect(instructions('شو يعني تنمر إلكتروني؟', null)).toContain(
      'explain the meaning in one simple sentence',
    );
    expect(instructions('احدهم يكذب علي', null)).toContain('whether it happens in the game or in real life');
  });

  test('the address form chosen, or no gender at all', () => {
    expect(instructions('كيف أحمي حسابي؟', 'feminine')).toContain('feminine singular in every sentence');
    expect(instructions('كيف أحمي حسابي؟', 'masculine')).toContain('masculine singular in every sentence');
    expect(instructions('كيف أحمي حسابي؟', 'neutral')).toContain('never use a gendered singular');
    expect(instructions('كيف أحمي حسابي؟', null)).toContain('gender is not known');
  });

  test('the register of each language, and no pet names', () => {
    expect(instructions('كيف أحمي حسابي؟', null)).toMatch(/simple spoken Arabic/u);
    expect(instructions('איך שומרים על החשבון?', null, 'he')).toMatch(/natural, everyday Hebrew/u);
    expect(instructions('كيف أحمي حسابي؟', null)).toMatch(/No pet names/u);
  });
});
