/* The stage 2 content as it was before the Bee Kingdom read its unit (docs/phone-catalog.md, Bee Kingdom): the
   types of the frontend's content files, as they were. For the converter and its test only; goes with them */

/** A message a creature brings in stage 2 */
export interface KingdomMessage {
  from: string;
  text: string;
  flag: boolean;
  why: string;
  realSender?: string;
  hardOnly?: boolean;
  sign?: string;
  words?: string;
}

export interface TitledText {
  title: string;
  text: string;
}

export interface KingdomWorld {
  name: string;
  intro: TitledText;
  completed: string;
  messages: readonly KingdomMessage[];
}

export interface WarningSign {
  sign: string;
  pattern: RegExp;
}

export interface BeeKingdomText {
  worlds: readonly [KingdomWorld, KingdomWorld, KingdomWorld, KingdomWorld];
  warningSigns: readonly WarningSign[];
  impersonationSign: string;
  boss: { stronger: TitledText; secondPhase: TitledText; lastPhase: TitledText };
  brief: { tag: string; title: string; text: string };
  end: { key: string };
  otherUnits: { cityIntro: TitledText };
}
