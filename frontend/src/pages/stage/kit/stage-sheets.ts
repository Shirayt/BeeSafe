import { sheets } from '../../../styles/sheets.ts';
import stageQueenbExtra from './stage-queenb-extra.css?inline';
import stageQueenb from './stage-queenb.css?inline';

/**
 * A stage page's stylesheets, in the order the old page had them: the shared ones, the page's own (its copy of the
 * old CSS, then its extra file), and QueenB's, which stage-progress.js added last
 */
export const stageSheets = (...page: readonly string[]): readonly string[] => [
  sheets.base,
  sheets.student,
  sheets.effects,
  sheets.theme,
  sheets.stageHeader,
  ...page,
  stageQueenb,
  stageQueenbExtra,
];
