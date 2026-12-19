import type { UnitProblem } from '@beesafe/shared';
import type { TFunction } from 'i18next';

/** What is wrong in one field, in the language of the interface. The page shows it as the field's tooltip */
export function problemMessage(t: TFunction, problem: UnitProblem): string {
  switch (problem.code) {
    case 'missing-unit':
      return t('unitProblems.missingUnit');
    case 'missing-part':
      return t('unitProblems.missingPart');
    case 'missing-list':
      return t('unitProblems.missingList');
    case 'missing-text':
      return t('unitProblems.missingText');
    case 'missing-value':
      return t('unitProblems.missingValue');
    case 'wrong-type':
      return t('unitProblems.wrongType', { type: t(`unitProblems.types.${problem.params.expected}`) });
    case 'too-few':
      return t('unitProblems.tooFew', problem.params);
    case 'too-many':
      return t('unitProblems.tooMany', problem.params);
    case 'too-few-matching':
      return t('unitProblems.tooFewMatching', {
        min: problem.params.min,
        count: problem.params.count,
        what: t(`unitProblems.matching.${problem.params.what}`),
      });
    case 'too-long':
      return t('unitProblems.tooLong', problem.params);
    case 'not-allowed':
      return t('unitProblems.notAllowed', { allowed: problem.params.allowed.join(', ') });
    case 'not-in-text':
      return t('unitProblems.notInText');
    case 'unknown-field':
      return problem.params.suggestion === undefined
        ? t('unitProblems.unknownField')
        : t('unitProblems.unknownFieldLike', { suggestion: problem.params.suggestion });
    /* The rules of stage 1 (shared/src/unit/phone-problems.ts) */
    case 'bad-id':
      return t('unitProblems.badId');
    case 'duplicate-id':
      return t('unitProblems.duplicateId', problem.params);
    case 'unknown-clue':
      return t('unitProblems.unknownClue', problem.params);
    case 'clue-not-linked':
      return t('unitProblems.clueNotLinked', problem.params);
    case 'self-link':
      return t('unitProblems.selfLink');
    case 'duplicate-link':
      return t('unitProblems.duplicateLink');
    case 'duplicate-option':
      return t('unitProblems.duplicateOption');
  }
}
