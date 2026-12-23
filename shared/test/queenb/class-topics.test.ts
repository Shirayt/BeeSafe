import { describe, expect, test } from 'vitest';
import { CLASS_TOPIC_WORDS } from '../../src/queenb/class-topic-words.ts';
import { CLASS_TOPICS, classTopicsOf } from '../../src/index.ts';

describe('a message about the child’s own life counts for its topic', () => {
  test.each([
    ['בכיתה מציקים לי כל יום', ['bullying']],
    ['עשו לי חרם בקבוצה של הכיתה', ['bullying']],
    ['הוציאו אותי מהקבוצה ומקללים אותי', ['bullying']],
    ['בכיתה שלי יש חרם על מישהי', ['bullying']],
    ['مقاطعيني بالصف وبيضحكوا علي', ['bullying']],
    ['they keep making fun of me in the group chat', ['bullying']],
    ['מישהו שאני לא מכירה כתב לי באינסטגרם', ['strangers']],
    ['הוא ביקש ממני תמונה ואמר לי לא לספר', ['strangers']],
    ['واحد ما بعرفه بعتلي رسالة', ['strangers']],
    ['someone i dont know wants to meet me', ['strangers']],
    ['פרסמתי תמונה ועכשיו כולם רואים', ['sharing']],
    ['نشروا صوري بالجروب', ['sharing']],
    ['i posted a photo with my address', ['sharing']],
    ['אני מרגישה שאני מכוערת ואין לי מספיק לייקים', ['selfImage']],
    ['انا مش حلوه وما عندي لايكات', ['selfImage']],
    ['i hate how i look in photos', ['selfImage']],
  ])('%s', (message, topics) => {
    expect(classTopicsOf(message)).toEqual(topics);
  });

  test('spelling the way children type: final letters, doubled letters, no spaces at the end', () => {
    expect(classTopicsOf('מציקיםםם לייי')).toEqual(['bullying']);
    expect(classTopicsOf('ומציקים לי!!!')).toEqual(['bullying']);
  });

  test('one message can be about two topics', () => {
    expect(classTopicsOf('מציקים לי ומישהו שאני לא מכיר כותב לי בפרטי')).toEqual(['bullying', 'strangers']);
  });
});

describe('what is not about the child’s own life counts for nothing', () => {
  test.each([
    ['a question about the topic', 'מה זה חרם?'],
    ['a question about the topic, in Arabic', 'شو يعني تنمر؟'],
    ['a topic’s word, with nothing of the child', 'בריונות זה דבר רע'],
    ['the same in English', 'bullying is bad'],
    ['a part of the game', 'בשלב הזה הדמות מציקה לי?'],
    ['a hint in a game', 'תני לי רמז'],
    ['a greeting', 'היי QueenB מה שלומך'],
    ['nothing', '   '],
  ])('%s', (_what, message) => {
    expect(classTopicsOf(message)).toEqual([]);
  });

  test('a word is matched whole: "זר" is not in "זרם" or "עזרה"', () => {
    expect(classTopicsOf('אני צריכה עזרה בזרם של המשחק')).toEqual([]);
  });
});

test('every topic has words of its own in Hebrew, Arabic and English', () => {
  for (const topic of CLASS_TOPICS) {
    const all = [...CLASS_TOPIC_WORDS[topic].personal, ...CLASS_TOPIC_WORDS[topic].words].join(' ');
    expect(all, topic).toMatch(/\p{Script=Hebrew}/u);
    expect(all, topic).toMatch(/\p{Script=Arabic}/u);
    expect(all, topic).toMatch(/[a-z]/u);
  }
});
